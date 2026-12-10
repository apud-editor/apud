// A peça do .txt da porta de entrada (16a): o texto sem estrutura nenhuma.
//
// Tudo entra como parágrafo (decisão 34 e item 16 do plano); a pessoa marca os títulos depois, com o
// Ctrl+Shift+número. Quando o arquivo separa os parágrafos com uma linha em branco, cada bloco entre
// linhas em branco é um parágrafo, e as quebras de dentro dele (o texto cortado em linhas de tamanho
// fixo, comum em .txt) viram espaço; sem nenhuma linha em branco, cada linha é um parágrafo, como no
// colar só o texto.

import type { DocumentoDeFora } from "./forma";
import { semControles } from "../../documento/texto-limpo";

export function lerTxt(texto: string): DocumentoDeFora {
  // A quebra manual do Word (`\v`) separa como a quebra de linha; os outros caracteres de controle somem (R0c-1).
  const limpo = semControles(texto.replace(/^﻿/, "").replace(/\r\n?/g, "\n"), "\n");
  const comLinhaEmBranco = /\n[ \t ]*\n/.test(limpo.trim()) && separaComLinhaEmBranco(limpo);
  const partes = comLinhaEmBranco ? limpo.split(/\n(?:[ \t ]*\n)+/) : limpo.split("\n");
  const blocos = partes
    .map((p) => p.replace(/[ \t ]*\n[ \t ]*/g, " ").replace(/[\t ]+/g, " ").trim())
    .filter(Boolean)
    .map((texto) => ({ tipo: "paragrafo" as const, conteudo: [{ tipo: "texto" as const, texto }] }));
  return { blocos, avisos: [] };
}

/**
 * As linhas em branco separam os parágrafos? Sim quando elas são muitas (uma a cada dez linhas, ao menos) ou
 * quando o texto foi cortado em linhas de tamanho fixo (as linhas compridas terminam no meio da frase). Uma linha
 * em branco perdida num texto de um parágrafo por linha (16f: onde estava a imagem, no .txt que o Word ou o
 * LibreOffice gravam) não junta o resto num parágrafo só.
 */
function separaComLinhaEmBranco(texto: string): boolean {
  const linhas = texto.trim().split("\n");
  const cheias = linhas.filter((l) => l.trim());
  const brancas = linhas.length - cheias.length;
  if (brancas >= cheias.length / 10) return true;
  const compridas = linhas.filter((l, i) => l.trim().length >= 50 && linhas[i + 1]?.trim());
  const noMeioDaFrase = compridas.filter((l) => !/[.!?:;"”»)\]]\s*$/.test(l));
  return compridas.length > 0 && noMeioDaFrase.length >= compridas.length / 2;
}

/**
 * O texto do arquivo, na codificação certa: o UTF-8 (o de hoje) ou, quando os bytes não são UTF-8, o
 * Windows-1252 (o "ANSI" do Bloco de Notas antigo, em que "ação" vira "aÃ§Ã£o" se lido errado).
 */
export function textoDosBytes(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
