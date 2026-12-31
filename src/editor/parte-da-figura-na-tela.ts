// Uma parte da figura na tela (R26b): a imagem, com o clique que a seleciona e o arrastar que muda a ordem, e a legenda, que
// se escreve como o título da figura. A letra é do modelo e quem a desenha é titulos.ts, como o número da figura.
//
// O arrastar é feito à mão, com o mouse, como o dos blocos (arrastar.ts), com a mesma cópia e a mesma marca de onde cai.

import { Node, type Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { NO_DA_PARTE_DA_FIGURA } from "../documento/tiptap";
import { codigoNaCopia, idNaCopia } from "./copia-do-apud";
import { deslizar, esconderAteOPouso, levantarCopia, medirAntes, type Copia } from "./copia-do-arrasto";
import { imagemNaTela, NAO_SE_DESENHA } from "./figura-na-tela";
import type { ImagensNoEditor } from "./imagens";
import { moverParte, partesDaFigura } from "./partes-da-figura";

/** Quanto o mouse precisa andar (em px) para um clique virar arrastar. */
const LIMIAR = 4;

/** Um arquivo que passa ou cai em cima da imagem é do editor (colar.ts), que o põe na figura; o resto do que se faz nela, não. */
export const passaPorCima = (ev: Event): boolean => ["dragenter", "dragover", "dragleave", "drop"].includes(ev.type);

/** O espaço de uma imagem na tela. */
export interface Caixa {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Para que ordem vai a imagem `de`, solta no ponto (x, y): a caixa mais perto dele diz onde, e o lado dela (em cima ou
 * embaixo, com uma imagem por linha), se antes ou depois.
 */
export function ordemDaSoltura(caixas: readonly Caixa[], de: number, x: number, y: number, porLinha: number): { para: number; junto: number; antes: boolean } {
  const longe = (c: Caixa) => Math.hypot(Math.max(c.left - x, 0, x - c.right), Math.max(c.top - y, 0, y - c.bottom));
  let junto = 0;
  caixas.forEach((c, i) => {
    if (longe(c) < longe(caixas[junto])) junto = i;
  });
  const c = caixas[junto];
  const antes = porLinha === 1 ? y < (c.top + c.bottom) / 2 : x < (c.left + c.right) / 2;
  const lacuna = antes ? junto : junto + 1;
  return { para: lacuna > de ? lacuna - 1 : lacuna, junto, antes };
}

/** Arrasta a imagem da parte `el`: acompanha o mouse até soltar. Sem andar, é o clique, que já a selecionou. */
function arrastar(editor: Editor, el: HTMLElement, posDaParte: () => number | undefined, ev: MouseEvent) {
  const { view } = editor;
  const inicio = { x: ev.clientX, y: ev.clientY };
  let copia: Copia | null = null;
  let para: number | null = null;
  const lugar = () => {
    const pos = posDaParte();
    if (typeof pos !== "number") return null;
    const $pos = view.state.doc.resolve(pos);
    if ($pos.depth < 1) return null;
    const figura = $pos.before(1);
    const partes = partesDaFigura($pos.node(1), figura);
    const els = partes.flatMap((p) => (view.nodeDOM(p.pos) as HTMLElement | null) ?? []);
    const de = partes.findIndex((p) => p.pos === pos);
    return de < 0 || els.length !== partes.length ? null : { figura, partes, els, de, porLinha: Number(el.closest<HTMLElement>(".figura")?.style.getPropertyValue("--por-linha")) || 1 };
  };
  const semMarca = () => el.parentElement?.querySelectorAll("[data-soltar]").forEach((e) => e.removeAttribute("data-soltar"));

  const aoMover = (e: MouseEvent) => {
    if (!copia) {
      if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < LIMIAR) return;
      const texto = view.dom as HTMLElement;
      if (!texto.parentElement) return;
      copia = levantarCopia(texto.parentElement, [el]);
      el.classList.add("arrastada");
      document.body.classList.add("arrastando-bloco");
    }
    copia.mover(e.clientX - inicio.x, e.clientY - inicio.y);
    semMarca();
    para = null;
    const l = lugar();
    if (!l) return;
    const s = ordemDaSoltura(l.els.map((x) => x.getBoundingClientRect()), l.de, e.clientX, e.clientY, l.porLinha);
    if (s.para === l.de) return;
    para = s.para;
    l.els[s.junto].setAttribute("data-soltar", `${l.porLinha === 1 ? "linha" : "coluna"}-${s.antes ? "antes" : "depois"}`);
  };
  const terminar = (aplicar: boolean) => {
    document.removeEventListener("mousemove", aoMover);
    document.removeEventListener("mouseup", aoSoltar);
    document.removeEventListener("keydown", aoApertar, true);
    document.body.classList.remove("arrastando-bloco");
    el.classList.remove("arrastada");
    semMarca();
    if (!copia) return;
    const l = editor.isDestroyed ? null : lugar();
    const tr = aplicar && l && para !== null ? moverParte(view.state, l.figura, l.de, para) : null;
    if (!l || !tr) return copia.voltar();
    const desenhadas = () => (lugarDasPartes(editor, l.figura) ?? []).map(([no, e]) => [no, e] as const);
    const antes = medirAntes(desenhadas());
    view.dispatch(tr);
    view.focus();
    const depois = desenhadas();
    const pousada = depois[para!]?.[1];
    deslizar(antes, depois, new Set(pousada ? [pousada] : []));
    if (!pousada) return copia.remover();
    esconderAteOPouso(pousada);
    copia.pousar(pousada.getBoundingClientRect());
  };
  const aoSoltar = () => terminar(true);
  const aoApertar = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !copia) return;
    e.preventDefault();
    e.stopPropagation();
    terminar(false);
  };
  document.addEventListener("mousemove", aoMover);
  document.addEventListener("mouseup", aoSoltar);
  document.addEventListener("keydown", aoApertar, true);
}

function lugarDasPartes(editor: Editor, figura: number) {
  const no = editor.state.doc.nodeAt(figura);
  return no && partesDaFigura(no, figura).flatMap((p) => {
    const el = editor.view.nodeDOM(p.pos) as HTMLElement | null;
    return el ? [[p.no, el] as const] : [];
  });
}

export const parteDaFigura = (imagens: ImagensNoEditor) =>
  Node.create({
    name: NO_DA_PARTE_DA_FIGURA,
    content: "inline*",
    isolating: true,
    defining: true,
    addAttributes() {
      return {
        // O código que a referência cruzada aponta: só tem quem foi apontado.
        id: idNaCopia,
        imagem: { default: "", parseHTML: (el) => codigoNaCopia(el.getAttribute("data-parte-da-figura")) ?? "", renderHTML: (a) => ({ "data-parte-da-figura": a.imagem ?? "" }) },
      };
    },
    parseHTML() {
      return [{ tag: "div[data-parte-da-figura]", getAttrs: (el) => (codigoNaCopia(el.getAttribute("data-parte-da-figura")) ? null : false) }];
    },
    renderHTML({ HTMLAttributes }) {
      return ["div", { ...HTMLAttributes, class: "figura-parte" }, 0];
    },
    addNodeView() {
      return ({ node, getPos, editor }) => {
        let atual = node;
        const dom = document.createElement("div");
        dom.className = "figura-parte";
        const quadro = document.createElement("div");
        quadro.contentEditable = "false";
        const legenda = document.createElement("div");
        legenda.className = "legenda-da-parte";
        dom.append(quadro, legenda);

        let desenhada: string | null = null;
        let soltarImagem = () => {};
        const desenhar = () => {
          const id = String(atual.attrs.imagem ?? "");
          const imagem = imagens.buscar(id);
          const chave = `${id}|${imagem ? "sim" : "nao"}`;
          if (chave === desenhada) return;
          desenhada = chave;
          soltarImagem();
          quadro.replaceChildren();
          quadro.className = `figura-imagem${imagem ? "" : " sem-imagem"}`;
          if (imagem) {
            const { el, soltar } = imagemNaTela(imagem, () => {
              quadro.className = "figura-imagem sem-imagem";
              quadro.textContent = `${NAO_SE_DESENHA} Clique aqui e use “Trocar…” para escolher outro arquivo.`;
            });
            soltarImagem = soltar;
            el.draggable = false;
            quadro.append(el);
          } else quadro.textContent = "Atenção: esta imagem não está no arquivo. Clique aqui e use “Trocar…” para escolher de novo.";
        };
        desenhar();
        const aoMudarImagens = () => desenhar();
        imagens.addEventListener("mudou", aoMudarImagens);
        quadro.addEventListener("mousedown", (ev) => {
          const pos = getPos();
          if (ev.button !== 0 || typeof pos !== "number") return;
          ev.preventDefault();
          editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
          editor.view.focus();
          arrastar(editor, dom, getPos, ev);
        });
        return {
          dom,
          contentDOM: legenda,
          update(novo) {
            if (novo.type !== atual.type) return false;
            atual = novo;
            desenhar();
            return true;
          },
          selectNode: () => dom.classList.add("selecionada"),
          deselectNode: () => dom.classList.remove("selecionada"),
          ignoreMutation: (m) => !legenda.contains(m.target),
          stopEvent: (ev) => !passaPorCima(ev) && quadro.contains(ev.target as globalThis.Node),
          destroy: () => {
            soltarImagem();
            imagens.removeEventListener("mudou", aoMudarImagens);
          },
        };
      };
    },
  });
