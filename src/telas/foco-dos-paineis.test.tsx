// @vitest-environment jsdom
// R2d-1, item M-39 (o painel "Opções do bloco" e a gaveta): o Alt+O e o Alt+R levam o foco para dentro da peça que
// abrem, e o Esc a fecha e devolve o cursor ao texto. Antes, o foco ficava no texto e o Esc não fechava nada.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Painel } from "./atalhos";
import { MARCA_DO_FECHAR, MARCA_DO_FOCO_DA_PECA, primeiroControleDaPeca } from "./foco-na-peca";
import { useAtalhosDosPaineis } from "./foco-dos-paineis";
import { useUmaJanelinhaPorVez } from "../editor/uma-janelinha-por-vez";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("o primeiro controle de uma peça", () => {
  const montar = (html: string) => {
    const raiz = document.createElement("div");
    raiz.innerHTML = html;
    document.body.appendChild(raiz);
    return raiz;
  };
  it("pula o botão de fechar, os controles desligados e os que o Tab não alcança", () => {
    const raiz = montar(`<button ${MARCA_DO_FECHAR}>Fechar</button><button disabled>Desligado</button><button tabindex="-1">Aba sem foco</button><input type="hidden"><button id="certo">Buscar</button>`);
    expect(primeiroControleDaPeca(raiz)?.id).toBe("certo");
    raiz.remove();
  });
  it("o controle marcado como o do foco vale mais que a ordem da tela (a busca da gaveta vem depois do cadeado: Alt+R, linha 14)", () => {
    const raiz = montar(`<button id="cadeado" title="Travar as obras deste trabalho">T</button><button ${MARCA_DO_FECHAR}>Fechar</button><input id="busca" ${MARCA_DO_FOCO_DA_PECA}>`);
    expect(primeiroControleDaPeca(raiz)?.id).toBe("busca");
    raiz.remove();
  });
  it("sem nenhum controle, devolve nada", () => {
    const raiz = montar(`<p>Só texto</p>`);
    expect(primeiroControleDaPeca(raiz)).toBeNull();
    raiz.remove();
  });
});

describe("os atalhos dos painéis (Alt+O, Alt+R) e o Esc", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const devolver = vi.fn();
  let painelDeAgora: Painel | null = null;

  /** A tela do trabalho em miniatura: o texto, e os painéis com o botão de fechar e um primeiro controle de verdade. */
  function Tela({ comecaCom = null, gavetaOcupada = false }: { comecaCom?: Painel | null; gavetaOcupada?: boolean }) {
    const [painel, setPainel] = useState<Painel | null>(comecaCom);
    painelDeAgora = painel;
    useAtalhosDosPaineis({
      painel,
      alternar: (qual) => setPainel((atual) => (atual === qual ? null : qual)),
      fechar: () => setPainel(null),
      devolverOCursor: devolver,
    });
    return (
      <div>
        <div id="texto" tabIndex={0} />
        {painel === "referencias" && (
          <aside className="gaveta" {...(gavetaOcupada ? {} : { "data-fecha-com-esc": "" })}>
            <button type="button" {...{ [MARCA_DO_FECHAR]: "" }} onClick={() => setPainel(null)}>
              Fechar
            </button>
            <button type="button" id="aba-da-gaveta">
              Neste trabalho
            </button>
          </aside>
        )}
        {painel === "ajustes" && (
          <div className="pc" data-fecha-com-esc="">
            <button type="button" {...{ [MARCA_DO_FECHAR]: "" }} onClick={() => setPainel(null)}>
              Fechar
            </button>
            <button type="button" id="todos-os-iguais">
              Todos os iguais
            </button>
          </div>
        )}
        {painel === "previa" && <aside className="previa">Prévia</aside>}
      </div>
    );
  }

  beforeEach(() => {
    devolver.mockClear();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const montarTela = async (props: Parameters<typeof Tela>[0] = {}) => {
    await act(async () => raiz.render(<Tela {...props} />));
    div.querySelector<HTMLElement>("#texto")!.focus();
  };
  const apertar = (alvo: Element, tecla: Partial<KeyboardEventInit>) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...tecla })));
  const alt = (codigo: string) => apertar(document.activeElement ?? document.body, { altKey: true, code: codigo, key: "dead" });

  it("o Alt+R abre a gaveta e leva o foco para o primeiro controle dela (não o Fechar)", async () => {
    await montarTela();
    await alt("KeyR");
    await act(async () => void (await espera(50)));
    expect(painelDeAgora).toBe("referencias");
    expect(document.activeElement?.id).toBe("aba-da-gaveta");
  });

  it("o Alt+O abre o painel e leva o foco para dentro dele", async () => {
    await montarTela();
    await alt("KeyO");
    await act(async () => void (await espera(50)));
    expect(painelDeAgora).toBe("ajustes");
    expect(document.activeElement?.id).toBe("todos-os-iguais");
  });

  it("o Esc dentro da peça a fecha e devolve o cursor ao texto", async () => {
    await montarTela();
    await alt("KeyR");
    await act(async () => void (await espera(50)));
    await apertar(document.activeElement!, { key: "Escape", code: "Escape" });
    await act(async () => void (await espera(50)));
    expect(painelDeAgora).toBeNull();
    expect(devolver).toHaveBeenCalled();
  });

  it("o mesmo atalho de novo fecha a peça e também devolve o cursor ao texto (o foco não cai no fundo da página)", async () => {
    await montarTela();
    await alt("KeyO");
    await act(async () => void (await espera(50)));
    devolver.mockClear();
    await alt("KeyO");
    await act(async () => void (await espera(50)));
    expect(painelDeAgora).toBeNull();
    expect(devolver).toHaveBeenCalled();
  });

  it("abrir a Prévia (Alt+P) deixa o cursor no texto, como sempre", async () => {
    await montarTela();
    await alt("KeyP");
    await act(async () => void (await espera(50)));
    expect(painelDeAgora).toBe("previa");
    expect(devolver).toHaveBeenCalled();
  });

  it("com um formulário aberto na gaveta (sem a marca), o Esc não a fecha", async () => {
    await montarTela({ comecaCom: "referencias", gavetaOcupada: true });
    await apertar(div.querySelector("#aba-da-gaveta")!, { key: "Escape", code: "Escape" });
    expect(painelDeAgora).toBe("referencias");
  });

  it("o Esc que outra peça já tratou (defaultPrevented) não fecha o painel", async () => {
    await montarTela({ comecaCom: "ajustes" });
    const ev = new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true });
    ev.preventDefault();
    await act(async () => void div.querySelector("#todos-os-iguais")!.dispatchEvent(ev));
    expect(painelDeAgora).toBe("ajustes");
  });

  it("abrir o painel ou a gaveta pelo atalho fecha a janelinha que estava aberta (uma peça por vez, como na R0d-4)", async () => {
    const fechou = vi.fn();
    function Janelinha() {
      useUmaJanelinhaPorVez(fechou);
      return <div id="janelinha" />;
    }
    await act(async () =>
      raiz.render(
        <>
          <Tela />
          <Janelinha />
        </>,
      ),
    );
    fechou.mockClear();
    await alt("KeyO");
    expect(fechou).toHaveBeenCalledTimes(1);
    fechou.mockClear();
    await alt("KeyR");
    expect(fechou).toHaveBeenCalledTimes(1);
  });

  it("fechar o painel pelo atalho não mexe nas janelinhas", async () => {
    const fechou = vi.fn();
    function Janelinha() {
      useUmaJanelinhaPorVez(fechou);
      return null;
    }
    await act(async () =>
      raiz.render(
        <>
          <Tela comecaCom="ajustes" />
          <Janelinha />
        </>,
      ),
    );
    fechou.mockClear();
    await alt("KeyO");
    expect(painelDeAgora).toBeNull();
    expect(fechou).not.toHaveBeenCalled();
  });

  it("com uma janela aberta na frente, o atalho espera", async () => {
    await montarTela();
    const janela = document.createElement("div");
    janela.setAttribute("aria-modal", "true");
    document.body.appendChild(janela);
    await alt("KeyR");
    expect(painelDeAgora).toBeNull();
    janela.remove();
  });
});
