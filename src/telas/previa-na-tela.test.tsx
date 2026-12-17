// @vitest-environment jsdom
// R6e: a Prévia refeita: o alto (título, página, Atualizar, Ampliar, ✕), "Atualizar sozinha" com o "?", as folhas brancas
// atrás das páginas e o miolo que rola.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

const svg = (n: number) =>
  `<svg class="typst-doc" viewBox="0 0 596 1700">${Array.from({ length: n }, (_, i) => `<g class="typst-page" transform="translate(0, ${i * 858})" data-page-width="596" data-page-height="842"><g></g></g>`).join("")}</svg>`;

const motorDeMentira = vi.hoisted(() => ({ segurar: false, liberar: () => {} }));
vi.mock("../conversor/motor", () => ({
  motor: {
    previa: async () => {
      if (motorDeMentira.segurar) await new Promise<void>((ok) => (motorDeMentira.liberar = ok));
      return { svg: svg(3), posicoes: [] };
    },
    fontesDoComputador: [],
  },
}));
vi.mock("../citacoes/lista-no-worker", () => ({ doProcessadorNoWorker: async () => ({ listas: null, citacoes: null }) }));
vi.mock("../conversor/typst", () => ({ documentoParaTypst: () => "" }));
vi.mock("../conversor/elementos", () => ({ arquivosDasImagens: () => [] }));
vi.mock("../modelos/embutidos", () => ({ textoNoModelo: () => "Times New Roman" }));

import Previa from "./Previa";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raizes: { root: Root; container: HTMLElement }[] = [];
async function render(el: ReactNode) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  raizes.push({ root, container });
  await act(async () => root.render(el));
  return { container, rerender: (novo: ReactNode) => act(async () => root.render(novo)) };
}
afterEach(() => {
  for (const { root, container } of raizes) {
    act(() => root.unmount());
    container.remove();
  }
  raizes = [];
  localStorage.clear();
});

const props = (extra: Record<string, unknown> = {}) => ({
  lerTexto: { current: () => ({ blocos: [] }) as never },
  lerNorma: { current: () => ({ modelo: { identificacao: { nome: "ABNT" } }, csl: "" }) as never },
  mudancas: new EventTarget(),
  nome: "Trabalho",
  aoFechar: vi.fn(),
  ...extra,
});
const botao = (c: HTMLElement, nome: string) => Array.from(c.querySelectorAll("button")).find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").trim() === nome);

describe("a Prévia refeita (R6e)", () => {
  it("o alto tem o título, Atualizar, Ampliar e o ✕, e fica fora do miolo que rola", async () => {
    const { container } = await render(<Previa {...props()} aoAmpliar={() => {}} />);
    const alto = container.querySelector(".md-gaveta__cabecalho")!;
    expect(alto.querySelector(".md-gaveta__titulo")?.textContent).toBe("Prévia");
    expect(botao(container, "Atualizar")).toBeTruthy();
    expect(botao(container, "Ampliar")).toBeTruthy();
    expect(botao(container, "Fechar a Prévia")).toBeTruthy();
    expect(container.querySelector(".previa-miolo")?.contains(alto)).toBe(false);
    expect(container.querySelector(".previa-miolo")?.getAttribute("role")).toBe("region");
  });

  it("o ✕ fecha; \"Ampliar\" pede a ampliação; ampliada, o mesmo botão é \"Reduzir\"", async () => {
    const aoFechar = vi.fn();
    const aoAmpliar = vi.fn();
    const { container, rerender } = await render(<Previa {...props({ aoFechar })} aoAmpliar={aoAmpliar} />);
    await act(async () => botao(container, "Fechar a Prévia")!.click());
    expect(aoFechar).toHaveBeenCalledTimes(1);
    await act(async () => botao(container, "Ampliar")!.click());
    expect(aoAmpliar).toHaveBeenCalledTimes(1);
    await rerender(<Previa {...props()} ampliada="real" aoAmpliar={aoAmpliar} />);
    expect(botao(container, "Ampliar")).toBeUndefined();
    expect(botao(container, "Reduzir")?.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector(".previa")?.getAttribute("data-ampliada")).toBe("real");
    await rerender(<Previa {...props()} ampliada="no-lugar" aoAmpliar={aoAmpliar} />);
    expect(container.querySelector(".previa")?.getAttribute("data-ampliada")).toBe("no-lugar");
  });

  it("sem o botão de ampliar (quem usa a Prévia sem a moldura), ele não aparece", async () => {
    const { container } = await render(<Previa {...props()} />);
    expect(botao(container, "Ampliar")).toBeUndefined();
  });

  it("\"Atualizar sozinha\" é um interruptor, ligado de começo, com o \"?\"; o selo do modelo saiu daqui (está no cabeçalho do trabalho)", async () => {
    const { container } = await render(<Previa {...props()} />);
    const chave = container.querySelector<HTMLInputElement>('.previa-faixa input[role="switch"]')!;
    expect(chave.checked).toBe(true);
    expect(container.querySelector(".previa-faixa")?.textContent).toContain("Atualizar sozinha");
    expect(botao(container, "Para que serve “Atualizar sozinha”")).toBeTruthy();
    expect(container.querySelector(".selo-norma")).toBeNull();
  });

  it("enquanto a primeira montagem não chega, o carregando grande no meio, sem páginas", async () => {
    motorDeMentira.segurar = true;
    try {
      const { container } = await render(<Previa {...props()} />);
      expect(container.querySelector(".previa-espera")?.textContent).toContain("Montando as páginas…");
      expect(container.querySelector(".previa-paginas")).toBeNull();
      expect(container.textContent).not.toContain("Página 1");
    } finally {
      await act(async () => motorDeMentira.liberar());
      motorDeMentira.segurar = false;
    }
  });

  it("as páginas chegam: o alto diz \"Página 1 de 3\" e cada página ganha uma folha branca atrás, em porcentagem do desenho", async () => {
    const { container } = await render(<Previa {...props()} />);
    expect(container.querySelector(".md-gaveta__apoio")?.textContent).toBe("Página 1 de 3");
    const folhas = Array.from(container.querySelectorAll<HTMLElement>(".previa-folhas > .previa-folha"));
    expect(folhas).toHaveLength(3);
    // 3 páginas de 842 pt com 16 pt entre elas: 2 × 858 + 842 = 2558 pt
    expect(parseFloat(folhas[0].style.top)).toBe(0);
    expect(parseFloat(folhas[1].style.top)).toBeCloseTo((858 / 2558) * 100, 3);
    expect(parseFloat(folhas[2].style.height)).toBeCloseTo((842 / 2558) * 100, 3);
    expect(folhas[0].style.width).toBe("100%");
    // O desenho do Typst e as folhas ficam na mesma caixa, as folhas por baixo.
    expect(container.querySelector(".previa-paginas")?.firstElementChild?.className).toBe("previa-folhas");
  });
});
