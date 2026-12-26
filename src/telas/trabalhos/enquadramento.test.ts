// A miniatura de Trabalhos (R19b): a folha centralizada pelo texto, com o mesmo branco dos dois lados.
import { describe, expect, it } from "vitest";
import { resumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import { modeloEmbutido } from "../../modelos/embutidos";
import { trabalhoNovo } from "../trabalho";
import { enquadrar, enquadramentoDoTrabalho } from "./enquadramento";

/** Onde o texto começa e acaba, em % da largura da foto. */
const lados = (m: Parameters<typeof enquadrar>[0]) => {
  const e = enquadrar(m);
  const porCm = e.largura / m.papel;
  return { esquerda: e.esquerda + m.esquerda * porCm, direita: 100 - (e.esquerda + (m.papel - m.direita) * porCm) };
};

describe("enquadrar", () => {
  it("na ABNT (3 e 2 cm), a folha aproxima e o texto fica com o mesmo branco dos dois lados, como na maquete", () => {
    const abnt = { papel: 21, esquerda: 3, direita: 2, superior: 3 };
    const e = enquadrar(abnt);
    expect(e.largura).toBeCloseTo(113, 0);
    expect(e.esquerda).toBeCloseTo(-9.2, 0);
    expect(e.cima).toBe(-4);
    const l = lados(abnt);
    expect(l.esquerda).toBeCloseTo(l.direita, 1);
  });

  it("na APA (margens iguais, papel Carta), continua centrada", () => {
    const l = lados({ papel: 21.59, esquerda: 2.54, direita: 2.54, superior: 2.54 });
    expect(l.esquerda).toBeCloseTo(7, 1);
    expect(l.direita).toBeCloseTo(7, 1);
  });

  it("com margens estreitas (1 cm), a folha aparece inteira, sem aproximar", () => {
    expect(enquadrar({ papel: 21, esquerda: 1, direita: 1, superior: 1 })).toEqual({ largura: 100, esquerda: 0, cima: 0 });
  });

  it("a folha nunca sobe além da margem de cima", () => {
    const e = enquadrar({ papel: 21, esquerda: 3, direita: 2, superior: 1 });
    expect(1 * (e.largura / 21) + e.cima).toBeGreaterThanOrEqual(5);
    expect(e.cima).toBe(0);
  });

  it("numa capa (R21), a folha sobe até sobrar em cima o mesmo branco dos lados", () => {
    const abnt = { papel: 21, esquerda: 3, direita: 2, superior: 3, capa: true };
    const e = enquadrar(abnt);
    // A margem de cima, na foto, fica com os mesmos 7% dos lados.
    expect(3 * (e.largura / 21) + e.cima).toBeCloseTo(7, 1);
    expect(e.cima).toBeLessThan(-4);
  });
});

describe("o enquadramento do trabalho: a capa (R21)", () => {
  const abnt = modeloEmbutido("ABNT")!;
  const tcc = trabalhoNovo({ dados: { tipo: "tcc", idioma: "pt-BR", titulo: "Praças", autores: ["Ana"], ano: "2026" }, resumo: null }, abnt);
  const embranco = trabalhoNovo({ dados: { tipo: "semTipo", idioma: "pt-BR", titulo: "Praças", autores: ["Ana"], ano: "2026" }, resumo: null }, abnt);

  it("com a capa na primeira folha, sobe mais que os 4%; sem ela, não", () => {
    expect(enquadramentoDoTrabalho(resumoDoTrabalho(tcc)).cima).toBeLessThan(-4);
    expect(enquadramentoDoTrabalho(resumoDoTrabalho(embranco)).cima).toBe(-4);
  });
});
