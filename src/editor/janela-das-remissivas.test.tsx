// @vitest-environment jsdom
// A janela das remissivas do índice (3n-4c-2): o que ela mostra, o que confirma e o que recusa.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Remissiva } from "../documento/modelo";
import JanelaDasRemissivas from "./JanelaDasRemissivas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a janela das remissivas", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let confirmado: Remissiva[] | null;
  let cancelou: boolean;

  const abrir = async (remissivas: Remissiva[] = [], sugestoes: string[] = ["Acolhimento", "Freud, Sigmund"]) => {
    confirmado = null;
    cancelou = false;
    await act(async () => raiz.render(<JanelaDasRemissivas remissivas={remissivas} sugestoes={sugestoes} aoConfirmar={(r) => (confirmado = r)} aoCancelar={() => (cancelou = true)} />));
  };
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const campo = (rotulo: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
  /** O que está escolhido na escolha entre poucas "ver · ver também" de uma remissiva. */
  const tipo = (rotulo: string) => document.querySelector(`[role="radiogroup"][aria-label="${rotulo}"] [role="radio"][aria-checked="true"]`)?.textContent === "ver também" ? "tambem" : "ver";
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const escolher = (rotulo: string, texto: string) =>
    act(async () => void Array.from(document.querySelectorAll<HTMLElement>(`[role="radiogroup"][aria-label="${rotulo}"] [role="radio"]`)).find((b) => b.textContent === texto)!.click());
  const enviar = () => act(async () => void document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  const apertar = (el: HTMLElement, key: string) => act(async () => void el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
  const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === texto)!;
  const clicar = (el: HTMLElement) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));

  it("sem remissivas, abre com uma linha em branco e o foco nela, com as sugestões dos termos marcados", async () => {
    await abrir();
    expect(document.querySelectorAll(".je-remissiva")).toHaveLength(1);
    expect(document.activeElement).toBe(campo("Remissiva 1, de"));
    expect(Array.from(document.querySelectorAll("datalist option")).map((o) => (o as HTMLOptionElement).value)).toEqual(["Acolhimento", "Freud, Sigmund"]);
  });

  it("o cabeçalho das colunas diz “Tipo · Termo · Remete a”", async () => {
    await abrir();
    expect(document.querySelector(".je-cabeca--remissiva")!.textContent).toBe("TipoTermoRemete a");
  });

  it("mostra as remissivas que o bloco já tem, “ver” e “ver também”", async () => {
    await abrir([{ de: "Psicanálise", para: "Teoria psicanalítica" }, { de: "Transferência", para: "Acolhimento", tambem: true }]);
    expect(campo("Remissiva 1, de").value).toBe("Psicanálise");
    expect(tipo("Remissiva 1, tipo")).toBe("ver");
    expect(campo("Remissiva 2, para").value).toBe("Acolhimento");
    expect(tipo("Remissiva 2, tipo")).toBe("tambem");
  });

  it("confirma o que foi escrito, tirando espaços; a linha em branco que sobrou não conta", async () => {
    await abrir();
    await escrever(campo("Remissiva 1, de"), "  Psicanálise ");
    await escrever(campo("Remissiva 1, para"), "Teoria psicanalítica");
    await clicar(botao("Remissiva"));
    await enviar();
    expect(confirmado).toEqual([{ de: "Psicanálise", para: "Teoria psicanalítica" }]);
  });

  it("“ver também” vai como tambem: true", async () => {
    await abrir();
    await escrever(campo("Remissiva 1, de"), "Transferência");
    await escrever(campo("Remissiva 1, para"), "Acolhimento");
    await escolher("Remissiva 1, tipo", "ver também");
    await enviar();
    expect(confirmado).toEqual([{ de: "Transferência", para: "Acolhimento", tambem: true }]);
  });

  it("um lado só, ou os dois lados iguais, são recusados com a explicação", async () => {
    await abrir();
    await escrever(campo("Remissiva 1, de"), "Psicanálise");
    await enviar();
    expect(confirmado).toBeNull();
    expect(document.querySelector('[role="alert"]')!.textContent).toMatch(/Remissiva 1.*os dois lados/);
    await escrever(campo("Remissiva 1, para"), "psicanálise");
    await enviar();
    expect(confirmado).toBeNull();
    expect(document.querySelector('[role="alert"]')!.textContent).toMatch(/mesmo termo/);
  });

  it("Enter no último campo abre outra linha, e “Tirar” as tira; tirar todas e guardar deixa o bloco sem remissivas", async () => {
    await abrir([{ de: "A", para: "B" }]);
    await apertar(campo("Remissiva 1, para"), "Enter");
    expect(document.querySelectorAll(".je-remissiva")).toHaveLength(2);
    await clicar(document.querySelector<HTMLButtonElement>('button[aria-label="Tirar a remissiva 2"]')!);
    expect(document.querySelectorAll(".je-remissiva")).toHaveLength(1);
    await clicar(document.querySelector<HTMLButtonElement>('button[aria-label="Tirar a remissiva 1"]')!);
    await enviar();
    expect(confirmado).toEqual([]);
  });

  it("Cancelar sai sem confirmar", async () => {
    await abrir([{ de: "A", para: "B" }]);
    await clicar(botao("Cancelar"));
    expect(cancelou).toBe(true);
    expect(confirmado).toBeNull();
  });
});

describe("o cabeçalho das remissivas", () => {
  it("usa as mesmas colunas da linha, para cada rótulo cair em cima do seu campo", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/janelas-da-escrita.css", "utf8");
    const bloco = css.match(/\.je-remissiva,\s*\.je-cabeca--remissiva \{([^}]*)\}/);
    expect(bloco).not.toBeNull();
    // Largura fixa na primeira coluna (nada de `auto`, que muda de uma linha para o cabeçalho).
    expect(bloco![1]).toMatch(/grid-template-columns: 156px minmax\(0, 1fr\)/);
  });
});
