// Parte 4b-1: as contas da galeria dos modelos (o que cada cartão diz, os
// nomes, duplicar, quem depende de um modelo e as opções do seletor).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { comCitacoesDe, comDadosDaInstituicao, escreverArquivoDeModelo, modeloAPartirDe } from "./arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "./conferir";
import { conferirModelosDaPessoa } from "./da-pessoa";
import {
  descricaoDoModeloDoApud,
  duplicarModelo,
  linhasDoCartao,
  nomeParaAPessoa,
  normasDoCartao,
  nomeDaCopia,
  opcoesDeModelo,
  problemaDoModelo,
  problemaDoNome,
  quemDependeDe,
} from "./galeria";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const resolvidos = conferirModelos(doApud).map((r) => r.resolvido!);
const peloNome = (n: string) => resolvidos.find((m) => m.identificacao.nome === n)!;
const apa = peloNome("APA");
const abnt = peloNome("ABNT");

const revista = comDadosDaInstituicao(modeloAPartirDe(apa, "Revista X", { codigo: "m-aaaaaaaaaaaa", data: "01/12/2026" }), {
  instituicao: "Universidade Y",
  logo: { id: "logo1", formato: "png", dados: "iVBORw0KGgo=" },
});
const pessoal = comCitacoesDe(modeloAPartirDe(abnt, "Minha ABNT", { codigo: "m-bbbbbbbbbbbb", data: "01/12/2026" }), apa);

describe("os cartões da galeria", () => {
  const daPessoa = conferirModelosDaPessoa(doApud, [
    { nome: "Revista X.apudmodelo", conteudo: escreverArquivoDeModelo(revista) },
    { nome: "Minha ABNT.apudmodelo", conteudo: escreverArquivoDeModelo(pessoal) },
    { nome: "Estragado.apudmodelo", conteudo: "{" },
  ]);

  it("dizem de onde o modelo vem, as citações, a logo e a revisão", () => {
    expect(linhasDoCartao(daPessoa[0])).toEqual([`sobre a APA, revisão ${apa.identificacao.revisao}`, "com a logo da instituição", "revisão 1, 01/12/2026"]);
    expect(linhasDoCartao(daPessoa[1])).toEqual([`sobre a ABNT, revisão ${abnt.identificacao.revisao}`, `citações da APA, revisão ${apa.identificacao.revisao}`, "revisão 1, 01/12/2026"]);
  });

  it("um modelo com erro tem o problema, e fica fora do seletor", () => {
    expect(problemaDoModelo(daPessoa[0])).toBeUndefined();
    expect(problemaDoModelo(daPessoa[2])).toBeTruthy();
    expect(linhasDoCartao(daPessoa[2])).toEqual([]);
    const opcoes = opcoesDeModelo(resolvidos, daPessoa);
    expect(opcoes.map((o) => [o.nome, o.grupo])).toEqual([
      ["Em branco", "apud"],
      ["ABNT", "apud"],
      ["APA", "apud"],
      ["Minha ABNT", "pessoa"],
      ["Revista X", "pessoa"],
    ]);
    expect(opcoes[4].id).toBe("m-aaaaaaaaaaaa");
  });

  it("os do Apud têm uma linha que diz o que são", () => {
    expect(descricaoDoModeloDoApud(peloNome("Em branco"))).toMatch(/Sem norma/);
    expect(descricaoDoModeloDoApud(abnt)).toMatch(/NBR/);
    expect(descricaoDoModeloDoApud(apa)).toMatch(/7ª/);
  });

  it("o cartão diz as normas com o ano e o dia da conferência, lidos do arquivo do modelo (17b)", () => {
    expect(descricaoDoModeloDoApud(abnt)).toBe("NBR 14724:2024 · 6023:2025 · 10520:2023 · conferido em 02/12/2026");
    expect(normasDoCartao(abnt)).toBe(descricaoDoModeloDoApud(abnt));
    expect(descricaoDoModeloDoApud(apa)).toBe("APA 7ª edição");
    expect(normasDoCartao(peloNome("Em branco"))).toBeUndefined();
  });

  it("o nome do modelo é o mesmo em toda parte: a versão da norma não entra (17b)", () => {
    expect(nomeParaAPessoa(abnt.identificacao)).toBe("ABNT");
    expect(nomeParaAPessoa(apa.identificacao)).toBe("APA");
  });
});

describe("os nomes", () => {
  it("recusa o vazio, o de um modelo do Apud e o de outro modelo da pessoa (sem ligar para maiúsculas)", () => {
    const apud = ["Em branco", "ABNT", "APA"];
    expect(problemaDoNome("  ", apud, [])).toMatch(/Escreva/);
    expect(problemaDoNome("abnt", apud, [])).toMatch(/modelo que vem pronto/);
    expect(problemaDoNome("revista  x", apud, ["Revista X"])).toMatch(/já tem/);
    expect(problemaDoNome("Revista X", apud, ["Revista X"], "Revista X")).toBeUndefined();
    expect(problemaDoNome("Revista Z", apud, ["Revista X"])).toBeUndefined();
    expect(problemaDoNome("x".repeat(81), apud, [])).toMatch(/curto/);
  });

  it("a cópia ganha \"(cópia)\", e um número se já houver", () => {
    expect(nomeDaCopia("Revista X", ["Revista X"])).toBe("Revista X (cópia)");
    expect(nomeDaCopia("Revista X", ["Revista X", "Revista X (cópia)"])).toBe("Revista X (cópia 2)");
  });
});

describe("duplicar e apagar", () => {
  it("a cópia tem outro código, a revisão 1 e o mesmo modelo de cima, com os mesmos valores", () => {
    const copia = duplicarModelo(revista, "Revista X (cópia)", { codigo: "m-cccccccccccc", data: "02/12/2026" });
    expect(copia.identificacao).toMatchObject({ id: "m-cccccccccccc", nome: "Revista X (cópia)", revisao: 1, dataDaRevisao: "02/12/2026", herdaDe: revista.identificacao.herdaDe });
    expect(copia.dadosDaInstituicao).toEqual(revista.dadosDaInstituicao);
    const conferidos = conferirModelosDaPessoa(doApud, [
      { nome: "a.apudmodelo", conteudo: escreverArquivoDeModelo(revista) },
      { nome: "b.apudmodelo", conteudo: escreverArquivoDeModelo(copia) },
    ]);
    expect(conferidos.map((c) => c.mensagens.filter((m) => m.gravidade === "erro"))).toEqual([[], []]);
    expect(conferidos[1].resolvido!.valores).toEqual(
      new Map([...conferidos[0].resolvido!.valores].map(([el, p]) => [el, new Map([...p].map(([k, v]) => [k, v.de === "Revista X" ? { ...v, de: "Revista X (cópia)" } : v]))])),
    );
  });

  it("os modelos que vêm de um modelo (herdam dele ou tiram dele as citações)", () => {
    const deBaixo = modeloAPartirDe(conferirModelosDaPessoa(doApud, [{ nome: "a.apudmodelo", conteudo: escreverArquivoDeModelo(revista) }])[0].resolvido!, "Cópia da revista", {
      codigo: "m-dddddddddddd",
    });
    const daPessoa = conferirModelosDaPessoa(doApud, [
      { nome: "a.apudmodelo", conteudo: escreverArquivoDeModelo(revista) },
      { nome: "b.apudmodelo", conteudo: escreverArquivoDeModelo(deBaixo) },
    ]);
    expect(quemDependeDe("m-aaaaaaaaaaaa", daPessoa)).toEqual(["Cópia da revista"]);
    expect(quemDependeDe("m-dddddddddddd", daPessoa)).toEqual([]);
  });
});
