// O conversor do Markdown com a lista de referências (e, num estilo importado,
// as citações do texto) montada na hora, no mesmo fio: o atalho dos scripts e
// dos testes, que rodam no Node (como word/com-lista.ts). No programa, a lista
// vem do worker da lista.

import { modeloNoIdioma } from "../modelos/idiomas";
import { origemDasCitacoes } from "../citacoes/motor";
import { perfilDeCitacoes } from "../modelos/ponte";
import { doProcessador } from "../conversor/com-lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaMarkdown, type OpcoesDoMarkdown } from "./markdown";
import { pacoteDoMarkdown, type OpcoesDoPacote } from "./pacote";

export interface OpcoesComEstiloDoMarkdown {
  /** O estilo CSL do modelo, já ajustado (modelos/norma.ts): monta a lista quando ela não vem pronta. */
  csl?: string;
}

function comAsProntas<T extends Pick<OpcoesDoMarkdown, "listas" | "citacoes">>(doc: Documento, modelo: ModeloResolvido, opcoes: T & OpcoesComEstiloDoMarkdown): Omit<T, "csl"> {
  const doIdioma = modeloNoIdioma(modelo, doc.dados.idioma);
  const { csl, ...resto } = opcoes;
  const pronto = csl && (!resto.listas || (!resto.citacoes && origemDasCitacoes(perfilDeCitacoes(doIdioma)) === "estilo")) ? doProcessador(doc, doIdioma, csl) : {};
  return { ...resto, listas: resto.listas ?? pronto.listas, citacoes: resto.citacoes ?? pronto.citacoes } as Omit<T, "csl">;
}

/** documentoParaMarkdown com as listas (e as citações de um estilo importado) montadas na hora. */
export const documentoParaMarkdownComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoMarkdown & OpcoesComEstiloDoMarkdown = {}) => documentoParaMarkdown(doc, modelo, comAsProntas(doc, modelo, opcoes));

/** pacoteDoMarkdown com as listas (e as citações de um estilo importado) montadas na hora. */
export const pacoteDoMarkdownComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoPacote & OpcoesComEstiloDoMarkdown) => pacoteDoMarkdown(doc, modelo, comAsProntas(doc, modelo, opcoes));
