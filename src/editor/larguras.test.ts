// A largura das colunas e o Quadro no editor (etapa 3l-1): inserir e tirar
// colunas, juntar e separar, acrescentar linhas e colar não deixam a lista
// das larguras errada; o Quadro feito como tabela vai e volta com a espécie.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection, type Transaction } from "@tiptap/pm/state";
import { CellSelection, addColumnAfter, addColumnBefore, deleteColumn, tableEditing } from "@tiptap/pm/tables";
import { describe, expect, it } from "vitest";
import type { Bloco, Tabela } from "../documento/modelo";
import { completarLarguras, conferirGrade } from "../documento/tabela";
import { blocosDoEditor, editorDosBlocos, elementoDoNoDoEditor } from "../documento/tiptap";
import { ELEMENTO_DO_QUADRO } from "../modelos/excecoes";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { colarNaGrade } from "./ilustracoes";
import { blocoAjustavel } from "./janelinha";
import { completarAsLarguras } from "./nos";
import { ilustracoesDoEditor } from "./partes";
import { acrescentarLinhaAbaixo, juntarCelulas, largurasDaGrade, separarCelula } from "./tabela";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string) => [{ texto }];

/** Uma tabela de 3 linhas × 3 colunas, com larguras de 20%, 30% e 50%. */
const tabela = (extra: Partial<Tabela> = {}): Tabela => ({
  tipo: "tabela",
  titulo: t("Título"),
  fonte: [],
  cabecalho: 1,
  linhas: [
    [t("A"), t("B"), t("C")],
    [t("a1"), t("b1"), t("c1")],
    [t("a2"), t("b2"), t("c2")],
  ],
  larguras: [20, 30, 50],
  ...extra,
});

// Os plugins da tabela que o editor tem: o do ProseMirror (que deixa as larguras iguais em cada coluna) e o do Apud.
const estado = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), plugins: [tableEditing(), completarAsLarguras] });

function celula(e: EditorState, l: number, c: number): number {
  let achada = -1;
  let linha = -1;
  let coluna = -1;
  e.doc.descendants((no, pos) => {
    if (no.type.name === "tableRow") {
      linha++;
      coluna = -1;
    } else if (no.type.name === "tableCell" || no.type.name === "tableHeader") {
      coluna++;
      if (linha === l && coluna === c) achada = pos;
    }
    return true;
  });
  return achada;
}
const cursorEm = (e: EditorState, l: number, c: number) => e.apply(e.tr.setSelection(TextSelection.create(e.doc, celula(e, l, c) + 2)));
const selecionar = (e: EditorState, de: [number, number], ate: [number, number]) => e.apply(e.tr.setSelection(CellSelection.create(e.doc, celula(e, ...de), celula(e, ...ate))));
const comando = (e: EditorState, f: (s: EditorState, d: (tr: Transaction) => void) => boolean) => {
  let tr: Transaction | null = null;
  expect(f(e, (x) => (tr = x))).toBe(true);
  return e.apply(tr!);
};
const tabelaDe = (e: EditorState): Tabela => blocosDoEditor(e.doc.toJSON()).find((b) => b.tipo === "tabela") as Tabela;
const grade = (e: EditorState) => {
  let achada: NoPM | null = null;
  e.doc.descendants((no) => {
    if (no.type.name === "table") achada = no;
    return !achada;
  });
  return achada!;
};
/** O arquivo ficaria bom? E o editor mostra as mesmas larguras do arquivo? */
const confere = (e: EditorState) => {
  const tb = tabelaDe(e);
  expect(conferirGrade(tb)).toBeNull();
  expect(largurasDaGrade(grade(e))).toEqual(tb.larguras);
  return tb;
};

describe("as larguras no editor", () => {
  it("abrem e voltam iguais", () => {
    const e = estado([tabela()]);
    expect(confere(e).larguras).toEqual([20, 30, 50]);
    expect(tabelaDe(e)).toEqual(tabela());
  });

  it("uma coluna inserida ganha a média, e a tabela continua cabendo na largura do texto", () => {
    const depois = comando(cursorEm(estado([tabela()]), 1, 0), addColumnAfter);
    const tb = confere(depois);
    expect(tb.larguras).toEqual(completarLarguras([20, undefined, 30, 50]));
    expect(tb.larguras!.reduce((a, b) => a + b)).toBeLessThanOrEqual(100);
    const antes = confere(comando(cursorEm(estado([tabela({ larguras: [20, 20, 20] })]), 1, 0), addColumnBefore));
    expect(antes.larguras).toEqual([20, 20, 20, 20]);
  });

  it("uma coluna tirada leva a largura dela (a tabela fica mais estreita)", () => {
    const tb = confere(comando(cursorEm(estado([tabela()]), 1, 1), deleteColumn));
    expect(tb.larguras).toEqual([20, 50]);
    expect(tb.linhas[0]).toEqual([t("A"), t("C")]);
  });

  it("juntar e separar guardam a largura de cada coluna", () => {
    const e = selecionar(estado([tabela()]), [1, 0], [2, 1]);
    const tr = juntarCelulas(e);
    expect(tr).not.toBeNull();
    const juntada = e.apply(tr!);
    expect(confere(juntada).juncoes).toEqual([{ linha: 1, coluna: 0, linhas: 2, colunas: 2 }]);
    expect(tabelaDe(juntada).larguras).toEqual([20, 30, 50]);
    const separada = juntada.apply(separarCelula(cursorEm(juntada, 1, 0))!);
    expect(confere(separada).larguras).toEqual([20, 30, 50]);
    expect(tabelaDe(separada).juncoes).toBeUndefined();
  });

  it("juntar uma linha inteira de cima a baixo numa tabela de duas linhas não perde a largura", () => {
    const duas = tabela({ linhas: [[t("A"), t("B"), t("C")], [t("a"), t("b"), t("c")]], cabecalho: 0 });
    const e = selecionar(estado([duas]), [0, 1], [1, 2]);
    const juntada = e.apply(juntarCelulas(e)!);
    expect(confere(juntada).larguras).toEqual([20, 30, 50]);
  });

  it("acrescentar linhas não mexe nas larguras", () => {
    const e = cursorEm(estado([tabela()]), 2, 2);
    const tb = confere(e.apply(acrescentarLinhaAbaixo(e)!));
    expect(tb.linhas).toHaveLength(4);
    expect(tb.larguras).toEqual([20, 30, 50]);
  });

  it("colar uma planilha mais larga cria as colunas com a média das outras", () => {
    const e = cursorEm(estado([tabela({ larguras: [20, 20, 20] })]), 1, 2);
    const tb = confere(e.apply(colarNaGrade(e, [["x", "y", "z"]])!));
    expect(tb.linhas[0]).toHaveLength(5);
    expect(tb.larguras).toEqual([20, 20, 20, 20, 20]);
  });

  it("uma tabela sem larguras continua automática em tudo isso", () => {
    const sem = tabela({ larguras: undefined });
    delete sem.larguras;
    const e = comando(cursorEm(estado([sem]), 1, 0), addColumnAfter);
    expect(tabelaDe(e).larguras).toBeUndefined();
    expect(tabelaDe(comando(cursorEm(e, 1, 0), deleteColumn)).larguras).toBeUndefined();
  });
});

describe("o Quadro feito como tabela no editor", () => {
  it("vai e volta com a espécie e as larguras, e tem o elemento do Quadro", () => {
    const quadro = tabela({ especie: "quadro", id: "q1", excecoes: { fios: "acima e abaixo do cabeçalho e no fim, sem fios nas laterais" } });
    const e = estado([quadro]);
    expect(tabelaDe(e)).toEqual(quadro);
    let no: NoPM | null = null;
    e.doc.forEach((n) => {
      if (n.type.name !== "paragraph") no = n;
    });
    expect(elementoDoNoDoEditor(no!)).toBe(ELEMENTO_DO_QUADRO);
    expect(blocoAjustavel(no!)?.elemento).toBe(ELEMENTO_DO_QUADRO);
    expect(ilustracoesDoEditor(e.doc)).toEqual([{ tipo: "tabela", linhas: [], cabecalho: 0, titulo: [], fonte: [], especie: "quadro", id: "q1" }]);
  });

  it("a tabela comum continua com o elemento da Tabela", () => {
    const e = estado([tabela()]);
    let no: NoPM | null = null;
    e.doc.forEach((n) => {
      if (n.type.name !== "paragraph") no = n;
    });
    expect(elementoDoNoDoEditor(no!)).toBe("ilustracoes.tabela");
    expect(tabelaDe(e).especie).toBeUndefined();
  });
});
