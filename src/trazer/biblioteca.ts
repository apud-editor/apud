// As obras trazidas de fora entram na biblioteca da pessoa (parte 5f-2a; ideia 5 da decisão 37).
//
// Escolha do Francisco (05/12/2026): a obra que já está na biblioteca não se duplica. A obra da
// biblioteca fica como está, e a tela diz "já está na biblioteca"; a pessoa ainda pode trazer a
// nova assim mesmo (`tambem`). A obra é a mesma quando tem o mesmo DOI, o mesmo ISBN ou, sem
// eles, o mesmo título, o mesmo primeiro autor e o mesmo ano (sem diferença de maiúsculas,
// acentos e pontuação). Duas obras iguais no mesmo arquivo também contam: a segunda é repetida.

import { ehInstituicao, type Referencia } from "../documento/modelo";
import { cadastrarNaBiblioteca, type Biblioteca, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { normalizarDoi } from "../referencias/doi";

/** O texto para comparar: minúsculas, sem acentos e só letras e números. */
const paraComparar = (t: string | undefined) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** O ISBN só com os dígitos (e o X do fim do ISBN-10). */
const soOIsbn = (isbn: string | undefined) => (isbn ?? "").toUpperCase().replace(/[^0-9X]/g, "");

/** O que identifica a obra para saber se ela já está: o DOI, o ISBN e o título com o primeiro autor e o ano. */
function marcas(r: Referencia): string[] {
  const saida: string[] = [];
  const doi = normalizarDoi(r.doi);
  if (doi) saida.push(`doi:${doi}`);
  const isbn = soOIsbn(r.isbn);
  // O mesmo ISBN só identifica a obra inteira: o capítulo e o verbete têm o ISBN do livro.
  if (isbn.length >= 10 && r.tipo !== "capitulo" && r.tipo !== "verbete") saida.push(`isbn:${isbn}`);
  const primeiro = r.autores[0];
  const autor = primeiro ? (ehInstituicao(primeiro) ? primeiro.instituicao : primeiro.sobrenome) : "";
  const ano = r.data?.ano ?? r.dataIncerta ?? "";
  const titulo = paraComparar([r.titulo, r.subtitulo].filter(Boolean).join(" "));
  if (titulo) saida.push(`obra:${titulo}|${paraComparar(autor)}|${ano}`);
  return saida;
}

/** A obra da biblioteca que é a mesma que esta, se houver. */
export function jaNaBiblioteca(b: Biblioteca, r: Referencia): ObraDaBiblioteca | undefined {
  const minhas = new Set(marcas(r));
  return b.obras.find((o) => marcas(o.obra).some((m) => minhas.has(m)));
}

export interface ObraRepetida {
  /** A posição da obra na lista trazida (a primeira é 0). */
  indice: number;
  obra: Referencia;
  /** A obra que já estava na biblioteca (ou que entrou antes, do mesmo arquivo). */
  naBiblioteca: ObraDaBiblioteca;
}

export interface ResultadoDeTrazer {
  biblioteca: Biblioteca;
  /** As obras que entraram, na ordem da lista trazida. */
  novas: ObraDaBiblioteca[];
  repetidas: ObraRepetida[];
}

export interface OpcoesDeTrazerParaABiblioteca {
  /** As posições das repetidas que a pessoa quer trazer assim mesmo, como obras novas. */
  tambem?: ReadonlySet<number>;
  sorteio?: () => number;
}

/**
 * As obras trazidas de fora entram na biblioteca: as novas ganham o código e a chave legível
 * (cadastrarNaBiblioteca); a chave que veio de fora vale quando nenhuma outra obra a usa. As que já
 * estão ficam de fora, com a obra da biblioteca ao lado, a menos que a pessoa as queira também.
 */
export function trazerParaABiblioteca(b: Biblioteca, obras: readonly Referencia[], agora: string, opcoes: OpcoesDeTrazerParaABiblioteca = {}): ResultadoDeTrazer {
  let biblioteca = b;
  const novas: ObraDaBiblioteca[] = [];
  const repetidas: ObraRepetida[] = [];
  obras.forEach((obra, indice) => {
    const igual = jaNaBiblioteca(biblioteca, obra);
    if (igual && !opcoes.tambem?.has(indice)) {
      repetidas.push({ indice, obra, naBiblioteca: igual });
      return;
    }
    const usadas = new Set(biblioteca.obras.map((o) => o.obra.chave).filter(Boolean));
    const semChaveRepetida = obra.chave && usadas.has(obra.chave) ? { ...obra, chave: undefined } : obra;
    const { biblioteca: nova, obra: entrou } = cadastrarNaBiblioteca(biblioteca, semChaveRepetida, agora, opcoes.sorteio);
    biblioteca = nova;
    novas.push(entrou);
  });
  return { biblioteca, novas, repetidas };
}
