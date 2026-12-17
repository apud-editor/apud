// @vitest-environment jsdom
// O mouse e o teclado no modo foco (R6d): digitar tira tudo da tela; mexer o mouse traz "Sair do foco", as palavras e o "Salvo".

import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mouseMexeu, PASSO_DO_MOUSE, useFocoNaTela } from "./useFocoNaTela";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Tela({ ativo }: { ativo: boolean }) {
  const raiz = useRef<HTMLDivElement>(null);
  useFocoNaTela(ativo, raiz);
  return <div ref={raiz} id="tela" />;
}

const mouse = (x: number, y: number) => document.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: y, bubbles: true }));
const tecla = (key: string) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

describe("o mouse e o teclado no modo foco", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const tela = () => document.getElementById("tela")!;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  it("só vale em foco: fora dele, a tela não leva o atributo e nada o muda", () => {
    act(() => raiz.render(<Tela ativo={false} />));
    expect(tela().dataset.focoMouse).toBeUndefined();
    act(() => tecla("a"));
    expect(tela().dataset.focoMouse).toBeUndefined();
  });

  it("entra com o mouse à vista (quem entrou pelo botão vê onde sair) e digitar tira tudo", () => {
    act(() => raiz.render(<Tela ativo />));
    expect(tela().dataset.focoMouse).toBe("1");
    act(() => tecla("a"));
    expect(tela().dataset.focoMouse).toBe("0");
  });

  it("as setas, o Enter e o Tab também tiram tudo; Shift, Ctrl e Alt sozinhos não", () => {
    for (const quieta of ["Shift", "Control", "Alt", "Meta", "CapsLock"]) {
      act(() => raiz.render(<Tela ativo />));
      act(() => tecla(quieta));
      expect(tela().dataset.focoMouse, quieta).toBe("1");
    }
    for (const tecleira of ["ArrowDown", "Enter", "Tab", "Backspace", "ç"]) {
      act(() => tecla("Alt"));
      act(() => mouse(10, 10));
      act(() => mouse(40, 40));
      expect(tela().dataset.focoMouse, "antes").toBe("1");
      act(() => tecla(tecleira));
      expect(tela().dataset.focoMouse, tecleira).toBe("0");
    }
  });

  it("mexer o mouse traz tudo de volta", () => {
    act(() => raiz.render(<Tela ativo />));
    act(() => mouse(100, 100)); // o primeiro aviso só marca onde o mouse está
    act(() => tecla("a"));
    expect(tela().dataset.focoMouse).toBe("0");
    act(() => mouse(140, 160));
    expect(tela().dataset.focoMouse).toBe("1");
  });

  it("o aviso de “mexeu” que o navegador manda quando o texto rola por baixo do mouse parado não conta", () => {
    act(() => raiz.render(<Tela ativo />));
    act(() => mouse(100, 100));
    act(() => tecla("a"));
    // O texto rolou (a linha do cursor subiu) e o navegador avisou, no mesmo lugar, ou a menos de 3 px.
    act(() => mouse(100, 100));
    act(() => mouse(101, 102));
    expect(tela().dataset.focoMouse).toBe("0");
    act(() => mouse(100 + PASSO_DO_MOUSE, 100));
    expect(tela().dataset.focoMouse).toBe("1");
  });

  it("ao sair do foco, o atributo sai da tela e os ouvintes também", () => {
    act(() => raiz.render(<Tela ativo />));
    act(() => raiz.render(<Tela ativo={false} />));
    expect(tela().dataset.focoMouse).toBeUndefined();
    act(() => tecla("a"));
    expect(tela().dataset.focoMouse).toBeUndefined();
  });

  it("mouseMexeu: só andar de verdade conta", () => {
    expect(mouseMexeu({ x: 0, y: 0 }, { x: 1, y: 1 })).toBe(false);
    expect(mouseMexeu({ x: 0, y: 0 }, { x: 3, y: 0 })).toBe(true);
    expect(mouseMexeu({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(false);
  });
});
