// O que se lê do texto de um .bib antes da citation-js (R27e-3), porque nela se perde:
//   - as fórmulas: ela lê "$B^0_s$" como "B⁰ₚ" e "$\sqrt{s}$" como "\sqrts", e um cifrão sozinho estraga a obra inteira. Cada
//     fórmula vai guardada no texto (titulo-de-fora.ts), e o cifrão que não é de fórmula ganha a barra;
//   - o número do arXiv: ela joga fora o "eprint", e a obra do "@misc" entra como genérica.

import { comFormulasGuardadas } from "./titulo-de-fora";

/** Os campos que não são texto: nada muda neles. */
const AO_PE_DA_LETRA = new Set(["url", "urlraw", "doi", "file", "pdf", "eprint", "crossref", "xref", "xdata", "ids", "isbn", "issn", "date", "year", "month", "urldate"]);

interface Entrada {
  tipo: string;
  chave: string;
  /** Os campos, com cada pedaço do valor (o que está entre chaves ou aspas) pelo lugar no texto. */
  campos: { nome: string; pedacos: [de: number, ate: number][] }[];
}

/** O fim do que está entre chaves a partir de `i` (a posição da chave que fecha); -1 se não fecha. */
function fechaAChave(t: string, i: number): number {
  let abertas = 0;
  for (let j = i; j < t.length; j++) {
    if (t[j] === "\\") j++;
    else if (t[j] === "{") abertas++;
    else if (t[j] === "}" && !--abertas) return j;
  }
  return -1;
}
/** O fim do que está entre aspas a partir de `i`: as de dentro de uma chave são do texto. */
function fechaAsAspas(t: string, i: number): number {
  for (let j = i + 1; j < t.length; j++) {
    if (t[j] === "\\") j++;
    else if (t[j] === "{") {
      j = fechaAChave(t, j);
      if (j < 0) return -1;
    } else if (t[j] === '"') return j;
  }
  return -1;
}

/** As obras e as definições (@string) do arquivo. O que não se lê fica de fora: a citation-js diz o que há com ele. */
function entradas(t: string): Entrada[] {
  const saida: Entrada[] = [];
  const comeco = /@\s*([A-Za-z]+)\s*[{(]/g;
  for (let m = comeco.exec(t); m; m = comeco.exec(t)) {
    const tipo = m[1].toLowerCase();
    if (tipo === "comment" || tipo === "preamble") continue;
    let i = comeco.lastIndex;
    const e: Entrada = { tipo, chave: "", campos: [] };
    if (tipo !== "string") {
      const chave = /^\s*([^,\s{}"]*)\s*,/.exec(t.slice(i, i + 400));
      if (!chave) continue;
      e.chave = chave[1];
      i += chave[0].length;
    }
    for (;;) {
      const nome = /^[\s,]*([^\s={}(),"@]+)\s*=\s*/.exec(t.slice(i, i + 400));
      if (!nome) break;
      i += nome[0].length;
      const pedacos: [number, number][] = [];
      for (;;) {
        const fim = t[i] === "{" ? fechaAChave(t, i) : t[i] === '"' ? fechaAsAspas(t, i) : -1;
        if (fim >= 0) {
          pedacos.push([i + 1, fim]);
          i = fim + 1;
        } else {
          const solto = /^[^\s#,{}"]+/.exec(t.slice(i, i + 200));
          if (!solto) break;
          i += solto[0].length;
        }
        const mais = /^\s*#\s*/.exec(t.slice(i, i + 200));
        if (!mais) break;
        i += mais[0].length;
      }
      e.campos.push({ nome: nome[1].toLowerCase(), pedacos });
    }
    saida.push(e);
    comeco.lastIndex = Math.max(comeco.lastIndex, i);
  }
  return saida;
}

const NUMERO = String.raw`(?:\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})(?:v\d+)?`;
const SO_O_NUMERO = new RegExp(`^(?:arxiv:\\s*)?(${NUMERO})$`, "i");
/** "arXiv:1706.03762", "arXiv preprint arXiv:1706.03762 [cs.CL]": o campo é só isso. */
const ESCRITO_ARXIV = new RegExp(String.raw`^(?:arxiv(?:\s+(?:e-?prints?|pre-?prints?))?,?\s*)?arxiv:\s*(${NUMERO})(?:\s*\[[\w.-]+\])?\.?$`, "i");
/** Os tipos que o arquivo usa para o que não saiu numa revista. */
const SEM_REVISTA = new Set(["misc", "online", "unpublished"]);

/** O que o arquivo diz do arXiv numa obra. */
export interface NoArxiv {
  numero: string;
  /** A obra é a própria pré-impressão, e não um artigo que também está no arXiv. */
  preImpressao: boolean;
  /** A editora que o arquivo dá, se não é o arXiv. */
  outraEditora: boolean;
}

function doArxiv(e: Entrada, t: string): NoArxiv | undefined {
  const valor = (...nomes: string[]): string => {
    const campo = e.campos.find((c) => nomes.includes(c.nome));
    return (campo?.pedacos.map(([de, ate]) => t.slice(de, ate)).join("") ?? "").replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
  };
  const eprint = valor("eprint");
  const diz = /^arxiv$/i.test(valor("eprinttype") || valor("archiveprefix")) || /^arxiv:/i.test(eprint);
  const numero =
    (diz ? SO_O_NUMERO.exec(eprint)?.[1] : undefined) ??
    ["howpublished", "note", "journal", "journaltitle", "publisher", "number"].map((c) => ESCRITO_ARXIV.exec(valor(c))?.[1]).find(Boolean);
  if (!numero) return undefined;
  const revista = valor("journal", "journaltitle", "booktitle");
  const editora = valor("publisher", "institution", "organization");
  return { numero, preImpressao: !revista && (SEM_REVISTA.has(e.tipo) || e.tipo === "article"), outraEditora: !!editora && !/arxiv/i.test(editora) };
}

/** O texto pronto para a citation-js, e o arXiv de cada obra, pela chave dela (na ordem, se a chave se repete). */
export function antesDaCitationJs(texto: string, escapar: (s: string) => string): { texto: string; arxiv: Map<string, (NoArxiv | undefined)[]> } {
  const lidas = entradas(texto);
  const arxiv = new Map<string, (NoArxiv | undefined)[]>();
  let saida = "";
  let ate = 0;
  for (const e of lidas) {
    if (e.tipo !== "string") arxiv.set(e.chave, [...(arxiv.get(e.chave) ?? []), doArxiv(e, texto)]);
    for (const { nome, pedacos } of e.campos) {
      if (AO_PE_DA_LETRA.has(nome)) continue;
      for (const [de, fim] of pedacos) {
        saida += texto.slice(ate, de) + comFormulasGuardadas(texto.slice(de, fim), { letras: escapar, cifrao: "\\$" });
        ate = fim;
      }
    }
  }
  return { texto: saida + texto.slice(ate), arxiv };
}
