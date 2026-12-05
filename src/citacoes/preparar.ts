// Prepara as referências citadas para os estilos do Apud (abnt.csl e apa.csl),
// já no CSL-JSON que o citeproc-js lê (parte 5a).
//
// O CSL não tem campos para algumas regras da ABNT, como o subtítulo sem
// destaque e a data incerta. Aqui o Apud arruma os dados antes de chamar o
// estilo. Cada ajuste vem do valor de uma regra do modelo (a lista única,
// modelos/citacoes.ts; até a 5a-2, da presença da regra), e o lugar de cada
// dado (genre, archive, call-number) vem do estilo que vai ler: é a "forma dos
// dados" do estilo (FORMA_DOS_DADOS), e não a norma do modelo. Assim um modelo
// que herda da ABNT, ou um que troque o estilo, continua certo.
//
// Até a 5a-1, os dados passavam pelo formato do hayagriva (o do Typst) e por
// uma ponte. Desde a 5a-2 vão direto para o CSL-JSON, com o mesmo resultado,
// campo por campo. O citeproc-js ordena a lista sozinho (os acentos e os
// números); as letras 2020a e 2020b continuam do Apud, porque o editor mostra
// as citações enquanto a pessoa digita, e o citeproc-js roda no worker. Elas
// usam a mesma comparação do citeproc-js, e um teste confere que batem com a
// ordem da lista.

import { niveisDaInstituicao, type Autor, type Referencia } from "../documento/modelo";
import type { PerfilResolvido } from "../perfis";
import { LeitorDeCitacoes, ORDEM_DAS_LETRAS } from "../modelos/citacoes";
import { autoresComAInstituicao } from "./instituicao";
import { dataNoCsl, nomeNoCsl, paraCslJson, TIPO_NO_CSL, type ItemCsl, type NomeCsl } from "./csl-json";

export { PARTICULAS } from "./csl-json";

/**
 * Onde cada estilo espera os dados que o CSL não tem: a forma da ABNT (o
 * subtítulo em genre, o evento e o tipo da tese em archive) ou a da APA. Um
 * estilo que não é do Apud (importado de uma revista, 4a) recebe os dados como
 * o Zotero os daria ("csl").
 */
export type FormaDosDados = "abnt" | "apa" | "csl";

export const FORMA_DOS_DADOS: Record<string, FormaDosDados> = { "abnt.csl": "abnt", "apa.csl": "apa" };

/** A forma dos dados do estilo do modelo (a regra "estilo csl"). */
export function formaDosDados(perfil: PerfilResolvido): FormaDosDados {
  return FORMA_DOS_DADOS[perfil.regras.get("estilo csl")?.texto ?? ""] ?? "csl";
}

/** Artigos e palavras de uma sílaba que, no início do título, vão junto com a palavra seguinte. */
const PALAVRAS_QUE_VAO_JUNTO = new Set([
  "o", "a", "os", "as", "um", "uma", "uns", "umas",
  "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
  "por", "com", "sem", "sob", "e", "que", "se", "ao", "aos", "à", "às",
]);

/** As palavras que formam a "primeira palavra" do título na ABNT (com o artigo, se houver). */
export function primeirasPalavras(titulo: string): { inicio: string; resto: string } {
  const palavras = titulo.trim().split(/\s+/);
  let n = 1;
  while (n < palavras.length && PALAVRAS_QUE_VAO_JUNTO.has(palavras[n - 1].toLowerCase())) n++;
  return { inicio: palavras.slice(0, n).join(" "), resto: palavras.slice(n).join(" ") };
}

/**
 * "Anais do Seminário de Diamantina" vira "Anais": a ABNT mostra só a
 * designação, seguida de [...] (NBR 6023:2025, 7.8.4).
 */
export function designacaoDosAnais(titulo: string): { designacao: string; cortou: boolean } {
  const partes = titulo.split(/\s+(?=d[oa]s?\s)/);
  return { designacao: partes[0], cortou: partes.length > 1 };
}

const maiusculas = (s: string) => s.toLocaleUpperCase("pt-BR");
const primeiraMaiuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase("pt-BR") + texto.slice(1);

/** "[201-?]" vira o ano 2010, só para ordenar a lista. */
function anoDaDataIncerta(texto: string): number | undefined {
  const digitos = texto.match(/\d[\d-]{3}/)?.[0];
  return digitos ? Number(digitos.replace(/-/g, "0")) : undefined;
}

/**
 * O sobrenome em maiúsculas: SILVA, João. Instituição: o nome inteiro, ou só
 * a entidade principal (BRASIL. Ministério da Saúde). O Apud escreve as
 * maiúsculas, e não o estilo, por causa da instituição com subordinação: o
 * estilo só sabe pôr o nome inteiro.
 */
function emMaiusculas(n: NomeCsl, soAPrincipal: boolean): NomeCsl {
  if ("family" in n) return { ...n, family: maiusculas(n.family) };
  if (!soAPrincipal) return { literal: maiusculas(n.literal) };
  const [principal, ...subordinadas] = niveisDaInstituicao(n.literal);
  return { literal: [maiusculas(principal), ...subordinadas].join(". ") };
}

/** Tipos cujo título sai sem destaque na ABNT (o destaque vai na obra maior). */
const TITULO_SEM_DESTAQUE = new Set(["capitulo", "artigo", "evento", "noticia", "lei"]);

/** O que o estilo põe no lugar do subtítulo e o que entra no título. */
interface Titulo {
  titulo: string;
  /** O subtítulo sem destaque, que vai em genre (ABNT). */
  subtitulo?: string;
}

/**
 * Subtítulo: com "referências, destaque do subtítulo: nenhum" (ABNT), o de um
 * título com destaque vai para "genre", que o abnt.csl escreve sem destaque
 * (**Psicologia clínica**: fundamentos). O de capítulos, artigos, trabalhos em
 * evento, notícias e leis, cujo título já sai sem destaque, junta ao título
 * depois de dois-pontos. Nos outros casos, sempre junta (com "referências,
 * título da obra: maiúscula só na primeira palavra…", da APA, com a primeira
 * letra maiúscula). O subtítulo em "genre" é da forma dos dados do abnt.csl: no
 * apa.csl, o "genre" é outra coisa, e o subtítulo junta ao título.
 */
function titulo(t: string, sub: string | undefined, semDestaqueAqui: boolean, regras: LeitorDeCitacoes, forma: FormaDosDados): Titulo {
  if (sub === undefined) return { titulo: t };
  if (forma === "abnt" && regras.e("referências, destaque do subtítulo", "nenhum") && !semDestaqueAqui) return { titulo: t, subtitulo: sub };
  return { titulo: `${t}: ${regras.e("referências, título da obra", "como escrito") ? sub : primeiraMaiuscula(sub)}` };
}

/** Uma referência citada, pronta para o estilo do Apud. */
function prepararUma(ref: Referencia, regras: LeitorDeCitacoes, forma: Exclude<FormaDosDados, "csl">): ItemCsl {
  const abnt = forma === "abnt";
  const p = ref.publicacao;
  const item: ItemCsl = { id: ref.id, type: "" };
  const pos = (campo: string, valor: unknown) => {
    if (valor !== undefined && valor !== "") item[campo] = valor;
  };

  // Os nomes: a partícula no campo próprio e, na ABNT, o sobrenome em maiúsculas
  // (desde a 5c, a mudança por cima "estilo, sobrenome", que nos estilos do Apud é escrita aqui).
  const sobrenomeEmMaiusculas = regras.e("estilo, sobrenome", "maiúsculas");
  const soAPrincipal = regras.e("referências, entidade subordinada", "só a principal em maiúsculas");
  // A instituição em partes (5c, decisão 23): a jurisdição antes do órgão (ou não) e, com "só a sigla", a sigla.
  const comJurisdicao = regras.e("referências, jurisdição do órgão", "antes do órgão");
  const soASigla = regras.e("citação, sigla da instituição", "só a sigla");
  const nomes = (autores: Autor[]) =>
    autoresComAInstituicao(autores, comJurisdicao, soASigla).map((a) => {
      const n = nomeNoCsl(a);
      return sobrenomeEmMaiusculas ? emMaiusculas(n, soAPrincipal) : n;
    });
  const organizados = ref.tipo === "livro" && ref.autoresOrganizadores && ref.autores.length > 0;
  const temAutor = ref.autores.length > 0;

  // O tipo: o artigo, o trabalho em evento e a notícia sem a obra maior são "article". A lei é
  // sempre "legislation", como o Zotero a daria (até a 5c, a lei sem editora nem cidade ia como
  // "bill", um projeto de lei, como o Typst lia; nos estilos do Apud as duas saem iguais, conferido na 5c).
  if (!p && (ref.tipo === "artigo" || ref.tipo === "evento" || ref.tipo === "noticia")) item.type = "article";
  else item.type = TIPO_NO_CSL[ref.tipo];

  // O título. Obra sem autor (ABNT): entra pelo título, com a primeira palavra
  // em maiúsculas ("referências, obra sem autor"), e a chamada usa a primeira
  // palavra e [...] ("citação, obra sem autor").
  let principal: Titulo;
  const primeiraEmMaiusculas = !temAutor && regras.e("referências, obra sem autor", "entra pelo título, primeira palavra em maiúsculas");
  const chamadaCurta = !temAutor && regras.e("citação, obra sem autor", "primeira palavra do título e [...]");
  if (primeiraEmMaiusculas || chamadaCurta) {
    const inteiro = ref.subtitulo ? `${ref.titulo}: ${ref.subtitulo}` : ref.titulo;
    const { inicio, resto } = primeirasPalavras(inteiro);
    principal = { titulo: primeiraEmMaiusculas ? [maiusculas(inicio), resto].filter(Boolean).join(" ") : inteiro };
    if (chamadaCurta) item["title-short"] = `${inicio} [...]`;
  } else {
    principal = titulo(ref.titulo, ref.subtitulo, TITULO_SEM_DESTAQUE.has(ref.tipo), regras, forma);
  }
  // Lei na ABNT: o "[Constituição (1988)]." do começo do título vai sem destaque
  // (em genre), e o resto do título leva o negrito (NBR 6023:2025, 7.11.1).
  const lei = abnt && ref.tipo === "lei" && !item["title-short"] ? /^(\[[^\]]+\])\.?\s+(\S[\s\S]*)$/.exec(principal.titulo) : null;
  item.title = lei ? lei[2] : principal.titulo;

  if (temAutor && !organizados) item.author = nomes(ref.autores);
  if (organizados) item.editor = nomes(ref.autores);
  else if (p?.organizadores?.length) item.editor = nomes(p.organizadores);
  // Os autores do livro de um capítulo (5f-1a): sem "(org.)", e no lugar dos organizadores.
  if (p?.autores?.length) item["container-author"] = nomes(p.autores);
  // As outras pessoas da obra (5f-1a): o tradutor e o ilustrador, na ordem direta e como escritos
  // ("Tradução: Sonia da Silva"; na APA, "(S. da Silva, Trad.)"), sem as maiúsculas do autor.
  if (ref.papeis?.tradutor?.length) item.translator = ref.papeis.tradutor.map(nomeNoCsl);
  if (ref.papeis?.ilustrador?.length) item.illustrator = ref.papeis.ilustrador.map(nomeNoCsl);
  // A obra original (5f-1a): a APA escreve só a data no fim, "(Trabalho original publicado em 1915)"
  // (APA 7, 9.39 e 9.40); o título, a editora e a cidade originais ficam para levar a obra para fora. O
  // abnt.csl não a lê.
  if (ref.original?.data) item["original-date"] = dataNoCsl(ref.original.data);

  // A obra maior: a revista, o livro do capítulo, os anais, o jornal, a rede social.
  const obraMaior = p ? titulo(p.titulo, p.subtitulo, false, regras, forma) : undefined;
  let tituloDaObraMaior = obraMaior?.titulo;

  // A data. Data incerta: na ABNT sai como escrita ([201-?]); na APA, sem data (s.d.).
  if (ref.data) item.issued = dataNoCsl(ref.data);
  if (ref.dataIncerta !== undefined && regras.textoOuVazio("referências, data provável")) {
    item["call-number"] = ref.dataIncerta;
    const ano = anoDaDataIncerta(ref.dataIncerta);
    if (ano) item.issued = { "date-parts": [[ano]] };
  }

  // O endereço, o acesso e o DOI. APA: com DOI, o endereço não aparece.
  if (ref.url && !(ref.doi && regras.sim("referências, doi dispensa endereço e acesso"))) {
    item.URL = ref.url;
    if (ref.acesso) item.accessed = dataNoCsl(ref.acesso);
  }
  pos("DOI", ref.doi);

  // O número: o eletrônico do artigo sem página, ou o número na série do relatório.
  pos("number", ref.tipo === "artigo" ? ref.numeroEletronico : ref.tipo === "relatorio" ? ref.numeroNaSerie : undefined);

  // As notas (elementos complementares), que os estilos do Apud escrevem antes
  // do endereço, no campo dimensions. Na ABNT, o estilo põe o ponto entre os
  // elementos, então sai o ponto final escrito.
  const notas = ref.notas?.trim();
  if (notas) item.dimensions = abnt ? notas.replace(/\.+\s*$/, "") : notas;

  // O que vai em genre (sem destaque) e em archive (ABNT).
  let genre: string | undefined = principal.subtitulo ?? (lei ? lei[1] : undefined);
  if (ref.tipo === "rede-social" && !abnt) genre ??= ref.tipoDaPostagem;
  if (ref.tipo === "tese") {
    // Tese, dissertação, TCC: o tipo do trabalho e o grau.
    // ABNT: "Tese (Doutorado em Psicologia)", em archive. APA: "Tese de doutorado", em genre.
    const tipo = ref.tipoDoTrabalho ?? "Tese";
    if (ref.grau !== undefined) {
      if (abnt) item.archive = `${tipo} (${ref.grau})`;
      else genre = `${tipo} de ${ref.grau.split(/\s+/)[0].toLocaleLowerCase("pt-BR")}`;
    } else genre ??= ref.tipoDoTrabalho;
    // O repositório da tese (5c): a APA o escreve antes do endereço (APA 7, 10.6).
    if (!abnt && ref.repositorio?.trim()) item.archive = ref.repositorio.trim();
  }
  if (ref.tipo === "relatorio" && ref.serie !== undefined) {
    // "(Nota Técnica, n. 103)" na ABNT, em archive; na APA, a série em genre.
    if (abnt) item.archive = ref.serie;
    else genre ??= ref.serie;
  }
  // O genre da obra maior (o subtítulo sem destaque do livro ou da revista) vale quando a obra não tem o seu.
  genre ??= obraMaior?.subtitulo;
  pos("genre", genre);

  // Trabalho em evento. ABNT: "SEMINÁRIO DE DIAMANTINA, 20., 2024, Diamantina"
  // em archive, e os anais só pela designação ("Anais [...]"). APA: o título completo dos anais.
  if (ref.tipo === "evento" && ref.evento && abnt) {
    const e = ref.evento;
    item.archive = [maiusculas(e.nome), e.numero !== undefined ? `${e.numero}.` : undefined, e.ano, e.cidade].filter((x) => x !== undefined && x !== "").join(", ");
    if (tituloDaObraMaior !== undefined) {
      const { designacao, cortou } = designacaoDosAnais(tituloDaObraMaior);
      tituloDaObraMaior = designacao;
      if (cortou) item.archive_location = "[...]";
    }
  }
  // Rede social: o perfil (@jupavan), em archive_location, que os dois estilos
  // leem: "Instagram: @jupavan" na ABNT, "Pavan, J. [@jupavan]" na APA.
  pos("archive_location", ref.tipo === "rede-social" ? ref.perfil : undefined);
  if (ref.tipo === "lei") pos("abstract", ref.ementa);
  // A lei dentro de outra obra (5c) só tem a forma na ABNT (NBR 6023:2025, 7.11). A APA não trata
  // da lei brasileira: ela sai como antes, pelo título e o ano (e o endereço), sem a obra.
  const leiSemAObra = ref.tipo === "lei" && !abnt;
  if (!leiSemAObra) pos("container-title", tituloDaObraMaior);

  // A editora e a cidade. No capítulo e no trabalho em evento, a cidade é a do
  // livro ou dos anais, se escrita; no artigo e na notícia, só a cidade da
  // revista ou do jornal. APA, quando a revista pede a cidade da editora: "São
  // Paulo: Cortez", só em livros, relatórios e no livro de um capítulo ou dos anais.
  let editora: string | undefined;
  let cidade: string | undefined;
  if (ref.tipo === "artigo" || ref.tipo === "noticia") cidade = p?.cidade;
  else if (ref.tipo === "lei" && p && abnt) {
    // A lei publicada dentro de outra obra (o Diário Oficial; 5c): a cidade é a da publicação.
    cidade = p.cidade ?? ref.cidade;
    editora = ref.editora;
  }
  else if (ref.tipo === "capitulo" || ref.tipo === "evento") {
    // Sem o livro ou os anais, o Typst não tinha onde pôr a editora: ela não saía.
    editora = p ? ref.editora : undefined;
    cidade = p ? (p.cidade ?? ref.cidade) : undefined;
  } else if (ref.tipo === "rede-social" && ref.editora === undefined && ref.cidade === undefined) cidade = p?.cidade;
  else {
    editora = ref.editora;
    cidade = ref.cidade;
  }
  const comCidade = regras.e("referências, cidade da editora", "mostrar") && ["livro", "relatorio", "capitulo", "evento"].includes(ref.tipo);
  if (comCidade && editora && cidade) {
    editora = `${cidade}: ${editora}`;
    cidade = undefined;
  }
  pos("publisher", editora);
  pos("publisher-place", cidade);
  pos("page", ref.tipo === "capitulo" || ref.tipo === "artigo" || ref.tipo === "evento" || (ref.tipo === "lei" && p && abnt) ? ref.paginas : undefined);
  pos("number-of-pages", ref.tipo === "tese" ? ref.folhas : ref.tipo === "livro" ? ref.numeroDePaginas : undefined);
  pos("edition", ref.tipo === "livro" || (ref.tipo === "capitulo" && p) ? ref.edicao : undefined);
  // O livro e o capítulo (5f-1a): o volume do livro, o número de volumes e a coleção com o número.
  // ABNT: "v. 2", "3 v.", "(Primeiros Passos, 52)"; a APA escreve o volume, "(Vol. 2)", e não a coleção.
  const livroOuCapitulo = ref.tipo === "livro" || ref.tipo === "capitulo";
  if (livroOuCapitulo) {
    pos("volume", ref.volume);
    pos("number-of-volumes", ref.tipo === "livro" ? ref.numeroDeVolumes : undefined);
  }
  if (ref.tipo === "livro" && abnt) {
    pos("collection-title", ref.serie);
    pos("collection-number", ref.numeroNaSerie);
  }
  if (!leiSemAObra && !(livroOuCapitulo && ref.volume)) {
    pos("volume", p?.volume);
    pos("issue", p?.numero);
  } else if (!leiSemAObra) pos("issue", p?.numero);
  return item;
}

/** O ano como sai na chamada e na lista: "2019", "2020a", "[201-?]", ou vazio se não há data. */
export function anoDoItem(item: ItemCsl): string {
  if (item["call-number"] !== undefined) return String(item["call-number"]);
  const partes = (item.issued as { "date-parts"?: number[][] } | undefined)?.["date-parts"]?.[0];
  return partes?.[0] !== undefined ? String(partes[0]) : "";
}

/**
 * A comparação de textos do citeproc-js (CSL.getSortCompare): sem diferença de
 * maiúsculas e acentos, sem a pontuação, e com os números pelo valor ("9.979"
 * antes de "12.384"). As letras 2020a e 2020b usam a mesma, para baterem com a
 * ordem da lista.
 */
const comparar = new Intl.Collator("pt-BR", { sensitivity: "base", ignorePunctuation: true, numeric: true }).compare;

/** Identifica as pessoas autoras de uma obra, para saber se duas obras são do mesmo autor. */
function chaveDosAutores(item: ItemCsl, soAPrincipal: boolean): string {
  const nomes = ((item.author ?? item.editor ?? []) as NomeCsl[]).map((n) => {
    if ("literal" in n) return (soAPrincipal ? niveisDaInstituicao(n.literal)[0] : n.literal).toLowerCase();
    const prenomes = [n.given, n["dropping-particle"]].filter(Boolean).join(" ");
    return (prenomes ? `${n.family}, ${prenomes}` : n.family).toLowerCase();
  });
  return JSON.stringify(nomes);
}

/** "2025-02-16" para ordenar; só o ano vem antes de qualquer data completa do mesmo ano. */
function dataParaOrdenar(item: ItemCsl): string {
  const partes = (item.issued as { "date-parts"?: number[][] } | undefined)?.["date-parts"]?.[0] ?? [];
  return partes.length > 1 ? `1${partes.map((n) => String(n).padStart(2, "0")).join("-")}` : `0${partes[0] ?? ""}`;
}

/**
 * Mesmo autor e mesmo ano: letras depois do ano (2020a, 2020b). O Apud calcula
 * as letras e passa o ano já escrito ao estilo, no campo call-number, para a
 * chamada e a lista usarem as mesmas letras. A ordem vem da regra "citação,
 * mesmo autor e ano, ordem das letras": "pela data" (a APA: a data completa, e
 * com a mesma data, o título; só o ano vem antes) ou "pelo título" (a lista da
 * ABNT, NBR 6023:2025, 9.1). Desde a 5a-3, é um valor, e não a presença da regra.
 */
function marcarLetras(itens: ItemCsl[], soAPrincipal: boolean, pelaData: boolean) {
  const grupos = new Map<string, ItemCsl[]>();
  for (const item of itens) {
    const ano = anoDoItem(item);
    if (!ano) continue;
    const chave = `${chaveDosAutores(item, soAPrincipal)}|${ano}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), item]);
  }
  for (const grupo of grupos.values()) {
    if (grupo.length < 2) continue;
    grupo.sort((a, b) => (pelaData ? dataParaOrdenar(a).localeCompare(dataParaOrdenar(b)) : 0) || comparar(String(a.title).toLowerCase(), String(b.title).toLowerCase()));
    grupo.forEach((item, i) => {
      item["call-number"] = `${anoDoItem(item)}${String.fromCharCode(97 + i)}`;
    });
  }
}

/** Uma obra com a letra do ano (5d-3): o ano escrito com a letra e o grupo do mesmo autor e ano. */
export interface LetraDaObra {
  /** "2020a", como sai na chamada e na lista. */
  ano: string;
  /** As obras do mesmo grupo têm o mesmo valor. */
  grupo: string;
}

/**
 * As obras que ganharam a letra do ano (2020a, 2020b) em marcarLetras, pelo
 * código, com o grupo do mesmo autor e ano (5d-3): a lista segue a ordem das
 * letras dentro de cada grupo, em qualquer ordem que o modelo peça, e o aviso
 * da referência escrita à mão confere a letra. A letra é a última do ano já
 * escrito (call-number): um ano sem letra termina num número ou num colchete
 * ("[2020?]").
 */
export function letrasDasObras(itens: ItemCsl[], soAPrincipal: boolean): Record<string, LetraDaObra> {
  const letras: Record<string, LetraDaObra> = {};
  for (const item of itens) {
    const ano = item["call-number"];
    if (typeof ano !== "string" || !/\d[\]?]*[a-z]$/.test(ano)) continue;
    letras[item.id] = { ano, grupo: `${chaveDosAutores(item, soAPrincipal)}|${ano.slice(0, -1)}` };
  }
  return letras;
}

/**
 * As referências citadas no trabalho (na ordem da primeira citação), prontas
 * para o estilo do modelo, pelo código da obra.
 */
export function prepararReferencias(referencias: Referencia[], perfil: PerfilResolvido): Record<string, ItemCsl> {
  const forma = formaDosDados(perfil);
  if (forma === "csl") return Object.fromEntries(referencias.map((r) => [r.id, paraCslJson(r)]));
  const regras = new LeitorDeCitacoes(perfil);
  const itens = referencias.map((r) => prepararUma(r, regras, forma));
  if (regras.e("citação, mesmo autor e ano", "letras depois do ano")) {
    marcarLetras(itens, regras.e("citação, entidade subordinada", "só a entidade principal"), regras.e("citação, mesmo autor e ano, ordem das letras", ORDEM_DAS_LETRAS.pelaData));
  }
  return Object.fromEntries(itens.map((i) => [i.id, i]));
}

