// O localizador na hora de escrever (3i, decisão 24), sem navegador: o que
// junta, o que não junta, e que o Ctrl+Z devolve o texto como foi escrito.

import { getSchema } from "@tiptap/core";
import { history, undo } from "@tiptap/pm/history";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection, type Transaction } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { previaDaCitacao, textoDaCitacao } from "../citacoes/todas";
import type { Bloco, Citacao, Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { aoApertarEnter, aoDigitar, juncaoAoDigitar, juncaoNoCursor, type VisaoDoEditor } from "./localizador-digitado";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const livro = (id: string, sobrenome: string, ano: number): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo: `Obra ${id}`,
  data: { ano },
  editora: "Vozes",
  cidade: "Petrópolis",
});
const refs = [livro("silva", "Silva", 2019), livro("costa", "Costa", 2020)];
const abnt = carregarNorma("abnt.txt").perfil;
const apa = carregarNorma("apa.txt").perfil;

const parenteses = (...ids: string[]): Citacao => ({ tipo: "parenteses", obras: ids.map((referencia) => ({ referencia })) });
const textos = (...t: string[]) => t.map((texto) => ({ texto }));

/** Um parágrafo "antes [citação] depois", com o cursor no fim, e o histórico ligado (para o Ctrl+Z). */
function comCursorNoFim(blocos: Bloco[]): { visao: VisaoDoEditor & { state: EditorState }; desfazer: () => void } {
  const doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
  let state = EditorState.create({ schema: esquema, doc, plugins: [history()] });
  state = state.apply(state.tr.setSelection(TextSelection.atEnd(state.doc)));
  const visao = {
    get state() {
      return state;
    },
    dispatch(tr: Transaction) {
      state = state.apply(tr);
    },
  };
  return {
    visao,
    desfazer: () => undo(state, (tr) => (state = state.apply(tr))),
  };
}

/** Digita, caractere a caractere, como o editor faz: cada um passa antes por aoDigitar e, se não for tratado, entra normalmente. */
function digitar(visao: VisaoDoEditor, texto: string) {
  for (const c of texto) {
    const { from, to } = visao.state.selection;
    if (!aoDigitar(visao, from, to, c)) visao.dispatch(visao.state.tr.insertText(c, from, to));
  }
}

const blocos = (v: VisaoDoEditor) => blocosDoEditor(v.state.doc.toJSON());
const norma = (c: Citacao) => ({ abnt: textoDaCitacao(previaDaCitacao([], refs, abnt, c)), apa: textoDaCitacao(previaDaCitacao([], refs, apa, c)) });
const pag = (valor: string) => ({ tipo: "pagina", valor });

describe("a juntada: depois da vírgula, o localizador entra sozinho", () => {
  it(", 15 e um espaço: a página entra na citação, a vírgula e o 15 saem do texto, e o espaço fica", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [...textos("Como diz "), { citacao: parenteses("silva") }] }]);
    digitar(visao, ", 15 ");
    expect(blocos(visao)).toEqual([
      { tipo: "paragrafo", trechos: [...textos("Como diz "), { citacao: { tipo: "parenteses", obras: [{ referencia: "silva", localizador: pag("15") }] } }, ...textos(" ")] },
    ]);
  });

  it("as duas normas escrevem o rótulo da página", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }] }]);
    digitar(visao, ", 15.");
    const c = (blocos(visao)[0] as { trechos: { citacao?: Citacao }[] }).trechos[0].citacao!;
    expect(norma(c)).toEqual({ abnt: "(Silva, 2019, p. 15)", apa: "(Silva, 2019, p. 15)" });
  });

  it("tempo, artigo e capítulo", () => {
    for (const [escrito, esperado] of [
      [", 3:20 ", { tipo: "outro", rotulo: "", valor: "3:20" }],
      [", art. 5 ", { tipo: "outro", rotulo: "art.", valor: "5" }],
      [", cap. 2 ", { tipo: "outro", rotulo: "cap.", valor: "2" }],
      [", p. 15-16 ", pag("15-16")],
    ] as const) {
      const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }] }]);
      digitar(visao, escrito);
      const t = (blocos(visao)[0] as { trechos: { citacao?: Citacao }[] }).trechos[0].citacao as { obras: { localizador: unknown }[] };
      expect(t.obras[0].localizador).toEqual(esperado);
    }
  });

  it("vale também para a citação com o autor no texto: Silva (2019) vira Silva (2019, p. 15)", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "narrativa", obra: { referencia: "silva" } } }] }]);
    digitar(visao, ", 15 ");
    const c = (blocos(visao)[0] as { trechos: { citacao?: Citacao }[] }).trechos[0].citacao!;
    expect(c).toEqual({ tipo: "narrativa", obra: { referencia: "silva", localizador: pag("15") } });
    expect(norma(c).abnt).toBe("Silva (2019, p. 15)");
  });

  it("só pontuação e texto não mudam nada", () => {
    for (const escrito of [", que afirma ", ", e ", "; 2019 ", ", mas ", " 15 ", ". ", ", art. ", ", 15casos "]) {
      const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }] }]);
      digitar(visao, escrito);
      expect(blocos(visao)).toEqual([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(escrito)] }]);
    }
  });

  it("não junta quando a citação já tem página, tem várias obras ou é fala sem referência", () => {
    for (const c of [
      { tipo: "parenteses", obras: [{ referencia: "silva", localizador: pag("3") }] },
      parenteses("silva", "costa"),
      { tipo: "sem-referencia", texto: "Usuária A" },
    ] as Citacao[]) {
      const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: c }] }]);
      digitar(visao, ", 15 ");
      expect(blocos(visao)).toEqual([{ tipo: "paragrafo", trechos: [{ citacao: c }, ...textos(", 15 ")] }]);
    }
  });

  it("sem citação antes, ou com texto entre ela e a vírgula, não junta", () => {
    const sem = comCursorNoFim([{ tipo: "paragrafo", trechos: textos("Em 2019") }]);
    digitar(sem.visao, ", 15 ");
    expect(blocos(sem.visao)).toEqual([{ tipo: "paragrafo", trechos: textos("Em 2019, 15 ") }]);
    const longe = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(" e")] }]);
    digitar(longe.visao, ", 15 ");
    expect(blocos(longe.visao)).toEqual([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(" e, 15 ")] }]);
  });

  it("enquanto o localizador não está fechado, nada acontece (3:2 ainda não é um tempo)", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }] }]);
    digitar(visao, ", 3:2");
    expect(blocos(visao)).toEqual([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(", 3:2")] }]);
    expect(juncaoNoCursor(visao.state.doc, visao.state.selection.from)).toBeNull();
  });

  it("o ponto de fim de frase fecha: Silva (2019), 15.", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "narrativa", obra: { referencia: "silva" } } }] }]);
    digitar(visao, ", 15.");
    const t = (blocos(visao)[0] as { trechos: ({ citacao?: Citacao; texto?: string })[] }).trechos;
    expect(t.map((x) => x.texto)).toEqual([undefined, "."]);
  });

  it("só os sinais que fecham um localizador são tratados; uma seleção não é", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(", 15")] }]);
    expect(juncaoAoDigitar(visao.state, visao.state.selection.from, visao.state.selection.from, "a")).toBeNull();
    expect(juncaoAoDigitar(visao.state, visao.state.selection.from - 1, visao.state.selection.from, " ")).toBeNull();
    expect(juncaoAoDigitar(visao.state, visao.state.selection.from, visao.state.selection.from, " ")).not.toBeNull();
  });
});

describe("o Ctrl+Z desfaz a juntada e devolve a vírgula e o texto como foram escritos", () => {
  it("uma única mudança: volta a citação sem página e o texto ', 15 ' como estava", () => {
    const { visao, desfazer } = comCursorNoFim([{ tipo: "paragrafo", trechos: [...textos("Veja "), { citacao: parenteses("silva") }] }]);
    digitar(visao, ", 15 ");
    expect(JSON.stringify(blocos(visao))).toContain('"valor":"15"');
    desfazer();
    expect(blocos(visao)).toEqual([{ tipo: "paragrafo", trechos: [...textos("Veja "), { citacao: parenteses("silva") }, ...textos(", 15 ")] }]);
  });

  it("depois do Ctrl+Z, continuar escrevendo não junta de novo", () => {
    const { visao, desfazer } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }] }]);
    digitar(visao, ", 15 ");
    desfazer();
    digitar(visao, "casos");
    expect(blocos(visao)).toEqual([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(", 15 casos")] }]);
  });
});

describe("Enter logo depois de ', 15'", () => {
  it("junta e deixa o Enter seguir (devolve false)", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }] }]);
    digitar(visao, ", 15");
    expect(aoApertarEnter(visao)).toBe(false);
    const t = (blocos(visao)[0] as { trechos: { citacao?: Citacao }[] }).trechos;
    expect(t).toHaveLength(1);
    expect(t[0].citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva", localizador: pag("15") }] });
  });

  it("sem localizador depois da citação, não mexe em nada", () => {
    const { visao } = comCursorNoFim([{ tipo: "paragrafo", trechos: [{ citacao: parenteses("silva") }, ...textos(", que")] }]);
    const antes = JSON.stringify(blocos(visao));
    expect(aoApertarEnter(visao)).toBe(false);
    expect(JSON.stringify(blocos(visao))).toBe(antes);
  });
});
