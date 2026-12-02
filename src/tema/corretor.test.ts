// O corretor ortográfico nas Preferências (02/12/2026).

import { describe, expect, it } from "vitest";
import { aplicarCorretor, CHAVE_DO_CORRETOR, gravarCorretor, lerCorretor } from "./corretor";

const armazem = () => {
  const m = new Map<string, string>();
  return { getItem: (c: string) => m.get(c) ?? null, setItem: (c: string, v: string) => void m.set(c, v), m };
};

describe("o corretor ortográfico", () => {
  it("começa ligado; desligado fica guardado neste computador", () => {
    const a = armazem();
    expect(lerCorretor(a)).toBe(true);
    gravarCorretor(false, a);
    expect(a.m.get(CHAVE_DO_CORRETOR)).toBe("desligado");
    expect(lerCorretor(a)).toBe(false);
    gravarCorretor(true, a);
    expect(lerCorretor(a)).toBe(true);
    // Sem onde guardar, vale ligado.
    expect(lerCorretor(null)).toBe(true);
  });

  it("vale para o documento inteiro: os campos herdam", () => {
    const attrs: Record<string, string> = {};
    const raiz = { setAttribute: (n: string, v: string) => void (attrs[n] = v) };
    aplicarCorretor(false, raiz);
    expect(attrs.spellcheck).toBe("false");
    aplicarCorretor(true, raiz);
    expect(attrs.spellcheck).toBe("true");
  });
});
