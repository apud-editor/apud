// O trecho anotado no PDF e no Word (R15d): em ABNT, APA e Vancouver, o que "Usar no texto" põe no trabalho é o mesmo que se
// escreveria à mão, e sai certo nos dois arquivos. Trocar a norma depois muda a citação como em qualquer outra.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { lerPdf, textoDa } from "../../scripts/pdf-de-teste";
import { comoNaNorma, documentoDeProva, normaDoArtigo } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import type { Bloco, Citacao, Documento, Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { NormaDoTrabalho } from "../modelos/norma";
import { documentoParaWordComLista } from "../word/com-lista";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { porOTrecho, type TrechoAnotado } from "./usar-trecho";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const NORMAS = {
  abnt: normaDoArtigo({ norma: "abnt.txt" }).norma,
  apa: normaDoArtigo({ norma: "apa.txt" }).norma,
  vancouver: normaDoArtigo({ norma: "abnt.txt", estilo: "vancouver-nlm.csl" }).norma,
};
type Nome = keyof typeof NORMAS;

const OBRAS: Referencia[] = [{ id: "souza", tipo: "livro", autores: [{ sobrenome: "Souza", prenomes: "Ana" }], titulo: "A praça", data: { ano: 2020 }, editora: "Prova", cidade: "Recife" } as Referencia];
const p31 = { tipo: "pagina" as const, valor: "31" };
const FRASE = "a praça “aberta” é de quem fica";
const LONGO = `${"o banco sem encosto manda embora quem precisava ficar ali por mais tempo e ninguém pergunta por quê ".repeat(5).trim()}.`;

/** Usa o trecho no fim de "Diz o texto" (o ponto da frase vem depois do cursor). */
function usado(t: Omit<TrechoAnotado, "obra" | "localizador">, norma: NormaDoTrabalho): Bloco[] {
  const doc = NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Diz o texto." }] }]));
  const tr = EditorState.create({ doc, selection: TextSelection.create(doc, 12) }).tr;
  porOTrecho(tr, { obra: "souza", localizador: p31, ...t }, norma.modelo, false);
  return blocosDoEditor(tr.doc.toJSON());
}
const simples: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "souza", localizador: p31 }] };
const deOutra: Citacao = { tipo: "apud", direta: true, original: "CNDH, 2019", obra: { referencia: "souza", localizador: p31 } };
/** O que a pessoa escreveria à mão. */
const naFrase = (citacao: Citacao): Bloco[] => [{ tipo: "paragrafo", trechos: [{ texto: "Diz o texto “a praça ‘aberta’ é de quem fica” " }, { citacao }, { texto: "." }] }];
const emBloco = (citacao: Citacao): Bloco[] => [
  { tipo: "paragrafo", trechos: [{ texto: "Diz o texto." }] },
  { tipo: "citacaoLonga", paragrafos: [[{ texto: `${LONGO} ` }, { citacao }]] },
];

const documento = (blocos: Bloco[], norma: NormaDoTrabalho): Documento => ({ ...comoNaNorma(documentoDeProva().documento, norma.modelo), blocos, referencias: OBRAS });
/** Sem espaços nem hífens: o PDF parte as palavras nas linhas. */
const junto = (s: string) => s.replace(/[\s­-]+/g, "");
async function noPapel(blocos: Bloco[], norma: NormaDoTrabalho) {
  const doc = documento(blocos, norma);
  const pdf = await lerPdf({ doc, modelo: norma.modelo, typst: documentoParaTypstComLista(doc, norma.modelo, { csl: norma.csl }) });
  const xml = strFromU8(unzipSync(await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }))["word/document.xml"]);
  return { pdf: junto(pdf.map(textoDa).join(" ")), word: junto([...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("")) };
}

describe.each<[Nome, string, string]>([
  ["abnt", "(Souza, 2020, p. 31)", "(CNDH, 2019 apud Souza, 2020, p. 31)"],
  ["apa", "(Souza, 2020, p. 31)", "(CNDH, 2019, como citado em Souza, 2020, p. 31)"],
  ["vancouver", "(1)", "(CNDH, 2019 apud 1)"],
])("%s", (nome, comum, segundaMao) => {
  const norma = NORMAS[nome];
  it("o que entra é o que se escreveria à mão, curto e longo, também de outra obra", () => {
    const curto = [{ texto: `${FRASE}.` }];
    const longo = [{ texto: LONGO }];
    expect(usado({ texto: curto }, norma)).toEqual(naFrase(simples));
    expect(usado({ texto: longo }, norma)).toEqual(emBloco(simples));
    expect(usado({ texto: curto, original: "CNDH, 2019" }, norma)).toEqual(naFrase(deOutra));
    expect(usado({ texto: longo, original: "CNDH, 2019" }, norma)).toEqual(emBloco(deOutra));
  });
  it("sai no PDF e no Word", async () => {
    const texto = [{ texto: `${FRASE}.` }];
    const longo = [{ texto: LONGO }];
    const { pdf, word } = await noPapel([...usado({ texto }, norma), ...usado({ texto: longo }, norma), ...usado({ texto, original: "CNDH, 2019" }, norma), ...usado({ texto: longo, original: "CNDH, 2019" }, norma)], norma);
    for (const saida of [pdf, word]) {
      for (const c of [comum, segundaMao]) {
        expect(saida).toContain(junto(`Diz o texto “a praça ‘aberta’ é de quem fica” ${c}`));
        // O ponto do trecho longo: na APA, antes da chamada; na ABNT, depois ("ponto final: depois da chamada").
        expect(saida).toContain(junto(nome === "apa" ? `ninguém pergunta por quê. ${c}` : `ninguém pergunta por quê ${c}.`));
      }
    }
  }, 60_000);
});

it("trocar a norma depois muda a citação do trecho", async () => {
  const blocos = usado({ texto: [{ texto: FRASE }], original: "CNDH, 2019" }, NORMAS.abnt);
  for (const [nome, sai] of [["abnt", "2019 apud Souza"], ["apa", "2019, como citado em Souza"], ["vancouver", "2019 apud 1)"]] as const) expect((await noPapel(blocos, NORMAS[nome])).word).toContain(junto(sai));
}, 60_000);
