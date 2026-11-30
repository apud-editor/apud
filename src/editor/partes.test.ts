// Etapa 3g: as partes do trabalho no editor. Os blocos novos vão e voltam sem
// perder nada, a referência cruzada mostra o número do PDF, os identificadores
// não se repetem depois de colar, e o Enter funciona no glossário.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { enterNoGlossario, identificadoresUnicos, novoIdDeIlustracao, textosDasReferencias } from "./partes";
import { dentroDeParteNoEditor, titulosDoEditor, tirarNumerosEscritos } from "./titulos";
import { blocosDoEditor, editorDosBlocos, NO_DA_PALAVRA_DO_TERMO, NO_DA_DEFINICAO } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { carregarNorma } from "../../scripts/prova-lib";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const doc = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));
const t = (texto: string) => [{ texto }];
const abnt = carregarNorma("abnt.txt").modelo;

const BLOCOS: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "tab" } }, { texto: "." }] },
  { tipo: "figura", id: "fig", imagem: "x", titulo: t("Fluxo"), fonte: [] },
  { tipo: "tabela", id: "tab", linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t("Dados"), fonte: [] },
  { tipo: "referencias", excecoes: { "página nova": "não" } },
  {
    tipo: "glossario",
    termos: [
      { termo: [{ texto: "CAPS", marcas: ["negrito"] }], definicao: [{ texto: "Centro de Atenção Psicossocial " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "brasil2001" }] } }] },
      { termo: t("Vínculo"), definicao: t("confiança.") },
    ],
    excecoes: { "página nova": "não" },
  },
  { tipo: "apendice", trechos: t("Questionário"), excecoes: { "página nova": "não" } },
  { tipo: "titulo", nivel: 1, trechos: t("1 Perguntas") },
  { tipo: "anexo", trechos: t("Termo") },
];

describe("os blocos da 3g no editor", () => {
  it("vão e voltam iguais: apêndice, anexo, glossário, referência cruzada, identificadores e o “só este” das referências", () => {
    expect(blocosDoEditor(doc(BLOCOS).toJSON())).toEqual(BLOCOS);
  });

  it("glossário sem termos abre com um em branco, e o termo em branco não vai para o arquivo", () => {
    const d = doc([{ tipo: "glossario", termos: [] }]);
    expect(d.firstChild!.childCount).toBe(1);
    expect(blocosDoEditor(d.toJSON())).toEqual([{ tipo: "glossario", termos: [] }]);
  });

  it("figura sem identificador (arquivo antigo) continua sem: abrir não muda o trabalho", () => {
    const b: Bloco = { tipo: "figura", imagem: "x", titulo: [], fonte: [] };
    expect(blocosDoEditor(doc([b]).toJSON())).toEqual([b]);
  });

  it("um identificador estragado não vai para o arquivo", () => {
    const json = editorDosBlocos([BLOCOS[1]]);
    json.content![0].attrs!.id = "com espaço";
    expect(blocosDoEditor(NoPM.fromJSON(esquema, json).toJSON())[0]).not.toHaveProperty("id");
  });
});

describe("o texto da referência cruzada", () => {
  it("é o mesmo número do PDF, e muda com a norma", () => {
    expect([...textosDasReferencias(doc(BLOCOS), abnt)]).toEqual([
      ["fig", "Figura 1"],
      ["tab", "Tabela 1"],
    ]);
    const quadro: Bloco = { tipo: "figura", id: "q", especie: "quadro", imagem: "x", titulo: [], fonte: [] };
    expect(textosDasReferencias(doc([BLOCOS[1], quadro]), carregarNorma("apa.txt").modelo).get("q")).toBe("Figura 2");
    expect(textosDasReferencias(doc([BLOCOS[1], quadro]), abnt).get("q")).toBe("Quadro 1");
  });
});

describe("o texto da referência cruzada, com a numeração por capítulo (3k-1a)", () => {
  const porCapitulo = carregarNorma("abnt.txt", { "Ilustrações › numeração": "por capítulo" }).modelo;
  const fig = (id: string): Bloco => ({ tipo: "figura", id, imagem: "x", titulo: t(id), fonte: [] });
  const tab = (id: string): Bloco => ({ tipo: "tabela", id, linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t(id), fonte: [] });
  it("é o mesmo número do PDF: capítulo e apêndice entram na conta, o título vazio não", () => {
    const blocos: Bloco[] = [
      { tipo: "titulo", nivel: 1, trechos: t("Introdução") },
      fig("a"),
      { tipo: "titulo", nivel: 1, trechos: [] },
      tab("b"),
      { tipo: "titulo", nivel: 1, trechos: t("Método") },
      fig("c"),
      { tipo: "referencias" },
      { tipo: "apendice", trechos: t("Roteiro") },
      tab("d"),
    ];
    expect([...textosDasReferencias(doc(blocos), porCapitulo)]).toEqual([
      ["a", "Figura 1.1"],
      ["b", "Tabela 1.1"],
      ["c", "Figura 2.1"],
      ["d", "Tabela A.1"],
    ]);
    // Na sequência (o padrão), o mesmo texto conta do começo ao fim.
    expect([...textosDasReferencias(doc(blocos), abnt)].map(([, x]) => x)).toEqual(["Figura 1", "Tabela 1", "Figura 2", "Tabela 2"]);
  });
});

describe("identificadores que não se repetem", () => {
  const estado = (blocos: Bloco[]) => EditorState.create({ doc: doc(blocos), schema: esquema });

  it("copiar e colar uma figura: a original fica com o dela e a cópia ganha outro", () => {
    const e = estado([BLOCOS[1], { tipo: "paragrafo", trechos: [] }]);
    const figura = e.doc.firstChild!;
    const fim = e.doc.content.size;
    // A cópia colada no fim (o mesmo nó, com o mesmo identificador).
    const tr = e.tr.insert(fim, NoPM.fromJSON(esquema, figura.toJSON()));
    const depois = e.apply(tr);
    const corrigido = identificadoresUnicos([tr], depois);
    expect(corrigido).not.toBeNull();
    const final = depois.apply(corrigido!);
    const ids: string[] = [];
    final.doc.forEach((n) => n.type.name === "figura" && ids.push(n.attrs.id));
    expect(ids[0]).toBe("fig");
    expect(ids[1]).toMatch(/^il-[a-z0-9]{8}$/);
  });

  it("sem repetição, nada muda", () => {
    const e = estado(BLOCOS);
    const tr = e.tr.insertText("x", 1);
    expect(identificadoresUnicos([tr], e.apply(tr))).toBeNull();
    expect(novoIdDeIlustracao()).not.toBe(novoIdDeIlustracao());
  });
});

describe("Enter no glossário", () => {
  it("no termo, vai para a definição; na definição, começa um termo novo embaixo", () => {
    let e = EditorState.create({ doc: doc([{ tipo: "glossario", termos: [{ termo: t("CAPS"), definicao: t("Centro") }] }]), schema: esquema });
    // Glossário (0) › termo (1) › palavra (2): o texto começa em 3.
    e = e.apply(e.tr.setSelection(TextSelection.create(e.doc, 4)));
    e = e.apply(enterNoGlossario(e)!);
    expect(e.selection.$from.parent.type.name).toBe(NO_DA_DEFINICAO);
    e = e.apply(enterNoGlossario(e)!);
    expect(e.selection.$from.parent.type.name).toBe(NO_DA_PALAVRA_DO_TERMO);
    expect(e.doc.firstChild!.childCount).toBe(2);
    expect(enterNoGlossario(EditorState.create({ doc: doc([{ tipo: "paragrafo", trechos: t("a") }]), schema: esquema }))).toBeNull();
  });
});

describe("títulos dentro de um apêndice", () => {
  it("ficam sem número automático e com o número escrito à mão", () => {
    const d = doc([{ tipo: "titulo", nivel: 1, trechos: t("1 Introdução") }, ...BLOCOS]);
    expect(dentroDeParteNoEditor(d)).toEqual([false, false, false, false, false, false, false, true, false]);
    expect(titulosDoEditor(d, abnt, "tcc").map((x) => x.forma)).toEqual([
      { paginaNova: true, maiusculas: true, numero: "1" },
      { paginaNova: false, maiusculas: true },
    ]);
    const e = EditorState.create({ doc: d, schema: esquema });
    const tr = tirarNumerosEscritos(e, abnt)!;
    const blocos = blocosDoEditor(e.apply(tr).doc.toJSON());
    expect(blocos[0]).toEqual({ tipo: "titulo", nivel: 1, trechos: t("Introdução") });
    expect(blocos[7]).toEqual({ tipo: "titulo", nivel: 1, trechos: t("1 Perguntas") });
  });
});
