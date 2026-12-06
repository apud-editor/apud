// A chave legível de uma obra (parte 5f-1a; ideia 34 da decisão 37, do Zotero
// e do BibTeX): `silva2020`, do sobrenome do primeiro autor e do ano, com a, b
// quando repete (`silva2020a`). Vai e volta no BibTeX e no CSL-JSON
// (citation-key), e a pessoa pode trocá-la (a tela é da 5f-4).
//
// O código interno da obra (`Referencia.id`) continua o mesmo: as citações
// apontam para ele, e a chave nunca entra numa citação. Só conta, sem tela.

import { ehInstituicao, type Referencia } from "../documento/modelo";

/** Palavras que não servem de chave quando a obra entra pelo título ("O", "A", "The"). */
const ARTIGOS = new Set(["o", "a", "os", "as", "um", "uma", "the", "an", "le", "la", "les", "el", "los", "las", "de", "do", "da"]);

/** Só letras sem acento e números, em minúsculas: "São Paulo" vira "saopaulo". */
export function soLetrasENumeros(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]/g, "");
}

/** O começo da chave: o sobrenome do primeiro autor, a primeira palavra da instituição ou do título. */
function nomeDaChave(r: Referencia): string {
  const primeiro = r.autores[0];
  if (primeiro && !ehInstituicao(primeiro)) {
    // "Holanda" de "Holanda, Sérgio Buarque de"; o sobrenome composto vira uma palavra só.
    const nome = soLetrasENumeros(primeiro.sobrenome);
    if (nome) return nome;
  }
  if (primeiro && ehInstituicao(primeiro)) {
    const nome = soLetrasENumeros(primeiro.sigla ?? primeiro.instituicao.split(/[\s.]+/)[0] ?? "");
    if (nome) return nome;
  }
  const palavras = r.titulo.split(/\s+/).map(soLetrasENumeros).filter(Boolean);
  return palavras.find((p) => !ARTIGOS.has(p)) ?? palavras[0] ?? "obra";
}

/** A chave sem a letra: `silva2020`, `brasil2001`, `guia2025`, `silvasd` (sem data). */
export function chaveSemLetra(r: Referencia): string {
  const ano = r.data?.ano ?? r.dataIncerta?.match(/\d{4}/)?.[0];
  return `${nomeDaChave(r)}${ano ?? "sd"}`;
}

/** A letra de repetição: a, b, … z, aa, ab… */
function letra(n: number): string {
  let s = "";
  for (let i = n; i >= 0; i = Math.floor(i / 26) - 1) s = String.fromCharCode(97 + (i % 26)) + s;
  return s;
}

/**
 * Uma chave para a obra que ainda não está entre as usadas: `silva2020` e,
 * quando ela já existe, `silva2020a`, `silva2020b`.
 */
export function chaveLivre(r: Referencia, usadas: ReadonlySet<string>): string {
  const base = chaveSemLetra(r);
  return usadas.has(base) ? chaveComLetra(base, usadas) : base;
}

/** A primeira chave livre com letra depois de uma chave que já é de outra obra: `silva2020a`, `silva2020b`… (a tela sugere quando a pessoa repete uma chave). As usadas valem sem diferença de maiúsculas. */
export function chaveComLetra(chave: string, usadas: ReadonlySet<string>): string {
  for (let i = 0; ; i++) {
    const nova = chave + letra(i);
    if (!usadas.has(nova) && !usadas.has(nova.toLowerCase())) return nova;
  }
}

/**
 * A chave de cada obra, pelo código (`id`), sem repetir: a escrita na obra,
 * quando há e não repete outra; a calculada, para a obra de antes da 5f (sem
 * chave) e para a segunda obra com a mesma chave escrita. As escritas valem
 * primeiro, e as calculadas seguem a ordem da lista (a da biblioteca é a do
 * cadastro), para a chave de uma obra não mudar quando outra entra depois.
 */
export function chavesLegiveis(obras: readonly Referencia[]): Record<string, string> {
  const usadas = new Set<string>();
  const chaves: Record<string, string> = {};
  for (const r of obras) {
    const escrita = r.chave?.trim();
    if (escrita && !usadas.has(escrita)) {
      usadas.add(escrita);
      chaves[r.id] = escrita;
    }
  }
  for (const r of obras) {
    if (chaves[r.id] !== undefined) continue;
    const chave = chaveLivre(r, usadas);
    usadas.add(chave);
    chaves[r.id] = chave;
  }
  return chaves;
}

/** A obra com a chave escrita: a que já tem continua; a sem chave ganha uma que não repete as das outras. */
export function comChave(r: Referencia, outras: readonly Referencia[]): Referencia {
  if (r.chave?.trim()) return r;
  return { ...r, chave: chaveLivre(r, new Set(Object.values(chavesLegiveis(outras)))) };
}
