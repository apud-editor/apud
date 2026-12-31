// O que se arruma no texto de um Markdown antes de ele ser lido (16c).
//
// O leitor de Markdown (mdast) sabe o Markdown comum e o do GitHub. O que o Obsidian e o Pandoc acrescentam
// (os `[[links]]`, os `![[embeds]]`, os `%%comentários%%`, os `::: {#refs}`, as citações) é trocado aqui por algo
// que o leitor entende ou tirado com um aviso para a conferência. Nada disso vale dentro de um bloco de código
// nem de um trecho de código entre crases: eles passam como estão.

import type { AvisoDeFora } from "./forma";
import { comecoDoTexto } from "./forma";
import { FormulasDoMarkdown } from "./formulas-no-markdown";
import { AVISO_DO_SUMARIO_ESCRITO } from "./reconhecer";

/** O começo do código das notas escritas na linha (`^[assim]`), que viram notas comuns do Markdown (16f-2). */
const NOTA_NA_LINHA = "apud-nota-na-linha-";

/**
 * As notas escritas na linha, do Pandoc e do Obsidian (`texto^[a nota]`): cada uma vira uma chamada comum
 * (`[^…]`), e o texto dela vai para `definicoes`, que entram no fim do arquivo. Os colchetes de dentro contam
 * (`^[ver [Silva](url)]`); a nota não atravessa uma linha em branco.
 */
function notasNaLinha(t: string, definicoes: string[]): string {
  let saida = "";
  let i = 0;
  while (i < t.length) {
    const achou = t.indexOf("^[", i);
    if (achou < 0) break;
    let fundo = 0;
    let fim = -1;
    for (let j = achou + 1; j < t.length; j++) {
      const c = t[j];
      if (c === "\\") {
        j++;
        continue;
      }
      if (c === "\n" && /^\n[ \t]*\n/.test(t.slice(j))) break;
      if (c === "[") fundo++;
      else if (c === "]" && --fundo === 0) {
        fim = j;
        break;
      }
    }
    if (fim < 0) {
      saida += t.slice(i, achou + 2);
      i = achou + 2;
      continue;
    }
    const conteudo = t.slice(achou + 2, fim).replace(/\s*\n\s*/g, " ").trim();
    saida += t.slice(i, achou);
    if (conteudo) {
      definicoes.push(conteudo);
      saida += `[^${NOTA_NA_LINHA}${definicoes.length}]`;
    }
    i = fim + 1;
  }
  return saida + t.slice(i);
}


/** Onde o `{#refs}` do Pandoc estava: o leitor troca esta linha pelo bloco da lista de referências. */
export const MARCA_DA_LISTA_DE_REFERENCIAS = "LISTA-DE-REFERENCIAS";

const FORMATO_DE_IMAGEM = /\.(png|jpe?g|gif|webp|svg)$/i;

interface Cerca {
  caractere: string;
  tamanho: number;
  naCitacao: boolean;
  /** O menor recuo das linhas de dentro, quando ela está num item de lista. */
  recuo: number;
}

/** Um trecho entre crases: fecha com o mesmo número delas, e pode ter outras dentro e passar de linha. Uma crase escrita com a barra e
 *  as que não fecham também são achadas, para a seguinte não ser lida como a primeira; só o trecho inteiro tem o grupo. */
const ENTRE_CRASES = /\\[\\`]|(`+)(?!`)(?:[^`\n]|\n(?![ \t>]*\n)|(?!(?<!`)\1(?!`))`)+?(?<!`)\1(?!`)|`+/g;

/** Onde quatro espaços depois de uma linha em branco são do recuo, e não de um código: um item de lista e uma nota de rodapé. */
const COM_RECUO_PROPRIO = /^ {0,3}(?:(?:[-*+]|\d{1,9}[.)])[ \t]|\[\^[^\]\s]+\]:)/;
/** O que começa um bloco novo mesmo encostado na linha de cima; qualquer outra linha continua o parágrafo dela. */
const COMECA_BLOCO = /^ {0,3}(?:#{1,6}(?:[ \t]|$)|>)/;
const RISCO = /^ {0,3}([-*_])[ \t]*(?:\1[ \t]*){2,}$/;

/** Aplica `f` ao texto que está fora dos blocos de código e dos trechos de código entre crases. */
export function foraDoCodigo(texto: string, f: (trecho: string) => string): string {
  const linhas = texto.split("\n");
  const saida: string[] = [];
  let pedaco: string[] = [];
  let cerca: Cerca | null = null;
  /** O texto de antes da linha acabou num item de lista ou numa nota: quatro espaços ali são deles, e não de um código. */
  let naLista = false;
  let depoisDaVazia = true;
  const despejar = () => {
    if (!pedaco.length) return;
    // Os trechos entre crases ficam de fora: o texto parte nelas, e só as partes de fora (as de índice par) passam por `f`.
    const partes = f0(pedaco.join("\n"));
    saida.push(partes);
    pedaco = [];
  };
  const f0 = (t: string) => {
    let pronto = "";
    let desde = 0;
    for (const m of t.matchAll(ENTRE_CRASES)) {
      if (!m[1]) continue;
      pronto += f(t.slice(desde, m.index)) + m[0];
      desde = m.index + m[0].length;
    }
    return pronto + f(t.slice(desde));
  };
  for (const linha of linhas) {
    // A cerca aberta numa citação ou num item acaba com eles, mesmo sem a de fechar.
    if (cerca && linha.trim() && ((cerca.naCitacao && !/^[ \t]*>/.test(linha)) || /^[ \t]*/.exec(linha)![0].replace(/\t/g, "    ").length < cerca.recuo)) cerca = null;
    const naCerca = !!cerca;
    const abre: RegExpExecArray | null = !cerca ? /^((?:[ \t>]|[-*+][ \t]|\d{1,9}[.)][ \t])*)(`{3,}(?!.*`)|~{3,})/.exec(linha) : null;
    if (abre) {
      despejar();
      const naCitacao = abre[1].includes(">");
      const recuo: number = abre[1].replace(/\t/g, "    ").length;
      cerca = { caractere: abre[2][0], tamanho: abre[2].length, naCitacao, recuo: !naCitacao && (recuo > 3 || /\S/.test(abre[1])) ? Math.min(recuo, 2) : 0 };
      saida.push(linha);
    } else if (cerca) {
      saida.push(linha);
      const fecha = new RegExp(`^[ \\t>]*\\${cerca.caractere}{${cerca.tamanho},}[ \\t]*$`);
      if (fecha.test(linha)) cerca = null;
    } else if (depoisDaVazia && !naLista && /^(?: {4}|\t)[ \t]*\S/.test(linha)) {
      // O código escrito só com o recuo, depois de uma linha em branco.
      despejar();
      saida.push(linha);
      continue;
    } else pedaco.push(linha);
    const encostada = !depoisDaVazia;
    depoisDaVazia = !linha.trim();
    if (depoisDaVazia || naCerca) continue;
    if (RISCO.test(linha)) naLista = false;
    else if (COM_RECUO_PROPRIO.test(linha)) naLista = true;
    else if (!/^[ \t]/.test(linha) && (!encostada || abre || COMECA_BLOCO.test(linha))) naLista = false;
  }
  despejar();
  return saida.join("\n");
}

/**
 * Os `::: {#refs}` do Pandoc (e as outras caixas `:::`): as caixas comuns perdem só as linhas `:::` (o conteúdo
 * fica); a `{#refs}`, que o Pandoc troca pela lista de referências, vira a marca da lista quando o arquivo tem as
 * obras (`comObras`) e, sem elas, perde só as linhas `:::` como as outras: as referências escritas dentro dela
 * ficam como texto.
 */
function caixasDoPandoc(texto: string, comObras: boolean): string {
  const saida: string[] = [];
  /** Cada caixa aberta: true quando é a `{#refs}` trocada pela marca (o que há dentro dela não entra). */
  const pilha: boolean[] = [];
  let pulando = 0;
  for (const linha of texto.split("\n")) {
    const abre = /^ {0,3}:{3,}[ \t]*(\{[^}]*\}|\S.*)?$/.exec(linha);
    if (!abre) {
      if (!pulando) saida.push(linha);
      continue;
    }
    if (abre[1] === undefined) {
      // Uma linha só de `:::` fecha a caixa de cima.
      if (pilha.pop()) pulando--;
      continue;
    }
    const troca = comObras && /^\{[^}]*#refs\b/.test(abre[1]);
    pilha.push(troca);
    if (troca) {
      if (!pulando) saida.push("", MARCA_DA_LISTA_DE_REFERENCIAS, "");
      pulando++;
    }
  }
  return saida.join("\n");
}

export interface FontePreparada {
  texto: string;
  /** As fórmulas que saíram do texto, uma por marca (R27b). */
  formulas: FormulasDoMarkdown;
  avisos: AvisoDeFora[];
}

/**
 * Depois de um sinal escrito com a barra (`\\)`), só para as anotações (R15f): `(p. 31\\)` é o texto do trecho, e não a página dele.
 * Quem lê a tira no fim (`semOsLiterais`).
 */
export const LITERAL = "\uE010";
export const semOsLiterais = (t: string): string => t.split(LITERAL).join("");

/** O que muda na leitura das anotações (R15f): o marca-texto e os comentários ficam, e cada sinal com a barra vai marcado. */
function paraAsAnotacoes(trecho: string): string {
  return trecho
    .replace(/(?<![\\=])==(?=[^\s=])((?:\\.|(?!==|\n[ \t>]*\n)[^\\])+?)(?<=\S)==(?!=)/gs, "<mark>$1</mark>")
    .replace(/\\([!-/:-@[-`{-~])/g, `\\$1${LITERAL}`);
}

/**
 * Arruma o texto do Markdown para o leitor. `proteger` é o protetor de citações (pandoc.ts), chamado em cada
 * pedaço de texto de fora do código.
 */
export function prepararAFonte(texto: string, opcoes: { comObras: boolean; proteger: (t: string) => string; anotacoes?: boolean }): FontePreparada {
  const avisos: AvisoDeFora[] = [];
  const unico = texto.replace(/\r\n?/g, "\n");
  // As caixas `:::` primeiro, sobre o texto inteiro (uma caixa vale por vários parágrafos).
  // As fórmulas antes de tudo: o resto as estragaria. Nas anotações, elas são texto.
  const formulas = new FormulasDoMarkdown();
  const semFormulas = opcoes.anotacoes ? unico : foraDoCodigo(unico, (t) => formulas.tirar(t));
  const comCaixas = foraDoCodigo(semFormulas, (t) => caixasDoPandoc(t, opcoes.comObras));
  const definicoes: string[] = [];
  const pronto = foraDoCodigo(comCaixas, (trecho) => {
    let t = trecho;
    // O sumário do Typora e do GitLab (`[TOC]`, `[[_TOC_]]`), numa linha só: o Apud monta o dele.
    t = t.replace(/^[ \t]*(\[toc\]|\[\[_?toc_?\]\]|\$\{toc\})[ \t]*$/gim, (m) => {
      avisos.push({ grupo: "naoVeio", rotulo: AVISO_DO_SUMARIO_ESCRITO, detalhe: m.trim() });
      return "";
    });
    // A nota escrita na linha (`^[assim]`) vira uma nota comum, com o texto no fim do arquivo.
    t = notasNaLinha(t, definicoes);
    // Comentários do Obsidian: %%…%%, que pode atravessar linhas.
    if (!opcoes.anotacoes) t = t.replace(/%%([\s\S]*?)%%/g, (_m, c: string) => {
      const detalhe = c.replace(/\s+/g, " ").trim();
      avisos.push({ grupo: "naoVeio", rotulo: "Comentário", ...(detalhe ? { detalhe } : {}) });
      return "";
    });
    // O que o Obsidian incorpora: ![[imagem.png]] vira uma imagem comum; ![[outra nota]] não tem como vir.
    t = t.replace(/!\[\[([^\]\n]+)\]\]/g, (_m, c: string) => {
      const [alvo, ...opcoesDaImagem] = c.split("|");
      const nome = alvo.split("#")[0].trim();
      if (!FORMATO_DE_IMAGEM.test(nome)) {
        avisos.push({ grupo: "naoVeio", rotulo: "Nota incorporada de outro arquivo", detalhe: nome });
        return "";
      }
      // O que vem depois da barra é a largura (300, 300x200) ou o texto da imagem.
      const alt = opcoesDaImagem.map((o) => o.trim()).find((o) => o && !/^\d+(x\d+)?$/.test(o)) ?? "";
      return `![${alt.replace(/[[\]]/g, "")}](<${nome}>)`;
    });
    // Os links do Obsidian: [[nota]], [[nota|texto]], [[nota#título]]. O texto entra; o nome da nota, só se for outro.
    t = t.replace(/\[\[([^\]\n|]+)(?:\|([^\]\n]+))?\]\]/g, (_m, alvo: string, apelido: string | undefined) => {
      const nota = alvo.trim();
      const texto2 = (apelido ?? nota.replace(/#/g, " > ")).trim() || nota;
      if (apelido !== undefined) avisos.push({ grupo: "naoVeio", rotulo: "Endereço de um link (o texto entrou, o endereço não)", detalhe: `${texto2}: ${nota}` });
      return texto2;
    });
    // O realce do Obsidian (==assim==) é aparência: só o texto entra.
    t = opcoes.anotacoes ? paraAsAnotacoes(t) : t.replace(/==(?=\S)([^=\n]+?)(?<=\S)==/g, "$1");
    // O identificador de bloco do Obsidian (` ^abc123` no fim da linha) não é texto.
    t = t.replace(/[ \t]\^[A-Za-z0-9-]{3,}[ \t]*$/gm, "");
    // Os atributos do Pandoc num título (`# Título {#id .classe}`) não são texto.
    t = t.replace(/^(#{1,6}[ \t].*?)[ \t]+\{[#.][^}\n]*\}[ \t]*$/gm, "$1");
    return opcoes.proteger(t);
  });
  const notas = definicoes.map((d, k) => `[^${NOTA_NA_LINHA}${k + 1}]: ${opcoes.proteger(d)}`);
  return { texto: notas.length ? `${pronto}\n\n${notas.join("\n\n")}\n` : pronto, formulas, avisos: [...formulas.avisos, ...avisos.map((a) => (a.detalhe ? { ...a, detalhe: formulas.devolver(a.detalhe) } : a))] };
}

/** O começo de um texto para dizer onde estava (re-exportado para o leitor). */
export { comecoDoTexto };
