// A equação dentro do texto, num Chrome de verdade (R27a-2). São dois editores num só, e é na passagem de um para o outro que se
// perde o que a pessoa escreveu: abrir, escrever, sair de cada jeito e desfazer.

import { build } from "esbuild";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Bloco } from "../../src/documento/modelo";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
let p: Pagina;
let fechar: () => Promise<void> = async () => {};

const f = (formula: string) => ({ formula });
const par = (...t: Array<string | { formula: string }>) => ({ tipo: "paragrafo", trechos: t.map((x) => (typeof x === "string" ? { texto: x } : x)) }) as Bloco;
const eq = (formula: string, mais = {}) => ({ tipo: "equacao", formula, ...mais }) as Bloco;
const folego = () => p.rodar("folego()");
const por = async (...b: Bloco[]) => (await p.rodar(`void por(${JSON.stringify(b)})`), await folego());
const blocos = async () => (await folego(), p.rodar<Bloco[]>("blocos()"));
const aberta = async () => (await folego(), p.rodar<boolean>("aberta()"));
/** Abre a fórmula com um clique, com o cursor no fim dela. */
const abrir = async (seletor: string) => {
  await p.clicar(`${seletor} .eq-desenho`);
  await folego();
  expect(await aberta()).toBe(true);
  await p.tecla("Control+End");
};
const cursorEm = async (onde: number | "end") => (await p.rodar(`void editor.commands.focus(${JSON.stringify(onde)})`), await folego());
const cursorNoFim = () => cursorEm("end");

describe.skipIf(!CHROME && !process.env.CI)("a equação no texto, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/equacao-no-texto.ts")], bundle: true, format: "esm", outdir: "/", write: false, jsx: "automatic", loader: { ".woff2": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".txt": "text" }, conditions: ["browser"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" }, logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((a) => a.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="p.css"><body style="margin:60px"><button id="fora">Fora</button><div id="a"></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") });
    ({ fechar } = chrome);
    [p] = chrome.paginas;
    await p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`);
  }, 60_000);
  afterAll(() => fechar());

  it("o que se digita antes de a peça chegar não se perde ao sair", async () => {
    await por(par("Texto."), par());
    await cursorNoFim();
    await p.rodar("(() => { porUmaEquacao(); document.activeElement.value = 'x^2'; sessao().sair('depois'); })()");
    expect(await blocos()).toEqual([par("Texto."), eq("x^2")]);
    await p.rodar("carregarAPeca()");
  });

  it("abrir e fechar sem mudar nada não toca no código", async () => {
    const antes = [par("Com ", f("\\frac12  mv^2"), " vale."), eq("E = m c^2")];
    await por(...antes);
    await abrir(".formula");
    await p.tecla("Escape");
    await abrir(".equacao");
    await p.tecla("Escape");
    expect(await blocos()).toEqual(antes);
    expect(await p.rodar("editor.can().undo?.() ?? false")).toBe(false);
  });

  it("um clique fora, noutro lugar do texto ou noutra fórmula guarda o que se escreveu", async () => {
    // O cartão das ferramentas fica embaixo da frase: a equação vem mais longe, onde dá para clicar.
    const meio = [par("Um."), par("Dois."), par("Três.")];
    await por(par("Com ", f("a"), " vale."), ...meio, eq("b"), par("Fim."));
    await abrir(".formula");
    await p.digitar("+1");
    await p.clicar("#fora");
    expect(await aberta()).toBe(false);
    await abrir(".formula");
    await p.digitar("+2");
    await abrir(".equacao");
    await p.digitar("+3");
    await p.clicar(".ProseMirror > p:last-of-type", "fim");
    await folego();
    expect(await aberta()).toBe(false);
    expect(await blocos()).toEqual([par("Com ", f("a+1+2"), " vale."), ...meio, eq("b+3"), par("Fim.")]);
  });

  it("com ela aberta, o que o trabalho guarda já tem a última letra", async () => {
    await por(eq("a"));
    await abrir(".equacao");
    await p.digitar("+b");
    expect(await blocos()).toEqual([eq("a+b")]);
    expect(await aberta()).toBe(true);
  });

  it("o Ctrl+Z desfaz o que se escreveu depois dela, depois a fórmula, e por fim o texto de antes", async () => {
    await por(par("Com ", f("a"), " vale."));
    await cursorNoFim();
    await p.digitar("Sim");
    await abrir(".formula");
    await p.digitar("+b");
    await p.tecla("Escape");
    await p.digitar("Z");
    const comTudo = par("Com ", f("a+b"), "Z vale.Sim");
    expect(await blocos()).toEqual([comTudo]);
    await p.tecla("Control+z");
    expect(await blocos()).toEqual([par("Com ", f("a+b"), " vale.Sim")]);
    await p.tecla("Control+z");
    expect(await blocos()).toEqual([par("Com ", f("a"), " vale.Sim")]);
    await p.tecla("Control+z");
    expect(await blocos()).toEqual([par("Com ", f("a"), " vale.")]);
    await p.tecla("Control+y", "Control+y", "Control+y");
    expect(await blocos()).toEqual([comTudo]);
  });

  it("dentro dela, o Ctrl+Z desfaz a fórmula aos poucos, sem a apagar, e segue no texto", async () => {
    await por(par("Texto."));
    await cursorNoFim();
    await p.digitar("X");
    await p.rodar("void porUmaEquacao()");
    await folego();
    await p.digitar("ab");
    await p.rodar("new Promise((f) => setTimeout(f, 600))");
    await p.digitar("cd");
    await p.tecla("Control+z");
    expect(await blocos()).toEqual([par("Texto.X", f("ab"))]);
    expect(await aberta()).toBe(true);
    await p.tecla("Control+z", "Control+z", "Control+z", "Control+z");
    expect(await blocos()).toEqual([par("Texto.")]);
  });

  it("a que ficou vazia some, e o cursor volta para onde estava", async () => {
    await por(par("Texto."));
    await cursorNoFim();
    await p.rodar("void porUmaEquacao()");
    await folego();
    expect(await aberta()).toBe(true);
    await p.tecla("Escape");
    await p.digitar("Fim");
    expect(await blocos()).toEqual([par("Texto.Fim")]);
  });

  it("as teclas do texto não agem nele com o cursor na fórmula", async () => {
    await por(par("Texto ", f("a"), "."), par("Outro."));
    await abrir(".formula");
    await p.digitar("@#/");
    await p.tecla("Alt+ArrowUp", "Alt+ArrowDown", "Alt+n", "Control+b", "Backspace", "Escape");
    const [um, outro, ...mais] = await blocos();
    expect([outro, ...mais]).toEqual([par("Outro.")]);
    expect((um as { trechos: unknown[] }).trechos).toHaveLength(3);
    expect((um as { trechos: unknown[] }).trechos[2]).toEqual({ texto: "." });
  });

  it("as setas entram nela e saem pela ponta, com o cursor do lado certo", async () => {
    await por(par("Ab", f("x"), "cd"));
    await cursorEm(3);
    await p.tecla("ArrowRight");
    await folego();
    expect(await aberta()).toBe(true);
    await p.tecla("ArrowRight", "ArrowRight");
    await folego();
    expect(await aberta()).toBe(false);
    await p.digitar("Z");
    await p.tecla("ArrowLeft", "ArrowLeft");
    await folego();
    expect(await aberta()).toBe(true);
    await p.tecla("ArrowLeft", "ArrowLeft");
    await folego();
    await p.digitar("Y");
    expect(await blocos()).toEqual([par("AbY", f("x"), "Zcd")]);
  });

  it("o Enter no meio da conta põe a linha ali, e a referência acompanha a linha dela", async () => {
    await por(eq("\\begin{aligned}a&=1\\\\b&=2\\end{aligned}", { numeracao: "cada linha", linhas: [{}, { id: "eq-b" }] }));
    await abrir(".equacao");
    await p.tecla("Control+Home", "End", "Enter");
    await p.digitar("9");
    const [b] = (await blocos()) as Array<{ formula: string; linhas: Array<{ id?: string }> }>;
    expect(b.formula.replace(/\s/g, "")).toBe("\\begin{aligned}a&=1\\\\&=9\\\\b&=2\\end{aligned}");
    expect(b.linhas.map((l) => l.id)).toEqual([undefined, undefined, "eq-b"]);
  });

  it("fechar o editor com a fórmula aberta não perde a última letra nem dá erro", async () => {
    await por(eq("a"));
    await abrir(".equacao");
    await p.digitar("+7");
    expect(await p.rodar("(() => { const b = blocos(); editor.destroy(); return b; })()")).toEqual([eq("a+7")]);
    expect(await aberta()).toBe(false);
  });

  // Os achados da revisão de fora.
  it("desfazer a equação que acabou de nascer não apaga o que vem depois dela", async () => {
    for (const depois of [par("Seguinte."), eq("b=2"), { tipo: "titulo", nivel: 1, trechos: [{ texto: "Título" }] } as Bloco]) {
      for (const letra of ["", "x"]) {
        await por(par("Um."), par(), depois, par("Fim."));
        await cursorEm(5);
        await p.rodar("void porUmaEquacao()");
        await folego();
        if (letra) await p.digitar(letra);
        await p.tecla("Control+z", ...(letra ? ["Control+z"] : []));
        expect(await blocos()).toEqual([par("Um."), par(), depois, par("Fim.")]);
        expect(await aberta()).toBe(false);
      }
    }
    await por(par("Com ", f("abc"), " vale."));
    await cursorEm(5);
    await p.rodar("void porUmaEquacao()");
    await folego();
    await p.tecla("Control+z");
    expect(await blocos()).toEqual([par("Com ", f("abc"), " vale.")]);
  });

  it("apagar pelo ⋯ a que está vazia só tira ela, e pôr na frase não dá erro", async () => {
    await por(eq("a"), par("Seguinte."));
    await abrir(".equacao");
    await p.tecla("Control+a", "Backspace");
    await p.rodar("void sessao().apagar()");
    expect(await blocos()).toEqual([par(), par("Seguinte.")]);
    await por(par("Com ", f("a"), f("d"), "."));
    await abrir(".formula");
    await p.tecla("Backspace");
    await p.rodar("void sessao().apagar()");
    expect(await blocos()).toEqual([par("Com ", f("d"), ".")]);
  });

  it("o LaTeX pela metade se guarda ao sair", async () => {
    for (const sair of [() => p.tecla("Escape"), () => p.clicar("#fora")]) {
      await por(eq("a"), par("Fim."));
      await abrir(".equacao");
      await p.rodar(`void (sessao().campo.comando("\\\\hspace", "\\\\hspace{#?}", "{"), sessao().campo.digitar("2"))`);
      await sair();
      expect(await blocos()).toEqual([eq("a\\hspace{2}"), par("Fim.")]);
    }
  });

  it("o Ctrl+Z dentro de um texto da fórmula não a fecha para quem escreve", async () => {
    await por(eq("a+\\text{se }x+b"));
    await abrir(".equacao");
    await p.tecla("Control+Home", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight");
    await p.digitar("k");
    const [b] = (await blocos()) as Array<{ formula: string }>;
    expect(b.formula).toContain("k");
    await p.tecla("Control+z");
    expect(await blocos()).toEqual([eq("a+\\text{se }x+b")]);
    expect(await p.rodar("[sessao().campo.fiel, sessao().ler().soPeloCodigo]")).toEqual([true, false]);
  });

  it("o Ctrl+Z no código também desfaz o que o painel mostra", async () => {
    await por(eq("E=mc^2"));
    await abrir(".equacao");
    await p.rodar("void sessao().mostrarOCodigo(true)");
    await p.rodar("void sessao().escreverOCodigo('E=mc^2{')");
    expect(await p.rodar("sessao().ler().erro")).toBe("Falta fechar uma chave }");
    await p.rodar("void sessao().andar('desfazer')");
    expect(await p.rodar("[sessao().ler().escrito, sessao().ler().erro]")).toEqual(["E=mc^2", null]);
  });

  it("o número de uma linha devolvido pelo Ctrl+Z não some de novo", async () => {
    const conta = eq("\\begin{aligned}a&=1\\\\b&=2\\end{aligned}", { numeracao: "cada linha" });
    await por(conta);
    await abrir(".equacao");
    await p.rodar("void sessao().numeroNaLinha(0, false)");
    await p.rodar("void sessao().andar('desfazer')");
    await p.rodar(String.raw`void (sessao().escreverOCodigo("\\begin{aligned}a&=1\\\\b&=2{\\end{aligned}"), sessao().escreverOCodigo("\\begin{aligned}a&=1\\\\b&=2{}\\end{aligned}"))`);
    expect(((await blocos())[0] as { linhas?: unknown }).linhas).toBeUndefined();
  });

  // ---- A química, as medidas e os atalhos da pessoa (R27e-1) ----

  const foco = () => p.rodar<string | null>("(() => document.activeElement.getAttribute('aria-label'))()");
  const linha = () => p.rodar<string | null>("(() => document.querySelector('.eq-linha-de-texto input')?.value ?? null)()");
  const formulas = async () => ((await blocos()) as Array<{ formula?: string }>).flatMap((b) => (b.formula === undefined ? [] : [b.formula]));
  const desenho = () => p.rodar<string>("sessao().campo.codigo()");

  it("um clique na reação abre a linha dela, o desenho muda a cada letra, e o Enter volta à fórmula", async () => {
    await por(eq("\\ce{2H2 + O2 -> 2H2O}"), par("Fim."));
    await p.clicar(".equacao .eq-desenho");
    await folego();
    await folego();
    expect([await foco(), await linha()]).toEqual(["Reação química", "2H2 + O2 -> 2H2O"]);
    await p.digitar(" ^");
    await folego();
    expect(await desenho()).toBe("\\ce{2H2 + O2 -> 2H2O ^}");
    await p.tecla("Enter");
    await folego();
    expect(await linha()).toBe(null);
    expect(await aberta()).toBe(true);
    await p.digitar("=x");
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["\\ce{2H2 + O2 -> 2H2O ^}=x"]);
  });

  it("na frase, um Enter fecha a fórmula, e o que se digita depois é do texto", async () => {
    await por(par("Com ", f("\\ce{2H2 + O2}")));
    await p.clicar(".formula .eq-desenho");
    await folego();
    await folego();
    expect(await foco()).toBe("Reação química");
    await p.digitar(" -> 2H2O");
    await p.tecla("Enter");
    expect(await aberta()).toBe(false);
    await p.digitar(" no fim.");
    expect(await blocos()).toEqual([par("Com ", f("\\ce{2H2 + O2 -> 2H2O}"), " no fim.")]);
    // Pela metade, a fórmula fica à vista, com o que falta.
    await p.clicar(".formula .eq-desenho");
    await folego();
    await folego();
    await p.digitar(" ->[");
    await folego();
    await p.tecla("Enter");
    expect(await aberta()).toBe(true);
    await p.tecla("Escape");
  });

  it("a reação pela metade guarda o que se escreveu, sem apagar o desenho nem comer o resto da fórmula", async () => {
    await por(eq("\\ce{A} + y"), par("Fim."));
    await abrir(".equacao");
    await p.rodar("void sessao().mudarAReacao()");
    await folego();
    await folego();
    expect(await linha()).toBe("A");
    await p.digitar(" ->[\\ce{I-");
    await folego();
    expect(await p.rodar("sessao().ler().reacao.erro")).toBe("Falta fechar uma chave }");
    expect(await desenho()).toContain("\\ce{A ->");
    expect(await formulas()).toEqual(["\\ce{A ->[\\ce{I-}}+y"]);
    await p.digitar("}] B");
    await folego();
    expect(await p.rodar("sessao().ler().reacao.erro")).toBe(null);
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["\\ce{A ->[\\ce{I-}] B}+y"]);
  });

  it("o Ctrl+Z na linha da química desfaz o que se escreveu nela, e a linha acompanha", async () => {
    await por(eq("\\ce{H2}"), par("Fim."));
    await p.clicar(".equacao .eq-desenho");
    await folego();
    await folego();
    await p.digitar("SO4");
    await folego();
    expect(await linha()).toBe("H2SO4");
    await p.tecla("Control+z");
    await folego();
    expect(await linha()).toBe("H2");
    expect(await formulas()).toEqual(["\\ce{H2}"]);
    await p.tecla("Control+y");
    await folego();
    expect(await linha()).toBe("H2SO4");
  });

  it("o Ctrl+Z que junta duas reações numa fecha a linha, em vez de passar a outra", async () => {
    const conta = "\\begin{aligned}\\ce{A &-> B}\\\\\\ce{C &-> D}\\end{aligned}";
    await por(eq(conta), par("Fim."));
    await abrir(".equacao");
    await p.tecla("Control+Home");
    await p.rodar("void sessao().mudarAReacao()");
    await folego();
    await folego();
    await p.digitar("2");
    await folego();
    await p.tecla("Control+z");
    await folego();
    expect(["A", "-> B", "A &-> B", null]).toContain(await linha());
    await p.tecla("Escape");
    expect(await formulas()).toEqual([conta]);
  });

  it("a reação em que nada se escreveu não fica na fórmula", async () => {
    for (const sair of [() => p.tecla("Escape"), () => p.clicar("#fora"), () => p.tecla("Enter", "Escape")]) {
      await por(eq("a"), par("Fim."));
      await abrir(".equacao");
      await p.rodar(`void sessao().campo.inserir("\\\\ce{#?}")`);
      await folego();
      await folego();
      expect(await foco()).toBe("Reação química");
      await sair();
      expect(await formulas()).toEqual(["a"]);
    }
  });

  it("um pedaço escolhido vira atalho, e a fórmula passa a dizer o nome dele", async () => {
    await p.rodar("void atalhos([])");
    await por(eq("x+y"), par("Fim."));
    await abrir(".equacao");
    await p.tecla("Shift+ArrowLeft", "Shift+ArrowLeft", "Shift+ArrowLeft");
    await folego();
    await p.rodar("void sessao().comecarOAtalho()");
    await folego();
    await folego();
    expect(await foco()).toBe("Nome do atalho");
    await p.digitar("alpha");
    await p.tecla("Enter");
    await folego();
    expect(await p.rodar("sessao().ler().atalhoNovo.erro")).toBe("Esse nome já é de outro sinal.");
    expect(await p.rodar("atalhos()")).toEqual([]);
    await p.tecla("Control+a");
    await p.digitar("\\soma");
    await p.tecla("Enter");
    await folego();
    expect(await p.rodar("atalhos()")).toEqual([{ nome: "soma", valor: "x+y" }]);
    await p.digitar("=1");
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["\\soma=1"]);
  });

  it("um atalho que muda redesenha a fórmula aberta, com o mesmo código", async () => {
    await p.rodar(`void atalhos([{ nome: "R", valor: "\\\\mathbb{R}" }])`);
    await por(eq("x\\in\\R"), par("Fim."));
    await abrir(".equacao");
    const antes = await p.rodar("document.querySelector('.apud-campo-da-formula').shadowRoot.textContent");
    await p.rodar(`void atalhos([{ nome: "R", valor: "Q+Q" }])`);
    await folego();
    expect(await p.rodar("document.querySelector('.apud-campo-da-formula').shadowRoot.textContent")).not.toBe(antes);
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["x\\in\\R"]);
    await p.rodar("void atalhos([])");
  });

  it("um \\newcommand colado na fórmula vira atalho, e a fórmula não muda", async () => {
    await p.rodar("void atalhos([])");
    await por(eq("a"), par("Fim."));
    await abrir(".equacao");
    await p.rodar(String.raw`void sessao().campo.colar("\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norma}[1]{\\|#1\\|}")`);
    await folego();
    expect(await p.rodar("atalhos()")).toEqual([
      { nome: "R", valor: "\\mathbb{R}" },
      { nome: "norma", valor: "\\|#1\\|", caixas: 1 },
    ]);
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["a"]);
    await p.rodar("void atalhos([])");
  });

  it("a peça que não tem caixas para clicar abre o código, com o cursor dentro dela", async () => {
    await p.rodar(`void atalhos([{ nome: "dobro", valor: "#1+#1", caixas: 1 }])`);
    await por(eq("\\dobro{x}"), par("Fim."));
    await p.clicar(".equacao .eq-desenho");
    await folego();
    await folego();
    expect(await foco()).toBe("Código LaTeX");
    await p.digitar("y");
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["\\dobro{yx}"]);
    await p.rodar("void atalhos([])");
  });

  it("o número que não se entende só avisa quando a pessoa sai da caixa dele", async () => {
    await por(eq("a"), par("Fim."));
    await abrir(".equacao");
    await p.rodar(`void sessao().campo.inserir("\\\\qty{#?}{#?}")`);
    await folego();
    await p.digitar("2k3");
    await folego();
    expect(await p.rodar("sessao().ler().aviso")).toBe(null);
    await p.tecla("Tab");
    await p.digitar("m");
    await p.tecla("Tab");
    await folego();
    expect(await p.rodar<string | null>("sessao().ler().aviso")).toMatch(/2k3/);
    await p.tecla("Escape");
    expect(await formulas()).toEqual(["a\\qty{2k3}{m}"]);
  });

  it("a busca mostra os atalhos da pessoa primeiro, e o nome da unidade entra na caixa dela", async () => {
    await p.rodar(`void atalhos([{ nome: "R", valor: "\\\\mathbb{R}" }])`);
    await por(eq("a"), par("Fim."));
    await abrir(".equacao");
    await p.digitar("\\");
    await folego();
    await p.digitar("R");
    await folego();
    await folego();
    expect(await p.rodar("(() => document.querySelector('.busca-de-formulas [role=option], [role=listbox] [role=option]')?.textContent ?? null)()")).toContain("R");
    await p.digitar(" ");
    await folego();
    await p.rodar(`void sessao().campo.inserir("\\\\qty{#?}{#?}")`);
    await folego();
    await p.digitar("5");
    await p.tecla("Tab");
    await p.digitar("\\kilo\\metre\\per\\second ");
    await folego();
    await p.tecla("Escape", "Escape");
    expect(await formulas()).toEqual(["a\\R\\qty{5}{km/s}"]);
    await p.rodar("void atalhos([])");
  });

  it("as ferramentas acompanham a fórmula da frase que passa para a linha de baixo", async () => {
    await por(par("Uma frase comprida, para a fórmula começar já perto do fim dela e não caber: ", f("a"), "."), par("Fim."));
    await p.rodar("void (document.getElementById('a').style.width = '640px')");
    await abrir(".formula");
    const lugares = () => p.rodar<number[]>("(() => { const r = document.querySelector('.formula math-field').getBoundingClientRect(), c = document.querySelector('.eq-cartao').getBoundingClientRect(); return [r.bottom, c.top - r.bottom]; })()");
    const [antes, folga] = await lugares();
    await p.digitar("+b+c+d+e+f+g+h+i");
    await folego();
    await folego();
    const [depois, folgaDepois] = await lugares();
    expect(depois).toBeGreaterThan(antes + 10);
    expect(Math.abs(folgaDepois - folga)).toBeLessThan(2);
    await p.rodar("void (document.getElementById('a').style.width = '')");
  });

  it("nenhum erro na página", () => expect(p.erros).toEqual([]));

  // R27o-6 (itens 47 a 49).
  it.each([
    ["R//2", "R/2"],
    ["a/b//c", "\\frac{a}{b/c}"],
    ["1//2/3", "\\frac{1/2}{3}"],
  ])("“%s”: duas barras escrevem a barra simples, e uma continua abrindo a fração", async (digitado, esperado) => {
    await por(par("Com "));
    await cursorNoFim();
    await p.rodar("void porUmaEquacao()");
    await folego();
    await p.digitar(digitado);
    await p.tecla("Escape");
    const [b] = (await blocos()) as unknown as [{ trechos: { formula?: string }[] }];
    expect(b.trechos.find((t) => t.formula)?.formula?.replace(/\s/g, "")).toBe(esperado);
  });

  it("um endereço colado com “//” não perde a barra", async () => {
    await por(par("Com "));
    await cursorNoFim();
    await p.rodar("void porUmaEquacao()");
    await folego();
    await p.rodar(`(() => { const d = new DataTransfer(); d.setData("text/plain", "\\\\text{http://a.b/c}"); const m = document.activeElement.closest("math-field") ?? document.activeElement; (m.shadowRoot?.activeElement ?? m).dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true, composed: true })); })()`);
    await folego();
    await p.tecla("Escape");
    expect(JSON.stringify(await blocos())).toContain("http://a.b/c");
  });

  it("o Esc num comando inteiro escreve o comando e fecha a fórmula, de uma vez; o que não é comando fica como foi digitado", async () => {
    for (const [digitado, esperado] of [
      ["\\lambda", /^\\lambda$/],
      ["\\lamb", /lamb/],
    ] as const) {
      await por(par("Com "));
      await cursorNoFim();
      await p.rodar("void porUmaEquacao()");
      await folego();
      await p.digitar(digitado);
      await folego();
      await p.tecla("Escape");
      expect(await aberta()).toBe(false);
      const [b] = (await blocos()) as unknown as [{ trechos: { formula?: string }[] }];
      expect(b.trechos.find((t) => t.formula)?.formula?.trim()).toMatch(esperado);
    }
  });

  it("a barra de símbolos não cobre a linha da pessoa nem a seguinte", async () => {
    await p.rodar(`void document.head.append(Object.assign(document.createElement("style"), { textContent: ".ProseMirror > p { line-height: 24px }" }))`);
    await por(par("Com ", f("a"), " vale. " + "Uma frase comprida que passa de uma linha para a outra. ".repeat(12)));
    await abrir(".formula");
    await p.rodar("new Promise((f) => setTimeout(f, 150))");
    const { linha, barra, formula } = await p.rodar<{ linha: number; barra: { top: number; bottom: number }; formula: { top: number; bottom: number } }>(`(() => {
      const r = (e) => { const { top, bottom } = e.getBoundingClientRect(); return { top, bottom }; };
      const f = document.querySelector(".formula");
      return { linha: parseFloat(getComputedStyle(f.parentElement).lineHeight) || 20, formula: r(f), barra: r(document.querySelector(".ap-janelinha, .eq-ferramentas")) };
    })()`);
    expect(barra.top >= formula.bottom + linha - 1 || barra.bottom <= formula.top + 1).toBe(true);
  });

  it("na última linha de um parágrafo, ela também não cobre o título que vem embaixo", async () => {
    await por(par("Com ", f("a"), "."), { tipo: "titulo", nivel: 1, trechos: [{ texto: "O título seguinte" }] } as Bloco, par("x"), par("y"));
    await abrir(".formula");
    await p.rodar("new Promise((f) => setTimeout(f, 150))");
    expect(await p.rodar(`(() => { const b = document.querySelector(".ap-janelinha, .eq-ferramentas").getBoundingClientRect(), t = document.querySelector("h1").getBoundingClientRect(); return b.top >= t.bottom - 1 || b.bottom <= t.top; })()`)).toBe(true);
  });

  it("a equação que não cabe na página leva a marca; as outras, não", async () => {
    await por(eq("a = b"), eq("c = d"));
    await p.rodar("void marcarAsLargas([1])");
    await folego();
    expect(await p.rodar("[...document.querySelectorAll('.equacao')].map((e) => !!e.querySelector('.eq-larga'))")).toEqual([false, true]);
    await p.rodar("void marcarAsLargas([])");
    await folego();
    expect(await p.rodar("document.querySelectorAll('.eq-larga').length")).toBe(0);
  });

  // R27s: no fim da tela, a linha de ferramentas cortava a marca.
  it("a marca que chega com a equação aberta no fim da tela aparece inteira", async () => {
    await por(par("x"), eq("a = b"), ...Array.from({ length: 40 }, () => par("y")));
    // As duas medidas são do tema, que esta página não carrega.
    await p.rodar(`void document.getElementById("a").setAttribute("style", "height: 200px; overflow: auto; --altura-32: 32px; --esp-4: 4px")`);
    await abrir(".equacao");
    await p.rodar("new Promise((f) => setTimeout(f, 150))");
    const sobra = `(() => { const a = document.getElementById("a"), e = document.querySelector(".equacao"); return e.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom; })()`;
    await p.rodar(`void (() => { const a = document.getElementById("a"); a.style.height = a.clientHeight + ${sobra} + "px"; a.scrollTop = 0; })()`);
    expect(Math.abs(await p.rodar<number>(sobra))).toBeLessThan(2);
    await p.rodar("void marcarAsLargas([1])");
    await folego();
    const [marca, barra] = await p.rodar<number[]>(`[document.querySelector(".eq-larga").getBoundingClientRect().bottom, document.querySelector(".eq-ferramentas-lugar").getBoundingClientRect().top]`);
    expect(marca).toBeLessThanOrEqual(barra + 0.5);
    await p.tecla("Escape");
    await p.rodar(`void document.getElementById("a").removeAttribute("style")`);
  });

  // R27s: a peça os começava no meio da conta.
  it("o til e o chapéu largos cobrem todas as letras, na equação fechada e na aberta", async () => {
    const medidas = (raiz: string) =>
      p.rodar<number[][]>(`[...${raiz}.querySelectorAll(".ML__stretchy")].map((t) => { const c = t.closest(".ML__vlist").getBoundingClientRect(), r = t.getBoundingClientRect(); return [r.left - c.left, c.right - r.right]; })`);
    await por(eq("\\widehat{ABC} + \\widetilde{xyz}"));
    const conferir = (m: number[][]) => {
      expect(m).toHaveLength(2);
      for (const lado of m.flat()) expect(Math.abs(lado)).toBeLessThan(1);
    };
    conferir(await medidas(`document.querySelector(".eq-desenho")`));
    await abrir(".equacao");
    conferir(await medidas(`document.querySelector("math-field").shadowRoot`));
    await p.tecla("Escape");
  });

  // A R27o-1 viu: a vírgula depois de uma fórmula caía sozinha para a linha de baixo.
  it("a vírgula e o parêntese colados numa fórmula ficam na linha dela, e uma fórmula larga com vírgula ainda rola", async () => {
    const enche = (k: number) => `Umas palavras para encher a linha ${"i".repeat(k)}`;
    const ks = Array.from({ length: 120 }, (_, k) => k);
    await por(...ks.map((k) => par(`${enche(k)} `, f("x+y"), ", e segue.")), ...ks.map((k) => par(`${enche(k)} (`, f("\\frac{a}{b}"), ") e segue.")));
    await p.rodar("new Promise((f) => setTimeout(f, 100))");
    const sozinhos = await p.rodar<number>(`[...document.querySelectorAll(".formula")].filter((e) => {
      const letra = (no, i) => { const r = document.createRange(); r.setStart(no, i); r.setEnd(no, i + 1); return r.getBoundingClientRect(); };
      const texto = (no) => no.nodeType === 3 ? no : document.createTreeWalker(no, 4).nextNode();
      let depois = e.nextSibling; while (depois && !depois.textContent) depois = depois.nextSibling;
      const d = e.querySelector(".ML__latex").getBoundingClientRect(), antes = e.previousSibling;
      return letra(texto(depois), 0).left < d.left || (antes.data.endsWith("(") && letra(antes, antes.length - 1).left > d.left);
    }).length`);
    expect(sozinhos).toBe(0);
    await por(par("Com ", f(Array.from({ length: 60 }, (_, i) => `x_{${i}}`).join("+")), ", fim."));
    await p.rodar("new Promise((f) => setTimeout(f, 100))");
    expect(await p.rodar(`(() => { const e = document.querySelector(".formula"); return [e.hasAttribute("data-larga"), e.scrollWidth > e.clientWidth]; })()`)).toEqual([true, true]);
  });
});
