// @vitest-environment jsdom
// R2d-1, item M-71: cada referência da lista no texto se lê pelo próprio texto. Antes, o nome do botão era
// "Referência. Enter abre as opções.": o leitor de tela não lia a referência. E a lista (ol) tinha botões como filhos
// diretos, o que uma lista não admite (o axe-core apontava).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReferenciaNaLista } from "../citacoes/lista-a-mao";
import type { ListasNoTexto, VistaDoBloco, ControleDaObraNoBloco } from "../editor/listas-no-texto";
import { ListaDeObras } from "./ListaDeReferenciasNoTexto";
import { ReferenciaNoBloco } from "./ReferenciaDaObraNoTexto";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Como o leitor de tela monta o nome: o texto dos elementos que o aria-labelledby aponta. */
const nomeDe = (el: Element) =>
  (el.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();
const descricaoDe = (el: Element) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();

describe("a lista de referências no texto, para o leitor de tela (M-71)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const lista: ReferenciaNaLista[] = [
    { id: "silva", pedacos: [{ texto: "SILVA, Ana. " }, { texto: "Um livro", italico: true }, { texto: ". 2019." }] },
    { id: "souza", pedacos: [{ texto: "SOUZA, Beto. Escrita à mão. 2021." }], automatica: [{ texto: "SOUZA, Beto. Outro." }], movida: true },
  ];
  const desenhar = () =>
    act(async () =>
      raiz.render(<ListaDeObras lista={lista} avisos={[{ tipo: "a-mao-mudou", referencia: "souza", mensagem: "mudou" }]} lido={{ pos: 0 }} editor={null} controle={{ abrir: () => {} } as never} listas={{ blocoMudou: () => {} } as never} estilo={[]} />),
    );

  it("a lista só tem itens de lista como filhos, e o botão vai dentro do item", async () => {
    await desenhar();
    const ol = div.querySelector("ol")!;
    const filhos = Array.from(ol.children);
    expect(filhos).toHaveLength(2);
    for (const f of filhos) {
      expect(f.tagName).toBe("LI");
      expect(f.hasAttribute("role")).toBe(false);
      expect(f.querySelectorAll('[role="button"]')).toHaveLength(1);
    }
  });

  it("o nome de cada botão é o texto da referência, e não “Referência. Enter abre as opções.”", async () => {
    await desenhar();
    const botoes = Array.from(div.querySelectorAll('[role="button"]'));
    expect(nomeDe(botoes[0])).toBe("SILVA, Ana. Um livro. 2019.");
    expect(nomeDe(botoes[1])).toBe("SOUZA, Beto. Escrita à mão. 2021.");
    for (const b of botoes) expect(b.getAttribute("aria-label")).toBeNull();
  });

  it("a instrução (e as marcas) vão na descrição, que o leitor lê depois do nome", async () => {
    await desenhar();
    const botoes = Array.from(div.querySelectorAll('[role="button"]'));
    expect(descricaoDe(botoes[0])).toBe("Enter abre as opções; Esc volta ao texto.");
    expect(descricaoDe(botoes[1])).toContain("à mão, movida, mudou");
    expect(descricaoDe(botoes[1])).toContain("Alt com seta para cima ou para baixo move");
  });

  it("nenhuma referência é parada do Tab (R8a, linha 11): o Tab de um parágrafo não vai parar no fim do trabalho", async () => {
    await desenhar();
    const botoes = Array.from(div.querySelectorAll<HTMLElement>('[role="button"]'));
    expect(botoes).toHaveLength(2);
    for (const b of botoes) expect(b.tabIndex).toBe(-1);
  });

  it("as setas andam entre as referências, e o Enter abre a janelinha da que tem o foco", async () => {
    const abrir = vi.fn();
    await act(async () => raiz.render(<ListaDeObras lista={lista} avisos={[]} lido={{ pos: 0 }} editor={null} controle={{ abrir } as never} listas={{ blocoMudou: () => {} } as never} estilo={[]} />));
    const botoes = Array.from(div.querySelectorAll<HTMLElement>('[role="button"]'));
    const tecla = (el: HTMLElement, key: string) => act(async () => void el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    botoes[0].focus();
    await tecla(botoes[0], "ArrowDown");
    expect(document.activeElement).toBe(botoes[1]);
    await tecla(botoes[1], "ArrowUp");
    expect(document.activeElement).toBe(botoes[0]);
    await tecla(botoes[0], "End");
    expect(document.activeElement).toBe(botoes[1]);
    await tecla(botoes[1], "Enter");
    expect(abrir).toHaveBeenCalledTimes(1);
  });

  it("os ids de nome e descrição são únicos na página", async () => {
    await desenhar();
    const ids = Array.from(div.querySelectorAll("[id]")).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("a referência da obra no texto, para o leitor de tela (M-71)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  it("o nome do botão é o texto da referência, e a instrução vai na descrição", async () => {
    const vista = { ler: () => ({ pos: 0, no: { attrs: { obra: "silva" } } }), dom: div } as unknown as VistaDoBloco;
    const listas = {
      esperando: false,
      pronta: { daObra: { silva: { id: "silva", pedacos: [{ texto: "SILVA, Ana. Um livro. 2019." }] } }, ordem: undefined },
      ouvir: () => () => {},
      ler: () => 0,
    } as unknown as ListasNoTexto;
    await act(async () => raiz.render(<ReferenciaNoBloco vista={vista} listas={listas} editor={null} controle={{ abrir: () => {} } as unknown as ControleDaObraNoBloco} />));
    const botao = div.querySelector('[role="button"]')!;
    expect(nomeDe(botao)).toBe("SILVA, Ana. Um livro. 2019.");
    expect(botao.getAttribute("aria-label")).toBeNull();
    expect(descricaoDe(botao)).toBe("Enter abre as opções; Esc volta ao texto.");
  });
});
