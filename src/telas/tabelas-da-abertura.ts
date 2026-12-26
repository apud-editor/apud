// As tabelinhas da Abertura (etapa 3j-2), em funções puras: a errata (folha,
// linha, onde se lê, leia-se) e os pares das listas de siglas e de símbolos
// (termo e significado). A tela (TabelaDaAbertura.tsx) só desenha.
//
// O texto de cada célula é um parágrafo só, com negrito, itálico,
// sublinhado, sobrescrito e subscrito, como o glossário do texto. Linha em branco não sai no PDF
// (`linhasDaErrata` e `paresEmOrdem`), mas fica na tela até a pessoa tirar:
// assim "+ Correção" nunca apaga o que ela ainda vai escrever.

import type { Errata, LinhaDaErrata, ListaDeSiglas, ParDaLista, TrechoDeTexto } from "../documento/modelo";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";

const vazioEm = (ts: TrechoDeTexto[]) => !ts.some((t) => t.texto.trim());

// ---------------------------------------------------------------------------
// A errata

/** As células da errata: as duas primeiras são texto simples; as outras, texto com marcas. */
export type CelulaDaErrata = "folha" | "linha" | "ondeSeLe" | "leiaSe";

export const CELULAS_DA_ERRATA: ReadonlyArray<{ chave: CelulaDaErrata; rotulo: string; simples: boolean; dica: string }> = [
  { chave: "folha", rotulo: "Folha", simples: true, dica: "Por exemplo, 16" },
  { chave: "linha", rotulo: "Linha", simples: true, dica: "Por exemplo, 10" },
  { chave: "ondeSeLe", rotulo: "Onde se lê", simples: false, dica: "O que está escrito" },
  { chave: "leiaSe", rotulo: "Leia-se", simples: false, dica: "O que deve ser lido" },
];

export const linhaDaErrataVazia = (): LinhaDaErrata => ({ folha: "", linha: "", ondeSeLe: [], leiaSe: [] });

/** A linha da errata sem nada escrito. */
export const linhaDaErrataEmBranco = (l: LinhaDaErrata) => !l.folha.trim() && !l.linha.trim() && vazioEm(l.ondeSeLe) && vazioEm(l.leiaSe);

/** "+ Correção": uma linha em branco no fim da tabela. */
export function comLinhaNaErrata(b: Errata): Errata {
  return { ...b, linhas: [...b.linhas, linhaDaErrataVazia()] };
}

/** Tira a linha `indice` da tabela. */
export function semLinhaNaErrata(b: Errata, indice: number): Errata {
  return { ...b, linhas: b.linhas.filter((_, i) => i !== indice) };
}

/** Escreve uma célula da errata (a folha e a linha como texto; as outras com as marcas). */
export function comCelulaDaErrata(b: Errata, indice: number, celula: CelulaDaErrata, valor: string | TrechoDeTexto[]): Errata {
  if (!b.linhas[indice]) return b;
  return { ...b, linhas: b.linhas.map((l, i) => (i === indice ? ({ ...l, [celula]: valor } as LinhaDaErrata) : l)) };
}

/** A referência do próprio trabalho (um parágrafo só, com marcas). */
export const comReferenciaDaErrata = (b: Errata, referencia: TrechoDeTexto[]): Errata => ({ ...b, referencia });

// ---------------------------------------------------------------------------
// As listas de siglas e de símbolos

/** As células de um par. */
export type CelulaDoPar = "termo" | "significado";

/** O que a tabela da lista chama cada coluna, e o botão de pôr um par. */
export interface TextosDaLista {
  termo: string;
  significado: string;
  mais: string;
  convite: string;
}

export const TEXTOS_DA_LISTA: Record<ListaDeSiglas["tipo"], TextosDaLista> = {
  listaDeSiglas: { termo: "Sigla", significado: "Significado", mais: "Sigla", convite: "Escreva a sigla ou a abreviatura e o que ela quer dizer." },
  listaDeSimbolos: { termo: "Símbolo", significado: "Significado", mais: "Símbolo", convite: "Escreva o símbolo e o que ele quer dizer." },
};

export const parVazio = (): ParDaLista => ({ termo: [], significado: [] });

/** O par sem nada escrito. */
export const parEmBranco = (p: ParDaLista) => vazioEm(p.termo) && vazioEm(p.significado);

/** "+ Sigla" ou "+ Símbolo": um par em branco no fim da lista. */
export function comParNaLista(b: ListaDeSiglas): ListaDeSiglas {
  return { ...b, itens: [...b.itens, parVazio()] };
}

/** Tira o par `indice` da lista. */
export function semParNaLista(b: ListaDeSiglas, indice: number): ListaDeSiglas {
  return { ...b, itens: b.itens.filter((_, i) => i !== indice) };
}

/** Escreve o termo ou o significado de um par. */
export function comCelulaDoPar(b: ListaDeSiglas, indice: number, celula: CelulaDoPar, valor: TrechoDeTexto[]): ListaDeSiglas {
  if (!b.itens[indice]) return b;
  return { ...b, itens: b.itens.map((p, i) => (i === indice ? { ...p, [celula]: valor } : p)) };
}

/** O elemento da lista na árvore dos modelos. */
const ELEMENTO_DA_LISTA: Record<ListaDeSiglas["tipo"], string> = { listaDeSiglas: "abertura.listas.siglas", listaDeSimbolos: "abertura.listas.simbolos" };

/** A lista sai em ordem alfabética no PDF (a mesma conta do conversor: a propriedade "ordem" do modelo). */
export const listaEmOrdemAlfabetica = (modelo: ModeloResolvido, tipo: ListaDeSiglas["tipo"]) => valorEfetivo(modelo, ELEMENTO_DA_LISTA[tipo], "ordem")?.texto === "alfabética";

/** A dica da lista, que diz em que ordem o PDF a escreve (a tela mostra na ordem em que a pessoa escreveu). */
export function dicaDaOrdemDaLista(modelo: ModeloResolvido, tipo: ListaDeSiglas["tipo"]): string {
  const palavra = tipo === "listaDeSiglas" ? "siglas" : "símbolos";
  return listaEmOrdemAlfabetica(modelo, tipo)
    ? `Escreva na ordem que quiser: o PDF põe as ${palavra} em ordem alfabética.`
    : `O PDF mantém a ordem em que você escrever os ${palavra}.`;
}
