// @vitest-environment jsdom
// Colar levando a obra (R6j; M-17, R3c): a citação copiada de um trabalho e colada em outro traz a obra junto, ligada
// à biblioteca; colar no mesmo trabalho não traz nada; o Ctrl+Shift+V continua colando só o texto.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { montarTodas } from "../citacoes/todas";
import { documentoVazio, type Bloco, type Citacao, type Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import { receberObrasColadas } from "../biblioteca/levar-ao-colar";
import { CitacoesNoTexto } from "./citacoes";
import { colarNoEditor } from "./colar";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "./extensoes";

const silva: Referencia = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Alfa", data: { ano: 2019 }, editora: "Vozes", cidade: "Petrópolis" };
const costa: Referencia = { id: "costa", tipo: "livro", autores: [{ sobrenome: "Costa", prenomes: "Rui" }], titulo: "Beta", data: { ano: 2020 }, editora: "Ática", cidade: "São Paulo" };
const norma = carregarNorma("abnt.txt");
const par = (id: string, pagina?: string): Citacao => ({ tipo: "parenteses", obras: [{ referencia: id, ...(pagina ? { localizador: { tipo: "pagina" as const, valor: pagina } } : {}) }] });
const AGORA = "2026-12-18T12:00:00.000Z";

let editor: Editor;
let sorteios = 0;
afterEach(() => editor?.destroy());

interface Trabalho {
  referencias: Referencia[];
  levadas: Referencia[][];
}

/** O editor de um trabalho com estas obras. Com `biblioteca`, ele recebe as obras coladas como a tela do trabalho. */
async function novo(blocos: Bloco[], obras: Referencia[], biblioteca?: { atual: Biblioteca }): Promise<Trabalho> {
  const t: Trabalho = { referencias: [...obras], levadas: [] };
  const montar = (bs: Bloco[]) => montarTodas({ ...documentoVazio(), blocos: bs, referencias: t.referencias }, norma.perfil);
  const citacoes = new CitacoesNoTexto(montar, () => ({}), () => t.referencias);
  const controle = new ControleDaBarra();
  if (biblioteca) {
    controle.levarObras = (levadas) => {
      t.levadas.push(levadas);
      const r = receberObrasColadas(biblioteca.atual, levadas, t.referencias, { trabalho: "B", agora: AGORA, novoId: (ids) => `r${ids.length}x`, sorteio: () => (sorteios = (sorteios + 0.137) % 1) });
      if (r.biblioteca) biblioteca.atual = r.biblioteca;
      t.referencias.push(...r.novas);
      return r.trocas;
    };
  }
  editor = new Editor({
    element: document.createElement("div"),
    extensions: extensoesDoApud(controle, undefined, new AparenciaDaNorma(), citacoes),
    content: editorDosBlocos(blocos),
  });
  citacoes.ligar(editor);
  citacoes.recalcular();
  await new Promise((r) => setTimeout(r, 0));
  return t;
}

/** O HTML que o Ctrl+A, Ctrl+C põem na área de transferência. */
function copiado(): { html: string; texto: string } {
  editor.commands.selectAll();
  const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
  return { html: dom.innerHTML, texto: text };
}

/** O Ctrl+V do que veio do Apud: o próprio editor lê o HTML. */
function colar(html: string) {
  if (!colarNoEditor(editor, { html, texto: "", soTexto: false }).tratado) editor.view.pasteHTML(html, { clipboardData: null } as unknown as ClipboardEvent);
}

const trechos = () => blocosDoEditor(editor.getJSON()).flatMap((b) => ("trechos" in b ? b.trechos : []));

const texto: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Como diz " }, { citacao: par("silva", "5") }, { texto: " no livro." }, { nota: { trechos: [{ texto: "Ver " }, { citacao: par("costa", "7") }] } }] }];

describe("colar levando a obra (R6j)", () => {
  it("o HTML copiado leva as obras que a citação e a nota citam", async () => {
    await novo(texto, [silva, costa]);
    const { html } = copiado();
    expect(html).toContain("data-obras");
    expect(html).toContain("Alfa");
    expect(html).toContain("Beta");
  });

  it("a obra nova entra no outro trabalho e na biblioteca, e a citação continua citação", async () => {
    await novo(texto, [silva, costa]);
    const { html } = copiado();
    editor.destroy();
    const bib = { atual: BIBLIOTECA_VAZIA };
    const t = await novo([{ tipo: "paragrafo", trechos: [] }], [], bib);
    colar(html);
    expect(t.referencias.map((r) => r.titulo)).toEqual(["Alfa", "Beta"]);
    expect(bib.atual.obras.map((o) => o.obra.titulo)).toEqual(["Alfa", "Beta"]);
    const ts = trechos();
    expect(ts).toContainEqual({ citacao: par("silva", "5") });
    expect(ts).toContainEqual({ nota: { trechos: [{ texto: "Ver " }, { citacao: par("costa", "7") }] } });
  });

  it("a obra já na biblioteca entra ligada a ela, e o código que estava ocupado muda na citação", async () => {
    // A biblioteca já tem o Silva; o trabalho B usa "silva" para outra obra.
    const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: "A", doTrabalho: [], agora: AGORA, sorteio: () => 0.1 });
    await novo(texto, [g.obra, costa]);
    const { html } = copiado();
    editor.destroy();
    const bib = { atual: g.biblioteca };
    const outra: Referencia = { ...costa, id: "silva", titulo: "Outra" };
    const t = await novo([{ tipo: "paragrafo", trechos: [] }], [outra], bib);
    colar(html);
    const trazida = t.referencias.find((r) => r.titulo === "Alfa")!;
    expect(trazida.biblioteca?.codigo).toBe(g.obra.biblioteca!.codigo);
    expect(trazida.id).not.toBe("silva");
    expect(bib.atual.obras.filter((o) => o.obra.titulo === "Alfa")).toHaveLength(1);
    expect(trechos()).toContainEqual({ citacao: par(trazida.id, "5") });
    expect(JSON.stringify(trechos())).not.toContain('"referencia":"silva"');
  });

  it("no mesmo trabalho, nada entra", async () => {
    const bib = { atual: BIBLIOTECA_VAZIA };
    const t = await novo(texto, [silva, costa], bib);
    const { html } = copiado();
    editor.commands.setContent(editorDosBlocos([{ tipo: "paragrafo", trechos: [] }]));
    colar(html);
    expect(t.referencias).toHaveLength(2);
    expect(bib.atual.obras).toHaveLength(0);
    expect(trechos()).toContainEqual({ citacao: par("silva", "5") });
  });

  it("o Ctrl+Shift+V cola só o texto: nenhuma obra entra", async () => {
    await novo(texto, [silva, costa]);
    const c = copiado();
    editor.destroy();
    const bib = { atual: BIBLIOTECA_VAZIA };
    const t = await novo([{ tipo: "paragrafo", trechos: [] }], [], bib);
    colarNoEditor(editor, { ...c, soTexto: true });
    expect(t.levadas).toEqual([]);
    expect(t.referencias).toEqual([]);
    expect(JSON.stringify(trechos())).not.toContain('"citacao"');
    expect(JSON.stringify(trechos())).toContain("(Silva, 2019, p. 5)");
  });
});
