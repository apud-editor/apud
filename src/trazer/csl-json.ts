// Trazer e levar referências no CSL-JSON, o formato do Zotero e do citeproc-js (parte 5f-2a).
//
// Levar: cada obra vai pelo `paraCslJson` (citacoes/csl-json.ts), como o Zotero a exportaria, com
// a chave legível como código ("id") e, num campo extra ("apud"), a obra inteira como o Apud a
// guarda (escolha do Francisco, 05/12/2026). O Zotero ignora o campo; outro Apud traz a obra de
// volta sem perder o que só o Apud guarda: o nome pelo qual o autor é conhecido, as partes da
// instituição, o relator, os papéis da patente, o canal do vídeo, o texto da referência genérica.
//
// Trazer: cada item vira uma Referencia do Apud. Quando o item traz a cópia do Apud e não mudou
// fora dele (o item é o que a cópia levaria), vale a cópia. Quando mudou (a pessoa o editou no
// Zotero), vale o que veio de fora, e da cópia só voltam os dados que o CSL-JSON não tem. O que
// o Apud não sabe pôr num campo vai para `semForma`, pelo nome do campo no CSL-JSON, e volta
// igual quando a obra for levada de novo; a tela diz o que ficou de fora (`perdas`). Desde a R0c-8, nada some
// sem aviso: o autor e a data escritos como texto se leem quando são claros ("Silva, João"; "2020") e, quando não,
// ficam guardados; a data impossível (31 de fevereiro) perde o dia, com aviso. O mesmo caminho serve ao BibTeX, ao
// RIS, às citações do Word e à busca pelo DOI (o Crossref; referencias/crossref.ts).
//
// Nada aqui toca na rede, na tela ou no disco: o texto entra, as obras saem. O resultado passa
// pela conferência do arquivo (conferirReferencia), e a tela o mostra para conferir antes de salvar.

import { conferirReferencia } from "../arquivos/formato";
import { ehFormula, ehTexto, novoIdDeReferencia, type Autor, type Data, type FormulaDoTitulo, type PapelNaObra, type Publicacao, type Referencia, type TipoDeReferencia, type TrechoDoTitulo } from "../documento/modelo";
import { PAPEL_NO_CSL, paraCslJson, type ItemCsl } from "../citacoes/csl-json";
import { normalizarDoi } from "../referencias/doi";
import { chavesLegiveis } from "../referencias/chave";
import { completarEndereco } from "../referencias/endereco";
import { comUmEspaco, comoTitulo, comOTitulo, FORMA_DO_CAMPO, formaQueVale, MARCAS_DO_TITULO_DA_OBRA, temAparencia, type ComTitulo } from "../documento/titulo-com-forma";
import { NOME_DO_CAMPO } from "./nomes-de-fora";
import { semGuardadas, semSinaisDeDentro, textoDeFora, tituloDeFora } from "./titulo-de-fora";

/** O campo extra do CSL-JSON com a obra inteira, como o Apud a guarda (sem o código e sem a ligação com a biblioteca). */
export const CAMPO_DO_APUD = "apud";

// ---------------------------------------------------------------------------
// Levar

/** O sobrescrito e o subscrito como o CSL-JSON e o RIS os escrevem (o Zotero os respeita na lista), e a fórmula em texto legível. */
const comoNoZotero = (t: TrechoDoTitulo): string => {
  if (ehFormula(t)) return t.legivel;
  const marca = t.marcas?.includes("sobrescrito") ? "sup" : t.marcas?.includes("subscrito") ? "sub" : undefined;
  return marca ? `<${marca}>${t.texto}</${marca}>` : t.texto;
};

function comTitulosEscritos<T extends ComTitulo>(d: T, escrever: (t: TrechoDoTitulo) => string): T {
  let novo = d;
  for (const campo of ["titulo", "subtitulo"] as const) {
    const forma = formaQueVale(d[campo], d[FORMA_DO_CAMPO[campo]]);
    if (forma && temAparencia(forma)) novo = { ...novo, [campo]: forma.map(escrever).join("") };
  }
  return novo;
}

/** O item do CSL-JSON, com a aparência dos títulos (R27e-3) como `escrever` a diz. */
function paraFora(r: Referencia, escrever = comoNoZotero): ItemCsl {
  const obra = comTitulosEscritos(r, escrever);
  return paraCslJson(obra.publicacao ? { ...obra, publicacao: comTitulosEscritos(obra.publicacao, escrever) } : obra);
}

/** As obras no CSL-JSON, com a chave legível como código e a cópia do Apud no campo extra. */
export function levarEmCslJson(obras: readonly Referencia[], escrever?: (t: TrechoDoTitulo) => string): ItemCsl[] {
  const chaves = chavesLegiveis(obras);
  return obras.map((r) => {
    const comAChave: Referencia = { ...r, chave: chaves[r.id] };
    // Os dados ignorados (R11b) são da pessoa, neste Apud: não vão no arquivo de obras.
    const { id: _id, biblioteca: _ligacao, ignorados: _ignorados, ...copia } = comAChave;
    return { ...paraFora(comAChave, escrever), id: chaves[r.id], [CAMPO_DO_APUD]: copia };
  });
}

/** O texto do arquivo .json para levar as obras (o que o Zotero importa). */
export const textoEmCslJson = (obras: readonly Referencia[]): string => JSON.stringify(levarEmCslJson(obras), null, 2) + "\n";

/** O endereço de uma obra no arXiv, pelo número dela. */
export const enderecoNoArxiv = (numero: string): string => `https://arxiv.org/abs/${numero}`;

// ---------------------------------------------------------------------------
// Trazer: os tipos

/**
 * O tipo do Apud de cada tipo do CSL. Os 26 tipos do Apud têm par; os outros tipos do CSL vão para
 * o mais parecido, e a tela diz que o tipo mudou (`aproximado`).
 */
const TIPO_DO_CSL: Record<string, { tipo: TipoDeReferencia; subtipo?: string; aproximado?: true }> = {
  book: { tipo: "livro" },
  chapter: { tipo: "capitulo" },
  "article-journal": { tipo: "artigo" },
  "article-magazine": { tipo: "artigo" },
  webpage: { tipo: "site" },
  "post-weblog": { tipo: "site" },
  legislation: { tipo: "lei" },
  bill: { tipo: "lei" },
  regulation: { tipo: "lei" },
  thesis: { tipo: "tese" },
  report: { tipo: "relatorio" },
  "paper-conference": { tipo: "evento" },
  "article-newspaper": { tipo: "noticia" },
  post: { tipo: "rede-social" },
  legal_case: { tipo: "jurisprudencia" },
  standard: { tipo: "norma-tecnica" },
  patent: { tipo: "patente" },
  "entry-dictionary": { tipo: "verbete", subtipo: "dicionário" },
  "entry-encyclopedia": { tipo: "verbete", subtipo: "enciclopédia" },
  entry: { tipo: "verbete", subtipo: "dicionário" },
  manuscript: { tipo: "documento-de-arquivo" },
  motion_picture: { tipo: "filme-e-video", subtipo: "filme" },
  broadcast: { tipo: "filme-e-video", subtipo: "vídeo" },
  song: { tipo: "documento-sonoro", subtipo: "música" },
  interview: { tipo: "entrevista-e-correspondencia", subtipo: "entrevista" },
  personal_communication: { tipo: "entrevista-e-correspondencia", subtipo: "carta" },
  software: { tipo: "software-e-dados", subtipo: "programa" },
  dataset: { tipo: "software-e-dados", subtipo: "conjunto de dados" },
  // O Zotero leva a pré-impressão como "article" (o artigo sem revista).
  article: { tipo: "pre-impressao" },
  graphic: { tipo: "imagem" },
  figure: { tipo: "imagem" },
  map: { tipo: "mapa" },
  speech: { tipo: "apresentacao" },
  document: { tipo: "generica" },
  // Os do grupo B (depois da V2): o mais parecido.
  review: { tipo: "artigo", aproximado: true },
  "review-book": { tipo: "artigo", aproximado: true },
  pamphlet: { tipo: "livro", aproximado: true },
  classic: { tipo: "livro", aproximado: true },
  collection: { tipo: "livro", aproximado: true },
  musical_score: { tipo: "livro", aproximado: true },
  periodical: { tipo: "generica", aproximado: true },
  hearing: { tipo: "lei", aproximado: true },
  performance: { tipo: "apresentacao", aproximado: true },
  event: { tipo: "generica", aproximado: true },
};

/** O tipo do Apud de um tipo do CSL que o Apud conhece (a busca pelo DOI escolhe o tipo do CSL pela tabela dela). */
export const tipoDoApudNoCsl = (tipoDoCsl: string): TipoDeReferencia | undefined => TIPO_DO_CSL[tipoDoCsl]?.tipo;

/** Os tipos cuja obra maior (a revista, o jornal, o Diário) traz a cidade, o volume e o número. */
const COM_A_REVISTA = new Set<TipoDeReferencia>(["artigo", "noticia", "lei", "jurisprudencia", "entrevista-e-correspondencia"]);
/** Os tipos cujo título tem o subtítulo à parte no Apud (o paraCslJson o leva depois de ": "). */
const COM_SUBTITULO = new Set<TipoDeReferencia>(["livro", "artigo", "tese", "norma-tecnica", "documento-de-arquivo", "software-e-dados", "pre-impressao", "mapa", "apresentacao"]);
/** Os tipos com a descrição física (medium) ou a descrição do que o documento é (genre). */
const DESCRICAO_EM_MEDIUM = new Set<TipoDeReferencia>(["filme-e-video", "documento-sonoro", "imagem", "software-e-dados"]);
const DESCRICAO_EM_GENRE = new Set<TipoDeReferencia>(["documento-de-arquivo", "entrevista-e-correspondencia", "mapa", "apresentacao"]);
/** Os tipos com o arquivo (o acervo) e o lugar nele. */
const COM_ARQUIVO = new Set<TipoDeReferencia>(["documento-de-arquivo", "imagem", "entrevista-e-correspondencia"]);


// ---------------------------------------------------------------------------
// Trazer: os pedaços

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const textoDe = (v: unknown): string | undefined => {
  const t = typeof v === "string" ? textoDeFora(v).replace(/\s+/g, " ").trim() : typeof v === "number" ? String(v) : "";
  return t || undefined;
};

/** Um nome do CSL no Apud. A partícula ("de", "da") fica no fim dos prenomes, como o Apud a guarda. */
function autorDoCsl(n: unknown): Autor | undefined {
  if (!objeto(n)) return undefined;
  const literal = textoDe(n.literal);
  if (literal) return { instituicao: literal };
  const familia = textoDe(n.family);
  const prenomes = [textoDe(n.given), textoDe(n["dropping-particle"]), textoDe(n["non-dropping-particle"])].filter(Boolean).join(" ");
  if (!familia) return prenomes ? { sobrenome: prenomes } : undefined;
  // Sem prenome e com espaço, é uma instituição (o BibTeX a escreve entre chaves: {{Instituto …}}).
  if (!prenomes && /\s/.test(familia)) return { instituicao: familia };
  const sufixo = textoDe(n.suffix);
  const sobrenome = sufixo ? `${familia} ${sufixo}` : familia;
  return prenomes ? { sobrenome, prenomes } : { sobrenome };
}

/**
 * Um nome escrito como texto: só "Sobrenome, Nome" é claro (R0c-8, A-D14). "João Silva", "Silva, J. e Costa, A."
 * e o que tiver mais de uma vírgula não se leem sem adivinhar.
 */
function nomeEmTexto(t: string): Autor | undefined {
  if (/[;&]|\s(?:e|and)\s/i.test(t)) return undefined;
  const partes = t.split(",").map((p) => p.trim());
  if (partes.length !== 2 || !partes[0] || !partes[1]) return undefined;
  return { sobrenome: partes[0], prenomes: partes[1] };
}

/** Os nomes de um campo de pessoas: os que se leem e, à parte, como estavam escritos os que não se leem. */
function lerNomes(v: unknown): { autores: Autor[]; naoLidos: string[]; haMais?: true } {
  const saida: ReturnType<typeof lerNomes> = { autores: [], naoLidos: [] };
  if (v === undefined || v === null) return saida;
  for (const n of Array.isArray(v) ? v : [v]) {
    // "and others" no BibTeX, "et al." em outros: não é o nome de ninguém (R17d).
    const nome = objeto(n) ? [n.given, n.family, n.literal].map(textoDe).filter(Boolean).join(" ") : textoDe(n);
    if (nome && /^(?:(?:and\s+)?others|et\.?\s+al\.?|e\s+outros)$/i.test(nome)) {
      saida.haMais = true;
      continue;
    }
    if (objeto(n)) {
      const autor = autorDoCsl(n);
      const escrito = Object.values(n).map(textoDe).filter(Boolean).join(" ");
      if (autor) saida.autores.push(autor);
      else if (escrito) saida.naoLidos.push(escrito);
      continue;
    }
    const t = textoDe(n);
    if (!t) continue;
    const autor = typeof n === "string" ? nomeEmTexto(t) : undefined;
    if (autor) saida.autores.push(autor);
    else saida.naoLidos.push(t);
  }
  return saida;
}

const diasDoMes = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();

/** A leitura de uma data: a data (ou a incerta), o aviso do que mudou, e se nada se leu (o valor fica guardado). */
interface DataLida {
  data?: Data;
  incerta?: string;
  aviso?: string;
  naoLida?: true;
}

/** Um pedaço de data como número: o número, ou o texto só com algarismos ("2006", "3"). */
const numeroDaData = (v: unknown): number => (typeof v === "number" ? v : typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN);
const presente = (v: unknown) => v !== undefined && v !== null && v !== "";

/** O ano, o mês e o dia, conferidos: o mês ou o dia que não existe é recusado, com aviso (31 de fevereiro; R0c-8, A-D14). */
function dataDasPartes(partes: readonly unknown[], nome: string): DataLida {
  const [ano, mes, dia] = partes.map(numeroDaData);
  if (!Number.isInteger(ano) || ano < 1 || ano > 9999) return { naoLida: true };
  const escrita = partes.slice(0, 3).filter(presente).reverse().join("/");
  if (!presente(partes[1])) return { data: { ano } };
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) return { data: { ano }, aviso: `${nome} ${escrita} não existe: ficou só o ano` };
  if (!presente(partes[2])) return { data: { ano, mes } };
  if (!Number.isInteger(dia) || dia < 1 || dia > diasDoMes(ano, mes)) return { data: { ano, mes }, aviso: `${nome} ${escrita} não existe: ficou sem o dia` };
  return { data: { ano, mes, dia } };
}

/** Uma data escrita como texto: entre colchetes, a incerta; "2020", "2020-03" e "2020-03-15" se leem; de outro texto, só o ano, com aviso. */
function dataEmTexto(texto: string, nome: string): DataLida {
  if (/^\[.*\]$/.test(texto)) return { incerta: texto };
  // O ano com 4 algarismos: "15-03-20" não é o ano 15.
  const iso = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(texto);
  if (iso) return dataDasPartes(iso.slice(1), nome);
  const ano = texto.match(/\b(\d{4})\b/)?.[1];
  if (!ano) return { naoLida: true };
  return { data: { ano: Number(ano) }, aviso: `${nome.replace(/^a /, "da ")} “${texto}”, ficou só o ano` };
}

/**
 * Uma data do CSL no Apud: as partes ("date-parts"), ou o texto ("literal", "raw", ou a data escrita como texto
 * no lugar do objeto). `nome` é como o aviso a chama ("a data", "a data de acesso").
 */
function dataDoCsl(v: unknown, nome: string): DataLida {
  if (!presente(v)) return {};
  if (typeof v === "string" || typeof v === "number") return dataEmTexto(String(v).replace(/\s+/g, " ").trim(), nome);
  if (!objeto(v)) return { naoLida: true };
  const partes = Array.isArray(v["date-parts"]) && Array.isArray(v["date-parts"][0]) ? (v["date-parts"][0] as unknown[]) : [];
  if (partes.length && presente(partes[0])) return dataDasPartes(partes, nome);
  const texto = textoDe(v.literal) ?? textoDe(v.raw);
  if (texto) return dataEmTexto(texto, nome);
  return Object.values(v).some((x) => textoDe(x) || (Array.isArray(x) && x.flat(2).some(presente))) ? { naoLida: true } : {};
}

/** O título e o subtítulo, separados no primeiro ": " (como o paraCslJson os junta). */
function separarSubtitulo(titulo: string): { titulo: string; subtitulo?: string } {
  const i = titulo.indexOf(": ");
  if (i <= 0 || i + 2 >= titulo.length) return { titulo };
  return { titulo: titulo.slice(0, i), subtitulo: titulo.slice(i + 2) };
}

const LUGAR = "\ufdd0";
/** O mesmo num título com fórmula ou índice: o ": " de dentro deles não separa nada. */
function separarTrechos(trechos: readonly TrechoDoTitulo[]): { titulo: TrechoDoTitulo[]; subtitulo: TrechoDoTitulo[] } {
  const inteiro = (t: TrechoDoTitulo): t is FormulaDoTitulo => !ehTexto(t) || !!t.marcas?.length;
  const { titulo, subtitulo } = separarSubtitulo(trechos.map((t) => (inteiro(t) ? LUGAR : t.texto)).join(""));
  const inteiros = trechos.filter(inteiro);
  const devolver = (s = "") => s.split(LUGAR).flatMap((parte, i): TrechoDoTitulo[] => [...(i ? [inteiros.shift()!] : []), ...(parte ? [{ texto: parte }] : [])]);
  return { titulo: devolver(titulo), subtitulo: devolver(subtitulo) };
}

/** Os códigos do BibTeX para o tipo do trabalho, que não são texto para a pessoa ler (R17d). */
const TIPOS_DO_BIBTEX: Record<string, { tipoDoTrabalho: string; grau?: string }> = {
  phdthesis: { tipoDoTrabalho: "Tese", grau: "Doutorado" },
  mathesis: { tipoDoTrabalho: "Dissertação", grau: "Mestrado" },
  mastersthesis: { tipoDoTrabalho: "Dissertação", grau: "Mestrado" },
  bathesis: { tipoDoTrabalho: "Trabalho de conclusão de curso", grau: "Graduação" },
};

/** "Tese (Doutorado em Psicologia)" vira o tipo do trabalho e o grau; o resto fica como veio. */
function tipoEGrau(genre: string): { tipoDoTrabalho: string; grau?: string } {
  const doBibtex = TIPOS_DO_BIBTEX[genre.toLowerCase()];
  if (doBibtex) return { ...doBibtex };
  const m = /^(.+?)\s*\((.+)\)$/.exec(genre);
  return m ? { tipoDoTrabalho: m[1], grau: m[2] } : { tipoDoTrabalho: genre };
}

/** Os papéis do CSL no Apud (o tradutor, a direção, o destinatário…), pelo nome da variável. */
const PAPEL_DA_VARIAVEL = new Map(Object.entries(PAPEL_NO_CSL).map(([papel, variavel]) => [variavel, papel as PapelNaObra]));

/** O que nunca vai para `semForma`: o código, o tipo, a cópia do Apud e o que a citation-js acrescenta. */
const NUNCA_SEM_FORMA = new Set(["id", "type", CAMPO_DO_APUD, "_graph", "custom"]);

/** Os dados que só o Apud guarda: voltam da cópia mesmo quando o item mudou fora do Apud. */
function soDoApud(copia: Referencia): Partial<Referencia> {
  const saida: Partial<Referencia> = {};
  for (const campo of ["relator", "canal", "textoPronto", "perfil", "dataDoJulgamento"] as const) {
    if (copia[campo] !== undefined) (saida as Record<string, unknown>)[campo] = copia[campo];
  }
  const papeis = Object.fromEntries((["depositante", "titular", "procurador"] as const).filter((p) => copia.papeis?.[p]?.length).map((p) => [p, copia.papeis![p]]));
  if (Object.keys(papeis).length) saida.papeis = papeis;
  if (copia.evento?.numero) saida.evento = { nome: copia.evento.nome, numero: copia.evento.numero };
  return saida;
}

/** O item sem o código e sem a cópia, com as chaves em ordem: para saber se ele mudou fora do Apud. */
function comoComparar(item: Record<string, unknown>): string {
  const ordenado = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(ordenado);
    if (!objeto(v)) return v;
    return Object.fromEntries(
      Object.keys(v)
        .filter((k) => !NUNCA_SEM_FORMA.has(k) && v[k] !== undefined)
        .sort()
        .map((k) => [k, ordenado(v[k])]),
    );
  };
  return JSON.stringify(ordenado(item));
}

// ---------------------------------------------------------------------------
// Trazer: uma obra

/** Uma obra trazida de fora: a referência, pronta para conferir, e o que ficou de fora dela. */
export interface ObraTrazida {
  referencia: Referencia;
  /** O que não coube num campo do Apud (ficou guardado, sem forma) ou mudou ao trazer, como a tela o diz. */
  perdas: string[];
}

export interface OpcoesDeTrazer {
  /** Os códigos que já existem (no trabalho ou na biblioteca), para o código novo não repetir. */
  existentes: Iterable<string>;
  sorteio?: () => number;
  /** As fórmulas em LaTeX já foram lidas (R27e-3: no BibTeX, antes da citation-js): um cifrão que ficou é um cifrão. */
  latexLido?: true;
}

/** Um item do CSL-JSON no Apud, ou o motivo de não dar. */
export function deCslJson(item: unknown, opcoes: OpcoesDeTrazer): ObraTrazida | { erro: string } {
  if (!objeto(item)) return { erro: "não é uma obra do CSL-JSON" };
  const usados = new Set(opcoes.existentes);
  const id = novoIdDeReferencia(usados, opcoes.sorteio);

  // A cópia do Apud: vale inteira quando o item é o que ela levaria; senão, só o que o CSL-JSON não tem.
  const bruta = item[CAMPO_DO_APUD];
  const copia = objeto(bruta) ? conferirReferencia({ ...bruta, id }) : null;
  if (copia && comoComparar(paraFora(copia)) === comoComparar(item)) return { referencia: copia, perdas: [] };

  const convertida = converter(item, id, opcoes.latexLido);
  if ("erro" in convertida) return convertida;
  const { referencia, perdas } = convertida;
  const final = copia ? { ...referencia, ...soDoApud(copia), papeis: { ...referencia.papeis, ...soDoApud(copia).papeis } } : referencia;
  if (final.papeis && !Object.keys(final.papeis).length) delete final.papeis;
  const conferida = conferirReferencia(final);
  if (!conferida) return { erro: "a obra não passou na conferência" };
  return { referencia: conferida, perdas };
}

function converter(item: Record<string, unknown>, id: string, latexLido?: true): { referencia: Referencia; perdas: string[] } | { erro: string } {
  const perdas: string[] = [];
  const usados = new Set<string>(NUNCA_SEM_FORMA);
  const pegar = (campo: string): unknown => {
    usados.add(campo);
    return item[campo];
  };
  // Um valor que não é texto (uma lista, um objeto) num campo de texto não some: fica guardado, com aviso (R0c-8).
  const texto = (campo: string) => {
    const v = pegar(campo);
    const t = textoDe(v);
    if (t === undefined && typeof v === "object" && v !== null) usados.delete(campo);
    return t;
  };
  const nomeDoCampo = (campo: string) => NOME_DO_CAMPO[campo] ?? `o campo “${campo}”`;
  // As pessoas (R0c-8, A-D14): sem nenhum nome que se leia, o campo fica guardado como veio; com alguns, a tela diz quais ficaram de fora.
  const pessoas = (campo: string): Autor[] => {
    const { autores, naoLidos, haMais } = lerNomes(pegar(campo));
    if ((naoLidos.length || haMais) && !autores.length) usados.delete(campo);
    else for (const n of naoLidos) perdas.push(`não deu para ler o nome “${n}” (${nomeDoCampo(campo)}): ficou de fora`);
    // "and others" (R27e-3): a obra não tem onde guardar o "et al.", e quem lê precisa saber que faltam nomes.
    if (haMais && autores.length) perdas.push(`${nomeDoCampo(campo)}: o arquivo não traz todos os nomes (diz “e outros”)`);
    return autores;
  };
  // As datas (R0c-8, A-D14): a que não se lê fica guardada como veio; a que mudou ao entrar tem aviso.
  // Só a data de publicação tem a forma incerta ("[1950?]"); nas outras, ela fica guardada.
  const umaData = (campo: string): DataLida => {
    const lida = dataDoCsl(pegar(campo), nomeDoCampo(campo));
    if (lida.naoLida || (lida.incerta && campo !== "issued")) usados.delete(campo);
    if (lida.aviso) perdas.push(lida.aviso);
    return lida;
  };

  const tipoDoCsl = textoDe(item.type) ?? "";
  const par = TIPO_DO_CSL[tipoDoCsl] ?? { tipo: "generica" as const, aproximado: true as const };
  // O artigo sem revista é a pré-impressão; com a revista, é o artigo (um estilo antigo o levava assim).
  const tipo: TipoDeReferencia = tipoDoCsl === "article" && textoDe(item["container-title"]) ? "artigo" : par.tipo;
  if (par.aproximado) perdas.push(`o tipo “${tipoDoCsl || "sem tipo"}” não existe no programa e virou o mais parecido`);
  const r: Record<string, unknown> = { id, tipo };
  if (par.subtipo && tipo === par.tipo) r.subtipo = par.subtipo;

  // O título.
  // Um título com a aparência dele (R27e-3); sem nenhuma, o texto de sempre. Vazio: não veio.
  const umTitulo = (campo: string, comSubtitulo: boolean): Partial<ComTitulo> => {
    const inteiro = texto(campo) ?? "";
    const { trechos, naoLidas } = tituloDeFora(typeof item[campo] === "string" ? (item[campo] as string) : "", latexLido);
    for (const codigo of naoLidas) perdas.push(`não deu para ler uma fórmula do título, e ela entrou como o código: ${codigo}`);
    const lido = comoTitulo(trechos, MARCAS_DO_TITULO_DA_OBRA);
    const { texto: escrito, forma } = comoTitulo(comUmEspaco(lido.forma ?? [{ texto: lido.texto }]), MARCAS_DO_TITULO_DA_OBRA);
    if (!forma) return comSubtitulo ? separarSubtitulo(escrito || inteiro) : { titulo: escrito || inteiro };
    if (!comSubtitulo) return comOTitulo<ComTitulo>({}, "titulo", forma, MARCAS_DO_TITULO_DA_OBRA);
    const { titulo, subtitulo } = separarTrechos(forma);
    return comOTitulo(comOTitulo<ComTitulo>({}, "titulo", titulo, MARCAS_DO_TITULO_DA_OBRA), "subtitulo", subtitulo, MARCAS_DO_TITULO_DA_OBRA);
  };
  Object.assign(r, umTitulo("title", COM_SUBTITULO.has(tipo)));
  if (!r.titulo) perdas.push("a obra veio sem título");

  // As pessoas.
  const autores = pessoas("author");
  const organizadores = pessoas("editor");
  r.autores = autores;
  const papeis: Partial<Record<PapelNaObra, Autor[]>> = {};
  for (const [variavel, papel] of PAPEL_DA_VARIAVEL) {
    const nomes = pessoas(variavel);
    if (nomes.length) papeis[papel] = nomes;
  }
  if (Object.keys(papeis).length) r.papeis = papeis;

  // A obra maior: o livro, a revista, os anais, o dicionário, o disco. No site, o "container-title" é o nome do
  // site, que vai para o "Site ou instituição", onde a ABNT e a APA o leem (R0c-8, B-D8).
  const nomeDoSite = tipo === "site" ? texto("container-title") : undefined;
  const doTodo = tipo === "site" ? undefined : texto("container-title");
  const publicacao: Partial<Publicacao> = {};
  if (doTodo) {
    const { formaDoSubtitulo: _semLugar, ...daObraMaior } = umTitulo("container-title", true);
    Object.assign(publicacao, daObraMaior);
  }
  const abreviado = texto("container-title-short");
  const autoresDoTodo = pessoas("container-author");
  if (doTodo) {
    if (abreviado) publicacao.tituloAbreviado = abreviado;
    if (autoresDoTodo.length) publicacao.autores = autoresDoTodo;
  } else if (abreviado || autoresDoTodo.length) {
    usados.delete("container-title-short");
    usados.delete("container-author");
  }
  // Os organizadores: do livro inteiro (os nomes são os autores, com "org."), ou do livro de um capítulo.
  if (organizadores.length) {
    if (tipo === "livro" && !autores.length) {
      r.autores = organizadores;
      r.autoresOrganizadores = true;
    } else if (doTodo) publicacao.organizadores = organizadores;
    else usados.delete("editor");
  }

  // As datas.
  const { data, incerta } = umaData("issued");
  if (data) r.data = data;
  if (incerta) r.dataIncerta = incerta;
  const acesso = umaData("accessed").data;
  if (acesso) r.acesso = acesso;
  if (tipo === "patente") {
    const deposito = umaData("submitted").data;
    if (deposito) r.dataDoDeposito = deposito;
  }
  const original = {
    titulo: texto("original-title"),
    data: umaData("original-date").data,
    editora: texto("original-publisher"),
    cidade: texto("original-publisher-place"),
  };
  if (Object.values(original).some((v) => v !== undefined)) r.original = Object.fromEntries(Object.entries(original).filter(([, v]) => v !== undefined));

  // Os campos de texto que têm o mesmo lugar em qualquer tipo.
  const simples: Array<[string, string]> = [
    ["URL", "url"],
    ["edition", "edicao"],
    ["publisher", "editora"],
    ["page", "paginas"],
    ["collection-title", "serie"],
    ["number-of-volumes", "numeroDeVolumes"],
    ["ISBN", "isbn"],
    ["ISSN", "issn"],
    ["language", "idioma"],
    ["citation-key", "chave"],
    ["version", "versao"],
    ["scale", "escala"],
  ];
  for (const [campo, nome] of simples) {
    const v = texto(campo);
    if (v) r[nome] = v;
  }
  // O endereço sem "https://" ganha o começo, como no formulário (R0c-8, B-D12).
  if (typeof r.url === "string") r.url = completarEndereco(r.url);
  // O nome do site é o "Site ou instituição"; uma editora diferente fica guardada, com aviso.
  if (nomeDoSite) {
    if (typeof r.editora === "string" && r.editora.toLowerCase() !== nomeDoSite.toLowerCase()) usados.delete("publisher");
    r.editora = nomeDoSite;
  }
  const doi = normalizarDoi(texto("DOI"));
  if (doi) r.doi = doi;
  else if (item.DOI !== undefined) usados.delete("DOI");
  // O Zotero guarda o número da pré-impressão assim (R27e-3). O link só entra na obra que não tem outro jeito de se achar.
  const noArxiv = /^arxiv:\s*(\S+)$/i.exec(textoDe(item.number) ?? "")?.[1];
  if (noArxiv && tipo === "pre-impressao" && !r.url && !r.doi) r.url = enderecoNoArxiv(noArxiv);

  // A cidade: a da revista ou do jornal, ou a da editora.
  const cidade = texto("publisher-place");
  if (cidade) {
    if (COM_A_REVISTA.has(tipo) && doTodo && tipo !== "lei" && tipo !== "jurisprudencia") publicacao.cidade = cidade;
    else r.cidade = cidade;
  }
  // O volume e o número: da revista, ou do livro.
  const volume = texto("volume");
  if (volume) {
    if (COM_A_REVISTA.has(tipo) && doTodo) publicacao.volume = volume;
    else r.volume = volume;
  }
  const fasciculo = texto("issue");
  if (fasciculo && doTodo) publicacao.numero = fasciculo;
  else if (fasciculo) usados.delete("issue");

  // O número: o eletrônico do artigo, o do relatório, o da norma e o da patente.
  const numero = texto("number");
  if (numero) {
    if (tipo === "artigo") r.numeroEletronico = numero;
    else if (tipo === "relatorio") r.numeroNaSerie = numero;
    else if (tipo === "patente" || tipo === "norma-tecnica") r.numero = numero;
    else usados.delete("number");
  }
  const naColecao = texto("collection-number");
  if (naColecao && r.numeroNaSerie === undefined) r.numeroNaSerie = naColecao;

  // O gênero e o suporte.
  const genre = texto("genre");
  if (genre) {
    if (tipo === "tese") Object.assign(r, tipoEGrau(genre));
    else if (tipo === "rede-social") r.tipoDaPostagem = genre;
    else if (DESCRICAO_EM_GENRE.has(tipo)) r.descricao = genre;
    else if (!(tipo === "pre-impressao" && /preprint|pré-?impress/i.test(genre))) usados.delete("genre");
  }
  const suporte = texto("medium");
  if (suporte) {
    if (DESCRICAO_EM_MEDIUM.has(tipo)) r.descricao = suporte;
    else usados.delete("medium");
  }

  // O arquivo e o lugar nele; o repositório da tese.
  const arquivo = texto("archive");
  if (arquivo) {
    if (tipo === "tese") r.repositorio = arquivo;
    else if (COM_ARQUIVO.has(tipo)) r.arquivo = arquivo;
    else usados.delete("archive");
  }
  const lugar = texto("archive_location");
  if (lugar) {
    if (COM_ARQUIVO.has(tipo)) r.localNoArquivo = lugar;
    else usados.delete("archive_location");
  }

  // As páginas do livro e as folhas da tese.
  const paginasDoLivro = texto("number-of-pages");
  if (paginasDoLivro) r[tipo === "tese" ? "folhas" : "numeroDePaginas"] = paginasDoLivro;

  // O resumo (na lei e na jurisprudência, a ementa).
  const resumo = texto("abstract");
  if (resumo) r[tipo === "lei" || tipo === "jurisprudencia" ? "ementa" : "resumo"] = resumo;

  // O evento do trabalho em anais.
  const evento = texto("event-title") ?? texto("event");
  if (evento && tipo === "evento") {
    const lugarDoEvento = texto("event-place");
    r.evento = lugarDoEvento ? { nome: evento, cidade: lugarDoEvento } : { nome: evento };
  } else {
    usados.delete("event-title");
    usados.delete("event");
  }

  // O tribunal da jurisprudência: sem autor, ele é o autor; com o autor "Brasil. Supremo Tribunal Federal" e o
  // tribunal à parte, voltam a jurisdição e o órgão (as partes da instituição, que o CSL-JSON não tem).
  const autoridade = texto("authority");
  if (autoridade && tipo === "jurisprudencia" && !autores.length) r.autores = [{ instituicao: autoridade }];
  else if (autoridade && tipo === "jurisprudencia") {
    r.autores = autores.map((a) => {
      if (!("instituicao" in a) || a.jurisdicao || !a.instituicao.endsWith(`. ${autoridade}`)) return a;
      return { instituicao: autoridade, jurisdicao: a.instituicao.slice(0, -autoridade.length - 2) };
    });
  }
  else if (autoridade && tipo !== "jurisprudencia") usados.delete("authority");

  if (Object.keys(publicacao).length) {
    if (publicacao.titulo) r.publicacao = publicacao;
    else perdas.push("a obra maior veio sem título");
  }

  // O que não coube fica guardado, sem forma, e volta igual quando a obra for levada.
  const semForma: Record<string, unknown> = {};
  for (const [campo, valor] of Object.entries(item)) {
    if (usados.has(campo) || valor === undefined || valor === null || valor === "") continue;
    semForma[campo] = semGuardadas(valor);
  }
  if (Object.keys(semForma).length) {
    r.semForma = semForma;
    perdas.push(`ficou guardado sem lugar no programa: ${Object.keys(semForma).map((c) => NOME_DO_CAMPO[c] ?? `o campo “${c}”`).join(", ")}`);
  }
  return { referencia: r as unknown as Referencia, perdas };
}

// ---------------------------------------------------------------------------
// Trazer: um arquivo

export interface ArquivoTrazido {
  obras: ObraTrazida[];
  /** Os itens que não deram, com o número de cada um (o primeiro é 1) e o motivo. */
  erros: string[];
}

/** O texto de um arquivo CSL-JSON (uma lista de obras, uma obra só, ou o { "items": [...] } de alguns programas). */
export function lerCslJson(texto: string, opcoes: OpcoesDeTrazer): ArquivoTrazido | { erro: string } {
  let dados: unknown;
  try {
    dados = JSON.parse(semSinaisDeDentro(texto).replace(/^﻿/, ""));
  } catch {
    return { erro: "o arquivo não é um CSL-JSON (o texto não é JSON)" };
  }
  const itens = Array.isArray(dados) ? dados : objeto(dados) && Array.isArray(dados.items) ? dados.items : objeto(dados) ? [dados] : null;
  if (!itens) return { erro: "o arquivo não é um CSL-JSON (não tem uma lista de obras)" };
  const existentes = new Set(opcoes.existentes);
  const saida: ArquivoTrazido = { obras: [], erros: [] };
  itens.forEach((item, i) => {
    const trazida = deCslJson(item, { ...opcoes, existentes });
    if ("erro" in trazida) saida.erros.push(`a obra ${i + 1}: ${trazida.erro}`);
    else {
      existentes.add(trazida.referencia.id);
      saida.obras.push(trazida);
    }
  });
  return saida;
}
