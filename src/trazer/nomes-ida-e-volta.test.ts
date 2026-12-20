// R9b, W21: exportar as obras e importar de volta não perde nem muda nenhum nome, nos três formatos.
// O BibTeX e o RIS perdiam a partícula do fim dos prenomes ("SILVA, Maria Lucia Lopes da" saía
// "Silva, Maria Lucia Lopes"), e o BibTeX lia o sobrenome com partícula na frente ("de Castro") como
// "Castro, Ana de".

import { describe, expect, it } from "vitest";
import type { Autor, Referencia } from "../documento/modelo";
import { lerBibtex, lerRis, textoEmBibtex, textoEmRis } from "./bibtex-ris";
import { CAMPO_DO_APUD, lerCslJson, levarEmCslJson, textoEmCslJson } from "./csl-json";
import type { ArquivoTrazido } from "./csl-json";

/** Os nomes de prova: partícula depois dos prenomes, antes do sobrenome, nome composto e os dois juntos. */
const NOMES: Autor[] = [
  { sobrenome: "Silva", prenomes: "Maria Lucia Lopes da" },
  { sobrenome: "Medeiros", prenomes: "Fernanda Cavalcanti de" },
  { sobrenome: "Santos", prenomes: "José dos" },
  { sobrenome: "Silva", prenomes: "J. da" },
  { sobrenome: "Assis", prenomes: "Machado de" },
  { sobrenome: "de Castro", prenomes: "Ana" },
  { sobrenome: "da Costa e Silva", prenomes: "Alberto" },
  { sobrenome: "Van der Berg", prenomes: "Jan" },
  { sobrenome: "d'Ávila", prenomes: "Maria" },
  { sobrenome: "Souza Santos", prenomes: "Boaventura de" },
  { sobrenome: "Oliveira Neto", prenomes: "João" },
  { sobrenome: "Lévi-Strauss", prenomes: "Claude" },
  { sobrenome: "Buarque de Holanda", prenomes: "Sérgio" },
  { sobrenome: "Freire" },
];

/** Uma obra por nome, com o nome no autor, e as pessoas dos outros papéis (organizadores, tradutor). */
const obras: Referencia[] = [
  ...NOMES.map((a, i) => ({ id: `r${i}`, tipo: "livro", titulo: `Obra ${i}`, autores: [a], data: { ano: 2000 + i } }) as unknown as Referencia),
  {
    id: "cap",
    tipo: "capitulo",
    titulo: "Um capítulo",
    autores: [NOMES[0], NOMES[5]],
    data: { ano: 2020 },
    publicacao: { titulo: "O livro", organizadores: [NOMES[1], NOMES[7]] },
  } as unknown as Referencia,
  {
    id: "trad",
    tipo: "livro",
    titulo: "Traduzido",
    autores: [NOMES[9]],
    papeis: { tradutor: [NOMES[2], NOMES[6]] },
    data: { ano: 2011 },
  } as unknown as Referencia,
];

const opcoes = () => ({ existentes: [] as string[] });
const lidas = (r: ArquivoTrazido | { erro: string }) => {
  if ("erro" in r) throw new Error(r.erro);
  expect(r.erros).toEqual([]);
  return r.obras.map((o) => o.referencia);
};
/** As pessoas de cada obra, para comparar: os autores, os organizadores e os tradutores. */
const pessoas = (rs: readonly Referencia[]) => rs.map((r) => ({ autores: r.autores, organizadores: r.publicacao?.organizadores, tradutores: r.papeis?.tradutor }));

describe("W21: os nomes vão e voltam iguais", () => {
  it("BibTeX", () => {
    const bib = textoEmBibtex(obras);
    expect(bib).toContain("author = {Silva, Maria Lucia Lopes da}");
    expect(bib).toContain("author = {Medeiros, Fernanda Cavalcanti de}");
    expect(bib).toContain("{de Castro}, Ana");
    expect(pessoas(lidas(lerBibtex(bib, opcoes())))).toEqual(pessoas(obras));
  });

  it("RIS", () => {
    const ris = textoEmRis(obras);
    expect(ris).toContain("AU  - Silva, Maria Lucia Lopes da");
    expect(ris).toContain("AU  - de Castro, Ana");
    expect(pessoas(lidas(lerRis(ris, opcoes())))).toEqual(pessoas(obras));
  });

  it("CSL-JSON, com a cópia do Apud", () => {
    expect(pessoas(lidas(lerCslJson(textoEmCslJson(obras), opcoes())))).toEqual(pessoas(obras));
  });

  it("CSL-JSON sem a cópia do Apud (como o Zotero o devolve)", () => {
    const semCopia = levarEmCslJson(obras).map(({ [CAMPO_DO_APUD]: _c, ...item }) => item);
    expect(pessoas(lidas(lerCslJson(JSON.stringify(semCopia), opcoes())))).toEqual(pessoas(obras));
  });
});
