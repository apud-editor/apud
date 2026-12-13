// @vitest-environment jsdom
// R2d-1, item M-51: o menu "Levar…" fecha como os outros menus. Clicar fora fecha, o Esc fecha com o foco em qualquer
// item (e devolve o foco ao botão), e as setas andam pelos itens. Antes, clicar fora não fechava, o Esc só fechava com
// o foco no botão, e as setas não faziam nada.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import LevarObras from "./LevarObras";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obra = { id: "a", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "A." }], titulo: "Um livro", data: { ano: 2020 } } as unknown as Referencia;

describe("o menu “Levar…” (M-51)", () => {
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

  const montar = () =>
    act(async () =>
      raiz.render(
        <div>
          <p id="fora">Fora do menu</p>
          <LevarObras obras={[obra]} nomeDoArquivo="Obras" aoAvisar={() => {}} levar={async () => null} />
        </div>,
      ),
    );
  const botao = () => div.querySelector<HTMLButtonElement>("button[aria-haspopup=menu]")!;
  const itens = () => Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  const apertar = (alvo: Element, key: string) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
  const abrirComOMouse = async () => {
    await act(async () => botao().click());
    expect(itens()).toHaveLength(3);
  };

  it("clicar fora do menu o fecha", async () => {
    await montar();
    await abrirComOMouse();
    await act(async () => void document.getElementById("fora")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(itens()).toHaveLength(0);
    expect(botao().getAttribute("aria-expanded")).toBe("false");
  });

  it("clicar dentro do menu (num formato) não o fecha antes de escolher", async () => {
    await montar();
    await abrirComOMouse();
    await act(async () => void itens()[0].dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(itens()).toHaveLength(3);
  });

  it("o Esc fecha com o foco em qualquer item e devolve o foco ao botão", async () => {
    await montar();
    await abrirComOMouse();
    await act(async () => itens()[2].focus());
    await apertar(itens()[2], "Escape");
    expect(itens()).toHaveLength(0);
    expect(document.activeElement).toBe(botao());
  });

  it("a seta para baixo, no botão, abre o menu e põe o foco no primeiro formato", async () => {
    await montar();
    await apertar(botao(), "ArrowDown");
    expect(itens()).toHaveLength(3);
    expect(document.activeElement).toBe(itens()[0]);
  });

  it("as setas andam pelos itens, dando a volta; Home e End vão às pontas", async () => {
    await montar();
    await apertar(botao(), "ArrowDown");
    await apertar(itens()[0], "ArrowDown");
    expect(document.activeElement).toBe(itens()[1]);
    await apertar(itens()[1], "ArrowDown");
    await apertar(itens()[2], "ArrowDown");
    expect(document.activeElement).toBe(itens()[0]);
    await apertar(itens()[0], "ArrowUp");
    expect(document.activeElement).toBe(itens()[2]);
    await apertar(itens()[2], "Home");
    expect(document.activeElement).toBe(itens()[0]);
    await apertar(itens()[0], "End");
    expect(document.activeElement).toBe(itens()[2]);
  });

  it("o Tab sai do menu e o fecha; os itens não entram na ordem do Tab", async () => {
    await montar();
    await apertar(botao(), "ArrowDown");
    expect(itens().every((i) => i.tabIndex === -1)).toBe(true);
    await apertar(itens()[0], "Tab");
    expect(itens()).toHaveLength(0);
  });
});
