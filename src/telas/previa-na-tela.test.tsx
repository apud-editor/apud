// @vitest-environment jsdom
// R6e: a Prévia refeita: o alto (título, página, Atualizar, Ampliar, ✕), "Atualizar ▾" com "Atualizar automaticamente" e o "?" na janelinha, as folhas brancas
// atrás das páginas e o miolo que rola.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

const svg = (n: number) =>
  `<svg class="typst-doc" viewBox="0 0 596 1700">${Array.from({ length: n }, (_, i) => `<g class="typst-page" transform="translate(0, ${i * 858})" data-page-width="596" data-page-height="842"><g></g></g>`).join("")}</svg>`;

const motorDeMentira = vi.hoisted(() => ({ segurar: false, liberar: () => {}, numeros: [] as [number, string][] }));
vi.mock("../conversor/motor", () => ({
  motor: {
    previa: async () => {
      if (motorDeMentira.segurar) await new Promise<void>((ok) => (motorDeMentira.liberar = ok));
      return { svg: svg(3), posicoes: [], numeros: motorDeMentira.numeros };
    },
    fontesDoComputador: [],
  },
}));
vi.mock("../citacoes/lista-no-worker", () => ({ doProcessadorNoWorker: async () => ({ listas: null, citacoes: null }) }));
vi.mock("../conversor/typst", () => ({ documentoParaTypst: () => "" }));
vi.mock("../conversor/elementos", () => ({ arquivosDasImagens: () => [] }));
vi.mock("../modelos/embutidos", () => ({ textoNoModelo: () => "Times New Roman" }));

import { animarNoTeste } from "../tema/animar-no-teste";
import { TEMPO_DA_GAVETA_MS } from "./moldura/GavetaDaMoldura";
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
  });

  it("sem o botão de ampliar (quem usa a Prévia sem a moldura), ele não aparece", async () => {
    const { container } = await render(<Previa {...props()} />);
    expect(botao(container, "Ampliar")).toBeUndefined();
  });

  it("\"Atualizar ▾\": a setinha abre a janelinha com \"Atualizar automaticamente\" (ligado de começo) e o \"?\"; não há mais a linha embaixo do cabeçalho nem o selo do modelo", async () => {
    const { container } = await render(<Previa {...props()} />);
    expect(container.querySelector(".previa-faixa")).toBeNull();
    expect(container.querySelector(".selo-norma")).toBeNull();
    expect(document.querySelector('input[role="switch"]')).toBeNull();
    const setinha = botao(container, "Como a Prévia se atualiza")!;
    expect(setinha.getAttribute("aria-expanded")).toBe("false");
    await act(async () => setinha.click());
    expect(setinha.getAttribute("aria-expanded")).toBe("true");
    // A janelinha vai num portal em document.body.
    const chave = document.querySelector<HTMLInputElement>('.previa-automatica input[role="switch"]')!;
    expect(chave.checked).toBe(true);
    expect(document.querySelector(".ap-janelinha")?.textContent).toContain("Atualizar a Prévia");
    expect(document.querySelector(".previa-automatica")?.textContent).toContain("Automaticamente");
    expect(Array.from(document.querySelectorAll("button")).some((b) => b.getAttribute("aria-label") === "Para que serve “Atualizar automaticamente”")).toBe(true);
    await act(async () => chave.click());
    expect(chave.checked).toBe(false);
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

  it("as páginas chegam: o alto diz \"Folha 1 de 3\" (a folha não tem número impresso) e cada página ganha uma folha branca atrás, em porcentagem do desenho", async () => {
    const { container } = await render(<Previa {...props()} />);
    expect(container.querySelector(".md-gaveta__apoio")?.textContent).toBe("Folha 1 de 3");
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

  it("o alto mostra primeiro o número impresso na folha e, depois, a conta das folhas (R8d, linha 61)", async () => {
    motorDeMentira.numeros = [[1, "ii"], [2, "3"]];
    try {
      const { container } = await render(<Previa {...props()} />);
      expect(container.querySelector(".md-gaveta__apoio")?.textContent).toBe("Página ii · folha 1 de 3");
    } finally {
      motorDeMentira.numeros = [];
    }
  });
});

describe("a Prévia no lugar do texto, abaixo de 1200 px (R8d, linha 25)", () => {
  const radios = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLButtonElement>('.previa-troca [role="radio"]'));

  it("a troca \"Texto | Prévia\" toma o lugar do título (que fica para o leitor de tela), e \"Ampliar\" não aparece", async () => {
    const aoMudar = vi.fn();
    const { container } = await render(<Previa {...props()} troca={{ vista: "previa", aoMudar }} />);
    expect(radios(container).map((r) => r.textContent)).toEqual(["Texto", "Prévia"]);
    expect(radios(container)[1]!.getAttribute("aria-checked")).toBe("true");
    expect(container.querySelector(".md-gaveta__cabecalho h2")?.className).toBe("ap-so-leitor");
    expect(botao(container, "Ampliar")).toBeUndefined();
    expect(botao(container, "Atualizar")).toBeTruthy();
    expect(container.querySelector(".previa")?.hasAttribute("data-no-lugar")).toBe(true);
    await act(async () => radios(container)[0]!.click());
    expect(aoMudar).toHaveBeenCalledWith("texto");
  });

  it("com \"Texto\" escolhido, só a troca e o ✕ ficam no alto; as páginas continuam montadas (a página não se perde)", async () => {
    const aoFechar = vi.fn();
    const { container } = await render(<Previa {...props({ aoFechar })} troca={{ vista: "texto", aoMudar: () => {} }} />);
    expect(container.querySelector(".previa")?.getAttribute("data-vista")).toBe("texto");
    expect(botao(container, "Atualizar")).toBeUndefined();
    expect(container.querySelector(".md-gaveta__apoio")).toBeNull();
    expect(container.querySelector(".previa-paginas")).not.toBeNull();
    await act(async () => botao(container, "Fechar a Prévia")!.click());
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });
});

describe("a Prévia abre deslizando, e só depois monta as páginas (R18b)", () => {
  it("o trabalho não é lido no meio do movimento; sem movimento, é lido já", async () => {
    const lerTexto = vi.fn(() => ({ blocos: [] }) as never);
    const previa = () => <Previa {...props({ lerTexto: { current: lerTexto } })} />;
    const ligada = animarNoTeste();
    // O relógio é o do teste: num computador lento, o tempo não passa sozinho.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await render(previa());
      await act(() => vi.advanceTimersByTimeAsync(TEMPO_DA_GAVETA_MS));
      expect(lerTexto).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(lerTexto).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
      ligada.desligar();
    }
    lerTexto.mockClear();
    await render(previa());
    expect(lerTexto).toHaveBeenCalledOnce();
  });
});

describe("a Prévia reaberta (R18c)", () => {
  afterEach(() => {
    motorDeMentira.segurar = false;
    motorDeMentira.liberar();
  });
  const fechar = () => {
    const { root, container } = raizes.pop()!;
    act(() => root.unmount());
    container.remove();
  };

  it("mostra na hora as últimas páginas daquele trabalho, enquanto as refaz por trás", async () => {
    await render(<Previa {...props()} guardarComo="um.apud" />);
    await act(async () => new Promise((ok) => setTimeout(ok, 50)));
    fechar();
    motorDeMentira.segurar = true;
    const { container } = await render(<Previa {...props()} guardarComo="um.apud" />);
    expect(container.querySelectorAll("g.typst-page")).toHaveLength(3);
    expect(container.textContent).not.toContain("Montando as páginas");
  });

  it("outro trabalho não vê essas páginas", async () => {
    await render(<Previa {...props()} guardarComo="um.apud" />);
    await act(async () => new Promise((ok) => setTimeout(ok, 50)));
    fechar();
    motorDeMentira.segurar = true;
    const { container } = await render(<Previa {...props()} guardarComo="outro.apud" />);
    expect(container.querySelector("g.typst-page")).toBeNull();
    expect(container.textContent).toContain("Montando as páginas");
  });
});

