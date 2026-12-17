// As setas na grade de cartões e na lista (R6f, M-73).

import { describe, expect, it } from "vitest";
import { proximoIndice } from "./andar";

describe("andar pelas setas", () => {
  it("na grade de 5 colunas: → e ← andam um; ↓ e ↑ pulam uma linha; nas bordas, ficam", () => {
    expect(proximoIndice("ArrowRight", 0, 12, 5)).toBe(1);
    expect(proximoIndice("ArrowLeft", 0, 12, 5)).toBe(0);
    expect(proximoIndice("ArrowDown", 2, 12, 5)).toBe(7);
    expect(proximoIndice("ArrowDown", 8, 12, 5)).toBe(8);
    expect(proximoIndice("ArrowUp", 7, 12, 5)).toBe(2);
    expect(proximoIndice("ArrowUp", 2, 12, 5)).toBe(2);
    expect(proximoIndice("ArrowRight", 11, 12, 5)).toBe(11);
  });

  it("Home e End; outras teclas não andam; lista vazia não anda", () => {
    expect(proximoIndice("Home", 6, 12, 5)).toBe(0);
    expect(proximoIndice("End", 0, 12, 5)).toBe(11);
    expect(proximoIndice("a", 0, 12, 5)).toBeNull();
    expect(proximoIndice("ArrowDown", 0, 0, 5)).toBeNull();
  });

  it("na lista (uma coluna), ↓ e ↑ andam um", () => {
    expect(proximoIndice("ArrowDown", 0, 3, 1)).toBe(1);
    expect(proximoIndice("ArrowUp", 2, 3, 1)).toBe(1);
  });
});
