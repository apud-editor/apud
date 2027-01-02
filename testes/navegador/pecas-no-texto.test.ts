// As peças que o Apud monta e as legendas, com teclas de verdade (R27o-1, itens 5 e 6). Só um navegador mostra o defeito: com uma
// referência em foco, quem escrevia no lugar da lista era ele, e não o editor.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Bloco } from "../../src/documento/modelo";
import { figuraNova, tabelaNova } from "../../src/editor/ilustracoes";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
let p: Pagina;
let fechar: () => Promise<void> = async () => {};
const ESTILO = { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" } as const;

const par = (texto = ""): Bloco => ({ tipo: "paragrafo", trechos: texto ? [{ texto }] : [] });
const lista: Bloco = { tipo: "referencias" };
const por = (...b: Bloco[]) => p.rodar(`void por(${JSON.stringify(b)})`);
/** Os blocos, sem as linhas vazias (o editor põe uma no fim). */
const cheios = async () => (await blocos()).filter((b) => b.tipo !== "paragrafo" || b.trechos.length);
const blocos = () => p.rodar<Bloco[]>("blocos()");
/** O trabalho em uma linha por bloco: o texto dos parágrafos e o nome dos outros. */
const resumo = async () => (await blocos()).map((b) => (b.tipo === "paragrafo" ? b.trechos.map((t) => ("texto" in t ? t.texto : "?")).join("") : b.tipo));

describe.skipIf(!CHROME && !process.env.CI)("as peças e as legendas no texto, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/pecas-no-texto.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: ESTILO, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body style="margin:60px"><div id="a"></div><script type="module" src="p.js"></script>`, "p.js": outputFiles.find((a) => a.path.endsWith(".js"))?.text ?? "", "p.css": outputFiles.find((a) => a.path.endsWith(".css"))?.text ?? "" });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  for (const [tipo, no] of [
    ["referencias", "listaDeReferencias"],
    ["pagina-em-branco", "paginaEmBranco"],
    ["indice-remissivo", "indiceRemissivo"],
  ] as const) {
    it(`depois de pôr ${tipo}, o que se escreve vai para o parágrafo de baixo`, async () => {
      await por(par("Antes."), par());
      await p.rodar(`cursorEm("")`);
      await p.rodar(`void inserir("${no}")`);
      await p.digitar("Depois");
      expect((await resumo()).filter(Boolean)).toEqual(["Antes.", (await blocos())[1].tipo, "Depois"]);
      expect((await blocos())[1].tipo).not.toBe("paragrafo");
    });

    it(`com ${tipo} selecionado, uma letra não o apaga; o Delete, sim`, async () => {
      await por(par("Antes."), par());
      await p.rodar(`cursorEm("")`);
      await p.rodar(`void inserir("${no}")`);
      await p.rodar(`selecionar("${no}")`);
      await p.digitar("Oi");
      expect((await resumo()).length).toBe(3);
      expect((await resumo())[2]).toBe("Oi");
      await p.rodar(`selecionar("${no}")`);
      await p.tecla("Delete");
      expect((await resumo()).filter(Boolean)).toEqual(["Antes.", "Oi"]);
    });
  }

  // R27s: o cursor chegava à definição vazia, e o navegador punha as letras no fim do termo.
  it("no glossário, o Enter no termo leva à definição, e o que se escreve fica nela", async () => {
    await por({ tipo: "glossario", termos: [{ termo: [], definicao: [] }] });
    await p.rodar(`cursorEm("")`);
    for (const t of ["CAPS", "Centro", "SUS", "Sistema"]) {
      await p.digitar(t);
      await p.tecla("Enter");
    }
    expect((await blocos())[0]).toMatchObject({ termos: [{ termo: [{ texto: "CAPS" }], definicao: [{ texto: "Centro" }] }, { termo: [{ texto: "SUS" }], definicao: [{ texto: "Sistema" }] }] });
  });

  // A revisão de fora: o texto ia para dentro do título que vinha logo depois.
  for (const [nome, titulo] of [
    ["um título", { tipo: "titulo", nivel: 1, trechos: [{ texto: "Roteiro" }] }],
    ["um apêndice", { tipo: "apendice", trechos: [{ texto: "Roteiro" }] }],
  ] as [string, Bloco][]) {
    it(`com ${nome} logo depois da peça, nasce um parágrafo entre os dois`, async () => {
      await por(par("Antes."), lista, titulo);
      const antes = (await blocos())[2];
      await p.rodar(`selecionar("listaDeReferencias")`);
      await p.digitar("Oi");
      const depois = await cheios();
      expect(depois.map((b) => b.tipo)).toEqual(["paragrafo", "referencias", "paragrafo", antes.tipo]);
      expect(depois[2]).toEqual(par("Oi"));
      expect(depois[3]).toEqual(antes);
    });

    it(`e da fonte da figura também, com ${nome} logo abaixo`, async () => {
      await por(par("Antes."), figuraNova("foto-1"), titulo);
      const antes = (await blocos())[2];
      await p.rodar(`cursorEm("fonteDaIlustracao")`);
      await p.tecla("Enter");
      await p.digitar("Oi");
      const depois = await cheios();
      expect(depois.slice(2)).toEqual([par("Oi"), antes]);
    });
  }

  it("no fim de uma página deitada, o parágrafo que nasce depois da peça ainda é dela", async () => {
    await por(par("Antes."), { ...par("Deitado."), deitada: true } as Bloco, { tipo: "titulo", nivel: 1, trechos: [{ texto: "Em pé" }] } as Bloco);
    await p.rodar(`cursorEm("Deitado.")`);
    await p.rodar(`void inserir("listaDeReferencias")`);
    await p.digitar("Oi");
    expect((await cheios()).slice(1)).toEqual([{ ...par("Deitado."), deitada: true }, expect.objectContaining({ tipo: "referencias", deitada: true }), { ...par("Oi"), deitada: true }, expect.objectContaining({ tipo: "titulo" })]);
  });

  it("o glossário selecionado inteiro: a letra vai para baixo, e o Delete o apaga", async () => {
    await por(par("Antes."), { tipo: "glossario", termos: [{ termo: [{ texto: "Apud" }], definicao: [{ texto: "Citado por" }] }] } as unknown as Bloco, par());
    const antes = (await blocos())[1];
    await p.rodar(`selecionar("glossario")`);
    await p.digitar("Oi");
    expect((await blocos()).slice(0, 3)).toEqual([par("Antes."), antes, par("Oi")]);
    await p.rodar(`selecionar("glossario")`);
    await p.tecla("Delete");
    expect((await resumo()).filter(Boolean)).toEqual(["Antes.", "Oi"]);
  });

  it("depois de pôr a referência de uma obra, o que se escreve vai para o parágrafo de baixo", async () => {
    await por(par("Antes."));
    await p.rodar(`void porNoFim("referenciaDaObra", { obra: "a" })`);
    await p.digitar("Depois");
    const achados = await blocos();
    expect(achados).toHaveLength(3);
    expect(achados[1]).toMatchObject({ obra: "a" });
    expect(achados[2]).toEqual(par("Depois"));
  });

  it("com uma referência em foco, a letra vai para depois da lista, também com uma tabela logo acima", async () => {
    const tabela = tabelaNova(2, 2);
    await por(par("Antes."), tabela, lista);
    await p.rodar(`preencher("listaDeReferencias")`);
    await p.rodar(`selecionar("listaDeReferencias")`);
    await p.tecla("Enter");
    expect(await p.rodar("document.activeElement.dataset.referencia")).toBe("a");
    await p.digitar("Depois");
    expect((await resumo()).filter(Boolean)).toEqual(["Antes.", "tabela", "referencias", "Depois"]);
    expect((await blocos())[1]).toMatchObject({ tipo: "tabela", titulo: [] });
  });

  for (const tecla of ["Enter", "Tab"])
    for (const [nome, bloco] of [
      ["figura", figuraNova("foto-1")],
      ["tabela", tabelaNova(2, 2)],
    ] as const)
      it(`${tecla} leva do título da ${nome} à fonte, e da fonte ao texto de baixo`, async () => {
        await por(par("Antes."), bloco, par());
        await p.rodar(`cursorEm("tituloDaIlustracao")`);
        await p.digitar("O titulo");
        await p.tecla(tecla);
        await p.digitar("A fonte");
        await p.tecla(tecla);
        await p.digitar("O texto");
        const achados = await blocos();
        expect(achados.map((b) => b.tipo)).toEqual(["paragrafo", nome, "paragrafo"]);
        expect(achados[1]).toMatchObject({ titulo: [{ texto: "O titulo" }], fonte: [{ texto: "A fonte" }] });
        expect(achados[2]).toEqual(par("O texto"));
      });

  it("no fim do trabalho ou com outra figura logo abaixo, a fonte leva a um parágrafo novo", async () => {
    await por(par("Antes."), figuraNova("foto-1"), figuraNova("foto-2"));
    await p.rodar(`cursorEm("fonteDaIlustracao")`);
    await p.tecla("Enter");
    await p.digitar("Entre as duas");
    expect((await resumo()).filter(Boolean)).toEqual(["Antes.", "figura", "Entre as duas", "figura"]);
  });

  // R27o-6 (item 44).
  for (const [nome, bloco] of [
    ["figura", figuraNova("foto-1")],
    ["tabela", tabelaNova(2, 2)],
  ] as const)
    it(`o Shift+Tab volta da fonte da ${nome} ao título`, async () => {
      await por(par("Antes."), bloco, par());
      await p.rodar(`cursorEm("fonteDaIlustracao")`);
      await p.tecla("Shift+Tab");
      await p.digitar("O titulo");
      expect((await blocos())[1]).toMatchObject({ titulo: [{ texto: "O titulo" }] });
    });

  it("a nota que tem texto é uma parada entre a fonte e o texto de baixo", async () => {
    await por(par("Antes."), { ...figuraNova("foto-1"), nota: [{ texto: "Nota." }] } as Bloco, par());
    await p.rodar(`cursorEm("fonteDaIlustracao")`);
    await p.tecla("Tab");
    await p.digitar(" Fim");
    await p.tecla("Tab");
    await p.digitar("O texto");
    const achados = await blocos();
    expect(achados[1]).toMatchObject({ nota: [{ texto: "Nota. Fim" }] });
    expect(achados[2]).toEqual(par("O texto"));
  });

  for (const [nome, bloco] of [
    ["código", { tipo: "codigo", codigo: "x = 1", titulo: [], fonte: [] }],
    ["algoritmo", { tipo: "algoritmo", linhas: [{ nivel: 0, trechos: [{ texto: "x = 1" }] }], titulo: [], fonte: [] }],
  ] as unknown as [string, Bloco][])
    it(`num ${nome}, a fonte leva ao texto de baixo, e o Shift+Tab volta ao que está entre ela e o título`, async () => {
      await por(par("Antes."), bloco, par());
      const antes = (await blocos())[1];
      await p.rodar(`cursorEm("fonteDaIlustracao")`);
      await p.tecla("Tab");
      await p.digitar("Oi");
      expect((await cheios()).slice(1)).toEqual([antes, par("Oi")]);
      await p.rodar(`cursorEm("fonteDaIlustracao")`);
      await p.tecla("Shift+Tab");
      await p.digitar("2");
      expect(JSON.stringify((await blocos())[1])).toContain("x = 12");
    });

  it("no texto e nas células da tabela, o Tab continua como era", async () => {
    await por(par("Antes."), tabelaNova(2, 2), par());
    await p.rodar(`cursorNaCelula(0)`);
    await p.digitar("A");
    await p.tecla("Tab");
    await p.digitar("B");
    await p.tecla("Shift+Tab");
    await p.digitar("C");
    expect((await blocos())[1]).toMatchObject({ linhas: [[[{ texto: "C" }], [{ texto: "B" }]], expect.anything()] });
  });

  // R27o-6 (item 50): a tabela larga rolava com o título e a fonte junto, e o começo deles saía da vista.
  it("numa tabela mais larga que a folha, só a grade rola", async () => {
    await por(par("Antes."), { ...tabelaNova(2, 9), larguras: [11, 11, 11, 11, 11, 11, 11, 11, 12], titulo: [{ texto: "Medidas" }], linhas: [0, 1].map(() => Array.from({ length: 9 }, () => [{ texto: "Propriedadecomprida" }])) } as unknown as Bloco);
    const medir = () => p.rodar<{ rola: boolean; titulo: number; grade: number; caixaRola: boolean }>(`(() => {
      const g = document.querySelector(".tableWrapper"), caixa = g.closest("[data-tipo='tabela'], .tabela");
      return { rola: g.hasAttribute("data-rola"), titulo: document.querySelector("[data-titulo-da-ilustracao], .titulo-da-ilustracao, .tabela p").getBoundingClientRect().left, grade: g.querySelector("table").getBoundingClientRect().left, caixaRola: caixa.scrollWidth > caixa.clientWidth + 1 };
    })()`);
    await p.rodar("new Promise((f) => setTimeout(f, 100))");
    const antes = await medir();
    expect(antes).toMatchObject({ rola: true });
    await p.rodar(`void (document.querySelector(".tableWrapper").scrollLeft = 80)`);
    const depois = await medir();
    expect(Math.round(antes.grade - depois.grade)).toBe(80);
    expect(depois.titulo).toBe(antes.titulo);
  });
});
