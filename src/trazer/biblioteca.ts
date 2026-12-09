// As obras trazidas de fora entram na biblioteca da pessoa (parte 5f-2a; ideia 5 da decisão 37).
//
// Escolha do Francisco (05/12/2026): a obra que já está na biblioteca não se duplica. A obra da
// biblioteca fica como está, e a tela diz "já está na biblioteca"; a pessoa ainda pode trazer a
// nova assim mesmo (`tambem`). A obra é a mesma quando tem o mesmo DOI, o mesmo ISBN ou, sem
// eles, o mesmo título, o mesmo primeiro autor e o mesmo ano (sem diferença de maiúsculas,
// acentos e pontuação). Duas obras iguais no mesmo arquivo também contam: a segunda é repetida.

import { ehInstituicao, novoIdDeReferencia, type Referencia } from "../documento/modelo";
import { cadastrarNaBiblioteca, paraOTrabalho, trazerParaOTrabalho, type Biblioteca, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import { normalizarDoi } from "../referencias/doi";
import { chaveDoEndereco } from "../referencias/pagina";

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
  // O mesmo endereço é a mesma página (5f-5b): vale para o site e a notícia, cujo endereço é a própria obra.
  const endereco = r.tipo === "site" || r.tipo === "noticia" ? chaveDoEndereco(r.url) : null;
  if (endereco) saida.push(`url:${endereco}`);
  const primeiro = r.autores[0];
  const autor = primeiro ? (ehInstituicao(primeiro) ? primeiro.instituicao : primeiro.sobrenome) : "";
  const ano = r.data?.ano ?? r.dataIncerta ?? "";
  const titulo = paraComparar([r.titulo, r.subtitulo].filter(Boolean).join(" "));
  if (titulo) saida.push(`obra:${titulo}|${paraComparar(autor)}|${ano}`);
  return saida;
}

/** As duas são a mesma obra (a regra de repetida da 5f-2a: DOI, ISBN, ou título, primeiro autor e ano; desde a 5f-5b, também o endereço de um site ou de uma notícia). */
export function mesmaObra(a: Referencia, b: Referencia): boolean {
  const minhas = new Set(marcas(a));
  return marcas(b).some((m) => minhas.has(m));
}

/** A obra da lista que é a mesma que `r`, se houver (o trabalho, na gaveta; a biblioteca, no Painel). */
export function igualEntre(obras: readonly Referencia[], r: Referencia): Referencia | undefined {
  return obras.find((o) => mesmaObra(o, r));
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

/**
 * As obras que acabaram de entrar na biblioteca e entram também no trabalho aberto (trazer pela gaveta,
 * escolha do Francisco, 06/12/2026): a cópia de cada uma, ligada à da biblioteca e com um código que não
 * repete o das outras do trabalho (nem o das que entram junto).
 */
export function paraOTrabalhoDasTrazidas(novas: readonly ObraDaBiblioteca[], doTrabalho: readonly Referencia[], novoId: (existentes: string[]) => string = novoIdDeReferencia): Referencia[] {
  const todas = [...doTrabalho];
  const entram: Referencia[] = [];
  for (const o of novas) {
    const { obra, nova } = trazerParaOTrabalho(o, todas, novoId);
    if (!nova) continue;
    todas.push(obra);
    entram.push(obra);
  }
  return entram;
}

/**
 * As obras das citações trazidas de um arquivo (16b: as do Zotero e do Mendeley num .docx) entram na
 * biblioteca quando o trabalho é criado. A que já está lá (a mesma obra, pela regra de repetida da
 * 5f-2a) não se repete: o trabalho fica com a da biblioteca, ligada. As outras entram como obras novas.
 * O código de cada obra no trabalho não muda, e as citações continuam ligadas a ela.
 */
export function ligarAsObrasTrazidas(b: Biblioteca, referencias: readonly Referencia[], agora: string, sorteio?: () => number): { biblioteca: Biblioteca; referencias: Referencia[]; jaEstavam: number } {
  let biblioteca = b;
  let jaEstavam = 0;
  const usadas = new Set<string>();
  const saida = referencias.map((r) => {
    if (r.biblioteca) return r;
    const igual = jaNaBiblioteca(biblioteca, r);
    if (igual && !usadas.has(igual.codigo)) {
      usadas.add(igual.codigo);
      jaEstavam++;
      return paraOTrabalho(igual, r.id);
    }
    const feito = cadastrarNaBiblioteca(biblioteca, r, agora, sorteio);
    biblioteca = feito.biblioteca;
    usadas.add(feito.obra.codigo);
    return paraOTrabalho(feito.obra, r.id);
  });
  return { biblioteca, referencias: saida, jaEstavam };
}

/** O que a conta de trazer deixou: quantas obras entraram, quantas já estavam, e as cópias que entram no trabalho. */
export interface DepoisDeTrazer {
  entraram: number;
  jaEstavam: number;
  /** As obras que entram também no trabalho aberto (vazio no Painel, que só trabalha com a biblioteca). */
  noTrabalho: Referencia[];
}

/**
 * Faz as obras trazidas entrarem na biblioteca da pessoa (a conta de `trazerParaABiblioteca`, gravada pela loja)
 * e, quando há um trabalho aberto (`doTrabalho`), devolve as cópias que entram nele. Nulo quando a biblioteca
 * não está pronta (não abriu): nada entra.
 */
export function trazerParaALoja(
  loja: Pick<LojaDaBiblioteca, "mudar">,
  obras: readonly Referencia[],
  tambem: ReadonlySet<number>,
  doTrabalho?: readonly Referencia[],
  agora = new Date().toISOString(),
): DepoisDeTrazer | null {
  const feito = loja.mudar((b) => {
    const r = trazerParaABiblioteca(b, obras, agora, { tambem });
    return { biblioteca: r.biblioteca, valor: r };
  });
  if (!feito) return null;
  const { novas, repetidas } = feito.valor;
  return { entraram: novas.length, jaEstavam: repetidas.length, noTrabalho: doTrabalho ? paraOTrabalhoDasTrazidas(novas, doTrabalho) : [] };
}
