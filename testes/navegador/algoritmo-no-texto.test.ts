// O algoritmo no texto, num Chrome de verdade (R27d-2): escrever só com o teclado, os números na altura do texto e fora da seleção, a linha
// comprida alinhada e os traços sem vão entre uma linha e outra. O jsdom não mede linhas.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Algoritmo, Bloco } from "../../src/documento/modelo";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
const ESTILO = { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" } as const;
let p: Pagina;
let fechar: () => Promise<void> = async () => {};

const alg = (...linhas: [number, string][]): Bloco => ({ tipo: "algoritmo", id: "il-1", titulo: [{ texto: "Média" }], fonte: [], linhas: linhas.map(([nivel, texto]) => ({ nivel, trechos: texto ? [{ texto }] : [] })) });
const por = (...b: Bloco[]) => p.rodar(`void por(${JSON.stringify(b)})`);
/** Os passos em poucas letras, com o negrito entre asteriscos. */
const escrito = async () =>
  (await p.rodar<Algoritmo[]>("blocos()")).find((b) => b.tipo === "algoritmo")!.linhas.map((l) => `${"  ".repeat(l.nivel)}${l.trechos.map((t) => ("texto" in t ? (t.marcas?.includes("negrito") ? `*${t.texto}*` : t.texto) : "?")).join("")}`);
interface Medida { numero: string | null; esquerda: number; alto: number; pe: number; dentro: number }

describe.skipIf(!CHROME && !process.env.CI)("o algoritmo no texto, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/algoritmo-no-texto.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: ESTILO, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><html data-tema="claro" data-movimento="reduzido"><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body><div class="md-colunas"><div class="folha" id="a" style="width:580px;margin:60px 200px"></div></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  it("escrever só com o teclado: o Enter entra e sai dos blocos, e as palavras ficam em negrito", async () => {
    await por(alg([0, ""]));
    await p.rodar("void cursor(0)");
    for (const linha of ["Entrada: a lista", "para cada item faça", "se o item é negativo então", "pare", "senão", "some o item"]) {
      await p.digitar(linha);
      await p.tecla("Enter");
    }
    await p.tecla("Enter", "Enter");
    await p.digitar("retorne a soma");
    expect(await escrito()).toEqual(["*Entrada:* a lista", "*para cada* item *faça*", "  *se* o item é negativo *então*", "    *pare*", "  *senão*", "    some o item", "*retorne* a soma"]);
  });

  it("Tab e Shift+Tab mudam o nível, e o Ctrl+Z tira só o negrito", async () => {
    await por(alg([0, "a"], [0, "b"]));
    await p.rodar("void cursor(1)");
    await p.tecla("Tab");
    expect(await escrito()).toEqual(["a", "  b"]);
    await p.tecla("Shift+Tab", "Enter");
    await p.digitar("se ");
    expect((await escrito())[2]).toMatch(/^\*se\*/);
    await p.tecla("Control+z");
    expect((await escrito())[2]).toMatch(/^se/);
  });

  it("a linha comprida continua alinhada, cada nível entra igual, e não há vão entre as linhas (o traço sai inteiro)", async () => {
    await por(alg([0, "enquanto a faça"], [1, "palavra comprida ".repeat(12).trim()], [1, "b"], [2, "c"]));
    const m = await p.rodar<Medida[]>("medidas()");
    expect(m.map((x) => x.numero)).toEqual(["1", "2", "3", "4"]);
    const passo = m[1].esquerda - m[0].esquerda;
    expect(passo).toBeGreaterThan(10);
    expect(m[2].esquerda).toBeCloseTo(m[1].esquerda, 0);
    expect(m[3].esquerda - m[2].esquerda).toBeCloseTo(passo, 0);
    expect(m[1].pe - m[1].alto).toBeGreaterThan(2 * (m[2].pe - m[2].alto) - 8);
    for (let i = 1; i < m.length; i++) expect(Math.abs(m[i].alto - m[i - 1].pe)).toBeLessThan(0.6);
  });

  it("o número fica na base do texto, também ao lado de um somatório", async () => {
    const [alto] = [alg([0, "a"], [0, "b"])] as Algoritmo[];
    alto.linhas[0].trechos = [{ formula: "\\displaystyle\\sum_{i=1}^{n}\\frac{x_i^2}{\\sqrt{1+y_i}}" }, { texto: " fim" }];
    await por(alto);
    const { numero, texto, jeito } = await p.rodar<{ numero: number; texto: number; jeito: string }>("bases(0)");
    // Solto da linha (`absolute`), ele subiria para o alto dela.
    expect(jeito).toBe("static");
    expect(Math.abs(numero - texto)).toBeLessThan(1);
  });

  it("os números não vão na seleção", async () => {
    await por(alg([0, "a"], [1, "b"]));
    await p.rodar("void cursor(0)");
    expect(await p.rodar<string>("selecionado()")).not.toMatch(/\d/);
  });

  it("no Modo foco, só o passo do cursor fica na cor do texto, e os números se apagam com os outros", async () => {
    await por(alg([0, "a"], [0, "b"]));
    await p.rodar("void cursor(1)");
    const antes = await p.rodar<string>("cor(0, '::before')");
    await p.rodar("void foco(true)");
    expect(await p.rodar<string>("cor(0, '::before')")).toBe(await p.rodar<string>("cor(0)"));
    expect(await p.rodar<string>("cor(0, '::before')")).not.toBe(antes);
  });

  it("nenhum erro na página", () => expect(p.erros).toEqual([]));
});
