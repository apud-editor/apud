// O título de uma obra que vem de fora (R27e-3): do BibTeX, do RIS, do CSL-JSON e da busca pelo DOI. A fórmula, o sobrescrito e o
// subscrito entram como tais; o que cabe em letras ("⁴He", "ΛCDM") entra em letras; e o cifrão de um preço continua um cifrão.
//
// Entre a leitura do arquivo e a obra, a fórmula viaja dentro do texto, entre dois sinais que ninguém escreve: o que está no meio é
// o código dela, em algarismos, que a citation-js atravessa sem ler. `textoDeFora` mostra o texto legível em qualquer campo, e
// `tituloDeFora` devolve os trechos.

import type { Trecho } from "../documento/modelo";
import { doTex, semPontas } from "../equacoes/de-fora";
import { doMathml, textoDoMathml } from "../equacoes/do-mathml";
import { formulaEmTexto } from "../equacoes/texto";
import { semSinais } from "../citacoes/titulo-marcado";
import { comBarra, ehFrase, formulaEntreCifroes, temComandoOuIndice } from "./texto/formulas-no-markdown";

const ABRE = "\uE012";
/** O código que não deu para ler: entra como está escrito, com aviso. */
const ABRE_O_NAO_LIDO = "\uE013";
const FECHA = "\uE014";
const GUARDADAS = /([\uE012\uE013])([0-9a-f]*)\uE014/gi;

const emAlgarismos = (s: string): string => Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("");
const dosAlgarismos = (s: string): string => (s.match(/.{4}/g) ?? []).map((h) => String.fromCharCode(parseInt(h, 16))).join("");

/** A fórmula como ela viaja dentro do texto de um campo. */
export const formulaGuardada = (codigo: string): string => ABRE + emAlgarismos(codigo) + FECHA;
/** O texto com cada fórmula guardada trocada pelo que `f` diz. */
export const trocarGuardadas = (texto: string, f: (codigo: string) => string): string => texto.replace(GUARDADAS, (_m, _a, c: string) => f(dosAlgarismos(c)));

/** O texto de fora sem os sinais que só o programa põe. */
export const semSinaisDeDentro = (texto: string): string => semSinais(texto).replace(/[\uE012-\uE014]/g, "");

// ---------------------------------------------------------------------------
// O que cabe em letras

const UM_INDICE = String.raw`[\^_](?:[\d+\-]|\{[\d+\-]+\}|\\circ(?![A-Za-z])|\{\s*\\circ\s*\})`;
const INDICE = new RegExp(UM_INDICE, "g");
/** O de cima e o de baixo na mesma letra não cabem em letras: um iria depois do outro. */
const DOIS_INDICES = new RegExp(`${UM_INDICE}\\s*[\\^_]`);
const NOME_RETO = /\\(?:mathrm|text|textrm)\s*\{[A-Za-z0-9 .-]*\}/g;
/** Uma substância simples: "CO2", "Ca^{2+}", "^{4}He". */
const SUBSTANCIA = /^\\ce\s*\{\s*(?:\^\{?\d+\}?)?(?:[A-Z][a-z]?\d*|\((?:[A-Z][a-z]?\d*)+\)\d*)+(?:\^\{?\d*[+-]\}?)?\s*\}$/;
/** Os espaços do LaTeX, que as letras também têm. */
const ESPACO = /\\[,;: ]|~/g;

const umSinal = (comando: string): boolean => !doGrande.has(comando) && [...formulaEmTexto({ formula: `\\${comando}` })].length === 1;
/** Sozinhos, pedem os limites, que não cabem em letras. */
const doGrande = new Set(["sum", "prod", "int", "iint", "iiint", "oint", "bigcup", "bigcap", "bigoplus", "bigotimes"]);

/** A fórmula é só um símbolo, um número, uma conta de uma linha: escrita em letras, ela fica igual ("⁴", "Λ", "10⁻³", "p < 0,05"). */
export function cabeEmLetras(codigo: string): boolean {
  if (SUBSTANCIA.test(codigo.trim())) return true;
  if (DOIS_INDICES.test(codigo)) return false;
  const resto = codigo
    .replace(INDICE, "")
    .replace(NOME_RETO, "")
    .replace(ESPACO, " ")
    .replace(/\\([A-Za-z]+)/g, (todo, comando: string) => (umSinal(comando) ? "" : todo))
    .replace(/\{\s*\}/g, "");
  return /^[\p{L}\p{N}\s+\-=<>.,;:/()'|!*×·±→≤≥≈∼−°]*$/u.test(resto);
}

/** Uma fórmula de fora como ela entra: em letras, guardada para virar uma fórmula, ou o código dela, com aviso. */
function comoEntra(codigo: string, sempre = false): string {
  const lida = doTex(codigo);
  if (!lida) return ABRE_O_NAO_LIDO + emAlgarismos(semPontas(codigo)) + FECHA;
  if (!sempre && cabeEmLetras(lida.codigo)) return formulaEmTexto({ formula: lida.codigo });
  return formulaGuardada(lida.codigo);
}

// ---------------------------------------------------------------------------
// As fórmulas escritas em LaTeX

const equilibrado = (s: string): boolean => {
  let abertas = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\") i++;
    else if (s[i] === "{") abertas++;
    else if (s[i] === "}" && --abertas < 0) return false;
  }
  return !abertas;
};
const procurar = (t: string, fim: string, i: number): number => {
  for (let j = t.indexOf(fim, i); j >= 0; j = t.indexOf(fim, j + 1)) if (!comBarra(t, j)) return j;
  return -1;
};
/** O fim do que está entre chaves a partir de `i`; -1 se ali não abre uma chave, ou se ela não fecha. */
function fimDasChaves(t: string, i: number): number {
  if (t[i] !== "{") return -1;
  let abertas = 0;
  for (let j = i; j < t.length; j++) {
    if (t[j] === "\\") j++;
    else if (t[j] === "{") abertas++;
    else if (t[j] === "}" && !--abertas) return j + 1;
  }
  return -1;
}
/** Os comandos que são uma fórmula mesmo fora dos cifrões, com quantas caixas cada um tem. */
const COMANDO_SOLTO = /^\\(ce|ensuremath|qty|SI|unit|si|num)(?![A-Za-z])\s*/;
const DUAS_CAIXAS = new Set(["qty", "SI"]);

// No BibTeX, o cifrão sem barra é sempre de matemática: o de um sinal só ("$<$5 years", "1$-$2", "n$=$5"), o de uma letra com
// espaços ("$ x $") e o de palavras ("$E. coli$"). Só o que parece um preço fica como está: "$5 and $10".
/** Só sinais, ou o que acaba num sinal de conta e não começa por um número ("n=", "p<"). */
const SO_SINAIS = /^[\s<>=+\-–±·*/|:.,;()]+$|^\s*\p{L}[^$]*[<>=]\s*$/u;
const UMA_LETRA = /^\s*\p{L}\s*$/u;
/** Um índice com letras, solto do que vem antes ("19$^{th}$", "k$_B$T", "T$_{\\rm c}$"): é um texto levantado ou abaixado. */
const INDICE_DE_LETRAS = /^\s*([\^_])\s*(?:([A-Za-z])|\{\s*(?:\\(?:rm|it|textrm|mathrm|text)(?![A-Za-z])\s*)?\{?\s*([A-Za-z][A-Za-z0-9 ,.+-]*?)\s*\}{1,2})\s*$/;
/** Um sinal ou um acento do texto posto entre cifrões ("Prozac$^{\\textregistered}$", "$\\'e$"): os cifrões saem, e a citation-js o lê. */
const SINAL_DE_TEXTO = /^\s*\^?\s*\{?\s*(\\text(?:registered|trademark|copyright)|\\['`^"~=.]\s*(?:\{\\?\p{L}\}|\p{L}))\s*(?:\{\})?\s*\}?\s*$/u;

/** O código, sozinho, viria do BibTeX como letras com um índice, e não como fórmula. */
export const ehIndiceDeLetras = (codigo: string): boolean => INDICE_DE_LETRAS.test(codigo);

interface Achada {
  codigo: string;
  fim: number;
  /** É uma fórmula mesmo se couber em letras. */
  sempre?: boolean;
  /** Entra como texto, e não como fórmula: já como o formato o escreve. */
  texto?: string;
}

/** A fórmula que começa em `i`, e onde ela acaba. */
function formulaEm(t: string, i: number, noBibtex: boolean): Achada | null {
  const entre = (abre: string, fecha: string) => {
    const j = procurar(t, fecha, i + abre.length);
    const codigo = j < 0 ? "" : t.slice(i + abre.length, j);
    return codigo.trim() && equilibrado(codigo) ? { codigo, fim: j + fecha.length } : null;
  };
  if (t[i] === "$") {
    const dupla = t.startsWith("$$", i);
    const achada = dupla ? entre("$$", "$$") : entre("$", "$");
    if (!noBibtex) {
      // Fora do BibTeX, o cifrão é um cifrão ("Ke$ha and A$AP"): só com um comando ou um índice, e sem espaço nas pontas, é LaTeX.
      return achada && temComandoOuIndice(achada.codigo) && !ehFrase(achada.codigo) && (dupla || (!/^\s|\s$/.test(achada.codigo) && !/\d/.test(t[achada.fim] ?? ""))) ? achada : null;
    }
    if (achada) {
      const { codigo } = achada;
      const sinal = SINAL_DE_TEXTO.exec(codigo);
      if (sinal) return { ...achada, texto: `${sinal[1]}${/[A-Za-z]$/.test(sinal[1]) && sinal[1].startsWith("\\text") ? "{}" : ""}` };
      const indice = INDICE_DE_LETRAS.exec(codigo);
      if (indice) return { ...achada, texto: `\\text${indice[1] === "^" ? "super" : "sub"}script{${indice[2] ?? indice[3]}}` };
      // Um comando ou um índice dizem que é fórmula, mesmo encostada numa letra ("C$_{60}$").
      if ((temComandoOuIndice(codigo) && !ehFrase(codigo)) || UMA_LETRA.test(codigo)) return achada;
      if (SO_SINAIS.test(codigo)) return { ...achada, texto: codigo };
      if (ehFrase(codigo) && /^\p{L}.*\p{L}$/u.test(codigo) && !/[\p{L}\p{N}]/u.test(t[i - 1] ?? "") && !/[\p{L}\p{N}]/u.test(t[achada.fim] ?? "")) return { ...achada, texto: codigo };
    }
    return dupla ? null : formulaEntreCifroes(t, i);
  }
  if (t[i] !== "\\") return null;
  if (t[i + 1] === "(" || t[i + 1] === "[") {
    const achada = entre(t.slice(i, i + 2), t[i + 1] === "(" ? "\\)" : "\\]");
    return achada && !ehFrase(achada.codigo) && (temComandoOuIndice(achada.codigo) || /^\s*\p{L}\s*$|=/u.test(achada.codigo)) ? achada : null;
  }
  const comando = COMANDO_SOLTO.exec(t.slice(i, i + 40));
  if (!comando) return null;
  let fim = fimDasChaves(t, i + comando[0].length);
  if (fim > 0 && DUAS_CAIXAS.has(comando[1])) fim = fimDasChaves(t, fim);
  if (fim < 0) return null;
  if (comando[1] === "ensuremath") return { codigo: t.slice(i + comando[0].length + 1, fim - 1), fim, sempre: true };
  return { codigo: t.slice(i, fim), fim };
}

/**
 * O texto com as fórmulas em LaTeX dele guardadas (ou em letras). `escapar` é como o BibTeX escreve o que entra em letras; nele, o
 * cifrão que não é de fórmula ganha a barra. Sem isso, o texto não é um BibTeX.
 */
export function comFormulasGuardadas(texto: string, escapar?: (s: string) => string): string {
  if (!/[$\\]/.test(texto)) return texto;
  let saida = "";
  let i = 0;
  while (i < texto.length) {
    const achada = comBarra(texto, i) ? null : formulaEm(texto, i, !!escapar);
    if (achada?.texto !== undefined) {
      saida += achada.texto;
      i = achada.fim;
    } else if (achada) {
      const entra = comoEntra(achada.codigo.replace(/\s+/g, " "), achada.sempre);
      saida += /^[\uE012\uE013]/.test(entra) ? entra : (escapar?.(entra) ?? entra);
      i = achada.fim;
    } else {
      saida += texto[i] === "$" && !comBarra(texto, i) && escapar ? "\\$" : texto[i];
      i++;
    }
  }
  return saida;
}

// ---------------------------------------------------------------------------
// As fórmulas em MathML

const MATHML = /<((?:[a-z]+:)?math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;

/** O texto com cada MathML dele guardado como fórmula (ou em letras). */
export function comMathmlGuardado(texto: string): string {
  if (!/<(?:[a-z]+:)?math\b/i.test(texto) || typeof DOMParser === "undefined") return texto;
  return texto.replace(MATHML, (todo) => {
    // Lido como página, e não como XML: um "&nbsp;" ou um prefixo sem dono não estragam a fórmula.
    const semPrefixo = todo.replace(/<(\/?)[a-z]+:/gi, "<$1");
    const math = new DOMParser().parseFromString(semPrefixo, "text/html").querySelector("math");
    if (!math) return todo;
    const lida = doMathml(math);
    if (!lida) return ABRE_O_NAO_LIDO + emAlgarismos(textoDoMathml(math)) + FECHA;
    return cabeEmLetras(lida.codigo) ? formulaEmTexto({ formula: lida.codigo }) : formulaGuardada(lida.codigo);
  });
}

// ---------------------------------------------------------------------------
// O que sai do texto

/** As marcas que o CSL aceita nos textos (o itálico do Zotero, "<i>E. coli</i>"): fora dos títulos, os campos são texto simples (R17d). */
const MARCAS_DO_CSL = /<\/?(?:i|b|em|strong|sup|sub|sc)>|<span(?:\s[^<>]*)?>|<\/span>/gi;

/** O texto de um campo como a pessoa o lê: sem as marcas, com a fórmula em texto legível. */
export const textoDeFora = (texto: string): string =>
  comMathmlGuardado(semSinais(texto))
    .replace(MARCAS_DO_CSL, "")
    .replace(GUARDADAS, (_m, abre: string, c: string) => (abre === ABRE ? formulaEmTexto({ formula: dosAlgarismos(c) }) : dosAlgarismos(c)));

/** O mesmo em tudo o que há de texto num valor. O que não tem fórmula guardada fica como veio. */
export function semGuardadas<T>(valor: T): T {
  if (typeof valor === "string") return (valor.search(GUARDADAS) < 0 ? valor : textoDeFora(valor)) as T;
  if (Array.isArray(valor)) return valor.map(semGuardadas) as T;
  if (typeof valor === "object" && valor !== null) return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, semGuardadas(v)])) as T;
  return valor;
}

/**
 * O título de um campo em trechos, e as fórmulas que não deu para ler, que ficaram como o código delas. `latexLido`: as fórmulas em
 * LaTeX já estão guardadas, e um cifrão que ficou é mesmo um cifrão.
 */
export function tituloDeFora(texto: string, latexLido = false): { trechos: Trecho[]; naoLidas: string[] } {
  const trechos: Trecho[] = [];
  const naoLidas: string[] = [];
  const altura: ("sobrescrito" | "subscrito")[] = [];
  const escrever = (s: string) => {
    if (s) trechos.push({ texto: s, ...(altura.length ? { marcas: [altura.at(-1)!] } : {}) });
  };
  const pronto = comMathmlGuardado(latexLido ? semSinais(texto) : comFormulasGuardadas(semSinais(texto)));
  let ate = 0;
  for (const m of pronto.matchAll(new RegExp(`${GUARDADAS.source}|<(/?)(sup|sub)>|${MARCAS_DO_CSL.source}`, "gi"))) {
    escrever(pronto.slice(ate, m.index));
    ate = m.index + m[0].length;
    if (m[1] === ABRE) trechos.push({ formula: dosAlgarismos(m[2]) });
    else if (m[1]) {
      escrever(dosAlgarismos(m[2]));
      naoLidas.push(dosAlgarismos(m[2]));
    } else if (m[4] && m[3]) altura.pop();
    else if (m[4]) altura.push(m[4].toLowerCase() === "sup" ? "sobrescrito" : "subscrito");
  }
  escrever(pronto.slice(ate));
  return { trechos, naoLidas };
}
