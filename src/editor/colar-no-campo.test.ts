// @vitest-environment jsdom
// O colar nos campos pequenos (16f-2): a janela da nota e os textos da Abertura trazem só o que o campo aceita
// (o itálico, o negrito e o sobrescrito); o resto entra como texto, e a conferência diz.

import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { blocosDoEditor } from "../documento/tiptap";
import type { Conferencia } from "../trazer/texto/tradutor";
import { campoParaParagrafos, paragrafosParaCampo } from "./campo";
import { extensoesDoCampo } from "./CampoDeParagrafos";
import { colarNoCampo, type JeitoDoCampo } from "./colar-no-campo";
import { extensoesDaNota } from "./extensoes";
import { campoParaNota, notaParaCampo } from "./notas";

const amostra = (nome: string) => readFileSync(`${process.cwd()}/testes/colar/${nome}`, "utf8");

describe("colar nos campos pequenos", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  async function colar(jeito: JeitoDoCampo, html: string, texto = "", soTexto = false) {
    editor =
      jeito === "nota"
        ? new Editor({ element: document.createElement("div"), extensions: extensoesDaNota(), content: notaParaCampo(null) })
        : new Editor({ element: document.createElement("div"), extensions: extensoesDoCampo("", { unico: jeito === "unico" }), content: paragrafosParaCampo([]) });
    let conferencia = null as Conferencia | null;
    const r = colarNoCampo(editor, { html, texto, soTexto }, { jeito, aoColar: () => (c) => (conferencia = c) });
    await r.pronto;
    return { tratado: r.tratado, conferencia };
  }
  const rotulos = (c: Conferencia | null, grupo: "simples" | "naoVeio") => c?.[grupo].map((l) => l.rotulo) ?? [];

  it("na nota: o itálico e o sobrescrito vêm; o título e a lista entram na mesma linha, e a conferência diz", async () => {
    const { conferencia } = await colar("nota", "<h2>Método</h2><p>Ver <i>Freud</i>, 1915, p. 2<sup>a</sup>.</p><ul><li>um</li><li>dois</li></ul>");
    expect(campoParaNota(editor.getJSON())).toEqual({
      trechos: [{ texto: "Método Ver " }, { texto: "Freud", marcas: ["italico"] }, { texto: ", 1915, p. 2" }, { texto: "a", marcas: ["sobrescrito"] }, { texto: ". um dois" }],
    });
    expect(rotulos(conferencia, "simples")).toEqual(["Título (entrou como parágrafo)", "Lista (os itens entraram como parágrafos)"]);
  });

  it("na nota: a nota do Word não cabe dentro da nota e fica em “não veio”, com o texto à vista", async () => {
    const { conferencia } = await colar("nota", amostra("word.html"));
    expect(JSON.stringify(blocosDoEditor(editor.getJSON()))).not.toContain('"nota"');
    const notas = conferencia!.naoVeio.find((l) => l.rotulo === "Nota de rodapé (aqui não cabe nota)");
    expect(notas?.ocorrencias.length).toBeGreaterThan(0);
    expect(notas?.ocorrencias[0].detalhe).toBeTruthy();
  });

  it("no texto da Abertura: cada parágrafo um parágrafo; a tabela vira linhas, e a figura não vem", async () => {
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const { conferencia } = await colar("paragrafos", `<p>Aos meus <b>pais</b>.</p><table><tr><td>a</td><td>b</td></tr></table><p><img src="${png}" alt="foto"></p><p>Fim.</p>`);
    expect(campoParaParagrafos(editor.getJSON())).toEqual([[{ texto: "Aos meus " }, { texto: "pais", marcas: ["negrito"] }, { texto: "." }], [{ texto: "a b" }], [{ texto: "Fim." }]]);
    expect(rotulos(conferencia, "simples")).toEqual(["Tabela (cada linha entrou como um parágrafo)"]);
    expect(rotulos(conferencia, "naoVeio").length).toBeGreaterThan(0);
  });

  it("no campo de um parágrafo só (o resumo da ABNT), tudo numa linha", async () => {
    await colar("unico", "<p>Primeiro.</p><p>Segundo.</p>");
    expect(campoParaParagrafos(editor.getJSON(), true)).toEqual([[{ texto: "Primeiro. Segundo." }]]);
  });

  it("o Ctrl+Shift+V cola só o texto: na nota, numa linha; na Abertura, uma linha por parágrafo", async () => {
    await colar("nota", "<p><i>um</i></p><p>dois</p>", "um\ndois", true);
    expect(campoParaNota(editor.getJSON())).toEqual({ trechos: [{ texto: "um dois" }] });
    editor.destroy();
    await colar("paragrafos", "<p><i>um</i></p><p>dois</p>", "um\ndois", true);
    expect(campoParaParagrafos(editor.getJSON())).toEqual([[{ texto: "um" }], [{ texto: "dois" }]]);
  });

  it("o que veio do próprio Apud (com citações) o editor cola como está", async () => {
    const { tratado } = await colar("nota", '<p>Como diz <span data-citacao="{}">(Silva, 2020)</span></p>', "Como diz (Silva, 2020)");
    expect(tratado).toBe(false);
  });

  it("tudo veio: nenhum aviso", async () => {
    const { conferencia } = await colar("paragrafos", "<p>Só <i>texto</i>.</p>");
    expect(conferencia!.simples).toEqual([]);
    expect(conferencia!.naoVeio).toEqual([]);
  });
});
