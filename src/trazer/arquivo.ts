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
  /** A extensão do arquivo, com o ponto. */
  extensao: string;
  /** O que a tela diz em letras miúdas sobre o que o formato guarda. */
  frase: string;
}

export const DADOS_DO_FORMATO: Record<FormatoDeObras, DadosDoFormato> = {
  "csl-json": { nome: "CSL-JSON", extensao: ".json", frase: "Não perde nada: serve para o Zotero e outros programas de referências." },
  bibtex: { nome: "BibTeX", extensao: ".bib", frase: "Serve para o Zotero, o Mendeley e o LaTeX. Alguns dados só o CSL-JSON guarda." },
  ris: { nome: "RIS", extensao: ".ris", frase: "Serve para o Zotero, o Mendeley e as bases de dados. Alguns dados só o CSL-JSON guarda." },
};

/** Os tipos de arquivo que a janela "Abrir" mostra (com o ponto). */
export const EXTENSOES_PARA_TRAZER = [".json", ".csl", ".bib", ".ris"] as const;

/** O formato de um arquivo, pelo nome dele; nulo se não for um dos que o Apud traz. */
export function formatoDoArquivo(nome: string): FormatoDeObras | null {
  const extensao = /\.([^./\\]+)$/.exec(nome.trim())?.[1]?.toLowerCase();
  if (extensao === "json" || extensao === "csl") return "csl-json";
  if (extensao === "bib") return "bibtex";
  if (extensao === "ris") return "ris";
  return null;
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
