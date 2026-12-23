// O título do trabalho no começo do texto (R14h): as perguntas que cada lugar do programa faz sobre ele. Os trabalhos de
// antes estão em src/arquivos/titulo-no-comeco.test.ts, e o trabalho aberto, em src/telas/titulo-no-comeco-do-texto.test.ts.

import { describe, expect, it } from "vitest";
import { carregarModelo, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { avisosDoTexto } from "../citacoes/todas";
import { comTexto } from "../documento/lista";
import type { Bloco, Documento, Titulo } from "../documento/modelo";
import { ehCapitulo, tituloDoComeco } from "../documento/titulo-do-comeco";
import { documentoParaTypst } from "../conversor/typst";
import { conferirModelos } from "../modelos/conferir";
import { oQueMudou } from "../modelos/mudou";
import { painelDoElemento } from "../modelos/painel";
import { readFileSync } from "node:fs";
import { comecandoPeloTitulo } from "./titulo-do-comeco";

const TITULO = "A escuta";
const apa = carregarModelo("apa.txt");
const titulo = (extra: Partial<Titulo> = {}, texto = TITULO): Titulo => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }], ...extra });
const doTrabalho = titulo({ doTrabalho: true });
const par = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });

describe("qual bloco é o título do trabalho no começo do texto", () => {
  it("o primeiro do texto, com a marca, igual ao título (parágrafos vazios antes dele não contam)", () => {
    expect(tituloDoComeco([doTrabalho, par("a")], TITULO)).toBe(doTrabalho);
    expect(tituloDoComeco([{ tipo: "paragrafo", trechos: [] }, doTrabalho], TITULO)).toBe(doTrabalho);
  });

  it.each<[string, Bloco[]]>([
    ["sem a marca (a pessoa o escreveu)", [titulo()]],
    ["editado", [titulo({ doTrabalho: true }, "A escuta na escola")]],
    ["depois de um texto", [par("a"), doTrabalho]],
    ["o segundo, quando o primeiro já é ele", [titulo(), doTrabalho]],
  ])("não é: %s; é um capítulo como os outros", (_, blocos) => {
    expect(tituloDoComeco(blocos, TITULO)).toBeUndefined();
    for (const b of blocos) if (b.tipo === "titulo") expect(ehCapitulo(b, undefined)).toBe(true);
  });

  it("não é um capítulo", () => {
    expect(ehCapitulo(doTrabalho, doTrabalho)).toBe(false);
    expect(ehCapitulo(titulo(), doTrabalho)).toBe(true);
  });
});

it("com a lista de referências por capítulo, o que vem depois dele não é um capítulo sem lista", () => {
  const cita: Bloco = { tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "s" }] } }] };
  const avisos = (b: Titulo) => avisosDoTexto([b, cita, titulo({}, "Método"), { tipo: "referencias" }], { titulo: TITULO, porCapitulo: true }).map((a) => a.tipo);
  expect(avisos(doTrabalho)).not.toContain("capitulo-sem-lista");
  expect(avisos(titulo())).toContain("capitulo-sem-lista");
});

it("no PDF, ele fica fora do sumário, e o mesmo título escrito pela pessoa continua nele", () => {
  const base = comoNaNorma(documentoDeProva().documento, apa);
  const comeco = (b: Titulo): Documento => ({ ...comTexto(base, [b, par("Texto.")]), dados: { ...base.dados, titulo: TITULO, subtitulo: undefined } });
  const linha = (b: Titulo) => documentoParaTypst(comeco(b), apa, {}).split("\n").find((l) => l.includes("#heading(level: 1") && l.includes(`[${TITULO}]`));
  expect(linha(doTrabalho)).toContain("outlined: false");
  expect(linha(titulo())).not.toContain("outlined: false");
});

describe("a regra no modelo diz só o que o trabalho novo traz", () => {
  it("no Editor de modelo, ela se chama «Trabalho novo começa pelo título»", () => {
    const { secoes } = painelDoElemento(apa, apa, "titulos.repetido");
    expect(JSON.stringify(secoes)).toContain("Trabalho novo começa pelo título");
  });

  it("mudá-la numa revisão do modelo não pergunta nada ao trabalho que já existe", () => {
    const conteudo = readFileSync("modelos/apa.txt", "utf8").replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) + 1}`).replace(/^repetir no começo do texto: sim /m, "repetir no começo do texto: não ");
    const arquivos = ["em-branco.txt", "abnt.txt"].map((nome) => ({ nome, conteudo: readFileSync(`modelos/${nome}`, "utf8") }));
    const nova = conferirModelos([...arquivos, { nome: "apa.txt", conteudo }]).find((x) => x.resolvido?.identificacao.nome === "APA")!.resolvido!;
    expect(nova.valores.get("titulos.repetido")!.get("repetir no começo do texto")!.texto).toBe("não");
    expect(oQueMudou(apa, nova)).toMatchObject({ perguntar: [], sozinhas: 1 });
  });

  it("um documento sem título nos Dados não ganha um bloco vazio", () => {
    const base = comoNaNorma(documentoDeProva().documento, apa);
    const sem = { ...comTexto(base, [par("Texto.")]), dados: { ...base.dados, titulo: "", subtitulo: undefined } };
    expect(comecandoPeloTitulo(sem, apa)).toEqual(sem);
  });
});
