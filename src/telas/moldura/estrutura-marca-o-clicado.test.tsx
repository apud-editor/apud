// @vitest-environment jsdom
// R20a: clicar em REFERÊNCIAS marcava o item seguinte (o cursor caía no bloco de baixo). E selecionar a lista inteira
// faria a próxima tecla apagá-la.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { describe, expect, it, vi } from "vitest";
import { carregarPerfil } from "../../../scripts/prova-lib";
import type { Bloco } from "../../documento/modelo";
import { blocosDoEditor, editorDosBlocos, NO_DA_LISTA_DE_REFERENCIAS } from "../../documento/tiptap";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "../../editor/extensoes";
import { TitulosDoTrabalho } from "../../editor/titulos";
import Estrutura from "./Estrutura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a Estrutura marca o que foi clicado", () => {
  it("nas Referências: marca as Referências, a lista continua lá depois de uma tecla, e a tela sabe o lugar", async () => {
    const blocos: Bloco[] = [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Texto." }] },
      { tipo: "referencias" },
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Depois" }] },
    ] as Bloco[];
    const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    editor.commands.setTextSelection(3);
    const div = document.createElement("div");
    const raiz = createRoot(div);
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarPerfil("abnt.txt").modelo, "tcc");
    const aoIr = vi.fn();
    await act(async () => raiz.render(<Estrutura blocos={blocosDoEditor(editor.getJSON())} editor={editor} aparencia={new AparenciaDaNorma()} titulos={titulos} aoEsconder={() => {}} aoIrAoBloco={aoIr} />));
    const itens = () => Array.from(div.querySelectorAll<HTMLButtonElement>(".md-estrutura__item"));
    await act(async () => itens()[1].click());
    expect(itens().map((i) => i.hasAttribute("data-marcado"))).toEqual([false, true, false]);
    expect(aoIr).toHaveBeenCalledWith(2);
    await act(async () => void editor.view.dispatch(editor.state.tr.insertText("x")));
    expect((editor.getJSON().content ?? []).map((b) => b.type)).toContain(NO_DA_LISTA_DE_REFERENCIAS);
    act(() => raiz.unmount());
    editor.destroy();
  });
});
