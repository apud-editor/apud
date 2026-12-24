// R18c: o corretor não sublinha nomes de pessoa.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { dadosVazios, type DadosDoTrabalho, type Referencia } from "../documento/modelo";
import { CampoDoAutor } from "./comecar/CampoDoAutor";
import FormularioDeReferencia from "./FormularioDeReferencia";
import MembrosDaBanca from "./MembrosDaBanca";

const nada = () => {};
const dados: DadosDoTrabalho = { ...dadosVazios(), orientador: "Marta Ribeiro", banca: [{ orientador: true }, { nome: "Caio Matos" }] };

/** As entradas do HTML que têm `nome` (no nome para o leitor de tela ou no exemplo), com o que dizem do corretor. */
const corretorDe = (html: string, nome: RegExp) =>
  [...html.matchAll(/<(?:input|textarea)\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((e) => nome.test(e))
    .map((e) => /spellcheck="(\w+)"/i.exec(e)?.[1] ?? "ligado");

describe("os campos de nome, sem corretor", () => {
  it("o do autor (Novo trabalho, Importar e Dados do trabalho)", () => {
    const html = renderToStaticMarkup(createElement(CampoDoAutor, { numero: 1, value: "Ana Souza", outros: [], aoMudar: nada }));
    expect(corretorDe(html, /autor 1/)).toEqual(["false"]);
  });

  it("o nome de cada membro da banca, nos dois desenhos", () => {
    for (const emTabela of [true, false]) {
      const html = renderToStaticMarkup(createElement(MembrosDaBanca, { dados, aoMudar: nada, funcaoDoOrientador: "Orientador(a)", emTabela }));
      expect(corretorDe(html, /aria-label="Nome"|placeholder="Nome completo"/), String(emTabela)).toEqual(["false", "false"]);
    }
  });

  it("os da obra: sobrenome, prenomes e nome de instituição", () => {
    const base: Referencia = {
      id: "r1",
      tipo: "livro",
      autores: [{ sobrenome: "Silva", prenomes: "João" }, { instituicao: "IBGE" }],
      titulo: "Obra",
    };
    const html = renderToStaticMarkup(createElement(FormularioDeReferencia, { base, existentes: [], aoSalvar: nada, aoCancelar: nada }));
    expect(corretorDe(html, /Sobrenome|Prenomes|instituição 2/)).toEqual(["false", "false", "false"]);
  });
});
