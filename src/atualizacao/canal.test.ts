// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { CHAVE_DAS_VERSOES_DE_TESTE, canalDe, gravarVersoesDeTeste, lerVersoesDeTeste } from "./canal";

describe("o interruptor “Receber versões de teste”", () => {
  beforeEach(() => localStorage.clear());

  it("começa desligado: a pessoa recebe só as versões liberadas", () => {
    expect(lerVersoesDeTeste()).toBe(false);
    expect(canalDe(false)).toBe("normal");
  });

  it("ligado, é o canal de teste; a escolha fica neste computador", () => {
    gravarVersoesDeTeste(true);
    expect(localStorage.getItem(CHAVE_DAS_VERSOES_DE_TESTE)).toBe("ligado");
    expect(lerVersoesDeTeste()).toBe(true);
    expect(canalDe(true)).toBe("teste");
    gravarVersoesDeTeste(false);
    expect(lerVersoesDeTeste()).toBe(false);
  });

  it("um valor estranho ou um computador que não guarda contam como desligado", () => {
    localStorage.setItem(CHAVE_DAS_VERSOES_DE_TESTE, "sim");
    expect(lerVersoesDeTeste()).toBe(false);
    expect(lerVersoesDeTeste({ getItem: () => { throw new Error("não"); }, setItem: () => {} })).toBe(false);
  });
});
