// @vitest-environment jsdom
// R8g, linha 27: o resumo da linha "Abertura" diz quantas partes tem quando os nomes não cabem na largura que sobra.
// O jsdom não mede nada: a largura vem de mentira, pelas funções que o componente lê.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BlocoDaAbertura } from "../documento/modelo";
import ResumoDaAbertura, { quantasPartes } from "./ResumoDaAbertura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const blocos = [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica" }, { tipo: "errata", referencia: [], linhas: [] }, { tipo: "sumario" }, { tipo: "sumario" }, { tipo: "sumario" }] as unknown as BlocoDaAbertura[];

describe("ResumoDaAbertura", () => {
  let div: HTMLDivElement;
  let raiz: Root;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    vi.restoreAllMocks();
  });
  const largura = (caixa: number, nomes: number) => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(caixa);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(nomes);
  };
  const texto = () => div.querySelector(".ab-recolhida-nomes")!.firstChild!.textContent;

  it("quando os nomes cabem, mostra os nomes", () => {
    largura(600, 300);
    act(() => raiz.render(<ResumoDaAbertura blocos={blocos} />));
    expect(texto()).toBe("capa, folha de rosto, ficha catalográfica, errata…");
  });
  it("quando os nomes não cabem, diz quantas partes tem, e não corta o nome", () => {
    largura(120, 300);
    act(() => raiz.render(<ResumoDaAbertura blocos={blocos} />));
    expect(texto()).toBe("· 7 partes");
  });
  it("sem nada antes do texto, a frase de sempre, qualquer que seja a largura", () => {
    largura(10, 300);
    act(() => raiz.render(<ResumoDaAbertura blocos={[]} />));
    expect(texto()).toBe("nada antes do texto");
  });
  it("a conta no singular e no plural", () => {
    expect(quantasPartes(1)).toBe("1 parte");
    expect(quantasPartes(7)).toBe("7 partes");
  });
});
