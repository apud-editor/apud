// Conversa com o worker da lista de referências (lista.worker.ts): manda as
// obras e o estilo, recebe a lista pronta para o conversor.
//
// A Prévia pede a lista a cada mudança no texto. Quando as obras citadas e o
// estilo são os mesmos da última vez, a resposta vem daqui mesmo, sem ir ao
// worker: só uma referência nova, apagada ou mudada (ou outra norma) monta a
// lista de novo.

import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { itensDoTrabalho } from "./dados-da-lista";
import type { ItemCsl, ListaPronta } from "./lista";
import type { PedidoDaLista, RespostaDaLista } from "./lista.worker";

type Espera = { resolver: (l: ListaPronta) => void; rejeitar: (e: Error) => void };

class MotorDaLista {
  private worker: Worker | null = null;
  private proximoId = 1;
  private esperando = new Map<number, Espera>();
  private ultima: { chave: string; lista: Promise<ListaPronta> } | null = null;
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
      else espera?.rejeitar(new Error(r.mensagem));
    };
    w.onerror = (e) => {
      // O worker parou: quem esperava recebe o erro, e o próximo pedido abre outro.
      for (const espera of this.esperando.values()) espera.rejeitar(new Error(e.message || "o motor da lista de referências parou"));
      this.esperando.clear();
      this.worker = null;
      this.ultima = null;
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
    if (this.ultima?.chave === chave) return this.ultima.lista;
    this.preparados.add(csl);
    const id = this.proximoId++;
    const lista = new Promise<ListaPronta>((resolver, rejeitar) => {
      this.esperando.set(id, { resolver, rejeitar });
      const pedido: PedidoDaLista = { tipo: "montar", id, csl, itens };
      this.abrir().postMessage(pedido);
    });
    this.ultima = { chave, lista };
    // Um erro não fica guardado: o próximo pedido tenta de novo.
    lista.catch(() => {
      if (this.ultima?.lista === lista) this.ultima = null;
    });
    return lista;
  }
}

export const motorDaLista = new MotorDaLista();

/**
 * A lista de referências do trabalho para o conversor (documentoParaTypst),
 * montada no worker; undefined quando o texto não tem o que listar.
 */
export async function listaDoTrabalhoNoWorker(doc: Documento, modelo: ModeloResolvido, csl: string): Promise<ListaPronta | undefined> {
  const itens = itensDoTrabalho(doc, modelo);
  return itens.length ? motorDaLista.montar(csl, itens) : undefined;
}
