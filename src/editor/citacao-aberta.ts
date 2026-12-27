// A citação aberta (R14g): escolhida a obra no "@" (ou no ";"), a citação espera a página ou outra obra, com o cursor antes
// do ")", até a pessoa apertar espaço, pontuar ou sair dela.
//
//   (Silva, 2019|)   →  ", 15"    →  (Silva, 2019, p. 15|)
//                    →  ";" lima  →  (Silva, 2019, p. 15; Lima, 2018|)
//                    →  espaço    →  (Silva, 2019, p. 15; Lima, 2018) |
//
// "Aberta" é só desenho. No documento, a citação é a mesma peça de sempre e o que se digita é texto comum logo depois dela:
// salvar no meio, desfazer e fechar o programa não perdem nada. O ")" sai da peça e é desenhado depois do que foi
// digitado. Quem decide é uma conta só, feita a cada mudança: se o que está entre a citação e o cursor ainda pode ser uma
// página ou a busca de outra obra, ela continua aberta; senão, fecha, e o que já era página entra nela. Por isso as setas,
// o clique fora, o Enter e qualquer letra fecham sem precisar de uma regra para cada um.
//
// A página entra numa mudança à parte (`closeHistory`), como a que se digita depois da citação fechada
// (localizador-digitado.ts): o Ctrl+Z desfaz só ela e devolve o que foi escrito.

import { Extension } from "@tiptap/core";
import { closeHistory, isHistoryTransaction } from "@tiptap/pm/history";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Citacao } from "../documento/modelo";
import { NO_DA_CITACAO } from "../documento/tiptap";
import { comLocalizadorNaUltima, localizadorNoComeco, podeVirarLocalizador, ultimaObraSemLocalizador } from "../citacoes/leve";
import { CLASSE_DO_FIM } from "./aviso-da-citacao";

/** O trecho da citação aberta: onde ela está e até onde vai o que foi digitado (é onde o cursor está). */
export interface TrechoAberto {
  pos: number;
  ate: number;
}

interface EstadoDoPlugin {
  aberta: TrechoAberto | null;
  /** O que foi digitado acabou de se fechar: se começa por uma página, ela entra na citação. */
  juntar: TrechoAberto | null;
  /** A citação acabou de entrar ou de ganhar uma parte. */
  mudou?: boolean;
}

const FECHADA: EstadoDoPlugin = { aberta: null, juntar: null };
const CHAVE = new PluginKey<EstadoDoPlugin>("citacaoAberta");
/** A mudança que pôs a página: depois dela, o grupo do Ctrl+Z fecha. */
const JUNTOU = "apudPaginaNaCitacaoAberta";

/** O que a tela mostra embaixo da citação aberta. */
export interface EstadoDaCitacaoAberta extends TrechoAberto {
  view: EditorView;
  /** Sobe a cada citação que se abre (e não a cada tecla): o leitor de tela a anuncia uma vez. */
  vez: number;
  aceitaPagina: boolean;
  aceitaOutraObra: boolean;
  /** Já veio o ";": a lista de obras está no lugar da dica. */
  escolhendoObra: boolean;
}

/** Liga a citação aberta à tela (a dica) e às obras (a lista do ";"). O texto e a janela da nota usam o mesmo. */
export class ControleDaCitacaoAberta {
  estado: EstadoDaCitacaoAberta | null = null;
  /** Há outra obra para juntar a esta citação? Com `busca`, uma que combine com o que foi digitado depois do ";". */
  haOutraObra: (c: Citacao, busca: string) => boolean = () => false;
  /** O que a norma põe antes da página ("p."): aparece assim que o número é digitado. */
  rotuloDaPagina: (valor: string) => string = () => "";
  private ouvintes = new Set<() => void>();
  private vezes = 0;

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  mostrar(e: Omit<EstadoDaCitacaoAberta, "vez">) {
    const mesma = this.estado?.view === e.view && this.estado.pos === e.pos;
    this.estado = { ...e, vez: mesma ? this.estado!.vez : ++this.vezes };
    this.ouvintes.forEach((f) => f());
  }
  /** Só quem mostrou esconde: a citação que fecha no texto não apaga a dica da que está aberta na nota. */
  esconder(view: EditorView) {
    if (this.estado?.view !== view) return;
    this.estado = null;
    this.ouvintes.forEach((f) => f());
  }
}

/** A citação aberta agora, ou null. */
export const citacaoAberta = (state: EditorState): TrechoAberto | null => CHAVE.getState(state)?.aberta ?? null;

/** A última mudança pôs a citação, a página ou a outra obra: a chamada é refeita na hora, sem a pausa de quem digita. */
export const acabouDeMudar = (state: EditorState): boolean => !!CHAVE.getState(state)?.mudou;

/** Marca a mudança que pôs (ou aumentou) a citação em `pos`: com o cursor logo depois dela, ela fica aberta. É um passo só do Ctrl+Z. */
export const abrirACitacao = (tr: Transaction, pos: number): Transaction => closeHistory(tr.setMeta(CHAVE, { abrir: pos }));

/** Fecha a citação aberta: o que já era página entra nela. Devolve se havia uma aberta. */
export function fecharACitacao(view: EditorView): boolean {
  if (view.isDestroyed || !citacaoAberta(view.state)) return false;
  view.dispatch(view.state.tr.setMeta(CHAVE, { fechar: true }));
  return true;
}

function citacaoEm(doc: NoPM, pos: number): Citacao | null {
  const no = pos >= 0 && pos < doc.content.size ? doc.nodeAt(pos) : null;
  return no?.type.name === NO_DA_CITACAO ? ((no.attrs.dados as Citacao | null) ?? null) : null;
}

const escritoEm = (doc: NoPM, t: TrechoAberto) => doc.textBetween(t.pos + 1, t.ate, undefined, "￼");

/** A mudança que põe a página digitada na citação e a tira do texto, ou null se o que foi digitado não começa por uma. */
export function paginaNaCitacao(state: EditorState, t: TrechoAberto): Transaction | null {
  const citacao = citacaoEm(state.doc, t.pos);
  const achado = citacao && t.ate > t.pos + 1 ? localizadorNoComeco(escritoEm(state.doc, t)) : null;
  const nova = achado && comLocalizadorNaUltima(citacao!, achado.localizador);
  if (!nova) return null;
  const de = t.pos + 1;
  const tr = state.tr.delete(de, de + achado.tamanho).setNodeMarkup(t.pos, undefined, { dados: nova });
  // O clique na própria citação a deixou selecionada: continua.
  if (state.selection instanceof NodeSelection && state.selection.from === t.pos) tr.setSelection(NodeSelection.create(tr.doc, t.pos));
  return closeHistory(tr.setMeta(JUNTOU, true));
}

/** O estado depois de uma mudança: aberta, fechada, e se há página para juntar. */
function depoisDe(tr: Transaction, antes: EstadoDoPlugin, state: EditorState, controle: ControleDaCitacaoAberta): EstadoDoPlugin {
  const pedido = tr.getMeta(CHAVE) as { abrir?: number; fechar?: true } | undefined;
  if (pedido?.abrir !== undefined) {
    const t = { pos: pedido.abrir, ate: pedido.abrir + 1 };
    const c = citacaoEm(tr.doc, t.pos);
    const podeAbrir = !!c && c.tipo !== "sem-referencia" && tr.selection instanceof TextSelection && tr.selection.empty && tr.selection.from === t.ate;
    return podeAbrir ? { aberta: t, juntar: null } : FECHADA;
  }
  if (!antes.aberta) return FECHADA;
  const t: TrechoAberto = { pos: tr.mapping.map(antes.aberta.pos, 1), ate: tr.mapping.map(antes.aberta.ate, 1) };
  const citacao = citacaoEm(tr.doc, t.pos);
  if (!citacao || t.ate < t.pos + 1) return FECHADA;
  const andando = isHistoryTransaction(tr);
  // O Ctrl+Z não junta nada: ele devolve o que foi escrito.
  const fechou: EstadoDoPlugin = andando ? FECHADA : { aberta: null, juntar: t };
  const { selection } = tr;
  if (pedido?.fechar || !(selection instanceof TextSelection) || !selection.empty || selection.from !== t.ate) return fechou;
  if (!state.doc.resolve(t.pos).sameParent(state.doc.resolve(t.ate))) return fechou;
  const escrito = escritoEm(tr.doc, t);
  const outra = (busca: string) => citacao.tipo === "parenteses" && !/^\s/.test(busca) && controle.haOutraObra(citacao, busca);
  if (!escrito || (podeVirarLocalizador(escrito) && ultimaObraSemLocalizador(citacao))) return { aberta: t, juntar: null };
  if (escrito.startsWith(";")) return outra(escrito.slice(1)) ? { aberta: t, juntar: null } : fechou;
  // ", 15;": a página entra e a citação continua aberta, já pedindo a outra obra.
  if (!andando && escrito.endsWith(";") && localizadorNoComeco(escrito)?.tamanho === escrito.length - 1 && outra("")) return { aberta: t, juntar: t };
  return fechou;
}

// ---------------------------------------------------------------------------
// O desenho: o ")" que sai da peça e vai para depois do que foi digitado

/** O ")" de cada peça aberta, guardado por quem a desenha (extensoes.ts). */
const FECHOS = new WeakMap<Element, Node | null>();

/** Tira da peça desenhada o ")" (ou o "]") do fim e o guarda. Com ele num sobrescrito, a cópia também fica no sobrescrito. */
export function tirarOFecho(dom: HTMLElement): void {
  FECHOS.set(dom, null);
  let no: Node | null = dom;
  const pais: Element[] = [];
  while (no?.lastChild) {
    no = no.lastChild;
    if (no instanceof Element) pais.push(no);
  }
  const texto = no?.nodeType === 3 ? (no as Text) : null;
  if (!texto || !/[)\]]$/.test(texto.data)) return;
  let fecho: Node = document.createTextNode(texto.data.slice(-1));
  texto.data = texto.data.slice(0, -1);
  for (const pai of pais.reverse()) {
    const copia = pai.cloneNode(false);
    copia.appendChild(fecho);
    fecho = copia;
  }
  FECHOS.set(dom, fecho);
}

/** Põe o ")" guardado depois do que foi digitado. Chamado quando o texto muda e quando a peça se redesenha sozinha. */
export function porOFecho(view: EditorView): void {
  const t = view.isDestroyed ? null : citacaoAberta(view.state);
  const fim = t && view.dom.querySelector(`.${CLASSE_DO_FIM}`);
  const peca = t && view.nodeDOM(t.pos);
  if (!fim || !(peca instanceof Element)) return;
  const fecho = FECHOS.get(peca) ?? null;
  if ((fim.textContent ?? "") === (fecho?.textContent ?? "")) return;
  fim.replaceChildren(...(fecho ? [fecho.cloneNode(true)] : []));
}

/** A peça está aberta? Lido das decorações que o ProseMirror entrega ao desenho dela. */
export const desenhadaAberta = (decoracoes: readonly Decoration[]): boolean => decoracoes.some((d) => (d.spec as { citacaoAberta?: true }).citacaoAberta);

function desenhar(state: EditorState, controle: ControleDaCitacaoAberta): DecorationSet | null {
  const t = citacaoAberta(state);
  if (!t) return null;
  const marcas = [
    Decoration.node(t.pos, t.pos + 1, {}, { citacaoAberta: true }),
    Decoration.widget(
      t.ate,
      () => {
        const fim = document.createElement("span");
        fim.className = CLASSE_DO_FIM;
        fim.setAttribute("aria-hidden", "true");
        return fim;
      },
      { side: 1, key: CLASSE_DO_FIM, marks: [], ignoreSelection: true },
    ),
  ];
  const de = t.pos + 1;
  if (t.ate > de) {
    const escrito = escritoEm(state.doc, t);
    marcas.push(Decoration.inline(de, t.ate, { class: "citacao-aberta__digitado" }));
    if (escrito.startsWith(";")) marcas.push(Decoration.inline(de, de + 1, { class: "citacao-aberta__sinal" }));
    // A página sozinha aparece como vai sair: ", 15" é ", p. 15". Só desenho.
    const pagina = escrito.match(/^(,\s?)(\d+(?:[-–]\d+)?)[-–]?$/);
    const rotulo = pagina ? controle.rotuloDaPagina(pagina[2]) : "";
    if (pagina && rotulo) {
      marcas.push(
        Decoration.widget(
          de + pagina[1].length,
          () => {
            const el = document.createElement("span");
            el.className = "citacao-aberta__digitado";
            el.setAttribute("aria-hidden", "true");
            el.textContent = `${/\s$/.test(pagina[1]) ? "" : " "}${rotulo} `;
            return el;
          },
          { side: -1, key: `rotulo-${rotulo}-${pagina[1].length}`, marks: [], ignoreSelection: true },
        ),
      );
    }
  }
  return DecorationSet.create(state.doc, marcas);
}

/** `listaAberta`: a lista de obras do ";" está à mostra (o Esc e o Enter são dela). */
export function citacaoQueFicaAberta(controle: ControleDaCitacaoAberta, listaAberta: () => boolean) {
  return Extension.create({
    name: "citacaoQueFicaAberta",
    // Antes da lista do ";" (1100), que pergunta se a citação está aberta para abrir sem esperar uma letra.
    priority: 1200,
    addProseMirrorPlugins() {
      return [
        new Plugin<EstadoDoPlugin>({
          key: CHAVE,
          state: {
            init: () => FECHADA,
            apply: (tr, valor, _antes, state) => {
              const mudou = !!tr.getMeta(JUNTOU) || (tr.getMeta(CHAVE) as { abrir?: number } | undefined)?.abrir !== undefined;
              // O que veio junto (a página que entra depois do espaço) é a mesma mudança.
              return { ...depoisDe(tr, valor, state, controle), mudou: mudou || (!!tr.getMeta("appendedTransaction") && !!valor.mudou) };
            },
          },
          appendTransaction(transacoes, _antes, state) {
            const juntar = CHAVE.getState(state)?.juntar;
            const pagina = juntar ? paginaNaCitacao(state, juntar) : null;
            if (pagina) return pagina;
            // O que vier depois de citar, ou de a página entrar, é outro passo do Ctrl+Z.
            const fechaOGrupo = transacoes.some((tr) => tr.getMeta(JUNTOU) || (tr.getMeta(CHAVE) as { abrir?: number } | undefined)?.abrir !== undefined);
            return fechaOGrupo ? closeHistory(state.tr) : null;
          },
          props: {
            decorations: (state) => desenhar(state, controle),
            handleKeyDown(view, ev) {
              const t = citacaoAberta(view.state);
              if (!t) return false;
              if (ev.key === "Escape") {
                const escolhendo = escritoEm(view.state.doc, t).startsWith(";");
                fecharACitacao(view);
                // Com a lista ainda à mostra (a busca já tinha letras), o Esc segue para ela, que se fecha.
                return escolhendo && !listaAberta();
              }
              // A página entra antes de o Enter (ou o Tab) fazer o de sempre.
              if ((ev.key === "Enter" || ev.key === "Tab") && !listaAberta()) fecharACitacao(view);
              return false;
            },
            handleDOMEvents: {
              // Outra janela, um botão da barra, um campo: a citação fecha. Quem não tira o foco do texto (a lista, a dica) não a fecha.
              blur: (view) => {
                fecharACitacao(view);
                return false;
              },
            },
          },
          view: () => ({
            update(view, anterior) {
              const t = citacaoAberta(view.state);
              if (!t) {
                if (citacaoAberta(anterior)) controle.esconder(view);
                return;
              }
              porOFecho(view);
              const c = citacaoEm(view.state.doc, t.pos)!;
              controle.mostrar({
                view,
                ...t,
                aceitaPagina: ultimaObraSemLocalizador(c),
                aceitaOutraObra: c.tipo === "parenteses" && controle.haOutraObra(c, ""),
                escolhendoObra: escritoEm(view.state.doc, t).startsWith(";"),
              });
            },
            destroy: () => {
              // A janela da nota fechou com a citação aberta: a dica dela sai junto.
              if (controle.estado?.view.isDestroyed) controle.esconder(controle.estado.view);
            },
          }),
        }),
      ];
    },
  });
}
