// A largura das colunas pela tela (etapa 3l-2): os campos "Esta coluna" e "A
// tabela", "Distribuir as colunas", "Largura automática" e o arrasto da divisa.
// Toda lista que sai daqui passa na conferência do arquivo, e salvar e reabrir
// não perde nada.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { tableEditing } from "@tiptap/pm/tables";
import { describe, expect, it } from "vitest";
import type { Bloco, Tabela } from "../documento/modelo";
import { conferirGrade, conferirLarguras, larguraDaTabela } from "../documento/tabela";
import { NO_DA_TABELA, blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { completarAsLarguras } from "./nos";
import {
  LARGURA_MINIMA_NO_ARRASTO,
  arrastarDivisa,
  colunaDoCursor,
  distribuirColunas,
  gradeDoBloco,
  largurasDaGrade,
  lerPorcentagem,
  mudarATabela,
  mudarColunas,
  mudarUmaColuna,
  porLarguras,
  porcentagemEscrita,
  repartir,
} from "./tabela";

const soma = larguraDaTabela;

describe("as contas da largura pela tela", () => {
  it("lê o que se escreve no campo, com vírgula ou ponto, com ou sem %", () => {
    expect(lerPorcentagem("30")).toBe(30);
    expect(lerPorcentagem(" 30,5 ")).toBe(30.5);
    expect(lerPorcentagem("30.5%")).toBe(30.5);
    expect(lerPorcentagem("30 %")).toBe(30);
    expect(lerPorcentagem("")).toBeNull();
    expect(lerPorcentagem("trinta")).toBeNull();
    expect(lerPorcentagem("-5")).toBeNull();
    expect(porcentagemEscrita(33.333)).toBe("33,3");
    expect(porcentagemEscrita(30)).toBe("30");
  });

  it("repartir dá a soma exata, com uma casa, e ninguém abaixo de 1%", () => {
    expect(repartir([1, 1, 1], 100)).toEqual([33.4, 33.3, 33.3]);
    expect(soma(repartir([1, 1, 1], 100))).toBeCloseTo(100, 6);
    const r = repartir([100, 0.01, 0.01], 50);
    expect(r.every((l) => l >= 1)).toBe(true);
    expect(soma(r)).toBeCloseTo(50, 6);
  });

  it("“Esta coluna” muda a coluna, e as outras dividem o resto: a tabela fica da mesma largura", () => {
    expect(mudarUmaColuna([30, 70], 0, 40)).toEqual([40, 60]);
    expect(mudarUmaColuna([20, 30, 50], 1, 10)).toEqual([20 * (90 / 70), 10, 50 * (90 / 70)].map((x) => Math.round(x * 10) / 10));
    expect(soma(mudarUmaColuna([20, 30, 50], 1, 10))).toBeCloseTo(100, 6);
    // Numa tabela de 85%, continua 85%.
    expect(soma(mudarUmaColuna([25, 60], 0, 40))).toBeCloseTo(85, 6);
  });

  it("“Esta coluna” larga demais faz a tabela crescer, mas nunca passar da largura do texto", () => {
    const r = mudarUmaColuna([20, 20], 0, 70);
    expect(r[0]).toBe(70);
    expect(soma(r)).toBeLessThanOrEqual(100);
    const tudo = mudarUmaColuna([20, 20, 20], 0, 150);
    expect(tudo).toEqual([98, 1, 1]);
    expect(conferirLarguras(tudo, 3)).toBeNull();
    expect(mudarUmaColuna([60], 0, 80)).toEqual([80]);
  });

  it("“Colunas selecionadas” dá o valor a cada uma, e as outras dividem o resto: a tabela fica da mesma largura", () => {
    // Duas de quatro colunas a 30%: as outras duas dividem os 40% que sobram, na proporção que tinham.
    const r = mudarColunas([10, 20, 30, 40], [1, 2], 30);
    expect(r[1]).toBe(30);
    expect(r[2]).toBe(30);
    expect(r[0]).toBeCloseTo(40 * (10 / 50), 1);
    expect(soma(r)).toBeCloseTo(100, 6);
    // Numa tabela de 80%, continua 80%.
    expect(soma(mudarColunas([20, 20, 20, 20], [0, 3], 30))).toBeCloseTo(80, 6);
    // Uma coluna só: o mesmo que mudarUmaColuna.
    expect(mudarColunas([30, 70], [0], 40)).toEqual(mudarUmaColuna([30, 70], 0, 40));
    // Nenhuma (ou fora da tabela): nada muda.
    expect(mudarColunas([30, 70], [], 40)).toEqual([30, 70]);
    expect(mudarColunas([30, 70], [5], 40)).toEqual([30, 70]);
  });

  it("“Colunas selecionadas” largas demais: as outras ficam com o mínimo, e a tabela não passa da largura do texto", () => {
    const r = mudarColunas([25, 25, 25, 25], [0, 1], 60);
    expect(r).toEqual([49, 49, 1, 1]);
    expect(conferirLarguras(r, 4)).toBeNull();
    // Todas as colunas: cada uma com o valor, até caberem nos 100%.
    expect(mudarColunas([30, 70], [0, 1], 20)).toEqual([20, 20]);
    expect(mudarColunas([30, 70], [0, 1], 80)).toEqual([50, 50]);
    expect(mudarColunas([20, 20, 20], [0, 1, 2], 40)).toEqual([33.3, 33.3, 33.3]);
  });

  it("“A tabela” muda todas na mesma proporção, entre o mínimo e 100%", () => {
    expect(mudarATabela([30, 70], 50)).toEqual([15, 35]);
    expect(mudarATabela([30, 70], 120)).toEqual([30, 70]);
    expect(soma(mudarATabela([10, 20, 30], 2))).toBeCloseTo(3, 6);
  });

  it("“Distribuir as colunas” deixa todas iguais sem mudar a largura da tabela", () => {
    expect(distribuirColunas([20, 50])).toEqual([35, 35]);
    expect(distribuirColunas([20, 30, 50])).toEqual([33.4, 33.3, 33.3]);
  });

  it("a divisa do meio troca espaço entre as vizinhas, e cai num número inteiro", () => {
    expect(arrastarDivisa([30, 70], 1, 10.4)).toEqual([40, 60]);
    expect(arrastarDivisa([33.3, 33.3, 33.4], 1, 0.4)).toEqual([34, 32.6, 33.4]);
    // A tabela não muda de largura.
    expect(soma(arrastarDivisa([20, 30, 35], 2, -12))).toBeCloseTo(85, 6);
  });

  it("a divisa não deixa uma coluna abaixo do mínimo do arrasto", () => {
    expect(arrastarDivisa([30, 70], 1, -50)).toEqual([LARGURA_MINIMA_NO_ARRASTO, 95]);
    expect(arrastarDivisa([30, 70], 1, 90)).toEqual([95, LARGURA_MINIMA_NO_ARRASTO]);
    // A coluna que já era mais estreita que o mínimo não encolhe mais, mas também não é empurrada.
    expect(arrastarDivisa([2, 98], 1, -10)).toEqual([2, 98]);
  });

  it("a borda da direita muda a última coluna e a tabela, até a largura do texto", () => {
    expect(arrastarDivisa([30, 50], 2, 10)).toEqual([30, 60]);
    expect(arrastarDivisa([30, 50], 2, 40)).toEqual([30, 70]);
    expect(arrastarDivisa([30, 50], 2, -60)).toEqual([30, LARGURA_MINIMA_NO_ARRASTO]);
    expect(arrastarDivisa([30, 50], 3, 10)).toEqual([30, 50]);
  });

  it("toda lista que as contas dão passa na conferência do arquivo", () => {
    const listas = [
      mudarUmaColuna([10, 20, 30, 40], 2, 33.3),
      mudarATabela([10, 20, 30, 40], 77.7),
      distribuirColunas([10, 20, 30, 40]),
      arrastarDivisa([10, 20, 30, 40], 2, 7.7),
      arrastarDivisa([10, 20, 30, 40], 4, -3.3),
    ];
    for (const l of listas) expect(conferirLarguras(l, 4)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// No editor: escrever as larguras na grade, salvar e reabrir

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string) => [{ texto }];
const tabela = (extra: Partial<Tabela> = {}): Tabela => ({
  tipo: "tabela",
  titulo: t("Título"),
  fonte: [],
  cabecalho: 1,
  linhas: [
    [t("A"), t("B"), t("C")],
    [t("a1"), t("b1"), t("c1")],
  ],
  ...extra,
});
const estado = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), plugins: [tableEditing(), completarAsLarguras] });
const tabelaDe = (e: EditorState): Tabela => blocosDoEditor(e.doc.toJSON()).find((b) => b.tipo === "tabela") as Tabela;
const posDoBloco = (e: EditorState) => {
  let pos = -1;
  e.doc.forEach((no, p) => {
    if (pos < 0 && no.type.name === NO_DA_TABELA) pos = p;
  });
  return pos;
};
/** A posição de dentro da célula (linha l, coluna c). */
function dentroDaCelula(e: EditorState, l: number, c: number): number {
  let achada = -1;
  let linha = -1;
  let coluna = -1;
  e.doc.descendants((no, pos) => {
    if (no.type.name === "tableRow") {
      linha++;
      coluna = -1;
    } else if (no.type.name === "tableCell" || no.type.name === "tableHeader") {
      coluna++;
      if (linha === l && coluna === c) achada = pos + 2;
    }
    return true;
  });
  return achada;
}

describe("as larguras escritas pela tela no editor", () => {
  it("acha a grade do bloco e a coluna do cursor", () => {
    let e = estado([tabela()]);
    const g = gradeDoBloco(e, posDoBloco(e))!;
    expect(g.no.type.name).toBe("table");
    e = e.apply(e.tr.setSelection(TextSelection.create(e.doc, dentroDaCelula(e, 1, 2))));
    expect(colunaDoCursor(e, g.pos)).toBe(2);
    // No título da tabela, o cursor não está numa coluna.
    e = e.apply(e.tr.setSelection(TextSelection.create(e.doc, posDoBloco(e) + 2)));
    expect(colunaDoCursor(e, g.pos)).toBeNull();
  });

  it("escolher as larguras numa tabela automática vai para o arquivo e volta igual", () => {
    const e = estado([tabela()]);
    const g = gradeDoBloco(e, posDoBloco(e))!;
    const depois = e.apply(porLarguras(e, g.pos, [20, 30, 35])!);
    const tb = tabelaDe(depois);
    expect(tb.larguras).toEqual([20, 30, 35]);
    expect(conferirGrade(tb)).toBeNull();
    // Salvar e reabrir: o arquivo abre de novo no editor com as mesmas larguras.
    const reaberto = estado([tb]);
    expect(tabelaDe(reaberto)).toEqual(tb);
    expect(largurasDaGrade(gradeDoBloco(reaberto, posDoBloco(reaberto))!.no)).toEqual([20, 30, 35]);
  });

  it("“Largura automática” tira a lista: a tabela volta a sair como antes", () => {
    const e = estado([tabela({ larguras: [20, 30, 50] })]);
    const g = gradeDoBloco(e, posDoBloco(e))!;
    const depois = e.apply(porLarguras(e, g.pos, null)!);
    expect(tabelaDe(depois).larguras).toBeUndefined();
    expect(tabelaDe(depois)).toEqual(tabela());
  });

  it("uma célula juntada guarda a largura de cada coluna que cobre", () => {
    const juntada = tabela({ larguras: [20, 30, 50], juncoes: [{ linha: 1, coluna: 0, linhas: 1, colunas: 2 }], linhas: [[t("A"), t("B"), t("C")], [t("ab"), [], t("c1")]] });
    const e = estado([juntada]);
    const g = gradeDoBloco(e, posDoBloco(e))!;
    const depois = e.apply(porLarguras(e, g.pos, distribuirColunas([20, 30, 50]))!);
    const tb = tabelaDe(depois);
    expect(tb.larguras).toEqual([33.4, 33.3, 33.3]);
    expect(tb.juncoes).toEqual(juntada.juncoes);
    expect(conferirGrade(tb)).toBeNull();
  });

  it("uma lista que não fecha com as colunas não entra", () => {
    const e = estado([tabela()]);
    const g = gradeDoBloco(e, posDoBloco(e))!;
    expect(porLarguras(e, g.pos, [50, 50])).toBeNull();
    expect(porLarguras(e, g.pos, [50, 50, 50])).toBeNull();
  });
});
