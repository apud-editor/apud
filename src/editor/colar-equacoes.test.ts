// @vitest-environment jsdom
// Colar equações de fora (R27b): no texto, na legenda, na nota e no resumo. Onde só cabe uma linha, a equação entra na frase, e
// nunca some; e o que se escreve depois de colar não apaga a equação que chegou.

import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Conferencia } from "../trazer/texto/tradutor";
import { campoParaParagrafos, paragrafosParaCampo } from "./campo";
import { extensoesDoCampo } from "./CampoDeParagrafos";
import { colarNoEditor } from "./colar";
import { colarNoCampo } from "./colar-no-campo";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "./extensoes";
import { campoParaNota, notaParaCampo } from "./notas";

const FIM_COM_EQUACAO = '<p>Vale</p><p><math display="block"><mi>x</mi><mo>=</mo><mn>1</mn></math></p>';
const NA_FRASE = "<p>o valor de <math><mi>k</mi></math> medido</p>";
const DO_WORD = readFileSync(`${process.cwd()}/testes/colar/word-equacoes.html`, "utf8");

let editor: Editor;
afterEach(() => editor?.destroy());
const novo = (...blocos: Bloco[]) => (editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) }));
const p = (texto?: string): Bloco => ({ tipo: "paragrafo", trechos: texto ? [{ texto }] : [] });
const eq = (formula: string): Bloco => ({ tipo: "equacao", formula, numeracao: "nenhuma" });
const blocos = () => blocosDoEditor(editor.getJSON());
const colar = async (html: string, texto = "TEXTO SIMPLES") => {
  let conferencia: Conferencia | undefined;
  await colarNoEditor(editor, { html, texto, soTexto: false }, { aoColar: () => (c) => (conferencia = c) }).pronto;
  return conferencia;
};
const lugarDe = (tipo: string): number => {
  let onde = -1;
  editor.state.doc.descendants((no, pos) => void (onde < 0 && no.type.name === tipo && (onde = pos)));
  return onde;
};

describe("no texto", () => {
  it("se o colado termina numa equação, o que se escreve vai depois dela, e não no lugar dela", async () => {
    novo(p());
    await colar(FIM_COM_EQUACAO);
    editor.view.dispatch(editor.state.tr.insertText("Depois."));
    expect(blocos()).toEqual([p("Vale"), eq("x=1"), p("Depois.")]);
  });

  it("no meio de um parágrafo, a equação o parte, e o cursor fica no resto", async () => {
    novo(p("Antes. Resto."));
    editor.commands.setTextSelection(8);
    await colar(FIM_COM_EQUACAO);
    editor.view.dispatch(editor.state.tr.insertText("Mais. "));
    expect(blocos()).toEqual([p("Antes. Vale"), eq("x=1"), p("Mais. Resto.")]);
  });

  it("com uma equação selecionada, o que se cola entra com as equações dele, no lugar dela", async () => {
    novo(p("Um."), eq("a"), p("Dois."));
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, lugarDe("equacao"))));
    await colar(`<p>Novo.</p>${FIM_COM_EQUACAO}`);
    expect(blocos()).toEqual([p("Um."), p("Novo."), p("Vale"), eq("x=1"), p("Dois.")]);
  });
});

describe("onde só cabe uma linha", () => {
  it("na legenda, a fórmula entra na frase", async () => {
    novo({ tipo: "figura", imagem: "", titulo: [{ texto: "Mapa e " }], fonte: [] } as Bloco);
    let fim = 0;
    editor.state.doc.descendants((no, pos) => void (no.isText && no.text === "Mapa e " && (fim = pos + no.nodeSize)));
    editor.commands.setTextSelection(fim);
    await colar(NA_FRASE);
    expect(blocos()[0]).toMatchObject({ titulo: [{ texto: "Mapa e o valor de " }, { formula: "k" }, { texto: " medido" }] });
  });

  it("na célula de uma tabela também, e a que veio em linha própria", async () => {
    novo({ tipo: "tabela", linhas: [[[{ texto: "a" }], []]], cabecalho: 0, titulo: [], fonte: [] } as Bloco);
    let vazia = 0;
    editor.state.doc.descendants((no, pos) => void (/cell/i.test(no.type.name) && !no.textContent && (vazia = pos)));
    editor.commands.setTextSelection(vazia + 2);
    await colar(FIM_COM_EQUACAO);
    expect(blocos()[0]).toMatchObject({ linhas: [[[{ texto: "a" }], [{ texto: "Vale " }, { formula: "x=1" }]]] });
  });
});

describe("nos campos pequenos", () => {
  const noCampo = async (jeito: "nota" | "paragrafos", comFormulas: boolean, html: string) => {
    editor = new Editor({ element: document.createElement("div"), extensions: jeito === "nota" ? extensoesDaNota() : extensoesDoCampo("", { comFormulas }), content: jeito === "nota" ? notaParaCampo(null) : paragrafosParaCampo([]) });
    let conferencia: Conferencia | undefined;
    await colarNoCampo(editor, { html, texto: "TEXTO SIMPLES", soTexto: false }, { jeito, aoColar: () => (c) => (conferencia = c) }).pronto;
    return conferencia;
  };

  it("na nota, a equação em linha própria entra na frase", async () => {
    await noCampo("nota", true, FIM_COM_EQUACAO);
    expect(campoParaNota(editor.getJSON())).toEqual({ trechos: [{ texto: "Vale " }, { formula: "x=1" }] });
  });

  it("no resumo, as do Word entram como fórmulas", async () => {
    await noCampo("paragrafos", true, DO_WORD);
    expect(JSON.stringify(editor.getJSON())).not.toContain("TEXTO SIMPLES");
    expect(JSON.stringify(editor.getJSON()).match(/"type":"formula"/g)).toHaveLength(4);
  });

  it("onde não cabe fórmula, entra o que se lê nela, com aviso", async () => {
    const conferencia = await noCampo("paragrafos", false, "<p>Para <math><mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup></math>.</p>");
    expect(campoParaParagrafos(editor.getJSON())).toEqual([[{ texto: "Para E = mc²." }]]);
    expect(conferencia?.simples).toEqual([{ rotulo: "Fórmula (aqui ela entrou como texto)", ocorrencias: [{ detalhe: "E = mc²" }] }]);
  });
});
