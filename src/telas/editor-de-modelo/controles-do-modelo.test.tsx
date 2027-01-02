// @vitest-environment jsdom
// Os controles do Editor de modelo que não são linhas do painel (R6l): Como citar, estilo das referências, instituição e
// logo, imagem de fundo e a janela de trocar o estilo. Tudo nas peças comuns, em cartões.

import type { Imagem } from "../../documento/modelo";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { JanelaDoNome } from "../trabalhos/JanelasDaTela";
import { CartaoComoCitar, CartaoDaInstituicao, CartaoDoEstilo, CartaoDoFundo, JanelaDoEstilo } from "./ControlesDoModelo";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let div: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
  document.body.innerHTML = "";
});
const desenhar = (el: ReactElement) => act(() => raiz.render(el));
const digitar = (el: HTMLInputElement, texto: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, texto);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("o cartão “Como citar”", () => {
  it("um círculo para cada forma de citar, com a de agora marcada, e escolher chama o Editor", () => {
    const escolhidas: string[] = [];
    desenhar(
      createElement(CartaoComoCitar, {
        comoCitar: { padrao: "modelo", atual: "sistema:autor-data", opcoes: [{ id: "sistema:autor-data", rotulo: "Autor e data (ABNT)" }, { id: "sistema:numérico", rotulo: "Numérico (ABNT)" }] },
        aoEscolher: (id: string) => escolhidas.push(id),
      }),
    );
    expect(div.querySelector(".cfg-grupo-titulo")?.textContent).toBe("Como citar");
    const circulos = Array.from(div.querySelectorAll<HTMLElement>('[role="radio"]'));
    expect(circulos.map((c) => c.textContent)).toEqual(["Autor e data (ABNT)", "Numérico (ABNT)"]);
    expect(circulos.map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    act(() => circulos[1].click());
    expect(escolhidas).toEqual(["sistema:numérico"]);
  });
});

describe("o cartão do estilo das referências", () => {
  it("mostra o estilo de agora, sem a origem repetida (R8h), e “Trocar o estilo…” abre a janela", () => {
    let trocou = 0;
    desenhar(createElement(CartaoDoEstilo, { nomeDoEstilo: "ABNT", proprio: false, importado: false, nomeDeCima: "ABNT", aoTrocar: () => void (trocou += 1) }));
    expect(div.textContent).not.toContain("da ABNT");
    expect(div.textContent).not.toContain("na ABNT");
    expect(div.textContent).not.toContain("Alterado");
    act(() => Array.from(div.querySelectorAll("button")).find((b) => /Trocar o estilo/.test(b.textContent ?? ""))!.click());
    expect(trocou).toBe(1);
  });

  it("com o estilo do próprio modelo, diz “na ABNT: ABNT”; de uma revista, avisa para conferir a Prévia", () => {
    desenhar(createElement(CartaoDoEstilo, { nomeDoEstilo: "Revista X", proprio: true, importado: true, nomeDeCima: "ABNT", estiloDeCima: "ABNT", aoTrocar: () => {} }));
    expect(div.querySelector(".pc-fora-na-norma")?.textContent).toBe("na ABNT: ABNT");
    expect(div.textContent).toContain("Este estilo vem da revista");
  });
});

describe("o cartão da instituição", () => {
  const montar = (aoMudar: (d: unknown) => void, proprios = {}) =>
    desenhar(createElement(CartaoDaInstituicao, { proprios, deCima: { instituicao: "Universidade Y" }, logo: undefined, logoNaCapa: false, nomeDeCima: "ABNT", aoMudar, aoTrocarLogo: () => {}, aoTrocarSegundaLogo: () => {}, aoPorNaCapa: () => {} }));

  it("três campos (nome, curso, cidade) e a logo; o campo vazio mostra o do modelo de cima como dica", () => {
    montar(() => {});
    expect(div.querySelector(".cfg-grupo-titulo")?.textContent).toBe("Instituição e logo");
    const rotulos = Array.from(div.querySelectorAll(".pc-rotulo")).map((r) => r.textContent);
    expect(rotulos).toEqual(["Nome da instituição", "Curso", "Cidade", "Logo"]);
    expect(div.querySelector<HTMLInputElement>(".ap-campo__entrada")!.placeholder).toBe("Universidade Y");
  });

  it("a segunda logo aparece depois que há a primeira (R27o-4)", () => {
    const logo = { id: "a", nome: "a.png", formato: "png", dados: "AAAA" } as unknown as Imagem;
    desenhar(createElement(CartaoDaInstituicao, { proprios: { logo }, deCima: {}, logo, logoNaCapa: true, nomeDeCima: "ABNT", aoMudar: () => {}, aoTrocarLogo: () => {}, aoTrocarSegundaLogo: () => {}, aoPorNaCapa: () => {} }));
    expect(Array.from(div.querySelectorAll(".pc-rotulo")).map((r) => r.textContent)).toEqual(["Nome da instituição", "Curso", "Cidade", "Logo", "Segunda logo"]);
  });

  it("escrever e sair do campo grava; Enter também; Esc desfaz o que se escreveu", () => {
    const gravados: unknown[] = [];
    montar((d) => gravados.push(d));
    const nome = div.querySelector<HTMLInputElement>(".ap-campo__entrada")!;
    digitar(nome, "  Faculdade Z ");
    expect(gravados).toEqual([]);
    act(() => nome.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    act(() => nome.blur());
    expect(gravados).toEqual([{ instituicao: "Faculdade Z" }]);
    // Esc volta ao valor guardado.
    digitar(nome, "outra coisa");
    act(() => void nome.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(nome.value).toBe("");
  });

  it("só o campo que o modelo escreve leva o sinal “na ABNT: …”; os outros ficam sem origem (R8h)", () => {
    montar(() => {}, { curso: "Psicologia" });
    const curso = Array.from(div.querySelectorAll(".pc-linha")).find((l) => l.textContent?.startsWith("Curso"))!;
    expect(curso.querySelector(".pc-fora-na-norma")?.textContent).toBe("na ABNT: vazio");
    expect(div.querySelectorAll(".pc-fora-na-norma")).toHaveLength(1);
    expect(div.querySelector(".pc-origem")).toBeNull();
  });
});

describe("o cartão do fundo da página", () => {
  it("sem imagem, oferece escolher uma; as peças são as comuns (nenhum .btn de antes)", () => {
    desenhar(createElement(CartaoDoFundo, { imagem: undefined, propria: false, nomeDeCima: "ABNT", aoTrocar: () => {} }));
    expect(div.textContent).toContain("Escolher a imagem");
    expect(div.querySelector(".btn")).toBeNull();
    expect(div.querySelector(".ap-botao")).not.toBeNull();
  });
});

describe("a janela de trocar o estilo", () => {
  it("é a peça Janela, e o Esc a fecha (o foco entra nela, mesmo com a busca esperando o catálogo)", async () => {
    let fechou = 0;
    await act(async () => raiz.render(createElement(JanelaDoEstilo, { nomeDeCima: "ABNT", temProprio: false, aoTrocar: () => {}, aoCancelar: () => void (fechou += 1) })));
    const janela = document.querySelector(".ap-janela")!;
    expect(janela.getAttribute("role")).toBe("dialog");
    expect(janela.querySelector(".ap-janela__titulo")?.textContent).toBe("Trocar o estilo das referências");
    expect(janela.contains(document.activeElement), "o foco está dentro da janela").toBe(true);
    await act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(fechou).toBe(1);
  });

  it("“Usar este estilo” sem escolher a revista explica o que falta", async () => {
    await act(async () => raiz.render(createElement(JanelaDoEstilo, { nomeDeCima: "ABNT", temProprio: false, aoTrocar: () => {}, aoCancelar: () => {} })));
    act(() => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Usar este estilo")!.click());
    expect(Array.from(document.querySelectorAll(".em-erro")).map((e) => e.textContent).join(" | ")).toContain("Escolha o estilo da revista");
  });
});

describe("a janela do nome com a explicação, o nome opcional e uma opção a mais (R6l)", () => {
  it("mostra a explicação e as opções; com o nome opcional, confirma vazio", async () => {
    const nomes: string[] = [];
    await act(async () =>
      raiz.render(createElement(JanelaDoNome, { titulo: "Salvar", rotuloDoCampo: "O que mudou (opcional)", inicial: "", opcional: true, explicacao: "Sobe para a revisão 2.", botao: "Salvar modelo", aoCancelar: () => {}, aoConfirmar: async (n: string) => void nomes.push(n) }, createElement("p", { className: "mais" }, "uma opção a mais"))),
    );
    expect(document.querySelector(".tt-janela-do-nome__explicacao")?.textContent).toBe("Sobe para a revisão 2.");
    expect(document.querySelector(".mais")?.textContent).toBe("uma opção a mais");
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Salvar modelo")!.click());
    expect(nomes).toEqual([""]);
  });

  it("sem “opcional”, o nome vazio é recusado", async () => {
    const nomes: string[] = [];
    await act(async () => raiz.render(createElement(JanelaDoNome, { titulo: "Nome", rotuloDoCampo: "Nome", inicial: "", botao: "Salvar", aoCancelar: () => {}, aoConfirmar: async (n: string) => void nomes.push(n) })));
    await act(async () => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Salvar")!.click());
    expect(nomes).toEqual([]);
    expect(document.body.textContent).toContain("Escreva um nome.");
  });
});
