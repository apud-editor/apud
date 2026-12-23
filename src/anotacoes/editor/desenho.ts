// O que a página desenha em volta do texto (R15c), sem que nada disso entre nele: a linha embaixo de cada trecho (de onde ele é, a
// página, "Comentar" e "também em…"), as dicas das linhas vazias e a lista que abre com a "/" ou o "@".
//
// São decorações do ProseMirror. A linha de cada citação tem uma chave com tudo o que ela diz: enquanto isso não muda, o desenho
// dela não se refaz, e uma página grande continua leve.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { iconeEmHtml } from "../../pecas/icone-em-html";
import { blocosDeCima } from "./codigos";
import { blocoDoCursor } from "./comandos";
import { doHistorico } from "./historico";

/** O que a linha de uma citação diz. */
export interface LinhaDaCitacao {
  /** "CNDH, 2024": na página de um trabalho, ou quando o trecho é de outra obra. */
  obra: string | null;
  /** "p. 31", "cap. 3", ou nada. */
  pagina: string;
  /** Falta dizer de que obra é: a pergunta aparece no lugar. */
  perguntaAObra: boolean;
  /** "também em " e o que leva lá. */
  tambemEm: string | null;
  comentada: boolean;
  /** "CNDH (2019)": o trecho é de outra obra, que a lida transcreve (R15d). */
  original: string | null;
  /** Na coluna do editor de trabalhos: o "Usar no texto", o "No texto" ou o botão apagado. Nulo onde não se usa. */
  usar: "pode" | "ja-esta" | "sem-a-obra" | null;
}

export interface OpcoesDoDesenho {
  linhaDaCitacao: (no: NoPM) => LinhaDaCitacao;
  /** A dica da linha em que se continua a escrever. */
  dica: string;
  /** Clicaram na obra ou na página. */
  aoEditar: (codigo: string) => void;
  aoComentar: (codigo: string) => void;
  aoIrAosTrabalhos: (codigo: string, botao: HTMLElement) => void;
  /** Clicaram em "de CNDH (2019)". */
  aoEditarAOriginal: (codigo: string) => void;
  /** Só na coluna do editor de trabalhos (R15d). */
  usar?: {
    aoUsar: (codigo: string) => void;
    /** Com o mouse ou o foco no botão, o texto do trabalho mostra onde o trecho vai cair. Nulo: saiu dele. */
    aoApontar: (codigo: string | null) => void;
    /** O botão foi apertado, antes do clique. */
    aoApertar: (e: MouseEvent) => void;
  };
  /** O lugar onde a linha se edita, enquanto está aberta. Nulo quando fecha. */
  lugarDaEdicao: (lugar: { codigo: string; el: HTMLElement } | null) => void;
  /** O "@" abre a lista das anotações: só na página de um trabalho. */
  comArroba: boolean;
}

/** O que foi digitado depois da "/" ou do "@", e onde. */
export interface Gatilho {
  tipo: "/" | "@";
  de: number;
  ate: number;
  busca: string;
}

interface EstadoDoDesenho {
  editando: string | null;
  gatilho: Gatilho | null;
  /** O Esc fechou a lista: ela não abre de novo enquanto o cursor estiver nesta linha. */
  calado: boolean;
  /** A anotação que acabou de chegar, ou que a busca achou. */
  realce: string | null;
  desenho: DecorationSet;
}

export const DESENHO = new PluginKey<EstadoDoDesenho>("desenhoDaPagina");
type Pedido = { editando?: string | null; calar?: boolean; refazer?: boolean; realce?: string | null };

const pedir = (view: EditorView, p: Pedido) => view.dispatch(view.state.tr.setMeta(DESENHO, p).setMeta("addToHistory", false));
/** Abre (ou fecha, com nulo) a edição da linha de uma citação. */
export const editarALinha = (view: EditorView, codigo: string | null) => pedir(view, { editando: codigo });
export const calarALista = (view: EditorView) => pedir(view, { calar: true });
/** Algo de fora do texto mudou (o nome de uma obra, os trabalhos em que uma anotação aparece). */
export const refazerODesenho = (view: EditorView) => pedir(view, { refazer: true });
/** Um contorno que some sozinho mostra a anotação que chegou. O tempo é o da animação `an-chegou`, em anotacoes.css. */
export function realcar(view: EditorView, codigo: string) {
  pedir(view, { realce: codigo });
  setTimeout(() => {
    if (!view.isDestroyed && desenhoDe(view.state)?.realce === codigo) pedir(view, { realce: null });
  }, 2000);
}
export const desenhoDe = (estado: EditorState) => DESENHO.getState(estado);

const DICAS: Record<string, string> = { titulo: "Título", subtitulo: "Subtítulo", item: "Lista", "item-numerado": "Lista", tarefa: "Tarefa" };

function acharOGatilho(estado: EditorState, comArroba: boolean): Gatilho | null {
  const { $from, empty } = estado.selection;
  const b = blocoDoCursor(estado);
  if (!empty || b?.no.type.name !== "linha" || b.no.attrs.anotacao) return null;
  const antes = $from.parent.textBetween(0, $from.parentOffset, undefined, "\n");
  const barra = /^\/([^/\s][^/]*)?$/.exec(antes);
  if (barra && $from.parentOffset === $from.parent.content.size) return { tipo: "/", de: b.pos + 1, ate: $from.pos, busca: barra[1] ?? "" };
  // O "@" vale no começo ou depois de um espaço: um endereço de e-mail não abre a lista.
  const arroba = comArroba ? /(?:^|[\s(])@([^@\n]*)$/.exec(antes) : null;
  if (arroba) return { tipo: "@", de: $from.pos - arroba[1].length - 1, ate: $from.pos, busca: arroba[1] };
  return null;
}

const botao = (classe: string, texto: string, aoClicar: (el: HTMLButtonElement) => void) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = classe;
  b.textContent = texto;
  // O texto não perde o cursor antes de o clique decidir para onde ele vai.
  b.addEventListener("mousedown", (e) => e.preventDefault());
  b.addEventListener("click", () => aoClicar(b));
  return b;
};

/** O trecho já está no trabalho: só diz. Usar de novo fica no menu da alça. */
function noTexto(): HTMLElement {
  const el = document.createElement("span");
  el.className = "an-marca__no-texto";
  el.innerHTML = `${iconeEmHtml("marcado")}<span>No texto</span>`;
  return el;
}

function botaoDeUsar(codigo: string, pode: boolean, { aoUsar, aoApontar, aoApertar }: NonNullable<OpcoesDoDesenho["usar"]>): HTMLElement {
  const b = botao("an-marca__usar", "", () => pode && aoUsar(codigo));
  b.innerHTML = `${iconeEmHtml("usar-no-texto")}<span>Usar no texto</span>`;
  b.setAttribute("aria-label", "Usar no texto");
  if (!pode) {
    b.setAttribute("aria-disabled", "true");
    b.dataset.dica = "Esta obra não está mais na Biblioteca";
    return b;
  }
  b.addEventListener("mousedown", aoApertar);
  for (const e of ["mouseenter", "focus"]) b.addEventListener(e, () => aoApontar(codigo));
  for (const e of ["mouseleave", "blur"]) b.addEventListener(e, () => aoApontar(null));
  return b;
}

export function criarODesenho(opcoes: OpcoesDoDesenho) {
  const linhaDaCitacao = (codigo: string, l: LinhaDaCitacao) => (): HTMLElement => {
    const linha = document.createElement("div");
    linha.className = "an-marca";
    linha.contentEditable = "false";
    if (l.perguntaAObra) linha.append(botao("an-marca__falta", "De que obra?", () => opcoes.aoEditar(codigo)));
    else if (l.obra) {
      const b = botao("an-marca__citacao", l.pagina ? `${l.obra}, ${l.pagina}` : l.obra, () => opcoes.aoEditar(codigo));
      b.setAttribute("aria-label", `${b.textContent}: mudar a obra e a página`);
      linha.append(b);
    }
    if (!l.pagina && !l.perguntaAObra) linha.append(botao("an-marca__falta", "Página", () => opcoes.aoEditar(codigo)));
    else if (l.pagina && (!l.obra || l.perguntaAObra)) {
      const b = botao("an-marca__pagina", l.pagina, () => opcoes.aoEditar(codigo));
      b.setAttribute("aria-label", `${l.pagina}: mudar a página`);
      linha.append(b);
    }
    if (l.original) {
      const b = botao("an-marca__original", "", () => opcoes.aoEditarAOriginal(codigo));
      const nome = document.createElement("b");
      nome.textContent = l.original;
      b.append("de ", nome);
      b.setAttribute("aria-label", `O trecho é de ${l.original}: mudar`);
      linha.append(b);
    }
    if (l.tambemEm) {
      const tambem = document.createElement("span");
      tambem.className = "an-marca__tambem";
      tambem.append("também em ", botao("an-marca__trabalho", l.tambemEm, (el) => opcoes.aoIrAosTrabalhos(codigo, el)));
      linha.append(tambem);
    }
    if (!l.comentada) {
      const b = botao("an-marca__comentar", "", () => opcoes.aoComentar(codigo));
      b.innerHTML = `${iconeEmHtml("comentario")}<span>Comentar</span>`;
      linha.append(b);
    }
    if (l.usar && opcoes.usar) linha.append(l.usar === "ja-esta" ? noTexto() : botaoDeUsar(codigo, l.usar === "pode", opcoes.usar));
    return linha;
  };

  const desenhar = (estado: EditorState, editando: string | null, realce: string | null): DecorationSet => {
    const marcas: Decoration[] = [];
    const blocos = blocosDeCima(estado.doc);
    const cursor = estado.selection.empty ? blocoDoCursor(estado) : null;
    blocos.forEach(({ no, pos }, i) => {
      if (realce && no.attrs.codigo === realce) marcas.push(Decoration.node(pos, pos + no.nodeSize, { "data-chegou": "" }));
      if (no.type.name === "linha") {
        const { tipo } = no.attrs as { tipo: string };
        const ultimo = i === blocos.length - 1;
        if (no.content.size) return;
        const comCursor = cursor?.pos === pos;
        const comDica = tipo !== "texto" || ultimo || comCursor;
        marcas.push(Decoration.node(pos, pos + no.nodeSize, { "data-vazia": comCursor ? "com o cursor" : "", ...(comDica ? { "data-dica-da-linha": tipo === "texto" ? opcoes.dica : (DICAS[tipo] ?? "") } : {}) }));
        return;
      }
      if (no.type.name !== "citacao") return;
      const codigo = no.attrs.codigo as string;
      const depoisDoTrecho = pos + 1 + no.child(0).nodeSize;
      const l = opcoes.linhaDaCitacao(no);
      const comum = { side: -1, ignoreSelection: true, stopEvent: () => true };
      if (editando === codigo) {
        marcas.push(
          Decoration.widget(
            depoisDoTrecho,
            () => {
              const el = document.createElement("div");
              el.className = "an-marca an-marca--edicao";
              el.contentEditable = "false";
              opcoes.lugarDaEdicao({ codigo, el });
              return el;
            },
            { ...comum, key: `editar ${codigo}`, destroy: () => opcoes.lugarDaEdicao(null) },
          ),
        );
      } else marcas.push(Decoration.widget(depoisDoTrecho, linhaDaCitacao(codigo, l), { ...comum, key: `${codigo} ${JSON.stringify(l)}` }));
      if (!no.child(0).content.size) marcas.push(Decoration.node(pos + 1, depoisDoTrecho, { "data-dica-da-linha": "Cole ou escreva o trecho" }));
      if (no.childCount > 1 && !no.child(1).content.size) marcas.push(Decoration.node(depoisDoTrecho, depoisDoTrecho + 2, { "data-dica-da-linha": "Comentário" }));
    });
    return DecorationSet.create(estado.doc, marcas);
  };

  return Extension.create({
    name: "desenhoDaPagina",
    addProseMirrorPlugins() {
      return [
        new Plugin<EstadoDoDesenho>({
          key: DESENHO,
          state: {
            init: (_, estado) => ({ editando: null, gatilho: null, calado: false, realce: null, desenho: desenhar(estado, null, null) }),
            apply(tr, antes, _era, estado) {
              const p = tr.getMeta(DESENHO) as Pedido | undefined;
              if (!p && !tr.docChanged && !tr.selectionSet) return antes;
              const editando = p?.editando !== undefined ? p.editando : antes.editando;
              const realce = p?.realce !== undefined ? p.realce : antes.realce;
              const gatilho = acharOGatilho(estado, opcoes.comArroba);
              // Um Ctrl+Z que traz o "@" de volta desfaz o que se escolheu: a lista não abre de novo por cima.
              const calado = !!gatilho && (!!p?.calar || antes.calado || !!doHistorico(tr));
              return { editando, gatilho: calado ? null : gatilho, calado, realce, desenho: desenhar(estado, editando, realce) };
            },
          },
          props: { decorations: (estado) => DESENHO.getState(estado)?.desenho },
        }),
      ];
    },
  });
}
