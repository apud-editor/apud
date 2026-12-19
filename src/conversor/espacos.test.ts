// Etapa 4a-1 (decisão 18): os espaços também em pontos e meia linha, como o
// Word. O tipo do valor, o modelo, o código Typst, o PDF (por sondas no
// Typst) e os valores prontos para o Word.

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma, documentoDeProva } from "../../scripts/prova-lib";
import { textoDoTamanho, tamanhoDoEspacoValido, type Bloco, type Documento } from "../documento/modelo";
import { conferirModelos } from "../modelos/conferir";
import { valorEfetivo } from "../modelos/herdar";
import { espacoEmBranco, tamanhoDoValor } from "../modelos/valores";
import { readFileSync } from "node:fs";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { alturaDaLinhaSimplesEmPontos, espacoEmPontos } from "../forma/texto";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });
const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const t = (texto: string) => [{ texto }];

function documento(...blocos: Bloco[]): Documento {
  const doc = structuredClone(documentoDeProva().documento);
  doc.blocos = blocos;
  doc.referencias = [];
  doc.imagens = [];
  doc.abertura = { blocos: [], guardados: [], semIdentificacao: false };
  return doc;
}

function codigo(doc: Documento, arquivo = "abnt.txt", ajustes: Record<string, string> = {}): string {
  const n = carregarNorma(arquivo, ajustes);
  return documentoParaTypst(doc, n.modelo, { csl: n.csl });
}

/** Onde cada palavra-sonda ficou na página (y, em pt): a palavra vira uma caixa com etiqueta, e o Typst diz onde a pôs. */
function alturas(typst: string, sondas: string[]): Record<string, number> {
  let marcado = typst;
  for (const s of sondas) marcado = marcado.replace(s, `#box[${s}]<${s.toLowerCase()}>`);
  const perguntas = sondas.map((s) => `"${s}": locate(<${s.toLowerCase()}>).position().y.pt()`);
  const [r] = compilador.query({ mainFileContent: `${marcado}\n#context [#metadata((${perguntas.join(", ")})) <sonda>]\n` }, { selector: "<sonda>", field: "value" }) as Record<string, number>[];
  if (!r) throw new Error("o Typst não montou o PDF");
  return r;
}

const ler = (texto: string) => espacoEmBranco().ler(texto, "espaço antes");

describe("o valor de um espaço no modelo", () => {
  it("as linhas inteiras continuam como antes, com o mesmo texto", () => {
    for (const [escrito, texto, numero, unidade] of [
      ["1 linha", "1 linha", 1, "linhas"],
      ["2 linhas", "2 linhas", 2, "linhas"],
      ["1 linha em branco", "1 linha em branco", 1, "linhas em branco"],
      ["nenhuma", "nenhuma", 0, "linhas"],
    ] as const) {
      expect(ler(escrito)).toEqual({ ok: true, valor: { tipo: "quantidade", numero, unidade }, texto });
    }
  });

  it("aceita meia linha e as linhas com meia, de meia em meia até 5", () => {
    for (const [escrito, texto, numero] of [
      ["meia linha", "meia linha", 0.5],
      ["Meia linha em branco", "meia linha", 0.5],
      ["0,5 linha", "meia linha", 0.5],
      ["1,5 linha", "1,5 linha", 1.5],
      ["1.5 linhas", "1,5 linha", 1.5],
      ["2,5 linhas em branco", "2,5 linhas", 2.5],
      ["4,5 linhas", "4,5 linhas", 4.5],
    ] as const) {
      expect(ler(escrito), escrito).toEqual({ ok: true, valor: { tipo: "quantidade", numero, unidade: "linhas" }, texto });
    }
  });

  it("aceita pontos, como o Word, até 72 pt", () => {
    expect(ler("6 pt")).toEqual({ ok: true, valor: { tipo: "medida", numero: 6, unidade: "pt" }, texto: "6 pt" });
    expect(ler("4,5pt")).toEqual({ ok: true, valor: { tipo: "medida", numero: 4.5, unidade: "pt" }, texto: "4,5 pt" });
    expect(ler("72 pt").ok).toBe(true);
  });

  it("recusa o resto, explicando o que aceita", () => {
    for (const escrito of ["1,25 linha", "6 linhas", "5,5 linhas", "80 pt", "1 cm", "muito", ""]) {
      const r = ler(escrito);
      expect(r.ok, escrito).toBe(false);
      if (!r.ok) expect(r.erro).toBe("“espaço antes” precisa ser um número de linhas, como “1 linha” ou “meia linha”, pontos, como “6 pt”, ou “nenhuma”.");
    }
  });

  it("vira um tamanho: linhas ou pontos", () => {
    const l = ler("1,5 linha");
    const p = ler("6 pt");
    if (!l.ok || !p.ok) throw new Error("não leu");
    expect([tamanhoDoValor(l.valor), tamanhoDoValor(p.valor)]).toEqual([{ linhas: 1.5 }, { pontos: 6 }]);
    expect(() => tamanhoDoValor({ tipo: "medida", numero: 1, unidade: "cm" })).toThrow("em linhas ou em pontos");
  });

  it("o texto de um tamanho (o plural começa no 2)", () => {
    expect([{ linhas: 0.5 }, { linhas: 1 }, { linhas: 1.5 }, { linhas: 2 }, { pontos: 6 }, { pontos: 4.5 }].map(textoDoTamanho)).toEqual(["meia linha", "1 linha", "1,5 linha", "2 linhas", "6 pt", "4,5 pt"]);
  });

  it("um modelo pode escrever meia linha e pontos; a conferência recusa o que não vale, com a linha", () => {
    const arquivos = ["em-branco.txt", "abnt.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
    const revista = (linha: string) => ({
      nome: "revista.txt",
      conteudo: `modelo: Revista\nherda de: ABNT 2025, revisão ${/^revisão: (\d+)$/m.exec(arquivos[1].conteudo)![1]}\nrevisão: 1\ndata da revisão: 01/12/2026\nnota da revisão: teste\n\n== Títulos ==\n${linha}\n`,
    });
    const certo = conferirModelos([...arquivos, revista("espaço antes: 6 pt | Revista X")]).find((r) => r.arquivo === "revista.txt")!;
    expect(certo.mensagens).toEqual([]);
    expect(valorEfetivo(certo.resolvido!, "titulos.nivel2", "espaço antes")?.texto).toBe("6 pt");
    const errado = conferirModelos([...arquivos, revista("espaço antes: 1,25 linha | Revista X")]).find((r) => r.arquivo === "revista.txt")!;
    expect(errado.resolvido).toBeUndefined();
    expect(errado.mensagens[0]).toMatchObject({ gravidade: "erro", linha: 8 });
  });
});

describe("o Espaço entre blocos com meia linha e pontos", () => {
  const doisParagrafos = (...meio: Bloco[]) => documento({ tipo: "paragrafo", trechos: t("ANTES") }, ...meio, { tipo: "paragrafo", trechos: t("DEPOIS") });
  const distancia = (doc: Documento, arquivo = "abnt.txt") => {
    const a = alturas(codigo(doc, arquivo), ["ANTES", "DEPOIS"]);
    return a.DEPOIS - a.ANTES;
  };

  it("no código: as linhas em passos da linha do Texto; os pontos como estão", () => {
    expect(codigo(doisParagrafos({ tipo: "espaco", linhas: 0.5 }))).toContain("#v(0.5 * 1.725em)\n");
    expect(codigo(doisParagrafos({ tipo: "espaco", linhas: 2.5 }), "apa.txt")).toContain("#v(2.5 * 2.3em)\n");
    expect(codigo(doisParagrafos({ tipo: "espaco", pontos: 6 }))).toContain("#v(6pt)\n");
  });

  it("no PDF, soma ao espaço de sempre: meia linha é meia linha do Texto, e 12 pt são 12 pt", () => {
    const sem = distancia(doisParagrafos());
    expect(distancia(doisParagrafos({ tipo: "espaco", linhas: 0.5 })) - sem).toBeCloseTo(0.5 * 1.725 * 12, 1);
    expect(distancia(doisParagrafos({ tipo: "espaco", pontos: 12 })) - sem).toBeCloseTo(12, 1);
    const semApa = distancia(doisParagrafos(), "apa.txt");
    expect(distancia(doisParagrafos({ tipo: "espaco", pontos: 4.5 }), "apa.txt") - semApa).toBeCloseTo(4.5, 1);
  });

  it("o tamanho conferido: linhas de meia em meia até 5, pontos de 1 a 72 com uma casa", () => {
    expect([{ linhas: 0.5 }, { linhas: 5 }, { pontos: 1 }, { pontos: 72 }, { pontos: 4.5 }].map(tamanhoDoEspacoValido)).toEqual([{ linhas: 0.5 }, { linhas: 5 }, { pontos: 1 }, { pontos: 72 }, { pontos: 4.5 }]);
    for (const errado of [{ linhas: 0 }, { linhas: 1.25 }, { linhas: 5.5 }, { pontos: 0.5 }, { pontos: 72.5 }, { pontos: 6.25 }, { linhas: 1, pontos: 6 }, {}, null, 3, { linhas: "1" }]) {
      expect(tamanhoDoEspacoValido(errado), JSON.stringify(errado)).toBeNull();
    }
  });
});

describe("os espaços do modelo em pontos e meia linha, no PDF", () => {
  it("o espaço antes dos títulos: 6 pt somam 6 pt ao espaço entre as linhas", () => {
    const doc = documento({ tipo: "paragrafo", trechos: t("ANTES") }, { tipo: "titulo", nivel: 2, trechos: t("TITULO") });
    const antes = codigo(doc);
    const depois = codigo(doc, "abnt.txt", { "Títulos › espaço antes": "6 pt" });
    expect(antes).toContain("above: 0.575em + 1 * 1.725em,");
    expect(depois).toContain("above: 0.575em + 6pt,");
    const a = alturas(antes, ["ANTES", "TITULO"]);
    const d = alturas(depois, ["ANTES", "TITULO"]);
    // Era 1 linha (20,7 pt); agora são 6 pt.
    expect(d.TITULO - d.ANTES - (a.TITULO - a.ANTES)).toBeCloseTo(6 - 1.725 * 12, 1);
  });

  it("a citação longa e as ilustrações: meia linha e pontos antes e depois", () => {
    const cit = documento({ tipo: "paragrafo", trechos: t("Texto.") }, { tipo: "citacaoLonga", paragrafos: [t("Uma citação longa.")] });
    expect(codigo(cit, "abnt.txt", { "Citação longa › espaço antes": "meia linha", "Citação longa › espaço depois": "6 pt" })).toContain("#block(above: 0.575em + 0.5 * 1.725em, below: 0.575em + 6pt,");
  });

  it("o espaço entre as referências: meia linha simples ou pontos", () => {
    const n = carregarNorma("abnt.txt", { "Lista de referências › espaço entre as referências": "meia linha" });
    const doc = documentoDeProva().documento;
    expect(documentoParaTypst(doc, n.modelo, { csl: n.csl })).toContain("spacing: 0.5 * 1.15em)");
    const p = carregarNorma("abnt.txt", { "Lista de referências › espaço entre as referências": "6 pt" });
    expect(documentoParaTypst(doc, p.modelo, { csl: p.csl })).toContain("spacing: 6pt)");
    // Na APA (o espaço do texto), os pontos se somam ao espaço entre as linhas.
    const a = carregarNorma("apa.txt", { "Lista de referências › espaço entre as referências": "6 pt" });
    expect(documentoParaTypst(doc, a.modelo, { csl: a.csl })).toContain("spacing: 1.15em + 6pt)");
  });
});

describe("para o Word (etapa 6)", () => {
  it("o Espaço e os espaços do modelo em pontos: as linhas pela altura da linha do Texto, os pontos como estão", () => {
    expect(espacoEmPontos({ tipo: "espaco", linhas: 0.5 }, abnt)).toBe(10.35);
    expect(espacoEmPontos({ tipo: "espaco", pontos: 6 }, abnt)).toBe(6);
    expect(espacoEmPontos({ linhas: 1.5 }, apa)).toBe(41.4);
    const v = carregarNorma("abnt.txt", { "Títulos › espaço antes": "6 pt" }).modelo;
    expect(espacoEmPontos(tamanhoDoValor(valorEfetivo(v, "titulos.nivel1", "espaço antes")!.valor), v)).toBe(6);
    // Na lista de referências, a linha em branco é a linha simples, como no PDF (13,8 pt com 12 pt).
    expect(espacoEmPontos(tamanhoDoValor(valorEfetivo(carregarModelo("abnt.txt"), "referencias", "espaço entre as referências")!.valor), abnt, alturaDaLinhaSimplesEmPontos(abnt))).toBe(13.8);
  });
});
