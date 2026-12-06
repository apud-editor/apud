// O arquivo da biblioteca de referências da pessoa (etapa 5e):
// Documentos\Apud\Biblioteca.apudbiblioteca (escolha do Francisco, 02/12/2026:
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
//     ]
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
 *   5. Etapa 5g-3: a lei, a jurisprudência e a norma técnica ganham o nome
 *      pelo qual são conhecidas (`nomeConhecido`, do .apud 35). Um arquivo da
 *      versão 4 abre como está. A versão subiu para que um Apud que só conhece
 *      a 4 recuse a biblioteca ("versão mais nova") em vez de mostrar a obra
 *      sem o campo novo no formulário.
 */
export const VERSAO_DA_BIBLIOTECA = 5;

/** O nome do arquivo, na pasta dos trabalhos. */
export const ARQUIVO_DA_BIBLIOTECA = "Biblioteca.apudbiblioteca";

export function escreverBiblioteca(b: Biblioteca): string {
  return JSON.stringify({ formato: "apud-biblioteca", versao: VERSAO_DA_BIBLIOTECA, ...(b.trabalhosLidos ? { trabalhosLidos: true } : {}), obras: b.obras }, null, 2) + "\n";
}

export type LeituraDaBiblioteca = { ok: true; biblioteca: Biblioteca } | { ok: false; erro: string };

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
  return { ok: true, biblioteca: { obras, ...(dados.trabalhosLidos ? { trabalhosLidos: true as const } : {}) } };
}
