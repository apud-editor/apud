// @vitest-environment jsdom
// R20a: no Novo trabalho, o nome do modelo aparecia cortado ("[APA] Revista …"): o campo passa à linha toda, e o nome que
// mesmo assim não couber aparece inteiro na dica.

import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { SeletorComLista } from "./SeletorComLista";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("o nome inteiro do modelo", () => {
  it("o Modelo e o Idioma ficam um embaixo do outro, na largura toda", () => {
    const css = readFileSync("src/estilo/comecar.css", "utf8");
    const par = /\.cm-par \{([^}]*)\}/.exec(css)![1];
    expect(par).toContain("flex-direction: column");
  });

  it("o que não coube no campo vai para a dica; o que coube não tem dica", async () => {
    const nome = "[APA] Revista Brasileira de Estudos em Saúde Coletiva";
    const div = document.createElement("div");
    document.body.appendChild(div);
    const raiz = createRoot(div);
    await act(async () => raiz.render(<SeletorComLista id="m" rotulo="Modelo" valor={nome} itens={[]} />));
    const campo = div.querySelector<HTMLInputElement>("input")!;
    Object.defineProperty(campo, "clientWidth", { value: 100, configurable: true });
    Object.defineProperty(campo, "scrollWidth", { value: 300, configurable: true });
    await act(async () => void campo.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(campo.dataset.dica).toBe(nome);
    Object.defineProperty(campo, "scrollWidth", { value: 100, configurable: true });
    await act(async () => void campo.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })));
    await act(async () => void campo.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(campo.dataset.dica).toBeUndefined();
    act(() => raiz.unmount());
    div.remove();
  });
});
