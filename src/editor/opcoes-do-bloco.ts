// As opções avançadas de um bloco (R6k, decisão do Francisco de 18/12/2026): o "Opções avançadas…" do ⚙ não abre mais uma
// gaveta. Abre as Configurações do trabalho na página do bloco, com "Todos os iguais | Só este" e uma amostra da página que
// mostra o que vai mudar. Aqui, em dados simples: o alvo do cursor (o mesmo do painel) e o texto da amostra.

import type { Node as NoDoPM } from "@tiptap/pm/model";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { elementoDoNoDoEditor, NO_DA_FORMULA, NO_DA_LISTA_DE_REFERENCIAS, NO_DO_ALGORITMO, NO_DO_CODIGO } from "../documento/tiptap";
import { formulaEmTexto } from "../equacoes/texto";
import { codigoDaFormula } from "./equacoes-no-texto";
import { nomeNaTela } from "../forma/letras";
import { valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import { ABAS, painelDoElemento } from "../modelos/painel";
import type { Excecoes } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import type { AlvoDoPainel } from "./PainelCompleto";
import { gravarExcecoes, nomeDoAlvo, selecaoDoPainel } from "./PainelDoCursor";
import { ehLinhaDoAlgoritmo } from "./algoritmo-no-texto";
import { programaDe } from "./codigo-no-texto";
import { modeloNoBloco } from "./por-equacao";
import { leituraDoEstado, type LeituraDasPecas } from "./localizar";

/** Um bloco vizinho na amostra: o texto e se ele é do mesmo tipo (muda junto em "Todos os iguais"). */
export interface TrechoDaAmostra {
  texto: string;
  /** Um código de programação (R27d-1): as linhas ficam como foram escritas, na letra de máquina de escrever. */
  codigo?: true;
  /** Um algoritmo (R27d-2): um passo por linha, com o recuo de cada um. */
  passos?: true;
  igual: boolean;
}

/** A amostra da página: o bloco do cursor, os vizinhos e quantos blocos iguais o trabalho tem. */
export interface AmostraDoBloco {
  antes?: TrechoDaAmostra;
  este: string;
  /** O bloco do cursor é um código de programação. */
  codigo?: true;
  /** O bloco do cursor é um algoritmo. */
  passos?: true;
  depois?: TrechoDaAmostra;
  iguais: number;
}

/** O alvo das opções avançadas: o do painel, com a amostra quando o bloco tem texto. */
export type OpcoesDoBloco = AlvoDoPainel & {
  amostra?: AmostraDoBloco;
  /** O modelo como vale em "só este": o parágrafo depois de uma equação pode não ter recuo (R27a-2). */
  modeloNeste?: (modelo: ModeloResolvido) => ModeloResolvido;
};

/** Quantas letras de cada bloco a amostra leva: o bastante para três ou quatro linhas na folha pequena. */
export const LETRAS_DA_AMOSTRA = 220;

const elementoDoNo = (no: NoDoPM) => (no.type.name === NO_DA_LISTA_DE_REFERENCIAS ? "referencias" : elementoDoNoDoEditor(no));

/** O texto do bloco como sai (R8d, linha 63): as citações e as referências cruzadas entram com o texto que mostram na tela
 *  (antes, sumiam: "Segundo , ele começa"); o número da nota não entra; os parágrafos de dentro (a citação longa) se separam. */
export function textoDoBlocoNaAmostra(no: NoDoPM, leitura: LeituraDasPecas | null = null): string {
  let t = "";
  no.descendants((filho) => {
    if (filho.isText) t += filho.text ?? "";
    else if (filho.isTextblock) t += " ";
    else if (filho.isLeaf) t += filho.type.name === "hardBreak" ? " " : filho.type.name === NO_DA_FORMULA ? formulaEmTexto(codigoDaFormula(filho)) : (leitura?.textoDaPeca(filho)?.texto ?? "");
    return true;
  });
  return t.replace(/\s+/g, " ").trim();
}

/** Quantas linhas de um código ou de um algoritmo a amostra leva. */
const LINHAS_NA_AMOSTRA = 6;
const ehCodigo = (no: NoDoPM) => no.type.name === NO_DO_CODIGO && !!programaDe(no).trim();
const primeiras = (linhas: string[]) => (linhas.length > LINHAS_NA_AMOSTRA ? `${linhas.slice(0, LINHAS_NA_AMOSTRA - 1).join("\n")}\n…` : linhas.join("\n"));
/** Os passos de um algoritmo que têm texto, com o recuo de cada um. */
const passosDe = (no: NoDoPM, leitura: LeituraDasPecas | null): string[] =>
  no.type.name === NO_DO_ALGORITMO
    ? no.children.filter(ehLinhaDoAlgoritmo).flatMap((l) => {
        const texto = textoDoBlocoNaAmostra(l, leitura);
        return texto ? [`${"   ".repeat(l.attrs.nivel as number)}${texto}`] : [];
      })
    : [];

const textoCurto = (no: NoDoPM, leitura: LeituraDasPecas | null): string => {
  if (ehCodigo(no)) return primeiras(programaDe(no).replace(/^\s*\n/, "").trimEnd().split("\n"));
  const passos = passosDe(no, leitura);
  if (passos.length) return primeiras(passos);
  const t = textoDoBlocoNaAmostra(no, leitura);
  return t.length > LETRAS_DA_AMOSTRA ? `${t.slice(0, LETRAS_DA_AMOSTRA).trimEnd()}…` : t;
};

/** A amostra do bloco número `indice` do texto. Sem texto no bloco (uma figura sem legenda), não há amostra. `leitura`: o
 *  texto das citações e das referências cruzadas (o do Localizar); sem ela, elas ficam de fora. */
export function amostraDoBloco(doc: NoDoPM, indice: number, elemento: string, leitura: LeituraDasPecas | null = null): AmostraDoBloco | undefined {
  const no = doc.maybeChild(indice);
  if (!no) return undefined;
  const este = textoCurto(no, leitura);
  if (!este) return undefined;
  const emLinhas = (n: NoDoPM) => (ehCodigo(n) ? { codigo: true as const } : passosDe(n, leitura).length ? { passos: true as const } : {});
  const vizinho = (i: number): TrechoDaAmostra | undefined => {
    const n = i >= 0 ? doc.maybeChild(i) : null;
    const texto = n ? textoCurto(n, leitura) : "";
    return n && texto ? { texto, ...emLinhas(n), igual: elementoDoNo(n) === elemento } : undefined;
  };
  let iguais = 0;
  doc.forEach((n) => {
    if (elementoDoNo(n) === elemento) iguais++;
  });
  const antes = vizinho(indice - 1);
  const depois = vizinho(indice + 1);
  return { ...(antes ? { antes } : {}), este, ...emLinhas(no), ...(depois ? { depois } : {}), iguais };
}

/** O bloco do cursor (ou a nota selecionada) como alvo das opções avançadas. Null quando o bloco não tem opções. */
export function opcoesDoCursor(editor: EditorTipTap): OpcoesDoBloco | null {
  const sel = selecaoDoPainel(editor);
  if (!sel) return null;
  const amostra = sel.tipo === "bloco" ? amostraDoBloco(editor.state.doc, sel.onde, sel.elemento, leituraDoEstado(editor.state)) : undefined;
  return {
    chave: `${sel.tipo}:${sel.onde}:${sel.elemento}`,
    elemento: sel.elemento,
    ...nomeDoAlvo(sel.elemento, sel.nivel),
    excecoes: sel.excecoes,
    escreverExcecoes: (ex) => gravarExcecoes(editor, sel, ex),
    ...(amostra ? { amostra } : {}),
    ...(sel.tipo === "bloco" ? { modeloNeste: (m: ModeloResolvido) => modeloNoBloco(editor.state.doc, sel.onde, m) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Como a amostra desenha o texto: o que a linha vale, em CSS da folha pequena (uns 40% do tamanho real).

/** O jeito do texto na amostra. */
export interface JeitoDaAmostra {
  alinhamento: "left" | "justify" | "center" | "right";
  /** A altura da linha, sem unidade. */
  entrelinha: number;
  /** O recuo da primeira linha, em px da folha pequena. */
  recuo: number;
  /** O tamanho da letra, em px da folha pequena. */
  letra: number;
  negrito: boolean;
  italico: boolean;
  maiusculas: boolean;
  /** A letra do trabalho ("Times New Roman"): a amostra é escrita com ela. */
  fonte: string;
  /** O espaço antes e depois do bloco, em px da folha pequena (R8d, linha 63; 0 sem espaço). */
  antes: number;
  depois: number;
}

/** Um centímetro na folha pequena: a folha de 21 cm cabe em uns 290 px. */
export const PX_POR_CM = 12;
/** Um ponto de letra na folha pequena: 12 pt dão 10 px. */
export const PX_POR_PT = 10 / 12;

const ALINHAMENTO: Record<string, JeitoDaAmostra["alinhamento"]> = { "à esquerda": "left", justificado: "justify", centralizado: "center", "à direita": "right" };

/** "1,5" → 1.5; "simples" → 1; "duplo" → 2. Outro texto: 1. */
export function fatorDaEntrelinha(texto: string): number {
  const t = texto.trim().toLocaleLowerCase("pt-BR");
  if (t === "simples") return 1;
  if (t === "duplo") return 2;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** "1,25 cm" → 1.25; "nenhum" e o que não é medida em cm → 0. */
export function centimetros(texto: string): number {
  const m = /^(\d+(?:[.,]\d+)?)\s*cm$/.exec(texto.trim());
  return m ? Number(m[1].replace(",", ".")) : 0;
}

/** "12 pt" → 12; o que não é medida em pt → 12. */
export function pontos(texto: string): number {
  const m = /^(\d+(?:[.,]\d+)?)\s*pt$/.exec(texto.trim());
  return m ? Number(m[1].replace(",", ".")) : 12;
}

/** Um espaço antes ou depois ("1 linha", "6 pt", "nenhum") em px da folha pequena: a linha é a do bloco (letra × entrelinha). */
export function espacoNaAmostra(texto: string, linha: number): number {
  const t = texto.trim().toLocaleLowerCase("pt-BR").replace(",", ".");
  const linhas = /^(\d+(?:\.\d+)?)\s*linhas?\b/.exec(t);
  if (linhas) return Math.round(Number(linhas[1]) * linha);
  const pt = /^(\d+(?:\.\d+)?)\s*pt\b/.exec(t);
  return pt ? Math.round(Number(pt[1]) * PX_POR_PT) : 0;
}

/** O jeito de um bloco do elemento, com as exceções dele (ou sem, para "todos os iguais"). */
export function jeitoDaAmostra(modelo: ModeloResolvido, elemento: string, excecoes?: Excecoes): JeitoDaAmostra {
  // Só o que o elemento tem como opção dele: o título não tem recuo da primeira linha, e o valor herdado do texto (1,25 cm)
  // não pode aparecer na amostra.
  let dele: Set<string>;
  try {
    const abas = painelDoElemento(modelo, modelo, elemento).secoes[0].abas;
    dele = new Set(ABAS.flatMap((a) => abas[a].map((l) => l.propriedade)));
  } catch {
    dele = new Set();
  }
  const ler = (propriedade: string) => {
    if (!dele.has(propriedade)) return "";
    try {
      return valorNoBloco(modelo, elemento, propriedade, excecoes)?.texto ?? "";
    } catch {
      return "";
    }
  };
  const destaque = ler("destaque").toLocaleLowerCase("pt-BR");
  const pt = pontos(ler("tamanho"));
  const letra = Math.min(Math.max(pt * PX_POR_PT, 7), 14);
  const entrelinha = Math.min(1.45 + (fatorDaEntrelinha(ler("entrelinha")) - 1) * 0.6, 2.2);
  // A citação longa diz "espaço antes e depois" numa linha só.
  const antesEDepois = ler("espaço antes e depois");
  return {
    // O título diz "posição" (à esquerda, centralizado); o resto, "alinhamento".
    alinhamento: ALINHAMENTO[(ler("alinhamento") || ler("posição")).toLocaleLowerCase("pt-BR")] ?? "justify",
    // A entrelinha simples na folha pequena já é um pouco aberta (1,45), para o texto pequeno não embolar.
    entrelinha,
    recuo: Math.round(centimetros(ler("recuo da primeira linha")) * PX_POR_CM),
    letra,
    negrito: destaque.includes("negrito") || ler("negrito").toLocaleLowerCase("pt-BR") === "sim",
    italico: destaque.includes("itálico"),
    maiusculas: destaque.includes("maiúsculas") || ler("maiúsculas").toLocaleLowerCase("pt-BR") === "sim",
    // A letra é a do trabalho: só o parágrafo e as referências a têm como opção, e os outros blocos seguem a do Texto (R22).
    fonte: nomeNaTela(ler("fonte") || valorEfetivo(modelo, "texto", "fonte")?.texto || "Times New Roman"),
    antes: espacoNaAmostra(ler("espaço antes") || antesEDepois, letra * entrelinha),
    depois: espacoNaAmostra(ler("espaço depois") || antesEDepois, letra * entrelinha),
  };
}
