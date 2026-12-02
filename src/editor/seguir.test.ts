// As janelinhas presas ao texto (02/12/2026): a conta de onde elas ficam e de quando a âncora saiu da vista.

import { describe, expect, it } from "vitest";
import { ondeFica } from "./posicao";
import { aVista, posicaoDoRetangulo } from "./seguir";

describe("a janelinha presa a um pedaço do texto", () => {
  it("fica logo embaixo do pedaço, ou logo em cima", () => {
    expect(posicaoDoRetangulo({ left: 300, top: 400, bottom: 420 })).toEqual({ x: 300, y: 426, acima: 394 });
  });

  it("o pedaço ainda está à vista enquanto um pedaço dele aparece entre o alto livre e o fim da tela", () => {
    expect(aVista({ top: 200, bottom: 220 }, 132, 800)).toBe(true);
    expect(aVista({ top: 120, bottom: 140 }, 132, 800)).toBe(true);
    expect(aVista({ top: 100, bottom: 130 }, 132, 800)).toBe(false);
    expect(aVista({ top: 805, bottom: 825 }, 132, 800)).toBe(false);
  });

  it("em cima, a janelinha não sobe acima da parte livre (o cabeçalho e a barra ficam lá)", () => {
    const p = { x: 100, y: 760, acima: 300 };
    expect(ondeFica(p, 300, 400, 1400, 800)).toEqual({ x: 100, y: 8 });
    expect(ondeFica(p, 300, 400, 1400, 800, 132)).toEqual({ x: 100, y: 132 });
  });
});
