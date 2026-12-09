// 17b: abrir um endereço da janela "Sobre" no navegador.

import { afterEach, describe, expect, it, vi } from "vitest";

const openUrl = vi.fn(async () => {});
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl }));

import { abrirNoNavegadorDoSistema, ehEnderecoDaInternet } from "./abrir-endereco";

afterEach(() => {
  vi.unstubAllGlobals();
  openUrl.mockClear();
});

describe("abrir um endereço no navegador", () => {
  it("só endereços da internet", () => {
    expect(ehEnderecoDaInternet("https://typst.app")).toBe(true);
    expect(ehEnderecoDaInternet("http://exemplo.org/a")).toBe(true);
    expect(ehEnderecoDaInternet("file:///C:/Windows/System32/calc.exe")).toBe(false);
    expect(ehEnderecoDaInternet("javascript:alert(1)")).toBe(false);
  });

  it("no programa, abre pelo plugin opener", async () => {
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {} });
    expect(await abrirNoNavegadorDoSistema("https://typst.app")).toBe(true);
    expect(openUrl).toHaveBeenCalledWith("https://typst.app");
  });

  it("na prévia do navegador, não faz nada: o clique segue para a aba nova", async () => {
    vi.stubGlobal("window", {});
    expect(await abrirNoNavegadorDoSistema("https://typst.app")).toBe(false);
    expect(openUrl).not.toHaveBeenCalled();
  });

  it("no programa, um endereço que não é da internet não abre", async () => {
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {} });
    expect(await abrirNoNavegadorDoSistema("file:///C:/algo.exe")).toBe(false);
    expect(openUrl).not.toHaveBeenCalled();
  });
});
