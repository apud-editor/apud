// @vitest-environment jsdom
// M-14 (R2d-2): as barras do bloco (tabela, figura, índice, página em branco) flutuam sobre o alto da área de trabalho. Quando o
// foco vai para a Abertura (clicar na capa), a barra do bloco que ficou selecionado no texto sai de cima dela: ela não pode tapar
// a linha da Abertura nem receber o clique do "Adicionar à abertura". Voltando ao texto, ou mexendo na própria barra, ela fica.

import { Editor } from "@tiptap/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import BarraDaPaginaEmBranco from "./BarraDaPaginaEmBranco";
import BarrasDoBloco from "./BarrasDoBloco";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("as barras do bloco e a Abertura", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;
  beforeEach(async () => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paginaEmBranco" }]) });
    act(() => void editor.commands.setNodeSelection(0));
    // O mesmo desenho da tela: o quadro das barras e a folha (com a Abertura e o texto) são irmãos dentro das colunas.
    await act(async () =>
      raiz.render(
        <div className="colunas">
          <BarrasDoBloco editor={editor}>
            <BarraDaPaginaEmBranco editor={editor} soDeFrente />
          </BarrasDoBloco>
          <div className="folha">
            <section className="ab" aria-label="Abertura do trabalho" tabIndex={-1}>
              <button type="button" className="ab-adicionar">Adicionar à abertura</button>
            </section>
          </div>
        </div>,
      ),
    );
  });
  // O editor de verdade (a folha de papel) fica dentro da folha, ao lado da Abertura.
  const texto = () => {
    const dom = editor.view.dom as HTMLElement;
    if (!dom.isConnected) {
      dom.tabIndex = 0;
      div.querySelector(".folha")!.appendChild(dom);
    }
    return dom;
  };
  afterEach(() => {
    act(() => raiz.unmount());
    editor.destroy();
    div.remove();
  });
  const quadro = () => div.querySelector<HTMLElement>(".contexto-flutuante")!;
  const focar = (el: HTMLElement) => act(() => el.focus());

  it("a barra do bloco aparece com o bloco selecionado", () => {
    expect(quadro().hidden).toBe(false);
    expect(div.querySelector("[role=toolbar]")).not.toBeNull();
  });

  it("some quando o foco vai para a Abertura (a seção ou um botão dela)", () => {
    focar(div.querySelector<HTMLElement>("section.ab")!);
    expect(quadro().hidden).toBe(true);
    focar(div.querySelector<HTMLElement>(".ab-adicionar")!);
    expect(quadro().hidden).toBe(true);
  });

  it("volta quando o foco volta ao texto", () => {
    focar(div.querySelector<HTMLElement>(".ab-adicionar")!);
    expect(quadro().hidden).toBe(true);
    focar(texto());
    expect(quadro().hidden).toBe(false);
  });

  it("fica quando o foco está na própria barra (mexer numa caixa dela não a esconde)", () => {
    focar(div.querySelector<HTMLElement>("input[type=checkbox]")!);
    expect(quadro().hidden).toBe(false);
  });
});
