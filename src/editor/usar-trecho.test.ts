// Onde o trecho anotado entra no trabalho (R15d). O "|" é o cursor, e "[" "]" o que está selecionado; "§" é a citação.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, NodeSelection, TextSelection, type Selection } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import type { Bloco, Citacao, Trecho } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { comoEntraria, jaEstaNoTexto, obraNoCursor, porOTrecho, transcritoDeCadaObra, type TrechoAnotado } from "./usar-trecho";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const p31 = { tipo: "pagina" as const, valor: "31" };
const cit = (obra: string): Citacao => ({ tipo: "parenteses", obras: [{ referencia: obra }] });
const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ");
const CURTO: TrechoAnotado = { texto: [{ texto: "A memória é a condição." }], obra: "cndh", localizador: p31 };
const LONGO: TrechoAnotado = { texto: [{ texto: `${palavras(30)}.\n${palavras(30)}.` }], obra: "cndh", localizador: p31 };

/** O texto com "§" nas citações. */
const trechos = (t: string): Trecho[] => t.split(/(§)/).filter(Boolean).map((x) => (x === "§" ? { citacao: cit("outra") } : { texto: x }));
const par = (t: string): Bloco => ({ tipo: "paragrafo", trechos: trechos(t) });
const escrito = (ts: readonly Trecho[]) => ts.map((t) => ("texto" in t ? t.texto : "citacao" in t ? "§" : "?")).join("");

/** Abre os blocos, acha o "|" (ou o "[" e o "]"), tira-os e põe a seleção ali. */
function estado(blocos: Bloco[]): EditorState {
  let doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
  const achar = (sinal: string) => {
    let pos = -1;
    doc.descendants((n, p) => {
      if (n.isText && n.text!.includes(sinal)) pos = p + n.text!.indexOf(sinal);
    });
    if (pos >= 0) doc = EditorState.create({ doc }).tr.delete(pos, pos + 1).doc;
    return pos;
  };
  const de = Math.max(achar("|"), achar("["));
  const ate = achar("]");
  return EditorState.create({ doc, selection: TextSelection.create(doc, Math.max(0, de), ate < 0 ? undefined : ate) });
}
function usar(e: EditorState, t = CURTO, modelo = abnt, naNota = false) {
  const tr = e.tr;
  const onde = porOTrecho(tr, t, modelo, naNota)!;
  expect(tr.doc.nodeAt(onde)?.type.name).toBe("citacao");
  expect(tr.selection.empty && tr.selection.from).toBe(onde + 1);
  tr.doc.check();
  return blocosDoEditor(tr.doc.toJSON());
}
const noParagrafo = (antes: string) => (usar(estado([par(antes)])) as { trechos: Trecho[] }[]).map((b) => escrito(b.trechos));

describe("na frase", () => {
  it.each([
    ["|", "“A memória é a condição” §"],
    ["Para o relatório, |", "Para o relatório, “A memória é a condição” §"],
    ["Para o relatório,|", "Para o relatório, “A memória é a condição” §"],
    ["Diz|.", "Diz “A memória é a condição” §."],
    ["Diz |, e segue", "Diz “A memória é a condição” §, e segue"],
    ["Diz (|", "Diz (“A memória é a condição” §"],
    ["Diz |que sim", "Diz “A memória é a condição” § que sim"],
    ["Diz| que sim", "Diz “A memória é a condição” § que sim"],
    ["Diz| (sim)", "Diz “A memória é a condição” § (sim)"],
    ["|(sim)", "“A memória é a condição” § (sim)"],
    ["Já citei §|", "Já citei § “A memória é a condição” §"],
    ["|§ depois", "“A memória é a condição” § § depois"],
    ["Diz [que sim] e segue", "Diz que sim “A memória é a condição” § e segue"],
  ])("%s", (antes, depois) => {
    expect(noParagrafo(antes)).toEqual([depois]);
  });

  it("num título, numa lista e numa citação longa", () => {
    expect(usar(estado([{ tipo: "titulo", nivel: 1, trechos: trechos("Um título|") }, par("x")]))[0]).toMatchObject({ tipo: "titulo", trechos: [{ texto: "Um título “A memória é a condição” " }, {}] });
    expect(usar(estado([{ tipo: "lista", sequencia: false, itens: [{ trechos: trechos("Um |") }, { trechos: trechos("dois") }] }]))[0]).toMatchObject({ itens: [{ trechos: [{ texto: "Um “A memória é a condição” " }, {}] }, { trechos: [{ texto: "dois" }] }] });
    expect(usar(estado([{ tipo: "citacaoLonga", paragrafos: [trechos("Um |")] }]))[0]).toMatchObject({ paragrafos: [[{ texto: "Um “A memória é a condição” " }, {}]] });
  });

  it("o destaque vai junto, e a citação leva a página e a marca do grifo", () => {
    const [b] = usar(estado([par("Diz |")]), { ...CURTO, texto: [{ texto: "A " }, { texto: "memória", marcas: ["negrito", "italico"] }] });
    expect(b).toEqual({
      tipo: "paragrafo",
      trechos: [{ texto: "Diz “A " }, { texto: "memória", marcas: ["negrito", "italico"] }, { texto: "” " }, { citacao: { tipo: "parenteses", direta: true, obras: [{ referencia: "cndh", localizador: p31, grifo: true }] } }],
    });
  });
});

describe("num bloco", () => {
  it("o longo entra depois do parágrafo do cursor, com os parágrafos dele e a citação no fim", () => {
    const blocos = usar(estado([par("Antes| daqui."), par("Depois.")]), LONGO, apa);
    expect(blocos).toMatchObject([{ trechos: [{ texto: "Antes daqui." }] }, { tipo: "citacaoLonga", paragrafos: [[{ texto: `${palavras(30)}.` }], [{ texto: `${palavras(30)}. ` }, { citacao: {} }]] }, { trechos: [{ texto: "Depois." }] }]);
  });

  it("depois da lista inteira, também de um item de dentro", () => {
    const blocos = usar(estado([{ tipo: "lista", sequencia: true, itens: [{ trechos: trechos("um"), subitens: [{ trechos: trechos("de|ntro") }] }, { trechos: trechos("dois") }] }, par("Depois.")]), LONGO, apa);
    expect(blocos.map((b) => b.tipo)).toEqual(["lista", "citacaoLonga", "paragrafo"]);
  });

  it("numa linha vazia, toma o lugar dela", () => {
    expect(usar(estado([par("Antes."), par("|"), par("Depois.")]), LONGO, apa).map((b) => b.tipo)).toEqual(["paragrafo", "citacaoLonga", "paragrafo"]);
  });

  const comSelecao = (e: EditorState, s: (doc: NoPM) => Selection) => e.apply(e.tr.setSelection(s(e.doc)));
  const figura: Bloco = { tipo: "figura", id: "f", imagem: "i", titulo: trechos("A figura"), fonte: [] };
  it("com uma figura selecionada, depois dela, também o curto", () => {
    const e = estado([figura, par("Depois.")]);
    const selecionada = comSelecao(e, (doc) => NodeSelection.create(doc, 0));
    expect(usar(selecionada).map((b) => b.tipo)).toEqual(["figura", "paragrafo", "paragrafo"]);
    expect(usar(selecionada, LONGO, apa).map((b) => b.tipo)).toEqual(["figura", "citacaoLonga", "paragrafo"]);
  });

  it("na legenda, na célula e na nota, o longo entra curto", () => {
    const legenda = usar(estado([{ ...figura, titulo: trechos("A figura|") } as Bloco]), LONGO, apa);
    expect(legenda).toHaveLength(1);
    expect(escrito((legenda[0] as { titulo: Trecho[] }).titulo)).toBe(`A figura “${palavras(30)}. ${palavras(30)}” §`);

    const tabela = (a: string) => estado([{ tipo: "tabela", titulo: [], fonte: [], linhas: [[trechos(a), trechos("b")]] } as unknown as Bloco]);
    const naCelula = usar(tabela("a|"), LONGO, apa);
    expect(naCelula).toHaveLength(1);
    expect(JSON.stringify(naCelula)).toContain(`a “${palavras(30)}`);
    // Duas células selecionadas: na última, sem apagar nada.
    const duas = comSelecao(tabela("a"), (doc) => {
      const celulas: number[] = [];
      doc.descendants((n, p) => void (n.type.name === "tableCell" && celulas.push(p)));
      return CellSelection.create(doc, celulas[0], celulas[1]);
    });
    expect(JSON.stringify(usar(duas))).toContain("b “A memória");

    expect(usar(estado([par("Na nota |")]), LONGO, apa, true)).toHaveLength(1);
  });

  it("onde a citação não cabe (a palavra do glossário), num parágrafo depois do bloco", () => {
    const blocos = usar(estado([{ tipo: "glossario", termos: [{ termo: [{ texto: "Mem|ória" }], definicao: [] }] }]));
    expect(blocos.map((b) => b.tipo)).toEqual(["glossario", "paragrafo"]);
    expect(blocos[0]).toMatchObject({ termos: [{ termo: [{ texto: "Memória" }] }] });
  });
});

it("diz antes onde o trecho vai cair", () => {
  const e = estado([par("Antes| daqui."), par("Depois.")]);
  expect(comoEntraria(e, CURTO.texto, abnt)?.lugar).toEqual({ pos: 6, naFrase: true });
  expect(comoEntraria(e, LONGO.texto, apa)?.lugar).toEqual({ pos: 14, naFrase: false });
  expect(comoEntraria(e, [{ texto: " " }], apa)).toBeNull();
});

describe("no texto", () => {
  const transcrito = (blocos: Bloco[]) => transcritoDeCadaObra(NoPM.fromJSON(esquema, editorDosBlocos(blocos)));
  it("acha o trecho que acabou de entrar, curto ou longo, e só na obra dele", () => {
    for (const t of [CURTO, LONGO, { ...CURTO, texto: [{ texto: "Quem diz “basta” não volta." }] }, { ...CURTO, original: "Freud, 1915" }]) {
      const ja = transcrito(usar(estado([par("Diz |que sim.")]), t, apa));
      const texto = t.texto.map((x) => x.texto).join("");
      expect(jaEstaNoTexto(ja, "cndh", texto)).toBe(true);
      expect(jaEstaNoTexto(ja, "outra", texto)).toBe(false);
      expect(jaEstaNoTexto(ja, "cndh", `${texto} E mais isto.`)).toBe(false);
    }
  });
  it("numa nota de rodapé também", () => {
    const ja = transcrito([{ tipo: "paragrafo", trechos: [{ texto: "x" }, { nota: { trechos: [{ texto: "Ver “a memória”, em " }, { citacao: cit("cndh") }] } }] }]);
    expect(jaEstaNoTexto(ja, "cndh", "A memória.")).toBe(true);
  });
  it("as mesmas palavras sem aspas não são o trecho", () => {
    expect(jaEstaNoTexto(transcrito([par("A memória é a condição §")]), "outra", CURTO.texto[0].texto)).toBe(false);
  });
});

it("a obra do cursor é a da citação encostada", () => {
  expect(obraNoCursor(estado([par("Diz §| e")]))).toBe("outra");
  expect(obraNoCursor(estado([par("Diz |§ e")]))).toBe("outra");
  expect(obraNoCursor(estado([par("D|iz § e")]))).toBeNull();
});
