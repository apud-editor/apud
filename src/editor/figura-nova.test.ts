// @vitest-environment jsdom
// A figura nova (R27o-1, itens 6 e 7): o título fica à vista quando a imagem ganha o tamanho dela, e a espera da leitura só começa
// com o arquivo escolhido. As teclas da legenda são testadas num Chrome de verdade (testes/navegador/pecas-no-texto.test.ts).

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { inserirFigura } from "./ilustracoes";
import { escolherArquivo } from "./imagens";
import { manterOTituloAVista } from "./voltar-ao-texto";

describe("a figura nova", () => {
  let editor: Editor | undefined;
  afterEach(() => {
    editor?.destroy();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  async function comAFigura(antesDeChegar?: (e: Editor) => void) {
    const folha = document.body.appendChild(document.createElement("main"));
    folha.className = "folha";
    const rolou = vi.fn();
    editor = new Editor({
      element: folha.appendChild(document.createElement("div")),
      extensions: extensoesDoApud(new ControleDaBarra()),
      content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }]),
    });
    editor.on("transaction", ({ transaction }) => void (transaction.scrolledIntoView && rolou()));
    editor.view.dispatch(inserirFigura(editor.state, "foto-1"));
    rolou.mockClear();
    // A imagem chega depois, e empurra o título para baixo da folha.
    let chegou = () => {};
    const img = document.createElement("img");
    img.decode = () => new Promise<void>((f) => (chegou = f));
    editor.view.dom.querySelector("figure")!.querySelector("div")!.append(img);
    vi.spyOn(folha, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 100, 800, 500));
    vi.spyOn(editor.view, "coordsAtPos").mockReturnValue({ top: 900, bottom: 920, left: 0, right: 0 });
    const fim = manterOTituloAVista(editor);
    expect(rolou).not.toHaveBeenCalled();
    antesDeChegar?.(editor);
    chegou();
    await fim;
    await new Promise((f) => setTimeout(f, 40));
    return rolou;
  }

  it("o título volta à vista quando a imagem acaba de crescer", async () => {
    expect((await comAFigura()).mock.calls.length).toBe(1);
  });

  it("se a pessoa já foi escrever noutro lugar, a folha fica parada", async () => {
    const rolou = await comAFigura((e) => e.commands.setTextSelection(2));
    expect(rolou).not.toHaveBeenCalled();
  });

  it("a espera da leitura começa com o arquivo escolhido, e não com a janela aberta", async () => {
    let campo: HTMLInputElement | undefined;
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      campo = this;
    });
    const comecou = vi.fn();
    const lido = escolherArquivo("image/png", async (a) => a.name, comecou);
    expect(comecou).not.toHaveBeenCalled();
    Object.defineProperty(campo!, "files", { value: [new File(["x"], "foto.png")] });
    campo!.onchange!(new Event("change"));
    expect(comecou).toHaveBeenCalledTimes(1);
    expect(await lido).toBe("foto.png");
    const desistiu = escolherArquivo("image/png", async (a) => a.name, comecou);
    campo!.oncancel!(new Event("cancel"));
    expect(await desistiu).toBeNull();
    expect(comecou).toHaveBeenCalledTimes(1);
  });
});
