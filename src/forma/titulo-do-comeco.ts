// O título do trabalho no começo do texto, com o modelo (R14h): quando um
// trabalho novo começa por ele, quando ele saía num trabalho de antes da versão
// 55 e o "só este" que ele leva num modelo que numera os títulos. O que ele é no
// texto está em documento/titulo-do-comeco.ts.

import { comTexto, pecasDe, textoDe } from "../documento/lista";
import { ehTexto, textoSimples, type Bloco, type DadosDoTrabalho, type Documento, type Excecoes, type TipoDeTrabalho, type Titulo } from "../documento/modelo";
import { comoNoTexto, tituloPorExtensoEmTrechos } from "../documento/titulo-com-forma";
import { DO_COMECO, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { valorNoBloco } from "../modelos/excecoes";
import { comecaEmPaginaNova, numeraSozinho } from "../modelos/titulos";
import type { ModeloResolvido } from "../modelos/tipos";
import { paginaDeTituloPropria } from "./abertura";

/** A regra do modelo ("Trabalho novo começa pelo título"): o elemento e o nome com que ela fica gravada. */
export const ELEMENTO_DO_TITULO_NO_COMECO = "titulos.repetido";
export const REPETIR_NO_COMECO = "repetir no começo do texto";

/** O modelo pede o título no começo do texto. `excecoes`: o "só este" que um trabalho de antes da versão 55 podia ter. */
export function pedeOTituloNoComeco(modelo: ModeloResolvido, excecoes?: Excecoes): boolean {
  const v = valorNoBloco(modelo, ELEMENTO_DO_TITULO_NO_COMECO, REPETIR_NO_COMECO, excecoes)?.valor;
  return v?.tipo === "simnao" && v.valor;
}

/** O texto já começa pelo título do trabalho, com ou sem o subtítulo. Os acentos, as maiúsculas e o que é vazio não contam. */
export function comecaPeloTitulo(d: DadosDoTrabalho, texto: readonly Bloco[], tambemNumParagrafo = false): boolean {
  const primeiro = texto.find((b) => !(b.tipo === "paragrafo" && !b.trechos.some((t) => !ehTexto(t) || t.texto.trim())));
  if (primeiro?.tipo !== "titulo" && !(tambemNumParagrafo && primeiro?.tipo === "paragrafo")) return false;
  const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const escrito = simples(textoSimples(primeiro.trechos));
  return escrito === simples(d.titulo) || escrito === simples(tituloPorExtenso(d));
}

/**
 * O título cabe no começo do texto: o trabalho tem título, o texto ainda não
 * começa por ele e a página de título não fica no alto da primeira página do
 * texto, onde ela já o mostra (MLA).
 */
export function cabeOTituloNoComeco(doc: Pick<Documento, "blocos" | "dados">, modelo: ModeloResolvido, tambemNumParagrafo = false): boolean {
  if (!doc.dados.titulo.trim() || comecaPeloTitulo(doc.dados, textoDe(doc), tambemNumParagrafo)) return false;
  return paginaDeTituloPropria(modelo) || !pecasDe(doc).some((b) => b.tipo === "paginaDeTitulo");
}

const pedidos = (modelo: ModeloResolvido, tipo: TipoDeTrabalho): Record<string, boolean> => ({
  "numerar sozinho": numeraSozinho(modelo, 1),
  "página nova": comecaEmPaginaNova(modelo, 1, tipo),
});

/** O "só este" do título do começo neste modelo: sem número e sem página nova, só onde o modelo os põe nos títulos. */
export function excecoesDoComeco(modelo: ModeloResolvido, tipo: TipoDeTrabalho): Excecoes | undefined {
  const pede = pedidos(modelo, tipo);
  const lista = Object.entries(DO_COMECO).filter(([nome]) => pede[nome]);
  return lista.length ? Object.fromEntries(lista) : undefined;
}

/**
 * O "só este" do título do começo quando o modelo (ou o tipo do trabalho) muda:
 * entra o que o modelo passou a pôr nos títulos, e sai o que ele não põe mais. O
 * que a pessoa ligou de propósito fica como está.
 */
export function excecoesNoOutroModelo(excecoes: Excecoes | undefined, antes: { modelo: ModeloResolvido; tipo: TipoDeTrabalho }, depois: { modelo: ModeloResolvido; tipo: TipoDeTrabalho }): Excecoes | undefined {
  const pedia = pedidos(antes.modelo, antes.tipo);
  const pede = pedidos(depois.modelo, depois.tipo);
  const novas: Excecoes = { ...excecoes };
  for (const [nome, valor] of Object.entries(DO_COMECO)) {
    if (!pede[nome] && novas[nome] === valor) delete novas[nome];
    else if (pede[nome] && !pedia[nome] && !(nome in novas)) novas[nome] = valor;
  }
  return Object.keys(novas).length ? novas : undefined;
}

/** O bloco do título do trabalho, com a marca, como o programa o põe no começo do texto. */
export function blocoDoTituloNoComeco(dados: DadosDoTrabalho, modelo: ModeloResolvido): Titulo {
  const excecoes = excecoesDoComeco(modelo, dados.tipo);
  return { tipo: "titulo", nivel: 1, doTrabalho: true, trechos: comoNoTexto(tituloPorExtensoEmTrechos(dados)), ...(excecoes ? { excecoes } : {}) };
}

/** O documento com o título do trabalho no começo do texto (depois da Abertura). */
export const comOTituloNoComeco = <D extends Pick<Documento, "blocos" | "dados">>(doc: D, modelo: ModeloResolvido): D => comTexto(doc, [blocoDoTituloNoComeco(doc.dados, modelo), ...textoDe(doc)]);

/**
 * O texto de um trabalho novo, que começa pelo título quando o modelo o pede. O
 * texto trazido de um arquivo que já começa por ele, num título ou num parágrafo,
 * fica como veio: nunca são dois.
 */
export const comecandoPeloTitulo = <D extends Pick<Documento, "blocos" | "dados">>(doc: D, modelo: ModeloResolvido): D =>
  pedeOTituloNoComeco(modelo) && cabeOTituloNoComeco(doc, modelo, true) ? comOTituloNoComeco(doc, modelo) : doc;

/**
 * Um documento de antes da versão 55: até ali, o título repetido era uma linha
 * que não ficava no texto. Onde ela saía (o modelo pedia, ou o "só este" dela, e
 * o título cabia), o bloco entra no mesmo lugar; onde não saía, nada entra.
 */
export const comOTituloQueSaia = <D extends Pick<Documento, "blocos" | "dados">>(doc: D, modelo: ModeloResolvido, excecoes: Excecoes | undefined): D =>
  pedeOTituloNoComeco(modelo, excecoes) && cabeOTituloNoComeco(doc, modelo) ? comOTituloNoComeco(doc, modelo) : doc;
