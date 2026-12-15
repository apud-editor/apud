// O documento de prova com trechos em outro idioma (3n-3b; ideia 14 da decisão
// 37): um parágrafo a mais, logo depois do primeiro, com uma expressão em
// francês entre aspas e uma palavra em inglês em itálico, e a epígrafe da
// Abertura trocada por uma em inglês, marcada. Usado pelo gabarito
// (scripts/codigo-lib.ts), pelos testes do PDF (src/conversor/idioma.test.ts) e
// pelo exemplo para o Windows (testes/exemplos/idioma-por-dentro.apud).
//
// As aspas entram no trecho marcado: elas são do idioma do trecho (« » em
// francês). Uma aspa fora do trecho segue o idioma do trabalho.

import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import type { Bloco, BlocoDaAbertura, Paragrafo, TrechoDeTexto } from "../src/documento/modelo";

/** O parágrafo a mais: “le soin” em francês, com as aspas, e “care” em inglês, em itálico. */
export const PARAGRAFO_EM_OUTROS_IDIOMAS: Paragrafo = {
  tipo: "paragrafo",
  trechos: [
    { texto: "Na literatura francesa, o cuidado aparece como " },
    { texto: '"le soin"', idioma: "fr" },
    { texto: ', e na de língua inglesa, como "' },
    { texto: "care", idioma: "en", marcas: ["italico"] },
    { texto: '", palavra que reúne o cuidar e o se importar.' },
  ],
};

/** A epígrafe em inglês, marcada (Shakespeare, Hamlet, ato 4, cena 5). */
export const EPIGRAFE_EM_INGLES: TrechoDeTexto = { texto: '"We know what we are, but know not what we may be."', idioma: "en" };

const comeca = (b: Bloco, comeco: string) => b.tipo === "paragrafo" && b.trechos.map((t) => ("texto" in t ? t.texto : "")).join("").startsWith(comeco);

/** O documento de prova com os trechos em outro idioma. */
export function comTrechosEmOutroIdioma(d: DocumentoDeAntes): DocumentoDeAntes {
  const i = d.blocos.findIndex((b) => comeca(b, "O acolhimento é a primeira"));
  if (i < 0) throw new Error("não achei o primeiro parágrafo do documento de prova");
  const blocos: Bloco[] = [...d.blocos.slice(0, i + 1), PARAGRAFO_EM_OUTROS_IDIOMAS, ...d.blocos.slice(i + 1)];
  if (!d.abertura.blocos.some((b) => b.tipo === "epigrafe")) throw new Error("o documento de prova não tem epígrafe");
  const abertura: BlocoDaAbertura[] = d.abertura.blocos.map((b) => (b.tipo === "epigrafe" ? { ...b, paragrafos: [[EPIGRAFE_EM_INGLES]], autoria: "William Shakespeare" } : b));
  return { ...d, blocos, abertura: { ...d.abertura, blocos: abertura } };
}
