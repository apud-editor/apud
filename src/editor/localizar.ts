// O Localizar e substituir (R6d; reforma-decisoes-visual.md, seção 7, "O que a R4b-6 acrescentou"). Aqui o motor, sem tela:
// achar as palavras no texto, dizer qual é a atual, desenhá-las (decorações) e trocar uma ou todas. A barrinha do Ctrl+F e o
// cartão do Ctrl+H (TelaDoLocalizar.tsx) só pedem coisas a ele.
//
// - Procura-se no texto dos parágrafos, títulos, listas, citações longas, legendas e células; e, desde a R8d (linha 59 da lista
//   final), também no texto que as peças mostram na tela: a citação ("(Silva, 2020, p. 5)"), a referência cruzada ("Tabela 2")
//   e o texto da nota de rodapé (com as citações de dentro dela). A peça achada fica marcada inteira (a nota, pelo número dela).
//   A fórmula na frase e a equação em linha própria (R27a-1) se acham pelo código, e também não se trocam.
//   A lista de referências do fim fica de fora (ela sai das obras), e a Abertura também, por enquanto (pendência da R8d).
// - A contagem soma tudo, na ordem do trabalho.
// - "Substituir" só troca no texto corrido e no texto das notas: as citações, as referências cruzadas e as citações de dentro
//   das notas são puladas, e o cartão diz quantas ficaram de fora.
// - Não há expressão regular: o que se escreve vale como texto.
// - "Diferenciar maiúsculas e minúsculas" e "Ignorar acentos" são os dois interruptores do cartão.
// - Uma palavra achada não atravessa um parágrafo nem uma citação.
// - "Substituir todos" é uma mudança só no histórico: um Ctrl+Z desfaz tudo.
// Tudo o que desenha é só decoração: nada disso entra no arquivo nem no PDF.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Node as NoPM } from "@tiptap/pm/model";
import { textoDoParagrafo } from "./modo-foco";
import type { NotaDeRodape } from "../documento/modelo";
import { NO_DA_EQUACAO, NO_DA_REFERENCIA_CRUZADA } from "../documento/tiptap";
import { comecaAFraseNoTexto } from "./alvos-no-editor";
import { codigoDaFormula } from "./equacoes-no-texto";
import { MARCA_DE_CODIGO } from "./marca-de-codigo";
import type { PedacoDaNotaNaBusca } from "./notas";

export interface OpcoesDaBusca {
  /** "Diferenciar maiúsculas e minúsculas". */
  diferenciar: boolean;
  /** "Ignorar acentos". */
  ignorarAcentos: boolean;
}

/** Onde a palavra foi achada: no texto corrido, numa citação, numa referência cruzada, numa fórmula ou numa nota de rodapé. */
export type OndeFoiAchado = "texto" | "citacao" | "referencia" | "formula" | "nota";

/** Uma palavra achada, em posições do documento (o fim fica de fora). Numa peça (citação, referência, nota), de/ate é a peça
 *  inteira: é ela que fica marcada. */
export interface Achado {
  de: number;
  ate: number;
  /** Sem isto, no texto corrido. */
  onde?: OndeFoiAchado;
  /** No código de programação (R27d-1), num bloco ou numa frase: troca-se, mas o cartão avisa antes. */
  noCodigo?: true;
  /** Numa nota: o trecho de texto e as letras dentro dele (para a troca); ou a peça de dentro da nota, que não se troca. */
  naNota?: { trecho: number; de: number; ate: number } | { trecho: null; peca: "citacao" | "referencia" | "formula" };
}

/** O que as peças do texto mostram na tela, para a busca (a tela do trabalho sabe; sem isto, as peças ficam de fora). */
export interface LeituraDasPecas {
  /** O texto da citação ou da referência cruzada, como sai na tela, ou o código da fórmula; null se o nó não é uma delas. */
  textoDaPeca: (no: NoPM, comecaFrase?: boolean) => { texto: string; onde: "citacao" | "referencia" | "formula" } | null;
  /** O texto da nota de rodapé em pedaços; null se o nó não é uma nota. */
  pedacosDaNota: (no: NoPM) => PedacoDaNotaNaBusca[] | null;
  /** Avisam quando o texto das peças muda (as citações ficam prontas, a norma muda): a busca se refaz. */
  mudancas?: EventTarget[];
}

/** A palavra pode ser trocada pelo "Substituir": no texto corrido e no texto da nota (fora das citações de dentro dela). */
export const podeTrocar = (a: Achado): boolean => !a.onde || a.onde === "texto" || (a.onde === "nota" && a.naNota?.trecho != null);

/** Quantas palavras achadas ficam fora do "Substituir". As das fórmulas só vêm quando há alguma. */
export interface OsDeFora {
  citacoes: number;
  referencias: number;
  formulas?: number;
}

/** Quantas palavras achadas o "Substituir" pula, por tipo de peça. */
export function contarOsDeFora(achados: readonly Achado[]): OsDeFora {
  let formulas = 0;
  let citacoes = 0;
  let referencias = 0;
  for (const a of achados) {
    if (podeTrocar(a)) continue;
    const peca = a.onde === "nota" ? (a.naNota && a.naNota.trecho === null ? a.naNota.peca : "citacao") : a.onde;
    if (peca === "referencia") referencias++;
    else if (peca === "formula") formulas++;
    else citacoes++;
  }
  return { citacoes, referencias, ...(formulas ? { formulas } : {}) };
}

/** A frase da linha de apoio do cartão: "3 em citações não mudam". Vazia quando nada fica de fora. */
export function fraseDosDeFora({ citacoes, referencias, formulas = 0 }: OsDeFora): string {
  const partes: string[] = [];
  if (citacoes) partes.push(`${citacoes} em ${citacoes === 1 ? "citação" : "citações"}`);
  if (referencias) partes.push(`${referencias} em ${referencias === 1 ? "referência cruzada" : "referências cruzadas"}`);
  if (formulas) partes.push(`${formulas} em ${formulas === 1 ? "fórmula" : "fórmulas"}`);
  if (!partes.length) return "";
  return `${partes.join(", ").replace(/, ([^,]*)$/, " e $1")} ${citacoes + referencias + formulas === 1 ? "não muda" : "não mudam"}`;
}

/** A frase do cartão para as trocas que mudam um programa (R27d-1): "2 em código também mudam". Vazia quando não há nenhuma. */
export function fraseDosNoCodigo(achados: readonly Achado[]): string {
  const n = achados.filter((a) => a.noCodigo && podeTrocar(a)).length;
  return n ? `${n} em código ${n === 1 ? "também muda" : "também mudam"}` : "";
}

/** O texto como a busca o lê (sem maiúsculas e sem acentos, conforme as opções) e, para cada letra dele, de onde veio no original. */
function normalizar(texto: string, opcoes: OpcoesDaBusca): { n: string; de: number[]; ate: number[] } {
  let n = "";
  const de: number[] = [];
  const ate: number[] = [];
  let i = 0;
  for (const caractere of texto) {
    let t = caractere;
    if (!opcoes.diferenciar) t = t.toLowerCase();
    if (opcoes.ignorarAcentos) t = t.normalize("NFD").replace(/\p{M}/gu, "");
    for (let k = 0; k < t.length; k++) {
      de.push(i);
      ate.push(i + caractere.length);
    }
    n += t;
    i += caractere.length;
  }
  return { n, de, ate };
}

/** As palavras achadas num texto solto (um parágrafo), em posições do texto. */
export function acharNaLinha(texto: string, consulta: string, opcoes: OpcoesDaBusca): { de: number; ate: number }[] {
  const busca = normalizar(consulta, opcoes).n;
  if (!busca) return [];
  const { n, de, ate } = normalizar(texto, opcoes);
  const achados: { de: number; ate: number }[] = [];
  let desde = 0;
  for (;;) {
    const i = n.indexOf(busca, desde);
    if (i < 0) break;
    achados.push({ de: de[i]!, ate: ate[i + busca.length - 1]! });
    desde = i + busca.length;
  }
  return achados;
}

/** As palavras achadas no documento todo, na ordem: no texto corrido e, com a leitura das peças, nelas também. */
export function acharNoTexto(doc: NoPM, consulta: string, opcoes: OpcoesDaBusca, leitura?: LeituraDasPecas | null): Achado[] {
  if (!consulta) return [];
  const achados: Achado[] = [];
  const marcaDeCodigo = doc.type.schema.marks[MARCA_DE_CODIGO];
  doc.descendants((no, pos) => {
    if (no.type.name === NO_DA_EQUACAO) {
      for (const _ of acharNaLinha(codigoDaFormula(no), consulta, opcoes)) achados.push({ de: pos, ate: pos + no.nodeSize, onde: "formula" });
      return false;
    }
    if (!no.isTextblock) return true;
    const { texto, posicoes, tamanhos } = textoDoParagrafo(no);
    const inicio = pos + 1;
    const doParagrafo: Achado[] = [];
    for (const a of acharNaLinha(texto, consulta, opcoes)) {
      const [de, ate] = [inicio + posicoes[a.de]!, inicio + posicoes[a.ate - 1]! + tamanhos[a.ate - 1]!];
      doParagrafo.push({ de, ate, ...(no.type.spec.code || (marcaDeCodigo && doc.rangeHasMark(de, ate, marcaDeCodigo)) ? { noCodigo: true as const } : {}) });
    }
    // As peças do parágrafo: a palavra não atravessa a borda de uma peça, nem a de um pedaço da nota.
    if (leitura) {
      let temPeca = false;
      no.forEach((filho, deslocamento) => {
        if (filho.isText) return;
        const de = inicio + deslocamento;
        const ate = de + filho.nodeSize;
        const peca = leitura.textoDaPeca(filho, filho.type.name === NO_DA_REFERENCIA_CRUZADA && comecaAFraseNoTexto(no, deslocamento));
        if (peca) {
          for (const _ of acharNaLinha(peca.texto, consulta, opcoes)) doParagrafo.push({ de, ate, onde: peca.onde });
          temPeca = true;
          return;
        }
        const pedacos = leitura.pedacosDaNota(filho);
        if (!pedacos) return;
        for (const p of pedacos)
          for (const a of acharNaLinha(p.texto, consulta, opcoes))
            doParagrafo.push({ de, ate, onde: "nota", naNota: p.trecho === null ? { trecho: null, peca: p.peca } : { trecho: p.trecho, de: a.de, ate: a.ate } });
        temPeca = true;
      });
      // A ordem do trabalho: as peças entram onde estão na frase (a ordenação é estável: dentro da peça, a ordem dela).
      if (temPeca) doParagrafo.sort((a, b) => a.de - b.de);
    }
    achados.push(...doParagrafo);
    return false;
  });
  return achados;
}

/**
 * Qual é a atual. `desde` é o ponto de onde se parte (o cursor, ou o fim da atual). `depois`: a primeira que começa em
 * `desde` ou depois (a busca que acabou de mudar); com `avancar`, começa estritamente depois dele (as setas). Dá a volta
 * nas pontas. `passo` é 1 (próxima) ou -1 (anterior).
 */
export function proximoAchado(achados: readonly Achado[], desde: number, passo: 1 | -1, avancar: boolean): number | null {
  if (!achados.length) return null;
  if (passo === 1) {
    const i = achados.findIndex((a) => (avancar ? a.de > desde : a.de >= desde));
    return i < 0 ? 0 : i;
  }
  for (let i = achados.length - 1; i >= 0; i--) if (achados[i]!.de < desde) return i;
  return achados.length - 1;
}

const ehMaiuscula = (l: string) => l !== l.toLocaleLowerCase("pt-BR") && l === l.toLocaleUpperCase("pt-BR");

/**
 * W36: o que entra no lugar da palavra achada, com as maiúsculas dela, como no Word quando "diferenciar maiúsculas" está
 * desligado: a palavra toda em maiúsculas (duas letras ou mais) recebe a troca toda em maiúsculas; a que começa com maiúscula
 * recebe a inicial maiúscula; a minúscula recebe a troca como foi escrita. A troca só sobe letras, nunca desce: o que a pessoa
 * escreveu com maiúscula continua.
 */
export function comAsMaiusculasDe(achado: string, por: string): string {
  const letras = [...achado].filter((l) => l.toLocaleLowerCase("pt-BR") !== l.toLocaleUpperCase("pt-BR"));
  if (!letras.length || !por) return por;
  if (letras.length > 1 && letras.every(ehMaiuscula)) return por.toLocaleUpperCase("pt-BR");
  if (!ehMaiuscula(letras[0]!)) return por;
  // A inicial: a primeira letra da troca (o que vem antes dela, uma aspa, fica).
  const i = [...por].findIndex((l) => l.toLocaleLowerCase("pt-BR") !== l.toLocaleUpperCase("pt-BR"));
  if (i < 0) return por;
  const chars = [...por];
  chars[i] = chars[i]!.toLocaleUpperCase("pt-BR");
  return chars.join("");
}

/** A troca de uma palavra achada: com as maiúsculas dela, a menos que "diferenciar maiúsculas" esteja ligado (W36). */
const trocaPara = (por: string, opcoes?: Pick<OpcoesDaBusca, "diferenciar">) => (achado: string) => (opcoes && !opcoes.diferenciar ? comAsMaiusculasDe(achado, por) : por);

/** A nota com as trocas feitas num trecho de texto dela (de trás para a frente, para as posições de antes valerem). */
function notaComAsTrocas(dados: NotaDeRodape, trocas: readonly { trecho: number; de: number; ate: number }[], por: (achado: string) => string): NotaDeRodape {
  const trechos = dados.trechos.slice();
  for (const t of [...trocas].sort((a, b) => b.de - a.de)) {
    const atual = trechos[t.trecho];
    if (!atual || !("texto" in atual) || typeof atual.texto !== "string") continue;
    trechos[t.trecho] = { ...atual, texto: atual.texto.slice(0, t.de) + por(atual.texto.slice(t.de, t.ate)) + atual.texto.slice(t.ate) };
  }
  return { ...dados, trechos };
}

/**
 * Põe `texto` no lugar de de..ate com as marcas da primeira letra que sai (R17b): o `insertText` do ProseMirror deixa de fora as
 * que não se estendem ao que se digita, e a palavra trocada saía do índice remissivo e perdia o idioma dela.
 */
function trocarPorTexto(tr: Transaction, de: number, ate: number, texto: string): Transaction {
  if (!texto) return tr.delete(de, ate);
  return tr.replaceWith(de, ate, tr.doc.type.schema.text(texto, tr.doc.resolve(de).nodeAfter?.marks));
}

/** Troca uma palavra achada por `por`: a mudança, com o cursor depois do que entrou. null se ela está numa peça que não se
 *  troca (a citação, a referência cruzada, a citação de dentro da nota). Com as `opcoes` da busca, a troca acompanha as
 *  maiúsculas da palavra achada quando "diferenciar maiúsculas" está desligado (W36); sem elas, entra como foi escrita. */
export function substituirUm(estado: EditorState, achado: Achado, por: string, opcoes?: Pick<OpcoesDaBusca, "diferenciar">): Transaction | null {
  if (!podeTrocar(achado)) return null;
  const troca = trocaPara(por, opcoes);
  if (achado.onde === "nota" && achado.naNota && achado.naNota.trecho !== null) {
    const no = estado.doc.nodeAt(achado.de);
    if (!no?.attrs.dados) return null;
    return estado.tr.setNodeMarkup(achado.de, undefined, { ...no.attrs, dados: notaComAsTrocas(no.attrs.dados as NotaDeRodape, [achado.naNota], troca) }).setMeta(CHAVE, { trocadaNaNota: true } satisfies Pedido);
  }
  const texto = troca(estado.doc.textBetween(achado.de, achado.ate));
  const tr = trocarPorTexto(estado.tr, achado.de, achado.ate, texto);
  return tr.setSelection(TextSelection.create(tr.doc, Math.min(achado.de + texto.length, tr.doc.content.size)));
}

/**
 * Troca todas as palavras achadas que podem ser trocadas, de trás para a frente (as posições de antes continuam valendo), numa
 * mudança só: o Ctrl+Z as desfaz de uma vez. Devolve a mudança (null sem nada para trocar), quantas trocas foram e quantas
 * ficaram de fora (nas citações e nas referências cruzadas); null sem achados.
 */
export function substituirTodos(
  estado: EditorState,
  consulta: string,
  opcoes: OpcoesDaBusca,
  por: string,
  leitura: LeituraDasPecas | null = leituraDoEstado(estado),
): { tr: Transaction | null; quantas: number; deFora: OsDeFora } | null {
  const achados = acharNoTexto(estado.doc, consulta, opcoes, leitura);
  if (!achados.length) return null;
  const troca = trocaPara(por, opcoes);
  const tr = estado.tr;
  let quantas = 0;
  // As trocas de cada nota vão juntas, numa mudança da nota.
  const nasNotas = new Map<number, { trecho: number; de: number; ate: number }[]>();
  for (const a of achados) if (a.onde === "nota" && a.naNota && a.naNota.trecho !== null) nasNotas.set(a.de, [...(nasNotas.get(a.de) ?? []), a.naNota]);
  const feitas = new Set<number>();
  for (let i = achados.length - 1; i >= 0; i--) {
    const a = achados[i]!;
    if (!podeTrocar(a)) continue;
    quantas++;
    if (a.onde === "nota") {
      if (feitas.has(a.de)) continue;
      feitas.add(a.de);
      const no = tr.doc.nodeAt(a.de);
      if (no?.attrs.dados) tr.setNodeMarkup(a.de, undefined, { ...no.attrs, dados: notaComAsTrocas(no.attrs.dados as NotaDeRodape, nasNotas.get(a.de) ?? [], troca) });
    } else trocarPorTexto(tr, a.de, a.ate, troca(tr.doc.textBetween(a.de, a.ate)));
  }
  return { tr: quantas ? tr : null, quantas, deFora: contarOsDeFora(achados) };
}

// ------------------------------------------------------------------------------------------------------------------
// O plugin: guarda o que se procura, as palavras achadas e a atual, e as desenha.

export interface EstadoDoLocalizar extends OpcoesDaBusca {
  consulta: string;
  achados: Achado[];
  /** O índice da atual em `achados`, ou null. */
  atual: number | null;
}

const CHAVE = new PluginKey<EstadoDoLocalizar>("localizar");
const VAZIO: EstadoDoLocalizar = { consulta: "", diferenciar: false, ignorarAcentos: false, achados: [], atual: null };

export const localizarAgora = (estado: EditorState): EstadoDoLocalizar => CHAVE.getState(estado) ?? VAZIO;

type Pedido = { consulta?: string; diferenciar?: boolean; ignorarAcentos?: boolean; atual?: number | null; partindoDe?: number; refazer?: true; trocadaNaNota?: true };

/** A leitura das peças que o editor recebeu (a extensão configurada pela tela do trabalho), ou null. */
export function leituraDoEstado(estado: EditorState): LeituraDasPecas | null {
  const plugin = CHAVE.get(estado) as (Plugin & { spec: { leitura?: LeituraDasPecas | null } }) | undefined;
  return plugin?.spec.leitura ?? null;
}

/** Diz ao texto o que se procura (e as opções). A atual passa a ser a primeira depois do cursor. Só desenho: não entra no Ctrl+Z. */
export function procurar(view: EditorView, pedido: { consulta: string } & Partial<OpcoesDaBusca>) {
  view.dispatch(view.state.tr.setMeta(CHAVE, { ...pedido, partindoDe: view.state.selection.from } satisfies Pedido).setMeta("addToHistory", false));
}

/** Leva a atual para a seguinte (`passo` 1) ou a anterior (-1), dando a volta. Devolve a nova atual. */
export function andarNosAchados(view: EditorView, passo: 1 | -1): Achado | null {
  const e = localizarAgora(view.state);
  if (!e.achados.length) return null;
  // Com uma atual, a seguinte é a do lado na lista (várias palavras podem estar na mesma peça, com as mesmas posições).
  const n = e.achados.length;
  const i = e.atual !== null ? (e.atual + passo + n) % n : proximoAchado(e.achados, view.state.selection.from, passo, false);
  if (i === null) return null;
  view.dispatch(view.state.tr.setMeta(CHAVE, { atual: i } satisfies Pedido).setMeta("addToHistory", false));
  return e.achados[i]!;
}

/** Faz da palavra `i` a atual. Devolve a palavra. */
export function irParaOAchado(view: EditorView, i: number): Achado | null {
  const e = localizarAgora(view.state);
  const a = e.achados[i];
  if (!a) return null;
  view.dispatch(view.state.tr.setMeta(CHAVE, { atual: i } satisfies Pedido).setMeta("addToHistory", false));
  return a;
}

/** Tira a busca (as palavras param de aparecer). */
export function limparABusca(view: EditorView) {
  if (!localizarAgora(view.state).consulta) return;
  view.dispatch(view.state.tr.setMeta(CHAVE, { consulta: "", atual: null } satisfies Pedido).setMeta("addToHistory", false));
}

function recalcular(doc: NoPM, e: EstadoDoLocalizar, atualAntes: Achado | null, desde: number, leitura: LeituraDasPecas | null): EstadoDoLocalizar {
  const achados = acharNoTexto(doc, e.consulta, e, leitura);
  if (!achados.length) return { ...e, achados, atual: null };
  // A atual continua sendo a mesma palavra, se ela ainda está lá; senão, a primeira depois do ponto de partida.
  const mesma = atualAntes ? achados.findIndex((a) => a.de === atualAntes.de && a.ate === atualAntes.ate) : -1;
  return { ...e, achados, atual: mesma >= 0 ? mesma : proximoAchado(achados, desde, 1, false) };
}

export const localizarNoTexto = Extension.create<{ leitura: LeituraDasPecas | null }>({
  name: "localizarNoTexto",
  addOptions() {
    return { leitura: null };
  },
  addProseMirrorPlugins() {
    const leitura = this.options.leitura;
    return [
      new Plugin<EstadoDoLocalizar>({
        key: CHAVE,
        leitura,
        state: {
          init: () => VAZIO,
          apply(tr, valor, _antes, depois) {
            const pedido = tr.getMeta(CHAVE) as Pedido | undefined;
            if (!pedido && !tr.docChanged) return valor;
            const atualAntes = valor.atual !== null ? (valor.achados[valor.atual] ?? null) : null;
            let e = valor;
            if (pedido?.refazer) return e.consulta ? recalcular(depois.doc, e, atualAntes, depois.selection.from, leitura) : valor;
            if (pedido?.trocadaNaNota) {
              // A atual foi trocada dentro de uma nota, onde todas as palavras têm o mesmo lugar no texto: a seguinte se acha
              // pela conta (R17b). O que entrou pode ter a palavra também ("casa" por "casas"): essas ficam para trás.
              if (!e.consulta || valor.atual === null) return valor;
              const achados = acharNoTexto(depois.doc, e.consulta, e, leitura);
              if (!achados.length) return { ...e, achados, atual: null };
              return { ...e, achados, atual: (valor.atual + 1 + achados.length - valor.achados.length) % achados.length };
            }
            if (pedido) {
              const { atual, partindoDe, refazer: _r, trocadaNaNota: _t, ...mudancas } = pedido;
              e = { ...valor, ...mudancas };
              // Uma troca só da atual (as setas): os achados são os mesmos.
              if (atual !== undefined && !("consulta" in mudancas) && !("diferenciar" in mudancas) && !("ignorarAcentos" in mudancas)) return { ...e, atual };
              if (!e.consulta) return { ...e, achados: [], atual: null };
              // Uma busca nova (ou outras opções): a atual é a primeira depois do cursor.
              return recalcular(depois.doc, e, null, partindoDe ?? depois.selection.from, leitura);
            }
            if (!e.consulta) return valor;
            // O texto mudou: refaz os achados; a atual é a mesma palavra, movida junto, ou a primeira depois do cursor.
            const movida = atualAntes ? { de: tr.mapping.map(atualAntes.de, 1), ate: tr.mapping.map(atualAntes.ate, -1) } : null;
            return recalcular(depois.doc, e, movida, depois.selection.from, leitura);
          },
        },
        // O texto das peças mudou (as citações ficaram prontas, a norma mudou): com uma busca aberta, ela se refaz.
        view: (view) => {
          const aoMudar = () => {
            if (!localizarAgora(view.state).consulta || view.isDestroyed) return;
            view.dispatch(view.state.tr.setMeta(CHAVE, { refazer: true } satisfies Pedido).setMeta("addToHistory", false));
          };
          for (const m of leitura?.mudancas ?? []) m.addEventListener("mudou", aoMudar);
          return { destroy: () => leitura?.mudancas?.forEach((m) => m.removeEventListener("mudou", aoMudar)) };
        },
        props: {
          decorations(estado) {
            const e = CHAVE.getState(estado);
            if (!e || !e.achados.length) return DecorationSet.empty;
            // Numa peça com várias palavras achadas, uma marca só (a da atual, se ela estiver ali).
            const marcas = new Map<string, boolean>();
            e.achados.forEach((a, i) => {
              const chave = `${a.de}:${a.ate}`;
              marcas.set(chave, (marcas.get(chave) ?? false) || i === e.atual);
            });
            return DecorationSet.create(
              estado.doc,
              [...marcas].map(([chave, atual]) => {
                const [de, ate] = chave.split(":").map(Number) as [number, number];
                const classe = { class: atual ? "achado achado-atual" : "achado" };
                // A equação em linha própria é um bloco inteiro: a marca de texto não aparece nela.
                return estado.doc.nodeAt(de)?.isBlock ? Decoration.node(de, ate, classe) : Decoration.inline(de, ate, classe);
              }),
            );
          },
        },
      }),
    ];
  },
});
