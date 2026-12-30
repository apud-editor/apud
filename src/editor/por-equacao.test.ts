// @vitest-environment jsdom
// Pôr uma equação e trocá-la de lugar (R27a-2): onde ela nasce, o que a frase vira e volta a ser, e o recuo do parágrafo depois dela.

import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { valorEfetivo } from "../modelos/herdar";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { blocoAjustavel, escreverSoEste, linhasDaJanelinha } from "./janelinha";
import { cabeEmLinhaPropria, emLinhaPropria, equacaoNoCursor, modeloNoBloco, naFrase } from "./por-equacao";

const abertos: Editor[] = [];
afterEach(() => abertos.splice(0).forEach((e) => e.destroy()));
const novo = (blocos: Bloco[]) => {
  const e = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  abertos.push(e);
  return e;
};
const p = (...trechos: unknown[]): Bloco => ({ tipo: "paragrafo", trechos: trechos.map((t) => (typeof t === "string" ? { texto: t } : t)) }) as Bloco;
const eq = (formula: string, mais = {}): Bloco => ({ tipo: "equacao", formula, ...mais }) as Bloco;
const f = (formula: string) => ({ formula });
const modelo = carregarNorma("abnt.txt").modelo;
/** Os blocos do editor, sem o parágrafo vazio que ele guarda no fim. */
const blocos = (e: Editor) => blocosDoEditor(e.getJSON()).filter((b, i, l) => i < l.length - 1 || b.tipo !== "paragrafo" || b.trechos.length > 0);
const cursor = (e: Editor, pos: number, ate = pos) => e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, pos, ate)));
const pondo = (e: Editor) => {
  const r = equacaoNoCursor(e.state, modelo)!;
  e.view.dispatch(r.tr);
  return blocos(e);
};
/** Onde está a primeira fórmula do texto. */
const daFormula = (e: Editor) => {
  let onde = -1;
  e.state.doc.descendants((no, pos) => void (onde < 0 && (no.type.name === "formula" || no.type.name === "equacao") && (onde = pos)));
  return onde;
};

describe("pôr uma equação", () => {
  it("num parágrafo vazio, em linha própria; no meio da frase, na frase", () => {
    expect(pondo(novo([p()]))[0]).toMatchObject({ tipo: "equacao", formula: "" });
    const e = novo([p("Com  vale.")]);
    cursor(e, 5);
    pondo(e);
    const [antes, formula, depois] = e.state.doc.child(0).content.content;
    expect([antes.text, formula.type.name, depois.text]).toEqual(["Com ", "formula", " vale."]);
    // A que ainda está vazia não vai para o arquivo.
    expect(blocos(e)).toEqual([p("Com  vale.")]);
  });

  it("o texto selecionado que é uma fórmula vira a fórmula", () => {
    const e = novo([p("Com x^2 vale.")]);
    cursor(e, 5, 8);
    expect(pondo(e)).toEqual([p("Com ", f("x^2"), " vale.")]);
  });

  it("com outra peça selecionada, o bloco entra depois dela", () => {
    const e = novo([eq("a"), p("Fim.")]);
    e.view.dispatch(e.state.tr.setSelection(NodeSelection.create(e.state.doc, 0)));
    expect(pondo(e).map((b) => b.tipo)).toEqual(["equacao", "equacao", "paragrafo"]);
  });
});

describe("trocar de lugar", () => {
  it("em linha própria divide a frase, e na frase a junta de novo, igual", () => {
    const antes = [p("Temos ", f("E=mc^2"), ", com a massa.")];
    const e = novo(antes);
    const ida = emLinhaPropria(e.state, daFormula(e), modelo)!;
    e.view.dispatch(ida.tr);
    expect(blocos(e)).toEqual([p("Temos"), eq("E=mc^2"), p(", com a massa.")]);
    e.view.dispatch(naFrase(e.state, daFormula(e))!.tr);
    expect(blocos(e)).toEqual(antes);
  });

  it("na ponta da frase não sobra parágrafo vazio", () => {
    const e = novo([p("Temos ", f("x"))]);
    e.view.dispatch(emLinhaPropria(e.state, daFormula(e), modelo)!.tr);
    expect(blocos(e)).toEqual([p("Temos"), eq("x")]);
  });

  it("na frase, o parágrafo de baixo só se junta se continua a frase", () => {
    const e = novo([p("Temos"), eq("x"), p("Outra coisa.")]);
    e.view.dispatch(naFrase(e.state, daFormula(e))!.tr);
    expect(blocos(e)).toEqual([p("Temos ", f("x")), p("Outra coisa.")]);
  });

  it("o negrito, a nota e a referência de cada lado ficam", () => {
    const nota = { nota: { trechos: [{ texto: "Uma nota." }] } };
    const e = novo([p({ texto: "Forte", marcas: ["negrito"] }, " e ", f("x"), " e ", nota, ".")]);
    e.view.dispatch(emLinhaPropria(e.state, daFormula(e), modelo)!.tr);
    expect(blocos(e)).toEqual([p({ texto: "Forte", marcas: ["negrito"] }, " e"), eq("x"), p("e ", nota, ".")]);
  });

  it("num título, a fórmula só cabe na frase", () => {
    const e = novo([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "O " }, f("x")] } as Bloco]);
    expect(cabeEmLinhaPropria(e.state, daFormula(e))).toBe(false);
    expect(emLinhaPropria(e.state, daFormula(e), modelo)).toBeNull();
  });
});

describe("o recuo do parágrafo depois da equação, no ⚙", () => {
  const recuo = (e: Editor, i: number) => {
    const m = modeloNoBloco(e.state.doc, i, modelo);
    return linhasDaJanelinha(m, "tcc", blocoAjustavel(e.state.doc.child(i))!, "este").find((l) => l.rotulo === "Recuo da primeira linha")!.opcoes.find((o) => o.ativa)?.rotulo;
  };

  it("o que continua a frase mostra “Não”; os outros, “Sim”", () => {
    const e = novo([eq("x"), p("onde x é"), p("onde y é"), eq("y"), p(), p("Fim.")]);
    expect([1, 2, 5].map((i) => recuo(e, i))).toEqual(["Não", "Sim", "Sim"]);
    expect(valorEfetivo(modelo, "paragrafo", "recuo da primeira linha")?.texto).not.toBe("nenhum");
  });

  it("escolher “Sim” nele fica guardado; “Não”, que é o que já vale, não vira exceção", () => {
    const e = novo([eq("x"), p("onde x é"), p("Outro.")]);
    const por = (valor: string) => escreverSoEste(modeloNoBloco(e.state.doc, 1, modelo), blocoAjustavel(e.state.doc.child(1))!, [["recuo da primeira linha", valor]]);
    expect(por("como no texto")).toMatchObject({ ok: true, excecoes: { "recuo da primeira linha": "como no texto" } });
    expect(por("nenhum")).toMatchObject({ ok: true, excecoes: undefined });
  });
});
