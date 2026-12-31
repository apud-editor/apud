// @vitest-environment jsdom
// R27e-2: a figura em PDF, desenhada na tela só quando está perto da parte à vista.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Imagem } from "../documento/modelo";
import type { OpcoesDoDesenho } from "../pdf/desenho";
import { imagemNaTela } from "./figura-na-tela";

const pdf = (id: string, mais: Partial<Imagem> = {}): Imagem => ({ id, formato: "pdf", dados: "JVBERi0xLjcK", nome: "grafico.pdf", largura: 245, altura: 173, ...mais });
const espera = () => new Promise((f) => setTimeout(f));

describe("a figura em PDF na tela", () => {
  let avisar: ((perto: boolean) => void)[];
  let largura = 300;
  beforeEach(() => {
    avisar = [];
    largura = 300;
    let n = 0;
    URL.createObjectURL = vi.fn(() => `blob:desenho-${++n}`);
    URL.revokeObjectURL = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(f: (e: { isIntersecting: boolean }[]) => void) {
          avisar.push((perto) => f([{ isIntersecting: perto }]));
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width: largura }) as DOMRect);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const desenhista = (pedidos: OpcoesDoDesenho[]) => async (_b: Uint8Array, o?: OpcoesDoDesenho) => (pedidos.push(o!), { png: new Uint8Array([1]), largura: 800, altura: 565 });

  it("longe da vista, só guarda o lugar, no tamanho natural; perto, desenha a página dela", async () => {
    const pedidos: OpcoesDoDesenho[] = [];
    const { el } = imagemNaTela(pdf("a", { pagina: 3 }), () => {}, desenhista(pedidos));
    await espera();
    expect(pedidos).toEqual([]);
    expect(el.src).toMatch(/^data:image\/png/);
    // 245 pontos são 8,6 cm: 327 px na tela, e não 245.
    expect(el.width).toBe(327);
    avisar[0](true);
    await espera();
    expect(pedidos).toEqual([{ largura: 800, pagina: 3 }]);
    expect(el.src).toBe("blob:desenho-1");
  });

  it("o desenho maior que falha não tira da tela o que já aparecia, e se tenta de novo", async () => {
    let vez = 0;
    const falhou = vi.fn();
    const { el } = imagemNaTela(pdf("falha-no-zoom"), falhou, async () => (++vez === 2 ? undefined : { png: new Uint8Array([1]), largura: 800, altura: 565 }));
    avisar[0](true);
    await espera();
    const antes = el.src;
    expect(antes).toMatch(/^blob:/);
    largura = 1500;
    avisar[0](true);
    await espera();
    expect(vez).toBe(2);
    expect(falhou).not.toHaveBeenCalled();
    expect(el.src).toBe(antes);
    avisar[0](true);
    await espera();
    expect(vez).toBe(3);
    expect(el.src).not.toBe(antes);
  });

  it("a mesma imagem não se desenha de novo, e a que cresce com o zoom, sim, maior", async () => {
    const pedidos: OpcoesDoDesenho[] = [];
    imagemNaTela(pdf("b"), () => {}, desenhista(pedidos));
    imagemNaTela(pdf("b"), () => {}, desenhista(pedidos));
    avisar[0](true);
    avisar[1](true);
    await espera();
    expect(pedidos).toEqual([{ largura: 800 }]);
    avisar[0](false);
    largura = 1100;
    avisar[0](true);
    await espera();
    expect(pedidos).toEqual([{ largura: 800 }, { largura: 1600 }]);
  });

  it("o PDF que não se desenha é avisado, e na próxima vez se tenta de novo", async () => {
    const falhou = vi.fn();
    const desenhar = vi.fn(async () => undefined);
    imagemNaTela(pdf("c"), falhou, desenhar);
    avisar[0](true);
    await espera();
    expect(falhou).toHaveBeenCalledTimes(1);
    imagemNaTela(pdf("c"), falhou, desenhar);
    avisar[1](true);
    await espera();
    expect(desenhar).toHaveBeenCalledTimes(2);
  });

  it("a figura que saiu da tela não recebe o desenho atrasado; a foto continua como sempre", async () => {
    const { el, soltar } = imagemNaTela(pdf("d"), () => {}, desenhista([]));
    avisar[0](true);
    soltar();
    await espera();
    expect(el.src).toMatch(/^data:image\/png/);
    const foto = imagemNaTela({ id: "e", formato: "png", dados: "AAAA" }, () => {}).el;
    expect(foto.src).toBe("data:image/png;base64,AAAA");
    expect(foto.hasAttribute("width")).toBe(false);
  });
});
