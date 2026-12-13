// R0d-1: o PDF e o Word com as mesmas páginas. O Word de verdade quebra as
// páginas como o paginador da `docx` (`docx/layout`): na revista em APA, o
// Francisco viu no Word as mesmas páginas que o paginador dá (40, com as
// Referências na 34). Aqui, o PDF do Apud (o Typst) e o paginador, sobre o
// .docx montado como na exportação, têm de dar o mesmo número de páginas e a
// mesma página para cada título.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { layoutDocument } from "docx/layout";
import { describe, expect, it } from "vitest";
import { estilosDoApud, mapearImagens, PASTA_TESTES } from "../../scripts/prova-lib";
import { lerArquivo } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { normaDoTrabalho } from "../modelos/norma";
import { documentoDoWordComLista } from "./com-lista";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });

/** Sem espaços nem hífens de quebra, para achar o mesmo título nas linhas do paginador. */
const junto = (s: string) => s.normalize("NFC").replace(/[\s­]+/g, "").toLocaleLowerCase("pt-BR");

/** As páginas do PDF e do Word de um .apud de testes/: quantas são e a página de cada título do texto. */
function paginas(arquivo: string) {
  const lido = lerArquivo(readFileSync(join(PASTA_TESTES, arquivo), "utf8"));
  if (!lido.ok) throw new Error(lido.erro);
  const t = lido.trabalho;
  const norma = normaDoTrabalho(t.modelo, estilosDoApud(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  const opcoes = { titulo: t.nome, csl: norma.csl };
  mapearImagens(compilador, t.documento);
  const codigo = `${documentoParaTypstComLista(t.documento, norma.modelo, opcoes)}
#context [#metadata((fim: here().page(), titulos: query(heading).filter(h => h.outlined).map(h => (texto: h.body, pagina: h.location().page())))) <apud-paginas>]`;
  const lidas = compilador.query({ mainFileContent: codigo }, { selector: "<apud-paginas>", field: "value" }) as Array<{ fim: number; titulos: Array<{ texto: unknown; pagina: number }> }>;
  const { fim } = lidas[0];
  // O texto de cada título vem como conteúdo do Typst; o que importa são as letras.
  const letras = (c: unknown): string => (typeof c === "string" ? c : Array.isArray(c) ? c.map(letras).join("") : c && typeof c === "object" ? Object.values(c as object).map(letras).join("") : "");
  const titulos = lidas[0].titulos.map((x) => ({ texto: letras(x.texto).replace(/^(sequence|text|space|func|children|body)+/g, ""), pagina: x.pagina }));
  const { pages } = layoutDocument(documentoDoWordComLista(t.documento, norma.modelo, opcoes), { guess: true });
  const linhas = pages.map((p) => p.body.flatMap((b) => (b.type === "paragraph" ? b.lines.map((l) => junto(l.text)) : [])));
  // A página do título no Word: a primeira, desde o fim da Abertura, com uma linha que começa pelo número e o título.
  const noWord = (texto: string, desde: number) => {
    const alvo = junto(texto).slice(0, 16);
    const i = linhas.findIndex((ls, k) => k + 1 >= desde && ls.some((l) => l.replace(/^[\d.]+/, "").startsWith(alvo) && !/\d$/.test(l)));
    return i + 1;
  };
  return { pdf: fim, word: pages.length, titulos: titulos.map((x) => ({ titulo: x.texto, pdf: x.pagina, word: noWord(x.texto, x.pagina - 2) })) };
}

describe("o PDF e o Word com as mesmas páginas (R0d-1)", () => {
  it("a revista em APA (entrelinha dupla, com a nota de rodapé na página 12): o mesmo número de páginas e as mesmas páginas de cada título", () => {
    const p = paginas("artigos/revista-apa/aqui-na-rua-nao-apa.apud");
    expect(p.word).toBe(p.pdf);
    for (const t of p.titulos) expect(t.word, t.titulo).toBe(t.pdf);
    expect(p.titulos.find((t) => /Referências/.test(t.titulo))?.pdf).toBe(34);
  }, 60_000);

  it("o texto por dentro (títulos de letra maior e a figura antes de um título, na ABNT): as mesmas páginas de cada título", () => {
    const p = paginas("exemplos/texto-por-dentro.apud");
    expect(p.word).toBe(p.pdf);
    expect(p.titulos.length).toBeGreaterThan(5);
    for (const t of p.titulos) expect(t.word, t.titulo).toBe(t.pdf);
  }, 60_000);
});
