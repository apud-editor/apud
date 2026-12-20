// M-11 (R6b): Alt+↑ e Alt+↓ levam os blocos selecionados juntos, numa mudança só.
import { describe, expect, it } from "vitest";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { Node as NoPM } from "@tiptap/pm/model";
import { getSchema } from "@tiptap/core";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
import type { Bloco } from "../documento/modelo";
import { blocosDoArrasto, moverGrupo, moverSelecao } from "./mover";

const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
function estado(textos: string[], de: number, ate: number) {
  const e = EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(textos.map(p))) });
  const pos = (i: number) => {
    let n = 0;
    for (let k = 0; k < i; k++) n += e.doc.child(k).nodeSize;
    return n + 1;
  };
  return e.apply(e.tr.setSelection(TextSelection.create(e.doc, pos(de), pos(ate) + e.doc.child(ate).content.size)));
}
const ordem = (e: EditorState) => blocosDoEditor(e.doc.toJSON()).map((b) => (b.tipo === "paragrafo" ? b.trechos.map((t) => ("texto" in t ? t.texto : "")).join("") : b.tipo));

describe("mover vários blocos de uma vez (M-11)", () => {
  it("sobe os blocos selecionados juntos e a seleção continua neles", () => {
    const e = estado(["a", "b", "c", "d"], 1, 2);
    const tr = moverSelecao(e, "cima")!;
    const depois = e.apply(tr);
    expect(ordem(depois)).toEqual(["b", "c", "a", "d"]);
    // A seleção cobre b e c; subir de novo leva os dois ao topo.
    // Ainda não está no topo? b e c já são os dois primeiros: não sobe mais.
    expect(moverSelecao(depois, "cima")).toBeNull();
  });
  it("desce os blocos juntos; na ponta não anda", () => {
    const e = estado(["a", "b", "c", "d"], 0, 1);
    const depois = e.apply(moverSelecao(e, "baixo")!);
    expect(ordem(depois)).toEqual(["c", "a", "b", "d"]);
    expect(moverSelecao(depois.apply(moverSelecao(depois, "baixo")!), "baixo")).toBeNull();
    expect(moverSelecao(estado(["a", "b"], 0, 1), "cima")).toBeNull();
  });
  it("um bloco só também anda, e o Ctrl+Z é uma mudança só", () => {
    const e = estado(["a", "b", "c"], 1, 1);
    const tr = moverSelecao(e, "baixo")!;
    expect(ordem(e.apply(tr))).toEqual(["a", "c", "b"]);
    expect(tr.steps.length).toBeGreaterThan(0);
  });
});

// W5 (R9a): arrastar pela alça leva todos os blocos selecionados, na ordem, e não só o da alça.
describe("arrastar vários blocos pela alça (W5)", () => {
  it("o grupo desce junto, na ordem, e a seleção continua nele", () => {
    const e = estado(["a", "b", "c", "d", "e"], 1, 2);
    const depois = e.apply(moverGrupo(e, 1, 2, 5)!);
    expect(ordem(depois)).toEqual(["a", "d", "e", "b", "c"]);
    expect(depois.doc.textBetween(depois.selection.from, depois.selection.to, "|")).toBe("b|c");
  });
  it("o grupo sobe junto, na ordem", () => {
    const e = estado(["a", "b", "c", "d", "e"], 2, 3);
    expect(ordem(e.apply(moverGrupo(e, 2, 3, 0)!))).toEqual(["c", "d", "a", "b", "e"]);
  });
  it("soltar dentro do próprio grupo não muda nada", () => {
    const e = estado(["a", "b", "c", "d"], 1, 2);
    for (const lacuna of [1, 2, 3]) expect(moverGrupo(e, 1, 2, lacuna)).toBeNull();
  });
  it("quais blocos a alça leva: o grupo da seleção, se a alça é de um bloco dele; senão, só o da alça", () => {
    const e = estado(["a", "b", "c", "d"], 1, 2);
    expect(blocosDoArrasto(e, 2)).toEqual({ primeiro: 1, ultimo: 2 });
    expect(blocosDoArrasto(e, 3)).toEqual({ primeiro: 3, ultimo: 3 });
    expect(blocosDoArrasto(estado(["a", "b"], 0, 0), 0)).toEqual({ primeiro: 0, ultimo: 0 });
  });
});
