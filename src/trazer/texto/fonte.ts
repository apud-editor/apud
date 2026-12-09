// O que se arruma no texto de um Markdown antes de ele ser lido (16c).
//
// O leitor de Markdown (mdast) sabe o Markdown comum e o do GitHub. O que o Obsidian e o Pandoc acrescentam
// (os `[[links]]`, os `![[embeds]]`, os `%%comentários%%`, os `::: {#refs}`, as citações) é trocado aqui por algo
// que o leitor entende ou tirado com um aviso para a conferência. Nada disso vale dentro de um bloco de código
// nem de um trecho de código entre crases: eles passam como estão.

import type { AvisoDeFora } from "./forma";
import { comecoDoTexto } from "./forma";

/** Onde o `{#refs}` do Pandoc estava: o leitor troca esta linha pelo bloco da lista de referências. */
export const MARCA_DA_LISTA_DE_REFERENCIAS = "LISTA-DE-REFERENCIAS";

const FORMATO_DE_IMAGEM = /\.(png|jpe?g|gif|webp|svg)$/i;

/** Aplica `f` ao texto que está fora dos blocos de código e dos trechos de código entre crases. */
export function foraDoCodigo(texto: string, f: (trecho: string) => string): string {
  const linhas = texto.split("\n");
  const saida: string[] = [];
  let pedaco: string[] = [];
  let cerca: { caractere: string; tamanho: number } | null = null;
  const despejar = () => {
    if (!pedaco.length) return;
    // Os trechos entre crases ficam de fora: o texto parte nelas, e só as partes de fora (as de índice par) passam por `f`.
    const partes = f0(pedaco.join("\n"));
    saida.push(partes);
    pedaco = [];
  };
  const f0 = (t: string) => t.split(/(`+[^`\n]*?`+)/).map((p, i) => (i % 2 ? p : f(p))).join("");
  for (const linha of linhas) {
    const abre: RegExpExecArray | null = !cerca ? /^ {0,3}(`{3,}|~{3,})/.exec(linha) : null;
    if (abre) {
      despejar();
      cerca = { caractere: abre[1][0], tamanho: abre[1].length };
      saida.push(linha);
    } else if (cerca) {
      saida.push(linha);
      const fecha = new RegExp(`^ {0,3}\\${cerca.caractere}{${cerca.tamanho},}[ \\t]*$`);
      if (fecha.test(linha)) cerca = null;
    } else pedaco.push(linha);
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
  avisos: AvisoDeFora[];
}

/**
 * Arruma o texto do Markdown para o leitor. `proteger` é o protetor de citações (pandoc.ts), chamado em cada
 * pedaço de texto de fora do código.
 */
export function prepararAFonte(texto: string, opcoes: { comObras: boolean; proteger: (t: string) => string }): FontePreparada {
  const avisos: AvisoDeFora[] = [];
  const unico = texto.replace(/\r\n?/g, "\n");
  // As caixas `:::` primeiro, sobre o texto inteiro (uma caixa vale por vários parágrafos).
  const comCaixas = foraDoCodigo(unico, (t) => caixasDoPandoc(t, opcoes.comObras));
  const pronto = foraDoCodigo(comCaixas, (trecho) => {
    let t = trecho;
    // Comentários do Obsidian: %%…%%, que pode atravessar linhas.
    t = t.replace(/%%([\s\S]*?)%%/g, (_m, c: string) => {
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
    t = t.replace(/==(?=\S)([^=\n]+?)(?<=\S)==/g, "$1");
    // O identificador de bloco do Obsidian (` ^abc123` no fim da linha) não é texto.
    t = t.replace(/[ \t]\^[A-Za-z0-9-]{3,}[ \t]*$/gm, "");
    // Os atributos do Pandoc num título (`# Título {#id .classe}`) não são texto.
    t = t.replace(/^(#{1,6}[ \t].*?)[ \t]+\{[#.][^}\n]*\}[ \t]*$/gm, "$1");
    return opcoes.proteger(t);
  });
  return { texto: pronto, avisos };
}

/** O começo de um texto para dizer onde estava (re-exportado para o leitor). */
export { comecoDoTexto };
