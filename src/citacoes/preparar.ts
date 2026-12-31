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

import { niveisDaInstituicao, type Autor, type PapelNaObra, type Referencia, type TipoDeReferencia } from "../documento/modelo";
import type { PerfilResolvido } from "../perfis";
import { ENTIDADE_SUBORDINADA_NA_LISTA, LeitorDeCitacoes, ORDEM_DAS_LETRAS, SISTEMAS_DE_CHAMADA } from "../modelos/citacoes";
import { autoresComAInstituicao, nivelDaEntidade, niveisDeCima } from "./instituicao";
import { chaveDoAutor, entraPeloTitulo, paraAChamada } from "./mesmo-autor";
import { AUTORES_DA_CHAMADA, dataNoCsl, nomeNoCsl, PAPEL_NO_CSL, paraCslJson, TEXTO_PRONTO, tipoNoCsl, type ItemCsl, type NomeCsl } from "./csl-json";
import { nomeDaInstituicao } from "./instituicao";
import { ehInstituicao } from "../documento/modelo";
import { letraDaAlinea } from "../forma/listas";
import { comInteiros, comTitulosMarcados, semMarcados } from "./titulo-marcado";
import { ehEstiloDoApud, type EstiloDoApud } from "./estilo-importado";

export { PARTICULAS } from "./csl-json";

/**
 * Onde cada estilo espera os dados que o CSL não tem: a forma da ABNT (o
 * subtítulo em genre, o evento e o tipo da tese em archive) ou a da APA. Um
 * estilo que não é do Apud (importado de uma revista, 4a) recebe os dados como
 * o Zotero os daria ("csl").
 */
export type FormaDosDados = "abnt" | "apa" | "csl";

export const FORMA_DOS_DADOS: Readonly<Record<EstiloDoApud, FormaDosDados>> = { "abnt.csl": "abnt", "apa.csl": "apa" };

/** A forma dos dados do estilo do modelo (a regra "estilo csl"). */
export function formaDosDados(perfil: PerfilResolvido): FormaDosDados {
  const estilo = perfil.regras.get("estilo csl")?.texto ?? "";
  return ehEstiloDoApud(estilo) ? FORMA_DOS_DADOS[estilo] : "csl";
}

/** Artigos e palavras de uma sílaba que, no início do título, vão junto com a palavra seguinte. */
const PALAVRAS_QUE_VAO_JUNTO = new Set([
  "o", "a", "os", "as", "um", "uma", "uns", "umas",
  "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
  "por", "com", "sem", "sob", "e", "que", "se", "ao", "aos", "à", "às",
]);

/** As palavras que formam a "primeira palavra" do título na ABNT (com o artigo, se houver). */
export function primeirasPalavras(titulo: string): { inicio: string; resto: string } {
  // A fórmula, que pode ter espaços, é uma palavra só (R27e-3).
  return comInteiros(titulo, (texto, devolver) => {
    const palavras = texto.trim().split(/\s+/);
    let n = 1;
    while (n < palavras.length && PALAVRAS_QUE_VAO_JUNTO.has(palavras[n - 1].toLowerCase())) n++;
    return { inicio: devolver(palavras.slice(0, n).join(" ")), resto: devolver(palavras.slice(n).join(" ")) };
  });
}

/**
 * "Anais do Seminário de Diamantina" vira "Anais": a ABNT mostra só a
 * designação, seguida de [...] (NBR 6023:2025, 7.8.4).
 */
export function designacaoDosAnais(titulo: string): { designacao: string; cortou: boolean } {
  return comInteiros(titulo, (texto, devolver) => {
    const partes = texto.split(/\s+(?=d[oa]s?\s)/);
    return { designacao: devolver(partes[0]), cortou: partes.length > 1 };
  });
}

const maiusculas = (s: string) => comInteiros(s, (texto, devolver) => devolver(texto.toLocaleUpperCase("pt-BR")));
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

/**
 * Tipos cujo título sai sem destaque na ABNT (o destaque vai na obra maior). A
 * lei e a jurisprudência escolhem o destaque no estilo: na epígrafe, ou na
 * publicação quando há (5f-1b).
 */
const TITULO_SEM_DESTAQUE: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["capitulo", "artigo", "evento", "noticia", "lei", "verbete", "jurisprudencia", "pre-impressao"]);

/** Os tipos em que a escolha "referências, cidade da editora" põe a cidade antes da editora. */
const COM_A_CIDADE_DA_EDITORA: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["livro", "relatorio", "capitulo", "evento", "verbete", "norma-tecnica"]);

/** A parte de uma obra maior que leva a editora, a cidade, a edição e as páginas do livro: o capítulo e o verbete (5f-1b). */
const PARTE_DE_LIVRO: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["capitulo", "verbete"]);

/** Um nome na ordem direta, como escrito: "Maria Cristina Valim Lourenço Gomes", "Universidade Estadual de Campinas". */
const naOrdemDireta = (a: Autor) => (ehInstituicao(a) ? nomeDaInstituicao(a) : [a.prenomes, a.sobrenome].filter(Boolean).join(" "));

/**
 * Os papéis que a ABNT escreve depois do título, na ordem direta, com o rótulo (no plural quando a
 * norma o põe) e na ordem dos exemplos da NBR 6023:2025: a patente (7.9, "Depositante: X. Procurador:
 * Y"; 5f-1b), o filme (7.13.1, "Direção: X. Produção: Y. Intérpretes: A; B. Roteiro: C"), o documento
 * sonoro (7.13.3 a 7.13.5, "Compositor: X. Intérprete: Y", "Locução: Z"), a entrevista
 * ("Entrevistador: X", "Entrevistadores: X; Y") e a correspondência (7.5, "Destinatário: X"; 5f-1b-2).
 */
const PAPEIS_NA_ABNT: ReadonlyArray<readonly [PapelNaObra, string, string?]> = [
  ["diretor", "Direção"],
  ["produtor", "Produção"],
  ["compositor", "Compositor", "Compositores"],
  ["interprete", "Intérprete", "Intérpretes"],
  ["roteirista", "Roteiro"],
  ["apresentador", "Locução"],
  ["entrevistador", "Entrevistador", "Entrevistadores"],
  ["destinatario", "Destinatário"],
  ["depositante", "Depositante"],
  ["titular", "Titular"],
  ["procurador", "Procurador"],
];

/** Os papéis com o rótulo, como a ABNT os escreve depois do título (ou nada). */
function papeisNaAbnt(ref: Referencia, palavra: (p: string) => string): string | undefined {
  const partes = PAPEIS_NA_ABNT.flatMap(([papel, rotulo, plural]) => {
    const quem = ref.papeis?.[papel];
    return quem?.length ? [`${palavra(quem.length > 1 && plural ? plural : rotulo)}: ${quem.map(naOrdemDireta).join("; ")}`] : [];
  });
  return partes.length ? partes.join(". ") : undefined;
}

/** Os tipos que levam a descrição física depois da data, na ABNT (em medium; 5f-1b e 5f-1b-2). */
const COM_DESCRICAO_FISICA: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["documento-de-arquivo", "filme-e-video", "documento-sonoro", "entrevista-e-correspondencia", "software-e-dados", "imagem", "mapa", "apresentacao"]);

/** A parte de uma obra maior que entra pelo título dela, sem destaque, quando a obra maior não tem autor (5f-1b-2): o verbete e a faixa ou o episódio. */
const PARTE_PELO_TITULO_DO_TODO: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["verbete", "documento-sonoro"]);

/**
 * Os nomes pelos quais a obra sem autor entra na APA (5f-1b-2), como o apa.csl os põe no lugar do
 * autor: o filme pela direção, o vídeo pelo canal (APA 7, 10.12: "Fulano. (2020). *Título* [Vídeo].
 * YouTube."), a música pelo intérprete ou pelo compositor, o podcast por quem o apresenta (10.13).
 */
function quemEntraNaApa(ref: Referencia): { variavel: string; autores: Autor[]; tirar?: string[] } | undefined {
  const papeis = ref.papeis ?? {};
  if (ref.tipo === "filme-e-video") {
    if (papeis.diretor?.length) return { variavel: "director", autores: papeis.diretor };
    if (ref.canal?.trim()) return { variavel: "author", autores: [{ instituicao: ref.canal.trim() }] };
  }
  if (ref.tipo === "documento-sonoro") {
    if (ref.subtipo === "podcast" && papeis.apresentador?.length) return { variavel: "host", autores: papeis.apresentador };
    // A música (APA 7, 10.13): o apa.csl põe o compositor no lugar do autor e o intérprete entre
    // colchetes, "[Interpretado por …]". Quando são as mesmas pessoas, o artista sai uma vez só.
    const { compositor, interprete } = papeis;
    const mesmos = compositor?.length && interprete?.length && JSON.stringify(compositor) === JSON.stringify(interprete);
    if (mesmos) return { variavel: "author", autores: interprete!, tirar: ["performer", "composer"] };
    if (compositor?.length) return { variavel: "composer", autores: compositor };
    if (interprete?.length) return { variavel: "author", autores: interprete, tirar: ["performer"] };
  }
  return undefined;
}

/** O que a APA escreve entre colchetes depois do título, pelo caso do tipo (5f-1b-2). */
const NA_APA_ENTRE_COLCHETES: Record<string, string> = {
  filme: "Filme",
  vídeo: "Vídeo",
  podcast: "Episódio de podcast",
  programa: "Programa de computador",
  "conjunto de dados": "Conjunto de dados",
};

/** O relator da jurisprudência com o rótulo: "Relator: Min. X", ou como escrito quando a pessoa já escreveu a palavra ("Relatora: Min. Ellen Gracie"). */
const comORotuloDoRelator = (relator: string, palavra: (p: string) => string) => (/^relator/i.test(relator) ? relator : `${palavra("Relator")}: ${relator}`);

/**
 * O número da patente na APA (5f-1b): a APA escreve "(Patente nº BR PI0600460-1A)"; o "n." do
 * número como a ABNT o escreve ("BR n. PI0600460-1A") sairia repetido.
 */
const numeroDaPatenteNaApa = (numero: string) => numero.replace(/^([A-Z]{2})\s+n[º°o]?\.?\s+/u, "$1 ");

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
  const soAPrincipal = regras.e("referências, entidade subordinada", ENTIDADE_SUBORDINADA_NA_LISTA.principal);
  // APA 7, 9.11 (5g-2): o órgão subordinado entra pelo nível mais específico, e os de cima vão como editora.
  const maisEspecifica = regras.e("referências, entidade subordinada", ENTIDADE_SUBORDINADA_NA_LISTA.maisEspecifica);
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
  // O autor da obra e, com o órgão mais específico (APA 7, 9.11), a editora que vem dos níveis de cima do
  // primeiro autor, quando o cadastro não tem editora: "Ministério da Saúde".
  const autoresEscritos = autoresComAInstituicao(ref.autores, comJurisdicao, soASigla);
  const autoresDaObra = maisEspecifica ? autoresEscritos.map((a) => (ehInstituicao(a) ? { instituicao: nivelDaEntidade(a.instituicao, "mais específica") } : a)) : ref.autores;
  const editoraDoOrgao = maisEspecifica && autoresEscritos[0] && ehInstituicao(autoresEscritos[0]) ? niveisDeCima(autoresEscritos[0].instituicao) : "";

  // O tipo: o artigo, o trabalho em evento e a notícia sem a obra maior são "article". A lei é
  // sempre "legislation", como o Zotero a daria (até a 5c, a lei sem editora nem cidade ia como
  // "bill", um projeto de lei, como o Typst lia; nos estilos do Apud as duas saem iguais, conferido na 5c).
  if (!p && (ref.tipo === "artigo" || ref.tipo === "evento" || ref.tipo === "noticia")) item.type = "article";
  else item.type = tipoNoCsl(ref);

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
    // A supressão [...] só quando há o que suprimir (5f-1b): o verbete "Política" entra como (Política, 1998).
    if (chamadaCurta) item["title-short"] = resto ? `${inicio} [...]` : inicio;
  } else if (ref.tipo === "norma-tecnica" && abnt && ref.numero) {
    // A norma técnica na ABNT (5f-1b): o número com o destaque e o nome depois, como subtítulo:
    // ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **ABNT NBR 6023**: informação e documentação [...].
    // A NBR 6023:2025 não tem modelo próprio para ela; é a forma dos guias das bibliotecas.
    principal = titulo(ref.numero, ref.subtitulo ? `${ref.titulo}: ${ref.subtitulo}` : ref.titulo, false, regras, forma);
  } else {
    // A entrevista publicada numa revista (5f-1b-2) tem o título sem destaque, como o artigo.
    const semDestaque = TITULO_SEM_DESTAQUE.has(ref.tipo) || (ref.tipo === "entrevista-e-correspondencia" && p !== undefined);
    principal = titulo(ref.titulo, ref.subtitulo, semDestaque, regras, forma);
  }
  // Lei na ABNT: o "[Constituição (1988)]." do começo do título vai sem destaque
  // (em genre), e o resto do título leva o negrito (NBR 6023:2025, 7.11.1).
  const lei = abnt && ref.tipo === "lei" && !item["title-short"] ? /^(\[[^\]]+\])\.?\s+(\S[\s\S]*)$/.exec(principal.titulo) : null;
  item.title = lei ? lei[2] : principal.titulo;

  // A jurisprudência na APA (5f-1b): o apa.csl a monta pelo título e pelo tribunal (authority), sem autor.
  const casoNaApa = ref.tipo === "jurisprudencia" && !abnt;
  if (temAutor && !organizados && !casoNaApa) item.author = nomes(autoresDaObra);
  if (organizados) item.editor = nomes(ref.autores);
  else if (p?.organizadores?.length) item.editor = nomes(p.organizadores);
  // Os autores do livro de um capítulo (5f-1a): sem "(org.)", e no lugar dos organizadores.
  if (p?.autores?.length) item["container-author"] = nomes(p.autores);
  // O verbete sem autor na APA (5f-1b; APA 7, 10.3): entra pelo autor do dicionário ("Cascudo, L. da C.
  // (2012). Batuque. Em *Dicionário do folclore brasileiro*") ou, sem ele, por quem o publica, que o
  // apa.csl põe no lugar do autor ("Priberam Informática. (1998). Política."). A citação no texto segue.
  if (ref.tipo === "verbete" && !abnt && !temAutor) {
    if (p?.autores?.length) {
      item.author = nomes(p.autores);
      delete item["container-author"];
      item[AUTORES_DA_CHAMADA] = p.autores;
    } else if (ref.editora?.trim()) item[AUTORES_DA_CHAMADA] = [{ instituicao: ref.editora.trim() }];
  }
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
  const semData = !ref.data && ref.dataIncerta === undefined;

  // A jurisprudência (5f-1b; NBR 6023:2025, 7.11.3 e 7.11.4). ABNT: o relator (em references) e a
  // data do julgamento (em event-date), "Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005"; sem a
  // data da publicação, o ano da chamada e da lista é o do julgamento. APA: o tribunal em authority e a
  // ano do julgamento em issued, que o apa.csl escreve como a APA 7 (11.4): (Supremo Tribunal Federal 2005).
  if (ref.tipo === "jurisprudencia") {
    const julgamento = ref.dataDoJulgamento;
    if (abnt) {
      pos("references", ref.relator ? comORotuloDoRelator(ref.relator, (p) => regras.palavra(p)) : undefined);
      if (julgamento) item["event-date"] = dataNoCsl(julgamento);
      if (semData && julgamento) item.issued = { "date-parts": [[julgamento.ano]] };
    } else {
      pos("authority", ref.autores.filter(ehInstituicao).map((a) => a.instituicao)[0]);
      // Só o ano, como a APA o escreve entre parênteses com o tribunal.
      if (julgamento) item.issued = { "date-parts": [[julgamento.ano]] };
    }
  }

  // A patente (5f-1b; NBR 6023:2025, 7.9 e 7.10): o número, o depósito (submitted) e a concessão (a
  // data, em issued). ABNT: os papéis (em references), "Depositante: X. Procurador: Y". Sem a data
  // da concessão, o ano da chamada é o do depósito, escrito à parte (call-number) para o estilo não
  // escrever "Concessão".
  if (ref.tipo === "patente") {
    if (ref.dataDoDeposito) item.submitted = dataNoCsl(ref.dataDoDeposito);
    if (semData && ref.dataDoDeposito) item["call-number"] = String(ref.dataDoDeposito.ano);
    pos("number", ref.numero ? (abnt ? ref.numero : numeroDaPatenteNaApa(ref.numero)) : undefined);
  }
  // Os papéis depois do título, na ABNT (em references; a patente na 5f-1b, o filme, o som, a entrevista e
  // a carta na 5f-1b-2). A jurisprudência usa references para o relator e não tem papéis.
  if (abnt && ref.tipo !== "jurisprudencia") pos("references", papeisNaAbnt(ref, (p) => regras.palavra(p)));
  // Na APA, os papéis vão nas variáveis de nome do CSL, que o apa.csl escreve: a direção, o entrevistador, o destinatário…
  if (!abnt) {
    for (const [papel, variavel] of Object.entries(PAPEL_NO_CSL)) {
      if (papel === "tradutor" || papel === "ilustrador") continue;
      const quem = ref.papeis?.[papel as PapelNaObra];
      if (quem?.length) item[variavel] = nomes(quem);
    }
    // A obra sem autor que o apa.csl põe por outro nome no lugar do autor: a citação segue (AUTORES_DA_CHAMADA).
    const outro = temAutor ? undefined : quemEntraNaApa(ref);
    if (outro) {
      item[outro.variavel] = nomes(outro.autores);
      item[AUTORES_DA_CHAMADA] = outro.autores;
      for (const v of outro.tirar ?? []) delete item[v];
    }
    // A entrevista publicada sai como o artigo da revista, sem o entrevistador solto entre parênteses.
    if (ref.tipo === "entrevista-e-correspondencia" && p) delete item.interviewer;
    // A carta e o e-mail (5f-1b-2): o apa.csl os trata como comunicação pessoal, que fica fora da lista
    // (APA 7, 8.9). A carta que se cita com referência é a publicada ou guardada num arquivo: sai como
    // documento de arquivo, com a descrição entre colchetes (10.8). A comunicação pessoal de verdade
    // é a citação sem referência do Apud.
    if (item.type === "personal_communication") item.type = "manuscript";
    pos("genre", ref.subtipo && NA_APA_ENTRE_COLCHETES[ref.subtipo] ? regras.palavra(NA_APA_ENTRE_COLCHETES[ref.subtipo]) : undefined);
    // A música (APA 7, 10.13): "[Álbum]" no disco inteiro e "[Canção]" na faixa, que vem com o disco
    // (escolha do Francisco, 05/12/2026: o padrão da APA, e não o "[Gravação de áudio]" do apa.csl).
    if (ref.tipo === "documento-sonoro" && ref.subtipo === "música") pos("genre", regras.palavra(p ? "Canção" : "Álbum"));
  }

  // Os campos da 5f-1b-2: a versão do programa ("Versão 0.18.3"), a escala do mapa ("Escala 1:600.000") e,
  // na ABNT, o canal do vídeo ("Publicado pelo canal X", em archive; NBR 6023:2025, 7.13.2).
  pos("version", ref.versao);
  pos("scale", ref.escala);
  if (abnt && ref.tipo === "filme-e-video" && ref.canal?.trim()) item.archive = `${regras.palavra("Publicado pelo canal")} ${ref.canal.trim()}`;
  // A descrição física (5f-1b-2), na ABNT depois da data (em medium): "1 DVD (106 min)", "1 carta",
  // "1 mapa, color.". Na APA, a da imagem e da apresentação vai entre colchetes (em genre).
  if (abnt && COM_DESCRICAO_FISICA.has(ref.tipo)) pos("medium", ref.descricao);
  if (!abnt && (ref.tipo === "imagem" || ref.tipo === "apresentacao" || (ref.tipo === "entrevista-e-correspondencia" && ref.subtipo !== "entrevista"))) pos("genre", ref.descricao);
  if (ref.tipo === "imagem" || ref.tipo === "entrevista-e-correspondencia") {
    pos("archive", ref.arquivo);
    pos("archive_location", ref.localNoArquivo);
  }
  // A pré-impressão (5f-1b-2). ABNT, sem modelo próprio na norma: o repositório com o destaque, como a
  // revista de um artigo, e "Preprint" (em status): "**PsyArXiv**, 10 abr. 2023. Preprint. DOI: …". APA
  // (10.8): "*Título* [Preprint]. PsyArXiv.", o repositório como a editora.
  if (ref.tipo === "pre-impressao") {
    if (abnt) {
      pos("status", "Preprint");
      pos("container-title", ref.editora?.trim());
    } else pos("genre", "Preprint");
  }
  // O número da norma técnica: na APA, "(NBR 6023)" depois do título (na ABNT, ele é o título).
  if (ref.tipo === "norma-tecnica" && !abnt) pos("number", ref.numero);

  // O documento de arquivo (5f-1b). ABNT: a descrição depois da data (em medium), "1 manuscrito,
  // 45 f.", e o arquivo com o lugar nele no fim, como a correspondência (NBR 6023:2025, 7.5). APA:
  // a descrição entre colchetes (em genre), [Manuscrito não publicado], e o arquivo (APA 7, 10.8).
  if (ref.tipo === "documento-de-arquivo") {
    if (!abnt) pos("genre", ref.descricao);
    pos("archive", ref.arquivo);
    pos("archive_location", ref.localNoArquivo);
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
  if (ref.tipo === "lei" || ref.tipo === "jurisprudencia") pos("abstract", ref.ementa);
  // A lei dentro de outra obra (5c) só tem a forma na ABNT (NBR 6023:2025, 7.11). A APA não trata
  // da lei brasileira: ela sai como antes, pelo título e o ano (e o endereço), sem a obra.
  const leiSemAObra = ref.tipo === "lei" && !abnt;
  // O verbete de um dicionário sem autor nem organizador (5f-1b): o dicionário entra pelo título,
  // com a primeira palavra em maiúsculas, e sem o destaque (NBR 6023:2025, 7.4: "POLÍTICA. In:
  // DICIONÁRIO da língua portuguesa"), como a obra sem autor; o abnt.csl não põe o negrito.
  // Desde a 5f-1b-2, também o disco da faixa e o podcast do episódio (NBR 6023:2025, 7.13.4: "In: FACE a face").
  if (PARTE_PELO_TITULO_DO_TODO.has(ref.tipo) && abnt && p && !p.organizadores?.length && !p.autores?.length && tituloDaObraMaior !== undefined && regras.e("referências, obra sem autor", "entra pelo título, primeira palavra em maiúsculas")) {
    const { inicio, resto } = primeirasPalavras(tituloDaObraMaior);
    tituloDaObraMaior = [maiusculas(inicio), resto].filter(Boolean).join(" ");
  }
  if (!leiSemAObra) pos("container-title", tituloDaObraMaior);

  // A editora e a cidade. No capítulo e no trabalho em evento, a cidade é a do
  // livro ou dos anais, se escrita; no artigo e na notícia, só a cidade da
  // revista ou do jornal. APA, quando a revista pede a cidade da editora: "São
  // Paulo: Cortez", só em livros, relatórios e no livro de um capítulo ou dos anais.
  let editora: string | undefined;
  let cidade: string | undefined;
  if (ref.tipo === "artigo" || ref.tipo === "noticia" || (ref.tipo === "entrevista-e-correspondencia" && p)) cidade = p?.cidade;
  // A pré-impressão na ABNT: o repositório já foi como a obra maior (5f-1b-2).
  else if (ref.tipo === "pre-impressao" && abnt) cidade = ref.cidade;
  else if ((ref.tipo === "lei" || ref.tipo === "jurisprudencia") && p && abnt) {
    // A lei publicada dentro de outra obra (o Diário Oficial; 5c), e desde a 5f-1b a jurisprudência (a
    // Lex, o Diário da Justiça): a cidade é a da publicação.
    cidade = p.cidade ?? ref.cidade;
    editora = ref.editora;
  }
  else if (PARTE_DE_LIVRO.has(ref.tipo) || ref.tipo === "evento") {
    // Sem o livro ou os anais, o Typst não tinha onde pôr a editora: ela não saía.
    editora = p ? ref.editora : undefined;
    cidade = p ? (p.cidade ?? ref.cidade) : undefined;
  } else if (ref.tipo === "rede-social" && ref.editora === undefined && ref.cidade === undefined) cidade = p?.cidade;
  else {
    // A editora do cadastro vale (é a que a obra traz); sem ela, os níveis de cima do órgão (APA 7, 9.11; 5g-2).
    editora = ref.editora || (organizados || casoNaApa ? undefined : editoraDoOrgao || undefined);
    cidade = ref.cidade;
  }
  const comCidade = regras.e("referências, cidade da editora", "mostrar") && COM_A_CIDADE_DA_EDITORA.has(ref.tipo);
  if (comCidade && editora && cidade) {
    editora = `${cidade}: ${editora}`;
    cidade = undefined;
  }
  pos("publisher", editora);
  pos("publisher-place", cidade);
  pos("page", PARTE_DE_LIVRO.has(ref.tipo) || ref.tipo === "artigo" || ref.tipo === "noticia" || ref.tipo === "entrevista-e-correspondencia" || ref.tipo === "evento" || (ref.tipo === "lei" && p && abnt) || (ref.tipo === "jurisprudencia" && p) ? ref.paginas : undefined);
  pos("number-of-pages", ref.tipo === "tese" ? ref.folhas : ref.tipo === "livro" || ref.tipo === "norma-tecnica" ? ref.numeroDePaginas : undefined);
  pos("edition", ref.tipo === "livro" || ref.tipo === "norma-tecnica" || (PARTE_DE_LIVRO.has(ref.tipo) && p) ? ref.edicao : undefined);
  // O livro e o capítulo (5f-1a): o volume do livro, o número de volumes e a coleção com o número.
  // ABNT: "v. 2", "3 v.", "(Primeiros Passos, 52)"; a APA escreve o volume, "(Vol. 2)", e não a coleção.
  const livroOuCapitulo = ref.tipo === "livro" || PARTE_DE_LIVRO.has(ref.tipo);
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

/** O texto da referência genérica no item, quando tem alguma letra. */
function comOTextoPronto(item: ItemCsl, ref: Referencia): ItemCsl {
  if (ref.tipo === "generica" && ref.textoPronto?.some((t) => t.texto.trim())) item[TEXTO_PRONTO] = ref.textoPronto;
  return item;
}

/** O ano como sai na chamada e na lista: "2019", "2020a", "[201-?]", ou vazio se não há data. */
export function anoDoItem(item: ItemCsl): string {
  if (item["call-number"] !== undefined) return String(item["call-number"]);
  const issued = item.issued as { "date-parts"?: number[][]; literal?: string } | undefined;
  const partes = issued?.["date-parts"]?.[0];
  if (partes?.[0] !== undefined) return String(partes[0]);
  // Num estilo importado, a data provável vai como escrita ({ literal: "[201-?]" }): é data.
  return issued?.literal ?? "";
}

/**
 * A comparação de textos do citeproc-js (CSL.getSortCompare): sem diferença de
 * maiúsculas e acentos, sem a pontuação, e com os números pelo valor ("9.979"
 * antes de "12.384"). As letras 2020a e 2020b usam a mesma, para baterem com a
 * ordem da lista.
 */
const comparar = new Intl.Collator("pt-BR", { sensitivity: "base", ignorePunctuation: true, numeric: true }).compare;

/**
 * O grupo das letras de uma obra (o mesmo autor, como a chamada o mostra), guardado no item por
 * marcarLetras para a lista seguir as letras (letrasDasObras). Só os estilos do Apud o põem.
 */
const GRUPO_DAS_LETRAS = "apud-grupo-das-letras";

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
function marcarLetras(referencias: Referencia[], itens: ItemCsl[], regras: LeitorDeCitacoes, pelaData: boolean) {
  // O mesmo autor é o da chamada (mesmo-autor.ts, R0c-5): a obra sem autor entra pelo título como a
  // chamada o mostra (como a lei na APA), e só ganha a letra quando a chamada fica igual, "(Manual [...], 2019a)" e
  // "(Manual [...], 2019b)" (NBR 10520:2023; APA 7, 8.19). Antes, as obras sem autor do mesmo ano
  // eram "um autor só" e ganhavam letras com chamadas diferentes (A-D5 = B-D9).
  const naChamada = paraAChamada(regras);
  // Sem data, só onde a norma escreve "s.d." e não pede a data provável (a APA 7, 8.19): "s.d.-a", "s.d.-b" (R17d).
  const semData = regras.textoOuVazio("referências, data provável") ? "" : regras.textoOuVazio("citação, sem data, marcador");
  const grupos = new Map<string, ItemCsl[]>();
  itens.forEach((item, i) => {
    const ano = anoDoItem(item) || semData;
    if (!ano) return;
    const ref = naChamada(referencias[i], item);
    // A lei e a jurisprudência que a chamada cita pelo título (a APA) contam como sem autor: pelo título.
    const autores = entraPeloTitulo(ref.tipo, regras) ? [] : ref.autores;
    const curto = item["title-short"];
    const chave = `${chaveDoAutor(autores, typeof curto === "string" ? semMarcados(curto) : ref.titulo)}|${ano}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), item]);
  });
  for (const [chave, grupo] of grupos) {
    if (grupo.length < 2) continue;
    grupo.sort((a, b) => (pelaData ? dataParaOrdenar(a).localeCompare(dataParaOrdenar(b)) : 0) || comparar(semMarcados(String(a.title)).toLowerCase(), semMarcados(String(b.title)).toLowerCase()));
    grupo.forEach((item, i) => {
      item["call-number"] = `${anoDoItem(item) || `${semData}-`}${letraDaAlinea(i)}`;
      item[GRUPO_DAS_LETRAS] = chave;
    });
  }
}

/** Um ano (ou um "s.d.-") com a letra; depois da "z", vem "aa" (R17d). */
const COM_LETRA = /(?:\d[\]?]*|-)[a-z]{1,2}$/;

/** O ano sem a letra: "2020a" e "2020aa" viram "2020"; "s.d.-a", "s.d.". */
export const semALetraDoAno = (ano: string): string => (COM_LETRA.test(ano) ? ano.replace(/-?[a-z]{1,2}$/, "") : ano);

/** A ordem das letras: "2020z" antes de "2020aa". */
export const compararComLetra = (a: string, b: string): number =>
  (COM_LETRA.test(a) && COM_LETRA.test(b) ? /[a-z]+$/.exec(a)![0].length - /[a-z]+$/.exec(b)![0].length : 0) || a.localeCompare(b, "pt-BR");

/** Uma obra com a letra do ano (5d-3): o ano escrito com a letra e o grupo do mesmo autor e ano. */
export interface LetraDaObra {
  /** "2020a", como sai na chamada e na lista. */
  ano: string;
  /** As obras do mesmo grupo têm o mesmo valor. */
  grupo: string;
}

/**
 * As obras que ganharam a letra do ano (2020a, 2020b) em marcarLetras, pelo
 * código, com o grupo do mesmo autor e ano (5d-3; desde a R0c-5, o que marcarLetras guardou no
 * item, GRUPO_DAS_LETRAS): a lista segue a ordem das
 * letras dentro de cada grupo, em qualquer ordem que o modelo peça, e o aviso
 * da referência escrita à mão confere a letra. A letra é a última do ano já
 * escrito (call-number): um ano sem letra termina num número ou num colchete
 * ("[2020?]"), e o "s.d." tem o hífen antes da letra.
 */
export function letrasDasObras(itens: ItemCsl[]): Record<string, LetraDaObra> {
  const letras: Record<string, LetraDaObra> = {};
  for (const item of itens) {
    const ano = item["call-number"];
    const grupo = item[GRUPO_DAS_LETRAS];
    if (typeof ano !== "string" || typeof grupo !== "string" || !COM_LETRA.test(ano)) continue;
    letras[item.id] = { ano, grupo };
  }
  return letras;
}

/**
 * As referências citadas no trabalho (na ordem da primeira citação), prontas
 * para o estilo do modelo, pelo código da obra.
 */
export function prepararReferencias(referencias: Referencia[], perfil: PerfilResolvido): Record<string, ItemCsl> {
  const forma = formaDosDados(perfil);
  if (forma === "csl") return Object.fromEntries(referencias.map((r) => [r.id, comOTextoPronto(paraCslJson(comTitulosMarcados(r)), r)]));
  const regras = new LeitorDeCitacoes(perfil);
  const itens = referencias.map((r) => comOTextoPronto(prepararUma(comTitulosMarcados(r), regras, forma), r));
  // No sistema numérico (14a), o número já distingue as obras: sem as letras, seja qual for a regra.
  const numerico = regras.e("sistema de chamada", SISTEMAS_DE_CHAMADA.numerico);
  if (!numerico && regras.e("citação, mesmo autor e ano", "letras depois do ano")) {
    marcarLetras(referencias, itens, regras, regras.e("citação, mesmo autor e ano, ordem das letras", ORDEM_DAS_LETRAS.pelaData));
  }
  return Object.fromEntries(itens.map((i) => [i.id, i]));
}

