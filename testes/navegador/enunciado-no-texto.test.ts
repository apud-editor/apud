// O teorema no texto, num Chrome de verdade (R27c): o rótulo flutua, e só um navegador mostra se o texto fica na linha dele.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { normaDosTeoremas, p as par, enunciado, lista } from "../../scripts/prova-de-teoremas";
import type { Bloco } from "../../src/documento/modelo";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
let p: Pagina;
let fechar: () => Promise<void> = async () => {};
const ESTILO = { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" } as const;

const TEXTO: Bloco[] = [par("Antes."), ...enunciado("teorema", { nome: "Banach" }, par("Toda contração tem um ponto fixo.")), ...enunciado("demonstracao", {}, lista("um", "dois"))];

describe.skipIf(!CHROME && !process.env.CI)("o teorema no texto, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/enunciado-no-texto.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: ESTILO, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><html data-tema="claro"><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body><div class="md-colunas"><div class="folha" id="a" style="width:580px;margin:60px 200px"></div></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  const linha = (seletor: string) => p.rodar<{ alto: number; esquerda: number }>(`linha(${JSON.stringify(seletor)})`);

  for (const [nome, classes, semEtiqueta] of [
    ["na tela comum", "texto", false],
    ["com “Ver elementos”", "texto ver-elementos", false],
    ["com “Ver elementos”, sem lugar para a etiqueta na margem", "texto ver-elementos", true],
  ] as const)
    it(`o primeiro parágrafo começa na linha do rótulo, à direita dele, ${nome}`, async () => {
      const modelo = JSON.stringify(normaDosTeoremas().modelo, (_, v) => (v instanceof Map ? { mapa: [...v] } : v));
      await p.rodar(`void por(${JSON.stringify(TEXTO)}, ${JSON.stringify(modelo)}, ${JSON.stringify(classes)}, ${semEtiqueta})`);
      const rotulo = await linha(".enunciado__rotulo");
      const texto = await linha(".no-enunciado--primeiro");
      expect(Math.abs(texto.alto - rotulo.alto)).toBeLessThanOrEqual(2);
      expect(texto.esquerda).toBeGreaterThan(rotulo.esquerda + 60);
      // Antes de uma lista, o rótulo tem a linha dele.
      expect((await linha(".enunciado--sozinho + .no-enunciado")).alto).toBeGreaterThan((await linha(".enunciado--sozinho .enunciado__rotulo")).alto + 15);
    });

  it("nenhum erro na página", () => expect(p.erros).toEqual([]));
});
