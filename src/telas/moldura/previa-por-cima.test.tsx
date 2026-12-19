// @vitest-environment jsdom
// R6e: a Prévia por cima do texto: a caixa da gaveta como camada, o "Ampliar" que não se lembra e o Esc.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { GavetaDaMoldura, TEMPO_DA_GAVETA_MS } from "./GavetaDaMoldura";
import { ligarOEscDaPrevia, type DaPrevia } from "./esc-da-previa";
import { focoNaTroca, usePreviaNaJanela } from "./usePreviaNaJanela";
import { alternarModoFoco, zerarExibicao } from "../exibicao";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raizes: { root: Root; container: HTMLElement }[] = [];
function render(el: ReactNode) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  raizes.push({ root, container });
  act(() => root.render(el));
  return { container, rerender: (novo: ReactNode) => act(() => root.render(novo)) };
}
afterEach(() => {
  for (const { root, container } of raizes) {
    act(() => root.unmount());
    container.remove();
  }
  raizes = [];
  vi.useRealTimers();
  zerarExibicao();
  document.body.innerHTML = "";
});

describe("a gaveta da direita como camada por cima do texto", () => {
  const gaveta = (c: HTMLElement) => c.querySelector<HTMLElement>(".md-gaveta")!;
  const dentro = (c: HTMLElement) => c.querySelector<HTMLElement>(".md-gaveta__dentro")!;

  it("abaixo de 1360 px a Prévia não ocupa lugar ao lado do texto: a caixa tem largura 0 e o desenho, 560, solto", () => {
    const { container } = render(
      <GavetaDaMoldura lado="direita" largura={0} larguraDaCamada={560} rotulo="Prévia">
        <p>Prévia</p>
      </GavetaDaMoldura>,
    );
    expect(gaveta(container).style.width).toBe("0px");
    expect(dentro(container).style.width).toBe("560px");
    expect(gaveta(container).hasAttribute("data-camada")).toBe(true);
    expect(gaveta(container).hasAttribute("data-solta")).toBe(true);
  });

  it("ampliada na janela larga: a caixa guarda os 560 px do lado do texto (ele não se mexe) e o desenho cresce para 834, sem deslizar", () => {
    const { container } = render(
      <GavetaDaMoldura lado="direita" largura={560} larguraDaCamada={834} rotulo="Prévia">
        <p>Prévia</p>
      </GavetaDaMoldura>,
    );
    expect(gaveta(container).style.width).toBe("560px");
    expect(dentro(container).style.width).toBe("834px");
    expect(gaveta(container).hasAttribute("data-camada")).toBe(true);
    expect(gaveta(container).hasAttribute("data-solta")).toBe(false);
  });

  it("ao lado do texto (janela larga, sem ampliar) não é camada", () => {
    const { container } = render(
      <GavetaDaMoldura lado="direita" largura={560} larguraDaCamada={560} rotulo="Prévia">
        <p>Prévia</p>
      </GavetaDaMoldura>,
    );
    expect(gaveta(container).hasAttribute("data-camada")).toBe(false);
  });

  it("ao fechar, a camada fica como estava até a animação acabar (não vira coluna no meio do caminho)", () => {
    vi.useFakeTimers();
    const aberta = (
      <GavetaDaMoldura lado="direita" largura={0} larguraDaCamada={560} rotulo="Prévia">
        <p>Prévia</p>
      </GavetaDaMoldura>
    );
    const { container, rerender } = render(aberta);
    rerender(
      <GavetaDaMoldura lado="direita" largura={340} rotulo="Prévia">
        {null}
      </GavetaDaMoldura>,
    );
    expect(gaveta(container).hasAttribute("data-camada")).toBe(true);
    expect(dentro(container).style.width).toBe("560px");
    expect(gaveta(container).hasAttribute("data-aberta")).toBe(false);
    act(() => void vi.advanceTimersByTime(TEMPO_DA_GAVETA_MS + 10));
    expect(container.querySelector(".md-gaveta__dentro")).toBeNull();
  });
});

describe("o \"Ampliar\" não se lembra (pendência 7)", () => {
  function Prova({ aberta, janela }: { aberta: boolean; janela: number }) {
    const a = usePreviaNaJanela(aberta, janela);
    return (
      <>
        <button data-ampliacao={a.ampliacao ?? "nada"} data-vista={a.vista ?? "nada"} onClick={a.alternar}>
          x
        </button>
        <button className="texto" onClick={() => a.mostrar("texto")}>
          Texto
        </button>
      </>
    );
  }
  const botao = (c: HTMLElement) => c.querySelector("button")!;

  it("ampliar, fechar e abrir de novo: abre nos 560 px", () => {
    const { container, rerender } = render(<Prova aberta janela={1400} />);
    expect(botao(container).dataset.ampliacao).toBe("nada");
    act(() => botao(container).click());
    expect(botao(container).dataset.ampliacao).toBe("real");
    rerender(<Prova aberta={false} janela={1400} />);
    rerender(<Prova aberta janela={1400} />);
    expect(botao(container).dataset.ampliacao).toBe("nada");
  });

  it("de 1200 a 1359 px a ampliação é a do tamanho real; \"Reduzir\" (o mesmo botão) volta", () => {
    const { container } = render(<Prova aberta janela={1280} />);
    act(() => botao(container).click());
    expect(botao(container).dataset.ampliacao).toBe("real");
    act(() => botao(container).click());
    expect(botao(container).dataset.ampliacao).toBe("nada");
  });

  it("abaixo de 1200 px não há ampliação; estreitar a janela com a Prévia ampliada desfaz o \"Ampliar\"", () => {
    const { container, rerender } = render(<Prova aberta janela={1400} />);
    act(() => botao(container).click());
    expect(botao(container).dataset.ampliacao).toBe("real");
    rerender(<Prova aberta janela={1000} />);
    expect(botao(container).dataset.ampliacao).toBe("nada");
    rerender(<Prova aberta janela={1400} />);
    expect(botao(container).dataset.ampliacao).toBe("nada");
  });

  it("com a Prévia fechada, nunca há ampliação", () => {
    const { container } = render(<Prova aberta={false} janela={1400} />);
    act(() => botao(container).click());
    expect(botao(container).dataset.ampliacao).toBe("nada");
  });
});

describe("a troca \"Texto | Prévia\" abaixo de 1200 px (R8d)", () => {
  function Prova({ aberta, janela }: { aberta: boolean; janela: number }) {
    const a = usePreviaNaJanela(aberta, janela);
    return (
      <>
        <span data-vista={a.vista ?? "nada"} />
        <button onClick={() => a.mostrar(a.vista === "previa" ? "texto" : "previa")}>trocar</button>
      </>
    );
  }
  const vista = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-vista]")!.dataset.vista;
  const trocar = (c: HTMLElement) => act(() => c.querySelector("button")!.click());

  it("abrir a Prévia abaixo de 1200 px mostra a Prévia; de 1200 px para cima não há troca", () => {
    expect(vista(render(<Prova aberta janela={1000} />).container)).toBe("previa");
    expect(vista(render(<Prova aberta janela={1200} />).container)).toBe("nada");
    expect(vista(render(<Prova aberta={false} janela={1000} />).container)).toBe("nada");
  });

  it("\"Texto\" e de volta; fechar e abrir de novo mostra a Prévia", () => {
    const { container, rerender } = render(<Prova aberta janela={1000} />);
    trocar(container);
    expect(vista(container)).toBe("texto");
    trocar(container);
    expect(vista(container)).toBe("previa");
    trocar(container);
    rerender(<Prova aberta={false} janela={1000} />);
    rerender(<Prova aberta janela={1000} />);
    expect(vista(container)).toBe("previa");
  });

  it("estreitar a janela com a Prévia aberta e o cursor no texto mostra o texto (ninguém escreve às cegas debaixo da Prévia)", () => {
    const { container, rerender } = render(<Prova aberta janela={1366} />);
    rerender(<Prova aberta janela={1000} />);
    expect(vista(container)).toBe("texto");
  });

  it("estreitar a janela com o foco dentro da Prévia mostra a Prévia", () => {
    const previa = document.createElement("aside");
    previa.className = "previa";
    const miolo = document.createElement("div");
    miolo.tabIndex = 0;
    previa.appendChild(miolo);
    document.body.appendChild(previa);
    miolo.focus();
    const { container, rerender } = render(<Prova aberta janela={1366} />);
    rerender(<Prova aberta janela={1000} />);
    expect(vista(container)).toBe("previa");
  });
});

describe("o Esc da Prévia", () => {
  let estado: { ampliada: boolean; porCima: boolean };
  let chamadas: string[];
  let desligar: () => void;
  const da = (): DaPrevia => ({
    ampliada: () => estado.ampliada,
    porCima: () => estado.porCima,
    reduzir: () => chamadas.push("reduzir"),
    fechar: () => chamadas.push("fechar"),
    devolverOCursor: () => chamadas.push("cursor"),
  });
  const esc = (alvo: Element | Document = document) => {
    const ev = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => void alvo.dispatchEvent(ev));
    return ev;
  };
  /** O texto (um editor de mentira dentro de .folha) e a Prévia, com um botão dentro. */
  const montar = () => {
    document.body.innerHTML = `<main class="folha"><div id="texto" contenteditable="true" tabindex="0"></div></main><aside class="previa"><button id="atualizar">Atualizar</button></aside>`;
  };
  beforeEach(() => {
    estado = { ampliada: false, porCima: false };
    chamadas = [];
    montar();
    desligar = ligarOEscDaPrevia(da());
  });
  afterEach(() => desligar());

  it("ampliada: o Esc reduz, e o cursor volta ao texto (com o foco no texto ou na Prévia)", () => {
    estado.ampliada = true;
    (document.getElementById("texto") as HTMLElement).focus();
    expect(esc(document.activeElement!).defaultPrevented).toBe(true);
    expect(chamadas).toEqual(["reduzir", "cursor"]);
    chamadas.length = 0;
    (document.getElementById("atualizar") as HTMLElement).focus();
    esc(document.activeElement!);
    expect(chamadas).toEqual(["reduzir", "cursor"]);
  });

  it("por cima do texto (abaixo de 1360 px): o Esc fecha, mesmo com o foco no texto", () => {
    estado.porCima = true;
    (document.getElementById("texto") as HTMLElement).focus();
    esc(document.activeElement!);
    expect(chamadas).toEqual(["fechar", "cursor"]);
  });

  it("ampliada por cima do texto: primeiro reduz; no segundo Esc, fecha", () => {
    estado.ampliada = true;
    estado.porCima = true;
    esc();
    expect(chamadas[0]).toBe("reduzir");
    estado.ampliada = false;
    esc();
    expect(chamadas.filter((c) => c !== "cursor")).toEqual(["reduzir", "fechar"]);
  });

  it("ao lado do texto, sem ampliar: o Esc de dentro da Prévia só devolve o cursor; no texto, não mexe em nada", () => {
    (document.getElementById("atualizar") as HTMLElement).focus();
    esc(document.activeElement!);
    expect(chamadas).toEqual(["cursor"]);
    chamadas.length = 0;
    (document.getElementById("texto") as HTMLElement).focus();
    expect(esc(document.activeElement!).defaultPrevented).toBe(false);
    expect(chamadas).toEqual([]);
  });

  it("deixa o Esc para o que está aberto na frente (uma janela, um menu), para o modo foco e para outra peça com o foco", () => {
    estado.porCima = true;
    (document.getElementById("texto") as HTMLElement).focus();
    const janela = document.createElement("div");
    janela.setAttribute("role", "dialog");
    document.body.appendChild(janela);
    esc(document.activeElement!);
    expect(chamadas).toEqual([]);
    janela.remove();
    // O foco numa peça de fora do texto e da Prévia (a barrinha do Localizar, o cabeçalho): o Esc é dela.
    const fora = document.createElement("input");
    document.body.appendChild(fora);
    fora.focus();
    esc(fora);
    expect(chamadas).toEqual([]);
    fora.remove();
    // O "?" aceso fecha o cartão dele com o Esc.
    const ajuda = document.createElement("button");
    ajuda.setAttribute("aria-expanded", "true");
    document.querySelector(".previa")!.appendChild(ajuda);
    ajuda.focus();
    esc(ajuda);
    expect(chamadas).toEqual([]);
  });

  it("no modo foco a Prévia está escondida: o Esc é do modo foco", () => {
    estado.porCima = true;
    alternarModoFoco();
    esc();
    expect(chamadas).toEqual([]);
  });

  it("sem a Prévia por cima nem ampliada e sem foco nela, o Esc passa", () => {
    expect(esc().defaultPrevented).toBe(false);
    expect(chamadas).toEqual([]);
  });
});

describe("para onde vai o foco com a troca \"Texto | Prévia\" (R8d)", () => {
  it("mostrando a Prévia, o foco vai para a troca (a não ser que já esteja na Prévia)", () => {
    expect(focoNaTroca("texto", "previa", false, false)).toBe("troca");
    expect(focoNaTroca(null, "previa", false, true)).toBe("troca");
    expect(focoNaTroca("texto", "previa", true, false)).toBeNull();
  });
  it("voltando ao texto, o cursor volta (se o foco estava na Prévia ou em lugar nenhum)", () => {
    expect(focoNaTroca("previa", "texto", true, false)).toBe("texto");
    expect(focoNaTroca("previa", "texto", false, true)).toBe("texto");
    expect(focoNaTroca("previa", "texto", false, false)).toBeNull();
  });
  it("alargar a janela mostrando a Prévia: a troca some com o foco nela, e o cursor volta ao texto (antes, o foco se perdia)", () => {
    expect(focoNaTroca("previa", null, false, true)).toBe("texto");
    expect(focoNaTroca("texto", null, false, true)).toBeNull();
    expect(focoNaTroca("previa", null, true, false)).toBeNull();
  });
});
