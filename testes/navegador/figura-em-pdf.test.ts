// A figura em PDF na tela e a em SVG a caminho do Word, num Chrome de verdade (R27e-2): só ele sabe o que está à vista, e só ele
// desenha um SVG.

import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
const ESTILO = { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" } as const;
let p: Pagina;
let fechar: () => Promise<void> = async () => {};

describe.skipIf(!CHROME && !process.env.CI)("a figura em PDF e em SVG, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/figura-em-pdf.ts")], bundle: true, format: "esm", outdir: "/", write: false, loader: ESTILO, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><html data-tema="claro"><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body><div id="a" style="width:580px;height:400px;overflow:auto"></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  it("com vinte gráficos, só os que estão perto da vista se desenham, e o lugar dos outros já tem o tamanho certo", async () => {
    await p.rodar(`void porVinte()`);
    await p.rodar(`new Promise((f) => setTimeout(f, 400))`);
    const primeiros = await p.rodar<number[]>(`pedidos()`);
    expect(primeiros).toContain(0);
    // A área mostra um e meio, e a folga é de uma tela.
    expect(primeiros.length).toBeLessThan(8);
    expect(await p.rodar(`medidas()`)).toEqual(Array.from({ length: 20 }, () => [327, 231]));
    await p.rodar(`void (document.getElementById("a").scrollTop = 1e6)`);
    await p.rodar(`new Promise((f) => setTimeout(f, 400))`);
    const depois = await p.rodar<number[]>(`pedidos()`);
    expect(depois).toContain(19);
    expect(depois).not.toContain(10);
    expect(new Set(depois).size).toBe(depois.length);
  });

  it("o SVG vira imagem na largura pedida, com o desenho dentro, também sem tamanho escrito", async () => {
    const energia = readFileSync(join(RAIZ, "testes/figuras/energia.svg"), "utf8");
    const feito = await p.rodar<{ largura: number; altura: number; tinta: number }>(`desenharSvg(${JSON.stringify(energia)}, 1600)`);
    expect(feito.largura).toBe(1600);
    expect(feito.tinta).toBeGreaterThan(0.005);
    const soComVista = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="100" height="100" fill="#123"/></svg>';
    expect(await p.rodar(`desenharSvg(${JSON.stringify(soComVista)}, 1000)`)).toMatchObject({ largura: 1000, altura: 500, tinta: 0.5 });
    expect(await p.rodar(`desenharSvg("<svg", 1000)`)).toBeNull();
  });
});
