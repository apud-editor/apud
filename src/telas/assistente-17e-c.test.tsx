// @vitest-environment jsdom
// O Novo trabalho: a lista única de tipos (R3g-4), que trouxe as seções dos esqueletos de antes (17e-C, itens 12 e 13), e a frase
// certa de onde se liga e desliga a capa, a folha de rosto e o sumário (na Abertura, e não nas Configurações).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Assistente from "./Assistente";
import type { Trabalho } from "../arquivos/formato";
import { textoDe } from "../documento/lista";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("o assistente do Novo trabalho", () => {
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

  const montar = async () => act(async () => raiz.render(<Assistente aoCriar={() => {}} aoCancelar={() => {}} />));
  const clicar = async (el: Element | null | undefined) => {
    expect(el).toBeTruthy();
    await act(async () => (el as HTMLElement).click());
  };
  const botao = (nome: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent === nome);
  const escrever = async (campo: HTMLInputElement, valor: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };
  const tipos = () => Array.from(div.querySelectorAll<HTMLInputElement>('input[name="tipo-de-trabalho"]'));
  const tipo = (nome: string) => tipos().find((i) => i.closest("label")?.querySelector("b")?.textContent === nome);
  const ateOFim = async () => {
    await clicar(botao("Continuar"));
    const campos = Array.from(div.querySelectorAll<HTMLInputElement>("input"));
    await escrever(campos.find((c) => c.closest("label")?.textContent?.includes("Título do trabalho"))!, "Meu trabalho");
    await escrever(campos.find((c) => c.closest("label")?.textContent?.includes("Autor") || c.getAttribute("aria-label")?.includes("autor"))!, "Maria Silva");
    await clicar(botao("Continuar"));
  };

  it("R3g-4: no passo 1 o tipo é a lista única, na ordem, com “Sem tipo” marcado; a escolha do esqueleto saiu", async () => {
    await montar();
    expect(tipos().map((i) => i.closest("label")?.querySelector("b")?.textContent)).toEqual([
      "Sem tipo",
      "Artigo",
      "Trabalho de disciplina",
      "Estudo de caso",
      "Relato de experiência",
      "Relatório de estágio",
      "Projeto de pesquisa",
      "Resenha",
      "Fichamento",
      "TCC (monografia)",
    ]);
    expect(tipos().filter((i) => i.checked).map((i) => i.closest("label")?.querySelector("b")?.textContent)).toEqual(["Sem tipo"]);
    expect(div.querySelector('input[name="esqueleto-de-texto"]')).toBeNull();
    expect(div.textContent).not.toMatch(/squeleto/);
  });

  it("R3g-4: o trabalho criado traz as seções do tipo como títulos, sem as dicas", async () => {
    let criado: Trabalho | undefined;
    await act(async () => raiz.render(<Assistente aoCriar={(t) => (criado = t)} aoCancelar={() => {}} />));
    await clicar(tipo("Resenha"));
    await ateOFim();
    await clicar(botao("Pular o resumo e criar"));
    expect(criado?.documento.dados.tipo).toBe("resenha");
    const titulos = textoDe(criado!.documento).flatMap((b) => (b.tipo === "titulo" ? [b] : []));
    expect(titulos.map((t) => t.trechos.map((x) => ("texto" in x ? x.texto : "")).join(""))).toEqual(["Referência da obra", "Apresentação", "Resumo do conteúdo", "Análise crítica", "Indicação"]);
    expect(titulos.every((t) => !("dica" in t))).toBe(true);
  });

  it("R3g-4: “Sem tipo” não liga nada, e a frase do passo 3 diz que se liga na Abertura", async () => {
    await montar();
    await ateOFim();
    expect(div.querySelector('[role="status"]')?.textContent).toBe("O Apud começa sem capa, folha de rosto e sumário. Você liga o que quiser na Abertura, no alto do texto.");
  });

  it("no passo 3, a frase diz que se liga e desliga na Abertura, no alto do texto, e não “nas Configurações”", async () => {
    await montar();
    await clicar(tipo("Trabalho de disciplina"));
    await ateOFim();
    const frase = div.querySelector('[role="status"]')?.textContent ?? "";
    expect(frase).toContain("Você liga e desliga na Abertura, no alto do texto.");
    expect(frase).not.toContain("Configurações");
  });
});
