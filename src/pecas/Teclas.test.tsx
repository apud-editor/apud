// @vitest-environment jsdom
// R11d: a peça das teclas, e a regra de que tecla desenhada só se escreve nela.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { Teclas } from "./Teclas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const desenhar = (no: React.ReactNode) => {
  const div = document.createElement("div");
  const raiz = createRoot(div);
  act(() => raiz.render(no));
  return div;
};

describe("a peça Teclas (R11d)", () => {
  it("duas teclas juntas são duas caixinhas, sem o sinal “+”", () => {
    const div = desenhar(<Teclas dicas={[[["Shift", "Enter"], "autor na frase"]]} />);
    expect(Array.from(div.querySelectorAll("kbd"), (k) => k.textContent)).toEqual(["Shift", "Enter"]);
    expect(div.textContent).not.toContain("+");
    expect(div.textContent).toBe("ShiftEnter autor na frase");
  });

  it("sem dicas, não desenha nada", () => {
    expect(desenhar(<Teclas dicas={[]} />).innerHTML).toBe("");
  });

  it("nenhum <kbd> fora da peça", () => {
    const arquivos = (pasta: string): string[] =>
      readdirSync(pasta, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(join(pasta, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [join(pasta, e.name)] : []));
    const fora = arquivos("src").filter((a) => a !== join("src", "pecas", "Teclas.tsx") && /<kbd\b|createElement\(["']kbd/.test(readFileSync(a, "utf-8")));
    expect(fora).toEqual([]);
  });
});
