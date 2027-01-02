// A forma das referências na lista, ajustável (R27o-5): o título entre aspas, o ano depois dos autores, o volume sem "v.".
//
// Quem submete um artigo recebe da revista a forma da lista, e muitas não têm um estilo CSL. Aqui estão as mudanças que levam o
// estilo mais parecido até a forma pedida. Elas são da família de por-cima.ts: valem em qualquer estilo, só na lista, e a
// citação no texto e a ordem da lista ficam como estavam. Sem pedido ("como no estilo"), o estilo volta letra por letra.
//
// Como funciona: a lista do estilo se abre uma vez por tipo de obra (arvore-do-estilo.ts), e cada mudança mexe só nos tipos
// dela. O ano, o volume e a cidade, que mudam de lugar, só ganham marcas aqui: quem os move é lugar-das-pecas.ts, na
// referência pronta. As páginas abreviadas e as partículas são do processador (citacoes/lista.ts), que lê o recado do estilo.
//
// Quando o estilo nem mostra a peça, a opção não muda nada, e `motivosDaForma` diz por quê, para a tela apagá-la.

import { abrirNoTipo, escreverArvore, lerArvore, MacrosNovas, no, type No } from "./arvore-do-estilo";
import { ehFolha, escreverRecado, marcarAsPecas, ordemDaData, variavelDe, type LugarDasPecas, type ParteDaData } from "./lugar-das-pecas";

export type DestaqueNaLista = "itálico" | "negrito" | "sublinhado" | "sem destaque";

/** As mudanças da forma da lista (sem o campo: como no estilo). */
export interface FormaDaLista {
  tituloDoArtigo?: "entre aspas" | "sem aspas";
  tituloDoLivro?: DestaqueNaLista | "entre aspas";
  destaqueDaRevista?: DestaqueNaLista;
  ano?: LugarDasPecas["ano"];
  volume?: LugarDasPecas["volume"];
  paginas?: "inteiras" | "abreviadas";
  dataDoArtigo?: LugarDasPecas["dataDoArtigo"];
  entreCidadeEEditora?: LugarDasPecas["entreCidadeEEditora"];
  dataDoAcesso?: "por extenso" | "mês abreviado" | "em números";
  enderecoEntreSinais?: "sim" | "não";
  particulas?: "manter" | "tirar";
}
export type OpcaoDaForma = keyof FormaDaLista;

/** A regra do modelo de cada opção da forma da lista (modelos/citacoes.ts). */
export const REGRA_DA_FORMA: Readonly<Record<OpcaoDaForma, string>> = {
  tituloDoArtigo: "estilo, título do artigo",
  ano: "estilo, ano",
  volume: "estilo, volume e páginas",
  tituloDoLivro: "estilo, título do livro",
  destaqueDaRevista: "estilo, nome da revista, destaque",
  paginas: "estilo, páginas",
  dataDoArtigo: "estilo, data do artigo",
  entreCidadeEEditora: "estilo, entre a cidade e a editora",
  dataDoAcesso: "estilo, data do acesso",
  enderecoEntreSinais: "estilo, endereço entre < >",
  particulas: "estilo, partículas nas iniciais",
};

/** De que estilo são os dados: o da ABNT do Apud leva o subtítulo e o ano em campos próprios (citacoes/preparar.ts). */
export interface DadosDoEstilo {
  /** O ano já escrito ("2020a") vai em call-number (os dois estilos do Apud). */
  anoEscrito: boolean;
  /** O subtítulo vai em genre (o da ABNT). */
  subtituloAParte: boolean;
}

// ---------------------------------------------------------------------------
// Os tipos de obra (os que o Apud manda ao processador: csl-json.ts, TIPO_NO_CSL e tipoNoCsl)

const REVISTAS = ["article-journal", "article-magazine"];
const PERIODICOS = [...REVISTAS, "article-newspaper"];
const PARTES_DE_LIVRO = ["chapter", "paper-conference", "entry-dictionary", "entry-encyclopedia"];
const LIVROS = ["book", "thesis", "report"];
/** A lei, a decisão e a patente: o número e a data são o nome delas, e não se mexe. */
const DO_DIREITO = ["legislation", "bill", "legal_case", "patent"];
const OUTROS = ["webpage", "post", "post-weblog", "standard", "manuscript", "document", "motion_picture", "song", "interview", "personal_communication", "software", "dataset", "article", "graphic", "map", "speech"];
export const TIPOS_DA_LISTA = [...PERIODICOS, ...PARTES_DE_LIVRO, ...LIVROS, ...DO_DIREITO, ...OUTROS];

// ---------------------------------------------------------------------------
// As folhas: o que cada elemento mostra

/** Uma variável que nenhuma obra tem: no lugar do que saiu, faz o processador acertar a pontuação em volta. */
const VARIAVEL_VAZIA = "apud-nada";
const vazio = (): No => no("text", { variable: VARIAVEL_VAZIA });

/** Os ramos de um `<choose>` são alternativas; os filhos dos outros, uma sequência. */
const ehEscolha = (n: No) => n.nome === "choose" || n.nome === "substitute";

/** As folhas de um elemento, na ordem (o que está dentro de um `<names>` é dele). */
function* folhasDe(nos: readonly No[]): Generator<No> {
  for (const n of nos) {
    if (ehFolha(n)) yield n;
    else yield* folhasDe(n.filhos);
  }
}
const folhas = (n: No | readonly No[]): No[] => [...folhasDe(Array.isArray(n) ? n : [n as No])];
const ehVazia = (n: No) => n.at.variable === VARIAVEL_VAZIA;
const temDado = (f: No) => variavelDe(f) !== undefined && f.nome !== "label" && !ehVazia(f);
/** As folhas que mostram um dado da obra. */
const comDado = (n: No | readonly No[]) => folhas(n).filter(temDado);
/** Todas as folhas com dado passam? Para na primeira que não passa: a lista aberta de um estilo como o da APA tem milhares delas. */
function todas(nos: readonly No[], passa: (f: No) => boolean): boolean {
  for (const f of folhasDe(nos)) if (temDado(f) && !passa(f)) return false;
  return true;
}
const mostra = (n: No | readonly No[], ...variaveis: string[]) => comDado(n).some((f) => variaveis.includes(variavelDe(f)!));
/** Troca cada folha escolhida pelo que a função dá (a própria: fica). `acima`: os elementos em volta, do mais perto ao mais longe. */
function trocarFolhas(nos: No[], troca: (folha: No, acima: readonly No[]) => No | undefined, acima: readonly No[] = []): void {
  nos.forEach((n, i) => {
    if (ehFolha(n)) {
      const novo = troca(n, acima);
      if (novo) nos[i] = novo;
      // O título no lugar do autor que falta mora dentro do <names>.
      if (n.nome === "names") for (const s of n.filhos) if (s.nome === "substitute") trocarFolhas(s.filhos, troca, [s, n, ...acima]);
      return;
    }
    trocarFolhas(n.filhos, troca, [n, ...acima]);
  });
}

function porAtributo(n: No, nome: string, valor: string | undefined): void {
  if (valor) n.at[nome] = valor;
  else delete n.at[nome];
}

// ---------------------------------------------------------------------------
// O destaque e as aspas

const ATRIBUTOS_DO_DESTAQUE = { "font-style": "normal", "font-weight": "normal", "text-decoration": "none" } as const;
type AtributoDoDestaque = keyof typeof ATRIBUTOS_DO_DESTAQUE;
const DESTAQUES: Record<DestaqueNaLista, Partial<Record<AtributoDoDestaque, string>>> = {
  itálico: { "font-style": "italic" },
  negrito: { "font-weight": "bold" },
  sublinhado: { "text-decoration": "underline" },
  "sem destaque": {},
};
const nomesDoDestaque = Object.keys(ATRIBUTOS_DO_DESTAQUE) as AtributoDoDestaque[];
const temDestaque = (n: No) => nomesDoDestaque.some((a) => n.at[a] !== undefined && n.at[a] !== ATRIBUTOS_DO_DESTAQUE[a]);
/** Os elementos em volta que só têm esta peça (o rótulo e as peças que saíram não contam). */
function soDela(acima: readonly No[], dela: (f: No) => boolean): No[] {
  // O elemento que tem outra peça está dentro de todos os que vêm depois dele: dali para fora, nenhum é só dela.
  const fora = acima.findIndex((n) => !todas([n], dela));
  return fora < 0 ? [...acima] : acima.slice(0, fora);
}

/** Põe o destaque na folha: sai o que ela e os elementos só dela tinham, e um destaque que vem de mais longe é desfeito nela. */
function destacar(f: No, acima: readonly No[], dela: (f: No) => boolean, destaque: DestaqueNaLista): void {
  const proprios = soDela(acima, dela);
  for (const n of [f, ...proprios]) for (const a of nomesDoDestaque) delete n.at[a];
  for (const a of nomesDoDestaque) {
    const pedido = DESTAQUES[destaque][a];
    const deLonge = acima.find((n) => n.at[a] !== undefined)?.at[a];
    if (pedido ? deLonge !== pedido : deLonge !== undefined && deLonge !== ATRIBUTOS_DO_DESTAQUE[a]) f.at[a] = pedido ?? ATRIBUTOS_DO_DESTAQUE[a];
  }
}

const ASPAS_ESCRITAS = /["“”„‟«»‹›]|(?<![\p{L}])['‘’]|['‘’](?![\p{L}])/gu;
/** Tira as aspas da folha e dos elementos só dela (as do processador e as escritas no prefixo e no sufixo). */
function semAspas(f: No, acima: readonly No[], dela: (f: No) => boolean): void {
  for (const n of [f, ...soDela(acima, dela)]) {
    delete n.at.quotes;
    for (const a of ["prefix", "suffix"]) if (n.at[a] !== undefined) porAtributo(n, a, n.at[a].replace(ASPAS_ESCRITAS, ""));
  }
}

/** O título entre aspas. Na ABNT do Apud, o subtítulo vem à parte e fica dentro das mesmas aspas. */
function comAspas(f: No, acima: readonly No[], dados: DadosDoEstilo): No | undefined {
  const irmaos = acima[0]?.nome === "group" ? acima[0].filhos : [];
  if (dados.subtituloAParte && irmaos.length === 2 && variavelDe(irmaos[1]) === "genre" && irmaos[0] === f) {
    const grupo = acima[0];
    grupo.filhos = [{ nome: "text", at: { macro: "", quotes: "true" }, filhos: [no("group", { ...grupo.at }, [f, irmaos[1]])], macro: true }];
    delete grupo.at.delimiter;
    return undefined;
  }
  f.at.quotes = "true";
  // O destaque que vem de um elemento de fora e foi desfeito na folha é desfeito em volta das aspas também.
  const desfeito = nomesDoDestaque.filter((a) => f.at[a] === ATRIBUTOS_DO_DESTAQUE[a]);
  if (!desfeito.length) return undefined;
  const at = Object.fromEntries(desfeito.map((a) => [a, f.at[a]]));
  for (const a of desfeito) delete f.at[a];
  return no("group", at, [f]);
}

const ehTitulo = (f: No) => f.nome === "text" && variavelDe(f) === "title";
const ehDaRevista = (f: No) => f.nome === "text" && variavelDe(f) === "container-title";
const ehDoTitulo = (f: No) => ["title", "title-short", "volume-title", "genre", "medium"].includes(variavelDe(f) ?? "");
const ehDoDestaqueDaRevista = (f: No) => ["container-title", "container-title-short", "genre"].includes(variavelDe(f) ?? "");

function mudarTituloDoArtigo(lista: No[], tipo: string, v: NonNullable<FormaDaLista["tituloDoArtigo"]>, dados: DadosDoEstilo): void {
  if (![...PERIODICOS, ...PARTES_DE_LIVRO].includes(tipo)) return;
  trocarFolhas(lista, (f, acima) => {
    if (!ehTitulo(f)) return undefined;
    semAspas(f, acima, ehDoTitulo);
    return v === "entre aspas" ? comAspas(f, acima, dados) : undefined;
  });
}

/** O título do livro: no livro, na tese e no relatório, sempre; no livro de um capítulo; nas outras obras, só onde o estilo já o destaca. */
function mudarTituloDoLivro(lista: No[], tipo: string, v: NonNullable<FormaDaLista["tituloDoLivro"]>, dados: DadosDoEstilo): void {
  if (PERIODICOS.includes(tipo)) return;
  const ehDoLivro = PARTES_DE_LIVRO.includes(tipo) ? ehDaRevista : ehTitulo;
  const familia = PARTES_DE_LIVRO.includes(tipo) ? ehDoDestaqueDaRevista : ehDoTitulo;
  const sempre = LIVROS.includes(tipo) || tipo === "chapter";
  trocarFolhas(lista, (f, acima) => {
    if (!ehDoLivro(f)) return undefined;
    // O livro sem autor, que entra pelo título no lugar do nome, fica como o estilo o escreve ali (na ABNT, GUIA de normalização).
    const noLugarDoAutor = acima.some((n) => n.nome === "substitute");
    const destacado = temDestaque(f) || soDela(acima, familia).some(temDestaque);
    if ((!sempre || noLugarDoAutor) && !destacado) return undefined;
    if (v === "entre aspas") {
      destacar(f, acima, familia, "sem destaque");
      if (DO_DIREITO.includes(tipo)) return undefined;
      semAspas(f, acima, familia);
      return comAspas(f, acima, dados);
    }
    semAspas(f, acima, familia);
    destacar(f, acima, familia, v);
    return undefined;
  });
}

function mudarRevista(lista: No[], tipo: string, v: DestaqueNaLista): void {
  if (PARTES_DE_LIVRO.includes(tipo)) return;
  trocarFolhas(lista, (f, acima) => {
    if (ehDaRevista(f) && (PERIODICOS.includes(tipo) || temDestaque(f) || soDela(acima, ehDoDestaqueDaRevista).some(temDestaque))) destacar(f, acima, ehDoDestaqueDaRevista, v);
    return undefined;
  });
}

// ---------------------------------------------------------------------------
// As datas

/** As partes de uma data com esses pedaços, na ordem e com a pontuação do idioma. */
function partesDaData(idioma: string, partes: readonly ParteDaData[], mes: "extenso" | "abreviado"): No[] {
  const [a, entreAB, b, entreBC, c] = ordemDaData(idioma);
  const ordem = ([a, b, c] as ParteDaData[]).filter((p) => partes.includes(p));
  const entre = (p: ParteDaData, q: ParteDaData) => {
    const t = p === a && q === b ? entreAB : entreBC;
    return mes === "abreviado" && t === " de " ? " " : t;
  };
  return ordem.map((p, i) => no("date-part", { name: p, ...(p === "month" && mes === "abreviado" ? { form: "short" } : {}), ...(i < ordem.length - 1 ? { suffix: entre(p, ordem[i + 1]) } : {}) }));
}

const ehDataDe = (variavel: string) => (f: No) => f.nome === "date" && variavelDe(f) === variavel;
const ehPublicacao = ehDataDe("issued");
/** O ano já escrito dos estilos do Apud ("2020a"). */
const ehAnoEscrito = (f: No, dados: DadosDoEstilo) => dados.anoEscrito && variavelDe(f) === "call-number";

function mudarDataDoAcesso(lista: No[], v: NonNullable<FormaDaLista["dataDoAcesso"]>, idioma: string): boolean {
  const ehAcesso = ehDataDe("accessed");
  if (!folhas(lista).some(ehAcesso)) return false;
  // Um estilo escreve o dia e o mês numa peça e o ano em outra: a primeira leva a data inteira.
  const nova = (f: No) => {
    const { form: _form, "date-parts": _partes, delimiter: _entre, ...at } = f.at;
    const numero = (name: ParteDaData, suffix?: string) => no("date-part", { name, ...(name === "year" ? {} : { form: "numeric-leading-zeros" }), ...(suffix ? { suffix } : {}) });
    return v === "em números" ? no("date", at, [numero("day", "/"), numero("month", "/"), numero("year")]) : no("date", at, partesDaData(idioma, ["day", "month", "year"], v === "por extenso" ? "extenso" : "abreviado"));
  };
  soAPrimeira(lista, ehAcesso, nova);
  return true;
}

/** Troca a primeira folha de cada caminho; as outras do mesmo caminho saem. */
function soAPrimeira(nos: No[], qual: (f: No) => boolean, nova: (f: No) => No, feita = false): boolean {
  for (let i = 0; i < nos.length; i++) {
    const n = nos[i];
    if (ehFolha(n)) {
      if (!qual(n)) continue;
      nos[i] = feita ? vazio() : nova(n);
      feita = true;
    } else if (ehEscolha(n)) {
      const r = n.filhos.map((ramo) => soAPrimeira(ramo.filhos, qual, nova, feita));
      feita ||= n.nome === "choose" && n.filhos.some((ramo) => ramo.nome === "else") && r.every(Boolean);
    } else feita = soAPrimeira(n.filhos, qual, nova, feita);
  }
  return feita;
}

// ---------------------------------------------------------------------------
// O endereço entre < >

function mudarEndereco(lista: No[], v: "sim" | "não"): boolean {
  let achou = false;
  const ehEndereco = (f: No) => variavelDe(f) === "URL" || (variavelDe(f) === "DOI" && /doi\.org\/$/.test(f.at.prefix ?? ""));
  trocarFolhas(lista, (f, acima) => {
    if (!ehEndereco(f)) return undefined;
    achou = true;
    const sozinhos = [f, ...soDela(acima, ehEndereco)];
    const ja = sozinhos.some((n) => /<\s*$|<https/.test(n.at.prefix ?? "") || /^\s*>/.test(n.at.suffix ?? ""));
    if (v === "não") for (const n of sozinhos) for (const a of ["prefix", "suffix"]) porAtributo(n, a, n.at[a]?.replace(/[<>]/g, ""));
    else if (!ja) {
      // O endereço do DOI já traz o "https://doi.org/" no prefixo: o sinal vai antes dele.
      const prefixo = f.at.prefix ?? "";
      const i = prefixo.search(/(https?:\/\/)?(dx\.)?doi\.org\/$/);
      f.at.prefix = i < 0 ? `${prefixo}<` : `${prefixo.slice(0, i)}<${prefixo.slice(i)}`;
      f.at.suffix = `>${f.at.suffix ?? ""}`;
    }
    return undefined;
  });
  return achou;
}

// ---------------------------------------------------------------------------
// A lista inteira

/** Aplica uma opção numa lista aberta. */
function aplicarOpcao(lista: No[], tipo: string, opcao: OpcaoDaForma, forma: FormaDaLista, c: { idioma: string; dados: DadosDoEstilo }): void {
  if (opcao === "tituloDoArtigo") mudarTituloDoArtigo(lista, tipo, forma.tituloDoArtigo!, c.dados);
  else if (opcao === "tituloDoLivro") mudarTituloDoLivro(lista, tipo, forma.tituloDoLivro!, c.dados);
  else if (opcao === "destaqueDaRevista") mudarRevista(lista, tipo, forma.destaqueDaRevista!);
  else if (opcao === "dataDoAcesso") mudarDataDoAcesso(lista, forma.dataDoAcesso!, c.idioma);
  else if (opcao === "enderecoEntreSinais") mudarEndereco(lista, forma.enderecoEntreSinais!);
}

/** As que se escrevem no estilo; as outras (o ano, o volume, a data, a cidade) mudam na referência pronta (lugar-das-pecas.ts). */
const NO_ESTILO: readonly OpcaoDaForma[] = ["tituloDoArtigo", "tituloDoLivro", "destaqueDaRevista", "dataDoAcesso", "enderecoEntreSinais"];

export const PREFIXO_DA_FORMA = "apud-forma-";

const ehNome = (f: No) => f.nome === "names";

/** Por que o estilo não deixa mudar uma opção (undefined: deixa). Olha o tipo de obra em que ela mais aparece. */
function motivoDe(o: OpcaoDaForma, aberta: (tipo: string) => No[], dados: DadosDoEstilo): string | undefined {
  const artigo = () => aberta("article-journal");
  const livro = () => aberta("book");
  const doAno = (f: No) => ehPublicacao(f) || ehAnoEscrito(f, dados);
  switch (o) {
    case "tituloDoArtigo":
      return mostra(artigo(), "title") ? undefined : "não mostra o título do artigo";
    case "tituloDoLivro":
      return mostra(livro(), "title") ? undefined : "não mostra o título do livro";
    case "destaqueDaRevista":
      return mostra(artigo(), "container-title") ? undefined : "não mostra o nome da revista";
    case "ano": {
      const ordem = comDado(livro());
      if (!ordem.some(doAno) || !comDado(artigo()).some(doAno)) return "não mostra o ano";
      const [nomes, titulo] = [ordem.findIndex(ehNome), ordem.findIndex(ehTitulo)];
      return nomes < 0 || (titulo >= 0 && titulo < nomes) ? "não começa pelos autores" : undefined;
    }
    case "volume":
      return !mostra(artigo(), "volume") ? "não mostra o volume" : !mostra(artigo(), "page", "page-first") ? "não mostra as páginas" : undefined;
    case "paginas":
      return mostra(artigo(), "page", "page-first") ? undefined : "não mostra as páginas";
    case "dataDoArtigo":
      return folhas(artigo()).some(ehPublicacao) ? undefined : "não mostra a data";
    case "entreCidadeEEditora":
      return !mostra(livro(), "publisher-place") ? "não mostra a cidade" : !mostra(livro(), "publisher") ? "não mostra a editora" : undefined;
    case "dataDoAcesso":
      return folhas(aberta("webpage")).some(ehDataDe("accessed")) ? undefined : "não mostra a data do acesso";
    case "enderecoEntreSinais":
      return mostra(aberta("webpage"), "URL") ? undefined : "não mostra o endereço";
    case "particulas":
      return undefined;
  }
}

const OPCOES: readonly OpcaoDaForma[] = [...NO_ESTILO, "ano", "volume", "dataDoArtigo", "entreCidadeEEditora", "paginas", "particulas"];

interface EstiloLido {
  layouts: No[];
  macros: Map<string, No[]>;
}
function lerEstilo(csl: string): EstiloLido | undefined {
  const estilo = lerArvore(csl).find((n) => n.nome === "style");
  const bibliografia = estilo?.filhos.find((n) => n.nome === "bibliography");
  if (!estilo || !bibliografia) return undefined;
  return { layouts: bibliografia.filhos.filter((n) => n.nome === "layout"), macros: new Map(estilo.filhos.filter((n) => n.nome === "macro").map((m) => [m.at.name, m.filhos])) };
}

/** As opções que o estilo não deixa mudar, com o motivo de cada uma ("não mostra o ano"). */
export function motivosDaForma(csl: string, dados: DadosDoEstilo): Partial<Record<OpcaoDaForma, string>> {
  const e = lerEstilo(csl);
  const motivos: Partial<Record<OpcaoDaForma, string>> = {};
  for (const o of OPCOES) {
    const motivo = e?.layouts.length ? motivoDe(o, (tipo) => e.layouts.flatMap((l) => abrirNoTipo(l.filhos, tipo, e.macros)), dados) : "não tem lista de referências";
    if (motivo) motivos[o] = motivo;
  }
  return motivos;
}

/** As últimas formas aplicadas: uma mudança nas Configurações monta a mesma norma mais de uma vez, e a da APA leva quase meio segundo. */
const aplicadas = new Map<string, string>();
export function aplicarForma(csl: string, forma: FormaDaLista, idioma: string, dados: DadosDoEstilo): string {
  const pedida = OPCOES.filter((o) => forma[o] !== undefined).map((o) => `${o}=${forma[o]}`);
  if (!pedida.length) return csl;
  const chave = [idioma, dados.anoEscrito, dados.subtituloAParte, ...pedida, csl].join("\u0000");
  const feita = aplicadas.get(chave) ?? comAForma(csl, forma, idioma, dados);
  aplicadas.delete(chave);
  aplicadas.set(chave, feita);
  while (aplicadas.size > 4) aplicadas.delete(aplicadas.keys().next().value!);
  return feita;
}

/** O estilo com a forma pedida na lista. Sem pedido, o estilo como veio, letra por letra; uma opção que ele não deixa mudar não muda nada. */
function comAForma(csl: string, forma: FormaDaLista, idioma: string, dados: DadosDoEstilo): string {
  const pedidas = OPCOES.filter((o) => forma[o] !== undefined);
  const estilo = pedidas.length ? lerEstilo(csl) : undefined;
  if (!estilo) return csl;
  const { layouts, macros } = estilo;
  const aberta = (tipo: string) => layouts.flatMap((l) => abrirNoTipo(l.filhos, tipo, macros));
  const deixa = new Set(pedidas.filter((o) => motivoDe(o, aberta, dados) === undefined));
  const se = <O extends OpcaoDaForma>(o: O): FormaDaLista[O] | undefined => (deixa.has(o) ? forma[o] : undefined);
  const lugar: LugarDasPecas = { ano: se("ano"), volume: se("volume"), dataDoArtigo: se("dataDoArtigo"), entreCidadeEEditora: se("entreCidadeEEditora") };
  const noEstilo = NO_ESTILO.filter((o) => deixa.has(o));
  const mudaDeLugar = Object.values(lugar).some(Boolean);
  let saida = csl;
  if (noEstilo.length || mudaDeLugar) {
    const novas = new MacrosNovas(PREFIXO_DA_FORMA);
    const marcadas = new Map(macros);
    for (const l of layouts) {
      if (mudaDeLugar) l.filhos = marcarAsPecas(l.filhos, marcadas, lugar, dados.anoEscrito, PREFIXO_DA_MARCA);
      if (noEstilo.length) l.filhos = porTipo(l.filhos, marcadas, (lista, tipo) => noEstilo.forEach((o) => aplicarOpcao(lista, tipo, o, forma, { idioma, dados })));
    }
    const doLayout = layouts.map((l) => escreverArvore([l], novas));
    // Só as macros marcadas que a lista ainda chama entram no estilo.
    const entram = new Map<string, string>();
    const olhar = (xml: string): void => {
      for (const [, nome] of xml.matchAll(/\smacro="([^"]+)"/g)) {
        if (!nome.startsWith(PREFIXO_DA_MARCA) || entram.has(nome)) continue;
        entram.set(nome, "");
        const corpo = escreverArvore(marcadas.get(nome) ?? [], novas);
        entram.set(nome, corpo);
        olhar(corpo);
      }
    };
    doLayout.forEach(olhar);
    const dasMarcas = [...entram].map(([nome, corpo]) => `\n  <macro name="${nome}">${corpo}</macro>`).join("");
    let k = 0;
    // Só os <layout> da lista mudam; a ordem (<sort>) e tudo o que a citação usa ficam como estavam.
    // Um comentário do estilo pode falar de "<bibliography>": a lista se procura fora deles.
    const semComentarios = csl.replace(/<!--[\s\S]*?-->/g, (c) => " ".repeat(c.length));
    const [de, ate] = [semComentarios.search(/<bibliography\b/), semComentarios.lastIndexOf("</bibliography>") + "</bibliography>".length];
    const bib = csl.slice(de, ate).replace(/<!--[\s\S]*?-->/g, "").replace(/<layout\b[\s\S]*?<\/layout>/g, () => doLayout[k++]);
    saida = `${csl.slice(0, de)}${(novas.xml() + dasMarcas).trimStart()}\n  ${bib}${csl.slice(ate)}`;
  }
  const paginas = se("paginas");
  return escreverRecado(saida, { ...lugar, paginas: paginas && (paginas === "inteiras" ? "expanded" : "minimal-two"), semParticulas: forma.particulas === "tirar" ? true : undefined, aspas: se("tituloDoArtigo") === "entre aspas" || se("tituloDoLivro") === "entre aspas" || undefined });
}

const PREFIXO_DA_MARCA = `${PREFIXO_DA_FORMA}com-marca-`;

/** O layout com uma pergunta sobre o tipo: os tipos que mudaram têm a lista aberta deles; os outros, a do estilo. */
function porTipo(original: readonly No[], macros: ReadonlyMap<string, readonly No[]>, mudar: (lista: No[], tipo: string) => void): No[] {
  const porForma = new Map<string, { tipos: string[]; lista: No[] }>();
  for (const tipo of TIPOS_DA_LISTA) {
    const lista = abrirNoTipo(original, tipo, macros);
    const antes = JSON.stringify(lista);
    mudar(lista, tipo);
    const depois = JSON.stringify(lista);
    if (depois === antes) continue;
    const igual = porForma.get(depois);
    if (igual) igual.tipos.push(tipo);
    else porForma.set(depois, { tipos: [tipo], lista });
  }
  const ramos = [...porForma.values()].map(({ tipos, lista }, i) => no(i ? "else-if" : "if", { type: tipos.join(" "), match: "any" }, lista));
  return ramos.length ? [no("choose", {}, [...ramos, no("else", {}, [...original])])] : [...original];
}
