// As obras de testes/titulos/obras-de-exatas.bib, uma para cada linha da tabela da R27e-3, como saem na ABNT e na APA, e de volta ao
// BibTeX. É o caminho inteiro da pessoa: trazer o arquivo, citar, ver a lista, levar de volta.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { documentoVazio, type Documento, type Referencia } from "../documento/modelo";
import { lerBibtex, textoEmBibtex } from "../trazer/bibtex-ris";

const trazer = (texto: string) => {
  const lido = lerBibtex(texto, { existentes: [] });
  if ("erro" in lido) throw new Error(lido.erro);
  expect(lido.erros).toEqual([]);
  return lido.obras;
};
const OBRAS = trazer(readFileSync("testes/titulos/obras-de-exatas.bib", "utf8"));

/** A fórmula entre ⟦ ⟧. */
function lista(arquivo: string): string[] {
  const n = carregarNorma(arquivo);
  const referencias = OBRAS.map((o) => o.referencia);
  const doc = { ...documentoVazio(), referencias, blocos: [...referencias.map((r) => ({ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: r.id }] } }] })), { tipo: "referencias" }] } as unknown as Documento;
  return doProcessador(doc, n.modelo, n.csl).listas!.porBloco[0].lista.referencias.map((r) =>
    r.pedacos.map((p) => (p.formula !== undefined ? `⟦${p.formula}⟧` : p.sobrescrito ? `^${p.texto}^` : p.subscrito ? `~${p.texto}~` : p.texto)).join(""),
  );
}

describe("as obras de exatas de um .bib", () => {
  it("na ABNT", () => expect(lista("abnt.txt")).toMatchInlineSnapshot(`
    [
      "ALVES, Marina. Jets in Pb–Pb collisions at ⟦\\sqrt{s_{NN}} = 5.02⟧ TeV. Annals of ⟦\\sqrt{s}⟧ Physics, [S. l.], v. 12, p. 1-9, 2019. Disponível em: https://arxiv.org/abs/1901.00001.",
      "⟦B^0_s⟧ mixing in heavy quarks. Revista de Partículas, [S. l.], v. 4, 2020.",
      "CMS COLLABORATION. A measurement of ⟦\\alpha_s⟧. Revista de Partículas, [S. l.], v. 1, 2017.",
      "COSTA, Rui. Search for ⟦B^0_s \\to \\mu^+\\mu^-⟧ decays. Revista de Partículas, [S. l.], v. 3, 2020. DOI: 10.1000/exemplo.1.",
      "DIAS, Ana. Uptake of CO₂ and H₂O by ⁴He-cooled ΛCDM detectors. Química de Exemplo, [S. l.], v. 7, 2021.",
      "LIMA, Bia. Trading at $5 and $10. São Paulo: Exemplo, 2018.",
      "LIMA, Bia. Trading at $5 and $10. São Paulo: Exemplo, 2019.",
      "MOURA, Caio. Growth of x^2^ in CO~2~ at ⟦K_L⟧. Química de Exemplo, [S. l.], v. 8, 2022.",
      "NUNES, Eva. Notes on ℏω. arXiv, 2023. Preprint. Disponível em: https://arxiv.org/abs/2301.00003.",
      "PRADO, Leo. Attention to ⟦K_L⟧. arXiv, 2023. Preprint. Disponível em: https://arxiv.org/abs/2302.00004.",
      "REIS, Ivo. A stable paper. [S. l.: s. n.], 2016.",
    ]
  `));
  it("na APA", () => expect(lista("apa.txt")).toMatchInlineSnapshot(`
    [
      "Alves, M. (2019). Jets in Pb–Pb collisions at ⟦\\sqrt{s_{NN}} = 5.02⟧ TeV. Annals of ⟦\\sqrt{s}⟧ Physics, 12, 1–9. https://arxiv.org/abs/1901.00001",
      "⟦B^0_s⟧ mixing in heavy quarks. (2020). Revista de Partículas, 4.",
      "CMS Collaboration. (2017). A measurement of ⟦\\alpha_s⟧. Revista de Partículas, 1.",
      "Costa, R. (2020). Search for ⟦B^0_s \\to \\mu^+\\mu^-⟧ decays. Revista de Partículas, 3. https://doi.org/10.1000/exemplo.1",
      "Dias, A. (2021). Uptake of CO₂ and H₂O by ⁴He-cooled ΛCDM detectors. Química de Exemplo, 7.",
      "Lima, B. (2018). Trading at $5 and $10. Exemplo.",
      "Lima, B. (2019). Trading at $5 and $10. Exemplo.",
      "Moura, C. (2022). Growth of x^2^ in CO~2~ at ⟦K_L⟧. Química de Exemplo, 8.",
      "Nunes, E. (2023). Notes on ℏω [Preprint]. arXiv. https://arxiv.org/abs/2301.00003",
      "Prado, L. (2023). Attention to ⟦K_L⟧ [Preprint]. arXiv. https://arxiv.org/abs/2302.00004",
      "Reis, I. (2016). A stable paper.",
    ]
  `));
  it("levadas ao BibTeX e trazidas de volta, são as mesmas", () => {
    const semId = (r: Referencia) => ({ ...r, id: "" });
    expect(trazer(textoEmBibtex(OBRAS.map((o) => o.referencia))).map((o) => semId(o.referencia))).toEqual(OBRAS.map((o) => semId(o.referencia)));
  });
  it("o aviso só no que mudou ou faltou", () => {
    expect(OBRAS.flatMap((o) => o.perdas.map((p) => `${o.referencia.chave}: ${p}`))).toMatchInlineSnapshot(`
      [
        "alves2019: os autores: o arquivo não traz todos os nomes (diz “e outros”)",
      ]
    `);
  });
});
