// @vitest-environment jsdom
// A linha que abre e fecha (R6m-1, polimento): o resumo à vista, o conteúdo guardado fechado, o foco e o selo.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { LinhaQueAbre } from "./LinhaQueAbre";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReturnType<typeof createRoot> | undefined;
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = undefined;
  document.body.innerHTML = "";
});
const montar = (el: React.ReactElement) => {
  const alvo = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(alvo);
  act(() => raiz!.render(el));
  return alvo;
};

describe("LinhaQueAbre", () => {
  it("fechada, mostra o nome e o resumo, e o conteúdo fica guardado (não some do documento)", () => {
    const alvo = montar(
      <LinhaQueAbre titulo="Cabeçalho" resumo="Título curto: X">
        <input aria-label="Dentro" defaultValue="escrito" />
      </LinhaQueAbre>,
    );
    const cabeca = alvo.querySelector("button")!;
    expect(cabeca.textContent).toContain("Cabeçalho");
    expect(cabeca.textContent).toContain("Título curto: X");
    expect(cabeca.getAttribute("aria-expanded")).toBe("false");
    const corpo = document.getElementById(cabeca.getAttribute("aria-controls")!)!;
    expect(corpo.hidden).toBe(true);
    // O que a pessoa escreveu continua lá, só não aparece.
    expect(corpo.querySelector<HTMLInputElement>("input")!.value).toBe("escrito");
  });

  it("clicar abre e fecha, e avisa quem a controla", () => {
    const avisos: boolean[] = [];
    const alvo = montar(
      <LinhaQueAbre titulo="Nota" aoAlternar={(a) => avisos.push(a)}>
        <p>Conteúdo</p>
      </LinhaQueAbre>,
    );
    const cabeca = alvo.querySelector("button")!;
    act(() => cabeca.click());
    expect(cabeca.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(cabeca.getAttribute("aria-controls")!)!.hidden).toBe(false);
    act(() => cabeca.click());
    expect(avisos).toEqual([true, false]);
  });

  it("aberta de início, e o selo aparece como etiqueta", () => {
    const alvo = montar(
      <LinhaQueAbre titulo="Folha" selo="Fora da abertura" abertaDeInicio>
        <p>x</p>
      </LinhaQueAbre>,
    );
    expect(alvo.querySelector("button")!.getAttribute("aria-expanded")).toBe("true");
    expect(alvo.querySelector(".ap-etiqueta")?.textContent).toBe("Fora da abertura");
  });

  it("controlada por quem a usa: só abre quando `aberta` manda", () => {
    const alvo = montar(
      <LinhaQueAbre titulo="Folha" aberta={false}>
        <p>x</p>
      </LinhaQueAbre>,
    );
    act(() => alvo.querySelector("button")!.click());
    expect(alvo.querySelector("button")!.getAttribute("aria-expanded")).toBe("false");
  });
});
