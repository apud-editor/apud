// A regra de "mesma obra" (R0c-3; B-M7 e B-D3 da revisão do motor), num lugar só. Vale ao trazer obras
// (o arquivo do Zotero, os PDFs, a busca), ao abrir um .docx ou .odt com citações do Zotero ou do Mendeley,
// na busca ("já está neste trabalho", "já está na biblioteca") e, junto com os dados iguais, ao ligar as
// obras dos trabalhos à biblioteca (`identica`, em biblioteca.ts).
//
// Duas obras são a mesma quando têm:
//   - o mesmo DOI (basta);
//   - o mesmo ISBN, só na obra inteira (o livro e o relatório) e no mesmo volume: o trabalho dos anais
//     (o evento), o capítulo e o verbete têm o ISBN do livro onde estão, e dois deles do mesmo livro são
//     obras diferentes;
//   - o mesmo endereço, no site e na notícia (o endereço é a própria obra; 5f-5b);
//   - o mesmo título (com o subtítulo), o mesmo primeiro autor e o mesmo ano, só com o mesmo tipo e o
//     mesmo volume ("Obras completas" v. 1 e v. 2 são duas obras).
// Sem diferença de maiúsculas, acentos e pontuação. Na dúvida, a regra deixa duas: uma obra repetida
// na biblioteca se vê e se apaga; uma obra trocada por outra muda a referência sem aviso.
//
// O índice (A-M1): as marcas da biblioteca montadas uma vez (e guardadas para a mesma biblioteca) e
// acrescentadas a cada obra que entra, em vez de recalcular as marcas de todas as obras para cada obra.

import { ehInstituicao, type Referencia } from "../documento/modelo";
import { normalizarDoi } from "../referencias/doi";
import { chaveDoEndereco } from "../referencias/pagina";
import type { Biblioteca, ObraDaBiblioteca } from "./biblioteca";

/** Os índices escritos com um sinal só: "²", "₂", "ₛ". O "™" e o "ª" não são índices. */
const INDICES = /[\u00b2\u00b3\u00b9\u2070-\u209c\u1d2c-\u1d6a]/g;
/** O texto para comparar: minúsculas, sem acentos e só letras e números. O "₂" e o "²" valem o "2" (R27e-3): "CO₂" e "CO2" são o mesmo. */
const paraComparar = (t: string | undefined) =>
  (t ?? "")
    .replace(INDICES, (s) => s.normalize("NFKD"))
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** O ISBN só com os dígitos (e o X do fim do ISBN-10). */
const soOIsbn = (isbn: string | undefined) => (isbn ?? "").toUpperCase().replace(/[^0-9X]/g, "");

/** O volume para comparar: "v. 2", "vol. 2" e "2" são o mesmo. */
const oVolume = (volume: string | undefined) => paraComparar(volume).replace(/^(volume|vol|v)(?=\d)/, "");

/** Os tipos em que o ISBN é da própria obra (e não do livro onde ela está). */
const ISBN_DA_PROPRIA_OBRA = new Set<string>(["livro", "relatorio"]);

/** O que identifica a obra para saber se ela é a mesma que outra (a regra do alto). */
export function marcasDaObra(r: Referencia): string[] {
  const saida: string[] = [];
  const doi = normalizarDoi(r.doi);
  if (doi) saida.push(`doi:${doi}`);
  const volume = oVolume(r.volume);
  const isbn = soOIsbn(r.isbn);
  if (isbn.length >= 10 && ISBN_DA_PROPRIA_OBRA.has(r.tipo)) saida.push(`isbn:${isbn}|${volume}`);
  const endereco = r.tipo === "site" || r.tipo === "noticia" ? chaveDoEndereco(r.url) : null;
  if (endereco) saida.push(`url:${endereco}`);
  const primeiro = r.autores[0];
  const autor = primeiro ? (ehInstituicao(primeiro) ? primeiro.instituicao : primeiro.sobrenome) : "";
  const ano = r.data?.ano ?? r.dataIncerta ?? "";
  const titulo = paraComparar([r.titulo, r.subtitulo].filter(Boolean).join(" "));
  if (titulo) saida.push(`obra:${r.tipo}|${volume}|${titulo}|${paraComparar(autor)}|${ano}`);
  return saida;
}

/** As duas são a mesma obra (a regra do alto). */
export function mesmaObra(a: Referencia, b: Referencia): boolean {
  const minhas = new Set(marcasDaObra(a));
  return marcasDaObra(b).some((m) => minhas.has(m));
}

/** A obra da lista que é a mesma que `r`, se houver (o trabalho, na busca e na gaveta). */
export function igualEntre(obras: readonly Referencia[], r: Referencia): Referencia | undefined {
  return obras.find((o) => mesmaObra(o, r));
}

/**
 * As marcas das obras de uma lista da biblioteca (`Biblioteca.obras`), pela posição de cada obra na lista.
 * A lista só cresce no fim (uma obra que entra) ou troca uma obra no lugar (os dados mudaram): quem a
 * muda avisa o índice (`acrescentar`, `trocar`). As obras são lidas da lista que se passa a cada pergunta,
 * para valer sempre a obra de agora (com as origens que ela ganhou entretanto).
 */
export class IndiceDasMarcas {
  private porMarca = new Map<string, number[]>();
  private marcasNa: string[][] = [];
  private semMarca: number[] = [];

  constructor(obras: readonly ObraDaBiblioteca[] = []) {
    obras.forEach((o, i) => this.guardar(i, o.obra));
  }

  /** Uma cópia, para mudar sem mexer no índice guardado de outra biblioteca. */
  copia(): IndiceDasMarcas {
    const c = new IndiceDasMarcas();
    for (const [m, ps] of this.porMarca) c.porMarca.set(m, [...ps]);
    c.marcasNa = this.marcasNa.map((ms) => [...ms]);
    c.semMarca = [...this.semMarca];
    return c;
  }

  /** A obra que entrou no fim da lista. */
  acrescentar(obra: Referencia): void {
    this.guardar(this.marcasNa.length, obra);
  }

  /** A obra da posição `p` mudou de dados. */
  trocar(p: number, obra: Referencia): void {
    if (p < 0 || p >= this.marcasNa.length) return;
    for (const m of this.marcasNa[p] ?? []) {
      const ps = this.porMarca.get(m);
      if (ps) this.porMarca.set(m, ps.filter((x) => x !== p));
    }
    this.semMarca = this.semMarca.filter((x) => x !== p);
    this.guardar(p, obra);
  }

  private guardar(p: number, obra: Referencia): void {
    const marcas = marcasDaObra(obra);
    this.marcasNa[p] = marcas;
    if (!marcas.length) this.semMarca.push(p);
    for (const m of marcas) {
      const ps = this.porMarca.get(m);
      if (ps) ps.push(p);
      else this.porMarca.set(m, [p]);
    }
  }

  /** As posições, em ordem, das obras com alguma marca de `r` (ou, com `semMarca`, das sem marca quando `r` não tem nenhuma). */
  private posicoes(r: Referencia, semMarca: boolean): number[] {
    const marcas = marcasDaObra(r);
    if (!marcas.length) return semMarca ? [...this.semMarca].sort((x, y) => x - y) : [];
    const ps = new Set<number>();
    for (const m of marcas) for (const p of this.porMarca.get(m) ?? []) ps.add(p);
    return [...ps].sort((x, y) => x - y);
  }

  /** As obras da lista que são a mesma que `r`, na ordem da lista. */
  mesmas(obras: readonly ObraDaBiblioteca[], r: Referencia): ObraDaBiblioteca[] {
    return this.posicoes(r, false)
      .map((p) => obras[p])
      .filter((o): o is ObraDaBiblioteca => !!o);
  }

  /**
   * As obras que podem ter os mesmos dados que `r`: as mesmas pela regra e, quando `r` não tem nada que
   * a identifique (nem título), as que também não têm. Dados iguais têm as mesmas marcas.
   */
  candidatasAIdentica(obras: readonly ObraDaBiblioteca[], r: Referencia): ObraDaBiblioteca[] {
    return this.posicoes(r, true)
      .map((p) => obras[p])
      .filter((o): o is ObraDaBiblioteca => !!o);
  }
}

/** O índice de cada biblioteca (que nunca muda: cada mudança faz uma biblioteca nova). */
const indices = new WeakMap<Biblioteca, IndiceDasMarcas>();

/** O índice das marcas desta biblioteca, montado na primeira vez que se pergunta. Não o mude: use `copia`. */
export function indiceDe(b: Biblioteca): IndiceDasMarcas {
  let i = indices.get(b);
  if (!i) {
    i = new IndiceDasMarcas(b.obras);
    indices.set(b, i);
  }
  return i;
}

/** Guarda o índice já montado de uma biblioteca nova (quem a montou obra a obra), para a próxima pergunta não o refazer. */
export function guardarIndice(b: Biblioteca, i: IndiceDasMarcas): void {
  if (!indices.has(b)) indices.set(b, i);
}

/** A obra da biblioteca que é a mesma que esta, se houver (a primeira, na ordem da biblioteca). */
export function jaNaBiblioteca(b: Biblioteca, r: Referencia): ObraDaBiblioteca | undefined {
  return indiceDe(b).mesmas(b.obras, r)[0];
}
