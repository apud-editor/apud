import { describe, expect, it } from "vitest";
import { CHAVE_DO_ULTIMO_TIPO, gravarUltimoTipo, lerUltimoTipo } from "./ultimo-tipo";

const armazem = (inicial: Record<string, string> = {}) => {
  const dados = { ...inicial };
  return { getItem: (k: string) => dados[k] ?? null, setItem: (k: string, v: string) => void (dados[k] = v), dados };
};

describe("o último tipo de fonte lembrado", () => {
  it("guarda e lê o tipo", () => {
    const a = armazem();
    gravarUltimoTipo("patente", a);
    expect(a.dados[CHAVE_DO_ULTIMO_TIPO]).toBe("patente");
    expect(lerUltimoTipo(a)).toBe("patente");
  });

  it("sem nada guardado, ou com um valor que não é tipo, não há último tipo", () => {
    expect(lerUltimoTipo(armazem())).toBeNull();
    expect(lerUltimoTipo(armazem({ [CHAVE_DO_ULTIMO_TIPO]: "perfil" }))).toBeNull();
    expect(lerUltimoTipo(null)).toBeNull();
  });

  it("sem onde guardar, não dá erro", () => {
    expect(() => gravarUltimoTipo("livro", null)).not.toThrow();
    expect(() => gravarUltimoTipo("livro", { getItem: () => null, setItem: () => { throw new Error("cheio"); } })).not.toThrow();
  });
});
