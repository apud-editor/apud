// Copiar, recortar e colar numa página de anotações (R15c).
//
// O que se copia vai de dois jeitos: como texto comum, para o Word e o resto do mundo, e como blocos, num atributo que só uma
// página de anotações lê. O que faz a diferença ao colar é o código de cada bloco: é ele que diz se a anotação é a mesma.
//
// - Na página de um trabalho, a anotação que ainda está na obra vem ligada; a citação recortada de lá volta para o fim da
//   página da obra e aparece aqui.
// - Na página de uma obra, vira uma anotação dela, com código novo; recortada, mantém o código, e os trabalhos se ligam de novo.
// - Uma citação sempre leva a obra de onde veio.

import { Extension } from "@tiptap/core";
import { DOMParser as LeitorDeHtml, Fragment, type Node as NoPM, type Schema } from "@tiptap/pm/model";
import { EditorState, Plugin, PluginKey, TextSelection, type Transaction } from "@tiptap/pm/state";
import { lerBlocos } from "../arquivo";
import { novoCodigo, type Anotacoes, type BlocoDaAnotacao, type BlocoProprio, type DonoDaPagina, type ObraDaAnotacao, type TextoDaAnotacao } from "../modelo";
import { blocoQueAparece, ondeMora } from "../mudancas";
import { apagarASelecao, blocoDoCursor, blocosDaSelecao, porBlocos } from "./comandos";
import { blocoDoNo, linhaVazia, nosDoTexto } from "./conversao";
import { RECORTADAS } from "./ligacao";
import { remendar } from "./remendar";

/** Onde o editor está, para quem copia e quem cola. */
export interface PaginaDoEditor {
  dono: DonoDaPagina;
  anotacoes: () => Anotacoes | null;
}

interface Copiados {
  dono: DonoDaPagina;
  blocos: BlocoDaAnotacao[];
  /** Os blocos que foram inteiros: só eles são a mesma anotação. */
  inteiros: boolean[];
  recortados: boolean;
}

const ATRIBUTO = "data-anotacoes";

// ---- copiar ----------------------------------------------------------------------------------------------------------

/** O bloco só com o pedaço escolhido. */
function pedaco(no: NoPM, pos: number, from: number, to: number): NoPM {
  const cortar = (dentro: NoPM, inicio: number) => {
    const de = Math.min(Math.max(0, from - inicio), dentro.content.size);
    return dentro.copy(dentro.content.cut(de, Math.min(Math.max(de, to - inicio), dentro.content.size)));
  };
  if (no.isAtom) return no;
  if (no.isTextblock) return cortar(no, pos + 1);
  const filhos: NoPM[] = [];
  no.forEach((filho, dentro) => void filhos.push(cortar(filho, pos + 2 + dentro)));
  return no.copy(Fragment.from(filhos.filter((f, i) => i === 0 || f.content.size)));
}

const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TAG = { negrito: "strong", italico: "em", sublinhado: "u", riscado: "s" } as const;
const emHtml = (t: TextoDaAnotacao) =>
  t.map(({ texto, marcas = [] }) => marcas.reduce((dentro, m) => `<${TAG[m]}>${dentro}</${TAG[m]}>`, escapar(texto).replace(/\n/g, "<br>"))).join("");
const emLetras = (t: TextoDaAnotacao) => t.map((x) => x.texto).join("");

/** Como texto comum: títulos, listas e parágrafos. */
function comum(blocos: readonly BlocoDaAnotacao[]): { html: string; texto: string } {
  const linhas: string[] = [];
  let html = "";
  let lista: "ul" | "ol" | null = null;
  const naLista = (qual: "ul" | "ol" | null) => {
    if (lista === qual) return;
    html += (lista ? `</${lista}>` : "") + (qual ? `<${qual}>` : "");
    lista = qual;
  };
  for (const b of blocos) {
    const c = b.tipo === "aparece" ? b.copia : b;
    naLista(c.tipo === "item" || c.tipo === "tarefa" ? "ul" : c.tipo === "item-numerado" ? "ol" : null);
    if (c.tipo === "divisoria") {
      html += "<hr>";
      linhas.push("");
    } else if (c.tipo === "citacao") {
      for (const t of [c.trecho, ...(c.comentario ? [c.comentario] : [])]) {
        html += `<p>${emHtml(t)}</p>`;
        linhas.push(emLetras(t));
      }
    } else {
      const tag = c.tipo === "titulo" ? "h1" : c.tipo === "subtitulo" ? "h2" : lista ? "li" : "p";
      html += `<${tag}>${emHtml(c.texto)}</${tag}>`;
      linhas.push(emLetras(c.texto));
    }
  }
  naLista(null);
  return { html, texto: linhas.join("\n") };
}

/** O que vai para a área de transferência, ou nulo se a seleção é só um pedaço de texto (o editor já copia isso). */
export function oQueSeCopia(estado: EditorState, dono: DonoDaPagina, recortados = false): { html: string; texto: string } | null {
  const lista = blocosDaSelecao(estado);
  if (estado.selection.empty || (lista.length < 2 && !lista[0]?.inteiro)) return null;
  const { from, to } = estado.selection;
  const blocos = lista.map((b) => blocoDoNo(b.inteiro ? b.no : pedaco(b.no, b.pos, from, to)));
  const dados: Copiados = { dono, blocos, inteiros: lista.map((b) => b.inteiro), recortados };
  const { html, texto } = comum(blocos);
  return { html: `<div ${ATRIBUTO}="${escapar(encodeURIComponent(JSON.stringify(dados)))}">${html}</div>`, texto };
}

function lerCopiados(html: string): Copiados | null {
  const achado = new RegExp(`${ATRIBUTO}="([^"]*)"`).exec(html);
  if (!achado) return null;
  try {
    const v = JSON.parse(decodeURIComponent(achado[1])) as Partial<Copiados> | null;
    const blocos = lerBlocos(v?.blocos);
    if (!v || !blocos?.length || !v.dono || !["obra", "trabalho", "ninguem"].includes(v.dono.tipo) || (v.dono.tipo === "obra" && typeof v.dono.obra?.codigo !== "string")) return null;
    return { dono: v.dono, blocos, inteiros: blocos.map((_, i) => v.inteiros?.[i] === true), recortados: v.recortados === true };
  } catch {
    return null;
  }
}

// ---- colar -----------------------------------------------------------------------------------------------------------

const comObra = (b: BlocoDaAnotacao, obra: ObraDaAnotacao | undefined): BlocoDaAnotacao => {
  const codigo = novoCodigo("a");
  if (b.tipo === "divisoria") return { codigo, tipo: "divisoria" };
  const { codigo: _c, obra: _o, soltaDe: _s, ...conteudo } = b.tipo === "aparece" ? { ...b.copia, codigo: "", obra: undefined, soltaDe: undefined } : (b as BlocoProprio);
  return { codigo, ...conteudo, ...(obra && conteudo.tipo === "citacao" ? { obra } : {}) } as BlocoProprio;
};

/** Os blocos copiados, como entram nesta página, e quais anotações recortadas eles trazem de volta. */
export function blocosParaColar({ dono: de, blocos, inteiros, recortados }: Copiados, para: DonoDaPagina, a: Anotacoes): { blocos: BlocoDaAnotacao[]; recortadas: Set<string> } {
  const recortadas = new Set<string>();
  const vivos = new Set([...a.values()].flatMap((p) => p.blocos.map((b) => b.codigo)));
  const usados = new Set<string>();
  /** Recortado, e ainda não colado em lugar nenhum. */
  const mudouDeLugar = (b: BlocoDaAnotacao, i: number) => recortados && inteiros[i] && !vivos.has(b.codigo) && !usados.has(b.codigo) && !!usados.add(b.codigo);
  const prontos = blocos.map((b, i): BlocoDaAnotacao => {
    if (b.tipo === "divisoria") return comObra(b, undefined);
    /** A obra de onde o bloco veio. */
    const obra = b.obra ?? (de.tipo === "obra" ? de.obra : undefined);
    if (para.tipo !== "trabalho") {
      const novo = comObra(b, obra);
      return b.tipo !== "aparece" && mudouDeLugar(b, i) ? { ...novo, codigo: b.codigo } : novo;
    }
    if (b.tipo === "aparece") {
      if (!inteiros[i]) return comObra(b, obra);
      return blocoQueAparece(a, b.anotacao) ?? ({ ...comObra(b, obra), obra: b.obra, soltaDe: b.anotacao } as BlocoProprio);
    }
    if (de.tipo === "trabalho") {
      const novo = { ...comObra(b, obra), ...(b.obra ? { obra: b.obra } : {}), ...(b.soltaDe && inteiros[i] ? { soltaDe: b.soltaDe } : {}) } as BlocoProprio;
      return mudouDeLugar(b, i) ? { ...novo, codigo: b.codigo } : novo;
    }
    // Uma citação que já dizia ser de outra obra vai para a obra dela.
    if (!inteiros[i] || de.tipo !== "obra" || b.obra) return comObra(b, obra);
    if (ondeMora(a, b.codigo)) return blocoQueAparece(a, b.codigo) ?? comObra(b, obra);
    if (b.tipo !== "citacao" || !mudouDeLugar(b, i)) return comObra(b, obra);
    recortadas.add(b.codigo);
    const { codigo, obra: _o, soltaDe: _s, ...copia } = b;
    return { codigo: novoCodigo("a"), tipo: "aparece", anotacao: codigo, obra: de.obra, copia };
  });
  return { blocos: prontos, recortadas };
}

/** O que falta fazer, sobre o texto como ele fica depois de `tr`, na mesma mudança. */
function emSeguida(tr: Transaction, f: (estado: EditorState) => Transaction | null): Transaction {
  const depois = f(EditorState.create({ doc: tr.doc, selection: tr.selection }));
  if (!depois) return tr;
  for (const passo of depois.steps) tr.step(passo);
  return tr.setSelection(TextSelection.between(tr.doc.resolve(depois.selection.anchor), tr.doc.resolve(depois.selection.head))).scrollIntoView();
}
const semASelecao = (estado: EditorState): Transaction => (estado.selection.empty ? estado.tr : (apagarASelecao(estado) ?? estado.tr.deleteSelection()));

/** As linhas de um texto que veio de fora. */
function linhasDeFora(schema: Schema, html: string, texto: string): NoPM[] {
  const linhas: NoPM[] = [];
  if (html) {
    const dentro = new DOMParser().parseFromString(html, "text/html").body;
    for (const e of Array.from(dentro.querySelectorAll("style,script,title"))) e.remove();
    LeitorDeHtml.fromSchema(schema)
      .parse(dentro)
      .forEach((no) => {
        if (no.type.name === "divisoria" || no.textContent.trim()) linhas.push(no);
      });
  }
  if (linhas.length || !texto) return linhas;
  return texto
    .split(/\r\n?|\n/)
    .filter((l) => l.trim())
    .map((l) => schema.nodes.linha.create(null, schema.text(l)));
}

/**
 * Põe linhas no lugar do cursor. O código da linha em que ele está fica com o texto que já havia nela: colar no começo empurra o
 * texto para baixo, com o código dele.
 */
function porLinhas(estado: EditorState, linhas: readonly NoPM[]): Transaction | null {
  const b = blocoDoCursor(estado);
  if (!b || !linhas.length || b.no.type.name !== "linha") return null;
  const novas = linhas.map((l) => l.type.create({ ...l.attrs, codigo: novoCodigo("a") }, l.content));
  const { $from } = estado.selection;
  const tr = estado.tr;
  if (!b.no.content.size) {
    tr.replaceWith(b.pos, b.pos + b.no.nodeSize, novas);
    return tr.setSelection(TextSelection.near(tr.doc.resolve(b.pos + Fragment.from(novas).size - 1), -1));
  }
  if (novas.length === 1 && novas[0].isTextblock) return tr.replaceWith($from.pos, $from.pos, novas[0].content).setSelection(TextSelection.create(tr.doc, $from.pos + novas[0].content.size));
  if ($from.parentOffset === 0) return tr.insert(b.pos, novas);
  const resto = b.no.content.cut($from.parentOffset);
  if (resto.size) {
    tr.delete($from.pos, $from.end());
    novas.push(b.no.type.create({ codigo: novoCodigo("a"), tipo: b.no.attrs.tipo }, resto));
  }
  const depois = b.pos + tr.doc.nodeAt(b.pos)!.nodeSize;
  tr.insert(depois, novas);
  const fim = depois + Fragment.from(resto.size ? novas.slice(0, -1) : novas).size;
  return tr.setSelection(TextSelection.near(tr.doc.resolve(fim - 1), -1));
}

/** Cola o que há na área de transferência. Nulo se não há nada que sirva. */
export function colar(estado: EditorState, pagina: PaginaDoEditor, html: string, texto: string): Transaction | null {
  const { schema } = estado;
  const copiados = lerCopiados(html);
  const tr = semASelecao(estado);
  const dentroDe = tr.selection.$from.parent.type.name;
  // Num bloco de citação, só as letras. O que veio de um PDF é remendado; o que já estava no programa, não.
  if (dentroDe === "trecho" || dentroDe === "comentario") {
    const deDentro = copiados || html.includes("data-pm-slice");
    const letras = deDentro ? texto.replace(/\r\n?/g, "\n") : remendar(texto || linhasDeFora(schema, html, "").map((l) => l.textContent).join("\n\n"));
    if (!letras) return null;
    const nos = nosDoTexto(schema, [{ texto: letras }]);
    const { from } = tr.selection;
    tr.insert(from, nos);
    return tr.setSelection(TextSelection.create(tr.doc, from + Fragment.from(nos).size)).scrollIntoView();
  }
  const noMeioDoTexto = dentroDe === "linha" && tr.selection.$from.parent.content.size > 0;
  if (copiados && !(noMeioDoTexto && copiados.blocos.length === 1 && !["citacao", "aparece", "divisoria"].includes(copiados.blocos[0].tipo))) {
    const { blocos, recortadas } = blocosParaColar(copiados, pagina.dono, pagina.anotacoes() ?? new Map());
    return emSeguida(tr, (e) => porBlocos(e, blocos)).setMeta(RECORTADAS, recortadas);
  }
  const linhas = linhasDeFora(schema, html, texto);
  if (!linhas.length) return null;
  return emSeguida(tr, (e) => porLinhas(e, linhas) ?? e.tr.insert(e.selection.$from.after(1), linhas.map((l) => (l.isAtom ? l : linhaVazia(schema).copy(l.content)))));
}

export const AreaDeTransferencia = Extension.create<{ pagina: PaginaDoEditor }>({
  name: "areaDeTransferencia",
  addOptions: () => ({ pagina: { dono: { tipo: "ninguem", titulo: "" }, anotacoes: () => null } }),
  addProseMirrorPlugins() {
    const { pagina } = this.options;
    const copiar = (recortar: boolean) => (view: import("@tiptap/pm/view").EditorView, e: ClipboardEvent) => {
      const vai = e.clipboardData && oQueSeCopia(view.state, pagina.dono, recortar);
      if (!vai) return false;
      e.preventDefault();
      e.clipboardData!.clearData();
      e.clipboardData!.setData("text/html", vai.html);
      e.clipboardData!.setData("text/plain", vai.texto);
      if (recortar && view.editable) view.dispatch(cortar(view.state).setMeta("uiEvent", "cut"));
      return true;
    };
    return [
      new Plugin({
        key: new PluginKey("areaDeTransferencia"),
        props: {
          handleDOMEvents: {
            copy: copiar(false),
            cut: copiar(true),
            // O bloco se arrasta pela alça. O arrastar do navegador levaria o texto sem o código.
            dragstart: (_, e) => (e.preventDefault(), true),
            drop: (_, e) => (e.preventDefault(), true),
          },
          handlePaste(view, e) {
            const tr = e.clipboardData && colar(view.state, pagina, e.clipboardData.getData("text/html"), e.clipboardData.getData("text/plain"));
            if (tr) view.dispatch(tr.setMeta("paste", true).setMeta("uiEvent", "paste"));
            return true;
          },
        },
      }),
    ];
  },
});

/** Recortar tira os blocos inteiros, com o código: é ele que faz o que se cola ser a mesma anotação. */
export const cortar = (estado: EditorState): Transaction => {
  const lista = blocosDaSelecao(estado);
  if (lista.length === 1 && lista[0].inteiro) {
    const { pos, no } = lista[0];
    const tr = estado.tr.replaceWith(pos, pos + no.nodeSize, linhaVazia(estado.schema, novoCodigo("a")));
    return tr.setSelection(TextSelection.create(tr.doc, pos + 1));
  }
  return semASelecao(estado);
};
