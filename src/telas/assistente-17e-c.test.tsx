// @vitest-environment jsdom
// O Novo trabalho (17e-C, itens 12 e 13): os esqueletos numa lista compacta que acompanha o tipo escolhido, e a frase certa de
// onde se liga e desliga a capa, a folha de rosto e o sumário (na Abertura, e não nas Configurações).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Assistente from "./Assistente";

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
  const esqueletos = () => Array.from(div.querySelectorAll<HTMLElement>('fieldset.compacta input[name="esqueleto-de-texto"]'));

  it("no passo 1 os esqueletos são uma lista compacta, com “Em branco” marcado e nenhum outro", async () => {
    await montar();
    expect(div.querySelector("fieldset.compacta")).not.toBeNull();
    const marcados = esqueletos().filter((i) => (i as HTMLInputElement).checked);
    expect(marcados).toHaveLength(1);
    expect(marcados[0].closest("label")?.textContent).toContain("Em branco");
    // Um esqueleto por linha, com o número de seções, e a orientação só ao passar o mouse.
    const linhas = Array.from(div.querySelectorAll<HTMLElement>("fieldset.compacta label.cartao-escolha"));
    expect(linhas.length).toBeGreaterThanOrEqual(8);
    for (const l of linhas.slice(1)) {
      expect(l.textContent).toMatch(/\d+ seções?/);
      expect(l.getAttribute("title")).toBeTruthy();
    }
  });

  it("escolher o tipo no alto muda quais esqueletos “combinam com” ele, e eles sobem na lista", async () => {
    await montar();
    const tipo = (nome: string) => Array.from(div.querySelectorAll<HTMLInputElement>('input[name="tipo-de-trabalho"]')).find((i) => i.closest("label")?.textContent?.includes(nome));
    const combinam = () => Array.from(div.querySelectorAll("fieldset.compacta .combina-com")).map((e) => e.closest("label")?.querySelector("b")?.textContent);
    // O tipo já vem escolhido (trabalho de disciplina): os esqueletos dele já dizem que combinam.
    expect(combinam()).toEqual(["Estudo de caso", "Resenha", "Fichamento"]);
    await clicar(tipo("Trabalho de conclusão de curso"));
    expect(combinam()).toEqual(["Projeto de pesquisa", "TCC (monografia)"]);
    expect(Array.from(div.querySelectorAll("fieldset.compacta label b")).slice(0, 3).map((b) => b.textContent)).toEqual(["Em branco", "Projeto de pesquisa", "TCC (monografia)"]);
    await clicar(tipo("Artigo"));
    expect(combinam()).toEqual(["Artigo", "Resenha"]);
    // O tipo escolhido não marca nenhum esqueleto sozinho.
    expect(esqueletos().filter((i) => (i as HTMLInputElement).checked).map((i) => i.closest("label")?.textContent)).toEqual([expect.stringContaining("Em branco")]);
  });

  it("no passo 3, a frase diz que se liga e desliga na Abertura, no alto do texto, e não “nas Configurações”", async () => {
    await montar();
    await clicar(botao("Continuar"));
    const campos = Array.from(div.querySelectorAll<HTMLInputElement>("input"));
    const titulo = campos.find((c) => c.closest("label")?.textContent?.includes("Título do trabalho"));
    const autor = campos.find((c) => c.closest("label")?.textContent?.includes("Autor") || c.getAttribute("aria-label")?.includes("autor"));
    await escrever(titulo!, "Meu trabalho");
    await escrever(autor!, "Maria Silva");
    await clicar(botao("Continuar"));
    const frase = div.querySelector('[role="status"]')?.textContent ?? "";
    expect(frase).toContain("Você liga e desliga na Abertura, no alto do texto.");
    expect(frase).not.toContain("Configurações");
  });
});
