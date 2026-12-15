// O arquivo da biblioteca de referências da pessoa (etapa 5e):
// Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca (escolha do Francisco, 02/12/2026:
// um arquivo só, como os .apud, gravado sem risco de ficar pela metade).
//
// É texto (JSON), legível em qualquer editor:
//
//   {
//     "formato": "apud-biblioteca",
//     "versao": 2,
//     "trabalhosLidos": true,
//     "obras": [
//       { "codigo": "b0k3x…", "revisao": 2, "cadastradaEm": "…", "modificadaEm": "…",
//         "obra": { "id": "b0k3x…", "tipo": "livro", "autores": [...], "titulo": "…" },
//         "origens": [ { "trabalho": "2026-11-20T18:40:00.000Z", "obra": "silva2019", "dados": "1x0f…", "revisao": 1 } ] }
//     ],
//     "juntadas": { "b7w2…": "b0k3x…" },
//     "apagadas": [ "b9qq…" ]
//   }
//
// "obra" tem a mesma forma das referências de um .apud (conferidas do mesmo
// jeito), com o `id` igual ao código. Como no .apud, nada é "consertado" em
// silêncio: um arquivo estragado ou de um Apud mais novo é recusado com o
// motivo, e o Apud não grava por cima dele (guardada.ts). As cópias das obras
// nos trabalhos continuam valendo; a biblioteca é um lugar a mais.

import { conferirReferencia } from "../arquivos/formato";
import type { Biblioteca, ObraDaBiblioteca, OrigemDaObra } from "./biblioteca";

/**
 * A versão do arquivo da biblioteca.
 *   1. Etapa 5e: a primeira.
 *   2. Etapa 5f-1a: as obras ganham os campos de descrição do .apud 30 (as outras
 *      pessoas, a obra original, ISBN, ISSN, idioma, resumo, volume, páginas, a
 *      chave legível; os autores do livro de um capítulo). A obra nova ganha a
 *      chave ao entrar. Um arquivo da versão 1 abre como está. A versão subiu
 *      para que um Apud que só conhece a 1 recuse a biblioteca ("versão mais
 *      nova") em vez de perder, ao editar uma obra, o que o formulário dele não
 *      conhece (os autores do livro de um capítulo).
 *   3. Etapa 5f-1b: as obras podem ser dos seis tipos novos do .apud 31
 *      (jurisprudência, norma técnica, patente, verbete, documento de arquivo e
 *      a referência genérica), com os campos deles. Um arquivo da versão 2 abre
 *      como está. A versão subiu para que um Apud que só conhece a 2 recuse a
 *      biblioteca ("versão mais nova") em vez de recusá-la por uma obra de tipo novo.
 *   4. Etapa 5f-1b-2: os outros oito tipos novos do .apud 32 (filme e vídeo,
 *      documento sonoro, entrevista e correspondência, programa e conjunto de
 *      dados, pré-impressão, imagem, mapa, apresentação de slides), pelo mesmo
 *      motivo. Um arquivo da versão 3 abre como está.
 */
//   5. Parte R3g-2: a biblioteca manda. Ela lembra as obras juntadas ("juntadas": o
//      código que saiu e o da obra que ficou) e as apagadas ("apagadas": os códigos),
//      para um trabalho ligado a elas saber, ao abrir, o que fazer (usar a que ficou;
//      ficar com a cópia, só neste trabalho). Um arquivo da versão 4 abre como está
//      (nenhuma juntada, nenhuma apagada); as origens das versões mantidas pelos
//      trabalhos (R0c-3, B-D2) continuam lá e servem à conversão de cada trabalho ao
//      abrir. A versão subiu para que um Apud que só conhece a 4 recuse a biblioteca
//      em vez de devolver aos trabalhos as obras apagadas.
export const VERSAO_DA_BIBLIOTECA = 5;

/** O nome do arquivo, na pasta dos trabalhos. */
export const ARQUIVO_DA_BIBLIOTECA = "Biblioteca.apudbiblioteca";

export function escreverBiblioteca(b: Biblioteca): string {
  return (
    JSON.stringify(
      {
        formato: "apud-biblioteca",
        versao: VERSAO_DA_BIBLIOTECA,
        ...(b.trabalhosLidos ? { trabalhosLidos: true } : {}),
        obras: b.obras,
        ...(b.juntadas && Object.keys(b.juntadas).length ? { juntadas: b.juntadas } : {}),
        ...(b.apagadas?.length ? { apagadas: b.apagadas } : {}),
      },
      null,
      2,
    ) + "\n"
  );
}

/** `versaoDoArquivo`: a versão em que o arquivo estava escrito (abaixo da de hoje, ele é convertido na próxima gravação). */
export type LeituraDaBiblioteca = { ok: true; biblioteca: Biblioteca; versaoDoArquivo: number } | { ok: false; erro: string };

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const inteiroPositivo = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1;

function conferirOrigem(v: unknown): OrigemDaObra | null {
  if (!objeto(v) || typeof v.trabalho !== "string" || !v.trabalho || typeof v.obra !== "string" || !v.obra || !inteiroPositivo(v.revisao)) return null;
  if (typeof v.dados !== "string" || !v.dados) return null;
  return { trabalho: v.trabalho, obra: v.obra, dados: v.dados, revisao: v.revisao };
}

function conferirObra(v: unknown): ObraDaBiblioteca | null {
  if (!objeto(v) || typeof v.codigo !== "string" || !v.codigo || !inteiroPositivo(v.revisao)) return null;
  if (typeof v.cadastradaEm !== "string" || typeof v.modificadaEm !== "string") return null;
  const obra = conferirReferencia(v.obra);
  if (!obra || obra.id !== v.codigo || obra.biblioteca) return null;
  let origens: OrigemDaObra[] | undefined;
  if (v.origens !== undefined) {
    if (!Array.isArray(v.origens)) return null;
    origens = [];
    for (const o of v.origens) {
      const origem = conferirOrigem(o);
      if (!origem) return null;
      origens.push(origem);
    }
  }
  return { codigo: v.codigo, revisao: v.revisao, cadastradaEm: v.cadastradaEm, modificadaEm: v.modificadaEm, obra, ...(origens?.length ? { origens } : {}) };
}

/** Lê o texto do arquivo da biblioteca e confere tudo. Nunca conserta: devolve o motivo. */
export function lerBiblioteca(texto: string): LeituraDaBiblioteca {
  let dados: unknown;
  try {
    dados = JSON.parse(texto.replace(/^﻿/, ""));
  } catch {
    return { ok: false, erro: "o arquivo da biblioteca não é válido (o texto está incompleto ou foi alterado)" };
  }
  if (!objeto(dados) || dados.formato !== "apud-biblioteca") return { ok: false, erro: "o arquivo não é uma biblioteca do Apud" };
  if (!inteiroPositivo(dados.versao)) return { ok: false, erro: "falta a versão do arquivo da biblioteca" };
  if (dados.versao > VERSAO_DA_BIBLIOTECA) return { ok: false, erro: "a biblioteca foi gravada por uma versão mais nova do Apud. Atualize o Apud para usá-la" };
  if (!Array.isArray(dados.obras)) return { ok: false, erro: "falta a lista de obras da biblioteca" };
  if (dados.trabalhosLidos !== undefined && dados.trabalhosLidos !== true) return { ok: false, erro: "o arquivo da biblioteca está estragado" };
  const obras: ObraDaBiblioteca[] = [];
  const codigos = new Set<string>();
  for (const [i, o] of dados.obras.entries()) {
    const obra = conferirObra(o);
    if (!obra) return { ok: false, erro: `a obra ${i + 1} da biblioteca está estragada` };
    if (codigos.has(obra.codigo)) return { ok: false, erro: `a obra ${i + 1} da biblioteca usa o mesmo código de outra (${obra.codigo})` };
    codigos.add(obra.codigo);
    obras.push(obra);
  }
  // Versão 5 (R3g-2): as juntadas e as apagadas. Num arquivo de antes, estragam a biblioteca.
  const codigo = (c: unknown): c is string => typeof c === "string" && c !== "";
  let juntadas: Record<string, string> | undefined;
  if (dados.juntadas !== undefined) {
    const j = dados.juntadas;
    if (dados.versao < 5 || !objeto(j) || !Object.entries(j).every(([sai, fica]) => codigo(fica) && sai !== fica && !codigos.has(sai))) {
      return { ok: false, erro: "as obras juntadas da biblioteca estão estragadas" };
    }
    juntadas = { ...(j as Record<string, string>) };
  }
  let apagadas: string[] | undefined;
  if (dados.apagadas !== undefined) {
    const a = dados.apagadas;
    if (dados.versao < 5 || !Array.isArray(a) || !a.every((c) => codigo(c) && !codigos.has(c))) return { ok: false, erro: "as obras apagadas da biblioteca estão estragadas" };
    apagadas = [...new Set(a as string[])];
  }
  return {
    ok: true,
    versaoDoArquivo: dados.versao,
    biblioteca: {
      obras,
      ...(dados.trabalhosLidos ? { trabalhosLidos: true as const } : {}),
      ...(juntadas && Object.keys(juntadas).length ? { juntadas } : {}),
      ...(apagadas?.length ? { apagadas } : {}),
    },
  };
}
