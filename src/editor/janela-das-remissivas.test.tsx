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

  const campo = (rotulo: string) => div.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
  const tipo = (rotulo: string) => div.querySelector<HTMLSelectElement>(`select[aria-label="${rotulo}"]`)!;
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const escolher = (el: HTMLSelectElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  const enviar = () => act(async () => void div.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  const apertar = (el: HTMLElement, key: string) => act(async () => void el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
  const botao = (texto: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent === texto)!;
  const clicar = (el: HTMLElement) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));

  it("sem remissivas, abre com uma linha em branco e o foco nela, com as sugestões dos termos marcados", async () => {
    await abrir();
    expect(div.querySelectorAll(".remissiva-do-indice")).toHaveLength(1);
    expect(document.activeElement).toBe(campo("Remissiva 1, de"));
    expect(Array.from(div.querySelectorAll("datalist option")).map((o) => (o as HTMLOptionElement).value)).toEqual(["Acolhimento", "Freud, Sigmund"]);
  });

  it("mostra as remissivas que o bloco já tem, “ver” e “ver também”", async () => {
    await abrir([{ de: "Psicanálise", para: "Teoria psicanalítica" }, { de: "Transferência", para: "Acolhimento", tambem: true }]);
    expect(campo("Remissiva 1, de").value).toBe("Psicanálise");
    expect(tipo("Remissiva 1, tipo").value).toBe("ver");
    expect(campo("Remissiva 2, para").value).toBe("Acolhimento");
    expect(tipo("Remissiva 2, tipo").value).toBe("tambem");
  });

  it("confirma o que foi escrito, tirando espaços; a linha em branco que sobrou não conta", async () => {
    await abrir();
    await escrever(campo("Remissiva 1, de"), "  Psicanálise ");
    await escrever(campo("Remissiva 1, para"), "Teoria psicanalítica");
    await clicar(botao("+ Remissiva"));
    await enviar();
    expect(confirmado).toEqual([{ de: "Psicanálise", para: "Teoria psicanalítica" }]);
  });

  it("“ver também” vai como tambem: true", async () => {
    await abrir();
    await escrever(campo("Remissiva 1, de"), "Transferência");
    await escrever(campo("Remissiva 1, para"), "Acolhimento");
    await escolher(tipo("Remissiva 1, tipo"), "tambem");
    await enviar();
    expect(confirmado).toEqual([{ de: "Transferência", para: "Acolhimento", tambem: true }]);
  });

  it("um lado só, ou os dois lados iguais, são recusados com a explicação", async () => {
    await abrir();
    await escrever(campo("Remissiva 1, de"), "Psicanálise");
    await enviar();
    expect(confirmado).toBeNull();
    expect(div.querySelector('[role="alert"]')!.textContent).toMatch(/Remissiva 1.*os dois lados/);
    await escrever(campo("Remissiva 1, para"), "psicanálise");
    await enviar();
    expect(confirmado).toBeNull();
    expect(div.querySelector('[role="alert"]')!.textContent).toMatch(/mesmo termo/);
  });

  it("Enter no último campo abre outra linha, e “Tirar” as tira; tirar todas e guardar deixa o bloco sem remissivas", async () => {
    await abrir([{ de: "A", para: "B" }]);
    await apertar(campo("Remissiva 1, para"), "Enter");
    expect(div.querySelectorAll(".remissiva-do-indice")).toHaveLength(2);
    await clicar(div.querySelector<HTMLButtonElement>('button[aria-label="Tirar a remissiva 2"]')!);
    expect(div.querySelectorAll(".remissiva-do-indice")).toHaveLength(1);
    await clicar(div.querySelector<HTMLButtonElement>('button[aria-label="Tirar a remissiva 1"]')!);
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
