// Conversa com o worker da lista de referências (lista.worker.ts): manda as
// obras e o estilo, recebe a lista pronta para o conversor. Num estilo
// importado (4a-3b), também as citações do texto, do mesmo processador.
//
// A Prévia pede a lista a cada mudança no texto. Quando as obras citadas e o
// estilo são os mesmos da última vez, a resposta vem daqui mesmo, sem ir ao
// worker: só uma referência nova, apagada ou mudada (ou outra norma) monta a
// lista de novo.

import { modeloNoIdioma } from "../modelos/idiomas";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { perfilDeCitacoes } from "../modelos/ponte";
import { itensDoTrabalho, planoDasListas, temOQueMontar } from "./dados-da-lista";
import { citacoesDoEstilo, pedidoAoEstilo } from "./do-estilo";
import { comOsBlocosDaObra, listaDaPrincipal, listasNaOrdem, obrasSoltasDosBlocos, type CitacoesDoEstilo, type ItemCsl, type ListaPronta, type ListasProntas, type ObraNaChamada } from "./lista";
import type { PedidoDaLista, RespostaDaLista } from "./lista.worker";
import { origemDasCitacoes, type CitacaoMontada } from "./motor";

type Espera = { resolver: (r: ListaPronta | CitacoesDoEstilo) => void; rejeitar: (e: Error) => void };

class MotorDaLista {
  private worker: Worker | null = null;
  private proximoId = 1;
  private esperando = new Map<number, Espera>();
  /** As últimas listas pedidas (com a lista por capítulo, uma por capítulo). */
  private ultimas = new Map<string, Promise<ListaPronta>>();
  private ultimasCitacoes: { chave: string; comLista: boolean; pronto: Promise<CitacoesDoEstilo> } | null = null;
  private preparados = new Set<string>();

  private abrir(): Worker {
    if (this.worker) return this.worker;
    const w = new Worker(new URL("./lista.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<RespostaDaLista>) => {
      const r = e.data;
      if (r.id === null) return;
      const espera = this.esperando.get(r.id);
      this.esperando.delete(r.id);
      if (r.tipo === "lista") espera?.resolver(r.lista);
      else if (r.tipo === "citacoes") espera?.resolver(r.pronto);
      else espera?.rejeitar(new Error(r.mensagem));
    };
    w.onerror = (e) => {
      // O worker parou: quem esperava recebe o erro, e o próximo pedido abre outro.
      for (const espera of this.esperando.values()) espera.rejeitar(new Error(e.message || "o motor da lista de referências parou"));
      this.esperando.clear();
      this.worker = null;
      this.ultimas.clear();
      this.ultimasCitacoes = null;
      this.preparados.clear();
    };
    this.worker = w;
    return w;
  }

  /** Lê o estilo no worker antes da primeira lista (ao abrir o trabalho ou trocar de norma). */
  preparar(csl: string): void {
    if (this.preparados.has(csl)) return;
    this.preparados.add(csl);
    const pedido: PedidoDaLista = { tipo: "preparar", csl };
    this.abrir().postMessage(pedido);
  }

  /** A lista pronta das obras, com o estilo. */
  montar(csl: string, itens: ItemCsl[]): Promise<ListaPronta> {
    const chave = `${csl}\u0000${JSON.stringify(itens)}`;
    const guardada = this.ultimas.get(chave);
    if (guardada) return guardada;
    this.preparados.add(csl);
    const id = this.proximoId++;
    const lista = new Promise<ListaPronta>((resolver, rejeitar) => {
      this.esperando.set(id, { resolver: resolver as Espera["resolver"], rejeitar });
      const pedido: PedidoDaLista = { tipo: "montar", id, csl, itens };
      this.abrir().postMessage(pedido);
    });
    this.ultimas.set(chave, lista);
    while (this.ultimas.size > 32) this.ultimas.delete(this.ultimas.keys().next().value!);
    // Um erro não fica guardado: o próximo pedido tenta de novo.
    lista.catch(() => {
      if (this.ultimas.get(chave) === lista) this.ultimas.delete(chave);
    });
    return lista;
  }

  /**
   * A lista pronta de obras soltas, sem guardar a resposta: o formulário de fonte (5e-3) monta a cada
   * pausa na digitação, e não deve tirar da memória as listas do trabalho.
   */
  montarSolto(csl: string, itens: ItemCsl[]): Promise<ListaPronta> {
    this.preparados.add(csl);
    const id = this.proximoId++;
    return new Promise<ListaPronta>((resolver, rejeitar) => {
      this.esperando.set(id, { resolver: resolver as Espera["resolver"], rejeitar });
      const pedido: PedidoDaLista = { tipo: "montar", id, csl, itens };
      this.abrir().postMessage(pedido);
    });
  }

  /**
   * Num estilo importado (4a-3b): as citações do texto e, com `comLista`, a
   * lista, montadas no worker pelo mesmo processador. O editor pede só as
   * citações: a lista custa tanto quanto elas (14a-2). Pedidos iguais seguidos
   * (o editor e a Prévia) recebem a mesma resposta.
   */
  citar(csl: string, itens: ItemCsl[], chamadas: ObraNaChamada[][], comLista = true, notas: number[] = []): Promise<CitacoesDoEstilo> {
    const chave = `${csl}\u0000${JSON.stringify(itens)}\u0000${JSON.stringify(chamadas)}\u0000${notas.join(",")}`;
    if (this.ultimasCitacoes?.chave === chave && (this.ultimasCitacoes.comLista || !comLista)) return this.ultimasCitacoes.pronto;
    this.preparados.add(csl);
    const id = this.proximoId++;
    const pronto = new Promise<CitacoesDoEstilo>((resolver, rejeitar) => {
      this.esperando.set(id, { resolver: resolver as Espera["resolver"], rejeitar });
      const pedido: PedidoDaLista = { tipo: "citar", id, csl, itens, chamadas, comLista, ...(notas.length ? { notas } : {}) };
      this.abrir().postMessage(pedido);
    });
    this.ultimasCitacoes = { chave, comLista, pronto };
    pronto.catch(() => {
      if (this.ultimasCitacoes?.pronto === pronto) this.ultimasCitacoes = null;
    });
    return pronto;
  }
}

export const motorDaLista = new MotorDaLista();

/**
 * Num estilo importado (4a-3b, decisão 17): as citações do texto montadas no
 * worker pelo processador, com o que é do Apud por cima (citacoes/do-estilo.ts),
 * na ordem do texto. O editor espera esta resposta para mostrar a citação
 * (escolha do Francisco, 01/12/2026).
 */
export async function citacoesDoEstiloNoWorker(doc: Documento, modelo: ModeloResolvido, csl: string): Promise<CitacaoMontada[]> {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const perfil = perfilDeCitacoes(modelo);
  const pedido = pedidoAoEstilo(doc, perfil, csl);
  // Só as citações: a lista é da Prévia e do PDF (doProcessadorNoWorker).
  const pronto = pedido.itens.length ? await motorDaLista.citar(csl, pedido.itens, pedido.chamadas, false, pedido.notas) : { citacoes: [] };
  return citacoesDoEstilo(doc, perfil, csl, pronto.citacoes);
}

/**
 * O que o conversor precisa do processador, montado no worker: as listas
 * (5d-1b: uma por capítulo, se o modelo pede, e as consultadas à parte) e, num
 * estilo importado (4a-3b), as citações do texto, do mesmo processador.
 */
export async function doProcessadorNoWorker(doc: Documento, modelo: ModeloResolvido, csl: string): Promise<{ listas?: ListasProntas; citacoes?: CitacaoMontada[] }> {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const perfil = perfilDeCitacoes(modelo);
  const plano = planoDasListas(doc, modelo);
  const temListas = temOQueMontar(plano);
  const montar = async (principal?: ListaPronta): Promise<ListasProntas> => {
    const porBloco = await Promise.all(plano.listas.map(async (l) => ({ bloco: l.bloco, lista: listaDaPrincipal(csl, plano, l.itens, principal) ?? (await motorDaLista.montar(csl, l.itens)) })));
    const consultadas = plano.consultadas.length ? await motorDaLista.montar(csl, plano.consultadas) : undefined;
    const listas = listasNaOrdem(csl, plano, porBloco, consultadas);
    // A referência dos blocos "Referência da obra" (5f-3) que não está numa lista: montada sozinha.
    const soltas = await Promise.all(obrasSoltasDosBlocos(plano, listas).map((i) => motorDaLista.montar(csl, [i])));
    return comOsBlocosDaObra(listas, plano, soltas);
  };
  if (origemDasCitacoes(perfil) === "apud") return temListas ? { listas: await montar() } : {};
  const pedido = pedidoAoEstilo(doc, perfil, csl);
  if (!pedido.itens.length) return { ...(temListas ? { listas: await montar() } : {}), citacoes: citacoesDoEstilo(doc, perfil, csl, []) };
  const pronto = await motorDaLista.citar(csl, pedido.itens, pedido.chamadas, true, pedido.notas);
  return { ...(temListas ? { listas: await montar(pronto.lista) } : {}), citacoes: citacoesDoEstilo(doc, perfil, csl, pronto.citacoes) };
}

/**
 * A lista de referências do trabalho para o conversor (documentoParaTypst),
 * montada no worker; undefined quando o texto não tem o que listar.
 */
export async function listaDoTrabalhoNoWorker(doc: Documento, modelo: ModeloResolvido, csl: string): Promise<ListaPronta | undefined> {
  const itens = itensDoTrabalho(doc, modelo);
  return itens.length ? motorDaLista.montar(csl, itens) : undefined;
}
