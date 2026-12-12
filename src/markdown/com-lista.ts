// O conversor do Markdown com a lista de referências (e, num estilo importado,
// as citações do texto) montada na hora, no mesmo fio: o atalho dos scripts e
// dos testes, que rodam no Node (como word/com-lista.ts). No programa, a lista
// vem do worker da lista.

import { comOQueFalta } from "../conversor/com-lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaMarkdown, type OpcoesDoMarkdown } from "./markdown";
import { pacoteDoMarkdown, type OpcoesDoPacote } from "./pacote";

export interface OpcoesComEstiloDoMarkdown {
  /** O estilo CSL do modelo, já ajustado (modelos/norma.ts): monta a lista quando ela não vem pronta. */
  csl?: string;
}

/** documentoParaMarkdown com as listas (e as citações de um estilo importado) montadas na hora. */
export const documentoParaMarkdownComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoMarkdown & OpcoesComEstiloDoMarkdown = {}) => documentoParaMarkdown(doc, modelo, comOQueFalta(doc, modelo, opcoes));

/** pacoteDoMarkdown com as listas (e as citações de um estilo importado) montadas na hora. */
export const pacoteDoMarkdownComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoPacote & OpcoesComEstiloDoMarkdown) => pacoteDoMarkdown(doc, modelo, comOQueFalta(doc, modelo, opcoes));
