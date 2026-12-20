// @vitest-environment jsdom
// A janelinha do DOI colado no "@" (R9a, W4): o foco começa no "Citar" quando a obra chega (o Enter cita, não fecha), e
// fechar sem citar (Esc, ✕ ou clique fora) tira o "@10…" do texto; só o "Deixar como texto" do erro o deixa lá.

import { Editor } from "@tiptap/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { tirarOColado } from "../editor/arroba";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import JanelinhaDoColado, { type CadastroPeloArroba } from "./JanelinhaDoColado";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obra = { id: "x", tipo: "artigo", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "A escuta", data: { ano: 2020 } } as unknown as Referencia;
const cadastro = (resposta: Awaited<ReturnType<CadastroPeloArroba["resolver"]>>): CadastroPeloArroba => ({
  resolver: () => Promise.resolve(resposta),
  montar: () => Promise.resolve(null),
  salvar: (r) => r,
  conferir: () => {},
});

describe("a janelinha do DOI colado", () => {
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
  const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === texto) as HTMLButtonElement | undefined;

  it("quando a obra chega, o foco vai para o Citar (e não fica no ✕)", async () => {
    const aoFechar = vi.fn();
    await act(async () =>
      raiz.render(
        <JanelinhaDoColado
          colado={{ tipo: "doi", doi: "10.1038/x" }}
          cadastro={cadastro({ tipo: "achou", referencia: obra, avisos: [], origem: "crossref" } as never)}
          posicao={{ x: 10, y: 10, acima: 4 }}
          aoCitar={() => {}}
          aoConferir={() => {}}
          aoFechar={aoFechar}
          aoDeixar={() => {}}
        />,
      ),
    );
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    expect(document.activeElement).toBe(botao("Citar"));
  });

  it("no erro, o foco vai para o Deixar como texto, que não é o mesmo que fechar", async () => {
    const aoFechar = vi.fn();
    const aoDeixar = vi.fn();
    await act(async () =>
      raiz.render(
        <JanelinhaDoColado
          colado={{ tipo: "doi", doi: "10.1038/x" }}
          cadastro={cadastro({ tipo: "erro", mensagem: "Não achei." })}
          posicao={{ x: 10, y: 10, acima: 4 }}
          aoCitar={() => {}}
          aoConferir={() => {}}
          aoFechar={aoFechar}
          aoDeixar={aoDeixar}
        />,
      ),
    );
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    expect(document.activeElement).toBe(botao("Deixar como texto"));
    await act(async () => void botao("Deixar como texto")!.click());
    expect(aoDeixar).toHaveBeenCalledTimes(1);
    expect(aoFechar).not.toHaveBeenCalled();
  });
});

describe("fechar sem citar tira o “@…” do texto", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  it("o trecho sai e o resto da frase fica", () => {
    editor = new Editor({
      element: document.createElement("div"),
      extensions: extensoesDoApud(new ControleDaBarra()),
      content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Segundo @10.1038/x, a escuta" }] }]),
    });
    const de = 1 + "Segundo ".length;
    const texto = "@10.1038/x";
    editor.commands.setTextSelection(de + texto.length);
    const tr = tirarOColado(editor.state, { de, ate: de + texto.length, texto });
    expect(tr).not.toBeNull();
    editor.view.dispatch(tr!);
    expect(editor.state.doc.textContent).toBe("Segundo , a escuta");
    expect(editor.state.selection.from).toBe(de);
  });

  it("se o trecho sumiu, nada muda", () => {
    editor = new Editor({
      element: document.createElement("div"),
      extensions: extensoesDoApud(new ControleDaBarra()),
      content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Segundo a escuta" }] }]),
    });
    expect(tirarOColado(editor.state, { de: 9, ate: 19, texto: "@10.1038/x" })).toBeNull();
  });
});
