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

import { ehInstituicao, type Autor, type Citacao, type FormaDoAutorNoTexto, type Localizador, type Referencia } from "../documento/modelo";
import { comparavel, formaDosNomesEscritos, nomesDoAutor, type FormaDoNomeCompleto } from "./nome-completo";
import { chaveDaObra, designacaoNoFim, designacoesNoTexto } from "./pelo-numero";
import { buscarReferencias, ordenarParaGaveta, palavrasDaBusca, simplificar } from "../referencias/lista";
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
 * Onde a obra fica na busca (R7u-4; R9b, W16): 0 se um nome do primeiro autor (o sobrenome, ou o nome da entidade)
 * começa pelo que foi digitado; 1 se é o nome de outro autor da obra ("Cunda e Silva", para "silva"); 2 se uma palavra
 * do título começa assim; 3 no resto do que a busca acha (o texto está no meio de algo). Com mais de uma palavra
 * digitada, vale a melhor colocação entre elas.
 */
function colocacaoNaBusca(r: Referencia, palavras: string[]): 0 | 1 | 2 | 3 {
  const nomesDe = (a: Referencia["autores"][number]) => {
    const inteiros = nomesDoAutor(a);
    // Um sobrenome composto ("de Souza", "Silva Neto") também vale pelas palavras dele.
    return ehInstituicao(a) ? [...inteiros, ...(a.sigla ? [simplificar(a.sigla)] : [])] : [...inteiros, ...inteiros.flatMap((n) => n.split(/[\s-]+/))];
  };
  const doPrimeiro = r.autores[0] ? nomesDe(r.autores[0]) : [];
  const dosOutros = r.autores.slice(1).flatMap(nomesDe);
  const palavrasDoTitulo = simplificar(`${r.titulo} ${r.subtitulo ?? ""}`).split(/[^\p{L}\p{N}]+/u);
  let melhor: 0 | 1 | 2 | 3 = 3;
  for (const p of palavras) {
    if (doPrimeiro.some((n) => n.startsWith(p))) return 0;
    if (dosOutros.some((n) => n.startsWith(p))) melhor = 1;
    else if (melhor > 2 && palavrasDoTitulo.some((w) => w.startsWith(p))) melhor = 2;
  }
  return melhor;
}

/**
 * As obras que a listinha mostra: as que combinam com a busca. Com busca, primeiro as cujo primeiro autor começa pelo
 * que foi digitado, depois as de outro autor que começa assim (R9b, W16), depois as de uma palavra do título que começa
 * assim, depois o resto (R7u-4). Dentro de cada
 * grupo, as mais citadas no trabalho primeiro (5e-4, decisão 32; `vezes`, de `vezesDasObras`) e, entre as citadas o
 * mesmo número de vezes, na ordem da gaveta (pelo autor). Sem busca, só as mais citadas e a ordem da gaveta. Nenhuma
 * obra deixa de aparecer: só muda a ordem.
 */
export function obrasDoArroba(referencias: Referencia[], busca: string, vezes?: ReadonlyMap<string, number>): Referencia[] {
  const achadas = ordenarParaGaveta(buscarReferencias(referencias, busca));
  const palavras = palavrasDaBusca(busca);
  const colocacao = new Map(palavras.length ? achadas.map((r) => [r.id, colocacaoNaBusca(r, palavras)] as const) : []);
  if (!colocacao.size && !vezes?.size) return achadas;
  // O sort do JavaScript é estável: o empate fica na ordem da gaveta.
  return achadas.sort((a, b) => (colocacao.get(a.id) ?? 0) - (colocacao.get(b.id) ?? 0) || (vezes?.get(b.id) ?? 0) - (vezes?.get(a.id) ?? 0));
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

/** A obra achada e, quando os nomes foram escritos por inteiro (5g-2), a forma do nome que os reproduz. */
interface ObraAchada {
  referencia: string;
  forma?: FormaDoNomeCompleto;
}

/**
 * Procura a obra de um grupo de nomes e um ano. Só devolve se for uma só.
 * Cada nome é o sobrenome (como sempre) ou, desde a 5g-2, o nome inteiro da
 * pessoa, igual ao nome conhecido ou ao do cadastro (escolha 1 do Francisco,
 * 06/12/2026): "Juliana Pavan e Leonel Silva". Os nomes valem todos de um
 * jeito ou todos do outro; a mistura fica como antes (não acha).
 *
 * Quando servem várias ("Brasil, 2019" com duas leis de 2019), desde a 5g-3
 * desempata a lei, a decisão ou a norma escrita antes, na mesma frase
 * (`desempate`: o tipo e o número, "lei|13840"): ele tem de ser de uma obra só,
 * e essa obra, uma das que servem. Senão, nada.
 */
class Indice {
  private porAno = new Map<number | "sd", Referencia[]>();
  private porNumero = new Map<string, string[]>();
  constructor(referencias: Referencia[]) {
    for (const r of referencias) {
      const n = chaveDaObra(r);
      if (n) this.porNumero.set(n, [...(this.porNumero.get(n) ?? []), r.id]);
      const k = r.data ? r.data.ano : r.dataIncerta ? null : "sd";
      if (k === null) continue;
      this.porAno.set(k, [...(this.porAno.get(k) ?? []), r]);
    }
  }
  obra(nomes: string[], etAl: boolean, ano: string, desempate?: string): ObraAchada | null {
    const sd = /^s\.\s?d\.$/.test(ano);
    const candidatas = (sd ? this.porAno.get("sd") : this.porAno.get(Number(ano.slice(0, 4)))) ?? [];
    const alvo = nomes.map(simplificar);
    const achadas = candidatas.flatMap((r): ObraAchada[] => {
      if (etAl ? r.autores.length < 2 || r.autores.length < alvo.length : r.autores.length !== alvo.length) return [];
      if (alvo.every((n, i) => nomesNaChamada(r.autores[i]).includes(n))) return [{ referencia: r.id }];
      const forma = formaDosNomesEscritos(r, nomes);
      return forma ? [{ referencia: r.id, forma }] : [];
    });
    if (achadas.length === 1) return achadas[0];
    const peloNumero = desempate ? this.porNumero.get(desempate) : undefined;
    if (achadas.length < 2 || peloNumero?.length !== 1) return null;
    return achadas.find((a) => a.referencia === peloNumero[0]) ?? null;
  }
}

/**
 * Os nomes de um autor que a chamada pode ter: o sobrenome, a instituição e,
 * desde a 5g-3, a jurisdição e a sigla, que a chamada do Apud também escreve
 * ("Brasil, 2006" na decisão do Supremo Tribunal Federal; "ABNT, 2018").
 */
function nomesNaChamada(a: Autor): string[] {
  const nomes = nomesDoAutor(a);
  return ehInstituicao(a) ? [...nomes, ...[a.jurisdicao, a.sigla].flatMap((n) => (n?.trim() ? [comparavel(n)] : []))] : nomes;
}

/** A obra citada: nomes, ano e, se houver, o que vem depois do ano (página, grifo...). */
interface ObraLida {
  referencia: string;
  /** Os nomes escritos por inteiro (5g-2): a forma da citação narrativa. */
  forma?: FormaDoNomeCompleto;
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

function obraLida(indice: Indice, nomes: string, ano: string, resto: string | undefined, desempate?: string): ObraLida | null {
  const n = nomesDaChamada(nomes);
  if (!n) return null;
  // Um nome de instituição pode ter "e" ou vírgula ("Ministério da Saúde e Cultura"): tenta também inteiro.
  const achada = indice.obra(n.nomes, n.etAl, ano, desempate) ?? (NOME_VALIDO.test(nomes.trim()) ? indice.obra([nomes.trim()], false, ano, desempate) : null);
  const extra = restoDaObra(resto);
  return achada && extra ? { ...achada, ...extra } : null;
}

/** Uma obra entre parênteses: "Silva, 2019, p. 15". */
function obraEntreParenteses(indice: Indice, texto: string, desempate?: string): ObraLida | null {
  const m = texto.trim().match(new RegExp(String.raw`^(.+?)\s*,?\s+(${ANO})(?:\s*,\s*(.+))?$`, "iu"));
  return m ? obraLida(indice, m[1], m[2].toLowerCase(), m[3], desempate) : null;
}

/** As obras de um parêntese: "Silva, 2019; Costa, 2020" ou "SILVA; COSTA, 2019" (autores separados por ;). */
function obrasDoParentese(indice: Indice, texto: string, desempate?: string): ObraLida[] | null {
  const obras: ObraLida[] = [];
  let pendentes: string[] = [];
  for (const parte of texto.split(";")) {
    pendentes.push(parte);
    if (!new RegExp(String.raw`(?:^|[\s,])(?:${ANO})(?:\s*,|\s*$)`, "iu").test(parte)) continue;
    const obra = obraEntreParenteses(indice, pendentes.join(";").replace(/;/g, " e "), desempate);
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

/**
 * As abreviaturas que terminam em ponto sem fechar a frase: "art. 5", "Rel.
 * Min. Gilmar Mendes", "Silva et al.", "J. Silva" (a inicial, uma letra só).
 */
const ABREVIATURA = /(?:^|[^\p{L}])(?:\p{L}|al|arts?|incs?|pp?|n|cf|rel|min|des|dr|dra|sr|sra|prof|profa|ed|vol|proc|res|ex|obs)\.$/iu;

/** Onde começa a frase em que está a posição: depois do último ".", "!" ou "?" seguido de espaço e maiúscula. */
function comecoDaFrase(texto: string, ate: number): number {
  let comeco = 0;
  for (const m of texto.slice(0, ate).matchAll(/[.!?]["”’»)\]]*\s+(?=["“«(]?\p{Lu})/gu)) {
    if (m[0][0] === "." && ABREVIATURA.test(texto.slice(Math.max(0, m.index! - 6), m.index! + 1))) continue;
    comeco = m.index! + m[0].length;
  }
  return comeco;
}

/**
 * A lei, a decisão ou a norma escrita mais perto antes da chamada, na mesma
 * frase (5g-3): "De acordo com a Lei nº 13.840, de 5 de junho de 2019, o
 * tratamento [...] (Brasil, 2019)" dá "lei|13840". O que desempata a chamada.
 */
function numeroAntes(texto: string, ate: number): string | undefined {
  return designacoesNoTexto(texto.slice(comecoDaFrase(texto, ate), ate)).at(-1)?.chave;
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
      const desempate = numeroAntes(texto, de);
      if (apud.length === 2 && apud[0].trim()) {
        const obras = obrasDoParentese(indice, apud[1], desempate);
        if (obras?.length === 1) citacao = { tipo: "apud", original: apud[0].trim(), obra: obraCitada(obras[0]) };
      } else if (apud.length === 1) {
        const obras = obrasDoParentese(indice, dentro, desempate);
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
        const obra = obraLida(indice, nomes, m[1].toLowerCase(), m[2], numeroAntes(texto, palavras[i].de));
        if (!obra) continue;
        // Os nomes escritos por inteiro (5g-2) ficam como foram escritos: a forma do nome vai na citação.
        achadas.push({ de: palavras[i].de, ate: m.index! + m[0].length, citacao: { tipo: "narrativa", obra: obraCitada(obra), ...(obra.forma ? { autor: obra.forma } : {}) } });
        break;
      }
    }

    achadas.sort((a, b) => a.de - b.de);
    return achadas.filter((a, i) => i === 0 || a.de >= achadas[i - 1].ate);
  };
}
