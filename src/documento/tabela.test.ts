// A grade da tabela com células juntadas (etapa 3f).

import { describe, expect, it } from "vitest";
import {
  colarNaGradeGuardada,
  colunaDaCelula,
  conferirGrade,
  gradeDoEditor,
  gradeParaOEditor,
  mapaDaGrade,
  semLinhasCobertas,
  type GradeDaTabela,
  type LinhaDoEditor,
} from "./tabela";
import type { Trecho } from "./modelo";

const t = (texto: string): Trecho[] => (texto ? [{ texto }] : []);
const linhasDe = (...ls: string[][]) => ls.map((l) => l.map(t));

/**
 *   | Região |  Atendimentos   |
 *   |        |  2025  |  2026  |
 *   | Norte  |   32   |   41   |
 *   |        |   18   |   22   |
 *   | Total  |   50   |   63   |
 */
const exemplo: GradeDaTabela = {
  linhas: linhasDe(["Região", "Atendimentos", ""], ["", "2025", "2026"], ["Norte", "32", "41"], ["", "18", "22"], ["Total", "50", "63"]),
  cabecalho: 2,
  juncoes: [
    { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
    { linha: 2, coluna: 0, linhas: 2, colunas: 1 },
  ],
  alinhamentos: [{ linha: 2, coluna: 1, alinhamento: "à direita" }],
  fios: [3],
};

describe("conferir a grade", () => {
  it("aceita a tabela de exemplo e uma tabela sem nada da 3f", () => {
    expect(conferirGrade(exemplo)).toBeNull();
    expect(conferirGrade({ linhas: linhasDe(["a", "b"]), cabecalho: 0 })).toBeNull();
  });

  it("recusa junção estragada, de uma célula só, fora da tabela, sobreposta ou fora de ordem", () => {
    const vazia = linhasDe(["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]);
    const com = (juncoes: unknown) => conferirGrade({ ...exemplo, linhas: vazia, juncoes: juncoes as GradeDaTabela["juncoes"], alinhamentos: [] });
    expect(com([{ linha: 0, coluna: 0, linhas: "2", colunas: 1 }])).toBe("uma junção de células está estragada");
    expect(com([{ linha: 0, coluna: 0, linhas: 1, colunas: 1 }])).toBe("uma junção de células junta uma célula só");
    expect(com([{ linha: 4, coluna: 0, linhas: 2, colunas: 1 }])).toBe("uma junção de células sai da tabela");
    expect(com([{ linha: 2, coluna: 1, linhas: 1, colunas: 2 }, { linha: 2, coluna: 2, linhas: 2, colunas: 1 }])).toBe("duas junções de células se sobrepõem");
    expect(com([{ linha: 2, coluna: 0, linhas: 2, colunas: 1 }, { linha: 0, coluna: 0, linhas: 2, colunas: 1 }])).toBe("as junções de células estão fora de ordem");
  });

  it("recusa junção que atravessa a divisa do cabeçalho e célula coberta com texto", () => {
    expect(conferirGrade({ ...exemplo, cabecalho: 1 })).toBe("uma junção de células atravessa a divisa entre o cabeçalho e o corpo");
    const linhas = exemplo.linhas.map((l) => [...l]);
    linhas[3][0] = t("perdido");
    expect(conferirGrade({ ...exemplo, linhas })).toBe("uma célula coberta por uma junção tem texto");
  });

  it("recusa alinhamento fora da tabela, desconhecido, repetido ou numa célula coberta", () => {
    const com = (alinhamentos: unknown) => conferirGrade({ ...exemplo, alinhamentos: alinhamentos as GradeDaTabela["alinhamentos"] });
    expect(com([{ linha: 9, coluna: 0, alinhamento: "à direita" }])).toBe("o alinhamento de uma célula está fora da tabela");
    expect(com([{ linha: 2, coluna: 1, alinhamento: "justificado" }])).toContain("não é um alinhamento de célula");
    expect(com([{ linha: 2, coluna: 1, alinhamento: "à direita" }, { linha: 2, coluna: 1, alinhamento: "à direita" }])).toContain("repetidos");
    expect(com([{ linha: 3, coluna: 0, alinhamento: "à direita" }])).toBe("uma célula coberta por uma junção tem alinhamento");
  });

  it("recusa uma linha toda coberta por junções", () => {
    const linhas = linhasDe(["a", ""], ["", ""]);
    expect(conferirGrade({ linhas, cabecalho: 0, juncoes: [{ linha: 0, coluna: 0, linhas: 2, colunas: 2 }] })).toBe("uma linha da tabela está toda coberta por junções de células");
  });

  it("recusa fio fora da tabela ou repetido", () => {
    expect(conferirGrade({ ...exemplo, fios: [5] })).toBe("um fio de linha está fora da tabela");
    expect(conferirGrade({ ...exemplo, fios: [3, 3] })).toBe("os fios das linhas estão fora de ordem ou repetidos");
  });
});

describe("a grade entre o editor e o arquivo", () => {
  it("o mapa diz quem ocupa cada lugar", () => {
    const m = mapaDaGrade(5, 3, exemplo.juncoes);
    expect(m[1][0]).toEqual({ linha: 0, coluna: 0, dona: false });
    expect(m[0][2]).toEqual({ linha: 0, coluna: 1, dona: false });
    expect(m[4][0].dona).toBe(true);
  });

  it("vai para o editor só com as células que aparecem e volta igual", () => {
    const editor = gradeParaOEditor(exemplo);
    expect(editor.map((l) => l.celulas.length)).toEqual([2, 2, 3, 2, 3]);
    expect(editor[0].celulas[0]).toMatchObject({ linhas: 2, colunas: 1, cabecalho: true });
    expect(editor[2].celulas[1]).toMatchObject({ alinhamento: "à direita", cabecalho: false });
    expect(editor[3].fio).toBe(true);
    expect(gradeDoEditor(editor)).toEqual(exemplo);
  });

  it("uma tabela sem nada da 3f volta sem os campos novos", () => {
    const simples: GradeDaTabela = { linhas: linhasDe(["a", "b"], ["c", "d"]), cabecalho: 1 };
    expect(gradeDoEditor(gradeParaOEditor(simples))).toEqual(simples);
  });

  it("corta a junção que passa do fim e completa as linhas curtas", () => {
    const editor: LinhaDoEditor[] = [
      { fio: false, celulas: [{ trechos: t("a"), colunas: 1, linhas: 5, cabecalho: false }, { trechos: t("b"), colunas: 1, linhas: 1, cabecalho: false }] },
      { fio: false, celulas: [{ trechos: t("c"), colunas: 2, linhas: 1, cabecalho: false }] },
    ];
    const g = gradeDoEditor(editor);
    expect(g.linhas).toEqual([[t("a"), t("b"), []], [[], t("c"), []]]);
    expect(g.juncoes).toEqual([
      { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
      { linha: 1, coluna: 1, linhas: 1, colunas: 2 },
    ]);
    expect(conferirGrade(g)).toBeNull();
  });

  it("uma junção do cabeçalho que desce para o corpo leva a linha para o cabeçalho", () => {
    const editor: LinhaDoEditor[] = [
      { fio: false, celulas: [{ trechos: t("Região"), colunas: 1, linhas: 2, cabecalho: true }, { trechos: t("Total"), colunas: 1, linhas: 1, cabecalho: true }] },
      { fio: false, celulas: [{ trechos: t("10"), colunas: 1, linhas: 1, cabecalho: false }] },
    ];
    const g = gradeDoEditor(editor);
    expect(g.cabecalho).toBe(2);
    expect(conferirGrade(g)).toBeNull();
  });

  it("tira a linha toda coberta, encolhendo as junções e subindo o fio", () => {
    const g = semLinhasCobertas({
      linhas: linhasDe(["a", "b"], ["", ""], ["c", "d"]),
      cabecalho: 0,
      juncoes: [
        { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
        { linha: 0, coluna: 1, linhas: 2, colunas: 1 },
      ],
      alinhamentos: [{ linha: 2, coluna: 1, alinhamento: "centralizado" }],
      fios: [1],
    });
    expect(g).toEqual({ linhas: linhasDe(["a", "b"], ["c", "d"]), cabecalho: 0, alinhamentos: [{ linha: 1, coluna: 1, alinhamento: "centralizado" }], fios: [0] });
  });

  it("acha a coluna de uma célula do editor numa linha com junções de cima", () => {
    const editor = gradeParaOEditor(exemplo);
    // Na linha 1 ("2025", "2026"), a primeira célula do editor fica na coluna 1.
    expect(colunaDaCelula(editor, 1, 0)).toBe(1);
    expect(colunaDaCelula(editor, 3, 1)).toBe(2);
    expect(colunaDaCelula(editor, 4, 0)).toBe(0);
  });

  it("colar desfaz a junção que recebe texto e cria as linhas e colunas que faltam", () => {
    const g = colarNaGradeGuardada(exemplo, 3, 0, [["Sul", "9", "8", "x"]]);
    expect(g.linhas[3]).toEqual([t("Sul"), t("9"), t("8"), t("x")]);
    expect(g.linhas[0]).toHaveLength(4);
    expect(g.juncoes).toEqual(exemplo.juncoes!.slice(0, 2));
    expect(conferirGrade(g)).toBeNull();
    const maior = colarNaGradeGuardada(exemplo, 4, 1, [["1"], ["2"]]);
    expect(maior.linhas).toHaveLength(6);
    expect(conferirGrade(maior)).toBeNull();
  });
});
