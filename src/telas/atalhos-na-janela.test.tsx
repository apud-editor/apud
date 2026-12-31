// @vitest-environment jsdom
// A lista dos atalhos das fórmulas, em Configurações › Equações (R27e-1).

import { act, useState } from "react";
import { describe, expect, it } from "vitest";
import type { Atalho } from "../equacoes/atalhos";
import { montagem } from "../pecas/montar-no-teste";
import AtalhosDasFormulas from "./AtalhosDasFormulas";

const R: Atalho = { nome: "R", valor: "\\mathbb{R}" };
const NORMA: Atalho = { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 };

describe("a lista dos atalhos", () => {
  const m = montagem();
  let lista: readonly Atalho[] = [];
  let mudancas = 0;
  function ComLista({ inicio, usos }: { inicio: Atalho[]; usos: number }) {
    const [atalhos, setAtalhos] = useState<readonly Atalho[]>(inicio);
    lista = atalhos;
    return <AtalhosDasFormulas atalhos={atalhos} contarUsos={() => usos} aoMudar={(x) => (mudancas++, setAtalhos(x.atalhos))} />;
  }
  const abrir = (inicio: Atalho[] = [], usos = 0) => ((mudancas = 0), m.desenhar(<ComLista inicio={inicio} usos={usos} />));
  const botao = (nome: string) => [...document.querySelectorAll<HTMLElement>("button")].find((b) => b.textContent === nome || b.getAttribute("aria-label") === nome)!;
  const campo = (nome: string) => m.div.querySelector<HTMLInputElement>(`input[aria-label^="${nome}"]`)!;
  const escrever = (nome: string, valor: string) =>
    act(async () => {
      const c = campo(nome);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(c, valor);
      c.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const colar = (nome: string, texto: string) =>
    act(async () => {
      const e = new Event("paste", { bubbles: true, cancelable: true });
      Object.assign(e, { clipboardData: { getData: () => texto } });
      campo(nome).dispatchEvent(e);
    });

  it("cria um atalho, com ou sem a barra no nome, e as caixas saem da fórmula", async () => {
    await abrir();
    await m.clicar(botao("+ Atalho"));
    expect(document.activeElement).toBe(campo("Nome"));
    await escrever("Nome", "\\norma");
    await escrever("Fórmula", `$${NORMA.valor}$`);
    await m.tecla(campo("Fórmula"), "Enter");
    expect(lista).toEqual([NORMA]);
    expect(document.activeElement?.textContent).toContain("\\norma");
    await m.clicar(botao("+ Atalho"));
    await escrever("Nome", "R");
    await escrever("Fórmula", R.valor);
    await m.clicar(botao("Salvar"));
    expect(lista).toEqual([NORMA, R]);
  });

  it("o nome de outro sinal, o repetido e a fórmula errada dizem o que falta, e nada se grava", async () => {
    await abrir([R]);
    await m.clicar(botao("+ Atalho"));
    for (const [nome, valor, erro] of [["alpha", "x", "Esse nome já é de outro sinal."], ["qty", "x", "Esse nome já é de outro sinal."], ["R", "x", "Já existe um atalho com esse nome."], ["a1", "x", "Use só letras sem acento no nome."], ["b", "", "Falta a fórmula."]]) {
      await escrever("Nome", nome);
      await escrever("Fórmula", valor);
      await m.clicar(botao("Salvar"));
      expect(m.div.querySelector("[role=alert]")?.textContent).toBe(erro);
    }
    expect(mudancas).toBe(0);
    // O Esc desiste, e a janela não o vê.
    let subiu = false;
    const ouvir = () => (subiu = true);
    document.addEventListener("keydown", ouvir);
    await m.tecla(campo("Nome"), "Escape");
    document.removeEventListener("keydown", ouvir);
    expect(campo("Nome")).toBe(null);
    expect(subiu).toBe(false);
  });

  it("mudar o nome de um atalho não o confunde com ele mesmo", async () => {
    await abrir([R, NORMA]);
    await m.clicar(m.div.querySelector("[data-atalho=R] button")!);
    await m.clicar(botao("Salvar"));
    expect(mudancas).toBe(0);
    await m.clicar(m.div.querySelector("[data-atalho=R] button")!);
    await escrever("Nome", "Reais");
    await m.clicar(botao("Salvar"));
    expect(lista).toEqual([{ ...R, nome: "Reais" }, NORMA]);
  });

  it("colar definições cria todas, e diz qual não entrou", async () => {
    await abrir();
    await m.clicar(botao("+ Atalho"));
    await colar("Nome", "\\newcommand{\\R}{\\mathbb{R}}\n\\DeclarePairedDelimiter{\\norma}{\\lVert}{\\rVert}\n\\newcommand{\\alpha}{x}");
    expect(lista.map((a) => a.nome)).toEqual(["R", "norma"]);
    expect(m.div.querySelector("[role=status]")?.textContent).toBe("2 atalhos entraram.\\alpha não entrou. Esse nome já é de outro sinal.");
  });

  it("apagar um que está em uso pergunta uma vez; sem uso, não", async () => {
    await abrir([R], 0);
    await m.clicar(botao("Apagar o atalho \\R"));
    expect(lista).toEqual([]);
    m.desmontar();
    await abrir([R], 3);
    await m.clicar(botao("Apagar o atalho \\R"));
    expect(lista).toEqual([R]);
    expect(document.body.textContent).toContain("Ele está em 3 fórmulas.");
    await m.clicar(botao("Apagar"));
    expect(lista).toEqual([]);
  });
});
