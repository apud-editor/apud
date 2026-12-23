// O texto de uma página de anotações no editor (R15c): os blocos de cima, um embaixo do outro, e o que cabe em cada um.
//
// - `linha`: texto, título, subtítulo, item, item numerado e tarefa. É um nó só, com o tipo num atributo: trocar o tipo não
//   troca o nó, e o código e as ligações do bloco ficam onde estão.
// - `citacao`: o trecho e, se houver, o comentário. A linha da página, entre os dois, é um desenho (marca-da-citacao.ts).
// - `divisoria`.
//
// Todos levam o `codigo` e, quando a anotação mora na página de uma obra, a `anotacao` e a `obra` (`aparece`, em modelo.ts).

import { Extension, Mark, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { iconeEmHtml } from "../../pecas/icone-em-html";
import { CORES_DO_MARCA_TEXTO, type CorDoMarcaTexto } from "../modelo";
import { HistoricoDaPagina } from "./historico";

/** Os atributos que nunca vão para o HTML: o que se copia leva os blocos à parte (area-de-transferencia.ts). */
const guardado = (padrao: unknown = null) => ({ default: padrao, rendered: false, keepOnSplit: false });

const DE_TODOS = { codigo: guardado(), anotacao: guardado(), obra: guardado(), soltaDe: guardado() };

const Documento = Node.create({ name: "doc", topNode: true, content: "bloco+" });
const Letras = Node.create({ name: "text", group: "inline" });

/** A quebra de linha dentro de um bloco (Shift+Enter; os parágrafos de um trecho colado). */
const Quebra = Node.create({
  name: "quebra",
  group: "inline",
  inline: true,
  selectable: false,
  linebreakReplacement: true,
  parseHTML: () => [{ tag: "br" }],
  renderHTML: () => ["br"],
  renderText: () => "\n",
});

const Linha = Node.create({
  name: "linha",
  group: "bloco",
  content: "inline*",
  defining: true,
  addAttributes: () => ({ ...DE_TODOS, tipo: guardado("texto"), feita: guardado(false) }),
  parseHTML: () => [
    { tag: "h1", attrs: { tipo: "titulo" } },
    { tag: "h2,h3,h4,h5,h6", attrs: { tipo: "subtitulo" } },
    { tag: "ol > li", attrs: { tipo: "item-numerado" }, priority: 60 },
    { tag: "li", attrs: { tipo: "item" } },
    { tag: "p,blockquote,pre,dt,dd,td,th" },
  ],
  renderHTML: () => ["p", 0],
  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.className = "an-linha";
      const texto = document.createElement("p");
      texto.className = "an-linha__texto";
      dom.append(texto);
      let quadrado: HTMLButtonElement | null = null;
      const desenhar = (no: NoPM) => {
        const { tipo, feita } = no.attrs as { tipo: string; feita: boolean };
        dom.dataset.tipo = tipo;
        const nivel = tipo === "titulo" ? "2" : tipo === "subtitulo" ? "3" : null;
        if (nivel) {
          texto.setAttribute("role", "heading");
          texto.setAttribute("aria-level", nivel);
        } else {
          texto.removeAttribute("role");
          texto.removeAttribute("aria-level");
        }
        if (tipo !== "tarefa") {
          quadrado?.remove();
          quadrado = null;
          delete dom.dataset.feita;
          return;
        }
        if (!quadrado) {
          // O quadrado de "Selecionar" (src/pecas/Selecionar.tsx), dentro do editor.
          quadrado = document.createElement("button");
          quadrado.type = "button";
          quadrado.className = "ap-selecionar an-linha__quadrado";
          quadrado.contentEditable = "false";
          quadrado.tabIndex = -1;
          quadrado.setAttribute("role", "checkbox");
          quadrado.innerHTML = '<span class="ap-selecionar__quadrado" aria-hidden="true"></span>';
          quadrado.addEventListener("mousedown", (e) => e.preventDefault());
          quadrado.addEventListener("click", () => {
            const pos = getPos();
            const agora = pos === undefined ? null : editor.state.doc.nodeAt(pos);
            if (pos !== undefined && agora && editor.isEditable) editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, "feita", !agora.attrs.feita));
          });
          dom.prepend(quadrado);
        }
        dom.dataset.feita = feita ? "sim" : "nao";
        quadrado.setAttribute("aria-checked", String(feita));
        quadrado.setAttribute("aria-label", feita ? "Tarefa feita" : "Tarefa por fazer");
        quadrado.firstElementChild!.innerHTML = feita ? iconeEmHtml("marcado", 15) : "";
      };
      desenhar(node);
      return {
        dom,
        contentDOM: texto,
        update: (no) => {
          if (no.type.name !== "linha") return false;
          desenhar(no);
          return true;
        },
        ignoreMutation: (m) => m.type !== "selection" && !texto.contains(m.target),
        stopEvent: (e) => !!quadrado && quadrado.contains(e.target as globalThis.Node | null),
      };
    };
  },
});

const Citacao = Node.create({
  name: "citacao",
  group: "bloco",
  content: "trecho comentario?",
  defining: true,
  addAttributes: () => ({ ...DE_TODOS, localizador: guardado(), original: guardado(), referenciaOriginal: guardado() }),
  renderHTML: () => ["div", { class: "an-citacao" }, 0],
});
const Trecho = Node.create({ name: "trecho", content: "inline*", isolating: true, defining: true, renderHTML: () => ["p", { class: "an-citacao__trecho" }, 0] });
const Comentario = Node.create({
  name: "comentario",
  content: "inline*",
  isolating: true,
  defining: true,
  renderHTML: () => ["div", { class: "an-citacao__comentario" }, ["p", 0]],
  addNodeView: () => () => {
    const dom = document.createElement("div");
    dom.className = "an-citacao__comentario";
    dom.innerHTML = `<span class="an-citacao__icone" contenteditable="false">${iconeEmHtml("comentario")}</span><p></p>`;
    const contentDOM = dom.lastElementChild as HTMLElement;
    return { dom, contentDOM, ignoreMutation: (m) => m.type !== "selection" && !contentDOM.contains(m.target) };
  },
});

const Divisoria = Node.create({
  name: "divisoria",
  group: "bloco",
  atom: true,
  addAttributes: () => ({ ...DE_TODOS }),
  parseHTML: () => [{ tag: "hr" }],
  renderHTML: () => ["div", { class: "an-divisoria" }, ["hr"]],
});

const marca = (name: string, tag: string, tags: string[], estilo?: [string, (v: string) => boolean]) =>
  Mark.create({
    name,
    parseHTML: () => [...tags.map((t) => ({ tag: t })), ...(estilo ? [{ style: estilo[0], consuming: false, getAttrs: (v: unknown) => (typeof v === "string" && estilo[1](v) ? {} : false) as false }] : [])],
    renderHTML: () => [tag, 0],
  });
const Negrito = marca("negrito", "strong", ["strong", "b"], ["font-weight", (v) => /^(bold(er)?|[6-9]\d{2})$/.test(v)]);
const Italico = marca("italico", "em", ["em", "i"], ["font-style", (v) => v === "italic"]);
const Sublinhado = marca("sublinhado", "u", ["u"], ["text-decoration", (v) => v.includes("underline")]);
const Riscado = marca("riscado", "s", ["s", "del", "strike"], ["text-decoration", (v) => v.includes("line-through")]);

const MarcaTexto = Mark.create({
  name: "marcaTexto",
  addAttributes: () => ({
    cor: {
      default: "mel",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-cor"),
      renderHTML: ({ cor }: Record<string, unknown>) => ({ "data-cor": cor as string }),
    },
  }),
  parseHTML: () => [{ tag: "mark[data-cor]", getAttrs: (el) => (CORES_DO_MARCA_TEXTO.includes((el as HTMLElement).getAttribute("data-cor") as CorDoMarcaTexto) ? null : false) }],
  renderHTML: ({ HTMLAttributes }) => ["mark", HTMLAttributes, 0],
});

/** O texto e as marcas, sem o que cada tela liga em volta. */
export const EXTENSOES_DO_TEXTO: Extension[] = [Documento, Letras, Quebra, Linha, Citacao, Trecho, Comentario, Divisoria, Negrito, Italico, Sublinhado, Riscado, MarcaTexto, HistoricoDaPagina] as unknown as Extension[];
