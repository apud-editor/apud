// Os botões da barra da tabela (3f-2), sem navegador: juntar, separar, alinhar,
// fio embaixo e "+ Linha". Cada resultado é conferido de dois jeitos: como o
// editor ficou e como o arquivo ficaria (blocosDoEditor + conferirGrade).

import { getSchema } from "@tiptap/core";
import { toggleMark } from "@tiptap/pm/commands";
import { history, undo } from "@tiptap/pm/history";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection, type Transaction } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import { describe, expect, it } from "vitest";
import type { Bloco, Tabela } from "../documento/modelo";
import { conferirGrade } from "../documento/tabela";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import {
  MOTIVO_CABECALHO_CORTA_A_CELULA,
  MOTIVO_CABECALHO_E_CORPO,
  MOTIVO_LINHA_INTEIRA,
  MOTIVO_SEM_JUNCAO,
  MOTIVO_SEM_SELECAO,
  acrescentarLinhaAbaixo,
  alinhamentoDaSelecao,
  alinharCelulas,
  fioDaSelecao,
  juntarCelulas,
  ligarFio,
  podeJuntar,
  linhasDeCabecalho,
  podeSeparar,
  podeTerCabecalhoDe,
  porLinhasDeCabecalho,
  separarCelula,
} from "./tabela";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const textos = (...t: string[]) => t.map((texto) => ({ texto }));

/** Uma tabela de 4 linhas × 3 colunas, com a primeira linha de cabeçalho. */
const tabelaBase = (extra: Partial<Tabela> = {}): Tabela => ({
  tipo: "tabela",
  titulo: [],
  fonte: [],
  cabecalho: 1,
  linhas: [
    [textos("A"), textos("B"), textos("C")],
    [textos("a1"), textos("b1"), textos("c1")],
    [textos("a2"), textos("b2"), textos("c2")],
    [textos("a3"), textos("b3"), textos("c3")],
  ],
  ...extra,
});

const estado = (blocos: Bloco[]) =>
  EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), plugins: [history()] });

/** A posição da célula número `c` da linha `l`, como o editor a vê (só as células que aparecem). */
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
  if (achada < 0) throw new Error(`sem célula ${l},${c}`);
  return achada;
}

const cursorEm = (e: EditorState, l: number, c: number) => e.apply(e.tr.setSelection(TextSelection.create(e.doc, celula(e, l, c) + 2)));
const selecionar = (e: EditorState, de: [number, number], ate: [number, number]) =>
  e.apply(e.tr.setSelection(CellSelection.create(e.doc, celula(e, ...de), celula(e, ...ate))));
const aplicar = (e: EditorState, tr: Transaction | null) => {
  expect(tr).not.toBeNull();
  return e.apply(tr!);
};
const tabelaDe = (e: EditorState): Tabela => blocosDoEditor(e.doc.toJSON())[0] as Tabela;
/** O arquivo ficaria bom? (a grade guardada passa na conferência) */
const valida = (e: EditorState) => expect(conferirGrade(tabelaDe(e))).toBeNull();

describe("juntar células", () => {
  it("duas células lado a lado viram uma, com o texto das duas separado por espaço", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [1, 1]);
    expect(podeJuntar(e)).toEqual({ pode: true });
    const depois = aplicar(e, juntarCelulas(e));
    const t = tabelaDe(depois);
    expect(t.juncoes).toEqual([{ linha: 1, coluna: 0, linhas: 1, colunas: 2 }]);
    expect(t.linhas[1]).toEqual([textos("a1 b1"), [], textos("c1")]);
    valida(depois);
  });

  it("um quadrado 2×2 do corpo junta só o texto das células que têm algo", () => {
    const base = tabelaBase();
    base.linhas[2][1] = [];
    const e = selecionar(estado([base]), [1, 1], [2, 2]);
    const depois = aplicar(e, juntarCelulas(e));
    const t = tabelaDe(depois);
    expect(t.juncoes).toEqual([{ linha: 1, coluna: 1, linhas: 2, colunas: 2 }]);
    expect(t.linhas[1][1]).toEqual(textos("b1 c1 c2"));
    expect(t.linhas[2].slice(1)).toEqual([[], []]);
    valida(depois);
  });

  it("guarda negrito e itálico do texto juntado", () => {
    const base = tabelaBase();
    base.linhas[1][0] = [{ texto: "x", marcas: ["negrito"] }];
    const e = selecionar(estado([base]), [1, 0], [1, 1]);
    const t = tabelaDe(aplicar(e, juntarCelulas(e)));
    expect(t.linhas[1][0]).toEqual([{ texto: "x", marcas: ["negrito"] }, { texto: " b1" }]);
  });

  it("Ctrl+Z desfaz a junção de uma vez, com os textos de volta", () => {
    const original = estado([tabelaBase()]);
    const e = selecionar(original, [1, 0], [2, 1]);
    const juntada = aplicar(e, juntarCelulas(e));
    expect(tabelaDe(juntada).juncoes).toBeDefined();
    let desfeito = juntada;
    undo(juntada, (tr) => (desfeito = juntada.apply(tr)));
    expect(tabelaDe(desfeito)).toEqual(tabelaBase());
  });

  it("recusa uma célula só ou só o cursor, e diz como fazer", () => {
    const e = estado([tabelaBase()]);
    expect(podeJuntar(cursorEm(e, 1, 1))).toEqual({ pode: false, motivo: MOTIVO_SEM_SELECAO });
    expect(podeJuntar(selecionar(e, [1, 1], [1, 1]))).toEqual({ pode: false, motivo: MOTIVO_SEM_SELECAO });
    expect(juntarCelulas(cursorEm(e, 1, 1))).toBeNull();
  });

  it("recusa uma seleção que pega o cabeçalho e o corpo", () => {
    const e = selecionar(estado([tabelaBase()]), [0, 0], [1, 1]);
    expect(podeJuntar(e)).toEqual({ pode: false, motivo: MOTIVO_CABECALHO_E_CORPO });
    expect(juntarCelulas(e)).toBeNull();
  });

  it("dentro do cabeçalho pode, e a célula continua de cabeçalho", () => {
    const e = selecionar(estado([tabelaBase()]), [0, 0], [0, 1]);
    const depois = aplicar(e, juntarCelulas(e));
    expect(depois.doc.firstChild!.child(1).child(0).child(0).type.name).toBe("tableHeader");
    expect(tabelaDe(depois).juncoes).toEqual([{ linha: 0, coluna: 0, linhas: 1, colunas: 2 }]);
    valida(depois);
  });

  it("recusa a junção que cobriria uma linha inteira (a linha ficaria sem célula)", () => {
    // Todas as colunas, duas linhas do corpo: a segunda linha sumiria.
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 2]);
    expect(podeJuntar(e)).toEqual({ pode: false, motivo: MOTIVO_LINHA_INTEIRA });
    expect(juntarCelulas(e)).toBeNull();
  });

  it("juntar de novo uma seleção que já tem uma junção alarga a junção", () => {
    const um = selecionar(estado([tabelaBase()]), [1, 0], [1, 1]);
    const juntada = aplicar(um, juntarCelulas(um));
    // A linha 1 agora tem 2 células: a juntada (a1 b1) e c1. Selecionar ela e a de baixo (a2)
    // alarga a seleção para o retângulo inteiro (a2 e b2 entram junto).
    const dois = selecionar(juntada, [1, 0], [2, 0]);
    expect(podeJuntar(dois)).toEqual({ pode: true });
    const depois = aplicar(dois, juntarCelulas(dois));
    const t = tabelaDe(depois);
    expect(t.juncoes).toEqual([{ linha: 1, coluna: 0, linhas: 2, colunas: 2 }]);
    expect(t.linhas[1][0]).toEqual(textos("a1 b1 a2 b2"));
    expect(t.linhas[2].slice(0, 2)).toEqual([[], []]);
    valida(depois);
  });
});

describe("as linhas do cabeçalho (R27o-3)", () => {
  const comCabecalho = (e: EditorState, n: number) => e.apply(porLinhasDeCabecalho(e, 0, n)!);
  const daTabela = (e: EditorState) => blocosDoEditor(e.doc.toJSON())[0] as Tabela;
  const grade = (e: EditorState) => e.doc.child(0).child(1);

  it("de nenhuma a três, e um Ctrl+Z desfaz de uma vez; o texto e o alinhamento das células ficam", () => {
    let e = estado([tabelaBase({ alinhamentos: [{ linha: 1, coluna: 1, alinhamento: "centralizado" }] })]);
    for (const n of [2, 3, 0, 1]) {
      const antes = daTabela(e);
      e = comCabecalho(e, n);
      expect(daTabela(e)).toEqual({ ...antes, cabecalho: n });
      expect(linhasDeCabecalho(grade(e))).toBe(n);
    }
    expect(porLinhasDeCabecalho(e, 0, 1)).toBeNull();
    undo(e, (tr) => (e = e.apply(tr)));
    expect(daTabela(e).cabecalho).toBe(0);
  });

  it("com duas linhas, juntar vale de uma para a outra; do cabeçalho para o corpo, continua não", () => {
    const e = comCabecalho(estado([tabelaBase()]), 2);
    const s = (a: [number, number], b: [number, number]) => e.apply(e.tr.setSelection(CellSelection.create(e.doc, celula(e, ...a), celula(e, ...b))));
    expect(podeJuntar(s([0, 0], [1, 0]))).toEqual({ pode: true });
    expect(podeJuntar(s([1, 0], [2, 0]))).toEqual({ pode: false, motivo: MOTIVO_CABECALHO_E_CORPO });
    // Juntadas, o cabeçalho não pode acabar no meio da célula.
    const de = s([0, 0], [1, 0]);
    const junta = de.apply(juntarCelulas(de)!);
    expect(podeTerCabecalhoDe(grade(junta), 1)).toEqual({ pode: false, motivo: MOTIVO_CABECALHO_CORTA_A_CELULA });
    expect(podeTerCabecalhoDe(grade(junta), 3)).toEqual({ pode: true });
    expect(porLinhasDeCabecalho(junta, 0, 1)).toBeNull();
    expect(conferirGrade(daTabela(junta))).toBeNull();
  });
});

describe("separar", () => {
  it("só vale numa célula juntada", () => {
    const e = estado([tabelaBase()]);
    expect(podeSeparar(cursorEm(e, 1, 1))).toEqual({ pode: false, motivo: MOTIVO_SEM_JUNCAO });
    expect(separarCelula(cursorEm(e, 1, 1))).toBeNull();
  });

  it("devolve as células de antes; o texto fica na primeira", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 1]);
    const juntada = aplicar(e, juntarCelulas(e));
    const noCursor = cursorEm(juntada, 1, 0);
    expect(podeSeparar(noCursor)).toEqual({ pode: true });
    const separada = aplicar(noCursor, separarCelula(noCursor));
    const t = tabelaDe(separada);
    expect("juncoes" in t).toBe(false);
    expect(t.linhas[1]).toEqual([textos("a1 b1 a2 b2"), [], textos("c1")]);
    expect(t.linhas[2]).toEqual([[], [], textos("c2")]);
    valida(separada);
  });

  it("também separa com a célula juntada selecionada (seleção de uma célula)", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [1, 1]);
    const juntada = aplicar(e, juntarCelulas(e));
    const sel = juntada; // depois de juntar, a célula juntada já fica selecionada
    expect(podeSeparar(sel)).toEqual({ pode: true });
    expect("juncoes" in tabelaDe(aplicar(sel, separarCelula(sel)))).toBe(false);
  });

  it("separar uma junção do cabeçalho deixa as células novas de cabeçalho", () => {
    const e = selecionar(estado([tabelaBase()]), [0, 0], [0, 1]);
    const juntada = aplicar(e, juntarCelulas(e));
    const separada = aplicar(juntada, separarCelula(juntada));
    const linha0 = separada.doc.firstChild!.child(1).child(0);
    expect(linha0.childCount).toBe(3);
    linha0.forEach((c) => expect(c.type.name).toBe("tableHeader"));
    expect(tabelaDe(separada).cabecalho).toBe(1);
  });
});

describe("alinhar", () => {
  it("escreve o alinhamento em todas as células selecionadas", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 1]);
    const depois = aplicar(e, alinharCelulas(e, "centralizado"));
    const t = tabelaDe(depois);
    expect(t.alinhamentos).toEqual([
      { linha: 1, coluna: 0, alinhamento: "centralizado" },
      { linha: 1, coluna: 1, alinhamento: "centralizado" },
      { linha: 2, coluna: 0, alinhamento: "centralizado" },
      { linha: 2, coluna: 1, alinhamento: "centralizado" },
    ]);
    expect(alinhamentoDaSelecao(depois)).toBe("centralizado");
    valida(depois);
  });

  it("só com o cursor, alinha a célula dele", () => {
    const e = cursorEm(estado([tabelaBase()]), 3, 2);
    const t = tabelaDe(aplicar(e, alinharCelulas(e, "à direita")));
    expect(t.alinhamentos).toEqual([{ linha: 3, coluna: 2, alinhamento: "à direita" }]);
  });

  it("uma coluna inteira selecionada vira o 'alinhar a coluna'", () => {
    const e = selecionar(estado([tabelaBase()]), [0, 2], [3, 2]);
    const t = tabelaDe(aplicar(e, alinharCelulas(e, "à direita")));
    expect(t.alinhamentos!.map((a) => [a.linha, a.coluna])).toEqual([[0, 2], [1, 2], [2, 2], [3, 2]]);
  });

  it("'Do modelo' tira o alinhamento; sem nenhum, a tabela volta a não ter o campo", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [1, 2]);
    const alinhada = aplicar(e, alinharCelulas(e, "à esquerda"));
    expect(alinhamentoDaSelecao(alinhada)).toBe("à esquerda");
    const limpa = aplicar(alinhada, alinharCelulas(alinhada, null));
    expect(alinhamentoDaSelecao(limpa)).toBeNull();
    expect("alinhamentos" in tabelaDe(limpa)).toBe(false);
  });

  it("diz 'misto' quando as células têm alinhamentos diferentes", () => {
    const um = cursorEm(estado([tabelaBase()]), 1, 0);
    const alinhada = aplicar(um, alinharCelulas(um, "centralizado"));
    const duas = selecionar(alinhada, [1, 0], [1, 1]);
    expect(alinhamentoDaSelecao(duas)).toBe("misto");
  });

  it("numa célula juntada, o alinhamento vai para a junção e passa na conferência", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 1]);
    const juntada = aplicar(e, juntarCelulas(e));
    const t = tabelaDe(aplicar(juntada, alinharCelulas(juntada, "centralizado")));
    expect(t.alinhamentos).toEqual([{ linha: 1, coluna: 0, alinhamento: "centralizado" }]);
    expect(conferirGrade(t)).toBeNull();
  });

  it("não aceita um alinhamento que o modelo não conhece", () => {
    const e = cursorEm(estado([tabelaBase()]), 1, 0);
    expect(alinharCelulas(e, "justificado" as never)).toBeNull();
  });
});

describe("fio embaixo", () => {
  it("liga e desliga nas linhas da seleção", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 0]);
    expect(fioDaSelecao(e)).toBe(false);
    const ligado = aplicar(e, ligarFio(e));
    expect(tabelaDe(ligado).fios).toEqual([1, 2]);
    expect(fioDaSelecao(ligado)).toBe(true);
    const desligado = aplicar(ligado, ligarFio(ligado));
    expect("fios" in tabelaDe(desligado)).toBe(false);
  });

  it("com o cursor numa célula, é a linha dela", () => {
    const e = cursorEm(estado([tabelaBase()]), 0, 1);
    const t = tabelaDe(aplicar(e, ligarFio(e)));
    expect(t.fios).toEqual([0]);
    valida(aplicar(e, ligarFio(e)));
  });

  it("com o cursor numa junção que desce, o fio vai embaixo da última linha dela", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 1]);
    const juntada = aplicar(e, juntarCelulas(e));
    const noCursor = cursorEm(juntada, 1, 0);
    expect(tabelaDe(aplicar(noCursor, ligarFio(noCursor))).fios).toEqual([2]);
  });

  it("se só parte das linhas tem fio, o botão liga nas que faltam", () => {
    const um = cursorEm(estado([tabelaBase()]), 1, 0);
    const comUm = aplicar(um, ligarFio(um));
    const dois = selecionar(comUm, [1, 0], [2, 0]);
    expect(fioDaSelecao(dois)).toBe(false);
    expect(tabelaDe(aplicar(dois, ligarFio(dois))).fios).toEqual([1, 2]);
  });
});

describe("+ Linha", () => {
  it("copia o alinhamento da linha de cima, e não o fio", () => {
    let e = selecionar(estado([tabelaBase()]), [2, 0], [2, 2]);
    e = aplicar(e, alinharCelulas(e, "à direita"));
    e = aplicar(e, ligarFio(e));
    e = cursorEm(e, 2, 1);
    const depois = aplicar(e, acrescentarLinhaAbaixo(e));
    const t = tabelaDe(depois);
    expect(t.linhas).toHaveLength(5);
    expect(t.alinhamentos!.filter((a) => a.linha === 3)).toEqual([0, 1, 2].map((c) => ({ linha: 3, coluna: c, alinhamento: "à direita" })));
    expect(t.fios).toEqual([2]);
    valida(depois);
  });

  it("alinhamentos diferentes por coluna são copiados coluna a coluna", () => {
    let e = cursorEm(estado([tabelaBase()]), 1, 0);
    e = aplicar(e, alinharCelulas(e, "à esquerda"));
    e = cursorEm(e, 1, 2);
    e = aplicar(e, alinharCelulas(e, "à direita"));
    const t = tabelaDe(aplicar(e, acrescentarLinhaAbaixo(e)));
    expect(t.alinhamentos!.filter((a) => a.linha === 2)).toEqual([
      { linha: 2, coluna: 0, alinhamento: "à esquerda" },
      { linha: 2, coluna: 2, alinhamento: "à direita" },
    ]);
  });

  it("depois de juntar: a junção que desce só cresce, e o que é novo copia o alinhamento de cima", () => {
    let e = selecionar(estado([tabelaBase()]), [1, 0], [2, 0]);
    e = aplicar(e, juntarCelulas(e));
    e = aplicar(e, alinharCelulas(e, "centralizado"));
    e = cursorEm(e, 1, 1); // b1, na linha 1, ao lado da junção
    const depois = aplicar(e, acrescentarLinhaAbaixo(e));
    const t = tabelaDe(depois);
    // Linha nova entre a 1 e a 2: a junção da coluna 0 (linhas 1 e 2) passa a cobrir 3 linhas.
    expect(t.linhas).toHaveLength(5);
    expect(t.juncoes).toEqual([{ linha: 1, coluna: 0, linhas: 3, colunas: 1 }]);
    valida(depois);
  });

  it("fora de uma tabela não faz nada", () => {
    const e = estado([{ tipo: "paragrafo", trechos: textos("oi") }]);
    expect(acrescentarLinhaAbaixo(e)).toBeNull();
  });
});

describe("negrito e itálico com várias células selecionadas", () => {
  it("o Ctrl+B vale para todas as células da seleção", () => {
    const e = selecionar(estado([tabelaBase()]), [1, 0], [2, 1]);
    let depois = e;
    expect(toggleMark(esquema.marks.bold)(e, (tr) => (depois = e.apply(tr)))).toBe(true);
    const t = tabelaDe(depois);
    for (const [l, c] of [[1, 0], [1, 1], [2, 0], [2, 1]]) expect(t.linhas[l][c][0]).toMatchObject({ marcas: ["negrito"] });
    expect(t.linhas[1][2][0]).not.toHaveProperty("marcas");
    valida(depois);
  });
});
