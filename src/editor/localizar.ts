// O Localizar e substituir (R6d; reforma-decisoes-visual.md, seção 7, "O que a R4b-6 acrescentou"). Aqui o motor, sem tela:
// achar as palavras no texto, dizer qual é a atual, desenhá-las (decorações) e trocar uma ou todas. A barrinha do Ctrl+F e o
// cartão do Ctrl+H (TelaDoLocalizar.tsx) só pedem coisas a ele.
//
// - Procura-se no texto dos parágrafos, títulos, listas, citações longas, legendas e células. Não se procura dentro de uma
//   citação, de uma nota de rodapé nem na Abertura (a citação é uma peça só, e a nota e a Abertura não são o texto corrido).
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

export interface OpcoesDaBusca {
  /** "Diferenciar maiúsculas e minúsculas". */
  diferenciar: boolean;
  /** "Ignorar acentos". */
  ignorarAcentos: boolean;
}

/** Uma palavra achada, em posições do documento (o fim fica de fora). */
export interface Achado {
  de: number;
  ate: number;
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

/** As palavras achadas no documento todo, na ordem. */
export function acharNoTexto(doc: NoPM, consulta: string, opcoes: OpcoesDaBusca): Achado[] {
  if (!consulta) return [];
  const achados: Achado[] = [];
  doc.descendants((no, pos) => {
    if (!no.isTextblock) return true;
    const { texto, posicoes, tamanhos } = textoDoParagrafo(no);
    const inicio = pos + 1;
    for (const a of acharNaLinha(texto, consulta, opcoes)) {
      achados.push({ de: inicio + posicoes[a.de]!, ate: inicio + posicoes[a.ate - 1]! + tamanhos[a.ate - 1]! });
    }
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

/** Troca uma palavra achada por `por`: a mudança, com o cursor depois do que entrou. */
export function substituirUm(estado: EditorState, achado: Achado, por: string): Transaction {
  const tr = estado.tr.insertText(por, achado.de, achado.ate);
  return tr.setSelection(TextSelection.create(tr.doc, Math.min(achado.de + por.length, tr.doc.content.size)));
}

/**
 * Troca todas as palavras achadas, de trás para a frente (as posições de antes continuam valendo), numa mudança só: o
 * Ctrl+Z as desfaz de uma vez. Devolve a mudança e quantas trocas foram; null sem achados.
 */
export function substituirTodos(estado: EditorState, consulta: string, opcoes: OpcoesDaBusca, por: string): { tr: Transaction; quantas: number } | null {
  const achados = acharNoTexto(estado.doc, consulta, opcoes);
  if (!achados.length) return null;
  const tr = estado.tr;
  for (let i = achados.length - 1; i >= 0; i--) tr.insertText(por, achados[i]!.de, achados[i]!.ate);
  return { tr, quantas: achados.length };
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

type Pedido = { consulta?: string; diferenciar?: boolean; ignorarAcentos?: boolean; atual?: number | null; partindoDe?: number };

/** Diz ao texto o que se procura (e as opções). A atual passa a ser a primeira depois do cursor. Só desenho: não entra no Ctrl+Z. */
export function procurar(view: EditorView, pedido: { consulta: string } & Partial<OpcoesDaBusca>) {
  view.dispatch(view.state.tr.setMeta(CHAVE, { ...pedido, partindoDe: view.state.selection.from } satisfies Pedido).setMeta("addToHistory", false));
}

/** Leva a atual para a seguinte (`passo` 1) ou a anterior (-1), dando a volta. Devolve a nova atual. */
export function andarNosAchados(view: EditorView, passo: 1 | -1): Achado | null {
  const e = localizarAgora(view.state);
  if (!e.achados.length) return null;
  const desde = e.atual === null ? view.state.selection.from : passo === 1 ? e.achados[e.atual]!.ate - 1 : e.achados[e.atual]!.de;
  const i = proximoAchado(e.achados, desde, passo, e.atual !== null);
  if (i === null) return null;
  view.dispatch(view.state.tr.setMeta(CHAVE, { atual: i } satisfies Pedido).setMeta("addToHistory", false));
  return e.achados[i]!;
}

/** Tira a busca (as palavras param de aparecer). */
export function limparABusca(view: EditorView) {
  if (!localizarAgora(view.state).consulta) return;
  view.dispatch(view.state.tr.setMeta(CHAVE, { consulta: "", atual: null } satisfies Pedido).setMeta("addToHistory", false));
}

function recalcular(doc: NoPM, e: EstadoDoLocalizar, atualAntes: Achado | null, desde: number): EstadoDoLocalizar {
  const achados = acharNoTexto(doc, e.consulta, e);
  if (!achados.length) return { ...e, achados, atual: null };
  // A atual continua sendo a mesma palavra, se ela ainda está lá; senão, a primeira depois do ponto de partida.
  const mesma = atualAntes ? achados.findIndex((a) => a.de === atualAntes.de && a.ate === atualAntes.ate) : -1;
  return { ...e, achados, atual: mesma >= 0 ? mesma : proximoAchado(achados, desde, 1, false) };
}

export const localizarNoTexto = Extension.create({
  name: "localizarNoTexto",
  addProseMirrorPlugins() {
    return [
      new Plugin<EstadoDoLocalizar>({
        key: CHAVE,
        state: {
          init: () => VAZIO,
          apply(tr, valor, _antes, depois) {
            const pedido = tr.getMeta(CHAVE) as Pedido | undefined;
            if (!pedido && !tr.docChanged) return valor;
            const atualAntes = valor.atual !== null ? (valor.achados[valor.atual] ?? null) : null;
            let e = valor;
            if (pedido) {
              const { atual, partindoDe, ...mudancas } = pedido;
              e = { ...valor, ...mudancas };
              // Uma troca só da atual (as setas): os achados são os mesmos.
              if (atual !== undefined && !("consulta" in mudancas) && !("diferenciar" in mudancas) && !("ignorarAcentos" in mudancas)) return { ...e, atual };
              if (!e.consulta) return { ...e, achados: [], atual: null };
              // Uma busca nova (ou outras opções): a atual é a primeira depois do cursor.
              return recalcular(depois.doc, e, null, partindoDe ?? depois.selection.from);
            }
            if (!e.consulta) return valor;
            // O texto mudou: refaz os achados; a atual é a mesma palavra, movida junto, ou a primeira depois do cursor.
            const movida = atualAntes ? { de: tr.mapping.map(atualAntes.de, 1), ate: tr.mapping.map(atualAntes.ate, -1) } : null;
            return recalcular(depois.doc, e, movida, depois.selection.from);
          },
        },
        props: {
          decorations(estado) {
            const e = CHAVE.getState(estado);
            if (!e || !e.achados.length) return DecorationSet.empty;
            return DecorationSet.create(
              estado.doc,
              e.achados.map((a, i) => Decoration.inline(a.de, a.ate, { class: i === e.atual ? "achado achado-atual" : "achado" })),
            );
          },
        },
      }),
    ];
  },
});
