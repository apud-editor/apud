// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { undo } from "@tiptap/pm/history";
import type { Bloco, Citacao } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "./extensoes";
import { trocarObrasNoTexto } from "./trocar-obras-no-texto";

const SAI = "obra-que-sai-x9";
const FICA = "obra-que-fica-k2";
const par = (...ids: string[]): Citacao => ({ tipo: "parenteses", obras: ids.map((referencia) => ({ referencia })) });

let editor: Editor;
afterEach(() => editor?.destroy());

describe("trocar a obra no texto aberto (R6j)", () => {
  it("a citação, a nota, o bloco da obra e a lista passam a usar a que ficou; o Ctrl+Z não desfaz a troca", () => {
    const blocos: Bloco[] = [
      { tipo: "paragrafo", trechos: [{ texto: "Veja " }, { citacao: par(SAI, FICA) }, { texto: " e " }, { citacao: { tipo: "narrativa", obra: { referencia: SAI } } }, { nota: { trechos: [{ citacao: par(SAI) }] } }] },
      { tipo: "referenciaDaObra", obra: SAI },
      { tipo: "referencias", aMao: { [SAI]: { texto: [{ texto: "à mão" }], automatica: "" } } },
    ];
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra(), undefined, new AparenciaDaNorma()), content: editorDosBlocos(blocos) });
    editor.commands.insertContentAt(1, "x");
    const tr = trocarObrasNoTexto(editor.state, { [SAI]: FICA })!;
    editor.view.dispatch(tr);
    const depois = JSON.stringify(blocosDoEditor(editor.getJSON()));
    expect(depois).not.toContain(SAI);
    expect(depois).toContain(`"aMao":{"${FICA}"`);
    // As duas obras da mesma citação viram uma.
    expect(blocosDoEditor(editor.getJSON())[0]).toMatchObject({ trechos: [{ texto: "xVeja " }, { citacao: par(FICA) }, { texto: " e " }, { citacao: { tipo: "narrativa", obra: { referencia: FICA } } }, { nota: { trechos: [{ citacao: par(FICA) }] } }] });
    // O Ctrl+Z desfaz o "x", e não a troca.
    undo(editor.state, editor.view.dispatch);
    expect(JSON.stringify(blocosDoEditor(editor.getJSON()))).not.toContain(SAI);
    expect(trocarObrasNoTexto(editor.state, { [SAI]: FICA })).toBeNull();
  });
});
