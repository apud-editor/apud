// Marcar um termo do índice remissivo no texto (3n-4c-2). A marca (`termoDoIndice`, extensoes.ts) já ia e voltava pelo
// arquivo desde a 3n-2b; aqui estão as contas puras de pôr, trocar e tirar, para testar sem navegador. A janelinha
// (JanelinhaDoTermo.tsx) e o atalho (atalho-do-termo.ts) só chamam estas funções.
//
// A marca cobre um trecho dentro de um bloco de texto só (o índice aponta uma página, e um trecho que atravessa
// parágrafos não tem uma página). Sem seleção, vale a palavra do cursor, ou o trecho já marcado onde o cursor está.

import { getMarkRange } from "@tiptap/core";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import {
  MARCA_DO_TERMO,
  NO_DA_AUTORIA_DA_EPIGRAFE,
  NO_DA_EPIGRAFE,
  NO_DA_FONTE_DA_ILUSTRACAO,
  NO_DA_NOTA_DA_ILUSTRACAO,
  NO_DA_PALAVRA_DO_TERMO,
  NO_DA_PARTE_DA_FIGURA,
  NO_DO_TITULO_DA_ILUSTRACAO,
} from "../documento/tiptap";

/** O que a janelinha edita: como o termo entra no índice. Vazio = o próprio texto marcado. */
export interface DadosDoTermo {
  forma: string;
  sub: string;
  tipo: "assunto" | "nome";
}

export interface TrechoDoTermo {
  from: number;
  to: number;
  /** O texto marcado, como está no trabalho. */
  texto: string;
  /** Já tem a marca (a janelinha mostra "Tirar do índice"). */
  jaMarcado: boolean;
  dados: DadosDoTermo;
}

export type ResultadoDoTrecho = { ok: true; trecho: TrechoDoTermo } | { ok: false; motivo: string };

/**
 * Os lugares onde a marca não conta: o termo do glossário (o arquivo recusa a marca ali), a epígrafe e a
 * identificação, a fonte e a nota das ilustrações (o índice não lê esses textos).
 */
const NOS_SEM_MARCA = new Set([
  NO_DA_PALAVRA_DO_TERMO,
  NO_DA_EPIGRAFE,
  NO_DA_AUTORIA_DA_EPIGRAFE,
  NO_DO_TITULO_DA_ILUSTRACAO,
  NO_DA_PARTE_DA_FIGURA,
  NO_DA_FONTE_DA_ILUSTRACAO,
  NO_DA_NOTA_DA_ILUSTRACAO,
]);

const MOTIVO_DO_LUGAR = "Aqui o índice não lê o texto: marque um trecho do corpo do trabalho.";
const MOTIVO_DA_SELECAO = "Marque um trecho dentro de um parágrafo só.";
const MOTIVO_SEM_PALAVRA = "Ponha o cursor numa palavra, ou selecione o trecho.";

const ehLetraOuNumero = (c: string) => /[\p{L}\p{N}]/u.test(c);

/** Os dados da marca (atributos do TipTap) como a janelinha os mostra. */
export function dadosDosAtributos(attrs: Record<string, unknown> | undefined): DadosDoTermo {
  return {
    forma: typeof attrs?.forma === "string" ? attrs.forma : "",
    sub: typeof attrs?.sub === "string" ? attrs.sub : "",
    tipo: attrs?.tipo === "nome" ? "nome" : "assunto",
  };
}

/** Os atributos da marca para o TipTap: o que está vazio fica de fora. */
export function atributosDosDados(d: DadosDoTermo): { forma: string | null; sub: string | null; tipo: "nome" | null } {
  return { forma: d.forma.trim() || null, sub: d.sub.trim() || null, tipo: d.tipo === "nome" ? "nome" : null };
}

/** Diz por que a marca não vale onde está o trecho (ou null, se vale). */
function motivoDoLugar(state: EditorState, from: number, to: number): string | null {
  const tipo = state.schema.marks[MARCA_DO_TERMO];
  if (!tipo) return MOTIVO_DO_LUGAR;
  for (const pos of [from, to]) {
    const $ = state.doc.resolve(pos);
    for (let d = $.depth; d >= 0; d--) if (NOS_SEM_MARCA.has($.node(d).type.name)) return MOTIVO_DO_LUGAR;
  }
  const $from = state.doc.resolve(from);
  if (!$from.parent.type.allowsMarkType(tipo)) return MOTIVO_DO_LUGAR;
  return null;
}

/** O trecho que a marca vai cobrir (ou já cobre) a partir da seleção de agora. */
export function trechoDoTermo(state: EditorState): ResultadoDoTrecho {
  const tipo = state.schema.marks[MARCA_DO_TERMO];
  const sel = state.selection;
  if (!tipo || !(sel instanceof TextSelection)) return { ok: false, motivo: MOTIVO_DA_SELECAO };
  let { from, to } = sel;
  if (!sel.empty) {
    if (!sel.$from.sameParent(sel.$to) || !sel.$from.parent.isTextblock) return { ok: false, motivo: MOTIVO_DA_SELECAO };
    // Espaços nas pontas não fazem parte do termo.
    const texto = state.doc.textBetween(from, to, " ", "￼");
    const antes = texto.length - texto.trimStart().length;
    const depois = texto.length - texto.trimEnd().length;
    from += antes;
    to -= depois;
  } else {
    const marcado = getMarkRange(sel.$from, tipo) ?? (sel.$from.nodeBefore && sel.$from.nodeBefore.marks.some((m) => m.type === tipo) ? getMarkRange(state.doc.resolve(from - 1), tipo) : null);
    if (marcado) ({ from, to } = marcado);
    else {
      const pai = sel.$from.parent;
      if (!pai.isTextblock) return { ok: false, motivo: MOTIVO_SEM_PALAVRA };
      const inicio = sel.$from.start();
      const texto = pai.textBetween(0, pai.content.size, undefined, "￼");
      let i = sel.$from.parentOffset;
      let j = i;
      while (i > 0 && ehLetraOuNumero(texto[i - 1])) i--;
      while (j < texto.length && ehLetraOuNumero(texto[j])) j++;
      if (i === j) return { ok: false, motivo: MOTIVO_SEM_PALAVRA };
      from = inicio + i;
      to = inicio + j;
    }
  }
  const texto = state.doc.textBetween(from, to, " ", "￼");
  if (!texto.trim() || from >= to) return { ok: false, motivo: MOTIVO_SEM_PALAVRA };
  const motivo = motivoDoLugar(state, from, to);
  if (motivo) return { ok: false, motivo };
  // O primeiro pedaço que já tem a marca dá os dados que a janelinha mostra.
  let atuais: Record<string, unknown> | undefined;
  state.doc.nodesBetween(from, to, (no) => {
    const m = no.marks.find((x) => x.type === tipo);
    if (m && !atuais) atuais = m.attrs;
  });
  return { ok: true, trecho: { from, to, texto, jaMarcado: !!atuais, dados: dadosDosAtributos(atuais) } };
}

/** Põe (ou troca) a marca no trecho. */
export function marcarTermo(state: EditorState, trecho: Pick<TrechoDoTermo, "from" | "to">, dados: DadosDoTermo): Transaction | null {
  const tipo = state.schema.marks[MARCA_DO_TERMO];
  if (!tipo || motivoDoLugar(state, trecho.from, trecho.to)) return null;
  return state.tr.removeMark(trecho.from, trecho.to, tipo).addMark(trecho.from, trecho.to, tipo.create(atributosDosDados(dados)));
}

/** Tira a marca do trecho. */
export function tirarTermo(state: EditorState, trecho: Pick<TrechoDoTermo, "from" | "to">): Transaction | null {
  const tipo = state.schema.marks[MARCA_DO_TERMO];
  if (!tipo) return null;
  return state.tr.removeMark(trecho.from, trecho.to, tipo);
}

/**
 * Os termos que o texto já marca, como entram no índice (a forma, ou o próprio texto), em ordem alfabética sem repetir.
 * A janela das remissivas oferece estes nomes como sugestão. Pedaços vizinhos com a mesma marca (um termo em parte em
 * itálico, por exemplo) contam como um termo só.
 */
export function termosDoTexto(state: EditorState): string[] {
  const tipo = state.schema.marks[MARCA_DO_TERMO];
  if (!tipo) return [];
  const achados = new Set<string>();
  state.doc.descendants((no) => {
    if (!no.isTextblock) return true;
    let texto = "";
    let atual: Record<string, unknown> | null = null;
    const fechar = () => {
      const forma = typeof atual?.forma === "string" ? atual.forma.trim() : "";
      const entrada = forma || texto.trim();
      if (atual && entrada) achados.add(entrada);
      texto = "";
      atual = null;
    };
    no.forEach((filho) => {
      const m = filho.marks.find((x) => x.type === tipo);
      if (!m || !filho.isText) return fechar();
      if (atual && JSON.stringify(atual) !== JSON.stringify(m.attrs)) fechar();
      atual = m.attrs;
      texto += filho.text ?? "";
    });
    fechar();
    return false;
  });
  return [...achados].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));
}
