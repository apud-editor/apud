// As janelinhas presas ao texto (02/12/2026): a conta de onde elas ficam.

import { describe, expect, it } from "vitest";
import { ondeFica } from "./posicao";
import { posicaoDoRetangulo } from "./seguir";

describe("a janelinha presa a um pedaço do texto", () => {
  it("fica logo embaixo do pedaço, ou logo em cima", () => {
    expect(posicaoDoRetangulo({ left: 300, top: 400, bottom: 420 })).toEqual({ x: 300, y: 426, acima: 394 });
  });

  it("em cima, a janelinha não sobe acima da parte livre (o cabeçalho e a barra ficam lá)", () => {
    const p = { x: 100, y: 760, acima: 300 };
    expect(ondeFica(p, 300, 400, 1400, 800)).toEqual({ x: 100, y: 8 });
    expect(ondeFica(p, 300, 400, 1400, 800, 132)).toEqual({ x: 100, y: 132 });
  });
});
