// As peças da referência que mudam de lugar na lista (R27o-5): o ano, o volume com o número e as páginas, a cidade e a editora.
//
// Cada estilo CSL monta essas peças de um jeito, com a pontuação espalhada em volta delas. Por isso elas não se movem dentro do
// arquivo do estilo: o Apud só põe nele uma marca invisível antes e depois de cada uma (`marcarAsPecas`), deixa o processador
// montar a referência como sempre, e então muda de lugar o texto já pronto, que sabe onde está cada coisa (`porAsPecasNoLugar`).
// Assim vale o mesmo para qualquer estilo, para a obra a que falta um dado e para o ano com letra ("2020a").
//
// Quando uma obra não tem onde pôr a peça (não mostra o ano, não começa pelos autores), ela sai como no estilo.

import type { No } from "./arvore-do-estilo";
import type { ItemCsl } from "./csl-json";
import type { PedacoDaLista } from "./lista";

export const FORMAS_DO_VOLUME = ["v. 25, n. 3, p. 275-296", "25(3), 275-296", "25(3):275-296", "25, 3: 275-296"] as const;
export type FormaDoVolume = (typeof FORMAS_DO_VOLUME)[number];

/** O que muda de lugar (sem o campo: como no estilo). */
export interface LugarDasPecas {
  ano?: "depois dos autores" | "no fim";
  volume?: FormaDoVolume;
  /** Do artigo de revista: o dia e o mês, quando a obra os tem, ou só o ano. */
  dataDoArtigo?: "completa" | "só o ano";
  entreCidadeEEditora?: "dois-pontos" | "vírgula";
}

export type ParteDaData = "day" | "month" | "year";
/** A data por extenso em cada idioma do Apud: a ordem e o que vai entre as partes ("14 de fevereiro de 2020"). */
const DATA_POR_EXTENSO: Record<string, readonly [ParteDaData, string, ParteDaData, string, ParteDaData]> = {
  pt: ["day", " de ", "month", " de ", "year"],
  es: ["day", " de ", "month", " de ", "year"],
  en: ["month", " ", "day", ", ", "year"],
  fr: ["day", " ", "month", " ", "year"],
  it: ["day", " ", "month", " ", "year"],
  de: ["day", ". ", "month", " ", "year"],
};
export const ordemDaData = (idioma: string) => DATA_POR_EXTENSO[idioma.slice(0, 2)] ?? DATA_POR_EXTENSO.en;

// ---------------------------------------------------------------------------
// As marcas

const TIPOS = ["nomes", "data", "titulo", "volume", "numero", "pagina", "rotulo", "cidade", "editora", "publicacao"] as const;
type Tipo = (typeof TIPOS)[number];
const PRIMEIRA = 0xe0b0;
const ABRE = Object.fromEntries(TIPOS.map((t, i) => [t, String.fromCharCode(PRIMEIRA + i)])) as Record<Tipo, string>;
const FECHA = "\uE0BF";
const TEM_MARCA = /[\uE0B0-\uE0BF]/;
/** O texto sem as marcas, e só as marcas dele. */
export const semAsMarcas = (t: string) => t.replace(/[\uE0B0-\uE0BF]/g, "");
export const soAsMarcas = (t: string) => t.replace(/[^\uE0B0-\uE0BF]/g, "");

const PAGINAS = ["page", "page-first"];
const DO_VOLUME: Record<string, Tipo> = { volume: "volume", issue: "numero", page: "pagina", "page-first": "pagina", number: "pagina" };
const DA_PUBLICACAO = ["publisher", "publisher-place", "container-title", "container-title-short", "volume", "issue", "page", "page-first", "number", "edition", "event-place"];

export const ehFolha = (n: No) => (n.nome === "text" && !n.macro && n.at.macro === undefined) || n.nome === "number" || n.nome === "label" || n.nome === "date" || n.nome === "names";
export const variavelDe = (n: No): string | undefined => (ehFolha(n) && n.at.term === undefined && n.at.value === undefined ? n.at.variable : undefined);

/** Põe a marca por dentro da pontuação do elemento. */
function marcar(n: No, tipo: Tipo): void {
  n.at.prefix = (n.at.prefix ?? "") + ABRE[tipo];
  n.at.suffix = FECHA + (n.at.suffix ?? "");
}

const PALAVRA = /[\p{L}\p{N}][\p{L}\p{N}.°º]*(?:\s+[\p{L}\p{N}.°º]+)*/u;
/** As palavras de um prefixo ou sufixo ("vol. ", "n° ") são rótulo: saem junto. */
const marcarAsPalavras = (t: string | undefined) => t?.replace(PALAVRA, (p) => ABRE.rotulo + p + FECHA);

/** Marca os elementos de um trecho do estilo. `acima`: os de volta, do mais perto ao mais longe. */
function marcarOTrecho(nos: readonly No[], lugar: LugarDasPecas, oQueTem: (n: No) => Set<string>, acima: readonly No[] = []): void {
  const data = lugar.ano ?? lugar.dataDoArtigo;
  /** O elemento mais de fora que só tem esta peça: a marca vai nele, e os rótulos ("2. ed.", "(org.)") ficam dentro. */
  const inteiro = (n: No) => {
    let fora = n;
    for (const a of acima) {
      if (!["group", "text", "names"].includes(a.nome)) {
        if (a.nome === "choose" || a.nome === "if" || a.nome.startsWith("else")) continue;
        break;
      }
      const tem = oQueTem(a);
      if (tem.size > 1) break;
      fora = a;
    }
    return fora;
  };
  for (const n of nos) {
    if (!ehFolha(n)) {
      const tem = oQueTem(n);
      // O "vol. " de um grupo só do volume, e a palavra solta ao lado dele ("vol." como texto).
      if (lugar.volume && tem.size && [...tem].every((v) => v in DO_VOLUME)) {
        for (const a of ["prefix", "suffix"]) if (n.at[a]) n.at[a] = marcarAsPalavras(n.at[a])!;
        for (const f of n.filhos) if (f.nome === "text" && f.at.value !== undefined && PALAVRA.test(f.at.value)) marcar(f, "rotulo");
      }
      marcarOTrecho(n.filhos, lugar, oQueTem, [n, ...acima]);
      continue;
    }
    const v = variavelDe(n);
    if (lugar.volume && ((n.nome === "label" && n.at.variable! in DO_VOLUME) || ["volume", "issue", "page", "article-locator"].includes(n.at.term ?? ""))) {
      n.at.prefix = ABRE.rotulo + (n.at.prefix ?? "");
      n.at.suffix = (n.at.suffix ?? "") + FECHA;
      continue;
    }
    if (n.nome === "text" && n.at.term === "no date") {
      if (data) marcar(n, "data");
      continue;
    }
    // "Anôn.": o termo no lugar do autor que falta.
    if (n.nome === "text" && n.at.term === "anonymous") {
      if (lugar.ano) marcar(n, "nomes");
      continue;
    }
    if (n.nome === "names") {
      if (lugar.ano) {
        marcar(inteiro(n), "nomes");
        for (const s of n.filhos) if (s.nome === "substitute") marcarOTrecho(s.filhos, lugar, oQueTem, [s, n, ...acima]);
      }
      continue;
    }
    if (v === undefined || n.nome === "label") continue;
    if (lugar.volume && v in DO_VOLUME) {
      for (const a of ["prefix", "suffix"]) if (n.at[a]) n.at[a] = marcarAsPalavras(n.at[a])!;
      marcar(n, DO_VOLUME[v]);
    }
    if (lugar.entreCidadeEEditora && (v === "publisher" || v === "publisher-place")) marcar(n, v === "publisher" ? "editora" : "cidade");
    if (data && (v === "issued" || v === "year-suffix")) marcar(n, "data");
    if (!lugar.ano) continue;
    if (v === "title") marcar(n, "titulo");
    else if (lugar.ano === "no fim" && DA_PUBLICACAO.includes(v)) marcar(inteiro(n), "publicacao");
  }
  // "[S. l.]: Editora": a palavra escrita no lugar da cidade (ou da editora) que falta.
  const pai = acima[0];
  if (lugar.entreCidadeEEditora && pai?.nome === "group" && nos.length === 2) {
    const escrita = nos.find((n) => n.at.value !== undefined);
    const outra = variavelDe(nos.find((n) => n !== escrita)!);
    if (escrita && (outra === "publisher" || outra === "publisher-place")) marcar(escrita, outra === "publisher" ? "cidade" : "editora");
  }
}

/** O estilo com as marcas: a lista passa a chamar cópias marcadas das macros (o nome delas começa por `prefixo`). Os originais ficam. */
export function marcarAsPecas(layout: No[], macros: Map<string, No[]>, lugar: LugarDasPecas, anoEscrito: boolean, prefixo: string): No[] {
  const copias = new Map<string, No[]>();
  const chamar = (nos: readonly No[]): No[] =>
    nos.map((n) => {
      const copia: No = { ...n, at: { ...n.at }, filhos: chamar(n.filhos) };
      const macro = n.at.macro;
      if (n.nome === "text" && macro !== undefined && macros.has(macro)) {
        if (!copias.has(macro)) {
          copias.set(macro, []);
          copias.set(macro, chamar(macros.get(macro)!));
        }
        copia.at.macro = prefixo + macro;
      }
      return copia;
    });
  const novo = chamar(layout);
  const tem = new Map<No, Set<string>>();
  const daMacro = (nome: string) => copias.get(nome.slice(prefixo.length)) ?? [];
  const oQueTem = (n: No): Set<string> => {
    let s = tem.get(n);
    if (s) return s;
    tem.set(n, (s = new Set()));
    if (ehFolha(n)) {
      const v = n.nome === "names" ? "names" : n.nome === "label" ? undefined : variavelDe(n);
      if (v) s.add(PAGINAS.includes(v) ? "page" : v);
    } else for (const f of n.at.macro !== undefined ? daMacro(n.at.macro) : n.filhos) for (const v of oQueTem(f)) s.add(v);
    return s;
  };
  // O ano já escrito dos estilos do Apud ("2020a") vai em call-number.
  const comoData = (nos: readonly No[]): void => {
    for (const n of nos) {
      if (anoEscrito && (lugar.ano ?? lugar.dataDoArtigo) && variavelDe(n) === "call-number") marcar(n, "data");
      comoData(n.filhos);
    }
  };
  for (const trecho of [novo, ...copias.values()]) {
    comoData(trecho);
    marcarOTrecho(trecho, lugar, oQueTem);
  }
  for (const [nome, corpo] of copias) macros.set(prefixo + nome, corpo);
  return novo;
}

// ---------------------------------------------------------------------------
// O recado ao processador

const RECADO = /<!-- na lista:((?: [a-z]+=[^ ]+)+) -->/;

/** O que a lista de um estilo pede ao processador, e não está escrito no estilo. */
export interface RecadoDaLista extends LugarDasPecas {
  /** O jeito das páginas, no CSL: "expanded" (275-296) ou "minimal-two" (275-96, mas 11-15). */
  paginas?: "expanded" | "minimal-two";
  /** Tira a partícula do meio das iniciais: "M. de L." vira "M. L.". */
  semParticulas?: true;
  /** As opções puseram um título entre aspas: depois de "…?”", o ponto da frase não se repete. */
  aspas?: true;
}

/** O recado, como um comentário no estilo: ele vai junto para a tela, o PDF, o Word e o Markdown. */
export function escreverRecado(csl: string, r: RecadoDaLista): string {
  const partes = [
    r.ano && `ano=${r.ano === "no fim" ? "fim" : "autores"}`,
    r.volume && `volume=${FORMAS_DO_VOLUME.indexOf(r.volume)}`,
    r.dataDoArtigo && `data=${r.dataDoArtigo === "completa" ? "completa" : "ano"}`,
    r.entreCidadeEEditora && `cidade=${r.entreCidadeEEditora === "vírgula" ? "virgula" : "pontos"}`,
    r.paginas && `paginas=${r.paginas}`,
    r.semParticulas && "particulas=sem",
    r.aspas && "aspas=sim",
  ].filter(Boolean);
  return partes.length ? csl.replace(/<style\b[^>]*>/, (s) => `${s}\n  <!-- na lista: ${partes.join(" ")} -->`) : csl;
}

export function recadoDaLista(csl: string): RecadoDaLista {
  const m = csl.match(RECADO);
  if (!m) return {};
  const p = Object.fromEntries(m[1].trim().split(" ").map((x) => x.split("="))) as Record<string, string | undefined>;
  return {
    ...(p.ano ? { ano: p.ano === "fim" ? "no fim" : "depois dos autores" } : {}),
    ...(p.volume ? { volume: FORMAS_DO_VOLUME[Number(p.volume)] } : {}),
    ...(p.data ? { dataDoArtigo: p.data === "ano" ? "só o ano" : "completa" } : {}),
    ...(p.cidade ? { entreCidadeEEditora: p.cidade === "virgula" ? "vírgula" : "dois-pontos" } : {}),
    ...(p.paginas ? { paginas: p.paginas as RecadoDaLista["paginas"] } : {}),
    ...(p.particulas ? { semParticulas: true } : {}),
    ...(p.aspas ? { aspas: true } : {}),
  };
}

// ---------------------------------------------------------------------------
// A referência pronta, letra por letra

/** Uma letra da referência, com as marcas de forma dela (uma fórmula é uma letra só). */
interface Letra {
  c: string;
  p: PedacoDaLista;
}
interface Faixa {
  tipo: Tipo;
  de: number;
  ate: number;
}
const FORMULA = "\uFFFC";
const SIMPLES: PedacoDaLista = { texto: "" };
const simples = (t: string): Letra[] => [...t].map((c) => ({ c, p: SIMPLES }));

class Referencia {
  letras: Letra[] = [];
  faixas: Faixa[] = [];

  constructor(pedacos: readonly PedacoDaLista[], pontoNasAspas: boolean) {
    const abertas: Faixa[] = [];
    const emendas: number[] = [];
    for (const p of pedacos) {
      if (p.formula !== undefined) {
        this.letras.push({ c: FORMULA, p });
        continue;
      }
      for (const c of p.texto) {
        const i = TIPOS.findIndex((t) => ABRE[t] === c);
        if (i >= 0) {
          const f = { tipo: TIPOS[i], de: this.letras.length, ate: this.letras.length };
          abertas.push(f);
          this.faixas.push(f);
        } else if (c === FECHA) {
          const f = abertas.pop();
          if (f) f.ate = this.letras.length;
        } else {
          this.letras.push({ c, p });
          continue;
        }
        emendas.push(this.letras.length);
      }
    }
    for (const f of abertas) f.ate = this.letras.length;
    this.faixas = this.faixas.filter((f) => f.ate > f.de);
    // A marca separou dois sinais que o processador juntaria ("Silva J." e "."): aqui eles se juntam.
    for (const i of [...new Set(emendas)].sort((a, b) => b - a)) this.juntarSinais(i, pontoNasAspas);
  }

  texto(de = 0, ate = this.letras.length): string {
    return this.letras.slice(de, ate).map((l) => l.c).join("");
  }
  juntarSinais(i: number, pontoNasAspas: boolean): void {
    const [a, b] = [this.letras[i - 1]?.c, this.letras[i]?.c];
    if (!a || !b) return;
    if (a === b && /[.,;:\s]/.test(a)) this.apagar(i, i + 1);
    else if (/[?!]/.test(a) && b === ".") this.apagar(i, i + 1);
    else if (/[,;:]/.test(a) && b === ".") this.apagar(i - 1, i);
    else if (pontoNasAspas && /[”’"]/.test(a) && /[.,]/.test(b)) {
      const sinal = this.letras[i];
      this.apagar(i, i + 1);
      if (!/[.,?!]/.test(this.letras[i - 2]?.c ?? "")) this.inserir(i - 1, [sinal]);
    }
  }
  apagar(de: number, ate: number): void {
    this.letras.splice(de, ate - de);
    const n = ate - de;
    const novo = (x: number) => (x <= de ? x : x >= ate ? x - n : de);
    for (const f of this.faixas) [f.de, f.ate] = [novo(f.de), novo(f.ate)];
  }
  /** Põe as letras na posição: uma faixa que termina ali não as leva. */
  inserir(em: number, letras: readonly Letra[]): void {
    this.letras.splice(em, 0, ...letras);
    for (const f of this.faixas) {
      if (f.de >= em) f.de += letras.length;
      if (f.ate > em) f.ate += letras.length;
    }
  }
  /**
   * Tira o trecho e acerta a pontuação que o cercava: dos sinais de antes e de depois, fica o mais forte, e um par de parênteses
   * vazio sai. Devolve onde o trecho estava.
   */
  tirar(de: number, ate: number): number {
    for (;;) {
      const a = this.texto(0, de).match(/[([]\s*$/);
      const b = this.texto(ate).match(/^\s*[)\]]/);
      if (!a || !b) break;
      de -= a[0].length;
      ate += b[0].length;
    }
    const antes = this.texto(0, de).match(/[\s,;:.]*$/)![0];
    const depois = this.texto(ate).match(/^[\s,;:.]*/)![0];
    const temAntes = de - antes.length > 0;
    const temDepois = ate + depois.length < this.letras.length;
    const abreAntes = /[([]$/.test(this.texto(0, de - antes.length));
    const fechaDepois = /^[)\]]/.test(this.texto(ate + depois.length));
    const forca = (t: string) => (t.includes(".") ? 5 : t.includes(";") ? 4 : t.includes(",") ? 3 : t.includes(":") ? 2 : t ? 1 : 0);
    let ficaAntes: boolean;
    let ficaDepois = false;
    if (!temAntes || abreAntes) ficaAntes = false;
    else if (fechaDepois) ficaAntes = forca(antes) === 5;
    else if (!temDepois) {
      // No fim da referência, só o ponto dela.
      const comPonto = antes.startsWith(".") || depois.includes(".");
      this.apagar(de - antes.length, this.letras.length);
      if (comPonto) this.inserir(this.letras.length, simples("."));
      return de - antes.length;
    } else {
      ficaAntes = forca(antes) >= forca(depois);
      ficaDepois = !ficaAntes;
    }
    if (!ficaDepois && depois) this.apagar(ate, ate + depois.length);
    this.apagar(ficaAntes ? de : de - antes.length, ate);
    return ficaAntes ? de : de - antes.length;
  }
  pedacos(): PedacoDaLista[] {
    const saida: PedacoDaLista[] = [];
    let ultimo: PedacoDaLista | undefined;
    for (const { c, p } of this.letras) {
      if (c === FORMULA && p.formula !== undefined) saida.push(p);
      else if (ultimo === p) saida[saida.length - 1].texto += c;
      else saida.push({ ...p, texto: c });
      ultimo = c === FORMULA ? undefined : p;
    }
    return saida;
  }
  de(tipo: Tipo): Faixa[] {
    return this.faixas.filter((f) => f.tipo === tipo && f.ate > f.de);
  }
}

// ---------------------------------------------------------------------------
// As mudanças

const REVISTAS = ["article-journal", "article-magazine"];
/** A lei, a decisão e a patente: o número e a data são o nome delas, e não se mexe. */
const DO_DIREITO = ["legislation", "bill", "legal_case", "patent"];

export interface DadosDaObra {
  item: ItemCsl;
  /** As páginas do item escritas como o estilo escreve (o traço e a forma curta). */
  paginas: (p: string) => string;
  /** O item leva o número do artigo no lugar das páginas: sem o "p.". */
  semPaginas: boolean;
  /** O nome abreviado de um mês (1 a 12), como o estilo escreve. */
  mes: (n: number) => string;
  /** O idioma da lista ("pt-BR"). */
  idioma: string;
  /** O estilo põe o ponto e a vírgula dentro das aspas (o inglês dos Estados Unidos). */
  pontoNasAspas: boolean;
}

function mudarVolume(r: Referencia, forma: FormaDoVolume, d: DadosDaObra): void {
  const dele = new Set<Tipo>(["volume", "numero", "pagina", "rotulo"]);
  const faixas = r.faixas.filter((f) => dele.has(f.tipo)).sort((a, b) => a.de - b.de);
  const primeira = (t: Tipo) => faixas.find((f) => f.tipo === t);
  if (!primeira("volume") && !primeira("numero") && !primeira("pagina")) return;
  const copia = (t: Tipo) => {
    const f = primeira(t);
    return f && r.letras.slice(f.de, f.ate);
  };
  // Um dado que o estilo não mostra sai da obra: quem pediu "25(3), 275-296" quer os três.
  const doItem = (v: unknown, como = (t: string) => t) => (v === undefined || v === "" ? undefined : simples(como(String(v))));
  const comRotulo = forma.startsWith("v.");
  // "v. 25": o destaque que um estilo dá só ao número do volume não fica ao lado do "v.".
  const semForma = (l: Letra[] | undefined) => (comRotulo ? l?.map((x) => (x.c === FORMULA ? x : { c: x.c, p: SIMPLES })) : l);
  const volume = semForma(copia("volume")) ?? doItem(d.item.volume);
  const numero = copia("numero") ?? doItem(d.item.issue);
  const numeroDoArtigo = d.semPaginas || !d.item.page;
  const paginas = (!numeroDoArtigo && /\d/.test(r.texto(primeira("pagina")?.de ?? 0, primeira("pagina")?.ate ?? 0)) && r.texto(primeira("pagina")!.de, primeira("pagina")!.ate).length < String(d.item.page).length - 2 ? undefined : copia("pagina")) ?? doItem(d.item.page, d.paginas);
  const junto = (partes: Array<Letra[] | undefined>, entre: string) => partes.filter((p) => p?.length).reduce<Letra[]>((a, p) => (a.length ? [...a, ...simples(entre), ...p!] : [...p!]), []);
  const rotulado = (palavra: string, l: Letra[] | undefined) => l && (comRotulo ? [...simples(`${palavra} `), ...l] : l);
  const comeco = forma.startsWith("25(3)") ? [...(volume ?? []), ...(numero ? [...simples("("), ...numero, ...simples(")")] : [])] : junto([rotulado("v.", volume), rotulado("n.", numero)], ", ");
  const bloco = junto([comeco, numeroDoArtigo ? paginas : rotulado("p.", paginas)], forma === "25(3):275-296" ? ":" : forma === "25, 3: 275-296" ? ": " : ", ");
  // As peças vizinhas, separadas só por pontuação, são um trecho só.
  const trechos: Faixa[] = [];
  for (const f of faixas) {
    const u = trechos[trechos.length - 1];
    if (u && (f.de <= u.ate || /^[\s().,:;[\]/–-]*$/.test(r.texto(u.ate, f.de)))) u.ate = Math.max(u.ate, f.ate);
    else trechos.push({ tipo: "volume", de: f.de, ate: f.ate });
  }
  for (const t of trechos) {
    const conta = (re: RegExp) => (r.texto(t.de, t.ate).match(re) ?? []).length;
    if (conta(/[([]/g) > conta(/[)\]]/g) && /^[)\]]/.test(r.texto(t.ate))) t.ate++;
    if (conta(/[)\]]/g) > conta(/[([]/g) && /[([]$/.test(r.texto(0, t.de))) t.de--;
  }
  for (const t of trechos.slice(1).reverse()) r.tirar(t.de, t.ate);
  const { de, ate } = trechos[0];
  // O espaço entre o rótulo no fim ("275 p.") e a pontuação não sobra.
  r.faixas = r.faixas.filter((f) => !(f.de >= de && f.ate <= ate));
  r.apagar(de, ate);
  r.inserir(de, bloco);
  r.faixas.push({ tipo: "publicacao", de, ate: de + bloco.length });
  // O número solto antes do bloco é outra coisa: um espaço os separa.
  // E "1982;25(3)" fica colado, como nos estilos que o escrevem assim, mas "1982; v. 25" leva o espaço.
  if ((comRotulo && volume ? /[\p{L}\p{N},;:.]$/u : /[\p{L}\p{N}]$/u).test(r.texto(0, de))) r.inserir(de, simples(" "));
}

function mudarCidade(r: Referencia, v: NonNullable<LugarDasPecas["entreCidadeEEditora"]>): void {
  for (const cidade of r.de("cidade")) {
    const editora = r.de("editora").find((e) => {
      const [a, b] = e.de < cidade.de ? [e, cidade] : [cidade, e];
      return a.ate <= b.de && /^[\s,;:.()–-]*$/.test(r.texto(a.ate, b.de)) && !/[()]/.test(r.texto(a.ate, b.de));
    });
    if (!editora) continue;
    const [a, b] = editora.de < cidade.de ? [editora, cidade] : [cidade, editora];
    const [textoA, textoB] = [r.letras.slice(a.de, a.ate), r.letras.slice(b.de, b.ate)];
    const entre = simples(v === "vírgula" ? ", " : ": ");
    // Com os dois-pontos, a cidade vem antes: "São Paulo: Vértice".
    const par = v === "dois-pontos" && a === editora ? [...textoB, ...entre, ...textoA] : [...textoA, ...entre, ...textoB];
    const { de } = a;
    const { ate } = b;
    r.faixas = r.faixas.filter((f) => !(f.de >= de && f.ate <= ate && f.tipo !== "publicacao"));
    const fim = r.faixas.some((f) => f.tipo === "publicacao" && f.de >= de && f.ate <= ate);
    r.faixas = r.faixas.filter((f) => !(f.de >= de && f.ate <= ate));
    r.apagar(de, ate);
    r.inserir(de, par);
    if (fim) r.faixas.push({ tipo: "publicacao", de, ate: de + par.length });
    return;
  }
}

const escapado = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Onde o ano está dentro de uma data já escrita ("23 mar. 1982a": 8 a 13). */
function anoDentro(texto: string, item: ItemCsl): [number, number] | undefined {
  // O ano já escrito dos estilos do Apud, inteiro: "2020a", "[ca. 1960]", "[entre 1906 e 1912]", "[2019?]b".
  const escrito = item["call-number"];
  const i = typeof escrito === "string" && escrito ? texto.indexOf(escrito) : -1;
  if (i >= 0) return [i, i + (escrito as string).length];
  const partes = (item.issued as { "date-parts"?: unknown[][] } | undefined)?.["date-parts"];
  const ano = partes?.[0]?.[0];
  if (ano !== undefined) {
    const fim = partes?.[1]?.[0];
    const m = texto.match(new RegExp(`(?<!\\d)${escapado(String(ano))}(?:\\p{L}{1,2}(?![\\p{L}]))?(?:\\s?[–/-]\\s?${fim === undefined ? "(?!)" : `(?:${escapado(String(fim))}|${escapado(String(fim).slice(-2))})`}(?:\\p{L}(?!\\p{L}))?)?`, "u"));
    if (m) return [m.index!, m.index! + m[0].length];
    return undefined;
  }
  return texto ? [0, texto.length] : undefined;
}

/** O dia e o mês que ficam quando o ano sai da data: "23 de março de " vira "23 de março". */
const semOResto = (t: string): [number, number] => {
  const antes = t.match(/^[\s,/–-]*(?:de\s+)?/)![0].length;
  const depois = t.slice(antes).match(/(?:\s+(?:de|del|of))?[\s,/–-]*$/)![0].length;
  return [antes, t.length - depois];
};

function mudarAno(r: Referencia, v: NonNullable<LugarDasPecas["ano"]>, d: DadosDaObra): void {
  const datas = r.de("data").sort((a, b) => a.de - b.de);
  const comAno = datas.filter((f) => anoDentro(r.texto(f.de, f.ate), d.item));
  if (!comAno.length) return;
  const titulo = r.de("titulo")[0];
  const nomes = r.de("nomes").sort((a, b) => a.de - b.de || b.ate - a.ate);
  const fimDe = (fs: readonly Faixa[]) => fs.reduce<Faixa | undefined>((a, f) => (!a || f.ate > a.ate ? f : a), undefined);
  let lugar: Faixa | undefined;
  if (v === "depois dos autores") {
    const autores = nomes[0];
    // Antes dos autores, só o número ou o código da obra na lista ("[3]", "[Reis82]").
    const soOCodigo = (t: string) => /^\s*\S*\s*$/.test(t);
    // Sem autor, a obra entra pelo título, e o ano vai depois dele.
    lugar = autores && (!titulo || autores.de <= titulo.de) ? autores : (d.item.author as unknown[] | undefined)?.length ? undefined : titulo;
    if (!lugar || !soOCodigo(r.texto(0, lugar.de))) return;
    const entre = comAno[0].de >= lugar.ate ? r.texto(lugar.ate, comAno[0].de) : "x";
    // Entre os dois pode haver o nome de usuário: "Pavan, J. [@jupavan]. (2022, 1 de julho)".
    if (/^[\s,.]*(?:\[[^\]]*\][\s,.]*)?[([]\s*$/.test(entre) && comAno.length === 1) return;
  } else {
    const ultima = fimDe(r.de("publicacao"));
    lugar = ultima ?? titulo;
    if (!lugar) return;
    // Já está no fim: nada da publicação vem depois dele.
    if (comAno.length === 1 && comAno[0].de >= lugar.ate) return;
  }
  // O que sai: o ano com a letra ou, no fim, a data inteira (a mais completa, quando o estilo escreve duas).
  const primeira = v === "no fim" ? comAno.reduce((x, f) => (f.ate - f.de > x.ate - x.de ? f : x)) : comAno[0];
  const [a, b] = anoDentro(r.texto(primeira.de, primeira.ate), d.item)!;
  let letras = r.letras.slice(primeira.de + a, primeira.de + b);
  // A letra que o estilo escreve à parte, colada no ano (year-suffix).
  const aparte = datas.find((f) => f !== primeira && f.ate - f.de <= 2 && /^\p{L}+$/u.test(r.texto(f.de, f.ate)) && f.de - primeira.ate <= 1 && f.de >= primeira.ate);
  if (aparte) letras = [...letras, ...r.letras.slice(aparte.de, aparte.ate)];
  if (v === "no fim") {
    const resto = datas.find((f) => f !== aparte && !comAno.includes(f));
    if (/[\p{L}\p{N}]/u.test(r.texto(primeira.de, primeira.de + a) + r.texto(primeira.de + b, primeira.ate))) letras = [...r.letras.slice(primeira.de, primeira.ate), ...(aparte ? r.letras.slice(aparte.de, aparte.ate) : [])];
    else if (resto) {
      // O dia e o mês numa peça e o ano em outra: no fim, a data inteira.
      const t = r.texto(resto.de, resto.ate);
      const [de, ate] = semOResto(t);
      const entre = /^(pt|es)/.test(d.idioma) && !/\.$/.test(t.slice(de, ate)) ? " de " : /^en/.test(d.idioma) && /\d$/.test(t.slice(de, ate)) ? ", " : " ";
      letras = [...r.letras.slice(resto.de + de, resto.de + ate), ...simples(entre), ...letras];
    }
  }
  for (const f of [...datas].reverse()) {
    const t = r.texto(f.de, f.ate);
    const onde = f === aparte || v === "no fim" ? ([0, t.length] as const) : anoDentro(t, d.item);
    if (!onde) continue;
    const antes = t.slice(0, onde[0]);
    const depois = t.slice(onde[1]);
    const sobra = /[\p{L}\p{N}]/u.test(antes) ? [0, semOResto(antes)[1]] : /[\p{L}\p{N}]/u.test(depois) ? [onde[1] + semOResto(depois)[0], t.length] : undefined;
    if (!sobra) {
      const em = r.tirar(f.de, f.ate);
      // "Reis E (1982) Elites": sem o ano, o ponto separa o autor do título.
      const colado = nomes.some((n) => Math.abs(n.ate - em) <= 1) && titulo && /^\s?$/.test(r.texto(em, titulo.de)) && /[\p{L}\p{N}]\s?$/u.test(r.texto(0, em));
      if (colado && v === "no fim") {
        r.apagar(em - (/\s$/.test(r.texto(0, em)) ? 1 : 0), titulo.de);
        r.inserir(titulo.de, simples(". "));
      }
    } else {
      r.apagar(f.de + sobra[1], f.ate);
      r.apagar(f.de, f.de + sobra[0]);
      // "17 fev." e o ponto de depois.
      r.juntarSinais(f.ate, false);
    }
  }
  const texto = letras.map((l) => l.c).join("");
  // "([2019?]b)": dentro dos parênteses, sem os colchetes.
  const fechaEm = v === "depois dos autores" && /^\[[^\]]*\]\p{L}{0,2}$/u.test(texto) ? letras.findIndex((l) => l.c === "]") : -1;
  const ano = fechaEm < 0 ? letras : [...letras.slice(1, fechaEm), ...letras.slice(fechaEm + 1)];
  let em = lugar.ate;
  if (v === "depois dos autores") {
    while (/^[”’"»]/.test(r.texto(em))) em++;
    // "Silva, J., " com o ano no meio: a vírgula passa para depois dele.
    const sinais = r.texto(0, em).match(/[,;:]\s*$/);
    if (sinais) em -= sinais[0].length;
    // "K. " antes do título: o ponto era também o do fim dos autores, e volta depois do ano.
    const pontoDosAutores = lugar === nomes[0] && /\.$/.test(r.texto(0, em)) && /^\s+[^\s([,.;:]/.test(r.texto(em));
    const bloco = [...simples(" ("), ...ano, ...simples(pontoDosAutores ? ")." : ")")];
    r.inserir(em, bloco);
    const depois = em + bloco.length;
    if (/^[\p{L}\p{N}“"«‘]/u.test(r.texto(depois))) r.inserir(depois, simples(" "));
    return;
  }
  // Fora das aspas e dos parênteses do número; dentro dos da editora: "(São Paulo: Vértice, 1986)".
  const fecho = r.texto(em).match(/^[”’"»]*/)![0];
  em += fecho.length;
  const abertos = r.texto(lugar.de, lugar.ate);
  if (/^[)\]]/.test(r.texto(em)) && (/\d$/.test(abertos) || /\($/.test(r.texto(0, lugar.de)))) em++;
  // "Instagram: @jupavan": o nome de usuário é da rede.
  em += r.texto(em).match(/^:\s*@[\p{L}\p{N}._-]*[\p{L}\p{N}_]/u)?.[0].length ?? 0;
  if (/[.,;:]$/.test(r.texto(0, em)) && /^\s*$/.test(r.texto(em))) em--;
  r.inserir(em, [...simples(", "), ...ano]);
  r.juntarSinais(em + 2 + ano.length, false);
  // O que o estilo pôs depois da última peça ("1987, .", "1994. .") vira um ponto só.
  const fim = r.texto().match(/(?:[\s,;:]+|\.\s+)(?=\.\s*$)/);
  if (fim) r.apagar(fim.index!, fim.index! + fim[0].length);
  // "s.d." no fim: o ponto da abreviatura é também o da referência.
  if (/[^.]\.\.$/.test(r.texto())) r.apagar(r.letras.length - 1, r.letras.length);
}

/** A data de um artigo de revista: com o dia e o mês, quando a obra os tem, ou só o ano. */
function mudarData(r: Referencia, v: NonNullable<LugarDasPecas["dataDoArtigo"]>, d: DadosDaObra): void {
  const datas = r.de("data").sort((a, b) => a.de - b.de);
  const comAno = datas.filter((f) => anoDentro(r.texto(f.de, f.ate), d.item));
  if (!comAno.length || !d.item.issued) return;
  if (v === "só o ano") {
    for (const f of [...datas].reverse()) {
      const t = r.texto(f.de, f.ate);
      const ano = anoDentro(t, d.item);
      if (ano) {
        r.apagar(f.de + ano[1], f.ate);
        r.apagar(f.de, f.de + ano[0]);
      } else if (/\p{L}{3}|\p{N}/u.test(t)) r.tirar(f.de, f.ate);
    }
    return;
  }
  const [, mes, dia] = ((d.item.issued as { "date-parts"?: unknown[][] })["date-parts"]?.[0] ?? []).map(Number);
  // O dia já aparece, ou a obra não tem mês (ou tem uma estação do ano): fica como está.
  if (!mes || mes > 12 || (dia && datas.some((f) => new RegExp(`(?<!\\d)0?${dia}(?!\\d)`).test(r.texto(f.de, f.ate).replace(/\d{4}/, ""))))) return;
  if (!dia && datas.some((f) => /\p{L}{3}/u.test(r.texto(f.de, f.ate)))) return;
  // O mês escrito numa peça à parte do ano sai: a data vai inteira onde está o ano.
  for (const f of [...datas].reverse()) if (!comAno.includes(f) && /\p{L}{3}/u.test(r.texto(f.de, f.ate))) r.tirar(f.de, f.ate);
  const f = comAno[comAno.length - 1];
  const [a, b] = anoDentro(r.texto(f.de, f.ate), d.item)!;
  const ano = r.letras.slice(f.de + a, f.de + b);
  const ordem = ordemDaData(d.idioma);
  const partes: Record<ParteDaData, Letra[] | undefined> = { year: ano, month: simples(d.mes(mes)), day: dia ? simples(String(dia)) : undefined };
  const inteira = ([0, 2, 4] as const).reduce<Letra[]>((t, i) => {
    const parte = partes[ordem[i] as ParteDaData];
    return !parte ? t : t.length ? [...t, ...simples(ordem[i - 1] === " de " ? " " : ordem[i - 1]), ...parte] : [...parte];
  }, []);
  const em = f.de;
  const espacos = (t: string, re: RegExp) => simples(t.match(re)![0]);
  const tinha = r.texto(f.de, f.ate);
  inteira.unshift(...espacos(tinha, /^\s*/));
  inteira.push(...espacos(tinha, /\s*$/));
  r.apagar(f.de, f.ate);
  r.inserir(em, inteira);
  f.de = em;
  f.ate = em + inteira.length;
}

/** Muda de lugar as peças de uma referência pronta. Sem marca nenhuma, devolve os mesmos pedaços. */
export function porAsPecasNoLugar(pedacos: PedacoDaLista[], lugar: LugarDasPecas, d: DadosDaObra): PedacoDaLista[] {
  if (!pedacos.some((p) => TEM_MARCA.test(p.texto))) return pedacos;
  const r = new Referencia(pedacos, d.pontoNasAspas);
  if (lugar.volume && REVISTAS.includes(d.item.type)) mudarVolume(r, lugar.volume, d);
  if (lugar.dataDoArtigo && REVISTAS.includes(d.item.type)) mudarData(r, lugar.dataDoArtigo, d);
  if (lugar.entreCidadeEEditora) mudarCidade(r, lugar.entreCidadeEEditora);
  if (lugar.ano && !DO_DIREITO.includes(d.item.type)) mudarAno(r, lugar.ano, d);
  return r.pedacos();
}

/** O título entre aspas que termina em "?" ou "!" já fecha a frase: o ponto logo depois das aspas sai. */
export function semPontoDepoisDaPergunta(pedacos: PedacoDaLista[]): PedacoDaLista[] {
  let antes = "";
  return pedacos.flatMap((p) => {
    if (p.formula !== undefined) {
      antes = "";
      return [p];
    }
    const texto = [...p.texto].filter((c) => {
      if (c === "." && /[?!]\s?[”’"»]$/.test(antes)) return false;
      antes = (antes + c).slice(-4);
      return true;
    });
    return texto.length ? [{ ...p, texto: texto.join("") }] : [];
  });
}
