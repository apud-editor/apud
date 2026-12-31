// O que está selecionado numa tabela (revisão das fotos da R6c): a janelinha "Propriedades da tabela" mostra só as partes
// que valem para a seleção (o cursor, colunas, linhas, células soltas ou a tabela toda), com o nome da coluna e da linha, e
// cada parte sabe quais células ela muda (para alinhar e para o destaque na tabela).

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { CellSelection, tableEditing } from "@tiptap/pm/tables";
import { describe, expect, it } from "vitest";
import type { Tabela, Trecho } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { bordaInferiorDasLinhas, celulasDaParte, porBordaInferior, selecaoNaTabela } from "./selecao-da-tabela";
import { alinhamentoDasCelulas, alinharAsCelulas, celulasDaVirgula } from "./tabela";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string): Trecho[] => [{ texto }];

// Duas linhas de cabeçalho ("Mês" juntado para baixo, "Atendimentos" juntado para a direita), como a tabela do trabalho de
// teste, e três linhas de corpo.
const tabela: Tabela = {
  tipo: "tabela",
  linhas: [
    [t("Mês"), t("Atendimentos"), []],
    [[], t("Novos"), t("Retornos")],
    [t("Março"), t("32"), t("12")],
    [t("Abril"), t("41"), t("15")],
    [t("Total geral do semestre inteiro"), t("73"), t("27")],
  ],
  cabecalho: 2,
  juncoes: [
    { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
  ],
  titulo: t("Atendimentos"),
  fonte: [],
};

const criar = () => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos([tabela])), plugins: [tableEditing()] });

/** As células, na ordem do documento: [Mês, Atendimentos, Novos, Retornos, Março, 32, 12, Abril, 41, 15, Total, 73, 27]. */
function celulas(state: EditorState): number[] {
  const ps: number[] = [];
  state.doc.descendants((no, pos) => {
    if (no.type.name === "tableCell" || no.type.name === "tableHeader") ps.push(pos);
    return true;
  });
  return ps;
}
const cursorEm = (state: EditorState, n: number) => state.apply(state.tr.setSelection(TextSelection.near(state.doc.resolve(celulas(state)[n] + 2))));
const selecionar = (state: EditorState, de: number, ate: number) => state.apply(state.tr.setSelection(CellSelection.create(state.doc, celulas(state)[de], celulas(state)[ate])));
const textos = (state: EditorState, ps: number[]) => ps.map((p) => state.doc.nodeAt(p)!.textContent);
const daTabela = (state: EditorState) => blocosDoEditor(state.doc.toJSON()).find((b): b is Tabela => b.tipo === "tabela")!;

describe("o que está selecionado na tabela", () => {
  it("fora da tabela, nada", () => {
    const s = EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "paragrafo", trechos: t("Oi") }])) });
    expect(selecaoNaTabela(s)).toBeNull();
  });

  it("o cursor: a coluna e a linha dele, com o nome do cabeçalho de baixo e o da primeira célula", () => {
    const s = selecaoNaTabela(cursorEm(criar(), 8))!; // "41"
    expect(s).toMatchObject({ tipo: "cursor", colunas: [1], linhas: [3], nomeDaColuna: "Novos", nomeDaLinha: "Abril" });
  });

  it("o nome comprido sai cortado, com reticências", () => {
    const s = selecaoNaTabela(cursorEm(criar(), 11))!; // "73", na linha "Total geral…"
    expect(s.nomeDaLinha).toBe("Total geral do semest…");
    expect(s.nomeDaLinha!.length).toBe(22);
  });

  it("a coluna arrastada só pelo corpo (sem o cabeçalho) conta como a coluna inteira", () => {
    expect(selecaoNaTabela(selecionar(criar(), 5, 11))).toMatchObject({ tipo: "colunas", colunas: [1], linhas: [2, 3, 4], nomeDaColuna: "Novos" });
    // Com o cabeçalho também.
    expect(selecaoNaTabela(selecionar(criar(), 2, 11))).toMatchObject({ tipo: "colunas", colunas: [1] });
    // Duas colunas.
    expect(selecaoNaTabela(selecionar(criar(), 5, 12))).toMatchObject({ tipo: "colunas", colunas: [1, 2], nomeDaColuna: null });
  });

  it("linhas de ponta a ponta são linhas, mesmo todas as do corpo; a tabela toda só com o cabeçalho junto", () => {
    expect(selecaoNaTabela(selecionar(criar(), 7, 9))).toMatchObject({ tipo: "linhas", linhas: [3], nomeDaLinha: "Abril" });
    expect(selecaoNaTabela(selecionar(criar(), 4, 12))).toMatchObject({ tipo: "linhas", linhas: [2, 3, 4] });
    expect(selecaoNaTabela(selecionar(criar(), 0, 12))).toMatchObject({ tipo: "tabela" });
  });

  it("um bloco que não vai até o fim nem de ponta a ponta são células soltas", () => {
    expect(selecaoNaTabela(selecionar(criar(), 5, 9))).toMatchObject({ tipo: "celulas", colunas: [1, 2], linhas: [2, 3] });
  });
});

describe("as células de cada parte", () => {
  it("a coluna do “Mês” conta a célula juntada uma vez só", () => {
    const s = criar();
    const grade = selecaoNaTabela(cursorEm(s, 4))!.posDaGrade;
    expect(textos(s, celulasDaParte(s, grade, { colunas: [0], linhas: null }))).toEqual(["Mês", "Março", "Abril", "Total geral do semestre inteiro"]);
    // A linha de cima: "Atendimentos" cobre as colunas 1 e 2.
    expect(textos(s, celulasDaParte(s, grade, { colunas: null, linhas: [0] }))).toEqual(["Mês", "Atendimentos"]);
    expect(celulasDaParte(s, grade, { colunas: null, linhas: null })).toHaveLength(13);
  });

  it("alinhar as células da coluna, e o alinhamento delas (o mesmo, misto, ou o do modelo)", () => {
    let s = criar();
    const grade = selecaoNaTabela(cursorEm(s, 4))!.posDaGrade;
    const coluna = celulasDaParte(s, grade, { colunas: [2], linhas: [2, 3, 4] });
    expect(alinhamentoDasCelulas(s, coluna)).toBeNull();
    s = s.apply(alinharAsCelulas(s, coluna, "à direita")!);
    expect(alinhamentoDasCelulas(s, coluna)).toBe("à direita");
    expect(daTabela(s).alinhamentos).toEqual([2, 3, 4].map((linha) => ({ linha, coluna: 2, alinhamento: "à direita" })));
    expect(alinhamentoDasCelulas(s, celulasDaParte(s, grade, { colunas: [1, 2], linhas: [2] }))).toBe("misto");
    // null volta ao modelo.
    s = s.apply(alinharAsCelulas(s, coluna, null)!);
    expect(daTabela(s).alinhamentos ?? []).toEqual([]);
    // Um alinhamento que não existe não faz nada.
    expect(alinharAsCelulas(s, coluna, "torto" as never)).toBeNull();
  });

  it("“Pela vírgula” na coluna inteira deixa o cabeçalho como estava, e a coluna conta como toda alinhada (R27e-2)", () => {
    let s = criar();
    const grade = selecaoNaTabela(cursorEm(s, 4))!.posDaGrade;
    const inteira = celulasDaParte(s, grade, { colunas: [2], linhas: null });
    const cabecalho = celulasDaParte(s, grade, { colunas: [2], linhas: [0, 1] });
    s = s.apply(alinharAsCelulas(s, cabecalho, "à direita")!);
    s = s.apply(alinharAsCelulas(s, inteira, "pela vírgula")!);
    expect(alinhamentoDasCelulas(s, cabecalho)).toBe("à direita");
    expect((daTabela(s).alinhamentos ?? []).filter((a) => a.alinhamento === "pela vírgula").map((a) => a.linha)).toEqual([2, 3, 4]);
    expect(alinhamentoDasCelulas(s, inteira)).toBe("pela vírgula");
    // Só o cabeçalho: não há o que alinhar.
    expect(celulasDaVirgula(s, cabecalho)).toEqual([]);
    expect(alinharAsCelulas(s, cabecalho, "pela vírgula")).toBeNull();
  });

  it("a borda inferior liga e desliga nas linhas escolhidas", () => {
    let s = criar();
    const grade = selecaoNaTabela(cursorEm(s, 4))!.posDaGrade;
    expect(bordaInferiorDasLinhas(s, grade, [3])).toBe(false);
    s = s.apply(porBordaInferior(s, grade, [3, 4], true)!);
    expect(daTabela(s).fios).toEqual([3, 4]);
    expect(bordaInferiorDasLinhas(s, grade, [3, 4])).toBe(true);
    expect(bordaInferiorDasLinhas(s, grade, [2, 3])).toBe(false);
    s = s.apply(porBordaInferior(s, grade, [4], false)!);
    expect(daTabela(s).fios).toEqual([3]);
    expect(porBordaInferior(s, grade, [], true)).toBeNull();
  });
});
