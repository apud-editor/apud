// @vitest-environment jsdom
// Etapa 3g: as partes do trabalho no editor. Os blocos novos vão e voltam sem
// perder nada, a referência cruzada mostra o número do PDF, os identificadores
// não se repetem depois de colar, e o Enter funciona no glossário.

import { describe, expect, it } from "vitest";
import { Editor, getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { buscarBlocos } from "./blocos";
import { desfazer } from "./historico-unico";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { enterNoGlossario, identificadoresUnicos, novoIdDeIlustracao } from "./partes";
import { TextosDosAlvos } from "./alvos-no-editor";
import { dentroDeParteNoEditor, titulosDoEditor, TitulosDoTrabalho, tirarNumerosEscritos } from "./titulos";
import { blocosDoEditor, editorDosBlocos, NO_DA_PALAVRA_DO_TERMO, NO_DA_DEFINICAO } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { carregarNorma } from "../../scripts/prova-lib";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const doc = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));
const t = (texto: string) => [{ texto }];
const abnt = carregarNorma("abnt.txt").modelo;
/** O texto da referência de cada alvo com código, como o editor o mostra. */
const textosDasReferencias = (d: NoPM, modelo: typeof abnt) => {
  const titulos = new TitulosDoTrabalho();
  titulos.mudar(modelo, "tcc");
  return new Map([...new TextosDosAlvos().ler(d, titulos)].map(([id, a]) => [id, a.texto]));
};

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

describe("o código de um título apontado (R23)", () => {
  const titulo = (texto: string, id?: string): Bloco => ({ tipo: "titulo", nivel: 1, ...(id ? { id } : {}), trechos: t(texto) });
  const ver = (alvo: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo } }] });
  const estado = (blocos: Bloco[]) => EditorState.create({ doc: doc(blocos), schema: esquema });
  const ids = (e: EditorState) => blocosDoEditor(e.doc.toJSON()).map((b) => ("id" in b ? b.id : undefined));
  /** Faz a mudança e o acerto que o editor faz logo depois. */
  const mudar = (e: EditorState, f: (tr: EditorState["tr"]) => EditorState["tr"]) => {
    const tr = f(e.tr);
    const depois = e.apply(tr);
    const certo = identificadoresUnicos([tr], depois);
    return certo ? depois.apply(certo) : depois;
  };

  it("Enter no meio: o pedaço de cima fica com o código; no começo, o título, que desce, continua com ele", () => {
    const e = estado([titulo("Método e campo", "sec-a"), ver("sec-a")]);
    expect(ids(mudar(e, (tr) => tr.split(7)))).toEqual(["sec-a", undefined, undefined]);
    expect(ids(mudar(e, (tr) => tr.split(1)))).toEqual([undefined, "sec-a", undefined]);
  });

  it("copiar e colar: o de sempre fica com o código, também quando a cópia entra antes dele", () => {
    const e = estado([titulo("Método", "sec-a"), ver("sec-a")]);
    const copia = NoPM.fromJSON(esquema, e.doc.child(0).toJSON());
    expect(ids(mudar(e, (tr) => tr.insert(e.doc.content.size, copia).setMeta("paste", true)))).toEqual(["sec-a", undefined, undefined]);
    expect(ids(mudar(e, (tr) => tr.insert(0, copia).setMeta("paste", true)))).toEqual([undefined, "sec-a", undefined]);
  });

  it("mudar o nível do título ou passá-lo a apêndice mantém o código; passá-lo a parágrafo e dar Ctrl+Z o devolve", () => {
    const abrir = () => {
      const ed = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([titulo("Método", "sec-a"), ver("sec-a")]) });
      ed.commands.setTextSelection(2);
      return ed;
    };
    const daBarra = (nome: string) => buscarBlocos(nome).find((b) => b.rotulo === nome)!;
    const primeiro = (ed: Editor) => blocosDoEditor(ed.getJSON())[0] as { tipo: string; nivel?: number; id?: string };
    const mudancas: [string, (ed: Editor) => unknown, Partial<ReturnType<typeof primeiro>>][] = [
      ["o atalho do Título 2", (ed) => ed.commands.transformarBloco("titulo2"), { tipo: "titulo", nivel: 2 }],
      ["a barra", (ed) => daBarra("Título 3").aplicar(ed.chain()).run(), { tipo: "titulo", nivel: 3 }],
      ["o apêndice da barra", (ed) => daBarra("Apêndice").aplicar(ed.chain()).run(), { tipo: "apendice" }],
    ];
    for (const [nome, mudar, vira] of mudancas) {
      const ed = abrir();
      mudar(ed);
      expect([nome, primeiro(ed)]).toEqual([nome, expect.objectContaining({ ...vira, id: "sec-a" })]);
      ed.destroy();
    }
    const ed = abrir();
    ed.commands.transformarBloco("texto");
    expect(primeiro(ed).tipo).toBe("paragrafo");
    desfazer(ed.view);
    expect(primeiro(ed)).toMatchObject({ tipo: "titulo", nivel: 1, id: "sec-a" });
    ed.destroy();
  });

  it("colar em outro trabalho: o título que ninguém aponta chega sem o código; o que veio com a referência dele o mantém", () => {
    const e = estado([{ tipo: "paragrafo", trechos: t("Outro") }]);
    const colar = (blocos: Bloco[]) => ids(mudar(e, (tr) => tr.insert(e.doc.content.size, doc(blocos).content).setMeta("paste", true)));
    expect(colar([titulo("Método", "sec-a")])).toEqual([undefined, undefined]);
    expect(colar([titulo("Método", "sec-a"), ver("sec-a")])).toEqual([undefined, "sec-a", undefined]);
  });

  it("mover o capítulo (tirar daqui e pôr ali) não mexe no código, e o número de todas as referências acompanha", () => {
    const e = estado([titulo("Um", "sec-1"), titulo("Dois", "sec-2"), titulo("Três", "sec-3"), ver("sec-2")]);
    const leitor = (x: EditorState) => [...textosDasReferencias(x.doc, abnt).values()];
    expect(leitor(e)).toEqual(["seção 1", "seção 2", "seção 3"]);
    const dois = e.doc.child(1);
    const de = e.doc.child(0).nodeSize;
    const depois = mudar(e, (tr) => tr.delete(de, de + dois.nodeSize).insert(tr.doc.content.size, dois));
    expect(ids(depois)).toEqual(["sec-1", "sec-3", undefined, "sec-2"]);
    expect(Object.fromEntries(textosDasReferencias(depois.doc, abnt))).toEqual({ "sec-1": "seção 1", "sec-3": "seção 2", "sec-2": "seção 3" });
  });

  it("escrever num parágrafo não refaz a conta: num trabalho grande, a letra não espera por ela", () => {
    const e = estado([titulo("Um", "sec-1"), { tipo: "paragrafo", trechos: t("texto") }, titulo("Dois", "sec-2")]);
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(abnt, "tcc");
    const textos = new TextosDosAlvos();
    const antes = textos.ler(e.doc, titulos);
    const escrito = e.apply(e.tr.insertText("mais ", e.doc.child(0).nodeSize + 1));
    expect(textos.ler(escrito.doc, titulos)).toBe(antes);
    const noTitulo = escrito.apply(escrito.tr.insertText("x", 1));
    expect(textos.ler(noTitulo.doc, titulos)).not.toBe(antes);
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
    expect(dentroDeParteNoEditor(d)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined, { tipo: "apendice", letra: "A" }, undefined]);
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
