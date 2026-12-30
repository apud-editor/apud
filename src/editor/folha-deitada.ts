// O desenho da página deitada (R26a): a folha atrás dos blocos dela, o nome em cima e o "Pôr em pé". O que é dela e o que muda no
// texto é pagina-deitada.ts; as cores e as medidas, src/estilo/folha-deitada.css.
//
// Os blocos continuam no texto, um embaixo do outro. A folha é uma peça solta, antes do primeiro deles, que vai de baixo do nome
// até o fim do último: o CSS a prende nos dois (`anchor-name`), e ela acompanha o que se escreve sem conta nenhuma aqui.

import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { iconeEmHtml } from "../pecas/icone-em-html";
import { despacharComoPasso } from "./historico-unico";
import { DICA_DA_FOLHA_VAZIA } from "./fluidez";
import { escreverNoFimDaFolha, folhasDoTexto, folhaVazia, NOME_DE_POR_EM_PE, porEmPe } from "./pagina-deitada";

interface Desenho {
  /** Quantas páginas cada folha ocupou na última montagem da Prévia, na ordem delas. Vazio sem montagem. */
  paginas: readonly number[];
  desenho: DecorationSet;
}

const CHAVE = new PluginKey<Desenho>("folhaDeitada");

/** "Página deitada" ou, com mais de uma, "Página deitada · 3 páginas". */
export const nomeDaFolha = (paginas: number | undefined): string => `Página deitada${paginas && paginas > 1 ? ` · ${paginas} páginas` : ""}`;

/** A peça de uma folha: o papel e, em cima dele, a linha do nome. */
function peca(ordem: number, nome: string) {
  return (view: EditorView, getPos: () => number | undefined): HTMLElement => {
    const el = document.createElement("div");
    el.className = "folha-deitada";
    el.contentEditable = "false";
    el.dataset.folha = String(ordem);
    el.style.setProperty("anchor-name", `--folha-${ordem}`);
    const papel = document.createElement("div");
    papel.className = "folha-deitada__papel";
    papel.style.setProperty("top", `calc(anchor(--folha-${ordem} bottom) + var(--esp-8))`);
    papel.style.setProperty("bottom", `calc(anchor(--folha-${ordem}-fim bottom) - var(--esp-20))`);
    const linha = document.createElement("div");
    linha.className = "folha-deitada__linha";
    const rotulo = document.createElement("span");
    rotulo.className = "folha-deitada__nome";
    rotulo.innerHTML = iconeEmHtml("pagina-deitada", 18);
    rotulo.append(nome);
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "folha-deitada__por-em-pe";
    botao.textContent = NOME_DE_POR_EM_PE;
    // O cursor não sai de onde está.
    botao.addEventListener("mousedown", (ev) => ev.preventDefault());
    botao.addEventListener("click", () => {
      const pos = getPos();
      if (pos === undefined || !view.editable) return;
      const tr = porEmPe(view.state, view.state.doc.resolve(pos).index(0));
      if (tr) despacharComoPasso(view, tr);
      view.focus();
    });
    linha.append(rotulo, botao);
    el.append(papel, linha);
    return el;
  };
}

function desenhar(estado: EditorState, paginas: readonly number[]): DecorationSet {
  const { doc } = estado;
  const folhas = folhasDoTexto(doc);
  if (!folhas.length) return DecorationSet.empty;
  // Uma folha entrou ou saiu depois da montagem: a conta não diz mais de quem é cada número.
  const contas = paginas.length === folhas.length ? paginas : [];
  const saida: Decoration[] = [];
  folhas.forEach((f, ordem) => {
    const nome = nomeDaFolha(contas[ordem]);
    saida.push(
      Decoration.widget(f.de, peca(ordem, nome), {
        // Antes da linha "Página nova", que também mora antes do bloco.
        side: -2,
        key: `folha-deitada-${ordem}-${nome}`,
        ignoreSelection: true,
        stopEvent: (ev) => ev.target instanceof Element && !!ev.target.closest("button"),
      }),
    );
    let pos = f.de;
    const vazia = folhaVazia(doc, f);
    const curta = f.primeiro === f.ultimo && doc.child(f.primeiro).isTextblock;
    for (let i = f.primeiro; i <= f.ultimo; i++) {
      const fim = pos + doc.child(i).nodeSize;
      const ultimo = i === f.ultimo;
      saida.push(
        Decoration.node(pos, fim, {
          class: `na-folha${ultimo ? " folha-ultima" : ""}${curta ? " folha-curta" : ""}${vazia ? " is-empty" : ""}`,
          ...(ultimo ? { style: `--ancora-da-folha: --folha-${ordem}-fim` } : {}),
          // A dica da folha vazia fica também com o cursor noutro lugar.
          ...(vazia ? { "data-placeholder": DICA_DA_FOLHA_VAZIA } : {}),
        }),
      );
      pos = fim;
    }
  });
  return DecorationSet.create(doc, saida);
}

/** A última montagem da Prévia contou as páginas de cada folha. */
export function contarAsPaginas(view: EditorView, paginas: readonly number[]): void {
  const antes = CHAVE.getState(view.state)?.paginas;
  if (!antes || (antes.length === paginas.length && antes.every((n, i) => n === paginas[i]))) return;
  view.dispatch(view.state.tr.setMeta(CHAVE, paginas).setMeta("addToHistory", false));
}

/** A folha que está neste ponto da tela: o papel dela ou a linha do nome. */
function folhaNoPonto(view: EditorView, x: number, y: number): HTMLElement | null {
  for (const el of Array.from(view.dom.querySelectorAll<HTMLElement>(":scope > .folha-deitada"))) {
    const papel = el.querySelector(".folha-deitada__papel")!.getBoundingClientRect();
    if (x >= papel.left && x <= papel.right && y >= el.getBoundingClientRect().top && y <= papel.bottom) return el;
  }
  return null;
}

/** "Pôr em pé" aparece com o mouse em cima da folha dele. */
function marcarOMouse(view: EditorView, folha: HTMLElement | null) {
  for (const el of Array.from(view.dom.querySelectorAll<HTMLElement>(":scope > .folha-deitada[data-mouse]"))) if (el !== folha) delete el.dataset.mouse;
  if (folha) folha.dataset.mouse = "";
}

function desenhoDaFolhaDeitada(): Plugin<Desenho> {
  return new Plugin<Desenho>({
    key: CHAVE,
    state: {
      init: (_config, estado) => ({ paginas: [], desenho: desenhar(estado, []) }),
      apply(tr, antes, _velho, estado) {
        const paginas = (tr.getMeta(CHAVE) as readonly number[] | undefined) ?? antes.paginas;
        if (!tr.docChanged && paginas === antes.paginas) return antes;
        return { paginas, desenho: desenhar(estado, paginas) };
      },
    },
    props: {
      decorations: (estado) => CHAVE.getState(estado)?.desenho,
      handleDOMEvents: {
        mousemove: (view, ev) => {
          marcarOMouse(view, folhaNoPonto(view, ev.clientX, ev.clientY));
          return false;
        },
        mouseleave: (view) => {
          marcarOMouse(view, null);
          return false;
        },
        // O clique no papel embaixo de uma tabela (ou de outro bloco em que não se escreve): entra um parágrafo ali, na folha.
        mousedown: (view, ev) => {
          if (ev.button !== 0 || ev.shiftKey || ev.target !== view.dom || !view.editable) return false;
          const el = folhaNoPonto(view, ev.clientX, ev.clientY);
          const f = el && folhasDoTexto(view.state.doc)[Number(el.dataset.folha)];
          if (!f || view.state.doc.child(f.ultimo).isTextblock) return false;
          const ultimo = view.nodeDOM(view.state.doc.resolve(f.ate).posAtIndex(f.ultimo, 0)) as HTMLElement | null;
          if (!ultimo?.getBoundingClientRect || ev.clientY < ultimo.getBoundingClientRect().bottom) return false;
          ev.preventDefault();
          despacharComoPasso(view, escreverNoFimDaFolha(view.state, f));
          view.focus();
          return true;
        },
      },
    },
  });
}

export const DesenhoDaFolhaDeitada = Extension.create({
  name: "desenhoDaFolhaDeitada",
  addProseMirrorPlugins: () => [desenhoDaFolhaDeitada()],
});
