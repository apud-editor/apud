// @vitest-environment jsdom
// O idioma de um trecho nos textos da Abertura (3n-4d): Alt+L no campo abre a janelinha, e escolher marca o trecho.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { TrechoDeTexto } from "../documento/modelo";
import CampoDeParagrafos from "./CampoDeParagrafos";
import { limparOsAvisos, LugarDosAvisos } from "../pecas/Aviso";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("Alt+L num texto da Abertura", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let ultimo: TrechoDeTexto[][] | null;

  beforeEach(() => {
    // O jsdom não mede texto: o ProseMirror pede os retângulos do trecho para pôr a janelinha embaixo dele.
    const retangulo = { left: 10, right: 40, top: 10, bottom: 30, width: 30, height: 20, x: 10, y: 10 };
    window.scrollBy = () => {};
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    ultimo = null;
  });
  afterEach(() => {
    act(() => limparOsAvisos());
    act(() => raiz.unmount());
    div.remove();
  });

  it("abre a janelinha com a palavra do cursor, e escolher um idioma marca o trecho", async () => {
    await act(async () => raiz.render(<CampoDeParagrafos id="epigrafe" rotulo="Epígrafe" inicial={[[{ texto: "Nothing" }]]} aoMudar={(p) => (ultimo = p)} autoFocar />));
    const campo = div.querySelector<HTMLElement>(".campo-da-abertura")!;
    expect(div.querySelector(".janelinha-idioma")).toBeNull();
    // O Alt+L de outro jeito (com Ctrl, o AltGr) não abre nada.
    await act(async () => campo.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL", altKey: true, ctrlKey: true, bubbles: true })));
    expect(div.querySelector(".janelinha-idioma")).toBeNull();
    // Cursor na palavra: o foco do campo está no fim do texto.
    await act(async () => campo.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL", altKey: true, bubbles: true })));
    const janelinha = document.querySelector(".janelinha-idioma");
    expect(janelinha).not.toBeNull();
    expect(janelinha!.querySelector(".jt-termo")?.textContent).toContain("Nothing");
    await act(async () => Array.from(janelinha!.querySelectorAll<HTMLButtonElement>(".ji-idioma")).find((b) => b.textContent === "Inglês")!.click());
    expect(document.querySelector(".janelinha-idioma")).toBeNull();
    expect(ultimo).toEqual([[{ texto: "Nothing", idioma: "en" }]]);
  });

  it("sem palavra no cursor, um aviso diz o que fazer (no canto de baixo, R6a), e a janelinha não abre", async () => {
    await act(async () =>
      raiz.render(
        <>
          <CampoDeParagrafos id="epigrafe" rotulo="Epígrafe" inicial={[[{ texto: "Um " }]]} aoMudar={(p) => (ultimo = p)} autoFocar />
          <LugarDosAvisos />
        </>,
      ),
    );
    const campo = div.querySelector<HTMLElement>(".campo-da-abertura")!;
    await act(async () => campo.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL", altKey: true, bubbles: true })));
    expect(document.querySelector(".janelinha-idioma")).toBeNull();
    expect(document.querySelector('.ap-aviso[role="status"]')?.textContent).toMatch(/cursor numa palavra/);
  });
});
