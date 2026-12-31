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
  /** R27d-1: código de programação, entre crases; nada dele leva escape. */
  codigo?: boolean;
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
  /** O pedaço é uma fórmula (R27a-1): ela em texto legível, para onde só cabe texto (o texto alternativo da imagem). */
  formula?: string;
}

/** Uma crase a mais do que as que o texto tem seguidas, e nunca menos que `minimo`. */
export const crasesPara = (texto: string, minimo: number): string => "`".repeat(Math.max(minimo, ...[...texto.matchAll(/`+/g)].map((m) => m[0].length + 1)));

/** O texto entre crases. O espaço de folga separa as crases dele; quem lê tira um de cada lado, e por isso ele também guarda os do texto. */
export function entreCrases(texto: string): string {
  const crases = crasesPara(texto, 1);
  const folga = /^`|`$/.test(texto) || (/^ [\s\S]* $/.test(texto) && texto.trim()) ? " " : "";
  return `${crases}${folga}${texto}${folga}${crases}`;
}

export const pecaBruta = (texto: string): Peca => ({ texto, bruto: true });
export const pecaDeTexto = (texto: string, marcas?: MarcasDoMarkdown): Peca => ({ texto, ...(marcas && Object.keys(marcas).length ? { marcas } : {}) });

/** O começo de um endereço solto no texto: `http://`, `https://` ou `www.`, depois de algo que não é letra nem número. */
const ENDERECO_SOLTO = /(?<![\p{L}\p{N}])(?:https?:\/\/|www\.)[^\s<>]+/giu;

/** O texto com a barra de escape nos sinais que o Markdown leria como marca; `sublinhado: false` deixa o `_` sem a barra (o de um endereço `www.`). */
function escaparSinais(texto: string, sublinhado = true): string {
  return texto
    .replace(sublinhado ? /[\\`*_[\]<>~|$^]/g : /[\\`*[\]<>~|$^]/g, "\\$&")
    .replace(/(^|[^\p{L}\p{N}])@/gu, "$1\\@")
    .replace(/&(?=#?[A-Za-z0-9]+;)/g, "\\&")
    // O comentário e o destaque do Obsidian (`%%x%%` some da página, `==x==` pinta): R17c. Num endereço, a barra o quebraria.
    .replace(sublinhado ? /%{2,}|={2,}/g : /(?!)/g, (s) => s.replace(/./g, "\\$&"));
}

/** O endereço sem a pontuação que vem colada depois dele (o ponto da frase, a vírgula, o parêntese que fecha o de fora). */
function semAPontuacaoDoFim(endereco: string): string {
  let fim = endereco.length;
  const conta = (c: string) => [...endereco.slice(0, fim)].filter((x) => x === c).length;
  while (fim > 0) {
    const c = endereco[fim - 1];
    if (/[.,;:!?'"]/.test(c) || (c === ")" && conta(")") > conta("(")) || (c === "]" && conta("]") > conta("["))) fim--;
    else break;
  }
  return endereco.slice(0, fim);
}

/**
 * O texto com a barra de escape nos sinais que o Markdown leria como marca. O
 * endereço solto (`https://…`) não leva barra no meio, que o quebraria: vai
 * entre `<>` (o `www.` vai como está, só sem a barra do `_`). `dentroDeLink`
 * (o texto de um link, que não aceita outro link dentro) escapa tudo.
 */
export function escapar(texto: string, dentroDeLink = false): string {
  if (dentroDeLink) return escaparSinais(texto);
  let saida = "";
  let desde = 0;
  for (const m of texto.matchAll(ENDERECO_SOLTO)) {
    const endereco = semAPontuacaoDoFim(m[0]);
    // Só o começo do endereço, sem mais nada depois (`https://.`): fica como texto.
    if (/^(?:https?:\/\/|www\.)$/i.test(endereco)) continue;
    saida += escaparSinais(texto.slice(desde, m.index));
    saida += /^www\./i.test(endereco) ? escaparSinais(endereco, false) : `<${endereco.replace(/\|/g, "%7C")}>`;
    desde = m.index! + endereco.length;
  }
  return saida + escaparSinais(texto.slice(desde));
}

/**
 * O começo de uma linha que viraria lista, título, citação, linha horizontal ou
 * o sublinhado de um título ganha o escape, e o espaço e o tab do começo saem
 * (quatro deles viram bloco de código; no começo de uma linha, o resto não vale nada).
 */
export function linhaSegura(linha: string): string {
  return linha
    .replace(/^[ \t]+/, "")
    .replace(/^([#>+-])(?=\s|$|#)/, "\\$1")
    .replace(/^(\d+)([.)])(?=\s|$)/, "$1\\$2")
    .replace(/^:::/, "\\:::")
    .replace(/^(=+|-+)[ \t]*$/, "\\$1");
}

/** A linha de título (`#` a `#####`): um ` #` no fim do texto seria lido como o fim do título, e leva a barra. */
export const linhaDeTitulo = (nivel: number, texto: string): string => `${"#".repeat(nivel)} ${texto.replace(/(^|[ \t])(#+)$/, (_, antes: string, marcas: string) => `${antes}${marcas.replace(/#/g, "\\#")}`)}`;

const MARCAS: (keyof MarcasDoMarkdown)[] = ["codigo", "negrito", "italico", "sobrescrito", "subscrito", "sublinhado"];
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

const PONTUACAO = /^[\p{P}\p{S}]$/u;
const primeira = (s: string): string => [...s][0] ?? "";
const ultima = (s: string): string => [...s.slice(-2)].pop() ?? "";
/** Do lado de fora. O emoji conta como letra: há leitor que o vê assim, e o HTML vale em todos. */
const ehLetra = (c: string): boolean => c !== "" && !/\s/.test(c) && (c.length > 1 || !PONTUACAO.test(c));

/**
 * Se os asteriscos valem entre o que está dentro e o que está fora deles. A regra do Markdown: com pontuação do lado de
 * dentro e letra do lado de fora (`**“x”**y`), eles não abrem nem fecham, e apareceriam escritos na página (R17c).
 */
const asteriscosValem = (dentro: string, fora: string): boolean => !(PONTUACAO.test(dentro) && ehLetra(fora));

/** O texto de um pedaço dentro das marcas dele. `antesDele` e `depoisDele`: a letra vizinha de cada lado ("" quando não há). `colado`: outro pedaço com asteriscos encosta neste. */
function comMarcas(escrito: string, m: MarcasDoMarkdown | undefined, antesDele = "", depoisDele = "", colado = false): string {
  if (!m) return escrito;
  // Sem nada além de espaço, a marca não tem o que marcar.
  if (!escrito.trim()) return escrito;
  const [, antes, miolo, depois] = /^(\s*)([\s\S]*?)(\s*)$/.exec(escrito)!;
  let s = miolo;
  // Com `<u>`, `<sup>` ou `<sub>` em volta, o vizinho dos asteriscos é o sinal deles, e não a letra.
  const embrulhado = m.sublinhado || m.sobrescrito || m.subscrito;
  if (!embrulhado && (m.italico || m.negrito) && ((colado && m.italico && m.negrito) || !(asteriscosValem(primeira(miolo), antes ? "" : antesDele) && asteriscosValem(ultima(miolo), depois ? "" : depoisDele)))) {
    if (m.italico) s = `<em>${s}</em>`;
    if (m.negrito) s = `<strong>${s}</strong>`;
  } else if (m.italico && m.negrito) s = `***${s}***`;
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
  return `[${comMarcas(escapar(texto, true), m)}](${destino})`;
}

export interface OpcoesDaEscrita {
  /** O que vale uma quebra de linha dentro do texto ("\\\n" no parágrafo, " " no título, "<br>" na tabela). */
  quebra?: string;
  /** Os pedaços de um parágrafo têm o escape do começo da linha; o de um título ou de uma célula, não. */
  comecoDeLinha?: boolean;
  /** Numa célula, a barra em pé leva a de escape também dentro do código: o leitor de tabelas a tira. */
  naCelula?: boolean;
  /** O que vai no começo de cada linha depois da primeira, já depois do escape (o recuo do item de uma lista). */
  recuo?: string;
}

/** Os pedaços como o texto de uma linha, ou de um parágrafo, em Markdown. */
export function escrever(pecas: Peca[], opcoes: OpcoesDaEscrita = {}): string {
  const quebra = opcoes.quebra ?? "\\\n";
  const juntas = juntar(pecas).filter((p) => p.texto);
  const doCodigo = (t: string) => entreCrases(t.replace(/\r?\n/g, " ")).replace(opcoes.naCelula ? /\|/g : /(?!)/g, "\\|");
  const escritos = juntas.map((p) => (!p.bruto && p.marcas?.codigo ? doCodigo(p.texto) : p.bruto || enderecoQueAbre(p.endereco) ? p.texto : escapar(p.texto).replace(/\r?\n/g, quebra)));
  // A letra vizinha de um pedaço. O link e o pedaço com `<u>`, `<sup>` ou `<sub>` começam e acabam num sinal, e não numa letra.
  const vizinha = (k: number, borda: (s: string) => string): string => {
    const p = juntas[k];
    if (!p) return "";
    const m = p.marcas;
    const comSinal = !p.bruto && (enderecoQueAbre(p.endereco) || ((m?.sublinhado || m?.sobrescrito || m?.subscrito) && !/\s/.test(borda(escritos[k]))));
    return comSinal ? "<" : borda(escritos[k]);
  };
  /** Se o pedaço e o seguinte dele têm asteriscos encostados: `***a****b*`, que os leitores não separam certo. */
  const encosta = (k: number): boolean => {
    const comAsteriscos = (p: Peca | undefined) => !!p && !p.bruto && !enderecoQueAbre(p.endereco) && !!(p.marcas?.negrito || p.marcas?.italico) && !(p.marcas.sublinhado || p.marcas.sobrescrito || p.marcas.subscrito);
    return comAsteriscos(juntas[k]) && comAsteriscos(juntas[k + 1]) && !/\s$/.test(escritos[k]) && !/^\s/.test(escritos[k + 1]);
  };
  const texto = juntas
    .map((p, k) => {
      // Duas fórmulas encostadas, ou uma encostada num algarismo, os leitores não separam: um comentário vazio, que não aparece, as separa.
      if (p.formula !== undefined && (juntas[k + 1]?.formula !== undefined || /^\d/.test(escritos[k + 1] ?? ""))) return `${p.texto}<!-- -->`;
      if (p.bruto) return p.texto;
      // Só http, https e mailto viram link (R0c-1): outro começo (como "javascript:") sai como texto.
      const endereco = enderecoQueAbre(p.endereco);
      if (endereco) return comLink(p.texto, endereco, p.marcas);
      return comMarcas(escritos[k], p.marcas, vizinha(k - 1, ultima), vizinha(k + 1, primeira), encosta(k - 1) || encosta(k));
    })
    .join("");
  const linhas = texto.split("\n");
  const seguras = (opcoes.comecoDeLinha ?? true) ? linhas.map(linhaSegura) : linhas;
  return seguras.map((l, k) => (k && opcoes.recuo ? `${opcoes.recuo}${l}` : l)).join("\n");
}

/** Os pedaços com uma marca a mais (o destaque de um número, de um rótulo, de um termo). */
export const marcar = (pecas: Peca[], extra: MarcasDoMarkdown): Peca[] => pecas.map((p) => (p.bruto ? p : { ...p, marcas: { ...p.marcas, ...extra } }));

/** Se há algo escrito nos pedaços. */
export const temTexto = (pecas: Peca[]): boolean => pecas.some((p) => p.bruto || p.texto.trim() !== "");
