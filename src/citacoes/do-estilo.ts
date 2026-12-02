// A citação no texto num estilo importado (parte 4a-3b, decisão 17 da V2).
//
// Nos estilos do Apud, quem monta a citação é o motor do Apud
// (citacoes/motor.ts), que faz melhor o que o CSL não sabe dizer. Num estilo
// importado de uma revista, quem sabe a forma da citação é o estilo: numérica,
// autor e data, autor e página (MLA). Então a citação vem do processador (o
// citeproc-js, no worker, citacoes/lista.ts), e o Apud acrescenta só o que é
// dele:
//   - o apud: "(Freud, 1915 apud Costa, 2021, p. 12)", com a expressão e a
//     vírgula das regras do modelo;
//   - o "grifo nosso" e a "tradução nossa", depois da página;
//   - a fala de participante, "(Participante 3)", que não vai ao processador;
//   - o localizador digitado: a página vai como página do estilo ("p. 15",
//     "15" no MLA); os outros ("art. 5", "local. 7"), como texto depois.
// A citação com o autor no texto vai em duas partes: o autor ("author-only")
// e o resto, sem o autor ("suppress-author"): "Silva e Souza (2019, p. 4)".
// Num estilo numérico, que não tem a forma "só o autor", o nome vem do motor
// do Apud: "Silva e Souza [2]".
//
// Num estilo de citação sobrescrita ("texto¹"), o que o Apud acrescenta fica
// fora do número: "Freud, 1915 apud ²" e "² (grifo nosso)". O sistema numérico
// de verdade (parênteses, colchetes, a ordem da lista) é da parte Sistemas.
//
// Os avisos (página que falta, obra sem data, citação longa demais) continuam
// do motor do Apud, com as regras do modelo.
//
// Este módulo é só conta, sem o citeproc-js (a tela o usa): monta o pedido
// para o processador e junta a resposta. Quem chama o processador é o worker
// (citacoes/lista-no-worker.ts) ou, nos scripts e nos testes, conversor/com-lista.ts.

import type { PerfilResolvido } from "../perfis/tipos";
import { obrasDaCitacao, type Citacao, type Documento, type ObraCitada } from "../documento/modelo";
import { LeitorDeCitacoes } from "../modelos/citacoes";
import type { ItemCsl } from "./csl-json";
import type { ObraNaChamada, PedacoDaLista } from "./lista";
import { citacoesDoTexto, criarMotor, type CitacaoMontada, type Pedaco } from "./motor";
import { montarTodas } from "./todas";

/** O que vai para o processador: as obras citadas e as chamadas, na ordem do texto. */
export interface PedidoAoEstilo {
  itens: ItemCsl[];
  chamadas: ObraNaChamada[][];
}

/** Como cada citação do texto sai: de quais chamadas e o que o Apud põe em volta. */
type Plano =
  | { tipo: "do apud" }
  | { tipo: "chamada"; chamada: number; antes?: Pedaco[]; depois?: string }
  | { tipo: "narrativa"; autor: number; resto: number; depois?: string };

/** A citação do estilo é sobrescrita ("texto¹"): o layout da <citation> tem vertical-align="sup". */
export function citacaoSobrescrita(csl: string): boolean {
  const citacao = csl.replace(/<!--[\s\S]*?-->/g, "").match(/<citation\b[\s\S]*?<\/citation>/)?.[0] ?? "";
  return /<layout\b[^>]*\bvertical-align="sup"/.test(citacao);
}

/** Escapa o texto da pessoa para ir como prefixo ou sufixo do processador (que lê marcas como <i>). */
const escaparMarcas = (texto: string) => texto.replace(/&/g, "&#38;").replace(/</g, "&#60;").replace(/>/g, "&#62;");

/** O que vem depois da página, que é do Apud: o outro localizador, o grifo e a tradução. */
function complementoDoApud(o: ObraCitada, regras: LeitorDeCitacoes): string {
  const partes: string[] = [];
  if (o.localizador?.tipo === "outro") partes.push(`${o.localizador.rotulo.trim()} ${o.localizador.valor.trim()}`.trim());
  if (o.grifo && regras.e("citação, destaque seu, onde", "na chamada")) partes.push(regras.texto("citação, destaque seu"));
  if (o.traducao) partes.push(regras.texto("citação, tradução sua"));
  return partes.filter(Boolean).join(", ");
}

/** Uma obra como vai na chamada: a página do estilo e, fora do sobrescrito, o que o Apud acrescenta. */
function obraNaChamada(o: ObraCitada, regras: LeitorDeCitacoes, sobrescrita: boolean, extras: Partial<ObraNaChamada> = {}): ObraNaChamada {
  const pagina = o.localizador?.tipo === "pagina" && o.localizador.valor.trim() ? { locator: o.localizador.valor.trim(), label: "page" } : {};
  const depois = complementoDoApud(o, regras);
  return { id: o.referencia, ...pagina, ...(depois && !sobrescrita ? { suffix: `, ${escaparMarcas(depois)}` } : {}), ...extras };
}

/** O plano de cada citação do texto e o pedido ao processador. */
function planejar(doc: Documento, perfil: PerfilResolvido, csl: string): { pedido: PedidoAoEstilo; planos: Plano[] } {
  const motor = criarMotor(doc, perfil);
  const regras = new LeitorDeCitacoes(perfil);
  const sobrescrita = citacaoSobrescrita(csl);
  const existe = new Set(motor.citadas);
  const chamadas: ObraNaChamada[][] = [];
  const nova = (obras: ObraNaChamada[]) => chamadas.push(obras) - 1;
  const planos = citacoesDoTexto(doc.blocos).map((c): Plano => {
    const obras = obrasDaCitacao(c).filter((o) => existe.has(o.referencia));
    if (!obras.length) return { tipo: "do apud" };
    switch (c.tipo) {
      case "parenteses": {
        const depois = sobrescrita ? obras.map((o) => complementoDoApud(o, regras)).filter(Boolean).join("; ") : undefined;
        return { tipo: "chamada", chamada: nova(obras.map((o) => obraNaChamada(o, regras, sobrescrita))), ...(depois ? { depois } : {}) };
      }
      case "narrativa": {
        const o = c.obra;
        const depois = sobrescrita ? complementoDoApud(o, regras) : "";
        return {
          tipo: "narrativa",
          autor: nova([{ id: o.referencia, "author-only": true }]),
          resto: nova([obraNaChamada(o, regras, sobrescrita, { "suppress-author": true })]),
          ...(depois ? { depois } : {}),
        };
      }
      case "apud": {
        // "Freud, 1915 apud": a obra lida pela pessoa e a expressão, com a vírgula e o destaque do modelo.
        const expressao = regras.texto("citação de citação, expressão");
        const italico = regras.e("citação de citação, destaque", "itálico");
        const virgula = regras.sim("citação de citação, vírgula antes") ? "," : "";
        const original = `${c.original.trim()}${virgula}`;
        if (sobrescrita) {
          const depois = complementoDoApud(c.obra, regras);
          const antes: Pedaco[] = [{ texto: `${original} ` }, italico ? { texto: expressao, italico: true } : { texto: expressao }, { texto: " " }];
          return { tipo: "chamada", chamada: nova([obraNaChamada(c.obra, regras, true)]), antes, ...(depois ? { depois } : {}) };
        }
        const marca = italico ? `<i>${escaparMarcas(expressao)}</i>` : escaparMarcas(expressao);
        return { tipo: "chamada", chamada: nova([obraNaChamada(c.obra, regras, false, { prefix: `${escaparMarcas(original)} ${marca} ` })]) };
      }
      case "sem-referencia":
        return { tipo: "do apud" };
    }
  });
  return { pedido: { itens: motor.itens, chamadas }, planos };
}

/** O pedido ao processador: as obras citadas e as chamadas de um trabalho num estilo importado. */
export function pedidoAoEstilo(doc: Documento, perfil: PerfilResolvido, csl: string): PedidoAoEstilo {
  return planejar(doc, perfil, csl).pedido;
}

/** Um pedaço do processador como pedaço de citação (o endereço não entra: a citação não leva link). */
function comoPedaco(p: PedacoDaLista): Pedaco {
  return {
    texto: p.texto,
    ...(p.italico ? { italico: true } : {}),
    ...(p.negrito ? { negrito: true } : {}),
    ...(p.sobrescrito ? { sobrescrito: true } : {}),
    ...(p.subscrito ? { subscrito: true } : {}),
    ...(p.versalete ? { versalete: true } : {}),
  };
}

/** O autor que o estilo dá na citação narrativa, sem a pontuação que o estilo deixa no fim ("Silva; Souza, "). */
function soOAutor(pedacos: Pedaco[]): Pedaco[] {
  const saida = pedacos.map((p) => ({ ...p }));
  while (saida.length) {
    const ultimo = saida[saida.length - 1];
    ultimo.texto = ultimo.texto.replace(/[\s,;:]+$/u, "");
    if (ultimo.texto) break;
    saida.pop();
  }
  return saida;
}

const sobrescritos = (pedacos: Pedaco[]) => pedacos.length > 0 && pedacos.every((p) => p.sobrescrito);

/**
 * As citações do texto num estilo importado, na ordem do texto: o texto vem do
 * processador (a resposta, uma por chamada do pedido), e os avisos, as obras e
 * a fala de participante, do motor do Apud (montarTodas, com o mesmo modelo).
 * Quando o processador não dá uma forma (uma chamada vazia), fica a do Apud.
 */
export function citacoesDoEstilo(doc: Documento, perfil: PerfilResolvido, csl: string, resposta: PedacoDaLista[][]): CitacaoMontada[] {
  const { planos } = planejar(doc, perfil, csl);
  const doApud = montarTodas(doc, perfil);
  const motor = criarMotor(doc, perfil);
  const citacoes = citacoesDoTexto(doc.blocos);
  const daChamada = (i: number) => (resposta[i] ?? []).map(comoPedaco);
  return planos.map((plano, i): CitacaoMontada => {
    const apud = doApud[i];
    if (plano.tipo === "do apud") return apud;
    if (plano.tipo === "chamada") {
      const pedacos = daChamada(plano.chamada);
      if (!pedacos.length) return apud;
      const depois = plano.depois ? [{ texto: ` (${plano.depois})` }] : [];
      return { ...apud, pedacos: [...(plano.antes ?? []), ...pedacos, ...depois] };
    }
    // A narrativa: o autor do estilo (ou, num estilo numérico, o do Apud) e o resto. Sem o resto
    // (o MLA sem página: "Lima et al."), só o autor.
    const resto = daChamada(plano.resto);
    const c = citacoes[i] as Extract<Citacao, { tipo: "narrativa" }>;
    // A forma do autor (5c): "só o ano" fica só com o resto, o "suppress-author" do CSL; o "nome
    // completo" vem do Apud (o CSL não tem essa forma), como o nome num estilo numérico.
    if (c.autor === "só o ano") return resto.length ? { ...apud, pedacos: [...resto, ...(plano.depois ? [{ texto: ` (${plano.depois})` }] : [])] } : apud;
    const autorDoEstilo = c.autor === "nome completo" ? [] : soOAutor(daChamada(plano.autor));
    if (!resto.length) return autorDoEstilo.length ? { ...apud, pedacos: [...autorDoEstilo, ...(plano.depois ? [{ texto: ` (${plano.depois})` }] : [])] } : apud;
    const autor = autorDoEstilo.length ? autorDoEstilo : motor.nomesNaNarrativa(c.obra.referencia, c.autor);
    const entre = sobrescritos(resto) ? [] : [{ texto: " " }];
    const depois = plano.depois ? [{ texto: ` (${plano.depois})` }] : [];
    return { ...apud, pedacos: [...autor, ...entre, ...resto, ...depois] };
  });
}
