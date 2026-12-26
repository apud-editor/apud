// A linha do cursor parada um pouco acima do meio da tela (modo foco, R6d). O jsdom não desenha nada: a folha e o
// cursor são de mentira, com as medidas que a conta usa.

import { afterEach, describe, expect, it, vi } from "vitest";
import type { EditorView } from "@tiptap/pm/view";
import { ALTURA_DO_CURSOR, centralizarOCursor, deslizarOCursor } from "./modo-foco";

/** Uma folha de mentira: 900 px de altura, no topo da tela (y = 0), com a rolagem de hoje. */
function folhaDe(scrollTop: number, scrollHeight = 5000) {
  return { scrollTop, scrollHeight, clientHeight: 900, getBoundingClientRect: () => ({ top: 0, height: 900 }), scrollTo: undefined };
}
/** Uma tela de mentira: o cursor está `topo` px abaixo do alto da folha. */
function telaDe(folha: ReturnType<typeof folhaDe>, topo: () => number): EditorView {
  return { dom: { closest: () => folha }, state: { selection: { head: 7 } }, coordsAtPos: () => ({ top: topo() }) } as unknown as EditorView;
}
// O movimento reduzido está no atributo do <html> (src/tema/movimento.ts); aqui não há página, então ela é de mentira.
const semMovimento = (ligado: boolean) => vi.stubGlobal("document", { documentElement: { getAttribute: () => (ligado ? "reduzido" : "normal") } });

afterEach(() => vi.unstubAllGlobals());

describe("a linha do cursor no modo foco", () => {
  it("fica a 42 % da altura da folha, um pouco acima do meio", () => {
    expect(ALTURA_DO_CURSOR).toBe(0.42);
    semMovimento(false);
    // O cursor está 600 px abaixo do alto da folha; deve ficar a 378 (42 % de 900): a folha rola 222 px.
    const folha = folhaDe(1000);
    centralizarOCursor(telaDe(folha, () => 600), false);
    expect(folha.scrollTop).toBe(1000 + 222);
  });

  it("a conta usa onde a linha está no texto, não a rolagem de agora: o mesmo destino, de qualquer ponto", () => {
    semMovimento(false);
    // No texto, a linha está a 1600 px do alto (1000 de rolagem + 600 na tela). A folha em 1100 a mostra a 500 na tela.
    const folha = folhaDe(1100);
    centralizarOCursor(telaDe(folha, () => 500), false);
    expect(folha.scrollTop).toBe(1222);
  });

  it("no começo e no fim do texto a folha não passa do que existe (o espaço do alto e do pé é do CSS)", () => {
    semMovimento(false);
    const noComeco = folhaDe(0);
    centralizarOCursor(telaDe(noComeco, () => 100), false);
    expect(noComeco.scrollTop).toBe(0);
    const noFim = folhaDe(4000, 5000);
    centralizarOCursor(telaDe(noFim, () => 880), false);
    expect(noFim.scrollTop).toBe(4100);
  });

  it("não rola quando falta menos de 1 px", () => {
    semMovimento(false);
    const folha = folhaDe(1000);
    centralizarOCursor(telaDe(folha, () => 378.4), false);
    expect(folha.scrollTop).toBe(1000);
  });

  it("sem folha ou sem como medir o cursor, não faz nada (e não quebra)", () => {
    const folha = folhaDe(10);
    const semFolha = { dom: { closest: () => null }, state: { selection: { head: 1 } }, coordsAtPos: () => ({ top: 5 }) } as unknown as EditorView;
    expect(() => centralizarOCursor(semFolha, false)).not.toThrow();
    const quebrada = { dom: { closest: () => folha }, state: { selection: { head: 1 } }, coordsAtPos: () => { throw new Error("sem layout"); } } as unknown as EditorView;
    expect(() => centralizarOCursor(quebrada, false)).not.toThrow();
    expect(folha.scrollTop).toBe(10);
  });
});

describe("entrar e sair do modo foco com “reduzir movimento”: troca de uma vez", () => {
  it("entrando, a linha do cursor vai direto para a altura do foco", () => {
    semMovimento(true);
    const folha = folhaDe(1000);
    // Estava a 700 px na tela, antes de a tela mudar; agora o texto ocupa a tela toda e ela está a 650.
    let topo = 650;
    deslizarOCursor(telaDe(folha, () => topo), true, 700);
    expect(folha.scrollTop).toBe(1000 + (650 - 378));
    topo = 378;
  });

  it("saindo, a linha do cursor volta ao ponto da tela onde estava", () => {
    semMovimento(true);
    const folha = folhaDe(2000);
    // Estava a 378 px (o foco); com o cabeçalho de volta, o texto desceu e ela foi para 450: a folha rola 72 px.
    deslizarOCursor(telaDe(folha, () => 450), false, 378);
    expect(folha.scrollTop).toBe(2000 + 72);
  });

  it("sem saber onde a linha estava, não faz nada", () => {
    semMovimento(true);
    const folha = folhaDe(30);
    deslizarOCursor(telaDe(folha, () => 100), true, null);
    expect(folha.scrollTop).toBe(30);
  });
});

describe("a rolagem aos poucos acaba", () => {
  /** Uma folha que arredonda a rolagem, como o navegador, e os quadros à mão. */
  function armar() {
    let topo = 1000;
    const ouvintes = new Map<string, () => void>();
    const folha = {
      get scrollTop() {
        return topo;
      },
      set scrollTop(v: number) {
        topo = Math.round(v);
      },
      scrollHeight: 5000,
      clientHeight: 900,
      getBoundingClientRect: () => ({ top: 0, height: 900 }),
      addEventListener: (tipo: string, f: () => void) => void ouvintes.set(tipo, f),
      removeEventListener: (tipo: string) => void ouvintes.delete(tipo),
    };
    const quadros: (() => void)[] = [];
    vi.stubGlobal("requestAnimationFrame", (f: () => void) => quadros.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => void (quadros.length = 0));
    semMovimento(false);
    const rodar = () => {
      let n = 0;
      while (quadros.length && n < 200) (quadros.shift()!(), n++);
      return n;
    };
    return { folha, rodar, ouvintes };
  }

  it("mesmo com a folha arredondando o passo pequeno, chega e para", () => {
    const { folha, rodar } = armar();
    centralizarOCursor(telaDe(folha as never, () => 600));
    expect(rodar()).toBeLessThan(100);
    expect(folha.scrollTop).toBe(1222);
  });

  it("a roda da pessoa para a rolagem: a tela não é puxada de volta", () => {
    const { folha, rodar, ouvintes } = armar();
    centralizarOCursor(telaDe(folha as never, () => 600));
    ouvintes.get("wheel")?.();
    folha.scrollTop = 2000;
    rodar();
    expect(folha.scrollTop).toBe(2000);
    expect(ouvintes.size).toBe(0);
  });
});
