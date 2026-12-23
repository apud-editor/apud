// @vitest-environment jsdom
// Os dois acertos do histórico (R15c, PR 280), sem o resto da página: os sorteios que os acharam estão em ao-acaso.test.ts.

import { Extension, Editor } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import { Slice } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { ReplaceStep, StepMap } from "@tiptap/pm/transform";
import { StarterKit } from "@tiptap/starter-kit";
import { afterEach, expect, it } from "vitest";
import { doHistorico, HistoricoDaPagina, voltar } from "./historico";

let editor: Editor;
afterEach(() => editor.destroy());

/** Enquanto está ligado, tira todo "!" logo depois de cada mudança, na mesma mudança: como o comentário vazio que sai sozinho. */
let tirando = false;
const SemExclamacao = Extension.create({
  addProseMirrorPlugins: () => [
    new Plugin({
      appendTransaction(_, __, estado) {
        const onde = estado.doc.textBetween(0, estado.doc.content.size, "|", "|").indexOf("!");
        if (!tirando || onde < 0) return null;
        const tr = estado.tr;
        estado.doc.descendants((no, pos) => {
          for (let i = (no.text ?? "").length - 1; i >= 0; i--) if (no.text![i] === "!") tr.delete(tr.mapping.map(pos + i), tr.mapping.map(pos + i + 1));
        });
        return tr;
      },
    }),
  ],
});
const abrir = (html: string) => {
  tirando = false;
  editor = new Editor({ element: document.createElement("div"), content: html, extensions: [StarterKit.configure({ undoRedo: false, trailingNode: false }), HistoricoDaPagina, SemExclamacao] });
};
const texto = () => editor.state.doc.textBetween(0, editor.state.doc.content.size, "|");
/** Cada mudança é um passo do Ctrl+Z. */
const fazer = (f: (tr: Editor["state"]["tr"]) => void) => {
  const tr = closeHistory(editor.state.tr);
  f(tr);
  editor.view.dispatch(tr);
};

it.each(["desfazer", "refazer"])("o que o editor acerta logo depois de %s não tira do lugar os outros passos", (qual) => {
  abrir("<p>!!!um</p><p>dois</p>");
  if (qual === "desfazer") {
    fazer((tr) => tr.insertText("xyz", tr.doc.content.size - 1));
    fazer((tr) => tr.delete(1, 4));
    expect(texto()).toBe("um|doisxyz");
    tirando = true;
    editor.commands.undo();
    expect(texto()).toBe("um|doisxyz");
    editor.commands.undo();
    expect(texto()).toBe("um|dois");
    return;
  }
  fazer((tr) => tr.delete(1, 4));
  fazer((tr) => tr.insertText("!!!", 1));
  fazer((tr) => tr.insertText("xyz", tr.doc.content.size - 1));
  for (let i = 0; i < 2; i++) editor.commands.undo();
  expect(texto()).toBe("um|dois");
  tirando = true;
  editor.commands.redo();
  expect(texto()).toBe("um|dois");
  editor.commands.redo();
  expect(texto()).toBe("um|doisxyz");
});

/** Põe por cima do histórico um passo que não cabe no texto, como o de um texto que já não existe. */
const estragar = () => {
  type H = { done: { items: { append(i: unknown[]): unknown }; eventCount: number; constructor: new (i: unknown, n: number) => unknown } };
  const { state } = editor;
  const h = (state as unknown as Record<string, H>)["history$"];
  const passo = { map: StepMap.empty, step: new ReplaceStep(900, 910, Slice.empty), selection: state.selection.getBookmark() };
  const done = new h.done.constructor(h.done.items.append([passo]), h.done.eventCount + 1);
  editor.view.dispatch(state.tr.setMeta("history$", { redo: false, historyState: Object.assign(Object.create(Object.getPrototypeOf(h)), h, { done }) }));
};

it("um passo que não cabe mais no texto é pulado: o Ctrl+Z vai ao de antes, e o refazer continua valendo", () => {
  abrir("<p>um</p>");
  fazer((tr) => tr.insertText(" bom", 3));
  estragar();
  estragar();
  expect(editor.commands.undo()).toBe(true);
  expect(texto()).toBe("um");
  expect(editor.commands.redo()).toBe(true);
  expect(texto()).toBe("um bom");
});

it("se só há passos assim, o texto fica como está, e eles não voltam", () => {
  abrir("<p>um</p>");
  estragar();
  editor.commands.undo();
  expect(texto()).toBe("um");
  expect(voltar(editor.state, "desfazer")).toBeNull();
});

it("“Desfazer” pelo menu do navegador passa pelo mesmo caminho", () => {
  abrir("<p>um</p>");
  fazer((tr) => tr.insertText(" bom", 3));
  estragar();
  const vistas: unknown[] = [];
  editor.on("transaction", ({ transaction }) => void vistas.push(doHistorico(transaction)));
  editor.view.dom.dispatchEvent(new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true }));
  expect(texto()).toBe("um");
  expect(vistas).toEqual(["desfazer"]);
});
