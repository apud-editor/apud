// @vitest-environment jsdom
// O subscrito no texto (R23), de ponta a ponta: o trabalho de prova do sublinhado (scripts/sublinhado-de-prova.ts), com
// um subscrito em cada lugar, vai e volta pelo .apud, pelo editor, pelo .docx e pelo Markdown.

import { comOsResumosDeAntes } from "../arquivos/resumos-para-os-testes";
import { Editor, getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { afterEach, describe, expect, it } from "vitest";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import { trabalhoSublinhado } from "../../scripts/sublinhado-de-prova";
import { gabaritoDo } from "../../scripts/word-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { campoParaParagrafos, paragrafosParaCampo } from "../editor/campo";
import { extensoesDoCampo } from "../editor/CampoDeParagrafos";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "../editor/extensoes";
import { desfazer } from "../editor/historico-unico";
import { campoParaNota, notaParaCampo } from "../editor/notas";
import { documentoParaMarkdownComLista, pacoteDoMarkdownComLista } from "../markdown/com-lista";
import { buscarAtalhos } from "../telas/ajuda/lista-de-atalhos";
import { abrirArquivo } from "../trazer/texto/abrir";
import { lerDocx } from "../trazer/texto/docx";
import { lerHtml } from "../trazer/texto/html";
import { traduzir } from "../trazer/texto/tradutor";
import { documentoParaWordComLista } from "../word/com-lista";
import { textoDe } from "./lista";
import type { Bloco, Documento, Marca, TrechoDeTexto } from "./modelo";
import { blocosDoEditor, editorDosBlocos } from "./tiptap";

/** O mesmo, com cada sublinhado virando subscrito (e sem o sobrescrito dele: um trecho só tem um dos dois). */
function comSubscrito<T>(x: T): T {
  if (Array.isArray(x)) return x.map(comSubscrito) as T;
  if (!x || typeof x !== "object") return x;
  const o = Object.fromEntries(Object.entries(x).map(([k, v]) => [k, comSubscrito(v)])) as Record<string, unknown>;
  const marcas = o.marcas as Marca[] | undefined;
  if (marcas?.includes("sublinhado")) o.marcas = [...marcas.filter((m) => m !== "sublinhado" && m !== "sobrescrito"), "subscrito"];
  return o as T;
}

/** O texto de cada pedaço com a marca, com as marcas dele. */
function marcados(x: unknown, saida: string[] = []): string[] {
  if (Array.isArray(x)) x.forEach((y) => marcados(y, saida));
  else if (x && typeof x === "object") {
    const o = x as { texto?: string; marcas?: Marca[] };
    if (typeof o.texto === "string" && o.marcas?.includes("subscrito")) saida.push(`${o.texto} (${o.marcas.join(", ")})`);
    else Object.values(x).forEach((y) => marcados(y, saida));
  }
  return saida;
}

const abnt = carregarNorma("abnt.txt");
const daProva = trabalhoSublinhado(abnt.modelo);
const trabalho: Trabalho = { ...daProva, documento: comSubscrito(daProva.documento) };
const doc = trabalho.documento;
const opcoes = { titulo: trabalho.nome, csl: abnt.csl };
const TODOS = marcados(doc.blocos);

const limpar: Array<() => void> = [];
afterEach(() => limpar.splice(0).forEach((f) => f()));

describe("o trabalho com um subscrito em cada lugar vai e volta", () => {
  it("pelo .apud, igual; e um trecho com as duas marcas é de um arquivo estragado", () => {
    expect(TODOS.length).toBeGreaterThan(30);
    const lido = lerArquivo(escreverArquivo(trabalho));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento).toEqual(doc);
    const a = JSON.parse(escreverArquivo(trabalho));
    a.documento.blocos.push({ tipo: "paragrafo", trechos: [{ texto: "x", marcas: ["sobrescrito", "subscrito"] }] });
    expect(lerArquivo(JSON.stringify(a)).ok).toBe(false);
  });

  it("um arquivo até a versão 56 com a marca é recusado, no texto e na Abertura: nada se perde calado", () => {
    const naVersao = (versao: number, tipo?: string) => {
      const a = JSON.parse(escreverArquivo(daProva));
      a.versao = versao;
      a.documento.versao = versao;
      a.documento.blocos = comOsResumosDeAntes(daProva.documento.blocos.map((b, i) => (b.tipo === tipo ? doc.blocos[i] : b)));
      return lerArquivo(JSON.stringify(a)).ok;
    };
    expect(naVersao(56)).toBe(true);
    for (const tipo of ["paragrafo", "titulo", "tabela", "dedicatoria"]) expect([tipo, naVersao(56, tipo), naVersao(57, tipo)]).toEqual([tipo, false, true]);
  });

  it("pelo editor do texto, da nota e dos textos da Abertura, igual", () => {
    const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
    expect(blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos(textoDe(doc))).toJSON())).toEqual(textoDe(doc));
    const trechos: TrechoDeTexto[] = [{ texto: "H" }, { texto: "2", marcas: ["negrito", "italico", "sublinhado", "subscrito"] }, { texto: "O" }];
    expect(campoParaNota(NoPM.fromJSON(getSchema(extensoesDaNota()), notaParaCampo({ trechos })).toJSON())).toEqual({ trechos });
    expect(campoParaParagrafos(NoPM.fromJSON(getSchema(extensoesDoCampo("")), paragrafosParaCampo([trechos])).toJSON())).toEqual([trechos]);
  });

  it("pelo .docx: os mesmos pedaços, com as mesmas marcas, e sem o aviso de texto comum", async () => {
    const volta = await traduzir(lerDocx(await documentoParaWordComLista(doc, abnt.modelo, { ...opcoes, avisar: () => {} })).documento);
    expect(marcados(volta.blocos).sort()).toEqual([...TODOS].sort());
    expect(volta.conferencia.simples.map((l) => l.rotulo).filter((r) => /subscrit/i.test(r))).toEqual([]);
    expect(await gabaritoDo({ doc, modelo: abnt.modelo, opcoes })).toContain(`<w:vertAlign w:val="subscript"/>`);
  }, 60_000);

  it("pelo Markdown: `<sub>` em cada pedaço, e os mesmos de volta", async () => {
    expect(documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl }).texto).toContain("<sub>parágrafo liso</sub>");
    const pacote = await pacoteDoMarkdownComLista(doc, abnt.modelo, { nomeBase: "trabalho", csl: abnt.csl });
    if (pacote.tipo !== "zip") throw new Error("o pacote devia ser um .zip, com a figura");
    const aberto = await abrirArquivo("trabalho.zip", pacote.bytes, { apoio: [] });
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(marcados([aberto.trazido.blocos, aberto.trazido.abertura]).sort()).toEqual([...TODOS].sort());
  }, 60_000);

  it("ao colar: o <sub> e o vertical-align; com os dois, vale o de dentro", async () => {
    const doHtml = async (html: string) => (await traduzir(lerHtml(html))).blocos.flatMap((b) => (b.tipo === "paragrafo" ? b.trechos : []));
    expect(await doHtml("<p>H<sub>2</sub>O</p>")).toEqual([{ texto: "H" }, { texto: "2", marcas: ["subscrito"] }, { texto: "O" }]);
    expect(await doHtml(`<p>x<span style="vertical-align:sub">n</span></p>`)).toEqual([{ texto: "x" }, { texto: "n", marcas: ["subscrito"] }]);
    expect(await doHtml("<p>x<sup>a<sub>b</sub></sup></p>")).toEqual([{ texto: "x" }, { texto: "a", marcas: ["sobrescrito"] }, { texto: "b", marcas: ["subscrito"] }]);
  });
});

describe("no PDF", () => {
  const compilar = (typst: string, d: Documento) => {
    const compilador = criarCompiladorDeTeste();
    mapearImagens(compilador, d);
    return { compilador, typst };
  };
  /** As medidas, em pontos, de pedaços escritos com a regra do subscrito e a letra do trabalho. */
  function medir(fonte: string, pedacos: Record<string, string>): Record<string, { width: number; height: number }> {
    const d: Documento = { ...doc, blocos: [{ tipo: "paragrafo", trechos: [{ texto: "H" }, { texto: "2", marcas: ["subscrito"] }] }] };
    const n = carregarNorma("abnt.txt", { "Texto › fonte": fonte });
    const typst = documentoParaTypstComLista(d, n.modelo, { csl: n.csl });
    const { compilador } = compilar(typst, d);
    const sonda = `#context [#metadata((${Object.entries(pedacos).map(([k, v]) => `"${k}": { let m = measure(${v}); (width: m.width.pt(), height: m.height.pt()) }`).join(", ")},)) <medidas>]`;
    return compilador.query({ mainFileContent: `${typst}\n${sonda}` }, { selector: "<medidas>" })[0].value as Record<string, { width: number; height: number }>;
  }

  for (const fonte of ["Times New Roman", "Arial", "Calibri", "Georgia", "Latin Modern"]) {
    it(`${fonte}: o “2” e o “n” saem do mesmo tamanho, na mesma altura, e a linha não cresce`, () => {
      // R27o-3: o que é pequeno, na Latin Modern, usa o desenho de 10 pt.
      const desenho = fonte === "Latin Modern" ? ', font: "Latin Modern Roman"' : "";
      const m = medir(fonte, {
        dois: "apud-subscrito[2]",
        doisNoTamanho: `text(size: 0.65em${desenho})[2]`,
        ene: "apud-subscrito[n]",
        eneNoTamanho: `text(size: 0.65em${desenho})[n]`,
        linhas: "block(width: 10cm)[água \\ água \\ água]",
        comSubscrito: "block(width: 10cm)[água \\ H#apud-subscrito[2]O \\ água]",
      });
      expect(m.dois.width).toBeCloseTo(m.doisNoTamanho.width, 2);
      expect(m.ene.width).toBeCloseTo(m.eneNoTamanho.width, 2);
      expect(m.comSubscrito.height).toBeCloseTo(m.linhas.height, 2);
    }, 60_000);
  }

  it("sem nenhum subscrito, o código não leva a regra dele", () => {
    expect(documentoParaTypstComLista(daProva.documento, abnt.modelo, opcoes)).not.toContain("apud-subscrito");
    expect(documentoParaTypstComLista(doc, abnt.modelo, opcoes).match(/#let apud-subscrito\(/g)).toHaveLength(1);
  });

  it("sublinhado, o traço do “2” fica na altura do traço da linha", () => {
    const d: Documento = {
      ...doc,
      blocos: [{ tipo: "paragrafo", trechos: [{ texto: "H", marcas: ["sublinhado"] }, { texto: "2", marcas: ["sublinhado", "subscrito"] }, { texto: "O", marcas: ["sublinhado"] }] }],
    };
    const { compilador, typst } = compilar(documentoParaTypstComLista(d, abnt.modelo, { csl: abnt.csl }), d);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) throw new Error("o Typst não compilou");
    const svg = compilador.svg(r.result);
    const grossuras = [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]);
    expect(grossuras).toHaveLength(3);
    expect(new Set(grossuras).size).toBe(1);
    expect(new Set(alturasDosTracos(svg)).size).toBe(1);
  }, 60_000);
});

/** A altura de cada traço solto do SVG, na página: a soma dos deslocamentos em volta dele. */
function alturasDosTracos(svg: string): string[] {
  const alturas: number[] = [];
  const documento = new DOMParser().parseFromString(svg, "image/svg+xml");
  for (const traco of Array.from(documento.querySelectorAll("[stroke-width]"))) {
    let y = 0;
    for (let e: Element | null = traco; e; e = e.parentElement) {
      const t = e.getAttribute("transform") ?? "";
      const translate = t.match(/translate\(\s*[-\d.e]+[ ,]+([-\d.e]+)/);
      const matriz = t.match(/matrix\(([^)]*)\)/);
      if (translate) y += Number(translate[1]);
      else if (matriz) y += Number(matriz[1].split(/[ ,]+/)[5]);
    }
    alturas.push(y);
  }
  return alturas.map((y) => y.toFixed(1));
}

describe("no editor", () => {
  const abrir = (blocos: Bloco[]) => {
    const ed = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    limpar.push(() => ed.destroy());
    return ed;
  };
  const tecla = (ed: Editor, init: KeyboardEventInit) => ed.view.someProp("handleKeyDown", (f) => f(ed.view, new KeyboardEvent("keydown", { ctrlKey: true, ...init })));
  const trechos = (ed: Editor) => (blocosDoEditor(ed.getJSON())[0] as { trechos: TrechoDeTexto[] }).trechos;

  it("Ctrl+Shift+. liga e desliga, pelo código da tecla (no teclado brasileiro, o Shift muda o sinal), e o Ctrl+Z desfaz num passo", () => {
    const ed = abrir([{ tipo: "paragrafo", trechos: [{ texto: "H2O" }] }]);
    ed.commands.setTextSelection({ from: 2, to: 3 });
    for (const key of [":", ">", "."]) {
      expect(tecla(ed, { key, code: "Period", shiftKey: true })).toBe(true);
      expect(trechos(ed)).toEqual([{ texto: "H" }, { texto: "2", marcas: ["subscrito"] }, { texto: "O" }]);
      tecla(ed, { key, code: "Period", shiftKey: true });
      expect(trechos(ed)).toEqual([{ texto: "H2O" }]);
    }
    tecla(ed, { key: ":", code: "Period", shiftKey: true });
    desfazer(ed.view);
    expect(trechos(ed)).toEqual([{ texto: "H2O" }]);
  });

  it("um exclui o outro: ligar o subscrito desliga o sobrescrito, e o contrário", () => {
    const ed = abrir([{ tipo: "paragrafo", trechos: [{ texto: "x2" }] }]);
    ed.commands.setTextSelection({ from: 2, to: 3 });
    ed.commands.toggleSuperscript();
    ed.commands.toggleSubscript();
    expect(trechos(ed)).toEqual([{ texto: "x" }, { texto: "2", marcas: ["subscrito"] }]);
    ed.commands.toggleSuperscript();
    expect(trechos(ed)).toEqual([{ texto: "x" }, { texto: "2", marcas: ["sobrescrito"] }]);
  });
});

describe("na lista de atalhos", () => {
  it("“índice”, “fórmula” e “H2O” acham o subscrito", () => {
    for (const busca of ["índice", "fórmula", "H2O"]) expect(buscarAtalhos(busca).flatMap((g) => g.atalhos.flatMap((a) => a.teclas))).toContain("Ctrl+Shift+.");
  });
});
