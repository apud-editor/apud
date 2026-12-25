// @vitest-environment jsdom
// R20b: o controle do zoom no rodapé, e o zoom do próprio WebView2, que tem de ficar desligado.
import { readFileSync } from "node:fs";
import { act } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { montagem } from "../pecas/montar-no-teste";
import ZoomNoRodape from "./ZoomNoRodape";
import { CHAVE_DO_ZOOM, definirZoom, lerZoom, mostrarZoom, zerarZoom } from "./zoom-do-texto";

describe("o zoom no rodapé (R20b)", () => {
  const m = montagem();
  beforeEach(() => {
    localStorage.clear();
    zerarZoom();
  });
  const botoes = () => Array.from(m.div.querySelectorAll("button"));
  const numero = () => botoes()[1].textContent;

  it("− 100% +: os sinais andam pelos degraus, e o número volta a 100%", async () => {
    await m.desenhar(<ZoomNoRodape />);
    expect(m.div.textContent).toBe("−100%+");
    await m.clicar(botoes()[2]);
    await m.clicar(botoes()[2]);
    expect(numero()).toBe("125%");
    expect(localStorage.getItem(CHAVE_DO_ZOOM)).toBe("125");
    await m.clicar(botoes()[1]);
    expect(numero()).toBe("100%");
    await m.clicar(botoes()[0]);
    expect(numero()).toBe("90%");
  });
  it("no limite, o sinal se apaga", async () => {
    definirZoom(80);
    await m.desenhar(<ZoomNoRodape />);
    expect(botoes().map((b) => b.getAttribute("aria-disabled") === "true")).toEqual([true, false, false]);
    await act(async () => definirZoom(150));
    expect(botoes().map((b) => b.getAttribute("aria-disabled") === "true")).toEqual([false, false, true]);
  });
  it("no meio da pinça, o número acompanha os dedos, e o tamanho guardado ainda não", async () => {
    await m.desenhar(<ZoomNoRodape />);
    await act(async () => mostrarZoom(113.4));
    expect(numero()).toBe("113%");
    expect(lerZoom()).toBe(100);
    await act(async () => mostrarZoom(null));
    expect(numero()).toBe("100%");
  });
  it("clicar nele não tira o cursor do texto", async () => {
    // No limite também: um botão `disabled` não avisaria do clique, e o foco se perderia.
    definirZoom(150);
    await m.desenhar(<ZoomNoRodape />);
    for (const b of botoes()) {
      expect(b.disabled).toBe(false);
      const ev = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
      b.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(true);
    }
  });
});

describe("o zoom do WebView2 (R20b)", () => {
  it("fica desligado: ele aumentaria o programa inteiro", () => {
    const conf = readFileSync("src-tauri/tauri.conf.json", "utf8");
    expect(conf).not.toMatch(/"zoomHotkeysEnabled":\s*true/);
  });
});
