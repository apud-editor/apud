// @vitest-environment jsdom
// R2d-1, item M-9: no assistente do Novo trabalho, ao passar de um passo para o outro, a área volta ao alto, com o
// indicador dos passos à vista. Antes, o passo 1 é comprido, a pessoa rolava até o "Continuar", e o passo 2 abria na
// mesma rolagem, com o indicador dos passos e o começo do título fora da vista.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Assistente from "./Assistente";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("o passo seguinte do assistente abre no alto (M-9)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const botao = (nome: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent === nome) as HTMLButtonElement;
  const clicar = (el: HTMLElement) => act(async () => el.click());
  const escrever = (campo: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });

  /** O jsdom não rola nada: a área que rola passa a guardar o que lhe mandarem. */
  function areaQueRola() {
    const area = div.querySelector<HTMLElement>("main.painel")!;
    let topo = 0;
    Object.defineProperty(area, "scrollTop", { configurable: true, get: () => topo, set: (v: number) => void (topo = v) });
    return area;
  }

  it("do passo 1 para o 2, e do 2 para o 3, a área volta ao alto", async () => {
    await act(async () => raiz.render(<Assistente aoCriar={() => {}} aoCancelar={() => {}} />));
    const area = areaQueRola();
    area.scrollTop = 480; // a pessoa rolou até o "Continuar"
    await clicar(botao("Continuar"));
    expect(div.querySelector("#passo-2")).not.toBeNull();
    expect(area.scrollTop).toBe(0);

    const campos = Array.from(div.querySelectorAll<HTMLInputElement>("input"));
    await escrever(campos.find((c) => c.closest("label")?.textContent?.includes("Título do trabalho"))!, "Meu trabalho");
    await escrever(campos.find((c) => c.closest("label")?.textContent?.includes("Autor") || c.getAttribute("aria-label")?.includes("autor"))!, "Maria Silva");
    area.scrollTop = 300;
    await clicar(botao("Continuar"));
    expect(div.querySelector("#passo-3")).not.toBeNull();
    expect(area.scrollTop).toBe(0);
  });

  it("voltar também abre o passo anterior no alto", async () => {
    await act(async () => raiz.render(<Assistente aoCriar={() => {}} aoCancelar={() => {}} />));
    const area = areaQueRola();
    await clicar(botao("Continuar"));
    area.scrollTop = 200;
    await clicar(botao("Voltar"));
    expect(div.querySelector("#passo-1")).not.toBeNull();
    expect(area.scrollTop).toBe(0);
  });
});
