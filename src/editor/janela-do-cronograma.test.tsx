// @vitest-environment jsdom
// A janela de Inserir › Cronograma (3n-4a): o que ela pergunta, o que confirma e o que recusa.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import JanelaDoCronograma from "./JanelaDoCronograma";
import type { EtapaDoCronograma, OpcoesDoCronograma } from "./ilustracoes";
import { buscarBlocos } from "./blocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("o “/” e o menu", () => {
  it("o “/” acha o Cronograma por palavras parecidas, e ele pede à tela, como o Quadro", () => {
    expect(buscarBlocos("cronograma")[0]).toMatchObject({ id: "cronograma", rotulo: "Cronograma…", pedir: "cronograma" });
    expect(buscarBlocos("etapas").map((b) => b.id)).toContain("cronograma");
    expect(buscarBlocos("calendario").map((b) => b.id)).toContain("cronograma");
  });
});

describe("a janela do cronograma", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let confirmado: { etapas: EtapaDoCronograma[]; meses: number; opcoes?: OpcoesDoCronograma } | null;
  let cancelou: boolean;
  beforeEach(async () => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    confirmado = null;
    cancelou = false;
    await act(async () => raiz.render(<JanelaDoCronograma aoConfirmar={(etapas, meses, opcoes) => (confirmado = { etapas, meses, ...(Object.keys(opcoes).length ? { opcoes } : {}) })} aoCancelar={() => (cancelou = true)} />));
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const campo = (rotulo: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const enviar = () => act(async () => void document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  const apertar = (el: HTMLElement, key: string) => act(async () => void el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
  const clicar = (el: HTMLElement) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === texto)!;

  it("o cabeçalho das colunas diz “Etapa · Do mês · Ao mês” (no lugar do “a” entre os meses)", () => {
    const cabeca = document.querySelector(".je-cabeca--etapa")!;
    expect(cabeca.textContent).toBe("EtapaDo mêsAo mês");
    expect(document.querySelector(".je-a")).toBeNull();
  });

  it("abre com 6 meses, três etapas vazias e o foco no nome da primeira", () => {
    expect(document.querySelector<HTMLInputElement>('label.je-campo--meses input')!.value).toBe("6");
    expect(document.querySelectorAll(".je-etapa")).toHaveLength(3);
    expect(document.activeElement).toBe(campo("Etapa 1"));
    expect(document.querySelector('[role="dialog"]')!.getAttribute("aria-modal")).toBe("true");
  });

  it("confirma as etapas escritas; sem “do mês” e “até o mês”, a etapa vai do primeiro ao último mês", async () => {
    await escrever(campo("Etapa 1"), "Revisão da literatura");
    await escrever(campo("Etapa 1, até o mês"), "3");
    await escrever(campo("Etapa 2"), "Escrita");
    await escrever(campo("Etapa 2, do mês"), "4");
    await enviar();
    expect(confirmado).toEqual({
      meses: 6,
      etapas: [
        { nome: "Revisão da literatura", de: 1, ate: 3 },
        { nome: "Escrita", de: 4, ate: 6 },
        { nome: "", de: 1, ate: 6 },
      ],
    });
  });

  it("muda a quantidade de meses", async () => {
    await escrever(document.querySelector<HTMLInputElement>("label.je-campo--meses input")!, "12");
    await escrever(campo("Etapa 1"), "Tudo");
    await enviar();
    expect(confirmado).toMatchObject({ meses: 12, etapas: [{ nome: "Tudo", de: 1, ate: 12 }, expect.anything(), expect.anything()] });
  });

  it("com o mês inicial (R27o-3), pergunta o ano, e os meses das etapas têm nome; a marca se escolhe", async () => {
    const abrir = (rotulo: string) => act(async () => void campo(rotulo).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })));
    const escolher = (nome: string) => act(async () => Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find((o) => o.textContent === nome)!.click());
    expect(campo("Ano")).toBeNull();
    expect(campo("Mês inicial").value).toBe("Nenhum");
    await abrir("Mês inicial");
    await escolher("Novembro");
    await escrever(campo("Ano"), "2027");
    await escrever(campo("Etapa 1"), "Coleta");
    expect([campo("Etapa 1, do mês").value, campo("Etapa 1, até o mês").value]).toEqual(["Nov 2027", "Abr 2028"]);
    await abrir("Etapa 1, do mês");
    await escolher("Jan 2028");
    await clicar(botao("•"));
    await enviar();
    expect(confirmado).toMatchObject({ meses: 6, opcoes: { inicio: { mes: 11, ano: 2027 }, marca: "•" } });
    expect(confirmado!.etapas[0]).toEqual({ nome: "Coleta", de: 3, ate: 6 });
  });

  it("sem nenhuma etapa escrita, não confirma e diz o motivo; escrever limpa o aviso", async () => {
    await enviar();
    expect(confirmado).toBeNull();
    expect(document.querySelector('[role="alert"]')!.textContent).toBe("Escreva ao menos uma etapa.");
    await escrever(campo("Etapa 1"), "Escrita");
    expect(document.querySelector('[role="alert"]')).toBeNull();
  });

  it("recusa o mês fora dos meses, o fim antes do começo e os meses fora de 1 a 24", async () => {
    await escrever(campo("Etapa 1"), "Escrita");
    await escrever(campo("Etapa 1, até o mês"), "7");
    await enviar();
    expect(document.querySelector('[role="alert"]')!.textContent).toBe("A etapa “Escrita” precisa ficar entre o mês 1 e o mês 6.");
    await escrever(campo("Etapa 1, até o mês"), "2");
    await escrever(campo("Etapa 1, do mês"), "4");
    await enviar();
    expect(document.querySelector('[role="alert"]')!.textContent).toBe("Na etapa “Escrita”, o mês do começo vem depois do mês do fim.");
    await escrever(document.querySelector<HTMLInputElement>("label.je-campo--meses input")!, "30");
    await enviar();
    expect(document.querySelector('[role="alert"]')!.textContent).toBe("Os meses vão de 1 a 24.");
    expect(confirmado).toBeNull();
  });

  it("“+ Etapa” acrescenta uma linha com o foco no nome; “Tirar” tira a linha, e a última não sai", async () => {
    await clicar(botao("Etapa"));
    expect(document.querySelectorAll(".je-etapa")).toHaveLength(4);
    expect(document.activeElement).toBe(campo("Etapa 4"));
    await clicar(document.querySelector<HTMLButtonElement>('button[aria-label="Tirar a etapa 4"]')!);
    await clicar(document.querySelector<HTMLButtonElement>('button[aria-label="Tirar a etapa 3"]')!);
    await clicar(document.querySelector<HTMLButtonElement>('button[aria-label="Tirar a etapa 2"]')!);
    expect(document.querySelectorAll(".je-etapa")).toHaveLength(1);
    expect(document.querySelector<HTMLButtonElement>('button[aria-label="Tirar a etapa 1"]')!.disabled).toBe(true);
  });

  it("Enter no nome de uma etapa que não é a última vai para a próxima; na última, com nome, abre outra", async () => {
    await escrever(campo("Etapa 1"), "Uma");
    await apertar(campo("Etapa 1"), "Enter");
    expect(document.activeElement).toBe(campo("Etapa 2"));
    await escrever(campo("Etapa 3"), "Três");
    await apertar(campo("Etapa 3"), "Enter");
    expect(document.querySelectorAll(".je-etapa")).toHaveLength(4);
    expect(document.activeElement).toBe(campo("Etapa 4"));
  });

  it("Esc fecha sem confirmar (como em toda janela do Apud) e Cancelar também", async () => {
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(cancelou).toBe(true);
    cancelou = false;
    await clicar(botao("Cancelar"));
    expect(cancelou).toBe(true);
    expect(confirmado).toBeNull();
  });
});
