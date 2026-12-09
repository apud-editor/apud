// @vitest-environment jsdom
// Etapa 16d: a orientação cinza das seções vazias, e "Inserir aqui" e "Substituir o conteúdo" de um esqueleto.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { Node as NoPM } from "@tiptap/pm/model";
import { getSchema } from "@tiptap/core";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { blocosDoEsqueleto, lerEsqueleto } from "../esqueletos/esqueleto";
import { dicasDasSecoes, inserirEsqueleto, temListaDeReferencias, textoSemNada } from "./dica-da-secao";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

const texto = (t: string) => [{ texto: t }];
const titulo = (nivel: 1 | 2 | 3, t: string, dica?: string): Bloco => ({ tipo: "titulo", nivel, trechos: texto(t), ...(dica ? { dica } : {}) });
const paragrafo = (t = ""): Bloco => ({ tipo: "paragrafo", trechos: t ? texto(t) : [] });

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const doc = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));

const ESQUELETO = (() => {
  const r = lerEsqueleto("esqueleto: Teste\n# Introdução\n> Apresente o tema.\n## Objetivos\n> Diga o que quer mostrar.\n# Considerações finais\n> Feche o texto.\n@referências\n");
  if (!r.ok) throw new Error(r.erros.join(" "));
  return r.esqueleto;
})();

describe("onde a orientação aparece", () => {
  it("no primeiro parágrafo vazio de cada seção vazia que tem orientação", () => {
    const d = doc([titulo(1, "Introdução", "Apresente."), paragrafo(), paragrafo(), titulo(1, "Método", "Conte."), paragrafo()]);
    const dicas = dicasDasSecoes(d);
    expect(dicas.map((x) => x.dica)).toEqual(["Apresente.", "Conte."]);
    // A primeira vai no parágrafo logo depois do título, e não no segundo parágrafo vazio.
    expect(d.nodeAt(dicas[0].pos)?.type.name).toBe("paragraph");
    expect(dicas[0].pos).toBe(d.child(0).nodeSize);
  });

  it("some quando a seção tem texto, e volta quando o texto sai", () => {
    expect(dicasDasSecoes(doc([titulo(1, "Introdução", "Apresente."), paragrafo("Já escrevi.")]))).toEqual([]);
    expect(dicasDasSecoes(doc([titulo(1, "Introdução", "Apresente."), paragrafo(), paragrafo("Escrevi no segundo.")]))).toEqual([]);
    expect(dicasDasSecoes(doc([titulo(1, "Introdução", "Apresente."), { tipo: "lista", sequencia: false, itens: [{ trechos: texto("um") }] }]))).toEqual([]);
    expect(dicasDasSecoes(doc([titulo(1, "Introdução", "Apresente."), paragrafo()]))).toHaveLength(1);
  });

  it("um título sem orientação, ou logo seguido de outro título, não mostra nada; a lista de referências fecha a seção", () => {
    expect(dicasDasSecoes(doc([titulo(1, "Introdução"), paragrafo()]))).toEqual([]);
    expect(dicasDasSecoes(doc([titulo(1, "Método", "Conte."), titulo(2, "Participantes", "Quem."), paragrafo()])).map((x) => x.dica)).toEqual(["Quem."]);
    expect(dicasDasSecoes(doc([titulo(1, "Finais", "Feche."), paragrafo(), { tipo: "referencias" }])).map((x) => x.dica)).toEqual(["Feche."]);
  });

  it("a orientação vai e volta pelo documento (e uma frase em branco não vai para o arquivo)", () => {
    const blocos = [titulo(1, "Introdução", "Apresente o caso."), paragrafo()];
    expect(blocosDoEditor(editorDosBlocos(blocos))).toEqual(blocos);
    const json = editorDosBlocos(blocos);
    json.content![0].attrs!.dica = "   ";
    expect(blocosDoEditor(json)[0]).toEqual(titulo(1, "Introdução"));
  });
});

describe("no editor", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());
  const criar = (blocos: Bloco[]) => (editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) }));
  const dicasNaTela = () => Array.from(editor.view.dom.querySelectorAll(".dica-da-secao")).map((e) => e.getAttribute("data-placeholder"));

  it("a orientação aparece em cinza no parágrafo vazio, some quando a pessoa escreve e volta quando ela apaga", () => {
    criar([titulo(1, "Introdução", "Apresente o tema."), paragrafo(), titulo(1, "Método", "Conte como foi."), paragrafo()]);
    expect(dicasNaTela()).toEqual(["Apresente o tema.", "Conte como foi."]);
    // O cursor no primeiro parágrafo vazio: a mesma frase (e não o “Escreva aqui…”).
    editor.commands.setTextSelection(editor.state.doc.child(0).nodeSize + 1);
    expect(editor.view.dom.querySelector(".dica-da-secao")?.getAttribute("data-placeholder")).toBe("Apresente o tema.");
    editor.commands.insertContent("Comecei a escrever.");
    expect(dicasNaTela()).toEqual(["Conte como foi."]);
    editor.commands.undo();
    expect(dicasNaTela()).toEqual(["Apresente o tema.", "Conte como foi."]);
  });

  it("a orientação não faz parte do texto: o que o editor entrega ao arquivo não tem a frase nos parágrafos", () => {
    criar([titulo(1, "Introdução", "Apresente o tema."), paragrafo()]);
    expect(editor.getText()).not.toContain("Apresente o tema.");
    expect(blocosDoEditor(editor.getJSON())).toEqual([titulo(1, "Introdução", "Apresente o tema."), paragrafo()]);
  });

  it("“Inserir aqui” num parágrafo vazio entra no lugar dele, com o cursor no primeiro parágrafo vazio de baixo do primeiro título", () => {
    criar([paragrafo("Antes."), paragrafo(), paragrafo("Depois.")]);
    editor.commands.setTextSelection(editor.state.doc.child(0).nodeSize + 1);
    editor.view.dispatch(inserirEsqueleto(editor.state, blocosDoEsqueleto(ESQUELETO), "aqui"));
    const tipos = blocosDoEditor(editor.getJSON()).map((b) => (b.tipo === "titulo" ? `t${b.nivel}:${b.trechos.map((t) => ("texto" in t ? t.texto : "")).join("")}` : b.tipo));
    expect(tipos).toEqual(["paragrafo", "t1:Introdução", "paragrafo", "t2:Objetivos", "paragrafo", "t1:Considerações finais", "paragrafo", "referencias", "paragrafo", "paragrafo"]);
    // O cursor fica na seção da Introdução, pronto para escrever.
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
    expect(editor.state.selection.$from.nodeBefore).toBeNull();
    const antes = editor.state.doc.resolve(editor.state.selection.from - 1).nodeBefore;
    expect(antes?.type.name).toBe("heading");
    expect(antes?.textContent).toBe("Introdução");
  });

  it("“Inserir aqui” no meio de um parágrafo com texto não o parte: o esqueleto entra logo depois dele", () => {
    criar([paragrafo("Um parágrafo inteiro."), paragrafo("Outro.")]);
    editor.commands.setTextSelection(8);
    editor.view.dispatch(inserirEsqueleto(editor.state, blocosDoEsqueleto(ESQUELETO), "aqui"));
    const blocos = blocosDoEditor(editor.getJSON());
    expect(blocos[0]).toEqual(paragrafo("Um parágrafo inteiro."));
    expect(blocos[1].tipo).toBe("titulo");
    expect(blocos.at(-1)).toEqual(paragrafo("Outro."));
  });

  it("se o texto já tem a lista de referências, a do esqueleto não entra (um trabalho tem uma lista só)", () => {
    criar([paragrafo("Texto."), { tipo: "referencias" }]);
    expect(temListaDeReferencias(editor.state.doc)).toBe(true);
    editor.commands.setTextSelection(3);
    editor.view.dispatch(inserirEsqueleto(editor.state, blocosDoEsqueleto(ESQUELETO, { semReferencias: temListaDeReferencias(editor.state.doc) }), "aqui"));
    expect(blocosDoEditor(editor.getJSON()).filter((b) => b.tipo === "referencias")).toHaveLength(1);
  });

  it("“Substituir o conteúdo” troca o texto todo, numa transação só: o Ctrl+Z traz o texto de volta", () => {
    const antes: Bloco[] = [titulo(1, "Meu título"), paragrafo("Um texto que eu já tinha."), paragrafo("Mais texto.")];
    criar(antes);
    expect(textoSemNada(editor.state.doc)).toBe(false);
    editor.view.dispatch(inserirEsqueleto(editor.state, blocosDoEsqueleto(ESQUELETO), "substituir"));
    const depois = blocosDoEditor(editor.getJSON());
    expect(depois.map((b) => b.tipo)).toEqual(["titulo", "paragrafo", "titulo", "paragrafo", "titulo", "paragrafo", "referencias", "paragrafo"]);
    expect(JSON.stringify(depois)).not.toContain("Um texto que eu já tinha");
    editor.commands.undo();
    expect(blocosDoEditor(editor.getJSON())).toEqual(antes);
    editor.commands.redo();
    expect(blocosDoEditor(editor.getJSON())).toEqual(depois);
  });

  it("um texto só de parágrafos vazios não tem nada a perder", () => {
    criar([paragrafo(), paragrafo()]);
    expect(textoSemNada(editor.state.doc)).toBe(true);
  });
});
