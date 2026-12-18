// @vitest-environment jsdom
// A janelinha do idioma de um trecho (3n-4d): os seis idiomas, o que já está marcado, tirar a marca e fechar.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import type { TrechoDoIdioma } from "./idioma-na-tela";
import JanelinhaDoIdioma from "./JanelinhaDoIdioma";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a janelinha do idioma", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let escolhido: string | null;
  let tirou: boolean;
  let fechou: boolean;

  const abrir = async (idioma: string | null) => {
    escolhido = null;
    tirou = false;
    fechou = false;
    const trecho: TrechoDoIdioma = { from: 1, to: 8, texto: "le soin", idioma };
    const estado: EstadoDaMarcaDoIndice<TrechoDoIdioma> = { aberta: true, chave: 1, trecho, posicao: { x: 10, y: 10, acima: 0 } };
    await act(async () => raiz.render(<JanelinhaDoIdioma estado={estado} aoEscolher={(c) => (escolhido = c)} aoTirar={() => (tirou = true)} aoFechar={() => (fechou = true)} />));
  };
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  // A janelinha (peça `Janelinha`) e a lista dela desenham num portal em `document.body`.
  const botoes = () => Array.from(document.querySelectorAll<HTMLElement>("[data-linha]"));
  const tecla = (alvo: EventTarget, key: string) =>
    act(async () => {
      alvo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });

  it("mostra o trecho e os seis idiomas do Apud, nenhum marcado quando o trecho ainda não tem idioma", async () => {
    await abrir(null);
    expect(document.querySelector(".jx-trecho")?.textContent).toContain("le soin");
    expect(botoes().map((b) => b.textContent)).toEqual(["Português", "Inglês", "Espanhol", "Francês", "Italiano", "Alemão"]);
    expect(botoes().every((b) => !b.hasAttribute("data-marcado"))).toBe(true);
    expect(document.body.textContent).not.toContain("Tirar a marca");
    // O foco começa no primeiro.
    expect(document.activeElement).toBe(botoes()[0]);
  });

  it("escolher um idioma entrega o código dele", async () => {
    await abrir(null);
    await act(async () => botoes()[3].click());
    expect(escolhido).toBe("fr");
  });

  it("num trecho já marcado, o idioma dele aparece marcado e com o foco, e há “Tirar a marca”", async () => {
    await abrir("it");
    expect(botoes().map((b) => b.hasAttribute("data-marcado"))).toEqual([false, false, false, false, true, false]);
    expect(document.activeElement).toBe(botoes()[4]);
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Tirar a marca")!.click());
    expect(tirou).toBe(true);
  });

  it("as setas andam pela lista, voltando ao começo e ao fim", async () => {
    await abrir(null);
    await tecla(botoes()[0], "ArrowDown");
    expect(document.activeElement).toBe(botoes()[1]);
    await tecla(botoes()[1], "ArrowUp");
    await tecla(botoes()[0], "ArrowUp");
    expect(document.activeElement).toBe(botoes()[5]);
    await tecla(botoes()[5], "ArrowDown");
    expect(document.activeElement).toBe(botoes()[0]);
  });

  it("Esc e um clique fora fecham sem mudar nada", async () => {
    await abrir("en");
    await tecla(document, "Escape");
    expect(fechou).toBe(true);
    expect(escolhido).toBeNull();
    fechou = false;
    await act(async () => document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(fechou).toBe(true);
    expect(escolhido).toBeNull();
    expect(tirou).toBe(false);
  });
});
