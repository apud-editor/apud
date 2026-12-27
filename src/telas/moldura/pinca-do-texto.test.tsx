// @vitest-environment jsdom
// R20b: os gestos do zoom e a conta da pinça. A posição de verdade (a palavra debaixo dos dedos, os quadros por segundo) quem
// mede é o scripts/medir-o-zoom.mjs, num Chrome.
import { useRef } from "react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { montagem } from "../../pecas/montar-no-teste";
import { aumentarOTexto, definirZoom, lerZoom, lerZoomMostrado, tamanhoNormalDoTexto, zerarZoom } from "../zoom-do-texto";
import { PARADA_DOS_DEDOS_MS, PincaDoTexto, doDesenho } from "./pinca-do-texto";
import { tamanhoPelaRoda, useGestosDoZoom } from "./useGestosDoZoom";
import { useTextoNoLugar } from "./useTextoNoLugar";

describe("a conta dos gestos", () => {
  it("com o Ctrl, um passo da roda são 10 pontos", () => {
    expect(tamanhoPelaRoda(100, { deltaY: -100, deltaMode: 0 }, true)).toBe(110);
    expect(tamanhoPelaRoda(100, { deltaY: 100, deltaMode: 0 }, true)).toBe(90);
    expect(tamanhoPelaRoda(100, { deltaY: -3, deltaMode: 1 }, true)).toBeCloseTo(110);
  });
  it("na pinça do touchpad, o tamanho cresce na escala dos dedos", () => {
    expect(tamanhoPelaRoda(100, { deltaY: -100 * Math.log(1.2), deltaMode: 0 }, false)).toBeCloseTo(120);
  });
  it("a até 3 pontos de 100%, para em 100%", () => {
    expect([96.4, 96.6, 97, 103, 103.4, 103.6].map(doDesenho)).toEqual([96.4, 100, 100, 100, 100, 103.6]);
  });
});

/** O texto com 580 px a 100%, numa folha em que cabem `area` px. */
let area = 5000;
let pinca: PincaDoTexto;
const assentou = vi.fn();
function Tela({ vale = true }: { vale?: boolean }) {
  const folha = useRef<HTMLElement>(null);
  const feita = useRef<PincaDoTexto>(null);
  pinca = feita.current ??= new PincaDoTexto({
    folha: () => folha.current,
    zoom: lerZoom,
    coluna: (zoom) => {
      const largura = Math.min(5.8 * zoom, area - 100);
      return { esquerda: 0, largura, area: Math.min(5.8 * zoom + 128, area) };
    },
    aoComecar: () => {},
    assentar: (zoom) => {
      assentou(zoom);
      pinca.limpar();
      definirZoom(zoom);
    },
  });
  useGestosDoZoom(folha, pinca, vale);
  return (
    <>
      <div id="barra" />
      <main className="folha" ref={folha}>
        <div className="texto">
          <p id="p">um parágrafo</p>
        </div>
        <div id="embrulho">
          <div className="texto" />
        </div>
      </main>
    </>
  );
}

describe("os gestos na tela", () => {
  const m = montagem();
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    zerarZoom();
    area = 5000;
    assentou.mockClear();
  });
  afterEach(() => void vi.useRealTimers());

  const roda = (alvo: string, deltaY: number, ctrlKey = true) => {
    const ev = new WheelEvent("wheel", { deltaY, ctrlKey, clientX: 10, clientY: 10, bubbles: true, cancelable: true });
    act(() => void document.getElementById(alvo)!.dispatchEvent(ev));
    return ev;
  };
  const ctrl = (tipo: "keydown" | "keyup") => act(() => void document.dispatchEvent(new KeyboardEvent(tipo, { key: "Control", ctrlKey: tipo === "keydown" })));
  const toque = (tipo: string, pontos: [number, number][], alvo = "p") => {
    const el = document.getElementById(alvo)!;
    const ev = new Event(tipo, { bubbles: true, cancelable: true });
    Object.assign(ev, { touches: pontos.map(([clientX, clientY]) => ({ clientX, clientY, target: el })) });
    act(() => void el.dispatchEvent(ev));
    return ev;
  };
  const parar = () => act(() => void vi.advanceTimersByTime(PARADA_DOS_DEDOS_MS + 40));

  it("Ctrl e a roda: um degrau de 10 pontos, sem rolar a página", async () => {
    await m.desenhar(<Tela />);
    ctrl("keydown");
    expect(roda("p", -100).defaultPrevented).toBe(true);
    parar();
    ctrl("keyup");
    expect(lerZoom()).toBe(110);
  });
  it("sem o Ctrl, a roda rola como sempre", async () => {
    await m.desenhar(<Tela />);
    expect(roda("p", -100, false).defaultPrevented).toBe(false);
    parar();
    expect(lerZoom()).toBe(100);
  });
  it("fora do texto, a pinça não faz nada, nem aumenta o programa inteiro", async () => {
    await m.desenhar(<Tela />);
    for (let i = 0; i < 10; i++) expect(roda("barra", -5).defaultPrevented).toBe(true);
    parar();
    expect(lerZoomMostrado()).toBe(100);
  });
  it("no meio do gesto, só o desenho cresce; parados os dedos, o texto vai ao tamanho", async () => {
    await m.desenhar(<Tela />);
    for (let i = 0; i < 10; i++) roda("p", -2);
    act(() => void vi.advanceTimersByTime(20));
    expect(lerZoomMostrado()).toBe(122);
    expect(lerZoom()).toBe(100);
    expect(document.getElementById("embrulho")!.style.transform).toContain("scale(1.22");
    parar();
    expect(lerZoom()).toBe(122);
    expect(document.getElementById("embrulho")!.style.transform).toBe("");
    expect(document.querySelector("main")!.hasAttribute("data-na-pinca")).toBe(false);
  });
  it("uma pinça lenta também sai dos 100%", async () => {
    await m.desenhar(<Tela />);
    for (let i = 0; i < 12; i++) {
      roda("p", -0.5);
      act(() => void vi.advanceTimersByTime(300));
    }
    expect(lerZoom()).toBe(106);
  });
  it("com a coluna sem lugar, a página se refaz no meio, e o gesto da roda ainda acaba", async () => {
    area = 700;
    await m.desenhar(<Tela />);
    for (let i = 0; i < 15; i++) {
      roda("p", -2);
      act(() => void vi.advanceTimersByTime(16));
    }
    expect(assentou).toHaveBeenCalled();
    parar();
    expect(pinca.emCurso).toBe(false);
    expect(lerZoom()).toBe(135);
    expect(document.querySelector("main")!.hasAttribute("data-na-pinca")).toBe(false);
  });
  it("dois dedos na tela: o tamanho segue a distância entre eles", async () => {
    await m.desenhar(<Tela />);
    expect(toque("touchstart", [[100, 50], [200, 50]]).defaultPrevented).toBe(true);
    expect(toque("touchmove", [[90, 50], [220, 50]]).defaultPrevented).toBe(true);
    toque("touchend", [[90, 50]]);
    expect(lerZoom()).toBe(130);
  });
  it("com um dedo, a tela rola e o toque clica como sempre", async () => {
    await m.desenhar(<Tela />);
    expect(toque("touchstart", [[100, 50]]).defaultPrevented).toBe(false);
    expect(toque("touchmove", [[100, 90]]).defaultPrevented).toBe(false);
    expect(lerZoom()).toBe(100);
  });
  it("o elemento tocado sai da página no meio: a pinça acaba quando os dedos saem", async () => {
    await m.desenhar(<Tela />);
    toque("touchstart", [[100, 50], [200, 50]]);
    toque("touchmove", [[90, 50], [210, 50]]);
    const p = document.getElementById("p")!;
    p.remove();
    act(() => void p.dispatchEvent(new Event("touchend", { bubbles: true })));
    expect(pinca.emCurso).toBe(false);
    expect(lerZoom()).toBe(120);
  });
  it("não passa dos limites", async () => {
    await m.desenhar(<Tela />);
    toque("touchstart", [[100, 50], [200, 50]]);
    toque("touchmove", [[0, 50], [900, 50]]);
    toque("touchend", []);
    expect(lerZoom()).toBe(150);
    toque("touchstart", [[100, 50], [200, 50]]);
    toque("touchmove", [[140, 50], [150, 50]]);
    toque("touchend", []);
    expect(lerZoom()).toBe(80);
  });
  it("no Editor de modelo, a pinça não vale", async () => {
    await m.desenhar(<Tela vale={false} />);
    for (let i = 0; i < 10; i++) roda("p", -3);
    parar();
    expect(lerZoom()).toBe(100);
  });
});

describe("algo muda no meio da pinça", () => {
  const m = montagem();
  let previa: "previa" | null = null;
  function TelaInteira() {
    const folha = useRef<HTMLElement>(null);
    pinca = useTextoNoLugar(folha, { situacao: { janela: 1400, estrutura: true, direita: previa }, comZoom: true, proporcaoDaDeitada: 1.5 }, null);
    return (
      <main className="folha" ref={folha}>
        <div>
          <div className="texto" />
        </div>
      </main>
    );
  }
  const folha = () => document.querySelector<HTMLElement>("main")!;
  const abrirOsDedos = async () => {
    previa = null;
    await m.desenhar(<TelaInteira />);
    act(() => {
      pinca.comecar(10, 10);
      pinca.mudar(120, 10, false);
      vi.advanceTimersByTime(20);
    });
    expect(lerZoomMostrado()).toBe(120);
    expect(lerZoom()).toBe(100);
  };
  const acabou = (zoom: number) => {
    act(() => void vi.advanceTimersByTime(PARADA_DOS_DEDOS_MS + 40));
    expect([lerZoom(), lerZoomMostrado(), pinca.emCurso, folha().hasAttribute("data-na-pinca")]).toEqual([zoom, zoom, false, false]);
    expect(folha().style.getPropertyValue("--md-zoom")).toBe(zoom === 100 ? "" : String(zoom / 100));
  };
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    zerarZoom();
  });
  afterEach(() => void vi.useRealTimers());

  it("Ctrl e +: vale o atalho, a partir do número à vista", async () => {
    await abrirOsDedos();
    act(() => aumentarOTexto());
    acabou(125);
  });
  it("Ctrl+0, com o texto ainda em 100% na página: fica em 100%", async () => {
    await abrirOsDedos();
    act(() => tamanhoNormalDoTexto());
    acabou(100);
  });
  it("uma coluna abre: a pinça acaba no tamanho a que chegou", async () => {
    await abrirOsDedos();
    previa = "previa";
    await m.desenhar(<TelaInteira />);
    acabou(120);
  });
  it("a janela muda de largura: também", async () => {
    await abrirOsDedos();
    act(() => void window.dispatchEvent(new Event("resize")));
    acabou(120);
  });
});
