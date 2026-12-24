// A versão sem identificação (R18a, item 1; decisão 9 de documentos/consulta/v2-decisoes.md): nenhum dos quatro
// formatos leva, em nenhuma parte do arquivo, o que a folha esconde. O teste abre o arquivo e procura os nomes.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import type { Documento } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoParaWordComLista } from "../word/com-lista";

/** Cada dado que diz quem escreveu, com uma palavra que não existe em mais nenhum lugar do trabalho. */
const QUEM = {
  autores: ["Ana Xavantina", "Rui Quixeramobim"],
  orientador: "Profa. Dra. Zuleica Orientadora",
  instituicao: "Universidade Instituvina",
  curso: "Curso de Cursovina",
  disciplina: "Disciplinavina",
};
const PALAVRAS = ["Xavantina", "Quixeramobim", "Zuleica", "Bancavina", "Notavina", "Afiliavina"];
const SO_NO_MARKDOWN = ["Instituvina", "Cursovina", "Disciplinavina"];

function trabalho(arquivo: string, semIdentificacao: boolean) {
  const norma = carregarNorma(arquivo);
  const base = comoNaNorma(documentoDeProva().documento, norma.modelo);
  const { semIdentificacao: _, ...resto } = base;
  const doc: Documento = {
    ...resto,
    dados: {
      ...base.dados,
      ...QUEM,
      titulo: "Um título de teste",
      notaDoAutor: { contato: "Escreva para Notavina" },
      banca: [{ nome: "Bancavina", titulacao: "Dr.", instituicao: "Bancavina" }],
      afiliacoes: [{ texto: "Departamento Afiliavina", autores: [0] }],
    } as Documento["dados"],
    // Uma imagem com o nome da pessoa no nome do arquivo.
    imagens: base.imagens.map((i) => ({ ...i, nome: "foto de Xavantina.png" })),
    ...(semIdentificacao ? { semIdentificacao: true as const } : {}),
  };
  return { doc, norma };
}

const nomeDoTrabalho = "Artigo de Xavantina";

/** O texto de cada formato, com todas as partes de dentro do arquivo. */
async function formatos(arquivo: string, semIdentificacao: boolean): Promise<Record<string, string>> {
  const { doc, norma } = trabalho(arquivo, semIdentificacao);
  const { modelo, csl } = norma;
  const docx = unzipSync(await documentoParaWordComLista(doc, modelo, { csl, titulo: nomeDoTrabalho }));
  const saida: Record<string, string> = {
    pdf: documentoParaTypstComLista(doc, modelo, { csl, titulo: nomeDoTrabalho }),
    pdfa: documentoParaTypstComLista(doc, modelo, { csl, titulo: nomeDoTrabalho, paraPdfa: true }),
    md: documentoParaMarkdownComLista(doc, modelo, { csl }).texto,
  };
  for (const [parte, bytes] of Object.entries(docx)) saida[`docx: ${parte}`] = strFromU8(bytes, !parte.endsWith(".xml"));
  return saida;
}

const achados = (partes: Record<string, string>, palavras: string[]) => Object.entries(partes).flatMap(([parte, texto]) => palavras.filter((p) => texto.includes(p)).map((p) => `${parte}: ${p}`));

describe("a versão sem identificação não leva os nomes em nenhum formato", () => {
  for (const arquivo of ["abnt.txt", "apa.txt"]) {
    it(`${arquivo}: nenhum arquivo de dentro tem os nomes`, async () => {
      const partes = await formatos(arquivo, true);
      expect(achados(partes, PALAVRAS)).toEqual([]);
      expect(achados({ md: partes.md }, SO_NO_MARKDOWN)).toEqual([]);
      // O resto continua: o título e o ano não dizem quem escreveu.
      expect(partes.md).toContain('title: "Um título de teste"');
      expect(partes["docx: docProps/core.xml"]).toContain("Um título de teste");
      expect(partes.pdfa).toContain('#set document(title: "Um título de teste');
    });

    it(`${arquivo}: com identificação, os nomes continuam nas propriedades`, async () => {
      const partes = await formatos(arquivo, false);
      expect(partes["docx: docProps/core.xml"]).toContain("<dc:creator>Ana Xavantina; Rui Quixeramobim</dc:creator>");
      expect(partes["docx: docProps/core.xml"]).toContain(nomeDoTrabalho);
      expect(partes.pdfa).toContain('author: ("Ana Xavantina", "Rui Quixeramobim")');
      expect(partes.pdf).toContain(`#set document(title: "${nomeDoTrabalho}")`);
      expect(achados({ md: partes.md }, ["Xavantina", "Quixeramobim", "Zuleica", ...SO_NO_MARKDOWN])).toHaveLength(6);
    });
  }
});
