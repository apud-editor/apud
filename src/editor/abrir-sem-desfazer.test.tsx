// @vitest-environment jsdom
// R14a (item 5): abrir um trabalho não deixa nada para desfazer. Antes, o corte do número escrito à mão nos títulos e a linha
// vazia que o Tiptap põe depois das referências entravam no histórico, e o primeiro Ctrl+Z devolvia o número repetido.

import { act, createRef, type MutableRefObject } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Editor from "./Editor";
import type { ComandosDoEditor } from "./comandos";
import { TitulosDoTrabalho } from "./titulos";
import { podeDesfazer } from "./historico-unico";
import { carregarPerfil } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { modelo: abnt } = carregarPerfil("abnt.txt");
const paragrafo: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Texto." }] };

let raiz: Root;
let div: HTMLDivElement;
beforeEach(() => {
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});

async function abrir(blocos: Bloco[], titulos = new TitulosDoTrabalho()) {
  titulos.mudar(abnt, "disciplina");
  const comandos = createRef() as MutableRefObject<ComandosDoEditor | null>;
  await act(async () => raiz.render(<Editor inicial={blocos} titulos={titulos} comandos={comandos} />));
  await act(() => new Promise((ok) => setTimeout(ok, 30)));
  const editor = (div.querySelector(".ProseMirror") as HTMLElement & { editor: import("@tiptap/core").Editor }).editor;
  return { editor, titulos };
}

describe("abrir um trabalho", () => {
  it("com um número escrito à mão no título: o número sai, e não há o que desfazer", async () => {
    const { editor } = await abrir([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "1 Introdução" }] } as Bloco, paragrafo]);
    expect(editor.state.doc.firstChild!.textContent).toBe("Introdução");
    expect(podeDesfazer(editor.state)).toBe(false);
  });

  it("com um texto que termina nas referências: a linha do fim entra, e não há o que desfazer", async () => {
    const { editor } = await abrir([paragrafo, { tipo: "referencias" } as Bloco]);
    await act(async () => editor.view.dispatch(editor.state.tr.setMeta("qualquer", true)));
    expect(editor.state.doc.lastChild!.type.name).toBe("paragraph");
    expect(podeDesfazer(editor.state)).toBe(false);
  });

  it("escrever volta a dar o que desfazer", async () => {
    const { editor } = await abrir([paragrafo, { tipo: "referencias" } as Bloco]);
    await act(async () => editor.view.dispatch(editor.state.tr.insertText("x", 1)));
    expect(podeDesfazer(editor.state)).toBe(true);
  });

  it("trocar o modelo continua sendo um passo que se desfaz", async () => {
    const titulos = new TitulosDoTrabalho();
    const { editor } = await abrir([paragrafo], titulos);
    // Um título com número entra sem passar pelo histórico, como se o modelo de antes não numerasse.
    await act(async () => editor.view.dispatch(editor.state.tr.insert(0, editor.schema.nodes.heading.create({ level: 1 }, editor.schema.text("1 Método"))).setMeta("addToHistory", false)));
    expect(podeDesfazer(editor.state)).toBe(false);
    await act(async () => titulos.mudar({ ...abnt }, "disciplina"));
    expect(editor.state.doc.firstChild!.textContent).toBe("Método");
    expect(podeDesfazer(editor.state)).toBe(true);
  });
});
