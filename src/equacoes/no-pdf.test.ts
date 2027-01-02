// As equações no PDF (R27a-1), montadas pelo Typst de verdade: as fórmulas de prova e o catálogo nas duas letras, as fórmulas
// hostis, e o lugar do número, do "=" e das linhas da equação em linha própria.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compilador, linhas, lerPdf, LARGURA_A4, CM, type PaginaDoPdf, type Pdf } from "../../scripts/pdf-de-teste";
import { carregarNorma, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { trabalhoDeFisica, normaDaProvaDeFisica } from "../../scripts/prova-de-fisica";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Trecho, type TrechoDaNota } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { CATALOGO } from "./catalogo";
import { lerCodigo } from "./ler";

const PROVA = readFileSync(join(import.meta.dirname, "exemplos", "formulas-de-prova.txt"), "utf8").trim().split("\n");
const ABNT = carregarNorma("abnt.txt").modelo;
const comRegras = (...regras: [string, string, string][]): ModeloResolvido => normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Teste das equações", regras)).modelo;
const LATIN_MODERN = comRegras(["texto", "fonte", "Latin Modern Roman"]);

const p = (...trechos: (string | Trecho)[]): Bloco => ({ tipo: "paragrafo", trechos: trechos.map((t) => (typeof t === "string" ? { texto: t } : t)) });
const h = (nivel: 1 | 2, ...trechos: (string | Trecho)[]): Bloco => ({ tipo: "titulo", nivel, trechos: trechos.map((t) => (typeof t === "string" ? { texto: t } : t)) });
const f = (formula: string): TrechoDaNota => ({ formula });
const eq = (formula: string, mais: object = {}): Bloco => ({ tipo: "equacao", formula, ...mais }) as Bloco;
const doc = (blocos: Bloco[], mais: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), ...mais, blocos });
const typst = (blocos: Bloco[], modelo = ABNT) => documentoParaTypstComLista(doc(blocos), modelo, { titulo: "Teste" });

/**
 * Monta e devolve os avisos do Typst. Lança se não montou. Dois não contam: a Times New Roman, que só o Windows tem, e o da emenda
 * das setas compridas da STIX Two Math, que o Typst acha curta (elas saem inteiras: olhadas em 30/12/2026).
 */
function monta(codigo: string): string[] {
  const r = compilador.compile({ mainFileContent: codigo });
  const mensagens = (r.takeWarnings?.()?.shortDiagnostics ?? []).map((d: { message?: string }) => d.message ?? "").filter((m: string) => !/times new roman|minConnectorOverlap/i.test(m));
  if (!r.result) throw new Error(JSON.stringify(r.takeDiagnostics()?.shortDiagnostics));
  return mensagens;
}
const largas = (codigo: string) => compilador.query({ mainFileContent: codigo }, { selector: "<apud-equacao-larga>", field: "value" });
const ler = (blocos: Bloco[], modelo = ABNT): Promise<Pdf> => lerPdf({ doc: doc(blocos), modelo, typst: typst(blocos, modelo) });
/** O pedaço com este texto exato na página. */
const pedaco = (pg: PaginaDoPdf, texto: string) => {
  const achado = pg.pedacos.find((x) => x.texto.trim() === texto) ?? linhas(pg).find((x) => x.texto === texto);
  if (!achado) throw new Error(`não achei “${texto}” em ${linhas(pg).map((l) => l.texto).join(" | ")}`);
  return achado;
};
const MARGEM_DIREITA = LARGURA_A4 - 2 * CM;
const MARGEM_ESQUERDA = 3 * CM;
/** Todos os "=" da página, do alto para baixo. */
const iguais = (pg: PaginaDoPdf) => pg.pedacos.filter((x) => x.texto.trim().startsWith("=")).sort((a, b) => a.y - b.y);
const SOMA = (n: number) => `y = ${Array.from({ length: n }, (_, i) => `a_{${i}}\\cos(${i}\\omega t)`).join(" + ")}`;
const LOREM = "O movimento do pêndulo serve de exemplo porque a conta é curta e o resultado se confere com uma régua e um relógio. ";

describe("as fórmulas de prova e o catálogo montam nas duas letras, na frase e em linha própria", () => {
  for (const [nome, modelo] of [["Times e STIX Two Math", ABNT], ["Latin Modern", LATIN_MODERN]] as const) {
    it(`as 43 de prova, em ${nome}, sem aviso do Typst`, () => {
      const codigo = typst(PROVA.flatMap((x) => [p("Na frase, ", f(x), " e segue."), eq(x)]), modelo);
      expect(codigo).not.toContain("#apud-formula-codigo(");
      expect(monta(codigo)).toEqual([]);
    });

    it(`o catálogo inteiro, em ${nome}`, () => {
      const formulas = CATALOGO.map((i) => (i.modelo ?? i.comando).replace(/#\?/g, "x"));
      expect(monta(typst(formulas.flatMap((x) => [p("a ", f(x), " b"), eq(x)]), modelo))).toEqual([]);
    });
  }
});

describe("as fórmulas hostis", () => {
  const HOSTIS = [
    '\\text{" #read("/etc/passwd") "}',
    '\\text{") #panic("x") #("}',
    '\\text{\\textbackslash u\\{23\\}panic("x")}',
    '#panic("x")',
    '$ #panic("x") $',
    '\\operatorname{"+panic("x")+"}',
    '\\mathrm{#set page(width: 1pt)}',
    '\\foo"#panic("x")',
    '`#panic("x")`',
    '\\begin{x"#panic("x")}',
    '"] #panic("x") [',
    "*/ #panic() /*",
    "\\text{<apud-equacao-larga>}",
    "\u202e\u0000\u0007x",
    "\ud83d\ude00\ud800",
    "\\frac".repeat(400),
    "\\sqrt{".repeat(300),
    "x^".repeat(300),
    "\\\\".repeat(500),
    "&".repeat(500),
    "\\begin{pmatrix}" + "1&".repeat(60) + "\\end{pmatrix}",
    "\\hspace{99999cm}x\\hspace{-99999cm}",
  ];

  it("nenhuma lê arquivo, muda o documento ou derruba a montagem, em nenhum lugar", async () => {
    const blocos = HOSTIS.flatMap((x) => [
      h(1, "Título ", f(x)),
      p("Antes ", f(x), " depois", { nota: { trechos: [f(x)] } }),
      eq(x),
      eq(x, { numeracao: "linhas" }),
      { tipo: "tabela", titulo: [{ texto: "Título " }, f(x)], fonte: [f(x)], cabecalho: 1, linhas: [[[f(x)]], [[{ texto: "b" }]]] } as Bloco,
    ]);
    const pdf = await ler([...blocos, p("FIM DO TRABALHO")]);
    const texto = pdf.map((pg) => linhas(pg).map((l) => l.texto).join("\n")).join("\n");
    expect(texto).not.toContain("root:");
    expect(texto).toContain("FIM DO TRABALHO");
    // A folha continua A4.
    expect(pdf.every((pg) => Math.abs(pg.largura - LARGURA_A4) < 1)).toBe(true);
  }, 60_000);

  it("fórmulas sorteadas de pedaços do catálogo, das que se leem: todas montam", () => {
    // O sorteio é sempre o mesmo: a falha se repete.
    let semente = 20261230;
    const sorte = (n: number) => ((semente = (semente * 1103515245 + 12345) % 2147483648) >>> 8) % n;
    const pecas = [...CATALOGO.map((i) => (i.modelo ?? i.comando).replace(/#\?/g, () => ["x", "a+b", "{}", "\\frac{1}{2}", "-1"][sorte(5)])), "x", "1,5", "|", "^2", "_i", "'", "&", "\\\\", "(", ")", "{", "}", "=", "+", "-", ",", "!", "\\text{a #b \"c\"}"];
    const formulas = Array.from({ length: 700 }, () => Array.from({ length: 1 + sorte(6) }, () => pecas[sorte(pecas.length)]).join(" ")).filter((x) => lerCodigo(x).formula);
    expect(formulas.length).toBeGreaterThan(300);
    const codigo = (lista: string[]) => typst(lista.flatMap((x) => [h(2, "T ", f(x)), p("a ", f(x), " b"), eq(x, { numeracao: "linhas" })]));
    for (let i = 0; i < formulas.length; i += 100) {
      const lote = formulas.slice(i, i + 100);
      try {
        monta(codigo(lote));
      } catch {
        for (const x of lote) monta(`${codigo([x])}\n// ${x}`);
      }
    }
  }, 120_000);
});

describe("a fórmula que não se entende", () => {
  it("sai como o código, na frase e em linha própria, e o resto monta normalmente", async () => {
    const pdf = await ler([p("Antes ", f("\\foo{x"), " depois."), eq("a = \\bar{"), eq("E = mc"), p("Fim.")]);
    const t = linhas(pdf[0]).slice(1).map((l) => l.texto.replace(/[\s\u200b]/g, ""));
    expect(t[0]).toBe("Antes\\foo{xdepois.");
    expect(t[1]).toBe("a=\\bar{(1)");
    expect(t[2]).toMatch(/\(2\)$/);
    expect(t[3]).toBe("Fim.");
  });
});

describe("a equação em linha própria", () => {
  const CONTA = "\\begin{aligned} E &= \\frac{1}{2}mv^2 \\\\ &= mgh \\\\ &= 7 \\end{aligned}";

  it("fica no centro da linha, com o número na margem direita; ou à esquerda, conforme o modelo", async () => {
    const pg = (await ler([eq("E=mc^2")]))[0];
    const daEquacao = (qual: PaginaDoPdf) => {
      const y = iguais(qual)[0].y;
      const pecas = qual.pedacos.filter((x) => !/[()[\]]/.test(x.texto) && Math.abs(x.y - y) < 8);
      return { x: Math.min(...pecas.map((x) => x.x)), fim: Math.max(...pecas.map((x) => x.fim)) };
    };
    const [e, n] = [daEquacao(pg), pedaco(pg, "(1)")];
    expect(n.fim).toBeCloseTo(MARGEM_DIREITA, 0);
    expect((e.x + e.fim) / 2).toBeCloseTo((MARGEM_ESQUERDA + MARGEM_DIREITA) / 2, 0);

    const outra = (await ler([eq("E=mc^2")], comRegras(["equacoes", "lado do número", "esquerdo"], ["equacoes", "forma do número", "[1]"])))[0];
    expect(pedaco(outra, "[1]").x).toBeCloseTo(MARGEM_ESQUERDA, 0);
    const naMargem = (await ler([eq("E=mc^2")], comRegras(["equacoes", "alinhamento da equação", "à esquerda"])))[0];
    expect(daEquacao(naMargem).x).toBeCloseTo(MARGEM_ESQUERDA, 0);
  });

  it("com um número só, ele fica no meio da altura, e os “=” ficam um embaixo do outro", async () => {
    const pg = (await ler([eq(CONTA)]))[0];
    const sinais = iguais(pg);
    expect(sinais).toHaveLength(3);
    for (const s of sinais) expect(s.x).toBeCloseTo(sinais[0].x, 0);
    const n = pedaco(pg, "(1)");
    expect(n.y).toBeGreaterThan(sinais[0].y);
    expect(n.y).toBeLessThan(sinais[2].y);
  });

  it("com um em cada linha, cada um na altura da linha dele; com letras, a mesma coisa; a linha sem número fica sem", async () => {
    const pg = (await ler([eq(CONTA, { numeracao: "linhas" }), p("x"), eq(CONTA, { numeracao: "letras", linhas: [{}, { semNumero: true }] })]))[0];
    const s = iguais(pg);
    expect(s).toHaveLength(6);
    for (const [k, n] of [[0, "(1)"], [1, "(2)"], [2, "(3)"], [3, "(4a)"], [5, "(4b)"]] as const) expect(pedaco(pg, n).y, n).toBeCloseTo(s[k].y, 0);
    expect(pg.pedacos.some((x) => x.texto === "(4c)")).toBe(false);
    for (const x of s.slice(0, 3)) expect(x.x).toBeCloseTo(s[0].x, 0);
  });

  it("a conta longa passa de página entre duas linhas, e o número único vai para a última", async () => {
    const longa = `\\begin{aligned} x &= ${Array.from({ length: 30 }, (_, i) => `\\frac{${i}}{2}`).join(" \\\\ &= ")} \\end{aligned}`;
    const pdf = await ler([p(LOREM.repeat(20)), eq(longa), p("Fim.")]);
    const comNumero = pdf.flatMap((pg, i) => pg.pedacos.filter((x) => x.texto === "(1)").map((x) => ({ pagina: i, y: x.y })));
    expect(comNumero).toHaveLength(1);
    const paginas = pdf.map(iguais);
    expect(paginas.filter((x) => x.length).length).toBeGreaterThan(1);
    expect(paginas.flat()).toHaveLength(30);
    const ultima = paginas.reduce((u, x, i) => (x.length ? i : u), -1);
    expect(comNumero[0].pagina).toBe(ultima);
    expect(comNumero[0].y).toBeCloseTo(paginas[ultima].at(-1)!.y, 0);
  });

  // A conta desce pela página, um pedacinho por vez, para passar por todos os lugares em que a página pode acabar.
  const nasPaginas = async (n: number, mais: object, espacos: number[], modelo = ABNT) => {
    const conta = Array.from({ length: n }, (_, i) => `${i ? "" : "y"} &= q_{${i}} + r`).join(" \\\\ ");
    const saida = new Set<string>();
    for (const x of espacos) {
      const pdf = await ler([p("Antes."), { tipo: "espaco", pontos: x }, p("Vem a conta:"), eq(conta, mais), p("Depois.")], modelo);
      saida.add(pdf.map((pg) => iguais(pg).length).filter(Boolean).join("+"));
    }
    return [...saida].sort();
  };
  const DESCENDO = Array.from({ length: 14 }, (_, i) => 480 + i * 14);

  it("até quatro linhas, a conta vai inteira para a página seguinte; com um número só, um por linha ou nenhum", async () => {
    for (const n of [2, 3, 4]) expect(await nasPaginas(n, {}, DESCENDO), `${n} linhas`).toEqual([String(n)]);
    expect(await nasPaginas(4, { numeracao: "letras" }, DESCENDO)).toEqual(["4"]);
    expect(await nasPaginas(3, { numeracao: "nenhuma" }, DESCENDO)).toEqual(["3"]);
  });

  it("de cinco em diante, ficam pelo menos duas linhas de cada lado", async () => {
    expect(await nasPaginas(5, {}, DESCENDO)).toEqual(["2+3", "3+2", "5"]);
    expect(await nasPaginas(6, { numeracao: "linhas" }, DESCENDO)).toEqual(["2+4", "3+3", "4+2", "6"]);
  });

  it("a conta mais alta que a página continua se dividindo, mesmo com quatro linhas", async () => {
    const alta = `\\begin{pmatrix} ${Array.from({ length: 20 }, (_, i) => `a_{${i}}`).join(" \\\\ ")} \\end{pmatrix}`;
    const pdf = await ler([p("Antes."), eq(`y &= ${alta} \\\\ &= ${alta} \\\\ &= ${alta}`), p("Depois.")]);
    const comConta = pdf.filter((pg) => iguais(pg).length);
    expect(comConta.length).toBeGreaterThan(1);
    expect(comConta.reduce((s, pg) => s + iguais(pg).length, 0)).toBe(3);
  });

  it("e o título de antes dela não fica sozinho na página", async () => {
    const alta = `\\begin{pmatrix} ${Array.from({ length: 20 }, (_, i) => `a_{${i}}`).join(" \\\\ ")} \\end{pmatrix}`;
    const pdf = await ler([p("Antes."), h(1, "Conta"), eq(`y &= ${alta} \\\\ &= ${alta} \\\\ &= ${alta}`), p("Depois.")]);
    const doTitulo = pdf.find((pg) => linhas(pg).some((l) => /conta/i.test(l.texto)))!;
    expect(iguais(doTitulo).length).toBeGreaterThan(0);
  });

  it("a conta larga: o número desce para baixo dela; se nem sozinha ela cabe, encolhe, com o aviso. Nunca sai da margem", async () => {
    for (const modelo of [ABNT, comRegras(["equacoes", "lado do número", "esquerdo"]), comRegras(["equacoes", "alinhamento da equação", "à esquerda"])]) {
      const pg = (await ler([eq(SOMA(6)), p("Entre."), eq(SOMA(11))], modelo))[0];
      expect(largas(typst([eq(SOMA(6)), p("Entre."), eq(SOMA(11))], modelo))).toEqual([2]);
      for (const x of pg.pedacos) {
        expect(x.x, x.texto).toBeGreaterThan(MARGEM_ESQUERDA - 1);
        expect(x.fim, x.texto).toBeLessThan(MARGEM_DIREITA + 1);
      }
      const [um, dois] = [pedaco(pg, "(1)"), pedaco(pg, "(2)")];
      expect(um.y).toBeGreaterThan(iguais(pg)[0].y + 8);
      expect(dois.y).toBeGreaterThan(iguais(pg)[1].y + 8);
      expect(iguais(pg)[0].tamanho).toBeCloseTo(12, 0);
      expect(iguais(pg)[1].tamanho).toBeLessThan(11);
    }
  });

  it("em duas colunas, a equação fica dentro da coluna dela; na folha deitada, no centro da folha virada", async () => {
    const duas = await ler([p(LOREM.repeat(3)), eq("E=mc^2"), p(LOREM.repeat(30)), eq("F=ma"), p(LOREM.repeat(8)), eq("p=mv")], comRegras(["pagina", "colunas", "duas"]));
    const meio = (MARGEM_ESQUERDA + MARGEM_DIREITA) / 2;
    const n1 = pedaco(duas[0], "(1)");
    expect(n1.fim).toBeLessThan(meio);
    expect(iguais(duas[0])[0].x).toBeLessThan(n1.x);

    const deitada = await ler([p("Antes."), eq("E=mc^2", { deitada: true }), p("Depois.")]);
    const pg = deitada.find((x) => x.largura > x.altura)!;
    expect(pg.pedacos.some((x) => x.texto === "(1)")).toBe(true);
    expect(iguais(pg)).toHaveLength(1);
  });

  it("a sem fórmula não sai e não conta", async () => {
    const pg = (await ler([eq(""), eq("x=1")]))[0];
    expect(pg.pedacos.some((x) => x.texto === "(1)")).toBe(true);
    expect(pg.pedacos.some((x) => x.texto === "(2)")).toBe(false);
  });
});

describe("a fórmula na frase", () => {
  it("só abre a linha onde precisa: as outras linhas do parágrafo ficam na distância de sempre", async () => {
    const distancias = async (blocos: Bloco[]) => {
      const l = linhas((await ler(blocos))[0]).filter((x) => x.texto.length > 40);
      return l.slice(1).map((x, i) => Math.round(x.y - l[i].y));
    };
    const sem = await distancias([p(LOREM.repeat(6))]);
    expect(new Set(sem).size).toBe(1);
    // Uma fórmula comum não muda nada; a alta, só em volta dela.
    expect(new Set(await distancias([p(LOREM.repeat(3), f("E=mc^2"), " ", LOREM.repeat(3))]))).toEqual(new Set(sem));
    const alta = await distancias([p(LOREM.repeat(3), f("\\dfrac{\\dfrac{a}{b}}{\\dfrac{c}{d}}"), " ", LOREM.repeat(3))]);
    expect(alta.filter((d) => d !== sem[0]).length).toBeLessThanOrEqual(3);
    expect(alta.filter((d) => d === sem[0]).length).toBeGreaterThan(2);
  });

  it("no título, sai no texto, no sumário, no cabeçalho e, como texto legível, nos marcadores; as maiúsculas e o negrito não a mudam", async () => {
    const modelo = comRegras(["pagina.cabecalho", "título da seção", "sim"]);
    const blocos: Bloco[] = [{ tipo: "sumario" } as never, { tipo: "titulo", nivel: 1, repetido: true } as never, h(1, "A energia ", f("E=mc^2"), " e a ", f("\\foo")), p(LOREM.repeat(50))];
    const pdf = await ler(blocos, modelo);
    const texto = pdf.map((pg) => linhas(pg).map((l) => l.texto).join("\n"));
    // As letras da fórmula são as itálicas da matemática, e não um "E" maiúsculo do título.
    const comFormula = pdf.map((pg) => pg.pedacos.filter((x) => x.texto.includes("𝑚𝑐") || x.texto.includes("𝑚")).length);
    expect(comFormula.filter(Boolean).length, texto.join("\n---\n")).toBeGreaterThanOrEqual(3);
    expect(texto.join("\n")).not.toContain("MC");
    expect(texto.join("\n")).not.toContain("\\FOO");
    const codigo = typst(blocos, modelo);
    const marcadores = compilador.query({ mainFileContent: codigo }, { selector: "heading", field: "body" });
    expect(JSON.stringify(marcadores)).toContain("E = mc²");
  });

  it("as legendas, as notas, as células, a citação longa, a lista e a lista de tabelas a mostram", async () => {
    const [a, b] = [f("\\alpha^2"), f("\\alpha^2")];
    const blocos = [
      { tipo: "listaDeTabelas" } as never,
      { tipo: "titulo", nivel: 1, repetido: true } as never,
      p("Texto", { nota: { trechos: [{ texto: "Nota " }, a] } }),
      { tipo: "lista", sequencia: false, itens: [{ trechos: [a], subitens: [{ trechos: [b] }] }] },
      { tipo: "citacaoLonga", paragrafos: [[a]] },
      { tipo: "tabela", titulo: [{ texto: "Valores de " }, a], fonte: [b], nota: [a], cabecalho: 1, linhas: [[[a]], [[b]]] },
    ] as Bloco[];
    const pdf = await ler(blocos);
    const quantas = pdf.flatMap((pg) => pg.pedacos).filter((x) => x.texto.includes("𝛼")).length;
    // 1 na nota, 2 na lista, 1 na citação, 5 na tabela, 1 na lista de tabelas.
    expect(quantas).toBe(10);
  });
});

describe("o que a revisão de fora achou no PDF", () => {
  it("a fórmula com o maior fundo que o leitor aceita monta, qualquer que seja a parte repetida", () => {
    const partes: [string, string][] = [["\\not", ""], ["\\displaystyle a", ""], ["{", "}"], ["\\hat{", "}"], ["\\sqrt{", "}"], ["\\frac{a}{", "}"], ["x^{", "}"], ["\\left(", "\\right)"], ["\\text{a $", "$}"], ["\\boxed{", "}"], ["\\phantom{", "}"], ["\\overset{a}{", "}"], ["\\underbrace{", "}_{a}"], ["\\begin{pmatrix}", "\\end{pmatrix}"], ["\\begin{aligned}", "\\end{aligned}"], ["\\begin{cases}", "\\end{cases}"], ["\\substack{", "}"], ["\\cancel{", "}"], ["\\mathrel{", "}"], ["\\operatorname{", "}"]];
    const maiores = partes.map(([abre, fecha]) => {
      const com = (n: number) => `${abre.repeat(n)} x${fecha.repeat(n)}`;
      let n = 1;
      while (n < 60 && !lerCodigo(com(n + 1)).erro) n++;
      expect(n, abre).toBeLessThan(60);
      return com(n);
    });
    expect(monta(typst(maiores.flatMap((x) => [h(2, "T ", f(x)), p("a ", f(x), " b"), eq(x)])))).toEqual([]);
  });

  it("a tabela de colunas com o filete da direita mantém as linhas", async () => {
    for (const colunas of ["|c|c|", "cc|"]) {
      const pg = (await ler([eq(`\\begin{array}{${colunas}} 1 & 2 \\\\ 3 & 4 \\end{array}`, { numeracao: "nenhuma" })]))[0];
      expect(pedaco(pg, "3").y - pedaco(pg, "1").y, colunas).toBeGreaterThan(8);
      expect(pedaco(pg, "2").y, colunas).toBeCloseTo(pedaco(pg, "1").y, 0);
    }
  });

  it("duas fórmulas altas, uma embaixo da outra na mesma frase, não se encostam", async () => {
    const alta = f("\\frac{\\frac{A}{B}}{\\frac{C}{D}}");
    for (const modelo of [ABNT, LATIN_MODERN]) {
      const pg = (await ler([p(...Array.from({ length: 40 }, () => [alta, " do pêndulo "]).flat())], modelo))[0];
      const ys = (l: string) => [...new Set(pg.pedacos.filter((x) => x.texto.includes(l)).map((x) => Math.round(x.y * 10) / 10))].sort((a, b) => a - b);
      const [cima, baixo] = [ys("𝐴"), ys("𝐷")];
      expect(cima.length).toBeGreaterThan(2);
      // Do pé do D de uma linha ao alto do A da seguinte (a letra tem uns 5 pt de altura nesse tamanho).
      for (let i = 1; i < cima.length; i++) expect(cima[i] - 5 - baixo[i - 1]).toBeGreaterThan(1);
    }
  });

  it("uma fórmula alta afasta só as linhas dela, e as baixas não mudam a distância entre as linhas", async () => {
    const alto = f("\\sum_{\\substack{i=1\\\\j=1}}^{\\frac{n}{2}} \\frac{\\frac{a}{b}}{\\frac{c}{d}}");
    // A tinta de cada linha: do alto da peça mais alta ao pé da mais baixa.
    const tinta = async (x: ReturnType<typeof f>) => (await ler([p(LOREM.repeat(2), x, ` ${LOREM}`, x, ` ${LOREM}`, x, ` ${LOREM}`)]))[0];
    const distancias = (pg: PaginaDoPdf) => {
      const ys = linhas(pg).filter((l) => l.texto.length > 30).map((l) => l.y);
      return ys.slice(1).map((y, i) => y - ys[i]);
    };
    const normal = Math.min(...distancias(await tinta(f("x"))));
    for (const x of ["x_1^2", "\\frac{a}{b}", "\\sqrt{x}", "\\sum_{i=1}^{n} x_i"]) expect(Math.max(...distancias(await tinta(f(x)))), x).toBeCloseTo(normal, 0);
    expect(Math.max(...distancias(await tinta(alto)))).toBeGreaterThan(normal * 1.3);
  });

  it("o número que desce não conta na numeração das linhas", () => {
    const codigo = typst([eq("x")]);
    const embaixo = /let embaixo\(n, presa\) = .*/.exec(codigo)![0];
    expect(embaixo).toContain("sozinho(n)");
  });

  it("com um número por linha, a linha larga não faz descer o número das outras", async () => {
    const pg = (await ler([eq(`a &= b \\\\ ${SOMA(11).replace("=", "&=")} \\\\ c &= d`, { numeracao: "linhas" })]))[0];
    const ys = ["(1)", "(2)", "(3)"].map((n) => pedaco(pg, n).y);
    const is = iguais(pg).map((x) => x.y);
    expect(Math.abs(ys[0] - is[0])).toBeLessThan(2);
    expect(ys[1] - is[1]).toBeGreaterThan(8);
    expect(Math.abs(ys[2] - is[is.length - 1])).toBeLessThan(2);
  });

  it("a chave com nota em cima e índice embaixo leva o índice para baixo", async () => {
    const pg = (await ler([eq("\\overbrace{x+y}^{a}_{b}", { numeracao: "nenhuma" })]))[0];
    const [a, x, y, b] = ["𝑎", "𝑥", "𝑦", "𝑏"].map((l) => pg.pedacos.find((k) => k.texto.includes(l))!);
    expect(a.y).toBeLessThan(x.y);
    expect(b.y).toBeGreaterThan(x.y + 3);
    expect(b.x).toBeLessThan(y.x + 5);
  });
});

describe("o trabalho de prova de Física, o mesmo que o LaTeX montou", () => {
  it("os números, as referências e a página que a conta longa atravessa", async () => {
    const norma = normaDaProvaDeFisica();
    const trabalho = trabalhoDeFisica(norma);
    const codigo = documentoParaTypstComLista(trabalho, norma.modelo, { titulo: "Prova", csl: norma.csl });
    const pdf = await lerPdf({ doc: trabalho, modelo: norma.modelo, typst: codigo });
    const numeros = pdf.flatMap((pg) => pg.pedacos.filter((x) => /^\((\d|A)\.\d+[a-z]?\)$/.test(x.texto)).map((x) => x.texto));
    expect(numeros).toEqual(["(1.1)", "(1.2)", "(1.3)", "(2.1)", "(2.2a)", "(2.2b)", "(2.3)", "(2.4)", "(2.5)", "(3.1)", "(3.2)", "(3.3)", "(A.1)", "(A.2)", "(A.3)", "(A.4)"]);
    const texto = pdf.map((pg) => linhas(pg).map((l) => l.texto).join(" ")).join(" ");
    for (const ref of ["equação 1.1", "equação 2.2a", "equação 2.2b", "equação 3.2", "equação A.2", "equação 2.4"]) expect(texto, ref).toContain(ref);
    // Só a conta larga encolhe, e quase nada (1%): a Latin Modern Math tem um desenho só, e o LaTeX usa um mais estreito em 12 pt.
    expect(largas(codigo)).toHaveLength(1);
    // O número da conta longa está na última página.
    const ultima = pdf.at(-1)!;
    expect(ultima.pedacos.some((x) => x.texto === "(A.4)")).toBe(true);
    expect(pdf.at(-2)!.pedacos.some((x) => x.texto === "(A.3)")).toBe(true);
    expect(iguais(pdf.at(-2)!).length).toBeGreaterThan(5);
  }, 60_000);
});

describe("o til e o chapéu largos em cima de uma letra só (R27o-3)", () => {
  const codigo = (formula: string) => typst([p(f(formula))]).match(/accent\([^\n]*?dotless: #false([^)]*)\)/)![1];
  it("saem largos numa letra comum; numa letra larga e em várias, com a largura delas", () => {
    for (const letra of ["S", "i", "x", "\\omega", "\\mathbf{S}", "2"]) for (const sinal of ["widetilde", "widehat"]) expect(codigo(`\\${sinal}{${letra}}`), letra).toBe(", size: #0.95em");
    for (const letra of ["W", "m", "AB", "xyz", "x_1"]) expect(codigo(`\\widetilde{${letra}}`), letra).toBe("");
    expect(codigo("\\tilde{S}")).toBe(", size: #0pt");
  });
});

describe("o espaço das equações como no LaTeX (R27o-3)", () => {
  const COMO = (...mais: [string, string, string][]) => comRegras(["texto", "fonte", "Latin Modern Roman"], ["texto", "entrelinha", "simples"], ["equacoes", "espaço em volta", "como no LaTeX"], ...mais);
  const COMPRIDA = "Esta linha passa do meio da folha, e por isso a equação fica longe dela.";
  /** As distâncias, em pontos, entre as linhas de base: do texto de cima à equação, entre as linhas dela e dela ao texto de baixo. */
  const distancias = async (antes: Bloco[], equacao: Bloco, modelo = COMO()) => {
    const [pg] = await ler([...antes, equacao, p("Depois dela.")], modelo);
    const ys = [...new Set([...iguais(pg).map((x) => x.y), ...pg.pedacos.filter((x) => /^(Esta|Curta|Depois)/.test(x.texto.trim())).map((x) => x.y)])].sort((a, b) => a - b);
    return ys.slice(1).map((y, i) => Math.round((y - ys[i]) * 10) / 10);
  };
  const LINHA = 1.15 * 12;

  it("uma linha de texto e 12 pt, antes e depois; com a linha de cima curta, nada antes e 6,5 pt depois", async () => {
    const [antes, depois] = await distancias([p(COMPRIDA)], eq("a=b"));
    expect(antes).toBeCloseTo(LINHA + 12, 0);
    expect(depois).toBeCloseTo(LINHA + 12, 0);
    const [curtaAntes, curtaDepois] = await distancias([p("Curta:")], eq("a=b"));
    expect(curtaAntes).toBeCloseTo(LINHA, 0);
    expect(curtaDepois).toBeCloseTo(LINHA + 6.5, 0);
  });

  it("3 pt a mais entre as linhas de um conjunto; com um número em cada linha, sempre o espaço inteiro", async () => {
    const ds = await distancias([p("Curta:")], eq("a&=b\\\\&=c\\\\&=d"));
    expect(ds[1]).toBeCloseTo(LINHA + 3, 0);
    expect(ds[2]).toBeCloseTo(LINHA + 3, 0);
    expect(ds[0]).toBeCloseTo(LINHA, 0);
    expect((await distancias([p("Curta:")], eq("a&=b\\\\&=c", { numeracao: "linhas" })))[0]).toBeCloseTo(LINHA + 12, 0);
  });

  it("acompanha a entrelinha, e a conta alta não encosta no texto", async () => {
    const [antes] = await distancias([p(COMPRIDA)], eq("a=b"), COMO(["texto", "entrelinha", "1,5"]));
    expect(antes).toBeCloseTo(1.5 * LINHA + 12, 0);
    const [alta, embaixo] = await distancias([p("Curta:")], eq("a=\\frac{\\frac{1}{2}}{\\frac{3}{4}}"));
    expect(alta).toBeGreaterThan(LINHA + 5);
    expect(embaixo).toBeGreaterThan(LINHA + 6.5);
  });

  it("a medida da última linha não muda as linhas do parágrafo, nem com ela cheia, nem centralizado", async () => {
    for (const n of [1, 2, 3, 4, 5]) for (const mais of [{}, { excecoes: { alinhamento: "centralizado" } }]) {
      const texto = { ...p(LOREM.repeat(n).trim().slice(0, -n * 7)), ...mais } as Bloco;
      const so = async (modelo: ModeloResolvido) => linhas((await ler([texto, eq("a=b")], modelo))[0]).map((l) => l.texto.trim()).filter((x) => !/=/.test(x));
      expect(await so(COMO()), texto.tipo + n + JSON.stringify(mais)).toEqual(await so(COMO(["equacoes", "espaço em volta", "padrão"])));
    }
  });

  it("sem a opção, o código é o de antes", () => {
    const codigo = typst([p("Curta:"), eq("a=b")]);
    expect(codigo).not.toContain("-resto");
    expect(codigo).toContain("#let apud-equacao(marca, linhas, numero: none, alinhada: true, bloco: 0) = block(width: 100%");
  });
});
