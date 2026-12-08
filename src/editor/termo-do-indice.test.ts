// Marcar um termo do índice remissivo no texto (3n-4c-2): as contas puras de pôr, trocar e tirar a marca.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { marcarTermo, tirarTermo, trechoDoTermo, type DadosDoTermo } from "./termo-do-indice";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const abrir = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const volta = (e: EditorState) => blocosDoEditor(e.doc.toJSON());
const paragrafo = (...trechos: Bloco extends infer B ? (B extends { trechos: infer T } ? T : never) : never): Bloco => ({ tipo: "paragrafo", trechos });

/** A seleção do texto `trecho` dentro do primeiro parágrafo (ou o cursor, se `ate` não vier). */
function selecionar(e: EditorState, de: number, ate = de) {
  return e.apply(e.tr.setSelection(TextSelection.create(e.doc, de, ate)));
}
/** A posição (no documento) do `i`-ésimo caractere do primeiro bloco. */
const pos = (i: number) => 1 + i;
const NOVO: DadosDoTermo = { forma: "", sub: "", tipo: "assunto" };

describe("o trecho que a marca cobre", () => {
  const texto = "A transferência aparece cedo.";
  const base = () => abrir([paragrafo({ texto })]);

  it("com seleção, é o que está selecionado, sem os espaços das pontas", () => {
    const r = trechoDoTermo(selecionar(base(), pos(1), pos(15)));
    expect(r).toMatchObject({ ok: true, trecho: { texto: "transferência", jaMarcado: false } });
    if (r.ok) expect(r.trecho.to - r.trecho.from).toBe(13);
  });

  it("sem seleção, é a palavra do cursor", () => {
    const r = trechoDoTermo(selecionar(base(), pos(6)));
    expect(r).toMatchObject({ ok: true, trecho: { texto: "transferência" } });
    // No fim da palavra também.
    expect(trechoDoTermo(selecionar(base(), pos(14)))).toMatchObject({ ok: true, trecho: { texto: "transferência" } });
  });

  it("o cursor num espaço sem palavra não tem trecho", () => {
    const e = abrir([paragrafo({ texto: "a  b" })]);
    expect(trechoDoTermo(selecionar(e, pos(2)))).toMatchObject({ ok: false });
  });

  it("uma seleção que atravessa dois parágrafos diz o motivo", () => {
    const e = abrir([paragrafo({ texto: "Um" }), paragrafo({ texto: "Dois" })]);
    const r = trechoDoTermo(selecionar(e, 1, 7));
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.motivo).toMatch(/parágrafo só/);
  });

  it("onde a marca já está, o cursor acha o trecho inteiro e os dados dela", () => {
    const e = abrir([paragrafo({ texto: "Em " }, { texto: "Freud", indice: { forma: "Freud, Sigmund", tipo: "nome", sub: "obra" } }, { texto: " vimos." })]);
    const r = trechoDoTermo(selecionar(e, pos(5)));
    expect(r).toMatchObject({ ok: true, trecho: { texto: "Freud", jaMarcado: true, dados: { forma: "Freud, Sigmund", sub: "obra", tipo: "nome" } } });
  });
});

describe("marcar, trocar e tirar", () => {
  const base = () => abrir([paragrafo({ texto: "A transferência aparece." })]);
  const trecho = (e: EditorState) => {
    const r = trechoDoTermo(e);
    if (!r.ok) throw new Error(r.motivo);
    return r.trecho;
  };

  it("marca o trecho com a forma, o subcabeçalho e o tipo, e o arquivo guarda isso", () => {
    let e = selecionar(base(), pos(2), pos(15));
    const t = trecho(e);
    e = e.apply(marcarTermo(e, t, { forma: "Transferência", sub: "e contratransferência", tipo: "assunto" })!);
    expect(volta(e)).toEqual([paragrafo({ texto: "A " }, { texto: "transferência", indice: { forma: "Transferência", sub: "e contratransferência" } }, { texto: " aparece." })]);
  });

  it("sem forma nem subcabeçalho, a marca vai sem eles (o termo é o próprio texto)", () => {
    let e = selecionar(base(), pos(6));
    e = e.apply(marcarTermo(e, trecho(e), NOVO)!);
    expect(volta(e)[0]).toEqual(paragrafo({ texto: "A " }, { texto: "transferência", indice: {} }, { texto: " aparece." }));
  });

  it("o tipo nome vai como tipo", () => {
    let e = selecionar(base(), pos(6));
    e = e.apply(marcarTermo(e, trecho(e), { forma: "Freud, Sigmund", sub: "", tipo: "nome" })!);
    expect(JSON.stringify(volta(e))).toContain('"tipo":"nome"');
  });

  it("trocar a marca troca os dados, sem deixar a marca velha", () => {
    let e = selecionar(base(), pos(6));
    e = e.apply(marcarTermo(e, trecho(e), { forma: "A", sub: "", tipo: "assunto" })!);
    e = selecionar(e, pos(6));
    const t = trecho(e);
    expect(t.jaMarcado).toBe(true);
    e = e.apply(marcarTermo(e, t, { forma: "B", sub: "", tipo: "assunto" })!);
    expect(volta(e)[0]).toEqual(paragrafo({ texto: "A " }, { texto: "transferência", indice: { forma: "B" } }, { texto: " aparece." }));
  });

  it("tirar a marca devolve o texto como era", () => {
    let e = selecionar(base(), pos(6));
    e = e.apply(marcarTermo(e, trecho(e), NOVO)!);
    e = selecionar(e, pos(6));
    e = e.apply(tirarTermo(e, trecho(e))!);
    expect(volta(e)).toEqual([paragrafo({ texto: "A transferência aparece." })]);
  });

  it("a marca convive com o negrito e o itálico", () => {
    let e = abrir([paragrafo({ texto: "contra", marcas: ["italico"] }, { texto: "transferência" })]);
    e = selecionar(e, pos(0), pos(19));
    e = e.apply(marcarTermo(e, trecho(e), { forma: "Transferência", sub: "contra", tipo: "assunto" })!);
    expect(volta(e)[0]).toEqual(
      paragrafo({ texto: "contra", marcas: ["italico"], indice: { forma: "Transferência", sub: "contra" } }, { texto: "transferência", indice: { forma: "Transferência", sub: "contra" } }),
    );
  });
});

describe("onde a marca não vale", () => {
  it("no termo do glossário (o arquivo recusaria a marca ali)", () => {
    const e = abrir([{ tipo: "glossario", termos: [{ termo: [{ texto: "Pulsão" }], definicao: [{ texto: "Uma força." }] }] }]);
    let achada = -1;
    e.doc.descendants((no, p) => {
      if (no.type.name === "palavraDoTermo") achada = p + 1;
    });
    const r = trechoDoTermo(selecionar(e, achada + 2));
    expect(r.ok).toBe(false);
  });

  it("na definição do glossário vale (o arquivo aceita)", () => {
    const e = abrir([{ tipo: "glossario", termos: [{ termo: [{ texto: "Pulsão" }], definicao: [{ texto: "Uma força." }] }] }]);
    let achada = -1;
    e.doc.descendants((no, p) => {
      if (no.type.name === "definicaoDoTermo") achada = p + 1;
    });
    expect(trechoDoTermo(selecionar(e, achada + 2)).ok).toBe(true);
  });

  it("na epígrafe do texto", () => {
    const e = abrir([{ tipo: "epigrafe", paragrafos: [[{ texto: "A clínica começa pela escuta." }]], autoria: "Autora" }]);
    expect(trechoDoTermo(selecionar(e, 4)).ok).toBe(false);
  });

  it("marcar fora do lugar certo não gera transação", () => {
    const e = abrir([{ tipo: "epigrafe", paragrafos: [[{ texto: "A clínica começa pela escuta." }]], autoria: "Autora" }]);
    expect(marcarTermo(e, { from: 3, to: 8 }, NOVO)).toBeNull();
  });
});
