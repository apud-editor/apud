// R8f (linha 65 da lista final, decisão do Francisco de 19/12/2026): um artigo, uma resenha ou um fichamento novos em
// ABNT nascem com o título, o subtítulo e os autores no alto da primeira página, com o texto logo abaixo, e a afiliação
// em nota (NBR 6022:2018). A regra mora no modelo (Página de título › existe: só em artigo; ocupa uma página própria:
// não), e não num "se for ABNT" no código. Os trabalhos que já existem não mudam, e nenhum abre perguntando por uma
// mudança que não o afeta; a APA não muda.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { lerPdf, linhas } from "../../scripts/pdf-de-teste";
import { aberturaDe, textoDe } from "../documento/lista";
import { ehTexto, type DadosDoTrabalho, type Documento, type Resumo, type TipoDeTrabalho } from "../documento/modelo";
import { pedidoNoModelo } from "../forma/abertura";
import { faixasDoModelo } from "../forma/pecas";
import type { ModeloResolvido } from "../modelos/tipos";
import { trabalhoNovo } from "../telas/trabalho";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { documentoParaWordComLista } from "../word/com-lista";
import { valorEfetivo } from "../modelos/herdar";

const abnt = carregarNorma("abnt.txt");
const apa = carregarNorma("apa.txt");

const UM_AUTOR = ["Maria da Silva"];
const TRES_AUTORES = ["Maria da Silva", "João Pereira", "Ana Costa"];

function novo(norma: { modelo: ModeloResolvido }, tipo: TipoDeTrabalho, autores: string[], resumo = false): Documento {
  const dados: DadosDoTrabalho = { tipo, idioma: "pt-BR", titulo: "O cuidado na atenção básica", subtitulo: "um estudo de caso", autores, ano: 2026, curso: "Psicologia", instituicao: "Universidade do Vale do Itajaí" };
  const doResumo: Resumo | null = resumo ? { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Este artigo trata do cuidado." }]], palavrasChave: ["cuidado", "saúde"] } : null;
  const t = trabalhoNovo({ dados, resumo: doResumo }, norma.modelo, new Date("2026-12-19T12:00:00Z"));
  // Uma frase no primeiro parágrafo, para o texto ter o que mostrar logo abaixo do título.
  const doc = t.documento;
  const i = doc.blocos.findIndex((b) => b.tipo === "paragrafo");
  if (i >= 0) doc.blocos[i] = { ...doc.blocos[i], trechos: [{ texto: "A primeira frase do texto." }] } as (typeof doc.blocos)[number];
  return doc;
}

const pdfDe = (doc: Documento, norma: ReturnType<typeof carregarNorma>) => lerPdf({ doc, modelo: norma.modelo, typst: documentoParaTypst(doc, norma.modelo, { titulo: doc.dados.titulo, csl: norma.csl }) });

describe("o artigo em ABNT nasce com o título e a autoria no alto do texto (R8f)", () => {
  it("o modelo pede a página de título só no artigo e nos tipos como ele", () => {
    const pede = (tipo: TipoDeTrabalho) => pedidoNoModelo(abnt.modelo, tipo)("paginaDeTitulo");
    expect(pede("artigo")).toBe(true);
    expect(pede("resenha")).toBe(true);
    expect(pede("fichamento")).toBe(true);
    expect(pede("tcc")).toBe(false);
    expect(pede("disciplina")).toBe(false);
    expect(pede("semTipo")).toBe(false);
    // Sem o tipo (a conta sem o trabalho), não pede.
    expect(pedidoNoModelo(abnt.modelo)("paginaDeTitulo")).toBe(false);
  });

  it("um artigo novo traz a página de título com o título, o subtítulo, os autores e a afiliação; o TCC e a página em branco, não", () => {
    for (const tipo of ["artigo", "resenha", "fichamento"] as const) {
      const pecas = aberturaDe(novo(abnt, tipo, UM_AUTOR)).map((b) => b.tipo);
      expect(pecas, tipo).toContain("paginaDeTitulo");
    }
    expect(aberturaDe(novo(abnt, "tcc", UM_AUTOR)).map((b) => b.tipo)).not.toContain("paginaDeTitulo");
    expect(aberturaDe(novo(abnt, "semTipo", UM_AUTOR))).toEqual([]);
    // As peças da NBR 6022: o título com o subtítulo, os autores e a afiliação. A disciplina, o professor e a data de
    // entrega (do Em branco, para o trabalho de estudante da APA) não aparecem, nem para preencher.
    const faixas = faixasDoModelo(abnt.modelo, "paginaDeTitulo", novo(abnt, "artigo", UM_AUTOR).dados);
    const pecas = [...faixas.topo, ...faixas.meio, ...faixas.pe].map((p): string => (p.tipo === "dado" ? p.campo : p.tipo));
    expect(pecas.filter((p) => p !== "espaco")).toEqual(["titulo", "subtitulo", "autores", "afiliacao"]);
  });

  for (const [nome, autores] of [["um autor", UM_AUTOR], ["três autores", TRES_AUTORES]] as const) {
    for (const resumo of [false, true]) {
      it(`PDF, com ${nome}, ${resumo ? "com" : "sem"} resumo: o título e os autores no alto da primeira página, e o texto logo abaixo`, async () => {
        const doc = novo(abnt, "artigo", [...autores], resumo);
        const pdf = await pdfDe(doc, abnt);
        expect(pdf.inicio).toBe(0);
        const primeira = linhas(pdf[0]).map((l) => l.texto);
        const titulo = primeira.findIndex((t) => t.startsWith("O cuidado na atenção básica: um estudo de caso"));
        const quem = primeira.findIndex((t) => t.startsWith("Maria da Silva"));
        const introducao = primeira.indexOf("1 INTRODUÇÃO");
        expect(titulo).toBeGreaterThanOrEqual(0);
        expect(quem).toBeGreaterThan(titulo);
        expect(introducao).toBeGreaterThan(quem);
        if (autores.length === 3) expect(primeira[quem]).toContain("João Pereira");
        if (autores.length === 3) expect(primeira.join(" ")).toContain("Ana Costa");
        if (resumo) {
          const r = primeira.indexOf("RESUMO");
          expect(r).toBeGreaterThan(quem);
          expect(introducao).toBeGreaterThan(r);
        }
        // A afiliação, em nota (a chamada própria, *), no pé da mesma página.
        expect(primeira.some((t) => t.includes("Psicologia, Universidade do Vale do Itajaí"))).toBe(true);
        // Só o título, os autores e o texto: nada da disciplina, do professor ou da data (o artigo não tem).
        // (A chamada da afiliação, "*", sobe um pouco e o leitor a lê como uma linha à parte.)
        expect(primeira.slice(titulo + 1, quem).filter((t) => !/^[*†‡§ ]+$/.test(t))).toEqual([]);
        // O título não é numerado: a primeira seção continua sendo a 1.
        expect(primeira.some((t) => /^\d+ O cuidado/.test(t))).toBe(false);
      });
    }
  }

  it("o título não vira título de seção (não entra no sumário nem na Estrutura)", () => {
    const doc = novo(abnt, "artigo", UM_AUTOR);
    expect(textoDe(doc).filter((b) => b.tipo === "titulo").map((b) => b.trechos.filter(ehTexto).map((t) => t.texto).join(""))).not.toContain("O cuidado na atenção básica");
    const typst = documentoParaTypst(doc, abnt.modelo, { titulo: doc.dados.titulo, csl: abnt.csl });
    expect(typst).not.toMatch(/#heading\([^)]*\)\[O cuidado/);
  });

  it("Word, com três autores: o título e os autores antes da Introdução, sem quebra de página entre eles", async () => {
    const doc = novo(abnt, "artigo", TRES_AUTORES, true);
    const arquivos = unzipSync(await documentoParaWordComLista(doc, abnt.modelo, { csl: abnt.csl }));
    const xml = strFromU8(arquivos["word/document.xml"]);
    const titulo = xml.indexOf("O cuidado na atenção básica");
    const autor = xml.indexOf("Maria da Silva");
    const introducao = xml.indexOf(">Introdução<") >= 0 ? xml.indexOf(">Introdução<") : xml.indexOf("INTRODUÇÃO");
    expect(titulo).toBeGreaterThan(0);
    expect(autor).toBeGreaterThan(titulo);
    expect(introducao).toBeGreaterThan(autor);
    const entre = xml.slice(titulo, introducao);
    expect(entre).not.toContain('w:type="page"');
    expect(entre).not.toContain("<w:pageBreakBefore/>");
    // A Abertura fecha uma seção do Word; a do texto começa na mesma página (contínua).
    const depois = xml.slice(xml.indexOf("<w:sectPr", introducao));
    expect(depois).toContain('<w:type w:val="continuous"/>');
    // A afiliação vai na nota, com a chamada própria.
    expect(strFromU8(arquivos["word/footnotes.xml"])).toContain("Universidade do Vale do Itajaí");
  });

  it("a APA não muda: a página de título em todos os tipos, numa página própria", async () => {
    expect(pedidoNoModelo(apa.modelo, "tcc")("paginaDeTitulo")).toBe(true);
    expect(pedidoNoModelo(apa.modelo, "artigo")("paginaDeTitulo")).toBe(true);
    const pdf = await pdfDe(novo(apa, "artigo", UM_AUTOR), apa);
    expect(pdf.inicio).toBe(1);
  });

  it("a regra mora no modelo da ABNT", () => {
    expect(valorEfetivo(abnt.modelo, "abertura.paginaDeTitulo", "existe")?.texto).toBe("só em artigo");
    expect(valorEfetivo(abnt.modelo, "abertura.paginaDeTitulo", "ocupa uma página própria")?.texto).toBe("não");
    expect(valorEfetivo(apa.modelo, "abertura.paginaDeTitulo", "ocupa uma página própria")?.texto).toBe("sim");
  });
});
