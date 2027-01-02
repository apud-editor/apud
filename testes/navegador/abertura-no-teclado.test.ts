// A Abertura e os dados do trabalho pelo teclado, e o clique que põe o cursor onde a pessoa clicou, num Chrome de verdade (R27o-6,
// itens 44 a 46): onde o cursor cai e a altura de um campo só um navegador diz.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type BlocoDaAbertura, type DadosDoTrabalho } from "../../src/documento/modelo";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
let p: Pagina;
let fechar: () => Promise<void> = async () => {};
const modelo = JSON.stringify(carregarModelo("abnt.txt"), (_c, v) => (v instanceof Map ? { mapa: [...v] } : v));
const DADOS = { ...dadosVazios(), titulo: "Efeitos do acolhimento na evasão escolar", autores: ["Maria Silva"] };

const folego = () => p.rodar("folego()");
const por = async (blocos: BlocoDaAbertura[], dados: Partial<DadosDoTrabalho> = {}) => {
  await p.rodar(`void por(${JSON.stringify(modelo)}, ${JSON.stringify({ ...aberturaVazia(), blocos })}, ${JSON.stringify({ ...DADOS, ...dados })})`);
  await folego();
};
const onde = async () => (await folego(), p.rodar<string>("onde()"));
/** Aperta a tecla até o cursor chegar ao texto (ou até `no` campos), e diz por onde ele passou. */
const caminho = async (tecla: string, no = 40) => {
  const saida = [await onde()];
  while (saida.at(-1) !== "o texto" && saida.length < no) {
    await p.tecla(tecla);
    saida.push(await onde());
  }
  return saida;
};
const CAPA_E_RESUMO = [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "dedicatoria", paragrafos: [] }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }] as unknown as BlocoDaAbertura[];
const primeiraPeca = () => p.rodar(`void document.querySelector("button.ab-peca:not(.logo)").click()`);

describe.skipIf(!CHROME && !process.env.CI)("a Abertura pelo teclado, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/abertura-no-teclado.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: { ".woff2": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" }, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body style="margin:60px;width:700px"><div id="a"></div><div id="texto" tabindex="0">O texto</div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  it("o Tab passa só por campos, da capa ao resumo, e acaba no texto", async () => {
    await por(CAPA_E_RESUMO);
    await primeiraPeca();
    const passou = await caminho("Tab");
    expect(passou.at(-1)).toBe("o texto");
    expect(passou.filter((x) => x.startsWith("botão"))).toEqual([]);
    expect(passou.length).toBeGreaterThan(8);
    expect(passou.join(" | ")).toMatch(/Dedicatória.*resumo/);
  });

  // Na tarefa inteira sem o mouse, eram seis botões entre abrir a Abertura e o primeiro campo.
  it("da linha “Abertura”, o Tab vai direto ao primeiro campo, e o Shift+Tab volta a ela", async () => {
    await por(CAPA_E_RESUMO);
    await p.rodar(`document.querySelector(".ab-recolher").focus()`);
    await p.tecla("Tab");
    expect(await onde()).toBe("Instituição");
    await p.tecla("Shift+Tab");
    expect(await onde()).toMatch(/^botão Abertura/);
  });

  it("o Shift+Tab volta pelos mesmos campos", async () => {
    await por(CAPA_E_RESUMO);
    await primeiraPeca();
    const ida = [await onde()];
    for (let i = 0; i < 5; i++) {
      await p.tecla("Tab");
      ida.push(await onde());
    }
    const volta = [ida.at(-1)];
    for (let i = 0; i < 5; i++) {
      await p.tecla("Shift+Tab");
      volta.push(await onde());
    }
    expect(volta.reverse()).toEqual(ida);
  });

  it("o que se escreve em cada campo fica guardado ao passar para o seguinte; o Enter também passa", async () => {
    await por([{ tipo: "capa" }] as BlocoDaAbertura[]);
    await primeiraPeca();
    await p.digitar("UFX");
    const antes = await onde();
    await p.tecla("Enter");
    expect(await onde()).not.toBe(antes);
    expect((await p.rodar<{ dados: DadosDoTrabalho }>("agora()")).dados.instituicao).toBe("UFX");
  });

  it("onde cabem parágrafos, o Enter faz um parágrafo e não sai do campo", async () => {
    await por([{ tipo: "dedicatoria", paragrafos: [] }] as unknown as BlocoDaAbertura[]);
    await p.clicar(".campo-da-abertura .ProseMirror, .campo-da-abertura.ProseMirror");
    await p.digitar("A");
    await p.tecla("Enter");
    await p.digitar("B");
    await folego();
    expect((await p.rodar<{ abertura: { blocos: { paragrafos: unknown[] }[] } }>("agora()")).abertura.blocos[0].paragrafos).toEqual([[{ texto: "A" }], [{ texto: "B" }]]);
  });

  it("no resumo, o Enter faz outro parágrafo, e o Tab vai às palavras-chave (R27o-8)", async () => {
    await por([{ tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }]);
    await p.clicar(".campo-da-abertura .ProseMirror, .campo-da-abertura.ProseMirror");
    await p.digitar("A");
    await p.tecla("Enter");
    await p.digitar("B");
    await p.tecla("Tab");
    expect(await onde()).toMatch(/^Palavras-chave/i);
    const [resumo] = (await p.rodar<{ abertura: { blocos: { paragrafos: unknown[] }[] } }>("agora()")).abertura.blocos;
    expect(resumo.paragrafos).toEqual([[{ texto: "A" }], [{ texto: "B" }]]);
  });

  it("depois do Esc, o Tab leva aos botões do campo", async () => {
    await por([{ tipo: "dedicatoria", paragrafos: [] }] as unknown as BlocoDaAbertura[]);
    await p.clicar(".campo-da-abertura .ProseMirror, .campo-da-abertura.ProseMirror");
    await p.tecla("Escape", "Tab");
    expect(await onde()).toMatch(/^botão/);
  });

  it("nos dados do trabalho, o Tab vai do título ao autor e ao ano sem parar nos botões", async () => {
    await p.rodar(`void porDados(${JSON.stringify(DADOS)})`);
    await folego();
    await p.rodar(`document.querySelector("#a input, #a [contenteditable]").focus()`);
    const passou: string[] = [await onde()];
    for (let i = 0; i < 5; i++) {
      await p.tecla("Tab");
      passou.push(await onde());
    }
    expect(passou.filter((x) => x.startsWith("botão"))).toEqual([]);
    expect(new Set(passou).size).toBe(6);
  });

  it("clicar no meio de um título fechado põe o cursor na letra clicada", async () => {
    await por([{ tipo: "capa" }] as BlocoDaAbertura[]);
    // O ponto entre a 10ª e a 11ª letra do título, como está na tela.
    const ponto = await p.rodar<{ x: number; y: number }>(`(() => {
      const v = [...document.querySelectorAll(".ab-peca-valor")].find((e) => e.textContent.startsWith("Efeitos"));
      const no = document.createTreeWalker(v, NodeFilter.SHOW_TEXT).nextNode();
      const r = document.createRange(); r.setStart(no, 10); r.setEnd(no, 11);
      const b = r.getBoundingClientRect();
      const alvo = Object.assign(document.createElement("i"), { id: "alvo" });
      alvo.style.cssText = "position:fixed;pointer-events:none;width:2px;height:2px;left:" + b.left + "px;top:" + (b.top + b.height / 2) + "px";
      document.body.append(alvo);
      return { x: b.left, y: b.top };
    })()`);
    expect(ponto.x).toBeGreaterThan(0);
    await p.clicar("#alvo");
    await p.rodar("new Promise((f) => setTimeout(f, 100))");
    await p.digitar("#");
    expect(await p.rodar("document.activeElement.textContent")).toBe("Efeitos do# acolhimento na evasão escolar");
  });

  it("numa dedicatória vazia, o cursor fica na linha do texto-guia", async () => {
    await por([{ tipo: "dedicatoria", paragrafos: [] }] as unknown as BlocoDaAbertura[]);
    await p.clicar(".campo-da-abertura .ProseMirror, .campo-da-abertura.ProseMirror");
    // Vazio, o campo tem a altura de uma linha: com o texto-guia e o cursor em linhas separadas, teria duas.
    const altura = () => p.rodar<number>(`document.querySelector(".campo-da-abertura p").getBoundingClientRect().height`);
    const vazio = await altura();
    await p.digitar("A");
    expect(Math.abs(vazio - (await altura()))).toBeLessThan(2);
  });

  it("numa coluna estreita, o texto-guia quebra em linhas e o campo cresce com ele (M-32)", async () => {
    await por([{ tipo: "dedicatoria", paragrafos: [] }] as unknown as BlocoDaAbertura[]);
    await p.rodar(`void document.head.append(Object.assign(document.createElement("style"), { id: "estreita", textContent: ".campo-da-abertura p { width: 90px }" }))`);
    const altura = () => p.rodar<number>(`document.querySelector(".campo-da-abertura p").getBoundingClientRect().height`);
    const vazio = await altura();
    await p.clicar(".campo-da-abertura .ProseMirror, .campo-da-abertura.ProseMirror");
    await p.digitar("A");
    const cheio = await altura();
    await p.rodar(`document.getElementById("estreita").remove()`);
    expect(vazio).toBeGreaterThan(1.8 * cheio);
  });

  it("o “+ Adicionar” também está no fim, e a caixa da natureza cresce com o texto", async () => {
    await por([{ tipo: "folhaDeRosto" }] as BlocoDaAbertura[]);
    await p.clicar(".ab-fim .ab-adicionar");
    await folego();
    expect(await p.rodar("!!document.querySelector('.ap-menu')")).toBe(true);
    await p.tecla("Escape");
    await p.rodar(`void [...document.querySelectorAll("button.ab-peca")].find((e) => e.textContent.startsWith("Natureza")).click()`);
    await folego();
    await p.digitar("frase comprida da natureza ".repeat(20));
    expect(await p.rodar("(() => { const e = document.activeElement; return [e.tagName, e.scrollHeight <= e.clientHeight + 1]; })()")).toEqual(["TEXTAREA", true]);
  });
});
