// O conversor do Word com a lista de referências (e, num estilo importado, as
// citações do texto) montada na hora, no mesmo fio: o atalho dos scripts e dos
// testes, que rodam no Node (como conversor/com-lista.ts para o Typst). No
// programa, a lista vem do worker da lista e o Word é montado no worker dele.

import { comOQueFalta } from "../conversor/com-lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoDoWord, documentoParaWord, type OpcoesDoWord } from "./word";

export interface OpcoesDoWordComEstilo extends OpcoesDoWord {
  /** O estilo CSL do modelo, já ajustado (modelos/norma.ts): monta a lista quando ela não vem pronta. */
  csl?: string;
}

/** documentoDoWord com as listas (e as citações de um estilo importado) montadas na hora. */
export const documentoDoWordComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWordComEstilo = {}) => documentoDoWord(doc, modelo, comOQueFalta(doc, modelo, opcoes));

/** documentoParaWord com as listas (e as citações de um estilo importado) montadas na hora. */
export const documentoParaWordComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWordComEstilo = {}) => documentoParaWord(doc, modelo, comOQueFalta(doc, modelo, opcoes));
