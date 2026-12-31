// O código de programação no texto, num Chrome de verdade (R27d-1): as teclas de quem escreve um programa, os números ao lado das
// linhas e as cores do Modo foco. O jsdom não mede linhas nem junta as regras de cor.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Bloco, Codigo } from "../../src/documento/modelo";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
const ESTILO = { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" } as const;
let p: Pagina;
let fechar: () => Promise<void> = async () => {};

const cod = (codigo: string, resto: Partial<Codigo> = {}): Bloco => ({ tipo: "codigo", id: "il-1", codigo, linguagem: "python", titulo: [{ texto: "Média" }], fonte: [], ...resto });
const por = (...b: Bloco[]) => p.rodar(`por(${JSON.stringify(b)})`);
const programa = async () => (await p.rodar<Codigo[]>("blocos()")).find((b) => b.tipo === "codigo")!.codigo;

describe.skipIf(!CHROME && !process.env.CI)("o código no texto, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/codigo-no-texto.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: ESTILO, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><html data-tema="claro" data-movimento="reduzido"><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body><div class="md-colunas"><div class="folha" id="a" style="width:580px;margin:60px 200px"></div></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  it("digitar com o teclado: o recuo, os espaços a mais e os sinais ficam como foram escritos", async () => {
    await por(cod("def f(x):"));
    await p.rodar("void cursor(9)");
    await p.tecla("Enter", "Tab");
    await p.digitar(`return x  -- "a" # b @ c / d`);
    await p.tecla("Enter", "Shift+Tab");
    await p.digitar("f(1)");
    expect(await programa()).toBe(`def f(x):\n    return x  -- "a" # b @ c / d\nf(1)`);
  });

  it("cada número fica na altura da linha dele, também depois de uma linha que não coube na largura", async () => {
    await por(cod(`a = 1\nb = "${"palavra comprida ".repeat(12)}"\nc = 3\nd = 4`, { numerarLinhas: true }));
    const { numeros, linhas } = await p.rodar<{ numeros: number[]; linhas: number[] }>("alturas()");
    expect(numeros).toHaveLength(4);
    numeros.forEach((n, i) => expect(Math.abs(n - linhas[i])).toBeLessThanOrEqual(4));
    expect(numeros[2] - numeros[1]).toBeGreaterThan(2 * (numeros[1] - numeros[0]) - 2);
  });

  it("os números não vão na seleção", async () => {
    await por(cod("a\n\nb", { numerarLinhas: true }));
    await p.rodar("void cursor(0)");
    expect(await p.rodar<string>("selecionado()")).not.toMatch(/\d/);
  });

  it("no Modo foco, a linha do cursor fica inteira na cor do texto, também as palavras em destaque", async () => {
    await por(cod("def f(x):\n    return x"));
    await p.rodar("void cursor(12)");
    await p.rodar("void foco(true)");
    const [comum] = await p.rodar<string[]>("cores(' x')");
    const [escolhida] = await p.rodar<string[]>("cores('return')");
    const [outra] = await p.rodar<string[]>("cores('def')");
    expect(comum).toBeTruthy();
    expect(escolhida).toBe(comum);
    expect(outra).not.toBe(comum);
  });

  it("nenhum erro na página", () => expect(p.erros).toEqual([]));
});
