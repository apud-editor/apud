// O texto corrido em Markdown (6d): os pedaços de um parágrafo, com as marcas,
// viram o texto do .md. Sem nada do modelo: só a escrita.
//
// - As marcas: itálico `*x*`, negrito `**x**`; o sobrescrito, o subscrito e o
//   sublinhado, que o Markdown não tem, saem como `<sup>`, `<sub>` e `<u>` (o
//   Obsidian, o GitHub e o Pandoc leem). O versalete não tem marca.
// - O que o Markdown lê como marca (`* _ [ ] < > ~ | \ ` $ ^ @`) sai com a barra
//   de escape, e o que viraria lista, título ou citação no começo da linha
//   também.
// - O espaço do começo ou do fim de um pedaço marcado fica de fora da marca
//   (`**a **b` não vale em nenhum leitor).
// - O endereço vira link.

import { enderecoQueAbre } from "../documento/texto-limpo";

/** As marcas de um pedaço. */
export interface MarcasDoMarkdown {
  negrito?: boolean;
  italico?: boolean;
  sobrescrito?: boolean;
  subscrito?: boolean;
  sublinhado?: boolean;
}

/** Um pedaço de texto com as mesmas marcas, ou um pedaço já escrito em Markdown (`bruto`: a citação do Pandoc, a chamada da nota). */
export interface Peca {
  texto: string;
  marcas?: MarcasDoMarkdown;
  /** O pedaço é um endereço que se clica. */
  endereco?: string;
  /** Já é Markdown: não leva escape nem marca. */
  bruto?: true;
}

export const pecaBruta = (texto: string): Peca => ({ texto, bruto: true });
export const pecaDeTexto = (texto: string, marcas?: MarcasDoMarkdown): Peca => ({ texto, ...(marcas && Object.keys(marcas).length ? { marcas } : {}) });

/** O texto com a barra de escape nos sinais que o Markdown leria como marca. */
export function escapar(texto: string): string {
  return texto.replace(/[\\`*_[\]<>~|$^]/g, "\\$&").replace(/(^|[^\p{L}\p{N}])@/gu, "$1\\@");
}

/** O começo de uma linha que viraria lista, título, citação ou linha horizontal ganha o escape. */
export function linhaSegura(linha: string): string {
  return linha
    .replace(/^(\s*)([#>+-])(?=\s|$|#)/, "$1\\$2")
    .replace(/^(\s*)(\d+)([.)])(?=\s|$)/, "$1$2\\$3")
    .replace(/^(\s*)([=-]{3,})\s*$/, (_, e: string, s: string) => `${e}\\${s}`);
}

const MARCAS: (keyof MarcasDoMarkdown)[] = ["negrito", "italico", "sobrescrito", "subscrito", "sublinhado"];
const mesmasMarcas = (a: Peca, b: Peca) => MARCAS.every((m) => !!a.marcas?.[m] === !!b.marcas?.[m]);

/** Os pedaços vizinhos com as mesmas marcas viram um só (`*a**b*` não vale). */
function juntar(pecas: Peca[]): Peca[] {
  const saida: Peca[] = [];
  for (const p of pecas) {
    const ultima = saida[saida.length - 1];
    if (ultima && !ultima.bruto && !p.bruto && !ultima.endereco && !p.endereco && mesmasMarcas(ultima, p)) ultima.texto += p.texto;
    else saida.push({ ...p });
  }
  return saida;
}

/** O texto de um pedaço dentro das marcas dele. */
function comMarcas(escrito: string, m: MarcasDoMarkdown | undefined): string {
  if (!m) return escrito;
  // Sem nada além de espaço, a marca não tem o que marcar.
  if (!escrito.trim()) return escrito;
  const [, antes, miolo, depois] = /^(\s*)([\s\S]*?)(\s*)$/.exec(escrito)!;
  let s = miolo;
  if (m.italico && m.negrito) s = `***${s}***`;
  else if (m.negrito) s = `**${s}**`;
  else if (m.italico) s = `*${s}*`;
  if (m.sublinhado) s = `<u>${s}</u>`;
  if (m.sobrescrito) s = `<sup>${s}</sup>`;
  if (m.subscrito) s = `<sub>${s}</sub>`;
  return `${antes}${s}${depois}`;
}

/** O endereço de um link: o espaço e os parênteses, que fechariam o link antes da hora, saem com o código deles. */
export const destinoDoLink = (endereco: string): string => endereco.replace(/[\s()<>|]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);

/** O caminho de um arquivo ao lado do .md como o link o escreve: cada pedaço com o código do que não vale num endereço. */
export const caminhoDoLink = (caminho: string): string => caminho.split("/").map((p) => destinoDoLink(encodeURIComponent(p).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))).join("/");

/** O endereço como link: o próprio endereço entre `<>`, ou o texto com o endereço. */
function comLink(texto: string, endereco: string, m: MarcasDoMarkdown | undefined): string {
  const url = endereco.trim();
  if (texto.trim() === url) return `<${url}>`;
  const destino = destinoDoLink(url);
  return `[${comMarcas(escapar(texto), m)}](${destino})`;
}

export interface OpcoesDaEscrita {
  /** O que vale uma quebra de linha dentro do texto ("\\\n" no parágrafo, " " no título, "<br>" na tabela). */
  quebra?: string;
  /** Os pedaços de um parágrafo têm o escape do começo da linha; o de um título ou de uma célula, não. */
  comecoDeLinha?: boolean;
}

/** Os pedaços como o texto de uma linha, ou de um parágrafo, em Markdown. */
export function escrever(pecas: Peca[], opcoes: OpcoesDaEscrita = {}): string {
  const quebra = opcoes.quebra ?? "\\\n";
  const texto = juntar(pecas)
    .map((p) => {
      if (p.bruto) return p.texto;
      // Só http, https e mailto viram link (R0c-1): outro começo (como "javascript:") sai como texto.
      const endereco = enderecoQueAbre(p.endereco);
      if (endereco) return comLink(p.texto, endereco, p.marcas);
      return comMarcas(escapar(p.texto).replace(/\r?\n/g, quebra), p.marcas);
    })
    .join("");
  if (!(opcoes.comecoDeLinha ?? true)) return texto;
  return texto
    .split("\n")
    .map(linhaSegura)
    .join("\n");
}

/** Os pedaços com uma marca a mais (o destaque de um número, de um rótulo, de um termo). */
export const marcar = (pecas: Peca[], extra: MarcasDoMarkdown): Peca[] => pecas.map((p) => (p.bruto ? p : { ...p, marcas: { ...p.marcas, ...extra } }));

/** Se há algo escrito nos pedaços. */
export const temTexto = (pecas: Peca[]): boolean => pecas.some((p) => p.bruto || p.texto.trim() !== "");
