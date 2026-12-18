// @vitest-environment jsdom
// Colar levando a obra (R6j, M-17): depois do colar que trouxe obras, o aviso conta o que entrou e o "Desfazer" tira o
// trecho colado e as obras. Se o texto mudou depois do colar, o "Desfazer" não mexe nele.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import type { Referencia } from "../documento/modelo";
import Editor from "./Editor";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import { mudarConfiguracao } from "./historico-unico";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const silva: Referencia = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Alfa", data: { ano: 2019 } };
const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "" }] }] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const atributo = (v: unknown) => JSON.stringify(v).replace(/"/g, "&quot;");
const colado = `<p data-pm-slice="1 1 []">veja <span class="citacao" data-citacao="${atributo({ tipo: "parenteses", obras: [{ referencia: "silva" }] })}" data-obras="${atributo([silva])}">(SILVA, 2019)</span></p>`;

describe("o Desfazer do colar que trouxe obras (R6j)", () => {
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
    limparOsAvisos();
  });

  async function abrir() {
    const obras: Referencia[] = [];
    const desfazer = vi.fn(() => void obras.splice(0));
    const aoColarObras = vi.fn((levadas: Referencia[]) => {
      obras.push(...levadas);
      return { trocas: {}, aviso: "A obra Silva (2019) entrou neste trabalho.", desfazer };
    });
    await act(async () =>
      raiz.render(
        <>
          <Editor inicial={inicial} lerReferencias={() => obras} aoColarObras={aoColarObras} />
          <LugarDosAvisos />
        </>,
      ),
    );
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    const editor = (texto as unknown as { editor: EditorTipTap }).editor;
    await act(async () => {
      editor.view.pasteHTML(colado, { clipboardData: null } as unknown as ClipboardEvent);
      await espera(10);
    });
    return { editor, obras, desfazer, aoColarObras };
  }
  const citacoes = (editor: EditorTipTap) => {
    let n = 0;
    editor.state.doc.descendants((no) => void (no.type.name === "citacao" && n++));
    return n;
  };
  const botao = (rotulo: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent === rotulo);

  it("o aviso conta o que entrou, e o Desfazer tira o colado e as obras", async () => {
    const { editor, obras, desfazer, aoColarObras } = await abrir();
    expect(aoColarObras).toHaveBeenCalledWith([silva]);
    expect(citacoes(editor)).toBe(1);
    expect(obras).toHaveLength(1);
    expect(div.textContent).toContain("A obra Silva (2019) entrou neste trabalho.");
    await act(async () => botao("Desfazer")!.click());
    expect(citacoes(editor)).toBe(0);
    expect(desfazer).toHaveBeenCalledTimes(1);
    expect(obras).toHaveLength(0);
  });

  it("se o texto mudou depois do colar, o Desfazer não mexe nele nem tira as obras", async () => {
    const { editor, obras, desfazer } = await abrir();
    await act(async () => void editor.view.dispatch(editor.state.tr.insertText(" mais")));
    await act(async () => botao("Desfazer")!.click());
    expect(citacoes(editor)).toBe(1);
    expect(desfazer).not.toHaveBeenCalled();
    expect(obras).toHaveLength(1);
    expect(div.textContent).toContain("Use Ctrl+Z");
  });

  it("se a configuração mudou depois do colar, o Desfazer recusa em vez de desfazê-la (R6k-2)", async () => {
    const { editor, obras, desfazer } = await abrir();
    await act(async () => void mudarConfiguracao(editor.view, 12, () => 14));
    await act(async () => botao("Desfazer")!.click());
    expect(citacoes(editor)).toBe(1);
    expect(desfazer).not.toHaveBeenCalled();
    expect(obras).toHaveLength(1);
    expect(div.textContent).toContain("Use Ctrl+Z");
  });
});
