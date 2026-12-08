// O conversor do Word com a lista de referências (e, num estilo importado, as
// citações do texto) montada na hora, no mesmo fio: o atalho dos scripts e dos
// testes, que rodam no Node (como conversor/com-lista.ts para o Typst). No
// programa, a lista vem do worker da lista e o Word é montado no worker dele.

import { modeloNoIdioma } from "../modelos/idiomas";
import { origemDasCitacoes } from "../citacoes/motor";
import { perfilDeCitacoes } from "../modelos/ponte";
import { doProcessador } from "../conversor/com-lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoDoWord, documentoParaWord, type OpcoesDoWord } from "./word";

export interface OpcoesDoWordComEstilo extends OpcoesDoWord {
  /** O estilo CSL do modelo, já ajustado (modelos/norma.ts): monta a lista quando ela não vem pronta. */
  csl?: string;
}

function comAsProntas(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWordComEstilo): OpcoesDoWord {
  const doIdioma = modeloNoIdioma(modelo, doc.dados.idioma);
  const { csl, ...resto } = opcoes;
  const pronto = csl && (!resto.listas || (!resto.citacoes && origemDasCitacoes(perfilDeCitacoes(doIdioma)) === "estilo")) ? doProcessador(doc, doIdioma, csl) : {};
  return { ...resto, listas: resto.listas ?? pronto.listas, citacoes: resto.citacoes ?? pronto.citacoes };
}

/** documentoDoWord com as listas (e as citações de um estilo importado) montadas na hora. */
export const documentoDoWordComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWordComEstilo = {}) => documentoDoWord(doc, modelo, comAsProntas(doc, modelo, opcoes));

/** documentoParaWord com as listas (e as citações de um estilo importado) montadas na hora. */
export const documentoParaWordComLista = (doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesDoWordComEstilo = {}) => documentoParaWord(doc, modelo, comAsProntas(doc, modelo, opcoes));
