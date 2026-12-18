// @vitest-environment jsdom
// R2d-1, item M-51: o menu de exportar as obras fecha como os outros menus. Desde a R6j ele é a peça `Menu` e se chama
// "Exportar…": clicar fora fecha, o Esc fecha e devolve o foco ao botão, as setas andam pelos formatos, e escolher um
// formato exporta e avisa.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import LevarObras from "./LevarObras";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obra = { id: "a", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "A." }], titulo: "Um livro", data: { ano: 2020 } } as unknown as Referencia;

describe("o menu “Exportar…” das obras (M-51, R6j)", () => {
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

  const montar = (levar: (n: string, t: string) => Promise<string | null> = async () => null) =>
    act(async () =>
      raiz.render(
        <div>
          <p id="fora">Fora do menu</p>
          <LevarObras obras={[obra]} nomeDoArquivo="Obras" levar={levar} />
          <LugarDosAvisos />
        </div>,
      ),
    );
  const botao = () => div.querySelector<HTMLButtonElement>("button[aria-haspopup=menu]")!;
  const itens = () => Array.from(document.body.querySelectorAll<HTMLElement>("[data-linha]"));
  const abrirComOMouse = async () => {
    await act(async () => botao().click());
    expect(itens().map((i) => i.textContent)).toEqual([expect.stringContaining("CSL-JSON"), expect.stringContaining("BibTeX"), expect.stringContaining("RIS")]);
  };

  it("o botão se chama “Exportar…” e o menu diz para que serve cada formato", async () => {
    await montar();
    expect(botao().textContent).toContain("Exportar…");
    await abrirComOMouse();
    expect(itens()[0].textContent).toContain("Não perde nada");
  });

  it("clicar fora do menu o fecha", async () => {
    await montar();
    await abrirComOMouse();
    await act(async () => void document.getElementById("fora")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(itens()).toHaveLength(0);
    expect(botao().getAttribute("aria-expanded")).toBe("false");
  });

  it("o Esc fecha e devolve o foco ao botão", async () => {
    await montar();
    await abrirComOMouse();
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(itens()).toHaveLength(0);
    expect(document.activeElement).toBe(botao());
  });

  it("escolher um formato exporta as obras e avisa onde o arquivo ficou", async () => {
    const levar = vi.fn(async () => "C:\\Obras.json");
    await montar(levar);
    await abrirComOMouse();
    await act(async () => itens()[0].click());
    await act(async () => new Promise((r) => setTimeout(r, 50)));
    expect(levar).toHaveBeenCalledWith("Obras.json", expect.stringContaining("Silva"));
    expect(itens()).toHaveLength(0);
    expect(div.textContent).toContain("Exportei 1 obra em CSL-JSON para C:\\Obras.json.");
  });
});
