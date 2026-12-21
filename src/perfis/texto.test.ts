import { describe, expect, it } from "vitest";

import { quemPedeCurto as quemPedeCurtoR11c } from "./texto";
describe("quemPedeCurto (R11c)", () => {
  it("dá a norma curta ou “O modelo”, nunca o nome comprido", () => {
    expect(quemPedeCurtoR11c("ABNT")).toBe("A ABNT");
    expect(quemPedeCurtoR11c("APA")).toBe("A APA");
    expect(quemPedeCurtoR11c("[APA] Revista Psicologia Política")).toBe("O modelo");
  });
});
