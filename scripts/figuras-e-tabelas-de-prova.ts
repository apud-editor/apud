// As peças dos testes da R27o-7 (as figuras e as tabelas no fim do trabalho, a tabela curta, a legenda corrida e o número em romanos), no
// PDF e no Word: os blocos, os nomes das opções e o artigo com três figuras e duas tabelas.

import { join } from "node:path";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento, type Figura, type Trecho } from "../src/documento/modelo";
import { raiz } from "./pdf-de-teste";
import { carregarNorma, documentoDeProva, imagemDoDisco } from "./prova-lib";

export const imagem = { ...imagemDoDisco(join(raiz, "testes", "trabalho-de-teste", "logo-universidade.png"), "logo.png"), id: "img" };
export const QUALQUER = "Uma frase qualquer que só ocupa o lugar de um texto de verdade na página do trabalho. ";
export const nota = (texto: string): Trecho => ({ nota: { trechos: [{ texto }] } }) as Trecho;
export const ref = (alvo: string): Trecho => ({ referenciaCruzada: { alvo } }) as Trecho;
export const citar = (referencia: string): Trecho => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } }) as Trecho;
export const p = (texto: string, vezes = 0, ...mais: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: `${texto} ` }, ...mais, { texto: ` ${QUALQUER.repeat(vezes)}` }] });
export const h = (texto: string, nivel = 1): Bloco => ({ tipo: "titulo", nivel, trechos: [{ texto }] }) as Bloco;
export const fig = (id: string, resto: object = {}): Bloco => ({ tipo: "figura", id, imagem: "img", largura: 40, titulo: [{ texto: `Desenho${id}` }], fonte: [{ texto: `Autoria${id}` }], ...resto }) as unknown as Figura & Bloco;
/** Uma tabela com `n` linhas no corpo: "Lin01", "Lin02"...; as notas vão nas primeiras. */
export const tab = (id: string, n: number, resto: object = {}, notas: string[] = []): Bloco =>
  ({
    tipo: "tabela", id, cabecalho: 1, titulo: [{ texto: `Dados${id}` }], fonte: [{ texto: `Origem${id}` }],
    linhas: [[[{ texto: "Item" }], [{ texto: "Valor" }]], ...Array.from({ length: n }, (_, i) => [[{ texto: `Lin${String(i + 1).padStart(2, "0")}` }, ...(notas[i] ? [nota(notas[i])] : [])], [{ texto: String(i) }]])],
    ...resto,
  }) as unknown as Bloco;
export const lista: Bloco = { tipo: "referencias" } as Bloco;
export const apendice = (texto: string): Bloco => ({ tipo: "apendice", trechos: [{ texto }] }) as Bloco;

export const CURTA = "Ilustrações › Tabela › tabela curta";
export const FIGURAS = "Ilustrações › Figura › lugar no trabalho";
export const TABELAS = "Ilustrações › Tabela › lugar no trabalho";
export const NO_FIM = { [FIGURAS]: "no fim do trabalho", [TABELAS]: "no fim do trabalho" };

/** Um trabalho com estes blocos e a norma dele, com as opções mudadas; um artigo, para o texto começar na primeira página. */
export function trabalhoCom(blocos: Bloco[], ajustes: Record<string, string> = {}, arquivo = "abnt.txt", artigo = true) {
  const n = carregarNorma(arquivo, ajustes);
  const vazio = documentoVazio();
  const doc: Documento = { ...vazio, dados: { ...vazio.dados, ...(artigo ? { tipo: "artigo" as const } : {}) }, blocos: [FIM_DA_ABERTURA, ...blocos], imagens: [imagem], referencias: documentoDeProva().documento.referencias };
  return { doc, modelo: n.modelo, csl: n.csl };
}

/** Três figuras e duas tabelas no texto, a lista de referências e um apêndice com a figura dele. */
export const artigoDeProva = (): Bloco[] => [
  h("INTRO"),
  p("abre", 3, ref("f1"), { texto: " " }, citar("silva2019"), { texto: " e " }, ref("t1")),
  { ...(fig("f1") as object), titulo: [{ texto: "Primeira" }] } as Bloco,
  tab("t1", 4),
  h("METODO"),
  p("segue", 3, ref("f2"), { texto: " e " }, ref("t2")),
  tab("t2", 4, { deitada: true }),
  { ...(fig("f2") as object), titulo: [{ texto: "Segunda" }], deitada: true } as Bloco,
  { ...(fig("f3") as object), titulo: [{ texto: "Terceira" }] } as Bloco,
  p("fecha", 2),
  lista,
  apendice("ROTEIRO"),
  p("noapendice", 2),
  { ...(fig("f4") as object), titulo: [{ texto: "Anexada" }] } as Bloco,
];
