// Trazer e levar obras (5f-4b): escolhe o leitor ou o escritor pelo tipo do arquivo.
//
// As contas de cada formato moram em csl-json.ts e bibtex-ris.ts (5f-2); aqui só se decide qual usar.
// O BibTeX e o RIS dependem da citation-js, que é pesada: ela só é carregada quando a pessoa traz ou leva
// um desses dois formatos (import dinâmico do módulo inteiro, porque ele muda a configuração da biblioteca
// ao carregar). O CSL-JSON, que o Apud lê e escreve sozinho, não carrega nada.

import type { Referencia } from "../documento/modelo";
import { lerCslJson, textoEmCslJson, type ArquivoTrazido, type OpcoesDeTrazer } from "./csl-json";

/** Os três formatos que o Apud traz e leva. */
export type FormatoDeObras = "csl-json" | "bibtex" | "ris";

export const FORMATOS_DE_OBRAS: readonly FormatoDeObras[] = ["csl-json", "bibtex", "ris"];

export interface DadosDoFormato {
  /** Como a tela chama o formato. */
  nome: string;
  /** A extensão do arquivo que o Apud grava, com o ponto. */
  extensao: string;
  /** Todas as extensões que o Apud lê como este formato, com o ponto: a primeira é a de `extensao`. */
  extensoes: readonly string[];
  /** O que a tela diz em letras miúdas sobre o que o formato guarda. */
  frase: string;
}

/**
 * A lista dos formatos de obras: o único lugar onde eles estão escritos (A-M10). Daqui saem as extensões das
 * janelas "Abrir" e "Salvar como" (que o Rust recebe, no `armazenamento.ts`), o formato de cada nome de arquivo
 * e o que a tela de levar mostra. Um formato novo entra aqui (e em `FormatoDeObras`, e nas duas contas de
 * `lerArquivoDeFora` e `textoParaLevar`).
 */
export const DADOS_DO_FORMATO: Record<FormatoDeObras, DadosDoFormato> = {
  "csl-json": { nome: "CSL-JSON", extensao: ".json", extensoes: [".json", ".csl"], frase: "Não perde nada: serve para o Zotero e outros programas de referências." },
  bibtex: { nome: "BibTeX", extensao: ".bib", extensoes: [".bib"], frase: "Serve para o Zotero, o Mendeley e o LaTeX. Alguns dados só o CSL-JSON guarda." },
  ris: { nome: "RIS", extensao: ".ris", extensoes: [".ris"], frase: "Serve para o Zotero, o Mendeley e as bases de dados. Alguns dados só o CSL-JSON guarda." },
};

/** Os tipos de arquivo que a janela "Abrir" mostra (com o ponto). */
export const EXTENSOES_PARA_TRAZER: readonly string[] = FORMATOS_DE_OBRAS.flatMap((f) => DADOS_DO_FORMATO[f].extensoes);

/** O nome do filtro da janela "Abrir" de obras e PDFs: "Obras (CSL-JSON, BibTeX, RIS) e PDFs". */
export const FILTRO_DA_ESCOLHA_DE_OBRAS = `Obras (${FORMATOS_DE_OBRAS.map((f) => DADOS_DO_FORMATO[f].nome).join(", ")}) e PDFs`;

/** O formato de um arquivo, pelo nome dele; nulo se não for um dos que o Apud traz. */
export function formatoDoArquivo(nome: string): FormatoDeObras | null {
  const extensao = /\.([^./\\]+)$/.exec(nome.trim())?.[1]?.toLowerCase();
  if (!extensao) return null;
  return FORMATOS_DE_OBRAS.find((f) => DADOS_DO_FORMATO[f].extensoes.includes(`.${extensao}`)) ?? null;
}

/** Lê o texto de um arquivo de obras. Devolve as obras (e o que não deu) ou o motivo, em português, de o arquivo não servir. */
export async function lerArquivoDeFora(nome: string, texto: string, opcoes: OpcoesDeTrazer): Promise<ArquivoTrazido | { erro: string }> {
  const formato = formatoDoArquivo(nome);
  if (!formato) return { erro: `“${nome}” não é um arquivo de obras que o Apud conheça. Traga um .json (CSL-JSON), .bib (BibTeX) ou .ris.` };
  if (!texto.trim()) return { erro: `“${nome}” está vazio.` };
  if (formato === "csl-json") return lerCslJson(texto, opcoes);
  const leitores = await import("./bibtex-ris");
  return formato === "bibtex" ? leitores.lerBibtex(texto, opcoes) : leitores.lerRis(texto, opcoes);
}

/** O texto das obras no formato escolhido, pronto para gravar num arquivo. */
export async function textoParaLevar(formato: FormatoDeObras, obras: readonly Referencia[]): Promise<string> {
  if (formato === "csl-json") return textoEmCslJson(obras);
  const escritores = await import("./bibtex-ris");
  return formato === "bibtex" ? escritores.textoEmBibtex(obras) : escritores.textoEmRis(obras);
}
