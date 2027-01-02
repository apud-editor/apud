// O bloco de dados no alto de um Markdown (16c): o YAML entre dois `---` que o Apud escreve (6d), que o
// Obsidian mostra como propriedades e que o Pandoc lê como o título e os autores.
//
// Volta para os dados do trabalho (o título, o subtítulo, os autores, a data, o idioma, a instituição, o
// curso, a disciplina, o orientador, os coorientadores, a cidade), que preenchem o assistente do trabalho novo. O que o arquivo
// guarda e o Apud não tem (as tags do Obsidian, por exemplo) fica na conferência, em "não veio".
// Lê o YAML com a js-yaml (MIT); como o resto do leitor, só é carregada quando a pessoa traz um Markdown.

import { CORE_SCHEMA, load } from "js-yaml";
import { IDIOMAS_DO_APUD } from "../../modelos/palavras-dos-idiomas";
import type { Data } from "../../documento/modelo";
import type { AvisoDeFora, DadosDeFora } from "./forma";

/** O texto sem o bloco de dados do alto, e o bloco (sem os `---`), se houver. */
export function separarOCabecalho(texto: string): { yaml: string | null; resto: string } {
  const m = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(texto);
  if (!m) return { yaml: null, resto: texto.replace(/^﻿/, "") };
  return { yaml: m[1], resto: texto.slice(m[0].length) };
}

/** Os nomes que cada dado do trabalho pode ter no cabeçalho (os do Apud, os do Pandoc e os mais comuns em português). */
const NOMES: Record<keyof Omit<DadosDeFora, "formaDoTitulo" | "formaDoSubtitulo" | "ano" | "dataDeEntrega" | "autores" | "coorientadores">, string[]> = {
  titulo: ["title", "titulo", "título"],
  subtitulo: ["subtitle", "subtitulo", "subtítulo"],
  idioma: ["lang", "language", "idioma"],
  instituicao: ["instituicao", "instituição", "institution", "institute", "university", "universidade"],
  curso: ["curso", "course", "program", "programa"],
  disciplina: ["disciplina", "discipline"],
  orientador: ["orientador", "orientadora", "advisor", "adviser", "supervisor"],
  cidade: ["cidade", "city", "local"],
};
const NOMES_DOS_AUTORES = ["author", "authors", "autor", "autores", "autora"];
const NOMES_DOS_COORIENTADORES = ["coorientador", "coorientadora", "coorientadores", "co-advisor", "co-supervisor", "coadvisor"];
const NOMES_DA_DATA = ["date", "data"];
const NOMES_DA_BIBLIOGRAFIA = ["bibliography", "bibliografia", "bib"];
/** Os que o Pandoc usa para montar o texto e que não são do trabalho: não vale avisar que ficaram de fora. */
const SEM_AVISO = new Set(["csl", "link-citations", "link-bibliography", "reference-section-title", "nocite", "citeproc", "suppress-bibliography", "cssclass", "cssclasses"]);

/** O que cabe num cabeçalho: um bloco maior que isto não é lido (um YAML de verdade para o Apud tem poucas linhas). */
const LIMITE_DO_CABECALHO = 64 * 1024;
/** Quanto de um valor o aviso da conferência escreve (o resto é cortado). */
const LIMITE_DO_AVISO = 160;

/**
 * O valor escrito como JSON, mas parando quando passa de `limite` letras. Um apelido do YAML (`&a`, `*a`) deixa
 * um cabeçalho pequeno virar uma estrutura de milhões de itens; escrever tudo (JSON.stringify) trava a tela e
 * termina em erro. Aqui o que passa do limite nem é visitado (A-D20).
 */
function jsonCurto(valor: unknown, limite: number): string {
  const saida: string[] = [];
  let tamanho = 0;
  const parar = Symbol("parar");
  const por = (t: string) => {
    saida.push(t);
    tamanho += t.length;
    if (tamanho > limite) throw parar;
  };
  const escrever = (v: unknown): void => {
    if (Array.isArray(v)) {
      por("[");
      for (let i = 0; i < v.length; i++) {
        if (i) por(",");
        escrever(v[i]);
      }
      por("]");
    } else if (v && typeof v === "object" && !(v instanceof Date)) {
      por("{");
      let primeiro = true;
      for (const k of Object.keys(v)) {
        if (!primeiro) por(",");
        primeiro = false;
        por(JSON.stringify(k) + ":");
        escrever((v as Record<string, unknown>)[k]);
      }
      por("}");
    } else por(JSON.stringify(v) ?? "null");
  };
  try {
    escrever(valor);
  } catch (e) {
    if (e !== parar) throw e;
  }
  return saida.join("").slice(0, limite);
}

/** Como o aviso da conferência mostra um valor: o texto, ou os itens da lista separados por vírgula; sempre curto. */
function mostrar(valor: unknown): string {
  const um = (v: unknown) => comoTexto(v) ?? jsonCurto(v, LIMITE_DO_AVISO);
  if (!Array.isArray(valor)) return um(valor);
  let texto = "";
  for (let i = 0; i < valor.length && texto.length <= LIMITE_DO_AVISO; i++) texto += (i ? ", " : "") + um(valor[i]);
  return texto;
}

const comoTexto = (v: unknown): string | undefined => {
  if (typeof v === "string") return v.replace(/\s+/g, " ").trim() || undefined;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return undefined;
};

const comoLista = (v: unknown): string[] => {
  const itens = Array.isArray(v) ? v : v === undefined || v === null ? [] : [v];
  return itens.flatMap((i) => {
    if (i && typeof i === "object" && !Array.isArray(i)) {
      const nome = comoTexto((i as Record<string, unknown>).name ?? (i as Record<string, unknown>).nome);
      return nome ? [nome] : [];
    }
    const t = comoTexto(i);
    return t ? [t] : [];
  });
};

/** A data do cabeçalho: "2026-11-30" (a data inteira), "2026" (só o ano) ou "30/11/2026". */
export function dataDoCabecalho(v: unknown): { ano: number; data?: Data } | null {
  const t = v instanceof Date ? v.toISOString().slice(0, 10) : comoTexto(v);
  if (!t) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (m) return { ano: Number(m[1]), data: { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) } };
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) return { ano: Number(m[3]), data: { ano: Number(m[3]), mes: Number(m[2]), dia: Number(m[1]) } };
  m = /^(\d{4})$/.exec(t);
  return m ? { ano: Number(m[1]) } : null;
}

/** O código de idioma do Apud ("pt-BR", "en"…) de um código de fora ("pt", "en-US", "pt_br"); nulo se o Apud não conhece. */
export function idiomaDoCabecalho(v: unknown): string | null {
  const t = comoTexto(v)?.toLowerCase().replace(/_/g, "-");
  if (!t) return null;
  const idioma = IDIOMAS_DO_APUD.find((i) => i.codigo.toLowerCase() === t) ?? IDIOMAS_DO_APUD.find((i) => i.lang === t.split("-")[0]);
  return idioma?.codigo ?? null;
}

export interface CabecalhoLido {
  dados: DadosDeFora;
  /** Os arquivos de obras que o cabeçalho cita (`bibliography:`). */
  bibliografia: string[];
  avisos: AvisoDeFora[];
}

/** Lê o bloco de dados. Um YAML que não dá para ler não impede nada: o texto entra sem os dados, e a conferência diz. */
export function lerOCabecalho(yaml: string): CabecalhoLido {
  const saida: CabecalhoLido = { dados: {}, bibliografia: [], avisos: [] };
  let lido: unknown;
  try {
    if (yaml.length > LIMITE_DO_CABECALHO) throw new Error("cabeçalho grande demais");
    lido = load(yaml, { schema: CORE_SCHEMA });
  } catch {
    saida.avisos.push({ grupo: "naoVeio", rotulo: "O bloco de dados do alto do arquivo (não consegui ler)", detalhe: yaml.split("\n").slice(0, 3).join(" ").slice(0, 120) });
    return saida;
  }
  if (!lido || typeof lido !== "object" || Array.isArray(lido)) return saida;
  const campos = new Map(Object.entries(lido as Record<string, unknown>).map(([k, v]) => [k.toLowerCase(), { chave: k, valor: v }]));
  const tirar = (nomes: string[]) => {
    for (const n of nomes) {
      const achado = campos.get(n);
      if (achado) {
        for (const outro of nomes) campos.delete(outro);
        return achado.valor;
      }
    }
    return undefined;
  };
  for (const [campo, nomes] of Object.entries(NOMES) as Array<[keyof typeof NOMES, string[]]>) {
    const valor = tirar(nomes);
    if (campo === "idioma") {
      const idioma = idiomaDoCabecalho(valor);
      if (idioma) saida.dados.idioma = idioma;
      else if (valor !== undefined) saida.avisos.push({ grupo: "naoVeio", rotulo: "Idioma do arquivo que o programa não conhece", detalhe: String(comoTexto(valor) ?? "") });
      continue;
    }
    const texto = Array.isArray(valor) ? comoLista(valor)[0] : comoTexto(valor);
    if (texto) saida.dados[campo] = texto;
  }
  const autores = comoLista(tirar(NOMES_DOS_AUTORES));
  if (autores.length) saida.dados.autores = autores;
  const coorientadores = comoLista(tirar(NOMES_DOS_COORIENTADORES));
  if (coorientadores.length) saida.dados.coorientadores = coorientadores;
  const data = dataDoCabecalho(tirar(NOMES_DA_DATA));
  if (data) {
    saida.dados.ano = data.ano;
    if (data.data) saida.dados.dataDeEntrega = data.data;
  }
  saida.bibliografia = comoLista(tirar(NOMES_DA_BIBLIOGRAFIA));
  for (const { chave, valor } of campos.values()) {
    if (SEM_AVISO.has(chave.toLowerCase()) || valor === null || valor === "" || (Array.isArray(valor) && !valor.length)) continue;
    saida.avisos.push({ grupo: "naoVeio", rotulo: "Dado do alto do arquivo que o programa não tem", detalhe: `${chave}: ${mostrar(valor)}`.slice(0, LIMITE_DO_AVISO) });
  }
  return saida;
}
