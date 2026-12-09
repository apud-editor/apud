// As citações do jeito do Pandoc num Markdown (16c): `[@silva2020, p. 15]`, `@silva2020 [p. 15]`,
// `[-@silva2020]` e `[Freud, 1915 apud @silva2020, p. 98]` (a forma que o Apud escreve na 6d, decisão 35, e
// a que o Obsidian e o Zotero escrevem).
//
// Elas são achadas no texto ANTES do Markdown ser lido, e cada uma vira uma marca invisível
// (um par de caracteres de uso privado com o número dela no meio), porque um `\[@x]` escrito de propósito (a barra que a 6d põe antes do que o
// Markdown leria como marca) é texto, e depois da leitura ele seria igual a uma citação. O leitor troca a
// marca pela `CitacaoDeFora` no lugar certo, dentro do itálico, do título ou da célula onde ela estava.

import { localizadorDoTexto } from "../../citacoes/rapida";
import type { CitacaoDeFora, ObraCitadaDeFora } from "./forma";

export const ABRE_A_MARCA = "\uE000";
export const FECHA_A_MARCA = "\uE001";
const PROVISORIA_ABRE = "\uE002";
const PROVISORIA_FECHA = "\uE003";
export const MARCA_DA_CITACAO = /\uE000(\d+)\uE001/g;

/** A chave de uma obra, como o Pandoc a escreve: letras, números e `_`, com `: . # $ % & - + ? < > ~ /` no meio. */
const CHAVE = "[A-Za-z0-9_]+(?:[:.#$%&+?<>~/-][A-Za-z0-9_]+)*";

/** Uma citação entre colchetes: `[@a; @b, p. 3]`. Não vale quando é um link `[x](…)`, uma referência `[x][y]`, uma definição `[x]:` ou uma imagem `![x]`. */
const ENTRE_COLCHETES = new RegExp(`(?<![\\\\!\\w\\]])\\[([^\\[\\]\\n]*?(?<=[\\[\\s;(\\-])-?@${CHAVE}[^\\[\\]\\n]*)\\](?![(\\[:])`, "g");

/** Uma citação no texto: `@silva2020`, com ou sem `[p. 15]` depois, e `-@silva2020` (só o ano). */
const NARRATIVA = new RegExp(`(?<![\\\\\\w@./:+\\[-])(-?)@(${CHAVE})(?:[ \\t]*\\[([^\\[\\]\\n@]*)\\](?![(\\[:]))?`, "g");

/** O jeito das chaves que o Apud escreve (`silva2020`, `souza2020a`): vale para uma citação no texto de uma obra que o .bib não tem. */
const PARECE_CHAVE_DE_OBRA = /^[\p{L}][\p{L}-]*\d{4}[a-z]?$/u;

export interface CitacoesProtegidas {
  /** O texto com cada citação trocada pela marca. */
  texto: string;
  citacoes: CitacaoDeFora[];
  /** As citações que não entraram porque o arquivo não tem as obras (sem .bib): o texto delas, para a conferência. */
  semObras: string[];
}

/** O texto de uma parte da citação sem as barras que o Markdown pede. */
const semBarras = (t: string) => t.replace(/\\([\\`*_{}[\]()#+\-.!|<>~])/g, "$1");

/** Depois da chave: `, p. 15, grifos no original` → o localizador e o texto livre. */
function localizadorEDepois(resto: string): { localizador?: ObraCitadaDeFora["localizador"]; depois?: string } {
  const t = semBarras(resto).replace(/^\s*,?\s*/, "").trim();
  if (!t) return {};
  const [primeiro, ...outros] = t.split(/,\s+/);
  const localizador = localizadorDoTexto(primeiro);
  if (localizador) return { localizador, ...(outros.length ? { depois: outros.join(", ") } : {}) };
  return { depois: t };
}

function chaveEm(item: string): RegExpExecArray | null {
  return new RegExp(`^(.*?)(-?)@(${CHAVE})(.*)$`, "s").exec(item);
}

/** O que uma citação entre colchetes é: um item por obra, separados por `;`. */
function daParte(conteudo: string, textoOriginal: string): CitacaoDeFora | null {
  const itens = conteudo.split(";");
  const obras: ObraCitadaDeFora[] = [];
  let apud: string | undefined;
  let semAutor = false;
  for (const item of itens) {
    const m = chaveEm(item);
    if (!m) {
      // Um pedaço sem chave (`[@a; ver também]`) não é uma citação do Pandoc: fica como texto.
      return null;
    }
    let antes = semBarras(m[1]).trim();
    const original = /^(.*\S)\s+apud$/i.exec(antes);
    if (original && itens.length === 1) {
      apud = original[1].trim();
      antes = "";
    }
    if (m[2]) semAutor = true;
    obras.push({ chave: m[3], ...localizadorEDepois(m[4]), ...(antes ? { antes } : {}) });
  }
  if (!obras.length) return null;
  if (apud) return { tipo: "citacao", forma: "apud", obras, original: apud, textoOriginal };
  return { tipo: "citacao", forma: semAutor && obras.length === 1 ? "soAno" : "parenteses", obras, textoOriginal };
}

/** A citação no texto, com o que vem entre colchetes depois dela (`@silva2020 [p. 15]`). */
function daNarrativa(menos: string, chave: string, colchetes: string | undefined, textoOriginal: string): CitacaoDeFora {
  const obra: ObraCitadaDeFora = { chave, ...(colchetes ? localizadorEDepois(colchetes) : {}) };
  return { tipo: "citacao", forma: menos ? "soAno" : "narrativa", obras: [obra], textoOriginal };
}

/**
 * Um protetor de citações: `proteger` troca cada citação do Pandoc de um pedaço de texto pela marca, e as
 * citações (na ordem das marcas) ficam em `citacoes`; vale para vários pedaços seguidos (o texto fora dos blocos
 * de código). `conhecidas` são as chaves das obras do .bib; nulo quando o arquivo não tem .bib (nenhuma citação
 * entra: o texto delas fica, e `semObras` diz quais eram). Uma citação no texto (`@maria`) de chave que o .bib não
 * tem fica como texto, a menos que a chave tenha cara de obra (`silva2020`): aí ela entra, e a tradução avisa.
 */
export function criarProtetor(conhecidas: ReadonlySet<string> | null) {
  const citacoes: CitacaoDeFora[] = [];
  const semObras: string[] = [];
  return {
    citacoes,
    semObras,
    proteger(texto: string): string {
      // Sem .bib, as citações viram uma marca provisória e voltam a ser o texto que eram no fim: assim a
      // segunda busca (a citação no texto) não as acha de novo por dentro dos colchetes.
      const provisorias: string[] = [];
      const guardar = (c: CitacaoDeFora): string => {
        if (conhecidas === null) {
          semObras.push(c.textoOriginal);
          provisorias.push(c.textoOriginal);
          return `${PROVISORIA_ABRE}${provisorias.length - 1}${PROVISORIA_FECHA}`;
        }
        citacoes.push(c);
        return `${ABRE_A_MARCA}${citacoes.length - 1}${FECHA_A_MARCA}`;
      };
      let saida = texto.replace(ENTRE_COLCHETES, (todo, conteudo: string) => {
        const c = daParte(conteudo, todo);
        return c ? guardar(c) : todo;
      });
      saida = saida.replace(NARRATIVA, (todo, menos: string, chave: string, colchetes: string | undefined) => {
        if (!PARECE_CHAVE_DE_OBRA.test(chave) && (conhecidas === null || !conhecidas.has(chave))) return todo;
        return guardar(daNarrativa(menos, chave, colchetes, todo));
      });
      return provisorias.length ? saida.replace(new RegExp(`${PROVISORIA_ABRE}(\\d+)${PROVISORIA_FECHA}`, "g"), (_m, n: string) => provisorias[Number(n)]) : saida;
    },
  };
}

/** Atalho para um texto só (os testes). */
export function protegerAsCitacoes(texto: string, conhecidas: ReadonlySet<string> | null): CitacoesProtegidas {
  const p = criarProtetor(conhecidas);
  const protegido = p.proteger(texto);
  return { texto: protegido, citacoes: p.citacoes, semObras: p.semObras };
}

/** O texto tem alguma citação do Pandoc? (Barato: decide se vale ler o .bib.) */
export const temCitacaoDoPandoc = (texto: string): boolean => new RegExp(`(?<![\\\\\\w@./:+-])-?@${CHAVE}`).test(texto);
