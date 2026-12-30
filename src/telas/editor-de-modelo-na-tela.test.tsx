// @vitest-environment jsdom
// O Editor de modelo refeito (R6l), inteiro, sem navegador: o cabeçalho, o índice (com os assuntos, os números e "Só o que
// mudou"), as regras em cartões, o rodapé, "Cancelar" e "Fechar", as janelas de salvar e de sair, e o "usado em N trabalhos".

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { escolherNaLista } from "../editor/teste-de-lista";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import EditorDeModelo from "./EditorDeModelo";
import { lojaDeModelos } from "./modelos-disponiveis";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const abnt = carregarModelo("abnt.txt");

let div: HTMLDivElement;
let raiz: Root;
let saiu = 0;
const esperar = (ms = 400) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

beforeEach(() => {
  // Uma janela larga: o índice fica ao lado do texto (a 1000 px ele começa recolhido).
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1500 });
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
  saiu = 0;
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
  document.body.innerHTML = "";
});

/** Um modelo da pessoa que vem da ABNT, sem mudança (desde a R11a, o Editor só abre modelos da pessoa: "Novo modelo…" cria
 * o modelo, com nome, antes de abrir o Editor nele). */
async function meuModelo(nome = "Meu modelo") {
  return lojaDeModelos().criar(modeloAPartirDe(abnt, nome));
}

async function abrir(alvo?: Parameters<typeof EditorDeModelo>[0]["alvo"], lerTrabalhos: () => Promise<{ nome: string; modelo: { identificacao: { id: string } } }[]> = async () => []) {
  alvo ??= { daPessoa: await meuModelo() };
  await act(async () => {
    raiz.render(createElement(EditorDeModelo, { alvo, aoVoltar: () => void (saiu += 1), temaEscolhido: "claro" as never, aoEscolherTema: () => {}, lerTrabalhos }));
  });
  await esperar();
}

const botao = (nome: RegExp | string, dentro: ParentNode = document) => Array.from(dentro.querySelectorAll<HTMLButtonElement>("button")).find((b) => (typeof nome === "string" ? b.textContent?.trim() === nome : nome.test(b.textContent?.trim() ?? "") || nome.test(b.getAttribute("aria-label") ?? "")));
const clicar = (el: Element | undefined | null) => act(() => (el as HTMLElement).click());
const item = (nome: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(".em-indice .em-item")).find((b) => b.textContent?.trim().startsWith(nome))!;
const rodape = () => document.querySelector(".em-pe__mudancas")?.textContent;

/** Abre um modelo da pessoa que um trabalho usa: salvar pergunta antes (R14c, 34: sem uso, salva direto). */
let emUso = 0;
async function abrirEmUso() {
  const m = modeloAPartirDe(abnt, "Meu modelo", { codigo: `m-5e6f7a0${++emUso}`, data: "01/12/2026" });
  const gravado = await lojaDeModelos().criar(m);
  await abrir({ daPessoa: gravado }, async () => [{ nome: "TCC de Ana", modelo: { identificacao: { id: m.identificacao.id } } }]);
}

/** Muda o recuo à esquerda da citação longa para “2 cm” (uma mudança). */
async function mudarOCitacaoLonga() {
  clicar(item("Citação longa"));
  await esperar(100);
  escolherNaLista(document.querySelector<HTMLInputElement>('.pc-linha[data-propriedade="recuo à esquerda"] .ap-campo__entrada')!, "2 cm");
  await esperar(100);
}

describe("o cabeçalho do Editor de modelo", () => {
  it("diz “Modelo: Meu modelo”, “Editando” e de onde vem; o estado de salvar é um só, no rodapé (R8h, linha 69)", async () => {
    await abrir();
    const cab = document.querySelector(".em-cabecalho")!;
    expect(cab.querySelector("h1")?.textContent).toBe("Modelo: Meu modelo");
    expect(cab.textContent).toContain("Editando");
    expect(cab.textContent).toContain("Vem de ABNT · revisão 1 · não usado em nenhum trabalho");
    expect(cab.textContent).not.toContain("ainda não salvo");
    expect(cab.textContent).not.toContain("por salvar");
    expect(rodape()).toBe("Nada por salvar");
    // Sem mudança, “Salvar” espera, e o botão ao lado se chama “Fechar” (R14f).
    expect(botao("Fechar", cab)?.disabled).toBe(false);
    expect(botao("Cancelar", cab)).toBeFalsy();
    expect(botao("Descartar", cab)).toBeFalsy();
    expect(botao("Salvar modelo", cab)?.disabled).toBe(true);
  });

  it("um modelo da pessoa: “usado em 2 trabalhos” é uma ligação, e abre a lista de quais são", async () => {
    const m = modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d", data: "01/12/2026" });
    const gravado = await lojaDeModelos().criar(m);
    const usados = [
      { nome: "TCC de Ana", modelo: { identificacao: { id: m.identificacao.id } } },
      { nome: "Artigo de Bia", modelo: { identificacao: { id: m.identificacao.id } } },
      { nome: "De outro modelo", modelo: { identificacao: { id: "m-ffffffff" } } },
    ];
    await abrir({ daPessoa: gravado }, async () => usados);
    const cab = document.querySelector(".em-cabecalho")!;
    expect(cab.querySelector("h1")?.textContent).toBe("Modelo: Faculdade X");
    const ligacao = botao("2 trabalhos", cab)!;
    expect(ligacao).toBeTruthy();
    expect(cab.textContent).toContain("usado em");
    expect(cab.textContent).toContain("Vem de ABNT");
    clicar(ligacao);
    await esperar(100);
    const janelinha = document.body.textContent ?? "";
    expect(janelinha).toContain("Artigo de Bia");
    expect(janelinha).toContain("TCC de Ana");
    expect(janelinha).not.toContain("De outro modelo");
  });
});

describe("o índice “Regras do modelo”", () => {
  it("o caminho de quem partiu da ABNT é “ABNT › este modelo”, sem “Em branco” (R8h, linha 70)", async () => {
    await abrir();
    expect(document.querySelector(".em-cadeia")?.textContent).toBe("ABNT › este modelo");
  });


  it("os assuntos, cada um com o ícone, e nenhum “A · módulo” nem ponto de “alterado”; “Geral” não entra", async () => {
    await abrir();
    const indice = document.querySelector(".em-indice")!;
    const assuntos = Array.from(indice.querySelectorAll(".em-assunto__titulo")).map((h) => h.querySelector("span:not(.em-numero)")?.textContent);
    expect(assuntos).toEqual(["Página e texto", "Títulos", "Abertura", "Citações", "Ilustrações", "Equações", "Teoremas e definições", "Notas", "Referências", "Depois do texto", "Idiomas"]);
    for (const h of Array.from(indice.querySelectorAll(".em-assunto__titulo"))) expect(h.querySelector("svg"), h.textContent ?? "").not.toBeNull();
    expect(indice.textContent).not.toMatch(/módulo/i);
    expect(indice.querySelector(".em-ponto")).toBeNull();
    expect(assuntos).not.toContain("Geral");
    // O número da página mora em Página e texto; a citação longa, em Citações.
    const itensDe = (nome: string) => Array.from(indice.querySelectorAll(".em-assunto")).find((a) => a.getAttribute("aria-label") === nome)!.textContent;
    expect(itensDe("Página e texto")).toContain("Número da página");
    expect(itensDe("Citações")).toContain("Citação longa");
    expect(itensDe("Depois do texto")).toContain("Glossário");
  });

  it("uma mudança acende o número do assunto e do filtro, o rodapé conta, e “Só o que mudou” deixa só o que mudou", async () => {
    await abrir();
    expect(rodape()).toBe("Nada por salvar");
    await mudarOCitacaoLonga();
    expect(rodape()).toBe("1 mudança por salvar");
    const indice = document.querySelector(".em-indice")!;
    const numeros = Array.from(indice.querySelectorAll(".em-numero")).map((n) => n.textContent);
    // o do filtro e o de Citações
    expect(numeros).toEqual(["1", "1"]);
    expect(item("Citação longa").hasAttribute("data-mudou")).toBe(true);
    expect(item("Parágrafo").hasAttribute("data-mudou")).toBe(false);
    clicar(indice.querySelector('[role="switch"]'));
    await esperar(50);
    expect(Array.from(indice.querySelectorAll(".em-item")).map((b) => b.textContent?.replace(/, mudado neste modelo/, ""))).toEqual(["Citação longa"]);
    expect(Array.from(indice.querySelectorAll(".em-assunto__titulo")).map((h) => h.querySelector("span:not(.em-numero)")?.textContent)).toEqual(["Citações"]);
  });

  it("a busca acha a regra e diz onde ela mora (“Citações · Citação longa”)", async () => {
    await abrir();
    const campo = document.querySelector<HTMLInputElement>('.em-indice input[type="search"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, "recuo à esquerda");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const achados = Array.from(document.querySelectorAll(".em-achado")).map((a) => a.textContent);
    expect(achados.some((t) => t?.includes("Citações · Citação longa"))).toBe(true);
  });

  it("o Ctrl+F fora do texto de exemplo leva à busca das regras; dentro dele, ao Localizar (R24)", async () => {
    const { ligarABuscaDaTela } = await import("./busca-da-tela");
    const desligar = ligarABuscaDaTela();
    await abrir();
    const campo = document.querySelector<HTMLInputElement>('.em-indice input[type="search"]')!;
    const apertar = () => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "f", code: "KeyF", ctrlKey: true, bubbles: true, cancelable: true })));
    const doCabecalho = Array.from(document.querySelectorAll<HTMLElement>("button")).find((b) => !b.closest(".area"))!;
    for (const de of [doCabecalho, item("Citação longa"), campo]) {
      act(() => de.focus());
      await apertar();
      expect(document.activeElement).toBe(campo);
      expect(document.querySelector(".localizar")).toBeNull();
    }
    act(() => document.querySelector<HTMLElement>(".ProseMirror.texto")!.focus());
    await apertar();
    expect(document.querySelector(".localizar")).not.toBeNull();
    desligar();
  });

  it("o botão do índice e o da coluna das regras têm nomes diferentes (leitor de tela e teclado: nunca dois “Regras do modelo”)", async () => {
    await abrir();
    const nomes = Array.from(document.querySelectorAll("button[aria-label]")).map((b) => b.getAttribute("aria-label")!);
    expect(nomes.filter((n) => n.startsWith("Regras do modelo"))).toEqual(["Regras do modelo (Alt+E)"]);
    expect(nomes.filter((n) => n.startsWith("Regras do elemento"))).toHaveLength(1);
  });

  it("o ✕ do índice o recolhe, e o botão da barra o abre de novo (como a Estrutura)", async () => {
    await abrir();
    expect(document.querySelector(".em-indice")).not.toBeNull();
    clicar(document.querySelector(".em-indice button[aria-label^='Recolher o índice']"));
    await esperar(300);
    expect(document.querySelector(".em-indice")).toBeNull();
    clicar(botao(/^Regras do modelo/));
    await esperar(300);
    expect(document.querySelector(".em-indice")).not.toBeNull();
  });
});

describe("o índice e a largura da janela (R6l: o índice, o texto e as regras não cabem juntos a 1000 px)", () => {
  it("a 1000 px o índice começa recolhido, e o botão da barra o abre por cima (e abrir um item o fecha de novo)", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 });
    await abrir();
    expect(document.querySelector(".em-indice")).toBeNull();
    // As regras do modelo continuam ao lado do texto: o painel abre sozinho com o primeiro elemento do exemplo, ou fica à espera.
    const abrirIndice = botao(/^Regras do modelo/)!;
    expect(abrirIndice).toBeTruthy();
    clicar(abrirIndice);
    await esperar(300);
    expect(document.querySelector(".em-indice")).not.toBeNull();
  });

  it("a 1500 px o índice está ao lado do texto desde o começo", async () => {
    await abrir();
    expect(document.querySelector(".em-indice")).not.toBeNull();
  });
});

describe("mudar, cancelar, salvar e sair", () => {
  it("“Fechar” sai direto quando nada mudou; com mudanças, ele é “Cancelar” e pergunta antes (R14f)", async () => {
    await abrir();
    const cab = () => document.querySelector(".em-cabecalho")!;
    clicar(botao("Fechar", cab()));
    expect(saiu).toBe(1);
    saiu = 0;
    await mudarOCitacaoLonga();
    expect(botao("Fechar", cab())).toBeFalsy();
    clicar(botao("Cancelar", cab()));
    await esperar(100);
    expect(saiu).toBe(0);
    expect(document.body.textContent).toContain("Sair sem salvar?");
    clicar(botao("Sair sem salvar"));
    expect(saiu).toBe(1);
  });

  it("o Ctrl+Z desfaz a regra mudada fora do texto (um desfazer só, R6k-2), e a conta e o índice voltam", async () => {
    await abrir();
    await mudarOCitacaoLonga();
    expect(rodape()).toBe("1 mudança por salvar");
    await act(async () => {
      document.body.focus();
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    });
    await esperar(200);
    expect(rodape()).toBe("Nada por salvar");
    expect(item("Citação longa").hasAttribute("data-mudou")).toBe(false);
  });

  it("voltar com mudanças pergunta; “Sair sem salvar” sai, e “Voltar ao modelo” fica", async () => {
    await abrir();
    clicar(botao(/Voltar para os modelos/));
    expect(saiu).toBe(1); // sem mudança, sai direto
    saiu = 0;
    await mudarOCitacaoLonga();
    clicar(botao(/Voltar para os modelos/));
    await esperar(100);
    expect(saiu).toBe(0);
    expect(document.body.textContent).toContain("Sair sem salvar?");
    expect(document.body.textContent).toContain("Uma mudança ainda não foi salva no modelo");
    clicar(botao("Voltar ao modelo"));
    await esperar(100);
    expect(document.body.textContent).not.toContain("Sair sem salvar?");
    clicar(botao(/Voltar para os modelos/));
    await esperar(100);
    clicar(botao("Sair sem salvar"));
    expect(saiu).toBe(1);
  });

  it("o Ctrl+S (R8b, linha 50) faz o que “Salvar” faz: com mudanças, abre a janela de salvar; sem elas, nada (e nunca a do navegador)", async () => {
    await abrirEmUso();
    const ctrlS = () => {
      const ev = new KeyboardEvent("keydown", { key: "s", code: "KeyS", ctrlKey: true, bubbles: true, cancelable: true });
      act(() => void document.body.dispatchEvent(ev));
      return ev;
    };
    expect(ctrlS().defaultPrevented).toBe(true);
    await esperar(100);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await mudarOCitacaoLonga();
    expect(ctrlS().defaultPrevented).toBe(true);
    await esperar(100);
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Salvar Meu modelo");
  });

  it("salvar o modelo grava a revisão 2, com o que mudou, e a conta zera", async () => {
    await abrirEmUso();
    await mudarOCitacaoLonga();
    clicar(botao("Salvar modelo"));
    await esperar(100);
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Sobe para a revisão 2");
    clicar(Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find((b) => b.textContent?.trim() === "Salvar modelo"));
    await esperar(600);
    expect(document.querySelector(".em-cabecalho h1")?.textContent).toBe("Modelo: Meu modelo");
    expect(rodape()).toBe("Nada por salvar");
    expect(document.querySelector(".em-cabecalho")?.textContent).toContain("revisão 2");
  });

  it("um modelo que nenhum trabalho usa salva direto, sem a janela, e o aviso não fala dos trabalhos (R14c, 34)", async () => {
    await abrir();
    await mudarOCitacaoLonga();
    clicar(botao("Salvar modelo"));
    await esperar(600);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(rodape()).toBe("Nada por salvar");
    expect(document.querySelector(".em-cabecalho")?.textContent).toContain("revisão 2");
    expect(document.body.textContent).not.toMatch(/trabalhos que usam/i);
  });
});
