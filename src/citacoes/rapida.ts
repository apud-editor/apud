// Citar sem parar de escrever (etapa 1.5): a parte que não depende do editor.
//
//  1. O "@" rápido: "@silva, p. 15" vira a obra a procurar ("silva") e o
//     localizador ("p. 15"); a citação nasce já pronta, sem janela.
//  2. O reconhecimento: "(Silva, 2019, p. 15)" e "Silva (2019)", escritos à mão,
//     são comparados com as obras cadastradas. Só vale quando a obra é única;
//     na dúvida, o Apud não sugere nada (e nunca troca nada sozinho).
//
// Nada de norma fica aqui: quem escreve a citação na ABNT ou na APA continua
// sendo o motor de citações. Funções puras, sem tela, para testar sem navegador.

import { type Citacao, type FormaDoAutorNoTexto, type Localizador, type Referencia } from "../documento/modelo";
import { ehInstituicao } from "../documento/modelo";
import { comparavel, formaDosNomesEscritos, nomesDoAutor, type FormaDoNomeCompleto } from "./nome-completo";
import { chaveDaObra, designacao, designacaoNoFim, formaDoNomeEscrito, nomesDaObra, type FormaPeloNome } from "./pelo-nome";
import { buscarReferencias, ordenarParaGaveta, simplificar } from "../referencias/lista";
import { identificadorNoTexto } from "../referencias/buscaDeObra";
import { formularioNovo, formularioParaCitacao, obraVazia, TEMPO, type ObraNoFormulario } from "./janela";

// ---------------------------------------------------------------------------
// Localizador escrito à mão: "p. 15", "15", "pp. 15-16", "cap. 3", "1:56"

/** Lê o que veio depois da vírgula. Devolve null se não parecer um localizador. */
export function localizadorDoTexto(texto: string): Localizador | null {
  const t = texto.trim().replace(/[,;]+$/, "").trim();
  if (!t) return null;
  if (TEMPO.test(t)) return { tipo: "outro", rotulo: "", valor: t };
  const pagina = t.match(/^(?:pp?\.?\s*)?(\d+(?:\s*[-–]\s*\d+)?)$/i);
  if (pagina) return { tipo: "pagina", valor: pagina[1].replace(/\s*[-–]\s*/, "-") };
  const outro = t.match(/^(\p{L}+\.?|§)\s*(\d\S*)$/u);
  if (outro) {
    const rotulo = outro[1] === "§" || outro[1].endsWith(".") ? outro[1] : `${outro[1]}.`;
    return { tipo: "outro", rotulo, valor: outro[2] };
  }
  return null;
}

function obraNoFormulario(referencia: string, l?: Localizador, grifo = false, traducao = false, depois = ""): ObraNoFormulario {
  const base = { ...obraVazia(), referencia, grifo, traducao, depois };
  if (!l) return base;
  if (l.tipo === "pagina") return { ...base, onde: "pagina", valor: l.valor };
  if (!l.rotulo.trim() && TEMPO.test(l.valor.trim())) return { ...base, onde: "tempo", valor: l.valor };
  return { ...base, onde: "outro", rotulo: l.rotulo, valor: l.valor };
}

/**
 * Uma citação de uma obra só, pela mesma conferência da janela. Com o autor no
 * texto, `autor` é a forma do nome (5c-2): "só o ano" é o `-@silva` do "@".
 * `depois` é o texto livre depois da obra (5d-2): "@silva 15, grifos no original".
 */
export function citacaoRapida(referencia: string, localizador?: Localizador, autorNoTexto = false, autor?: FormaDoAutorNoTexto, depois = ""): Citacao {
  const f = { ...formularioNovo(), autorNoTexto: autorNoTexto || !!autor, ...(autor ? { autor } : {}), obras: [obraNoFormulario(referencia, localizador, false, false, depois)] };
  const r = formularioParaCitacao(f);
  if (!r.ok) throw new Error(r.erros.map((e) => e.mensagem).join(" "));
  return r.citacao;
}

// ---------------------------------------------------------------------------
// O "@": o que a pessoa digitou depois dele

export interface ConsultaRapida {
  /** O que procurar nas obras ("silva 2019"). */
  busca: string;
  /** O localizador depois da vírgula, se foi escrito e se entendi. */
  localizador?: Localizador;
  /** Depois da vírgula veio algo que não entendi como localizador. */
  localizadorNaoEntendido?: string;
  /**
   * O texto livre depois da obra (5d-2, escolha do Francisco): o que vem depois
   * do localizador e de uma vírgula, "@silva 15, grifos no original". Só vale
   * com um localizador escrito antes (sem ele, a vírgula é do localizador).
   */
  depois?: string;
}

/**
 * "silva, p. 15" → procurar "silva", página 15. Também sem vírgula: o que vem
 * no fim e só pode ser localizador ("silva 15", "silva art. 5", "silva 3:20")
 * é o localizador; o resto é a busca. Um número de quatro dígitos ("silva 2019")
 * é ano, e continua sendo busca.
 *
 * O texto livre depois da obra (5d-2): com o localizador escrito, uma vírgula e
 * mais texto, "silva 15, grifos no original" e "silva, p. 15, grifos no
 * original": o que vem depois do localizador é o `depois`. Se o que vem depois
 * da vírgula também é um localizador ("silva 4, 9"), continua valendo o de antes.
 */
export function consultaRapida(texto: string): ConsultaRapida {
  // Um DOI ou um ISBN colado (5f-4c) é lido inteiro, antes do localizador: "ISBN 8535914846" não é a página 8535914846.
  if (identificadorNoTexto(texto)) return { busca: texto.trim() };
  // A data do nome da lei (5g-3), "@lei nº 11.340, de 7 de agosto de 2006": a vírgula é do nome, não do localizador.
  const data = DATA_DO_NOME.exec(texto);
  if (data) {
    const antes = texto.slice(0, data.index);
    const r = consultaRapida(antes + texto.slice(data.index + data[0].length));
    return r.busca === antes.trim() ? { ...r, busca: `${r.busca}, ${data[1]}` } : r;
  }
  const i = texto.indexOf(",");
  if (i < 0) return semVirgula(texto.trim());
  const busca = texto.slice(0, i).trim();
  const resto = texto.slice(i + 1).trim();
  if (!resto) return { busca };
  const doInicio = semVirgula(busca);
  // "silva 15, grifos…": o localizador veio antes da vírgula, e o que sobra é o texto livre.
  if (doInicio.localizador && !localizadorDoTexto(resto)) return { busca: doInicio.busca, localizador: doInicio.localizador, depois: resto };
  const localizador = localizadorDoTexto(resto);
  if (localizador) return { busca, localizador };
  // "silva, p. 15, grifos…": o localizador depois da primeira vírgula, e o texto livre depois da segunda.
  const j = resto.indexOf(",");
  if (j >= 0) {
    const primeiro = localizadorDoTexto(resto.slice(0, j));
    const depois = resto.slice(j + 1).trim();
    if (primeiro && depois) return { busca, localizador: primeiro, depois };
  }
  return { busca, localizadorNaoEntendido: resto };
}

/** A data por extenso no nome da lei, depois do número: ", de 7 de agosto de 2006" (5g-3). */
const DATA_DO_NOME = /(?<=\d)\s*,\s*(de\s+\d{1,2}\s*[º°o]?\s+de\s+\p{L}+\s+de\s+\d{4})/iu;

/** O tipo de localizador, sozinho ("art", "cap.", "p"): a pessoa ainda vai digitar o número. */
const SO_O_TIPO = /^(?:§|(?:pp?|arts?|caps?|sec|vol|fig|tab|cl|inc|par)\.?)$/i;

/** O localizador no fim de uma busca escrita sem vírgula: dois pedaços ("art. 5") ou um ("15", "3:20"). */
function semVirgula(texto: string): ConsultaRapida {
  // O número de uma lei, de uma decisão ou de uma norma (5g-3), "lei 13840", é parte da busca, não a página.
  if (designacaoNoFim(texto)) return { busca: texto };
  const palavras = texto.split(/\s+/).filter(Boolean);
  // "silva art" (o número ainda vem): o tipo sozinho não faz parte da busca, para a lista não sumir no meio da frase.
  if (palavras.length > 1 && SO_O_TIPO.test(palavras[palavras.length - 1])) return { busca: palavras.slice(0, -1).join(" ") };
  for (const n of [2, 1]) {
    if (palavras.length <= n) continue; // sobra ao menos uma palavra de busca
    const fim = palavras.slice(-n).join(" ");
    if (/^\d{4}[a-z]?$/i.test(fim)) continue; // ano
    // Com um pedaço só, só vale número ou tempo ("silva 15"); uma palavra qualquer nunca é localizador.
    if (n === 1 && !/^\d/.test(fim)) continue;
    // Com dois, o primeiro é o tipo do localizador ("art.", "cap.", "p."), nunca um nome ("silva e costa 15").
    if (n === 2 && !/^(?:§|\p{L}+\.|(?:pp?|arts?|caps?|sec|vol|fig|tab|cl|inc|par)$)/iu.test(palavras[palavras.length - 2])) continue;
    const localizador = localizadorDoTexto(fim);
    if (localizador) return { busca: palavras.slice(0, -n).join(" "), localizador };
  }
  return { busca: texto };
}

/**
 * As obras que a listinha mostra: as que combinam com a busca, as mais citadas no trabalho primeiro
 * (5e-4, decisão 32; `vezes`, de `vezesDasObras`) e, entre as citadas o mesmo número de vezes, na
 * ordem da gaveta (pelo autor). Sem a contagem, só a ordem da gaveta.
 */
export function obrasDoArroba(referencias: Referencia[], busca: string, vezes?: ReadonlyMap<string, number>): Referencia[] {
  const obras = ordenarParaGaveta(buscarReferencias(referencias, busca));
  if (!vezes?.size) return obras;
  // O sort do JavaScript é estável: o empate fica na ordem da gaveta.
  return obras.sort((a, b) => (vezes.get(b.id) ?? 0) - (vezes.get(a.id) ?? 0));
}

// ---------------------------------------------------------------------------
// Reconhecer a citação escrita à mão

export interface CitacaoReconhecida {
  /** Onde começa e onde termina, no texto do bloco (um caractere por peça que não é texto). */
  de: number;
  ate: number;
  citacao: Citacao;
}

const NOME = String.raw`\p{L}[\p{L}'’\-]*`;
const NOME_VALIDO = new RegExp(String.raw`^${NOME}(?: ${NOME}){0,9}$`, "u");
const ANO = String.raw`\d{4}[a-z]?|s\.\s?d\.`;

/** Os nomes de uma chamada: "Silva e Costa", "SILVA; COSTA", "Silva, Costa & Reis", "Silva et al.". */
function nomesDaChamada(texto: string): { nomes: string[]; etAl: boolean } | null {
  // Os espaços a mais entre as palavras de um nome não contam (5g-2: "Juliana  Pavan" é "Juliana Pavan").
  let t = texto.trim().replace(/\s+/g, " ");
  let etAl = false;
  const m = t.match(/^(.*?)\s*,?\s*et al\.?$/i);
  if (m) {
    etAl = true;
    t = m[1];
  }
  const nomes = t.split(/\s*(?:[,;&]|\be\b|\band\b)\s*/i).filter(Boolean);
  if (!nomes.length || !nomes.every((n) => NOME_VALIDO.test(n))) return null;
  return { nomes, etAl };
}

/**
 * A obra achada e, quando os nomes foram escritos por inteiro (5g-2), a forma do nome que os reproduz; ou,
 * quando a obra foi escrita pelo nome (5g-3, "Lei nº 13.840"), a forma desse nome.
 */
interface ObraAchada {
  referencia: string;
  forma?: FormaDoNomeCompleto | FormaPeloNome;
}

/** A obra tem o ano escrito ("2019", "2019a"; "s.d." na obra sem data). */
function temOAno(r: Referencia, ano: string): boolean {
  if (/^s\.\s?d\.$/i.test(ano)) return !r.data && !r.dataIncerta;
  return r.data?.ano === Number(ano.slice(0, 4));
}

/** O autor escrito na chamada depois do nome da obra (5g-3): a jurisdição ("Brasil", "BRASIL"), a instituição ou a sigla ("ABNT"). */
function ehOAutorDaObra(r: Referencia, escrito: string): boolean {
  const alvo = comparavel(escrito);
  return r.autores.some((a) => nomesDoAutor(a).includes(alvo) || (ehInstituicao(a) && [a.jurisdicao, a.sigla].some((n) => n && comparavel(n) === alvo)));
}

/**
 * As obras que se citam pelo nome (5g-3): a lei, a jurisprudência e a norma
 * técnica, pelo tipo e o número ("lei|13840") e pelos nomes inteiros (o
 * completo e o popular). Só vale a obra única: com duas obras do mesmo número
 * (duas edições da norma), nada.
 */
class IndiceDosNomes {
  private porChave = new Map<string, Referencia[]>();
  private porNome = new Map<string, Referencia[]>();
  /** Quantas palavras têm os nomes inteiros, do maior para o menor. */
  private tamanhos: number[] = [];
  constructor(referencias: Referencia[]) {
    const tamanhos = new Set<number>();
    const por = (mapa: Map<string, Referencia[]>, chave: string, r: Referencia) => {
      const ja = mapa.get(chave) ?? [];
      if (!ja.includes(r)) mapa.set(chave, [...ja, r]);
    };
    for (const r of referencias) {
      const nomes = nomesDaObra(r);
      if (!nomes) continue;
      const chave = chaveDaObra(r);
      if (chave) por(this.porChave, chave, r);
      for (const nome of [nomes.completo, nomes.popular]) {
        if (!nome) continue;
        por(this.porNome, comparavel(nome), r);
        tamanhos.add(nome.trim().split(/\s+/).length);
      }
    }
    this.tamanhos = [...tamanhos].sort((a, b) => b - a);
  }

  /** A obra de um nome escrito inteiro: o tipo e o número ("Lei 13840/2019") ou um nome inteiro ("Lei Maria da Penha"). */
  peloNome(escrito: string): Referencia | null {
    const d = designacao(escrito);
    const obras = (d && this.porChave.get(d.chave)) || this.porNome.get(comparavel(escrito)) || [];
    return obras.length === 1 ? obras[0] : null;
  }

  /** A obra escrita pelo nome logo antes do fim do texto, e onde o nome começa. */
  antesDoFim(texto: string): { obra: Referencia; de: number } | null {
    // Basta olhar o fim: o nome de uma lei, com a data, cabe em 160 letras.
    const inicio = Math.max(0, texto.length - 160);
    const d = designacaoNoFim(texto.slice(inicio));
    const pelaChave = d ? this.porChave.get(d.chave) : undefined;
    if (d && pelaChave?.length === 1) return { obra: pelaChave[0], de: inicio + d.de };
    const palavras = [...texto.matchAll(/\S+/g)].map((p) => p.index!);
    for (const k of this.tamanhos) {
      if (palavras.length < k) continue;
      const de = palavras[palavras.length - k];
      const obras = this.porNome.get(comparavel(texto.slice(de)));
      if (obras?.length === 1) return { obra: obras[0], de };
    }
    return null;
  }
}

/**
 * Procura a obra de um grupo de nomes e um ano. Só devolve se for uma só.
 * Cada nome é o sobrenome (como sempre) ou, desde a 5g-2, o nome inteiro da
 * pessoa, igual ao nome conhecido ou ao do cadastro (escolha 1 do Francisco,
 * 06/12/2026): "Juliana Pavan e Leonel Silva". Os nomes valem todos de um
 * jeito ou todos do outro; a mistura fica como antes (não acha).
 */
class Indice {
  private porAno = new Map<number | "sd", Referencia[]>();
  readonly nomes: IndiceDosNomes;
  constructor(referencias: Referencia[]) {
    this.nomes = new IndiceDosNomes(referencias);
    for (const r of referencias) {
      const k = r.data ? r.data.ano : r.dataIncerta ? null : "sd";
      if (k === null) continue;
      this.porAno.set(k, [...(this.porAno.get(k) ?? []), r]);
    }
  }
  /** A lei, a decisão ou a norma escrita pelo nome (5g-3), com o ano dela. */
  peloNome(escrito: string, ano: string): ObraAchada | null {
    const r = this.nomes.peloNome(escrito);
    if (!r || !temOAno(r, ano)) return null;
    const forma = formaDoNomeEscrito(r, escrito);
    return { referencia: r.id, ...(forma ? { forma } : {}) };
  }

  obra(nomes: string[], etAl: boolean, ano: string): ObraAchada | null {
    const sd = /^s\.\s?d\.$/.test(ano);
    const candidatas = (sd ? this.porAno.get("sd") : this.porAno.get(Number(ano.slice(0, 4)))) ?? [];
    const alvo = nomes.map(simplificar);
    const achadas = candidatas.flatMap((r): ObraAchada[] => {
      if (etAl ? r.autores.length < 2 || r.autores.length < alvo.length : r.autores.length !== alvo.length) return [];
      if (alvo.every((n, i) => nomesDoAutor(r.autores[i]).includes(n))) return [{ referencia: r.id }];
      const forma = formaDosNomesEscritos(r, nomes);
      return forma ? [{ referencia: r.id, forma }] : [];
    });
    return achadas.length === 1 ? achadas[0] : null;
  }
}

/** A obra citada: nomes, ano e, se houver, o que vem depois do ano (página, grifo...). */
interface ObraLida {
  referencia: string;
  /** Os nomes escritos por inteiro (5g-2) ou o nome da obra (5g-3): a forma da citação narrativa. */
  forma?: FormaDoNomeCompleto | FormaPeloNome;
  localizador?: Localizador;
  grifo: boolean;
  traducao: boolean;
}

/** O que vem depois do ano: ", p. 15", ", p. 15, grifo nosso", ", tradução nossa". */
function restoDaObra(texto: string | undefined): { localizador?: Localizador; grifo: boolean; traducao: boolean } | null {
  const saida: { localizador?: Localizador; grifo: boolean; traducao: boolean } = { grifo: false, traducao: false };
  for (const parte of (texto ?? "").split(",").map((p) => p.trim()).filter(Boolean)) {
    if (/^grifo (nosso|meu|seu)$/i.test(parte)) saida.grifo = true;
    else if (/^tradu[çc][ãa]o (nossa|minha)$/i.test(parte)) saida.traducao = true;
    else if (!saida.localizador && localizadorDoTexto(parte)) saida.localizador = localizadorDoTexto(parte)!;
    else return null;
  }
  return saida;
}

function obraLida(indice: Indice, nomes: string, ano: string, resto: string | undefined): ObraLida | null {
  // A lei, a decisão ou a norma pelo nome (5g-3): "(Lei nº 13.840, 2019)", a forma da APA, e "Lei Maria da Penha (2006)".
  const pelo = indice.peloNome(nomes.trim(), ano);
  if (pelo) {
    const extra = restoDaObra(resto);
    return extra ? { ...pelo, ...extra } : null;
  }
  const n = nomesDaChamada(nomes);
  if (!n) return null;
  // Um nome de instituição pode ter "e" ou vírgula ("Ministério da Saúde e Cultura"): tenta também inteiro.
  const achada = indice.obra(n.nomes, n.etAl, ano) ?? (NOME_VALIDO.test(nomes.trim()) ? indice.obra([nomes.trim()], false, ano) : null);
  const extra = restoDaObra(resto);
  return achada && extra ? { ...achada, ...extra } : null;
}

/** Uma obra entre parênteses: "Silva, 2019, p. 15". */
function obraEntreParenteses(indice: Indice, texto: string): ObraLida | null {
  const m = texto.trim().match(new RegExp(String.raw`^(.+?)\s*,?\s+(${ANO})(?:\s*,\s*(.+))?$`, "iu"));
  return m ? obraLida(indice, m[1], m[2].toLowerCase(), m[3]) : null;
}

/** As obras de um parêntese: "Silva, 2019; Costa, 2020" ou "SILVA; COSTA, 2019" (autores separados por ;). */
function obrasDoParentese(indice: Indice, texto: string): ObraLida[] | null {
  const obras: ObraLida[] = [];
  let pendentes: string[] = [];
  for (const parte of texto.split(";")) {
    pendentes.push(parte);
    if (!new RegExp(String.raw`(?:^|[\s,])(?:${ANO})(?:\s*,|\s*$)`, "iu").test(parte)) continue;
    const obra = obraEntreParenteses(indice, pendentes.join(";").replace(/;/g, " e "));
    if (!obra) return null;
    obras.push(obra);
    pendentes = [];
  }
  return pendentes.length || !obras.length ? null : obras;
}

const obraCitada = (o: ObraLida) => ({
  referencia: o.referencia,
  ...(o.localizador ? { localizador: o.localizador } : {}),
  ...(o.grifo ? { grifo: true as const } : {}),
  ...(o.traducao ? { traducao: true as const } : {}),
});

const PARENTESE = /\(([^()]{3,200})\)/gu;
/** Qualquer parêntese, também o "(2019)": o que vem depois do nome de uma lei (5g-3). */
const DEPOIS_DO_NOME = /\(([^()]{1,200})\)/gu;
/** O que vai dentro do parêntese depois do nome da obra: "Brasil, 2019, art. 5" ou "2019, art. 5". */
const CHAMADA_DO_NOME = new RegExp(String.raw`^(?:(.+?)\s*,\s*)?(${ANO})(?:\s*,\s*(.+))?$`, "iu");

/**
 * A lei, a decisão ou a norma escrita pelo nome, com a chamada logo depois (5g-3, escolhas 3 e 4 do
 * Francisco): "Lei nº 13.840 (Brasil, 2019)", "Lei 13.840/2019 (Brasil, 2019, art. 5)", "Lei Maria da
 * Penha (Brasil, 2006)" e, na forma da APA, "Lei nº 13.840 (2019)". O ano tem de bater; o autor, quando
 * escrito, também. O nome sozinho, sem a chamada, não é citação.
 */
function citacoesPeloNome(indice: Indice, texto: string): CitacaoReconhecida[] {
  const achadas: CitacaoReconhecida[] = [];
  for (const m of texto.matchAll(DEPOIS_DO_NOME)) {
    const antes = texto.slice(0, m.index!);
    const achada = indice.nomes.antesDoFim(antes.replace(/\s+$/u, ""));
    if (!achada) continue;
    const c = CHAMADA_DO_NOME.exec(m[1].trim());
    if (!c || !temOAno(achada.obra, c[2].toLowerCase())) continue;
    if (c[1] !== undefined && !ehOAutorDaObra(achada.obra, c[1])) continue;
    const extra = restoDaObra(c[3]);
    if (!extra) continue;
    const forma = formaDoNomeEscrito(achada.obra, antes.slice(achada.de).trim()) ?? "nome da obra";
    achadas.push({ de: achada.de, ate: m.index! + m[0].length, citacao: { tipo: "narrativa", obra: obraCitada({ referencia: achada.obra.id, ...extra }), autor: forma } });
  }
  return achadas;
}
const NARRATIVA = new RegExp(String.raw`\((${ANO})(?:\s*,\s*([^()]+))?\)`, "giu");

/**
 * Quem reconhece as citações escritas à mão. Monte uma vez para cada lista de
 * obras (o índice por ano é o trabalho caro) e use em cada bloco de texto.
 */
export function criarReconhecedor(referencias: Referencia[]): (texto: string) => CitacaoReconhecida[] {
  const indice = new Indice(referencias);
  return (texto) => {
    const achadas: CitacaoReconhecida[] = [];

    // (Silva, 2019, p. 15) · (Silva, 2019; Costa, 2020) · (Freud, 1915 apud Silva, 2019)
    for (const m of texto.matchAll(PARENTESE)) {
      const dentro = m[1];
      const de = m.index!;
      const apud = dentro.split(/\s+apud\s+/i);
      let citacao: Citacao | null = null;
      if (apud.length === 2 && apud[0].trim()) {
        const obras = obrasDoParentese(indice, apud[1]);
        if (obras?.length === 1) citacao = { tipo: "apud", original: apud[0].trim(), obra: obraCitada(obras[0]) };
      } else if (apud.length === 1) {
        const obras = obrasDoParentese(indice, dentro);
        if (obras) citacao = { tipo: "parenteses", obras: obras.map(obraCitada) };
      }
      if (citacao) achadas.push({ de, ate: de + m[0].length, citacao });
    }

    // Silva (2019) · Silva e Costa (2019, p. 15): o autor faz parte da frase
    for (const m of texto.matchAll(NARRATIVA)) {
      const antes = texto.slice(0, m.index!);
      if (!/\s$/.test(antes)) continue;
      // As palavras antes do parêntese, até o fim da frase: do nome mais longo para o mais curto.
      // Até 16 palavras: os nomes inteiros de várias pessoas (5g-2) são compridos.
      const palavras = [...antes.matchAll(/\S+/g)].map((p) => ({ texto: p[0], de: p.index! }));
      let inicio = palavras.length;
      while (inicio > 0 && palavras.length - inicio < 16) {
        inicio--;
        // A palavra de trás fecha outra frase ("et al." não fecha): esta frase começa aqui.
        const atras = palavras[inicio - 1]?.texto;
        if (atras && /[.!?;:]$/.test(atras) && !/\bal\.$/i.test(atras)) break;
      }
      for (let i = inicio; i < palavras.length; i++) {
        if (!/^\p{Lu}/u.test(palavras[i].texto)) continue;
        // "E Costa (2021)": o "E" é da frase, não do nome (sem isto o texto perderia o "E" ao virar citação).
        if (/^(e|and|et)$/i.test(palavras[i].texto)) continue;
        const nomes = antes.slice(palavras[i].de).trim();
        const obra = obraLida(indice, nomes, m[1].toLowerCase(), m[2]);
        if (!obra) continue;
        // Os nomes escritos por inteiro (5g-2) ficam como foram escritos: a forma do nome vai na citação.
        achadas.push({ de: palavras[i].de, ate: m.index! + m[0].length, citacao: { tipo: "narrativa", obra: obraCitada(obra), ...(obra.forma ? { autor: obra.forma } : {}) } });
        break;
      }
    }

    // A lei, a decisão ou a norma pelo nome (5g-3): começa antes da chamada, e por isso ganha dela.
    achadas.push(...citacoesPeloNome(indice, texto));

    achadas.sort((a, b) => a.de - b.de);
    return achadas.filter((a, i) => i === 0 || a.de >= achadas[i - 1].ate);
  };
}
