// @vitest-environment jsdom
// M-31 (R2d-2): o menu "Adicionar à abertura" de um trabalho novo em ABNT passava da tela (958 px numa tela de 900) e não rolava:
// o último item ("Página em branco") não se alcançava. Agora ele abre para o lado que tem espaço e, se não cabe em nenhum, rola por dentro.

import { describe, expect, it } from "vitest";
import { lugarDoMenuAltoDemais } from "./menus";
import { readFileSync } from "node:fs";

describe("lugarDoMenuAltoDemais (a conta)", () => {
  const limite = { topo: 0, pe: 900 };
  const botao = (top: number) => ({ top, bottom: top + 28 });
  it("cabe embaixo: abre para baixo, sem máximo", () => {
    expect(lugarDoMenuAltoDemais(botao(100), 400, limite)).toEqual({ cima: false, alturaMaxima: null });
  });
  it("não cabe embaixo e cabe em cima: abre para cima, sem máximo", () => {
    expect(lugarDoMenuAltoDemais(botao(700), 400, limite)).toEqual({ cima: true, alturaMaxima: null });
  });
  it("não cabe em lado nenhum: abre para o lado de mais espaço, com a altura que cabe (rola por dentro)", () => {
    // O caso do mapa: 958 px de menu numa tela de 900, com o botão no meio.
    const r = lugarDoMenuAltoDemais(botao(400), 958, limite);
    expect(r.cima).toBe(false);
    expect(r.alturaMaxima).toBe(900 - 428 - 8);
    const alta = lugarDoMenuAltoDemais(botao(600), 958, limite);
    expect(alta.cima).toBe(true);
    expect(alta.alturaMaxima).toBe(600 - 8);
  });
});

describe("o menu rola por dentro", () => {
  it("a lista de opções rola na vertical quando não cabe, e não na horizontal", () => {
    const css = readFileSync("src/App.css", "utf8");
    const regra = css.match(/\n\.ab-opcoes \{([^}]*)\}/)?.[1] ?? "";
    expect(regra).toMatch(/overflow-y:\s*auto/);
    expect(regra).toMatch(/overflow-x:\s*hidden/);
  });
});

// A ligação com a tela: o menu mede o espaço e escolhe o lado e a altura (jsdom não desenha: os retângulos vêm de mentira).
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import AberturaEmBlocos from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("o menu “Adicionar à abertura” na tela", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const original = Element.prototype.getBoundingClientRect;
  const retangulo = (top: number, bottom: number): DOMRect => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
    // A tela tem 900 px; o botão fica em 400 e o menu aberto teria 958 px.
    Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.classList.contains("ab-opcoes")) return retangulo(0, 958);
      if (this.classList.contains("ab-adicionar")) return retangulo(400, 428);
      return retangulo(0, 0);
    };
  });
  afterEach(() => {
    Element.prototype.getBoundingClientRect = original;
    act(() => raiz.unmount());
    div.remove();
  });

  it("não cabendo, abre do lado de mais espaço e rola por dentro, com a altura que cabe", async () => {
    const nada = () => {};
    await act(async () =>
      raiz.render(
        <AberturaEmBlocos
          abertura={aberturaVazia()}
          dados={{ ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"] }}
          nomeDaNorma="ABNT"
          modelo={carregarPerfil("abnt.txt").modelo}
          aoMudar={nada}
          aoMudarDados={nada}
          imagens={new ImagensNoEditor(() => [], nada)}
          abertaDeInicio
        />,
      ),
    );
    await act(async () => div.querySelector<HTMLButtonElement>(".ab-adicionar")!.click());
    const lista = div.querySelector<HTMLElement>(".ab-opcoes")!;
    expect(lista.style.maxHeight).toBe(`${900 - 428 - 8}px`);
    expect(lista.classList.contains("ab-opcoes-cima")).toBe(false);
  });
});
