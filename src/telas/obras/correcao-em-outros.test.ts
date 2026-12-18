import { describe, expect, it } from "vitest";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca } from "../../biblioteca/biblioteca";
import type { Referencia } from "../../documento/modelo";
import { corrigiuNaBiblioteca, fraseDaCorrecao, outrosQueUsam } from "./correcao-em-outros";

const T1 = "2026-12-01T10:00:00.000Z";
const T2 = "2026-12-02T10:00:00.000Z";
const AGORA = "2026-12-03T10:00:00.000Z";
const silva: Referencia = { id: "s", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Clínica", data: { ano: 2019 } } as Referencia;

describe("a correção de uma obra vale para os outros trabalhos, e o aviso diz quais (R6j, M-49)", () => {
  it("a frase: um, dois, três e muitos; nada sem outros", () => {
    expect(fraseDaCorrecao([])).toBeNull();
    expect(fraseDaCorrecao(["Artigo"])).toBe("A correção vale também para “Artigo”, quando ele abrir.");
    expect(fraseDaCorrecao(["A", "B"])).toBe("A correção vale também para “A” e “B”, quando eles abrirem.");
    expect(fraseDaCorrecao(["A", "B", "C"])).toBe("A correção vale também para “A”, “B” e “C”, quando eles abrirem.");
    expect(fraseDaCorrecao(["A", "B", "C", "D"])).toBe("A correção vale também para 4 outros trabalhos, quando eles abrirem.");
  });

  it("a obra corrigida no trabalho aberto: os outros que a usam, sem ele", () => {
    const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: T1, doTrabalho: [], agora: AGORA });
    const b = gravarNaBiblioteca(a.biblioteca, { ...silva, id: "s2" }, { trabalho: T2, doTrabalho: [], agora: AGORA });
    const corrigida = gravarNaBiblioteca(b.biblioteca, { ...a.obra, titulo: "Clínica e cuidado" }, { trabalho: T1, doTrabalho: [a.obra], agora: AGORA });
    expect(corrigiuNaBiblioteca(a.obra, corrigida.obra)).toBe(true);
    const trabalhos = [
      { arquivo: "Um.apud", nome: "Um", criadoEm: T1, referencias: [corrigida.obra] },
      { arquivo: "Dois.apud", nome: "Dois", criadoEm: T2, referencias: [b.obra] },
    ];
    expect(outrosQueUsam(corrigida.biblioteca, trabalhos, corrigida.obra.biblioteca!.codigo, "Um.apud")).toEqual(["Dois"]);
  });

  it("a obra travada ou só neste trabalho não muda a biblioteca: sem aviso", () => {
    const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: T1, doTrabalho: [], agora: AGORA });
    const lig = a.obra.biblioteca!;
    expect(corrigiuNaBiblioteca(a.obra, { ...a.obra, biblioteca: { ...lig, travada: true, revisao: lig.revisao + 1 } })).toBe(false);
    expect(corrigiuNaBiblioteca(a.obra, { ...a.obra, biblioteca: { ...lig, soNesteTrabalho: true, revisao: lig.revisao + 1 } })).toBe(false);
    expect(corrigiuNaBiblioteca(a.obra, a.obra)).toBe(false);
    expect(corrigiuNaBiblioteca(undefined, a.obra)).toBe(false);
  });
});
