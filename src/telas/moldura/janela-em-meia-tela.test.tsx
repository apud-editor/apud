// @vitest-environment jsdom
// R9a, W3: a janela encaixada em meia tela no Windows (uns 695 px; o encaixe passa por cima do `minWidth` de 800). A barra de
// ferramentas não cabia inteira e ficava cortada na ponta (o "B", o "Inserir ▾" e o "Ver elementos" sumiam): abaixo de 920 px
// a letra, o tamanho e a entrelinha saem dela (ficam no ⚙ do bloco, Alt+F). O resto da conta (a Estrutura e a coluna da
// direita) está em lugar-do-texto.test.ts; o cabeçalho, em src/estilo/telas-estreitas.test.ts.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../../scripts/prova-lib";
import Editor from "../../editor/Editor";
import { TitulosDoTrabalho } from "../../editor/titulos";
import { JANELA_DA_BARRA_INTEIRA } from "./BarraDeFerramentas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] }] as never;

describe("a barra de ferramentas na janela em meia tela (R9a, W3)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const largura = window.innerWidth;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: largura });
  });
  const abrirCom = async (janela: number) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: janela });
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(abnt, "disciplina");
    await act(async () => raiz.render(<Editor inicial={inicial} titulos={titulos} />));
    await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
  };
  const campos = () => Array.from(div.querySelectorAll("[data-campo-da-barra]")).map((c) => c.getAttribute("data-campo-da-barra"));

  it("a partir de 920 px, a letra, o tamanho e a entrelinha ficam na barra", async () => {
    expect(JANELA_DA_BARRA_INTEIRA).toBe(920);
    await abrirCom(920);
    expect(campos()).toEqual(expect.arrayContaining(["letra", "tamanho", "entrelinha"]));
  });

  it("abaixo de 920 px, eles saem da barra; o tipo do bloco, o alinhamento, o negrito e o Inserir ficam", async () => {
    await abrirCom(695);
    expect(campos()).not.toEqual(expect.arrayContaining(["letra"]));
    expect(campos()).not.toContain("tamanho");
    expect(campos()).not.toContain("entrelinha");
    const nomes = Array.from(div.querySelectorAll(".md-barra button")).map((b) => b.getAttribute("aria-label") ?? b.textContent);
    expect(nomes).toEqual(expect.arrayContaining(["Negrito (Ctrl+B)", "Itálico (Ctrl+I)", "Inserir"]));
  });
});
