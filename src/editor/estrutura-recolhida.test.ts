// Esconder a Estrutura (a barra da esquerda): a escolha guardada e o atalho Alt+E.

import { describe, expect, it } from "vitest";
import { ATALHO_DA_ESTRUTURA, CHAVE_DA_ESTRUTURA_RECOLHIDA, ehAtalhoDaEstrutura, gravarEstruturaRecolhida, lerEstruturaRecolhida, type TeclaApertada } from "./estrutura-recolhida";

const armazem = (inicial: Record<string, string> = {}) => {
  const dados = { ...inicial };
  return { dados, getItem: (c: string) => dados[c] ?? null, setItem: (c: string, v: string) => void (dados[c] = v) };
};
const tecla = (extra: Partial<TeclaApertada> = {}): TeclaApertada => ({ code: "KeyE", altKey: true, ctrlKey: false, shiftKey: false, metaKey: false, ...extra });

describe("a escolha de esconder a Estrutura", () => {
  it("sem nada guardado, a Estrutura aparece", () => {
    expect(lerEstruturaRecolhida(armazem())).toBe(false);
    expect(lerEstruturaRecolhida(null)).toBe(false);
  });

  it("guarda e lê de volta", () => {
    const a = armazem();
    expect(gravarEstruturaRecolhida(true, a)).toBe(true);
    expect(a.dados[CHAVE_DA_ESTRUTURA_RECOLHIDA]).toBe("sim");
    expect(lerEstruturaRecolhida(a)).toBe(true);
    gravarEstruturaRecolhida(false, a);
    expect(lerEstruturaRecolhida(a)).toBe(false);
  });

  it("um valor que não faz sentido vale como o padrão; armazém que recusa não derruba nada", () => {
    expect(lerEstruturaRecolhida(armazem({ [CHAVE_DA_ESTRUTURA_RECOLHIDA]: "talvez" }))).toBe(false);
    const recusa = {
      getItem: () => {
        throw new Error("não");
      },
      setItem: () => {
        throw new Error("não");
      },
    };
    expect(lerEstruturaRecolhida(recusa)).toBe(false);
    expect(gravarEstruturaRecolhida(true, recusa)).toBe(false);
    expect(gravarEstruturaRecolhida(true, null)).toBe(false);
  });
});

describe("o atalho Alt+E", () => {
  it("Alt+E esconde ou mostra", () => {
    expect(ATALHO_DA_ESTRUTURA.texto).toBe("Alt+E");
    expect(ehAtalhoDaEstrutura(tecla())).toBe(true);
  });

  it("sem Alt, com Ctrl (AltGr), Shift ou a tecla do Windows, com a tecla segurada, ou outra letra, não vale", () => {
    for (const extra of [{ altKey: false }, { ctrlKey: true }, { shiftKey: true }, { metaKey: true }, { repeat: true }, { code: "KeyR" }]) expect(ehAtalhoDaEstrutura(tecla(extra))).toBe(false);
  });
});
