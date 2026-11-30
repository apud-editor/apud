// A largura das colunas (etapa 3l-1): as contas que o arquivo, o editor e o
// conversor fazem do mesmo jeito (documento/tabela.ts).

import { describe, expect, it } from "vitest";
import type { Tabela } from "./modelo";
import {
  colarNaGradeGuardada,
  completarLarguras,
  conferirGrade,
  conferirLarguras,
  gradeDoEditor,
  gradeParaOEditor,
  inserirColuna,
  larguraDaTabela,
  largurasIguais,
  lerGradeDoArquivo,
  semLinhasCobertas,
  tirarColuna,
} from "./tabela";

const t = (texto: string) => [{ texto }];
const grade = (extra: Partial<Tabela> = {}): Pick<Tabela, "linhas" | "cabecalho" | "juncoes" | "alinhamentos" | "fios" | "larguras"> => ({
  linhas: [
    [t("A"), t("B"), t("C")],
    [t("a1"), t("b1"), t("c1")],
    [t("a2"), t("b2"), t("c2")],
  ],
  cabecalho: 1,
  ...extra,
});

describe("completar as larguras", () => {
  it("sem nenhuma largura, a tabela é automática", () => {
    expect(completarLarguras([])).toBeUndefined();
    expect(completarLarguras([undefined, null, 0])).toBeUndefined();
  });

  it("uma lista que já está certa volta igual, sem arredondar", () => {
    expect(completarLarguras([33.333, 33.333, 33.333])).toEqual([33.333, 33.333, 33.333]);
    expect(completarLarguras([20, 30])).toEqual([20, 30]);
  });

  it("a coluna sem largura ganha a média das outras", () => {
    expect(completarLarguras([20, undefined, 40])).toEqual([20, 30, 40]);
  });

  it("se a soma passa de 100, todas encolhem na mesma proporção, sem passar de 100", () => {
    const l = completarLarguras([50, undefined, 50])!;
    expect(l).toEqual([33.3, 33.3, 33.3]);
    expect(larguraDaTabela(l)).toBeLessThanOrEqual(100);
    const m = completarLarguras([60, 70])!;
    expect(larguraDaTabela(m)).toBeLessThanOrEqual(100);
    expect(m[0] / m[1]).toBeCloseTo(60 / 70, 2);
  });

  it("nenhuma coluna fica abaixo de 1%", () => {
    expect(completarLarguras([0.2, 50])).toEqual([1, 50]);
    const muitas = completarLarguras([90, ...Array.from({ length: 40 }, () => undefined)])!;
    expect(conferirLarguras(muitas, 41)).toBeNull();
    expect(muitas.slice(1).every((l) => l >= 1)).toBe(true);
    const presas = completarLarguras([95, 0.5, 0.5, 30])!;
    expect(conferirLarguras(presas, 4)).toBeNull();
    expect(presas.slice(1, 3)).toEqual([1, 1]);
    // Mais de 100 colunas não cabem com 1% cada: a tabela fica automática.
    expect(completarLarguras([50, ...Array.from({ length: 100 }, () => undefined)])).toBeUndefined();
  });
});

describe("inserir, tirar e distribuir colunas", () => {
  it("a coluna nova ganha a média e a tabela continua na largura do texto", () => {
    // A nova tem a média (50), e as três encolhem juntas até a largura do texto (30 : 50 : 70).
    expect(inserirColuna([30, 70], 1)).toEqual([20, 33.3, 46.7]);
    expect(inserirColuna([30, 70], 0)).toEqual([33.3, 20, 46.7]);
    expect(inserirColuna([20, 30], 2)).toEqual([20, 30, 25]);
    expect(inserirColuna(undefined, 1)).toBeUndefined();
  });

  it("tirar uma coluna deixa a tabela mais estreita, como no Word", () => {
    expect(tirarColuna([25, 25, 50], 0)).toEqual([25, 50]);
    expect(tirarColuna([100], 0)).toEqual([100]);
    expect(tirarColuna(undefined, 0)).toBeUndefined();
  });

  it("colunas iguais somam a largura do texto", () => {
    expect(largurasIguais(4)).toEqual([25, 25, 25, 25]);
    expect(larguraDaTabela(largurasIguais(3))).toBeLessThanOrEqual(100);
    expect(largurasIguais(2, 80)).toEqual([40, 40]);
  });
});

describe("conferir as larguras", () => {
  it("a lista tem uma largura por coluna, cada uma de 1 a 100, e a soma até 100", () => {
    expect(conferirLarguras(undefined, 3)).toBeNull();
    expect(conferirLarguras([20, 30, 50], 3)).toBeNull();
    expect(conferirLarguras([20, 30], 3)).toBe("a lista das larguras tem 2 colunas, e a tabela tem 3");
    expect(conferirLarguras([100], 2)).toBe("a lista das larguras tem 1 coluna, e a tabela tem 2");
    expect(conferirLarguras([0.5, 30, 50], 3)).toMatch(/fora do lugar/);
    expect(conferirLarguras(["20", 30, 50], 3)).toMatch(/fora do lugar/);
    expect(conferirLarguras([50, 30, 30], 3)).toMatch(/passam da largura do texto/);
    expect(conferirLarguras([], 3)).toMatch(/estragada/);
    expect(conferirLarguras({ 0: 10 }, 1)).toMatch(/estragada/);
    expect(conferirGrade(grade({ larguras: [10, 20] }))).toMatch(/2 colunas, e a tabela tem 3/);
  });

  it("o arquivo guarda as larguras como estão, ou recusa com o motivo", () => {
    const g = grade();
    expect(lerGradeDoArquivo({ larguras: [20, 30, 50] }, g.linhas, 1)).toEqual({ larguras: [20, 30, 50] });
    expect(lerGradeDoArquivo({}, g.linhas, 1)).toEqual({});
    expect(lerGradeDoArquivo({ larguras: [20, 30] }, g.linhas, 1)).toBe("a lista das larguras tem 2 colunas, e a tabela tem 3");
    expect(lerGradeDoArquivo({ larguras: "20, 30, 50" }, g.linhas, 1)).toMatch(/estragada/);
  });
});

describe("as larguras no caminho do editor", () => {
  it("vão e voltam iguais, também com células juntadas (a juntada leva as larguras das colunas que cobre)", () => {
    const g = grade({ larguras: [20, 30, 50], juncoes: [{ linha: 1, coluna: 0, linhas: 1, colunas: 2 }], linhas: [[t("A"), t("B"), t("C")], [t("a1"), [], t("c1")], [t("a2"), t("b2"), t("c2")]] });
    const editor = gradeParaOEditor(g);
    expect(editor[1].celulas[0].larguras).toEqual([20, 30]);
    expect(editor[1].celulas[1].larguras).toEqual([50]);
    expect(gradeDoEditor(editor)).toEqual(g);
  });

  it("sem larguras, nada muda (a tabela automática de sempre)", () => {
    const g = grade();
    expect(gradeParaOEditor(g)[0].celulas[0].larguras).toBeUndefined();
    expect(gradeDoEditor(gradeParaOEditor(g))).toEqual(g);
  });

  it("uma coluna que o editor acrescentou, ainda sem largura, ganha a dela pela mesma conta", () => {
    const editor = gradeParaOEditor(grade({ larguras: [20, 30, 50] }));
    for (const linha of editor) linha.celulas.push({ trechos: [], colunas: 1, linhas: 1, cabecalho: false, larguras: [null] });
    const g = gradeDoEditor(editor);
    expect(g.larguras).toEqual(completarLarguras([20, 30, 50, undefined]));
    expect(conferirGrade(g)).toBeNull();
  });

  it("a linha toda coberta que sai não mexe nas larguras", () => {
    const g = semLinhasCobertas({
      linhas: [[t("A"), t("B")], [t("a"), t("b")], [[], []]],
      cabecalho: 1,
      juncoes: [
        { linha: 1, coluna: 0, linhas: 2, colunas: 1 },
        { linha: 1, coluna: 1, linhas: 2, colunas: 1 },
      ],
      larguras: [40, 60],
    });
    expect(g.linhas).toHaveLength(2);
    expect(g.larguras).toEqual([40, 60]);
  });

  it("colar com colunas a mais cria as colunas novas com a média das outras", () => {
    const g = colarNaGradeGuardada(grade({ larguras: [20, 30, 30] }), 1, 2, [["x", "y"]]);
    expect(g.linhas[0]).toHaveLength(4);
    expect(g.larguras).toEqual(completarLarguras([20, 30, 30, undefined]));
    expect(conferirGrade(g)).toBeNull();
    expect(colarNaGradeGuardada(grade(), 1, 2, [["x", "y"]]).larguras).toBeUndefined();
  });
});
