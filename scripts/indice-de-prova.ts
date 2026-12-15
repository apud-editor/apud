// O documento de prova com o índice remissivo (3n-2b, NBR 6034:2004): termos
// marcados no texto (alguns em títulos, um com subcabeçalhos e um nome na
// forma invertida), um parágrafo a mais com o nome e o bloco do índice no fim,
// com um "ver" e um "ver também". Usado pelo gabarito (scripts/codigo-lib.ts)
// e pelo exemplo para o Windows (testes/exemplos/indice-por-dentro.apud).

import type { Documento } from "../src/documento/modelo";
import { noTexto } from "./abertura-de-prova";
import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import { ehCitacao, ehNota, ehReferenciaCruzada, type Bloco, type ListaDoIndice, type TermoDoIndice, type Trecho, type TrechoDeTexto } from "../src/documento/modelo";

const ehTexto = (t: Trecho): t is TrechoDeTexto => !ehCitacao(t) && !ehNota(t) && !ehReferenciaCruzada(t);

/** Marca a primeira vez que o texto aparece (num pedaço ainda sem marca) como um termo do índice. */
function marcar(trechos: Trecho[], alvo: string, indice: TermoDoIndice): Trecho[] {
  const i = trechos.findIndex((t) => ehTexto(t) && !t.indice && t.texto.includes(alvo));
  if (i < 0) throw new Error(`“${alvo}” não está no texto`);
  const t = trechos[i] as TrechoDeTexto;
  const k = t.texto.indexOf(alvo);
  const pedacos = [{ ...t, texto: t.texto.slice(0, k) }, { ...t, texto: alvo, indice }, { ...t, texto: t.texto.slice(k + alvo.length) }].filter((p) => p.texto);
  return [...trechos.slice(0, i), ...pedacos, ...trechos.slice(i + 1)];
}

/** Os termos de cada bloco do documento de prova, pelo texto do título ou pelo começo do parágrafo. */
const TERMOS: [comeco: string, alvo: string, indice: TermoDoIndice][] = [
  ["O acolhimento é a primeira", "acolhimento", { forma: "Acolhimento" }],
  ["O acolhimento é a primeira", "saúde mental", { forma: "Saúde mental" }],
  ["O acolhimento é a primeira", "Reforma Psiquiátrica", { forma: "Reforma psiquiátrica" }],
  ["O serviço de saúde mental", "saúde mental", { forma: "Saúde mental" }],
  ["O serviço atende", "sofrimento psíquico", { forma: "Sofrimento psíquico" }],
  ["Escuta inicial", "Escuta inicial", { forma: "Escuta", sub: "inicial" }],
  ["Nos primeiros contatos", "escuta qualificada", { forma: "Escuta", sub: "qualificada" }],
  ["Nos primeiros contatos", "vínculo", { forma: "Vínculo" }],
  ["O acolhimento como prática clínica", "acolhimento", { forma: "Acolhimento" }],
  ["Para ", "vínculo terapêutico", { forma: "Vínculo" }],
  ["O conceito de pulsão", "pulsão", { forma: "Pulsão" }],
  ["Para Sigmund Freud", "Sigmund Freud", { forma: "Freud, Sigmund", tipo: "nome" }],
  ["Para Sigmund Freud", "transferência", { forma: "Transferência" }],
  ["Na universidade", "sofrimento psíquico", { forma: "Sofrimento psíquico" }],
  ["Na universidade", "reforma", { forma: "Reforma psiquiátrica" }],
  ["O estágio mostrou", "acolhimento", { forma: "Acolhimento" }],
];

const textoDe = (b: Bloco) => ("trechos" in b && Array.isArray(b.trechos) ? b.trechos.filter(ehTexto).map((t) => t.texto).join("") : "");

/** O documento de prova com os termos marcados e o bloco do índice (o geral, o dos assuntos ou o dos nomes) no fim. */
export const comIndiceRemissivo =
  (lista: ListaDoIndice = "todos") =>
  <D extends DocumentoDeAntes | Documento>(d: D): D =>
    noTexto(d, (texto) => {
    // Um parágrafo a mais, logo depois do da pulsão, com um nome e a transferência.
    const pulsao = texto.findIndex((b) => textoDe(b).startsWith("O conceito de pulsão"));
    const blocos: Bloco[] = [
      ...texto.slice(0, pulsao + 1),
      { tipo: "paragrafo", trechos: [{ texto: "Para Sigmund Freud, a transferência é o motor do tratamento." }] },
      ...texto.slice(pulsao + 1),
    ];
    for (const [comeco, alvo, indice] of TERMOS) {
      const i = blocos.findIndex((b) => textoDe(b).startsWith(comeco) && textoDe(b).includes(alvo));
      const b = blocos[i];
      if (!b || (b.tipo !== "paragrafo" && b.tipo !== "titulo")) throw new Error(`não achei o bloco de “${comeco}”`);
      blocos[i] = { ...b, trechos: marcar(b.trechos, alvo, indice) };
    }
    blocos.push({
      tipo: "indice",
      lista,
      remissivas: [
        { de: "Acolhida", para: "Acolhimento" },
        { de: "Vínculo", para: "Transferência", tambem: true },
      ],
    });
    return blocos;
    });
