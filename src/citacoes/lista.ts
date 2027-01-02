// A lista de referências montada pelo citeproc-js (o processador de CSL do
// Zotero), fora do Typst (parte 5a, decisão 9 da V2).
//
// Até a 3m, o Typst montava a lista sozinho (bibliography), com o hayagriva por
// dentro. Agora o citeproc-js monta a lista como texto com marcas (itálico,
// negrito, endereço), e o Typst só a escreve. A mesma lista pronta serve para o
// Word (etapa 6), que a lê sem refazer a conta.
//
// Este módulo é só conta, sem tela: roda no worker do navegador
// (lista.worker.ts), no Node (scripts) e nos testes.
//
// citeproc-js: (c) Frank Bennett · citeproc-js implements the Citation Style
// Language · https://citationstyles.org/ · licença CPAL-1.0 (escolhida pelo
// Francisco em 30/11/2026), código em https://github.com/Juris-M/citeproc-js

import { idiomaDoEstilo } from "./idioma-do-estilo";
import CSL, { type Engine } from "citeproc";
import { textoProntoDoItem, type ItemCsl } from "./csl-json";
import { TERMOS_DO_CSL } from "./termos-do-csl";
import type { PlanoDasListas } from "./dados-da-lista";
import { naOrdemPedida, ordemDasListas, ordemNoEstilo, type OrdemDasListas } from "./ordem-da-lista";
import { estiloNumerado, numerosNaOrdemDasObras } from "./numerico";
import { comFormulas, tirarFormulas } from "./titulo-marcado";
import { porAsPecasNoLugar, recadoDaLista, semAsMarcas, semPontoDepoisDaPergunta, soAsMarcas, type RecadoDaLista } from "./lugar-das-pecas";

export type { ItemCsl } from "./csl-json";

/** Um pedaço de uma referência pronta: um texto com as marcas dele. */
export interface PedacoDaLista {
  texto: string;
  /** O pedaço é uma fórmula do título da obra (R27e-3): o código dela, por extenso. `texto` é como ela se lê. */
  formula?: string;
  italico?: true;
  negrito?: true;
  sublinhado?: true;
  versalete?: true;
  sobrescrito?: true;
  subscrito?: true;
  /** O pedaço é um endereço que se clica (a URL ou o DOI). */
  endereco?: string;
}

/** Uma referência da lista, pronta: o código da obra e o texto em pedaços. */
export interface ReferenciaPronta {
  id: string;
  pedacos: PedacoDaLista[];
  /**
   * Num estilo numérico, quantas letras do começo são a margem da esquerda (o
   * número, "[3]", e o espaço depois dele). O bloco "Referência da obra" (5f-3)
   * mostra a referência sem ela.
   */
  margem?: number;
}

/** A lista inteira, na ordem que o estilo dá. */
export interface ListaPronta {
  referencias: ReferenciaPronta[];
  /**
   * O estilo pede recuo nas linhas seguintes (hanging-indent="true", a APA).
   * Desde a 5a-2, quem decide o recuo no PDF é o modelo ("recuo das linhas
   * seguintes" da Lista de referências); o valor do estilo fica aqui para um
   * estilo importado sugerir o recuo (4a).
   */
  recuoDoEstilo: boolean;
}

// ---------------------------------------------------------------------------
// O formato de saída do Apud no citeproc-js

/**
 * O formato "apud" é o HTML do citeproc-js com uma diferença: o texto não é
 * mexido. O HTML troca "º" e "ª" por um "o" e um "a" sobrescritos (Lei n<sup>o</sup>),
 * e o Apud quer o caractere como está, como o Typst escrevia.
 */
function registrarFormato() {
  const formatos = CSL.Output.Formats;
  if (formatos.apud) return;
  formatos.apud = {
    ...formatos.html,
    text_escape: (texto?: string) => (texto ?? "").replace(/&/g, "&#38;").replace(/</g, "&#60;").replace(/>/g, "&#62;"),
    // A obra de cada referência (o lugar dela em `entry_ids`): a que o estilo não escreve na lista está em `entry_ids`, mas não
    // entre as referências, e sem isto as seguintes ficavam com o código da anterior (R27o-5).
    "@bibliography/entry": (estado: { tmp: { bibliography_pos: number } }, texto: string) => `<div class="csl-entry" data-obra="${estado.tmp.bibliography_pos - 1}">${texto}</div>`,
  };
}

// ---------------------------------------------------------------------------
// O número do artigo eletrônico num estilo que só lê as páginas (R27o-2)

/** O item leva o número do artigo no lugar das páginas: o rótulo delas ("p.") não sai, porque ele não é uma página. */
const NUMERO_NO_LUGAR_DA_PAGINA = "apud-numero-no-lugar-da-pagina";

/** O rótulo das páginas num item desses, no texto do processador: ele fica com a pontuação de que o estilo o cerca, e sai depois. */
const LUGAR_DO_ROTULO = "\uE0A7";

/** Os traços do número, enquanto ele passa pelo processador, que leria "093001-1" e "e12–e15" como intervalos de páginas. */
const TRACOS_GUARDADOS: Record<string, string> = { "-": "\uE0A8", "–": "\uE0A9" };
const DE_VOLTA = Object.fromEntries(Object.entries(TRACOS_GUARDADOS).map(([traco, guardado]) => [guardado, traco]));

/** Ensina o processador a marcar o rótulo das páginas num item desses, em vez de escrevê-lo. */
function registrarORotulo() {
  const original = CSL.evaluateLabel;
  if ((original as { doApud?: true }).doApud) return;
  CSL.evaluateLabel = Object.assign(
    (no: { strings: { term?: string } }, estado: unknown, item: ItemCsl, citado: unknown) => (no.strings.term === "page" && item[NUMERO_NO_LUGAR_DA_PAGINA] ? LUGAR_DO_ROTULO : original(no, estado, item, citado)),
    { doApud: true as const },
  );
}

/** A lista que se monta agora tira a partícula do meio das iniciais (R27o-5). */
let semParticulas = false;
/** "M. de L." e "Maria de Lourdes" nas iniciais: a partícula, em minúsculas, entre duas iniciais. */
const PARTICULA_NO_MEIO = /(?<=\S\s)(?:(?:de|da|do|das|dos|e|del|la|las|los|y|von|van|der|den|di|du|des|le)\s+)+(?=\S)/gu;

/** O que o processador usa para escrever um nome. */
interface NomeNoProcessador {
  name: unknown;
  state: { inheritOpt(nome: unknown, opcao: string): unknown; tmp: { sort_key_flag?: unknown } };
}
type UmNome = ((this: NomeNoProcessador, nome: Record<string, unknown>, ...lugar: unknown[]) => unknown) & { doApud?: true };

/** Ensina o processador a tirar a partícula dos prenomes antes de os encurtar, só quando a lista pede. */
function registrarAsIniciais() {
  const saida = (CSL as unknown as { NameOutput: { prototype: { _renderOnePersonalName: UmNome } } }).NameOutput.prototype;
  const umNome = saida._renderOnePersonalName;
  if (!umNome.doApud)
    saida._renderOnePersonalName = Object.assign(
      // "Castro, Janice Dornelles de": depois do sobrenome, a partícula do fim é dos prenomes e sai ("Castro JD"). Na ordem
      // direta ("P. C. de Souza"), ela está junto do sobrenome e fica.
      function (this: NomeNoProcessador, nome: Record<string, unknown>, ...lugar: unknown[]) {
        const opcao = (qual: string) => this.state.inheritOpt(this.name, qual);
        const [, i, j] = lugar;
        const sobrenomeAntes = opcao("name-as-sort-order") === "all" || (opcao("name-as-sort-order") === "first" && i === 0 && (j === 0 || j === undefined));
        const tira = semParticulas && sobrenomeAntes && !this.state.tmp.sort_key_flag && typeof opcao("initialize-with") === "string" && opcao("initialize") !== false;
        return umNome.call(this, tira ? { ...nome, "dropping-particle": undefined } : nome, ...lugar);
      },
      { doApud: true as const },
    );
  const nomes = (CSL as unknown as { Util: { Names: { initializeWith: ((estado: unknown, nome: unknown, entre: unknown, soAcertar?: boolean) => unknown) & { doApud?: true } } } }).Util.Names;
  const original = nomes.initializeWith;
  if (original.doApud) return;
  nomes.initializeWith = Object.assign((estado: unknown, nome: unknown, entre: unknown, soAcertar?: boolean) => original.call(nomes, estado, semParticulas && !soAcertar && entre !== "%s" && typeof nome === "string" ? nome.replace(PARTICULA_NO_MEIO, "") : nome, entre, soAcertar), { doApud: true as const });
}

/** As palavras dos estilos antes das páginas, quando eles as escrevem como texto ("v. 7, p. " ou "pp."), nas línguas do catálogo. */
const ROTULOS_DAS_PAGINAS = "(?:pp?|pgs?|p[áàa]gs?|páginas?|pages?|seiten?|sid|str|стр|bls|blz)[.:]?|(?:ss?|с|c|σσ?)[.:]";

/** Tira o trecho [de, ate) dos pedaços. */
function semOTrecho(pedacos: PedacoDaLista[], de: number, ate: number): PedacoDaLista[] {
  const [antes, resto] = cortarPedacos(pedacos, de);
  return [...antes, ...cortarPedacos(resto, ate - de)[1]];
}

/**
 * O número do artigo no lugar das páginas, sem o rótulo delas: o que o processador marcou e o que o estilo escreve como texto.
 * `citadas` são as páginas que a citação leva: um número igual a uma delas não perde o rótulo.
 */
function semORotuloDasPaginas(pedacos: PedacoDaLista[], itens: readonly (ItemCsl | undefined)[], citadas: readonly (string | undefined)[] = []): PedacoDaLista[] {
  if (!itens.some((i) => i?.[NUMERO_NO_LUGAR_DA_PAGINA])) return juntarPedacos(pedacos);
  const numeros = itens.flatMap((i) => (i?.[NUMERO_NO_LUGAR_DA_PAGINA] && !citadas.includes(String(i.number)) ? [String(i.number)] : []));
  pedacos = pedacos.map((p) => ({ ...p, texto: p.texto.replace(/[\uE0A8\uE0A9]/g, (t) => DE_VOLTA[t]) }));
  const texto = () => pedacos.map((p) => p.texto).join("");
  // Antes do número, sai com o espaço de depois; depois dele ("10535 p."), com o de antes.
  for (let m: RegExpExecArray | null; (m = new RegExp(`${LUGAR_DO_ROTULO}\\.?\\s*(?=[\\p{L}\\p{N}])|\\s*${LUGAR_DO_ROTULO}(?!\\.?\\s*[\\p{L}\\p{N}])`, "u").exec(texto())); ) pedacos = semOTrecho(pedacos, m.index, m.index + m[0].length);
  for (const n of new Set(numeros)) {
    const rotulo = new RegExp(`(?<![\\p{L}\\p{N}])(?:${ROTULOS_DAS_PAGINAS})\\s*(?=${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}]))`, "iu");
    for (let m: RegExpExecArray | null; (m = rotulo.exec(texto())); ) pedacos = semOTrecho(pedacos, m.index, m.index + m[0].length);
  }
  return juntarPedacos(pedacos);
}

/** O texto de uma obra sozinha no processador: o da lista ou, num estilo sem lista, o da citação. Troca as obras que ele tinha. */
function textoSozinha(motor: Engine, item: ItemCsl, itens: Map<string, ItemCsl>): string {
  itens.set(item.id, item);
  motor.updateItems([item.id]);
  const lista = motor.makeBibliography();
  const html = lista ? lista[1].join("") : (motor.rebuildProcessorState([{ citationID: "apud-sonda", citationItems: [{ id: item.id }], properties: { noteIndex: 1 } }], "apud")[0]?.[2] ?? "");
  // O processador não relê uma obra que ele já tem.
  if (!lista) motor.rebuildProcessorState([], "apud");
  motor.updateItems([]);
  itens.delete(item.id);
  return pedacosDoHtml(html).map((p) => p.texto).join("").split(LUGAR_DO_ROTULO).join("");
}

/**
 * Um artigo sem páginas e com o número dele ("10535", "e2024017"). Uns estilos leem o número (a APA, o Vancouver), e outros só as
 * páginas: nesses, o número vai no lugar delas. Quem diz qual é o caso é o próprio estilo, montando a obra com o número e sem ele:
 * assim ele sai uma vez só, também num estilo que lê os dois. Vale só para montar a lista: o que a pessoa exporta não passa aqui.
 */
function comONumeroDoArtigo(estilo: EstiloPronto, item: ItemCsl): ItemCsl {
  if (!precisaDoNumero(item)) return item;
  const numero = String(item.number);
  const comPagina: ItemCsl = { ...item, page: numero.replace(/[-–]/g, (t) => TRACOS_GUARDADOS[t]), [NUMERO_NO_LUGAR_DA_PAGINA]: true };
  // A resposta do estilo só depende de que dados a obra tem e da cara do número.
  const caso = `${Object.keys(item).sort().join()} ${numero.replace(/\d+/g, "9")}`;
  let leAsPaginas = estilo.numeroNaPagina.get(caso);
  if (leAsPaginas === undefined) {
    const montar = (x: ItemCsl) => textoSozinha(estilo.motor, { ...x, id: `apud-sonda-${estilo.sondas++}` }, estilo.itens);
    const { number: _numero, ...semNumero } = item;
    leAsPaginas = montar(item) === montar(semNumero as ItemCsl) && montar(comPagina) !== montar(item);
    estilo.numeroNaPagina.set(caso, leAsPaginas);
  }
  return leAsPaginas ? comPagina : item;
}

/** O artigo com o número e sem as páginas. */
const precisaDoNumero = (item: ItemCsl): boolean => item.type === "article-journal" && !!item.number && !item.page;

// ---------------------------------------------------------------------------
// Do HTML para os pedaços

const ENTIDADES: Record<string, string> = { "&#38;": "&", "&#60;": "<", "&#62;": ">", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"' };

function desfazerEntidades(texto: string): string {
  return texto.replace(/&#(\d+);|&#x([0-9a-f]+);|&(?:amp|lt|gt|quot);/gi, (todo, dec?: string, hex?: string) =>
    dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTIDADES[todo.toLowerCase()],
  );
}

type Marcas = Omit<PedacoDaLista, "texto" | "formula">;

/** O que cada etiqueta do HTML do citeproc-js liga ou desliga. */
function marcasDaEtiqueta(etiqueta: string): Partial<Record<keyof Marcas, true | false | string>> | undefined {
  const nome = etiqueta.match(/^<(\w+)/)?.[1];
  if (nome === "i" || nome === "em") return { italico: true };
  if (nome === "b") return { negrito: true };
  if (nome === "sup") return { sobrescrito: true };
  if (nome === "sub") return { subscrito: true };
  if (nome === "a") return { endereco: desfazerEntidades(etiqueta.match(/href="([^"]*)"/)?.[1] ?? "") };
  if (nome === "span") {
    const estilo = etiqueta.match(/style="([^"]*)"/)?.[1] ?? "";
    if (estilo.includes("font-style:normal")) return { italico: false };
    if (estilo.includes("font-weight:normal")) return { negrito: false };
    if (estilo.includes("font-variant:small-caps")) return { versalete: true };
    if (estilo.includes("font-variant:normal")) return { versalete: false };
    if (estilo.includes("text-decoration:underline")) return { sublinhado: true };
    if (estilo.includes("text-decoration:none")) return { sublinhado: false };
    return {};
  }
  return undefined;
}

/** Uma referência do HTML do citeproc-js em pedaços com marcas. */
export function pedacosDoHtml(doProcessador: string): PedacoDaLista[] {
  const { html, formulas } = tirarFormulas(doProcessador);
  let lidas = 0;
  const pedacos: PedacoDaLista[] = [];
  const pilha: Array<{ nome: string; antes: Marcas }> = [];
  let atuais: Marcas = {};
  for (const parte of html.split(/(<[^>]+>)/)) {
    if (!parte) continue;
    if (parte.startsWith("</")) {
      const nome = parte.slice(2, -1).trim();
      if (nome === "div") continue;
      const i = pilha.map((p) => p.nome).lastIndexOf(nome);
      if (i >= 0) {
        atuais = pilha[i].antes;
        pilha.length = i;
      }
      continue;
    }
    if (parte.startsWith("<")) {
      if (/^<div\b/.test(parte)) {
        // A margem da esquerda (o número, nos estilos numéricos) se separa do resto por um espaço.
        if (/csl-right-inline/.test(parte) && pedacos.length) pedacos.push({ texto: " " });
        continue;
      }
      const mudancas = marcasDaEtiqueta(parte);
      if (!mudancas) continue;
      pilha.push({ nome: parte.match(/^<(\w+)/)![1], antes: atuais });
      const novas: Marcas = { ...atuais };
      for (const [marca, valor] of Object.entries(mudancas) as Array<[keyof Marcas, true | false | string]>) {
        if (valor === false) delete novas[marca];
        else (novas as Record<string, unknown>)[marca] = valor;
      }
      atuais = novas;
      continue;
    }
    // A quebra de linha e o recuo que o citeproc-js põe entre as margens de um estilo numérico
    // ("\n    <div class="csl-left-margin">") são só a forma do HTML, e não texto da referência (4a-3).
    if (/^\s*\n\s*$/.test(semAsMarcas(parte))) {
      pedacos.push({ texto: soAsMarcas(parte), ...atuais });
      continue;
    }
    // Entre o fim de um bloco do estilo e a pontuação de depois dele, idem.
    pedacos.push(...comFormulas(desfazerEntidades(parte.replace(/^\s*\n\s*(?=[.,;:])/, "")), atuais, () => formulas[lidas++]));
  }
  return juntarPedacos(pedacos);
}

const mesmasMarcas = (a: PedacoDaLista, b: PedacoDaLista) =>
  a.formula === undefined &&
  b.formula === undefined &&
  a.italico === b.italico &&
  a.negrito === b.negrito &&
  a.sublinhado === b.sublinhado &&
  a.versalete === b.versalete &&
  a.sobrescrito === b.sobrescrito &&
  a.subscrito === b.subscrito &&
  a.endereco === b.endereco;

/** Junta os pedaços vizinhos com as mesmas marcas e tira os vazios. */
export function juntarPedacos(pedacos: PedacoDaLista[]): PedacoDaLista[] {
  const saida: PedacoDaLista[] = [];
  for (const p of pedacos) {
    if (!p.texto && p.formula === undefined) continue;
    const ultimo = saida[saida.length - 1];
    if (ultimo && mesmasMarcas(ultimo, p)) ultimo.texto += p.texto;
    else saida.push({ ...p });
  }
  return saida;
}

// ---------------------------------------------------------------------------
// O acabamento do Apud

/**
 * O que o Apud acerta depois que o citeproc-js monta a referência, para a lista
 * sair como saía no Typst:
 *   - o ponto de "et al." fica fora do itálico: "*et al*." (como o Typst escrevia);
 *   - o ponto depois de um "?" ou "!" sai ("…São Paulo?." vira "…São Paulo?"): o
 *     estilo põe o ponto depois do título mesmo quando ele já termina em "?" ou
 *     "!", e a NBR 6023 não pede esse ponto. Vale no mesmo texto ("mais!. Natal")
 *     e quando o "?" está no fim do negrito ou do itálico e o ponto logo depois,
 *     fora dele. Até a 3m, eram duas regras em código Typst (PONTUACAO_DA_LISTA).
 */
export function acabamento(pedacos: PedacoDaLista[]): PedacoDaLista[] {
  const saida: PedacoDaLista[] = [];
  for (const original of pedacos) {
    const p = { ...original };
    if (p.formula !== undefined) {
      saida.push(p);
      continue;
    }
    if (p.italico && /(^|\s)et al\.$/.test(p.texto)) {
      saida.push({ ...p, texto: p.texto.slice(0, -1) });
      saida.push({ ...semMarcas(p), texto: "." });
      continue;
    }
    // O ponto no começo de um texto simples, logo depois de um texto que termina em "?" ou "!".
    const anterior = [...saida].reverse().find((x) => x.texto !== "");
    if (!p.italico && !p.negrito && p.texto.startsWith(".") && anterior && /[?!]$/.test(anterior.texto)) p.texto = p.texto.slice(1);
    p.texto = p.texto.replace(/([?!])\.( |$)/g, "$1$2");
    saida.push(p);
  }
  return juntarPedacos(saida);
}

/** O pedaço sem as marcas de forma (fica só o endereço, se for um). */
function semMarcas(p: PedacoDaLista): PedacoDaLista {
  return p.endereco ? { texto: p.texto, endereco: p.endereco } : { texto: p.texto };
}

/** O texto de uma referência pronta, sem as marcas. */
export const textoDaReferencia = (r: ReferenciaPronta): string => r.pedacos.map((p) => p.texto).join("");

/** Os pedaços cortados na letra `n`: os de antes e os de depois, com as marcas. */
function cortarPedacos(pedacos: PedacoDaLista[], n: number): [PedacoDaLista[], PedacoDaLista[]] {
  const antes: PedacoDaLista[] = [];
  const depois: PedacoDaLista[] = [];
  let falta = n;
  for (const p of pedacos) {
    if (falta >= p.texto.length) {
      antes.push({ ...p });
      falta -= p.texto.length;
    } else if (falta > 0) {
      antes.push({ ...p, texto: p.texto.slice(0, falta) });
      depois.push({ ...p, texto: p.texto.slice(falta) });
      falta = 0;
    } else depois.push({ ...p });
  }
  return [antes, depois];
}

/** A referência sem a margem da esquerda de um estilo numérico (o número, "[3]"), para o bloco "Referência da obra" (5f-3). */
export function semAMargem(r: ReferenciaPronta): ReferenciaPronta {
  if (!r.margem) return r;
  return { id: r.id, pedacos: cortarPedacos(r.pedacos, r.margem)[1] };
}

/**
 * Só a margem da esquerda de um estilo numérico (o número e o espaço depois
 * dele, "1. ", "[3] "), em pedaços; sem margem, nenhum. O processador junta o
 * número com o começo da referência num pedaço só quando as marcas são as
 * mesmas ("1. Silva JP…"): o corte é pela letra, e não pelo pedaço (14b-1).
 */
export function soAMargem(r: ReferenciaPronta): PedacoDaLista[] {
  return r.margem ? cortarPedacos(r.pedacos, r.margem)[0] : [];
}

// ---------------------------------------------------------------------------
// O processador, com o estilo pronto guardado

interface EstiloPronto {
  motor: Engine;
  /** As obras que o motor tem agora, pelo código, como texto (para saber o que mudou). */
  obras: Map<string, string>;
  /** O último pedido de citações deixou obras não citadas no processador (5d). */
  comNaoCitadas?: boolean;
  itens: Map<string, ItemCsl>;
  /** Por caso de artigo sem páginas, se o número dele vai no lugar delas (`comONumeroDoArtigo`). */
  numeroNaPagina: Map<string, boolean>;
  /** Quantas obras de mentira o processador já montou para saber disso. */
  sondas: number;
  /** As citações que o processador tem agora (14a-2), para refazer só as que mudaram. */
  citacoes?: CitacoesNoProcessador;
  /** O que o modelo pede à lista e não está escrito no estilo (R27o-5). */
  recado: RecadoDaLista;
}

/**
 * As citações que o processador tem agora, depois do último pedido (14a-2): o
 * pedido seguinte que só muda uma citação, ou põe uma nova, refaz só ela
 * (`processCitationCluster`), e não todas (`rebuildProcessorState`). Num
 * trabalho com 400 citações, 1 a 10 ms em vez de 100 a 150 ms.
 */
interface CitacoesNoProcessador {
  /** O pedido inteiro que deixou o processador assim (o estilo, as obras e as chamadas). */
  chave: string;
  /** As obras, como texto: com outras obras, refaz tudo. */
  obras: string;
  /** As obras não citadas (a original de um apud, 5d), como texto: mudou, refaz tudo. */
  naoCitadas: string;
  /** Cada chamada do pedido, na ordem, como texto ("" quando vazia: a obra foi apagada). */
  chamadas: string[];
  /** O código de cada chamada no processador, na ordem ("" quando vazia). */
  codigos: string[];
  /** A citação montada, pelo código. */
  html: Map<string, string>;
  /** Para o código da próxima chamada nova. */
  proximo: number;
}

/** Os estilos já preparados: ler o estilo da APA leva quase meio segundo, uma vez por sessão. */
const estilos = new Map<string, EstiloPronto>();
const MAXIMO_DE_ESTILOS = 4;

/** As últimas listas montadas: a Prévia pede a mesma lista a cada letra digitada (com a lista por capítulo, uma por capítulo). */
const listas = new Map<string, ListaPronta>();
const MAXIMO_DE_LISTAS = 32;

function guardar<T>(mapa: Map<string, T>, chave: string, valor: T, maximo: number) {
  mapa.delete(chave);
  mapa.set(chave, valor);
  while (mapa.size > maximo) mapa.delete(mapa.keys().next().value!);
}

/**
 * O processador numera pela ordem em que as citações chegam, com as obras sem citação no fim. Aqui ele passa a numerar pela
 * ordem das obras do pedido (R27o-8), que já traz as das tabelas depois das do texto.
 */
function numerarNaOrdemDasObras(motor: Engine, itens: ReadonlyMap<string, ItemCsl>) {
  const registro = (motor as unknown as { registry: { mylist: string[]; init: (ids: string[], semCitacao?: boolean) => void } }).registry;
  const original = registro.init;
  registro.init = function (ids, semCitacao) {
    original.call(this, ids, semCitacao);
    const lugar = new Map([...itens.keys()].map((id, i) => [id, i]));
    this.mylist = [...this.mylist].sort((a, b) => (lugar.get(a) ?? itens.size) - (lugar.get(b) ?? itens.size));
  };
}

function estiloPronto(csl: string): EstiloPronto {
  const guardado = estilos.get(csl);
  if (guardado) {
    guardar(estilos, csl, guardado, MAXIMO_DE_ESTILOS);
    return guardado;
  }
  registrarFormato();
  registrarORotulo();
  registrarAsIniciais();
  const itens = new Map<string, ItemCsl>();
  const motor = new CSL.Engine(
    {
      // O idioma do trabalho (pt-BR, e na 3n-3a os outros cinco); o inglês dos Estados Unidos é a reserva do próprio CSL.
      retrieveLocale: (idioma) => TERMOS_DO_CSL[idioma] ?? TERMOS_DO_CSL["en-US"],
      retrieveItem: (id) => itens.get(id),
    },
    csl,
    idiomaDoEstilo(csl),
    true,
  );
  // As URLs e os DOIs saem como endereço (link), como o Typst fazia.
  motor.opt.development_extensions.wrap_url_and_doi = true;
  motor.setOutputFormat("apud");
  if (numerosNaOrdemDasObras(csl)) numerarNaOrdemDasObras(motor, itens);
  const pronto: EstiloPronto = { motor, obras: new Map<string, string>(), itens, numeroNaPagina: new Map(), sondas: 0, recado: recadoDaLista(csl) };
  guardar(estilos, csl, pronto, MAXIMO_DE_ESTILOS);
  return pronto;
}

/**
 * Deixa o estilo pronto antes de precisar dele (o worker chama ao abrir o
 * trabalho), para a primeira Prévia não esperar a leitura do estilo.
 */
export function prepararEstilo(csl: string): void {
  estiloPronto(csl);
}

/** Põe as obras no processador. O citeproc-js não relê uma obra que ele já tem: as que mudaram saem e voltam. */
function porAsObras(estilo: EstiloPronto, itens: ItemCsl[]): string[] {
  // As citações guardadas valiam para as obras de antes (uma lista monta só as de um capítulo).
  estilo.citacoes = undefined;
  const ids = itens.map((i) => i.id);
  const novas = new Map(itens.map((i) => [i.id, JSON.stringify(i)]));
  const mudaram = ids.filter((id) => estilo.obras.has(id) && estilo.obras.get(id) !== novas.get(id));
  // As não citadas de um pedido de citações de antes (5d) saem: a lista é só destas obras. Antes
  // de trocar as obras, porque o processador relê as que tinha.
  if (estilo.comNaoCitadas) {
    estilo.motor.updateUncitedItems([]);
    estilo.comNaoCitadas = false;
  }
  // Antes de as obras entrarem: saber onde vai o número de um artigo pode esvaziar o processador.
  const sondas = estilo.sondas;
  const noProcessador = itens.map((i) => comONumeroDoArtigo(estilo, i));
  if (estilo.sondas !== sondas) {
    estilo.obras = new Map();
    mudaram.length = 0;
  }
  estilo.itens.clear();
  for (const i of noProcessador) estilo.itens.set(i.id, i);
  if (mudaram.length) estilo.motor.updateItems(ids.filter((id) => !mudaram.includes(id)));
  estilo.motor.updateItems(ids);
  estilo.obras = novas;
  return ids;
}

/**
 * A referência genérica (5f-1b): o texto da pessoa no lugar do que o processador montou, em qualquer
 * estilo. Num estilo numérico, a margem da esquerda (o número, "[3]") fica antes do texto. O texto
 * sai como escrito, sem o acabamento do processador (como a referência escrita à mão).
 */
function comOTextoPronto(html: string, pronto: PedacoDaLista[]): PedacoDaLista[] {
  const margem = pedacosDaMargem(html);
  return juntarPedacos([...margem, ...(margem.length ? [{ texto: " " }] : []), ...pronto.map((p) => ({ ...p }))]);
}

/** A margem da esquerda de um estilo numérico (o número, "[3]"), em pedaços; nos outros estilos, nada. */
function pedacosDaMargem(html: string): PedacoDaLista[] {
  return html.includes("csl-left-margin") ? pedacosDoHtml(html.split(/<div class="csl-right-inline"/)[0]) : [];
}

/** Quantas letras do começo da referência são a margem da esquerda, com o espaço depois dela (0: nenhuma). */
function tamanhoDaMargem(html: string): number {
  const margem = pedacosDaMargem(html).map((p) => p.texto).join("");
  return margem ? margem.length + 1 : 0;
}

/** A lista das obras que o processador tem agora. */
/** As partes do processador que a forma da lista troca (R27o-5). */
interface PorDentro {
  fun: { page_mangler: (paginas: string) => string };
  opt: Record<string, string | undefined>;
  getOpt: (nome: string) => unknown;
  getTerm: (termo: string, forma: string) => string;
}
const porDentro = (motor: Engine) => motor as unknown as PorDentro;
const daPagina = (motor: Engine) => (CSL as unknown as { Util: { PageRangeMangler: { getFunction: (motor: Engine, parte: string) => PorDentro["fun"]["page_mangler"] } } }).Util.PageRangeMangler.getFunction(motor, "page");

/** Monta a lista com o que é só dela: as páginas inteiras ou abreviadas e as iniciais sem partículas. A citação não muda. */
function soNaLista<T>({ motor, recado }: EstiloPronto, montar: () => T): T {
  const { fun, opt } = porDentro(motor);
  const [jeito, funcao] = [opt["page-range-format"], fun.page_mangler];
  if (recado.paginas) {
    opt["page-range-format"] = recado.paginas;
    fun.page_mangler = daPagina(motor);
  }
  semParticulas = recado.semParticulas ?? false;
  try {
    return montar();
  } finally {
    semParticulas = false;
    if (recado.paginas) {
      if (jeito === undefined) delete opt["page-range-format"];
      else opt["page-range-format"] = jeito;
      fun.page_mangler = funcao;
    }
  }
}

/** As peças que o modelo pede em outro lugar: o ano, o volume, a cidade (lugar-das-pecas.ts). */
function comAForma({ motor, recado }: EstiloPronto, pedacos: PedacoDaLista[], item: ItemCsl | undefined): PedacoDaLista[] {
  if (!item) return pedacos;
  const { fun, opt } = porDentro(motor);
  const prontos = porAsPecasNoLugar(pedacos, recado, {
    item,
    paginas: fun.page_mangler,
    semPaginas: Boolean(item[NUMERO_NO_LUGAR_DA_PAGINA]),
    mes: (n) => porDentro(motor).getTerm(`month-${String(n).padStart(2, "0")}`, "short") || String(n),
    idioma: opt.lang ?? "",
    pontoNasAspas: Boolean(porDentro(motor).getOpt("punctuation-in-quote")),
  });
  return recado.aspas || recado.ano ? semPontoDepoisDaPergunta(prontos) : prontos;
}

const listaDoProcessador = (estilo: EstiloPronto, temObras: boolean): ListaPronta => soNaLista(estilo, () => lerALista(estilo, temObras));

function lerALista(estilo: EstiloPronto, temObras: boolean): ListaPronta {
  const resultado = temObras ? estilo.motor.makeBibliography() : false;
  const lista: ListaPronta = { referencias: [], recuoDoEstilo: false };
  if (resultado) {
    const [parametros, entradas] = resultado;
    lista.recuoDoEstilo = Boolean(parametros.hangingindent);
    lista.referencias = entradas.map((html, i) => {
      const lugar = Number(/^<div class="csl-entry" data-obra="(\d+)"/.exec(html)?.[1] ?? i);
      const id = (parametros.entry_ids[lugar] ?? parametros.entry_ids[i])[0];
      const pronto = textoProntoDoItem(estilo.itens.get(id));
      const margem = tamanhoDaMargem(html);
      return { id, pedacos: pronto ? comOTextoPronto(html, pronto) : acabamento(semORotuloDasPaginas(comAForma(estilo, pedacosDoHtml(html), estilo.itens.get(id)), [estilo.itens.get(id)])), ...(margem ? { margem } : {}) };
    });
  }
  return lista;
}

/**
 * Monta a lista de referências das obras, com o estilo CSL já ajustado pelo
 * modelo (citacoes/estilos.ts). As obras vêm na ordem da primeira citação; a ordem
 * da lista é a do estilo.
 */
export function montarLista(csl: string, itens: ItemCsl[]): ListaPronta {
  const chave = `${csl}\u0000${JSON.stringify(itens)}`;
  const guardada = listas.get(chave);
  if (guardada) {
    guardar(listas, chave, guardada, MAXIMO_DE_LISTAS);
    return guardada;
  }
  const estilo = estiloPronto(csl);
  const ids = porAsObras(estilo, itens);
  const lista = listaDoProcessador(estilo, ids.length > 0);
  guardar(listas, chave, lista, MAXIMO_DE_LISTAS);
  return lista;
}

/**
 * As listas de um trabalho prontas (5d-1b): uma por bloco "Lista de
 * referências" que sai (no fim do trabalho, uma só; ao fim de cada capítulo,
 * uma por capítulo) e as obras consultadas à parte.
 */
export interface ListasProntas {
  porBloco: Array<{ bloco: number; lista: ListaPronta }>;
  /** As obras consultadas numa lista à parte, que sai logo depois da última lista. */
  consultadas?: ListaPronta;
  porCapitulo: boolean;
  /** Uma lista em cada bloco, só com as obras que ainda não saíram (R27o-8). */
  umaPorBloco?: true;
  /** A ordem das listas (5d-3), para as mudanças à mão (citacoes/lista-a-mao.ts). */
  ordem?: OrdemDasListas;
  /**
   * A referência de cada obra dos blocos "Referência da obra" (5f-3), pelo
   * código, já sem a margem de um estilo numérico, com o recuo que o estilo
   * pede. A obra que está numa lista tem o mesmo texto da lista (a letra do
   * ano, num estilo importado); a que fica só no bloco é montada sozinha.
   */
  daObra?: Record<string, ListaPronta>;
}

/**
 * As listas do plano já montadas pelo processador, na ordem que o modelo pede
 * (5d-3, citacoes/ordem-da-lista.ts), pela montagem única (citacoes/montagem.ts).
 */
export function listasNaOrdem(csl: string, plano: PlanoDasListas, porBloco: Array<{ bloco: number; lista: ListaPronta }>, consultadas?: ListaPronta): ListasProntas {
  const itensDoBloco = new Map(plano.listas.map((l) => [l.bloco, l.itens]));
  const ordem = ordemNoEstilo(csl, plano.ordem);
  return {
    porBloco: porBloco.map(({ bloco, lista }) => ({ bloco, lista: naOrdemPedida(lista, itensDoBloco.get(bloco) ?? [], ordem) })),
    porCapitulo: plano.porCapitulo,
    ...(plano.umaPorBloco ? { umaPorBloco: true as const } : {}),
    ...(consultadas ? { consultadas: naOrdemPedida(consultadas, plano.consultadas, ordem) } : {}),
    ordem: ordemDasListas(csl, ordem),
  };
}

/**
 * A lista de um bloco que sai da lista principal do processador (a das
 * citações, num estilo importado), quando sai dela: no fim do trabalho, a
 * própria principal; ao fim de cada capítulo, num estilo que numera as obras
 * (o Vancouver, o IEEE; 14a-2), a principal só com as obras do capítulo, para
 * a numeração ser uma só no trabalho, a mesma das citações (montada por
 * capítulo, cada lista recomeçava do 1). Fora disso, undefined: o bloco monta
 * a sua. Com uma lista em cada bloco (R27o-8), nenhuma obra se repete, e todo
 * estilo sai da principal: as letras do ano (2020a, 2020b) são as das citações,
 * também quando as duas obras caem em listas diferentes. `semTraco`: a mesma
 * lista, sem o traço no lugar do autor repetido (citacoes/montagem.ts).
 */
export function listaDaPrincipal(csl: string, plano: PlanoDasListas, itens: ItemCsl[], principal: ListaPronta | undefined, semTraco?: ListaPronta): ListaPronta | undefined {
  if (!principal) return undefined;
  if (!plano.porCapitulo && !plano.umaPorBloco) return principal;
  if (plano.porCapitulo && !estiloNumerado(csl)) return undefined;
  const daqui = new Set(itens.map((i) => i.id));
  const referencias = principal.referencias.filter((r) => daqui.has(r.id));
  return { ...principal, referencias: semTraco ? comOTracoDaqui(principal, semTraco, referencias) : referencias };
}

const TRACO_DO_AUTOR = /\s(subsequent-author-substitute(?:-rule)?)="[^"]*"/g;

/** O estilo sem o traço no lugar do autor repetido, ou undefined quando ele não tem um. */
export function estiloSemTraco(csl: string): string | undefined {
  const sem = csl.replace(TRACO_DO_AUTOR, "");
  return sem === csl ? undefined : sem;
}

/**
 * O traço vale para a referência de antes na mesma lista (R27o-8). Na principal, a de antes pode ter ido para outro bloco: a
 * referência fica com o traço só se, da última que está aqui até ela, todas o têm (são do mesmo autor). Senão, sai com o autor.
 */
function comOTracoDaqui(principal: ListaPronta, semTraco: ListaPronta, daqui: ReferenciaPronta[]): ReferenciaPronta[] {
  const inteiras = new Map(semTraco.referencias.map((r) => [r.id, r]));
  const temTraco = (r: ReferenciaPronta) => textoDaReferencia(r) !== textoDaReferencia(inteiras.get(r.id) ?? r);
  const lugar = new Map(principal.referencias.map((r, i) => [r.id, i]));
  return daqui.map((r, k) => {
    const doMesmoAutor = k > 0 && principal.referencias.slice(lugar.get(daqui[k - 1].id)! + 1, lugar.get(r.id)! + 1).every(temTraco);
    return doMesmoAutor ? r : (inteiras.get(r.id) ?? r);
  });
}

/** A referência de uma obra numa das listas prontas, com o recuo da lista. */
function naListaPronta(listas: ListasProntas, id: string): ListaPronta | undefined {
  for (const lista of [...listas.porBloco.map((l) => l.lista), ...(listas.consultadas ? [listas.consultadas] : [])]) {
    const r = lista.referencias.find((x) => x.id === id);
    if (r) return { referencias: [r], recuoDoEstilo: lista.recuoDoEstilo };
  }
  return undefined;
}

/** As obras dos blocos "Referência da obra" (5f-3) que não estão em nenhuma lista pronta: cada uma se monta sozinha. */
export function obrasSoltasDosBlocos(plano: PlanoDasListas, listas: ListasProntas): ItemCsl[] {
  return plano.daObra.filter((i) => !naListaPronta(listas, i.id));
}

/**
 * As listas prontas com a referência de cada bloco "Referência da obra" (5f-3):
 * a da lista, quando a obra está nela, ou a montada sozinha (`soltas`, uma por
 * obra de obrasSoltasDosBlocos, na mesma ordem). Sem a margem de um estilo numérico.
 */
export function comOsBlocosDaObra(listas: ListasProntas, plano: PlanoDasListas, soltas: ListaPronta[]): ListasProntas {
  if (!plano.daObra.length) return listas;
  const porId = new Map(obrasSoltasDosBlocos(plano, listas).map((i, k) => [i.id, soltas[k]]));
  const daObra: Record<string, ListaPronta> = {};
  for (const { id } of plano.daObra) {
    const lista = naListaPronta(listas, id) ?? porId.get(id);
    const r = lista?.referencias.find((x) => x.id === id);
    if (lista && r) daObra[id] = { referencias: [semAMargem(r)], recuoDoEstilo: lista.recuoDoEstilo };
  }
  return { ...listas, daObra };
}

/** A lista do fim do trabalho (ou a do primeiro capítulo): a de antes da 5d-1b. */
export const listaPrincipal = (listas: ListasProntas | undefined): ListaPronta | undefined => listas?.porBloco[0]?.lista;

// ---------------------------------------------------------------------------
// As citações no texto, num estilo importado (4a-3b, decisão 17)

/**
 * Uma obra numa chamada, como o processador a recebe (o "citation item" do
 * CSL): o código, a página (o localizador com o rótulo do estilo) e o que o
 * Apud acrescenta antes e depois (apud, grifo nosso, tradução nossa). Na
 * citação com o autor no texto, a chamada vai em duas: só o autor
 * ("author-only") e o resto, sem o autor ("suppress-author").
 */
export interface ObraNaChamada {
  id: string;
  locator?: string;
  label?: string;
  prefix?: string;
  suffix?: string;
  "suppress-author"?: true;
  "author-only"?: true;
}

/** As citações montadas pelo processador e a lista, do mesmo processador. */
export interface CitacoesDoEstilo {
  /** Uma por chamada, na ordem: os pedaços com as marcas (vazia quando o estilo não tem essa forma). */
  citacoes: PedacoDaLista[][];
  /** A lista, quando pedida: o editor só precisa das citações, e a lista custa tanto quanto elas (14a-2). */
  lista?: ListaPronta;
}

/** As últimas citações montadas: o editor pede de novo a cada pausa na digitação. */
const citacoesGuardadas = new Map<string, CitacoesDoEstilo>();
const MAXIMO_DE_CITACOES = 4;

/**
 * Uma chamada como o processador a recebe. `noteIndex` é o número da nota em
 * que ela vai (14d-3; num estilo de notas, para o estilo saber a primeira vez,
 * as seguintes e o "Ibid."); 0 é no texto.
 */
const chamadaNoProcessador = (citationID: string, citationItems: ObraNaChamada[], noteIndex = 0) => ({ citationID, citationItems, properties: { noteIndex } });

/**
 * Refaz só a chamada que mudou ou a que entrou (14a-2), quando o processador já
 * tem as citações do pedido de antes, com as mesmas obras: o
 * `processCitationCluster` do citeproc-js refaz a chamada e devolve também as
 * outras que mudaram com ela (os números de depois, num estilo numérico).
 * Devolve false quando a mudança é outra (apagar uma chamada, várias de uma
 * vez, obras novas): aí o processador refaz todas.
 */
function soAsQueMudaram(estilo: EstiloPronto, antes: CitacoesNoProcessador, chamadas: string[], validas: ObraNaChamada[][], notas: readonly number[]): boolean {
  // Cada código com o número da nota dele: a chamada k do pedido está na posição k.
  const pares = (codigos: string[], desde: number) => codigos.flatMap((c, j): Array<[string, number]> => (c ? [[c, notas[desde + j] ?? 0]] : []));
  const refazer = (k: number, codigo: string, codigos: string[]) => {
    const [, mudadas] = estilo.motor.processCitationCluster(chamadaNoProcessador(codigo, validas[k], notas[k]), pares(codigos.slice(0, k), 0), pares(codigos.slice(k + 1), k + 1));
    for (const [, html, id] of mudadas) antes.html.set(id, html);
  };
  if (chamadas.length === antes.chamadas.length) {
    const mudaram = chamadas.flatMap((c, k) => (c === antes.chamadas[k] ? [] : [k]));
    // Uma chamada que fica vazia (ou deixa de ser) muda a lista de chamadas do processador: refaz tudo.
    if (mudaram.length > 3 || mudaram.some((k) => !chamadas[k] || !antes.chamadas[k])) return false;
    for (const k of mudaram) refazer(k, antes.codigos[k], antes.codigos);
    antes.chamadas = chamadas;
    return true;
  }
  if (chamadas.length !== antes.chamadas.length + 1) return false;
  // Uma chamada nova: o começo e o fim iguais, e ela no meio.
  let k = 0;
  while (k < antes.chamadas.length && chamadas[k] === antes.chamadas[k]) k++;
  if (!chamadas[k] || chamadas.slice(k + 1).some((c, j) => c !== antes.chamadas[k + j])) return false;
  const codigo = `apud-n${antes.proximo++}`;
  const codigos = [...antes.codigos.slice(0, k), codigo, ...antes.codigos.slice(k)];
  refazer(k, codigo, codigos);
  antes.chamadas = chamadas;
  antes.codigos = codigos;
  return true;
}

/**
 * Monta as citações no texto de um estilo importado, na ordem do texto, e a
 * lista de referências, no mesmo processador: as letras (2020a), a numeração e
 * os desempates das citações e da lista batem. Num estilo importado, quem sabe
 * a forma da citação é o estilo (decisão 17): numérica, autor e data, autor e
 * página. Sem `comLista`, só as citações (o editor, 14a-2).
 */
export function montarCitacoes(csl: string, itens: ItemCsl[], chamadas: ObraNaChamada[][], comLista = true, notas: readonly number[] = []): CitacoesDoEstilo {
  const chave = `${csl}\u0000${JSON.stringify(itens)}\u0000${JSON.stringify(chamadas)}\u0000${notas.join(",")}`;
  const estilo = estiloPronto(csl);
  const guardadas = citacoesGuardadas.get(chave);
  // A lista só sai do processador enquanto ele está com as citações deste pedido.
  const comALista = (feitas: CitacoesDoEstilo): CitacoesDoEstilo =>
    comLista && !feitas.lista && estilo.citacoes?.chave === chave ? { ...feitas, lista: listaDoProcessador(estilo, itens.length > 0) } : feitas;
  if (guardadas && (guardadas.lista || !comLista || estilo.citacoes?.chave === chave)) {
    const feitas = comALista(guardadas);
    guardar(citacoesGuardadas, chave, feitas, MAXIMO_DE_CITACOES);
    return feitas;
  }
  // Cada chamada leva só as obras que existem (uma referência apagada fica de fora).
  const conhecidas = new Set(itens.map((i) => i.id));
  const validas = chamadas.map((c) => c.filter((o) => conhecidas.has(o.id)));
  // As obras da lista que nenhuma chamada leva (a obra original de um apud, 5d, que o Apud escreve
  // no texto) vão como "não citadas": o processador as põe na lista mesmo assim.
  const nasChamadas = new Set(validas.flat().map((o) => o.id));
  const naoCitadas = itens.map((i) => i.id).filter((id) => !nasChamadas.has(id));
  const obras = JSON.stringify(itens);
  // O número da nota entra no texto da chamada (14d-3): uma nota nova antes renumera as de depois, e o
  // processador refaz todas (as seguintes e o "Ibid." mudam com o número).
  const textos = validas.map((c, i) => (c.length ? `${JSON.stringify(c)}#${notas[i] ?? 0}` : ""));
  const antes = estilo.citacoes;
  const deAntes = antes && antes.obras === obras && antes.naoCitadas === JSON.stringify(naoCitadas) && soAsQueMudaram(estilo, antes, textos, validas, notas);
  let agora: CitacoesNoProcessador;
  if (deAntes) {
    agora = { ...antes, chave };
  } else {
    porAsObras(estilo, itens);
    const codigos = validas.map((c, i) => (c.length ? `apud-${i}` : ""));
    const pedidas = validas.flatMap((c, i) => (c.length ? [chamadaNoProcessador(codigos[i], c, notas[i])] : []));
    const feitas = pedidas.length ? estilo.motor.rebuildProcessorState(pedidas, "apud", naoCitadas) : [];
    if (pedidas.length && naoCitadas.length) estilo.comNaoCitadas = true;
    agora = { chave, obras, naoCitadas: JSON.stringify(naoCitadas), chamadas: textos, codigos, html: new Map(feitas.map(([id, , html]) => [id, html])), proximo: 0 };
  }
  estilo.citacoes = agora;
  const citacoes = agora.codigos.map((codigo, k) => {
    const html = codigo ? (agora.html.get(codigo) ?? "") : "";
    // "[NO_PRINTED_FORM]": o estilo não tem essa forma (só o autor, num estilo numérico).
    return !html || html.includes("NO_PRINTED_FORM") ? [] : semORotuloDasPaginas(pedacosDoHtml(html), validas[k].map((o) => estilo.itens.get(o.id)), validas[k].map((o) => o.locator));
  });
  const resultado = comALista({ citacoes });
  guardar(citacoesGuardadas, chave, resultado, MAXIMO_DE_CITACOES);
  return resultado;
}
