// As palavras-chave do algoritmo, em negrito sozinhas (R27d-2).
//
// O negrito fica guardado no texto, como o que a pessoa põe à mão: é o que deixa o Ctrl+Z tirá-lo e a palavra ficar em paz. Por isso nada
// aqui revê a linha inteira: a cada mudança, comparam-se as palavras da linha antes e depois dela, e só a que ACABOU de aparecer ganha o
// negrito. A palavra encostada no cursor ainda não acabou ("se" pode virar "sentido"): ela espera o espaço, o sinal, o Enter ou a saída da
// linha. A que deixou de ser palavra-chave ("se" que virou "sem") o perde.

import type { ResolvedPos } from "@tiptap/pm/model";
import { closeHistory } from "@tiptap/pm/history";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { comALinhaNoNivel } from "../algoritmo/linhas";
import { estaEmNegrito, IDIOMAS_DO_ALGORITMO, palavrasDaLinha, textoDasPecas, type PalavraNaLinha } from "../algoritmo/palavras";
import { NO_DO_ALGORITMO } from "../documento/tiptap";
import { algoritmoDoCursor, ehLinhaDoAlgoritmo, linhasDoBloco, nivelDeQuemContinua, niveisDas, pecasDoNo, porNiveis, type AlgoritmoDoCursor } from "./algoritmo-no-texto";
import { andouNoHistorico } from "./historico-unico";

/** A linha acabou (Enter): a última palavra dela também. */
export const TERMINOU = "linhaDoAlgoritmoTerminou";
/** As linhas chegaram com o negrito já no lugar (o colar). */
export const PRONTO = "algoritmoPronto";

export interface AsQueFaltam {
  novas: PalavraNaLinha[];
  /** O nível para onde a linha vai, se a palavra é "senão", "senão se" ou "até". */
  nivel?: number;
}

/** As palavras que valem numa linha com o cursor em `cursor`. A que já está em negrito está pronta, mesmo encostada nele. */
function palavrasProntas(pecas: ReturnType<typeof pecasDoNo>, idioma: string, cursor: number | undefined): PalavraNaLinha[] {
  if (cursor === undefined) return palavrasDaLinha(pecas, idioma);
  const todas = palavrasDaLinha(pecas, idioma);
  return todas.some((p) => p.ate === cursor && estaEmNegrito(pecas, p)) ? todas : palavrasDaLinha(pecas, idioma, cursor);
}

/** O que o Enter completa na linha do cursor: as palavras que só esperavam a linha acabar. */
export function faltamNaLinha(a: AlgoritmoDoCursor, idioma: string): AsQueFaltam | null {
  const linha = a.linhas[a.i].no;
  const prontas = palavrasProntas(pecasDoNo(linha), idioma, a.de);
  const novas = palavrasDaLinha(pecasDoNo(linha.cut(0, a.de)), idioma).filter((p) => !prontas.some((q) => q.de === p.de && q.ate === p.ate));
  if (!novas.length) return null;
  const nivel = prontas.length ? undefined : nivelDeQuemContinua(a.linhas, a.i, novas[0].papel, idioma);
  return { novas, ...(nivel === undefined ? {} : { nivel }) };
}

/** A posição da linha do algoritmo em que a pessoa está escrevendo. Só ela ganha negrito quando o cursor sai dali. */
const ESCREVENDO = new PluginKey<number | null>("escrevendoNoAlgoritmo");

/** O que está escrito numa linha, sem as marcas. */
const oEscrito = (pecas: ReturnType<typeof pecasDoNo>) => JSON.stringify([textoDasPecas(pecas), pecas.map((p) => p.formula ?? (p.texto === undefined ? p.tamanho : 0)).filter(Boolean)]);

const naLinha = ($pos: ResolvedPos) => (ehLinhaDoAlgoritmo($pos.parent) ? $pos.before() : null);

/**
 * A palavra-chave que deixou de ser uma perde o negrito, em qualquer linha que a mudança tocou: a do cursor, a que se juntou com a de
 * cima, a que se partiu no meio da palavra. Põe em `tr`, que nasce de `depois`.
 */
function tirarDeQuemDeixou(tr: Transaction, trs: readonly Transaction[], antes: EditorState, depois: EditorState, idioma: string): void {
  const mapear = (pos: number, lado: 1 | -1) => trs.reduce((p, t) => t.mapping.map(p, lado), pos);
  const negrito = depois.schema.marks.bold;
  antes.doc.forEach((no, pos) => {
    if (no.type.name !== NO_DO_ALGORITMO || depois.doc.nodeAt(Math.min(mapear(pos, 1), depois.doc.content.size)) === no) return;
    for (const linha of linhasDoBloco(no, pos)) {
      const pecas = pecasDoNo(linha.no);
      for (const p of palavrasDaLinha(pecas, idioma)) {
        if (!estaEmNegrito(pecas, p)) continue;
        const [de, ate] = [mapear(linha.pos + 1 + p.de, 1), mapear(linha.pos + 1 + p.ate, -1)];
        if (ate <= de) continue;
        const { parent, parentOffset } = depois.doc.resolve(de);
        if (ehLinhaDoAlgoritmo(parent) && palavrasDaLinha(pecasDoNo(parent), idioma).some((q) => q.de === parentOffset && q.ate === parentOffset + ate - de)) continue;
        tr.removeMark(de, ate, negrito);
      }
    }
  });
}

export function reconhecerPalavras(trs: readonly Transaction[], antes: EditorState, depois: EditorState, idioma: string): Transaction | null {
  if (trs.some((t) => andouNoHistorico(t) || t.getMeta(PRONTO))) return null;
  const mudou = trs.some((t) => t.docChanged);
  const tr = depois.tr;
  if (mudou) tirarDeQuemDeixou(tr, trs, antes, depois, idioma);
  const soTirou = () => (tr.docChanged ? tr : null);
  const onde = naLinha(antes.selection.$head);
  if (onde === null) return soTirou();
  const terminou = trs.some((t) => t.getMeta(TERMINOU));
  if (!mudou && ESCREVENDO.getState(antes) !== onde) return null;
  const mapear = (pos: number, lado: 1 | -1) => trs.reduce((p, t) => t.mapping.map(p, lado), pos);
  const pos = mapear(onde, 1);
  const linha = pos < depois.doc.content.size ? depois.doc.nodeAt(pos) : null;
  if (!ehLinhaDoAlgoritmo(linha)) return soTirou();
  const velha = antes.doc.nodeAt(onde)!;
  const [pecasDeAntes, pecas] = [pecasDoNo(velha), pecasDoNo(linha)];
  // Pôr ou tirar um negrito, ou mudar de nível, não é escrever. Mudar uma fórmula é: "para i = 1" só vira um "para" com a atribuição.
  if (mudou && !terminou && oEscrito(pecasDeAntes) === oEscrito(pecas)) return soTirou();
  const cursorDe = (estado: EditorState, inicio: number) => (estado.selection.empty && naLinha(estado.selection.$head) === inicio ? estado.selection.$head.parentOffset : undefined);
  const colou = trs.some((t) => t.getMeta("paste") || t.getMeta("uiEvent") === "drop");
  const eram = palavrasProntas(pecasDeAntes, idioma, cursorDe(antes, onde));
  const sao = palavrasDaLinha(pecas, idioma, terminou || colou ? undefined : cursorDe(depois, pos));
  const noNovo = (p: PalavraNaLinha) => ({ ...p, de: mapear(onde + 1 + p.de, 1) - pos - 1, ate: mapear(onde + 1 + p.ate, -1) - pos - 1 });
  const mesma = (a: PalavraNaLinha, b: PalavraNaLinha) => a.de === b.de && a.ate === b.ate;
  const deAntes = eram.map(noNovo);
  const novas = sao.filter((p) => !deAntes.some((q) => mesma(p, q)));

  const negrito = depois.schema.marks.bold;
  for (const p of novas) if (!estaEmNegrito(pecas, p)) tr.addMark(pos + 1 + p.de, pos + 1 + p.ate, negrito.create());
  const primeira = novas.find((p) => p === sao[0]);
  if (primeira) {
    const $pos = depois.doc.resolve(pos);
    const linhas = linhasDoBloco($pos.parent, $pos.before());
    const i = linhas.findIndex((l) => l.pos === pos);
    const nivel = nivelDeQuemContinua(linhas, i, primeira.papel, idioma);
    if (nivel !== undefined) porNiveis(tr, linhas, comALinhaNoNivel(niveisDas(linhas), i, nivel));
  }
  if (!novas.some((p) => !estaEmNegrito(pecas, p)) && !primeira) return soTirou();
  if (!tr.docChanged) return null;
  // Um passo só dele no Ctrl+Z, e o que se escreve depois começa outro.
  return closeHistory(tr).setTime(0);
}

/** Encostado numa palavra-chave em negrito, o que se escreve é texto comum: a vizinha não passa o negrito dela. */
export function semHerdarONegrito(trs: readonly Transaction[], depois: EditorState): Transaction | null {
  if (depois.storedMarks || trs.some((t) => t.storedMarksSet)) return null;
  const { selection } = depois;
  if (!selection.empty || !ehLinhaDoAlgoritmo(selection.$from.parent)) return null;
  const marcas = selection.$from.marks();
  if (!marcas.some((m) => m.type.name === "bold")) return null;
  const pecas = pecasDoNo(selection.$from.parent);
  const cursor = selection.$from.parentOffset;
  // Vale em qualquer idioma que a palavra tenha sido escrita: o que importa é ela estar guardada em negrito.
  if (!IDIOMAS_DO_ALGORITMO.some((i) => palavrasDaLinha(pecas, i).some((p) => (p.de === cursor || p.ate === cursor) && estaEmNegrito(pecas, p)))) return null;
  return depois.tr.setStoredMarks(marcas.filter((m) => m.type.name !== "bold"));
}

export function palavrasDoAlgoritmo(idioma: () => string): Plugin[] {
  return [
    new Plugin<number | null>({
      key: ESCREVENDO,
      state: {
        init: () => null,
        apply(tr, atual, _antes, depois) {
          if (andouNoHistorico(tr)) return null;
          const onde = naLinha(depois.selection.$head);
          if (tr.docChanged) return onde !== null && algoritmoDoCursor(depois) && !tr.getMeta(PRONTO) && !tr.getMeta("appendedTransaction") ? onde : atual === null ? null : tr.mapping.map(atual, 1);
          return onde === atual ? atual : null;
        },
      },
      appendTransaction: (trs, antes, depois) => reconhecerPalavras(trs, antes, depois, idioma()),
    }),
    new Plugin({ key: new PluginKey("semHerdarONegrito"), appendTransaction: (trs, _antes, depois) => semHerdarONegrito(trs, depois) }),
  ];
}
