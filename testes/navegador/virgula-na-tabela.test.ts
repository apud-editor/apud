// A coluna "Pela vírgula" no texto, num Chrome de verdade (R27e-2): o recuo sai da largura das letras, e só um navegador a tem.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Bloco, Tabela, Trecho } from "../../src/documento/modelo";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
let p: Pagina;
let fechar: () => Promise<void> = async () => {};
const ESTILO = { ".woff2": "dataurl", ".woff": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" } as const;

const tabela = (celulas: Trecho[][]): Bloco[] => {
  const t: Tabela = { tipo: "tabela", titulo: [{ texto: "Erros" }], fonte: [], cabecalho: 1, linhas: [[[{ texto: "Passo" }], [{ texto: "2024" }]], ...celulas.map((c, i) => [[{ texto: String(i) }], c])], alinhamentos: celulas.map((_, i) => ({ linha: i + 1, coluna: 1, alinhamento: "pela vírgula" as const })) };
  return [t];
};
const textos = (...t: string[]) => tabela(t.map((texto) => [{ texto }]));
interface Celula {
  x: number | null;
  recuo: boolean;
  meio: boolean;
  sai: boolean;
}

describe.skipIf(!CHROME && !process.env.CI)("a coluna “Pela vírgula” no texto, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/virgula-na-tabela.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: ESTILO, external: ["/fontes/*"], conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><html data-tema="claro"><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body><div class="md-colunas"><div class="folha" id="a" style="width:900px;margin:60px 200px"></div></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  const por = (blocos: Bloco[], largura = 580, zoom = 1) => p.rodar(`void por(${JSON.stringify(blocos)}, ${largura}, ${zoom})`);
  const assentar = () => p.rodar(`new Promise((f) => setTimeout(f, 250))`);
  const virgulas = async (sinal = ",") => (await assentar(), p.rodar<Celula[]>(`virgulas(1, ${JSON.stringify(sinal)})`));
  const juntas = (c: Celula[]) => {
    const x = c.map((v) => v.x).filter((v): v is number => v !== null);
    return Math.max(...x) - Math.min(...x);
  };

  for (const zoom of [1, 1.5])
    it(`as vírgulas ficam uma embaixo da outra, e o traço no centro, com zoom ${zoom}`, async () => {
      await por(textos("0,5", "12,75", "−3,1416", "–"), 580, zoom);
      const c = await virgulas();
      expect(juntas(c)).toBeLessThan(0.6);
      expect(c.map((v) => v.recuo)).toEqual([true, true, true, false]);
      expect(c[3].meio).toBe(true);
    });

  it.each([1, 1.5])("a fórmula se parte na vírgula dela, com zoom %s", async (zoom) => {
    await por(tabela([[{ texto: "0,5" }], [{ formula: "12{,}75" }], [{ formula: "3{,}2 \\times 10^{-5}" }]]), 580, zoom);
    await p.rodar(`new Promise((f) => setTimeout(f, 1500))`);
    const c = await virgulas();
    expect(c.every((v) => v.recuo && v.x !== null)).toBe(true);
    expect(juntas(c)).toBeLessThan(1);
  });

  it("quem digita vê a coluna se arrumar, e a medida não chama a si mesma", async () => {
    await por(textos("0,5", "12,75"));
    await assentar();
    await p.rodar(`irPara(1, 1)`);
    await p.digitar("55555");
    const c = await virgulas();
    expect(juntas(c)).toBeLessThan(0.6);
    const antes = await p.rodar<number>(`quantas()`);
    await assentar();
    expect(await p.rodar<number>(`quantas()`)).toBe(antes);
  });

  it("com duas colunas assim, escrever fora delas não mexe nos recuos: cada letra é uma mudança só", async () => {
    const [t] = textos("0,5", "12,75") as [Tabela];
    await por([{ ...t, linhas: t.linhas.map((l, i) => [i ? [{ texto: `${i},25` }] : l[0], l[1]]), alinhamentos: [0, 1].flatMap((coluna) => [1, 2].map((linha) => ({ linha, coluna, alinhamento: "pela vírgula" as const }))) }]);
    await assentar();
    await p.rodar(`irPara(0, 0)`);
    await assentar();
    const antes = await p.rodar<number>(`quantas()`);
    for (const letra of "abc") {
      await p.digitar(letra);
      await assentar();
    }
    expect((await p.rodar<number>(`quantas()`)) - antes).toBe(3);
  });

  it("o cabeçalho com o alinhamento guardado continua como o do modelo", async () => {
    const [t] = textos("0,5", "12,75") as [Tabela];
    const lado = `getComputedStyle(document.querySelectorAll(".tabela th")[1]).textAlign`;
    await por([t]);
    const deAntes = await p.rodar<string>(lado);
    await por([{ ...t, alinhamentos: [{ linha: 0, coluna: 1, alinhamento: "pela vírgula" }, ...t.alinhamentos!] }]);
    expect(await p.rodar<string>(lado)).toBe(deAntes);
  });

  it("o conjunto que não cabe na coluna volta ao centro, sem sair da célula; mais larga, alinha de novo", async () => {
    await por(textos("123456789012,5", "0,123456789012"), 330);
    const c = await virgulas();
    expect(c.map((v) => [v.recuo, v.meio, v.sai])).toEqual([[false, true, false], [false, true, false]]);
    await p.rodar(`void (document.getElementById("a").style.setProperty("--md-coluna", "580px"))`);
    const larga = await virgulas();
    expect(larga.every((v) => v.recuo)).toBe(true);
    expect(juntas(larga)).toBeLessThan(0.6);
  });

  it("o idioma do trabalho decide o sinal, e trocar o idioma mede de novo", async () => {
    // "1.234": mil e duzentos em português; em inglês, um inteiro e a parte decimal.
    await por(textos("1.234", "12.5"));
    await virgulas();
    await p.rodar(`idioma("en")`);
    const c = await virgulas(".");
    expect(juntas(c)).toBeLessThan(0.6);
    await p.rodar(`idioma("pt-BR")`);
  });

  it("nenhum erro na página", () => expect(p.erros).toEqual([]));
});
