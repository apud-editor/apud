// Etapa 3m-1: o Espaço, a citação longa de vários parágrafos e o item de
// vários parágrafos, no código Typst, no PDF (por sondas no Typst) e nos
// valores prontos para o Word.

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it } from "vitest";
import { montarNoModeloDaPessoa } from "../../scripts/pdf-de-teste";
import { carregarModelo, carregarNorma, documentoDeProva } from "../../scripts/prova-lib";
import type { Bloco, CitacaoLonga, Documento } from "../documento/modelo";
import { paragrafosDaCitacaoNoWord } from "../forma/citacoes";
import { alturaDaLinhaEmPontos, espacoEmPontos } from "../forma/texto";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";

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

/**
 * Onde cada palavra-sonda ficou na página (x e y, em pt): a palavra vira uma
 * caixa com etiqueta no código, e o Typst diz onde a pôs.
 */
function posicoes(typst: string, sondas: string[]): Record<string, { x: number; y: number; pagina: number }> {
  let marcado = typst;
  for (const s of sondas) marcado = marcado.replace(s, `#box[${s}]<${s.toLowerCase()}>`);
  const perguntas = sondas.map((s) => `"${s}": (x: locate(<${s.toLowerCase()}>).position().x.pt(), y: locate(<${s.toLowerCase()}>).position().y.pt(), pagina: locate(<${s.toLowerCase()}>).page())`);
  const sonda = `\n#context [#metadata((${perguntas.join(", ")})) <sonda>]\n`;
  const [r] = compilador.query({ mainFileContent: marcado + sonda }, { selector: "<sonda>", field: "value" }) as Record<string, { x: number; y: number; pagina: number }>[];
  if (!r) throw new Error("o Typst não montou o PDF");
  return r;
}

const lei: CitacaoLonga = {
  tipo: "citacaoLonga",
  paragrafos: [t("PRIMEIRO Nos atendimentos em saúde mental, de qualquer natureza, a pessoa será cientificada."), t("SEGUNDO Parágrafo único. São direitos da pessoa:"), [], t("TERCEIRO I - ter acesso ao melhor tratamento.")],
};

describe("a citação longa de vários parágrafos (3m-1)", () => {
  it("com um parágrafo só, o código é o de antes (sem o recuo dos seguintes)", () => {
    const um = codigo(documento({ tipo: "citacaoLonga", paragrafos: [t("Uma citação de um parágrafo só.")] }), "apa.txt");
    expect(um).toContain("#set par(first-line-indent: 0pt,");
    expect(um).not.toContain("all: false");
  });

  it("na ABNT, os parágrafos saem no mesmo bloco, sem recuo (a NBR 10520 não trata), e o vazio não sai", () => {
    const typst = codigo(documento(lei));
    expect(typst).toContain("#set par(first-line-indent: 0pt,");
    expect(typst.match(/PRIMEIRO[\s\S]*SEGUNDO[\s\S]*TERCEIRO/)).not.toBeNull();
    // O parágrafo vazio não vira linha: entre o segundo e o terceiro, uma quebra de parágrafo só.
    expect(typst).toMatch(/São direitos da pessoa\\:\n\nTERCEIRO/);
    const p = posicoes(typst, ["PRIMEIRO", "SEGUNDO", "TERCEIRO"]);
    expect(p.SEGUNDO.x).toBeCloseTo(p.PRIMEIRO.x, 1);
    expect(p.TERCEIRO.x).toBeCloseTo(p.PRIMEIRO.x, 1);
  });

  it("na APA, o primeiro parágrafo fica sem recuo e os seguintes entram mais 1,27 cm (APA 7, 8.27)", () => {
    const typst = codigo(documento(lei), "apa.txt");
    expect(typst).toContain("#set par(first-line-indent: (amount: 1.27cm, all: false),");
    const p = posicoes(typst, ["PRIMEIRO", "SEGUNDO", "TERCEIRO"]);
    const cm = 72 / 2.54;
    expect(p.SEGUNDO.x - p.PRIMEIRO.x).toBeCloseTo(1.27 * cm, 0);
    expect(p.TERCEIRO.x - p.PRIMEIRO.x).toBeCloseTo(1.27 * cm, 0);
  });

  it("o recuo é ajustável na ABNT, e o “só este” da citação vale para ele também", () => {
    const ajustada = codigo(documento(lei), "abnt.txt", { "Citação longa › recuo dos parágrafos seguintes": "1,25 cm" });
    expect(ajustada).toContain("first-line-indent: (amount: 1.25cm, all: false)");
    const soEsta = codigo(documento({ ...lei, excecoes: { "recuo dos parágrafos seguintes": "2 cm" } }));
    expect(soEsta).toContain("first-line-indent: (amount: 2cm, all: false)");
  });

  it("“como no texto” no recuo dos seguintes segue o recuo da primeira linha do Texto, no modelo, no trabalho e no “só esta”", () => {
    expect(() => montarNoModeloDaPessoa("abnt.txt", [["citacaoLonga", "recuo dos parágrafos seguintes", "como no texto"]])).not.toThrow();
    const ajustada = codigo(documento(lei), "abnt.txt", { "Citação longa › recuo dos parágrafos seguintes": "como no texto" });
    expect(ajustada).toContain("first-line-indent: (amount: 1.25cm, all: false)");
    const soEsta = codigo(documento({ ...lei, excecoes: { "recuo dos parágrafos seguintes": "como no texto" } }), "apa.txt");
    expect(soEsta).toContain("first-line-indent: (amount: 1.27cm, all: false)");
  });

  it("o ponto final vai no último parágrafo, onde fica a chamada", () => {
    const cit = { citacao: { tipo: "parenteses" as const, direta: true, obras: [{ referencia: "silva2019", localizador: { tipo: "pagina" as const, valor: "15" } }] } };
    const d = structuredClone(documentoDeProva().documento);
    d.blocos = [{ tipo: "citacaoLonga", paragrafos: [t("Primeiro parágrafo."), [...t("Termina aqui. "), cit]] }, { tipo: "referencias" }];
    const n = carregarNorma("abnt.txt");
    const typst = documentoParaTypst(d, n.modelo, { csl: n.csl });
    // ABNT: "aqui (Silva, 2019, p. 15)." e o primeiro parágrafo como está.
    expect(typst).toContain("Primeiro parágrafo\\.\n\nTermina aqui ");
  });

  it("uma citação só de parágrafos vazios não sai", () => {
    expect(codigo(documento({ tipo: "citacaoLonga", paragrafos: [[], []] }))).not.toContain("pad(left: 4cm)");
  });
});

describe("o Espaço entre blocos (3m-1, decisão 20)", () => {
  const doisParagrafos = (...meio: Bloco[]) => documento({ tipo: "paragrafo", trechos: t("ANTES") }, ...meio, { tipo: "paragrafo", trechos: t("DEPOIS") });

  it("vira um “v” do Typst sem “weak”, em linhas do Texto", () => {
    expect(codigo(doisParagrafos({ tipo: "espaco", linhas: 2 }))).toContain("#v(2 * 1.725em)\n");
    expect(codigo(doisParagrafos({ tipo: "espaco", linhas: 3 }), "apa.txt")).toContain("#v(3 * 2.3em)\n");
  });

  it("soma as linhas ao espaço de sempre entre os blocos (escolha do Francisco), na ABNT e na APA", () => {
    for (const [arquivo, linha] of [
      ["abnt.txt", 1.725 * 12],
      ["apa.txt", 2.3 * 12],
    ] as const) {
      const sem = posicoes(codigo(doisParagrafos(), arquivo), ["ANTES", "DEPOIS"]);
      const com = posicoes(codigo(doisParagrafos({ tipo: "espaco", linhas: 2 }), arquivo), ["ANTES", "DEPOIS"]);
      expect(com.DEPOIS.y - com.ANTES.y - (sem.DEPOIS.y - sem.ANTES.y)).toBeCloseTo(2 * linha, 1);
    }
  });

  it("antes de um título com espaço antes, também soma (o título não “engole” o Espaço)", () => {
    const comTitulo = (...meio: Bloco[]) => documento({ tipo: "paragrafo", trechos: t("ANTES") }, ...meio, { tipo: "titulo", nivel: 2, trechos: t("TITULO") });
    const sem = posicoes(codigo(comTitulo()), ["ANTES", "TITULO"]);
    const com = posicoes(codigo(comTitulo({ tipo: "espaco", linhas: 1 })), ["ANTES", "TITULO"]);
    expect(com.TITULO.y - sem.TITULO.y).toBeCloseTo(1.725 * 12, 1);
  });

  it("um documento sem Espaço sai como antes (o parágrafo vazio continua não saindo)", () => {
    const vazio = codigo(doisParagrafos({ tipo: "paragrafo", trechos: [] }));
    expect(vazio).toBe(codigo(doisParagrafos()));
  });
});

describe("o item de lista de vários parágrafos (3m-1)", () => {
  it("os parágrafos seguintes vão no mesmo item, sem marcador, alinhados com o texto", () => {
    const typst = codigo(
      documento({ tipo: "lista", sequencia: false, itens: [{ trechos: t("PRIMEIRO item;"), maisParagrafos: [t("SEGUNDO parágrafo do item.")] }, { trechos: t("TERCEIRO item.") }] }),
    );
    expect(typst).toContain("[PRIMEIRO item\\;\n\nSEGUNDO parágrafo do item\\.]");
    expect((typst.match(/#alinea\(/g) ?? []).length).toBe(2);
    const p = posicoes(typst, ["PRIMEIRO", "SEGUNDO", "TERCEIRO"]);
    expect(p.SEGUNDO.x).toBeCloseTo(p.PRIMEIRO.x, 1);
    expect(p.SEGUNDO.y).toBeGreaterThan(p.PRIMEIRO.y);
    expect(p.TERCEIRO.y).toBeGreaterThan(p.SEGUNDO.y);
  });

  it("um item com o primeiro parágrafo vazio sai com o marcador no seguinte; um item todo vazio não sai", () => {
    const typst = codigo(documento({ tipo: "lista", sequencia: true, itens: [{ trechos: [], maisParagrafos: [t("Só o seguinte.")] }, { trechos: [], maisParagrafos: [[]] }] }));
    expect((typst.match(/#alinea\(/g) ?? []).length).toBe(1);
    expect(typst).toContain("[Só o seguinte\\.]");
  });
});

describe("para o Word (etapa 6)", () => {
  it("a linha do Texto em pontos, como o Word mede: ABNT 20,7 pt, APA 27,6 pt", () => {
    expect(alturaDaLinhaEmPontos(abnt)).toBe(20.7);
    expect(alturaDaLinhaEmPontos(apa)).toBe(27.6);
  });

  it("o Espaço vira espaço antes do bloco seguinte, em pontos", () => {
    expect(espacoEmPontos({ tipo: "espaco", linhas: 2 }, abnt)).toBe(41.4);
    expect(espacoEmPontos({ tipo: "espaco", linhas: 1 }, apa)).toBe(27.6);
    // Com outra entrelinha, a linha muda junto: no Em branco, 12 pt e espaço simples (13,8 pt).
    expect(espacoEmPontos({ tipo: "espaco", linhas: 3 }, carregarModelo("em-branco.txt"))).toBe(41.4);
  });

  it("os parágrafos da citação: o primeiro sem recuo e os seguintes com o recuo dos seguintes, sem os vazios", () => {
    expect(paragrafosDaCitacaoNoWord(lei, apa).map((p) => p.primeiraLinha)).toEqual([0, 1.27, 1.27]);
    expect(paragrafosDaCitacaoNoWord(lei, abnt).map((p) => p.primeiraLinha)).toEqual([0, 0, 0]);
    expect(paragrafosDaCitacaoNoWord({ ...lei, excecoes: { "recuo dos parágrafos seguintes": "2 cm" } }, abnt).map((p) => p.primeiraLinha)).toEqual([0, 2, 2]);
    expect(paragrafosDaCitacaoNoWord(lei, apa)[1].trechos).toEqual(lei.paragrafos[1]);
    const comoNoTexto = carregarNorma("abnt.txt", { "Citação longa › recuo dos parágrafos seguintes": "como no texto" }).modelo;
    expect(paragrafosDaCitacaoNoWord(lei, comoNoTexto).map((p) => p.primeiraLinha)).toEqual([0, 1.25, 1.25]);
  });
});
