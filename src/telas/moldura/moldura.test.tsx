// @vitest-environment jsdom
// R6a: as peças da moldura (o teclado, as paradas do Tab, a gaveta, a Estrutura e o lugar do texto na janela).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, useRef, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { proximaArea, ligarOTecladoDaMoldura } from "./teclado";
import { proximaParada, useParadaUnica } from "./paradas";
import { GavetaDaMoldura, TEMPO_DA_GAVETA_MS } from "./GavetaDaMoldura";
import { tituloDoCursor } from "./Estrutura";
import { deslocamentoDoTexto } from "./useTextoNoLugar";
import { tiraAEstrutura } from "./lugar-do-texto";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raizes: { root: Root; container: HTMLElement }[] = [];
function render(el: ReactNode) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  raizes.push({ root, container });
  act(() => root.render(el));
  return {
    container,
    rerender: (novo: ReactNode) => act(() => root.render(novo)),
    getByText: (t: string) => Array.from(container.querySelectorAll<HTMLElement>("*")).find((e) => e.textContent === t && e.children.length === 0)!,
  };
}
const fireEvent = {
  keyDown: (alvo: EventTarget, init: KeyboardEventInit) => act(() => void alvo.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))),
};

afterEach(() => {
  for (const { root, container } of raizes) {
    act(() => root.unmount());
    container.remove();
  }
  raizes = [];
  vi.useRealTimers();
});

describe("F6: de área em área (M-39)", () => {
  it("pula as áreas que não estão à mostra e dá a volta", () => {
    const existe = [true, true, false, true, false, true, false];
    expect(proximaArea(existe, -1, 1)).toBe(0);
    expect(proximaArea(existe, 1, 1)).toBe(3);
    expect(proximaArea(existe, 5, 1)).toBe(0);
    expect(proximaArea(existe, 0, -1)).toBe(5);
    expect(proximaArea([false, false], -1, 1)).toBe(-1);
  });

  it("no documento: F6 vai do texto à tira, e o Esc na tira volta ao texto", () => {
    const { container } = render(
      <div>
        <div className="md-cabecalho"><button>Arquivo</button></div>
        <div className="md-barra"><button>Negrito</button></div>
        <main className="folha" />
        <div className="md-tira"><button>Referências</button></div>
      </div>,
    );
    const focarOTexto = vi.fn();
    const desligar = ligarOTecladoDaMoldura(focarOTexto);
    const negrito = container.querySelector<HTMLButtonElement>(".md-barra button")!;
    negrito.focus();
    fireEvent.keyDown(document, { key: "F6" });
    expect(focarOTexto).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "F6", shiftKey: true });
    expect(document.activeElement?.textContent).toBe("Arquivo");
    container.querySelector<HTMLButtonElement>(".md-tira button")!.focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(focarOTexto).toHaveBeenCalledTimes(2);
    desligar();
  });

  it("pula a área escondida (no modo foco, a tira fica na página mas não aparece)", () => {
    const { container } = render(
      <div>
        <div className="md-cabecalho"><button>Arquivo</button></div>
        <main className="folha" />
        <div className="md-tira"><button>Referências</button></div>
      </div>,
    );
    const tira = container.querySelector<HTMLElement>(".md-tira")!;
    tira.checkVisibility = () => false;
    const focarOTexto = vi.fn();
    const desligar = ligarOTecladoDaMoldura(focarOTexto);
    // Sem nada com o foco, o F6 vai ao cabeçalho; do cabeçalho, ao texto; do texto, pula a tira e volta ao cabeçalho.
    container.querySelector<HTMLButtonElement>(".md-cabecalho button")!.focus();
    fireEvent.keyDown(document, { key: "F6", shiftKey: true });
    expect(focarOTexto).toHaveBeenCalledTimes(1);
    expect(document.activeElement?.textContent).not.toBe("Referências");
    desligar();
  });
});

function Barra() {
  const raiz = useRef<HTMLDivElement>(null);
  const p = useParadaUnica(raiz);
  return (
    <div ref={raiz} {...p}>
      <button>a</button>
      <button>b</button>
      <button disabled>c</button>
      <button>d</button>
    </div>
  );
}

describe("uma parada do Tab por área (M-70)", () => {
  it("a seta anda e dá a volta", () => {
    expect(proximaParada(3, 2, 1)).toBe(0);
    expect(proximaParada(3, 0, -1)).toBe(2);
    expect(proximaParada(0, 0, 1)).toBe(-1);
  });

  it("só um controle fica no Tab; as setas, Home e End mudam qual, pulando o desligado", () => {
    const { getByText } = render(<Barra />);
    const [a, b, d] = ["a", "b", "d"].map((t) => getByText(t));
    expect([a.tabIndex, b.tabIndex, d.tabIndex]).toEqual([0, -1, -1]);
    act(() => a.focus());
    fireEvent.keyDown(a, { key: "ArrowRight" });
    expect(document.activeElement).toBe(b);
    fireEvent.keyDown(b, { key: "ArrowRight" });
    expect(document.activeElement).toBe(d);
    fireEvent.keyDown(d, { key: "Home" });
    expect(document.activeElement).toBe(a);
    fireEvent.keyDown(a, { key: "End" });
    expect([a.tabIndex, b.tabIndex, d.tabIndex]).toEqual([-1, -1, 0]);
  });
});

describe("a gaveta da moldura", () => {
  it("aberta tem a largura pedida e o nome da área; fechada fica com 0 e fora do teclado", () => {
    const { container, rerender } = render(<GavetaDaMoldura lado="esquerda" largura={256} rotulo="Estrutura">conteúdo</GavetaDaMoldura>);
    const g = container.querySelector<HTMLElement>(".md-gaveta")!;
    expect(g.style.width).toBe("256px");
    expect(g.dataset.area).toBe("Estrutura");
    rerender(<GavetaDaMoldura lado="esquerda" largura={256} rotulo="Estrutura">{null}</GavetaDaMoldura>);
    expect(g.style.width).toBe("0px");
    expect(g.hasAttribute("inert")).toBe(true);
  });

  it("por cima do texto também tem a largura (antes ficava com 0 e não aparecia)", () => {
    const { container } = render(<GavetaDaMoldura lado="esquerda" largura={256} rotulo="Estrutura" porCima>x</GavetaDaMoldura>);
    const g = container.querySelector<HTMLElement>(".md-gaveta")!;
    expect(g.dataset.porCima).toBe("");
    expect(g.style.width).toBe("256px");
  });

  it("o conteúdo de quem fecha fica até o fim da animação", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<GavetaDaMoldura lado="direita" largura={400} rotulo="coluna">Referências</GavetaDaMoldura>);
    rerender(<GavetaDaMoldura lado="direita" largura={400} rotulo="coluna">{null}</GavetaDaMoldura>);
    expect(container.textContent).toContain("Referências");
    act(() => vi.advanceTimersByTime(TEMPO_DA_GAVETA_MS + 10));
    expect(container.textContent).not.toContain("Referências");
  });
});

describe("a Estrutura marca o título da seção do cursor", () => {
  it("o último título antes do cursor", () => {
    expect(tituloDoCursor([0, 4, 9], 6)).toBe(4);
    expect(tituloDoCursor([0, 4, 9], 9)).toBe(9);
    expect(tituloDoCursor([2, 4], 1)).toBeNull();
    expect(tituloDoCursor([2, 4], null)).toBeNull();
  });
});

describe("o texto centrado na janela", () => {
  it("desloca para o centro da janela, sem sair da folha", () => {
    // Janela 1400, folha começa em 256 (a Estrutura) e tem 1096: o centro pediria (1400-708)/2-256 = 90.
    expect(deslocamentoDoTexto(1400, 256, 1096, 708)).toBe(90);
    // A folha estreita (coluna à direita aberta): não passa da borda da folha.
    expect(deslocamentoDoTexto(1400, 256, 744, 708)).toBe(36);
    // A folha à direita do centro: nunca negativo.
    expect(deslocamentoDoTexto(1000, 400, 600, 580)).toBe(0);
  });

  it("a Prévia sempre tira a Estrutura; uma coluna só abaixo de 1360", () => {
    expect(tiraAEstrutura(1400, "previa")).toBe(true);
    expect(tiraAEstrutura(1400, "coluna")).toBe(false);
    expect(tiraAEstrutura(1000, "coluna")).toBe(true);
    expect(tiraAEstrutura(1000, null)).toBe(false);
  });
});
