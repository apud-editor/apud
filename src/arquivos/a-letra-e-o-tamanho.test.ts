// R22b: os trabalhos e os modelos de antes, em que a APA escolhia a letra e o tamanho num par ("Georgia 11 pt"), abrem com
// duas escolhas e os mesmos valores. O PDF, o Word e o Markdown saem iguais, e nada é perguntado ao abrir.
//
// Os exemplos foram gravados pelo Apud de antes da R22b (main em f7c8789, 26/12/2026): os trabalhos na versão 56 e o modelo
// da pessoa na 20. Ao lado, o código Typst, o Word (o XML, como o npm run word) e o Markdown daquele Apud. A versão do arquivo
// não subiu: a troca é feita ao abrir.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gabaritoDo } from "../../scripts/word-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { nomeDasParadas } from "../modelos/ajustes";
import { lerArquivoDeModelo, escreverArquivoDeModelo } from "../modelos/arquivo-de-modelo";
import { conferirModelosDaPessoa } from "../modelos/da-pessoa";
import { estilosEmbutidos, modeloEmbutido, modeloEmbutidoSeHouver, textosDosModelos } from "../modelos/embutidos";
import { valorEfetivo } from "../modelos/herdar";
import { modeloAtualDaCopia, oQueMudouNoTrabalho, trabalhoComModeloNovo } from "../modelos/mudou";
import { normaDoTrabalho } from "../modelos/norma";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "./formato";

const pasta = join(import.meta.dirname, "exemplos");
const texto = (arquivo: string) => readFileSync(join(pasta, arquivo), "utf8");
const abrir = (conteudo: string): Trabalho => {
  const r = lerArquivo(conteudo);
  if (!r.ok) throw new Error(r.erro);
  return r.trabalho;
};
const norma = (t: Trabalho) => {
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  expect(n.problemas).toEqual([]);
  return n;
};
const letraETamanho = (t: Trabalho) => {
  const { modelo } = norma(t);
  return [valorEfetivo(modelo, "texto", "fonte")!.texto, valorEfetivo(modelo, "texto", "tamanho")!.texto];
};
const daTurma = conferirModelosDaPessoa(textosDosModelos(), [{ nome: "APA da turma.apudmodelo", conteudo: texto("apa-da-turma-versao-20.apudmodelo") }]);
const atualDe = (t: Trabalho) => modeloAtualDaCopia(t.modelo, modeloEmbutidoSeHouver, daTurma)!;

const COM_O_PAR = [
  { nome: "letra-georgia-apa-versao-56", vale: ["Georgia", "11 pt"], escolhas: { "Texto › fonte": "Georgia", "Texto › tamanho": "11 pt" } },
  { nome: "letra-latin-modern-apa-versao-56", vale: ["Latin Modern", "10 pt"], escolhas: { "Texto › fonte": "Latin Modern", "Texto › tamanho": "10 pt" } },
  // O modelo da turma tem Arial 11: o par “Arial 12 pt” do trabalho só muda o tamanho.
  { nome: "letra-apa-da-turma-versao-56", vale: ["Arial", "12 pt"], escolhas: { "Texto › tamanho": "12 pt" } },
];

describe.each(COM_O_PAR)("$nome", ({ nome, vale, escolhas }) => {
  const t = abrir(texto(`${nome}.apud`));
  const doModelo = () => t.ajustes[t.modelo.identificacao.nome];

  it("abre com a mesma letra e o mesmo tamanho, em duas escolhas", () => {
    expect(letraETamanho(t)).toEqual(vale);
    expect(doModelo()).toEqual(escolhas);
    expect(JSON.stringify([t.ajustes, [...t.modelo.atalhos.keys()]])).not.toContain("fonte e tamanho");
  });

  it("o mesmo PDF, o mesmo Word e o mesmo Markdown", async () => {
    const n = norma(t);
    const opcoes = { titulo: t.nome, csl: n.csl };
    expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(texto(`${nome}.typ`));
    expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(texto(`${nome}.word.xml`));
    expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(texto(`${nome}.md`));
  }, 60_000);

  it("o modelo novo entra sozinho, sem pergunta, e a letra e o tamanho ficam", () => {
    const mudou = oQueMudouNoTrabalho(t, atualDe(t));
    expect(mudou?.perguntar ?? []).toEqual([]);
    const { trabalho, escolhasQueSairam } = trabalhoComModeloNovo(t, atualDe(t), []);
    expect(escolhasQueSairam).toEqual([]);
    expect(letraETamanho(trabalho)).toEqual(vale);
    expect(trabalho.ajustes).toEqual(t.ajustes);
    expect(oQueMudouNoTrabalho(trabalho, atualDe(t))).toBeUndefined();
  });

  it("salvo e aberto de novo, é o mesmo trabalho", () => {
    const salvo = escreverArquivo(t);
    expect(JSON.parse(salvo).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(abrir(salvo)).toEqual(t);
    expect(escreverArquivo(abrir(salvo))).toBe(salvo);
  });
});

describe("as escolhas guardadas da outra norma", () => {
  it("num trabalho em ABNT, o par guardado da APA também vira duas escolhas, e voltar à APA o encontra", () => {
    const t = abrir(texto("letra-abnt-com-a-apa-guardada-versao-56.apud"));
    expect(letraETamanho(t)).toEqual(["Arial", "12 pt"]);
    expect(t.ajustes).toEqual({ ABNT: { "Texto › fonte": "Arial" }, APA: { "Texto › fonte": "Calibri", "Texto › tamanho": "11 pt" } });
    expect(letraETamanho({ ...t, modelo: modeloEmbutido("APA") })).toEqual(["Calibri", "11 pt"]);
  });

  it("o par que guarda a letra do modelo guarda só o tamanho", () => {
    const dados = JSON.parse(texto("letra-abnt-com-a-apa-guardada-versao-56.apud"));
    dados.ajustes.APA = { "texto › Fonte e tamanho": "Times New Roman 14 pt", "Parágrafo › entrelinha": "1,5" };
    expect(abrir(JSON.stringify(dados)).ajustes.APA).toEqual({ "Texto › tamanho": "14 pt", "Parágrafo › entrelinha": "1,5" });
  });

  it("um par que não se lê fica à parte, com as outras escolhas que ele derrubava, e nada se perde ao abrir (R27o-4)", () => {
    const dados = JSON.parse(texto("letra-georgia-apa-versao-56.apud"));
    dados.ajustes.APA["Texto › fonte e tamanho"] = "Georgia";
    dados.ajustes.APA["Parágrafo › entrelinha"] = "1,5";
    expect(abrir(JSON.stringify(dados)).ajustes).toEqual({ ABNT: { "Texto › fonte": "Arial" }, [nomeDasParadas("APA")]: { "Texto › fonte e tamanho": "Georgia", "Parágrafo › entrelinha": "1,5" } });
  });
});

describe("os outros caminhos do par", () => {
  it("o modelo da pessoa feito a partir da APA abre com as duas ajustáveis, e salvo de novo fica igual", () => {
    const lido = lerArquivoDeModelo(texto("apa-da-turma-versao-20.apudmodelo"));
    if (!lido.ok) throw new Error(lido.erro);
    const doTexto = lido.modelo.diferencas.get("texto")!;
    expect([...doTexto].map(([p, v]) => [p, v.texto, v.situacao.tipo, v.atalho])).toEqual([
      ["fonte", "Arial", "ajustavel", undefined],
      ["tamanho", "11 pt", "ajustavel", undefined],
    ]);
    expect(lido.modelo.atalhos.size).toBe(0);
    expect(lerArquivoDeModelo(escreverArquivoDeModelo(lido.modelo))).toEqual(lido);
  });

  it("um modelo de cima que veio junto passa pela mesma troca", () => {
    const deCima = JSON.parse(texto("apa-da-turma-versao-20.apudmodelo")).modelo;
    const filho = { ...deCima, id: "m-5b5c5d5f5g5h", nome: "Filho", herdaDe: { id: deCima.id, nome: deCima.nome, revisao: deCima.revisao }, valores: {}, atalhos: {} };
    const lido = lerArquivoDeModelo(JSON.stringify({ formato: "apud-modelo", versao: 20, modelo: filho, deCima: [deCima] }));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.deCima[0].atalhos.size).toBe(0);
    expect(lido.deCima[0].diferencas.get("texto")!.get("fonte")!.situacao).toEqual({ tipo: "ajustavel" });
  });

  it("uma mudança da letra que a pessoa tinha recusado não é perguntada de novo", () => {
    // O trabalho está na APA da turma com Times 12: a pessoa recusou o Arial 11 quando a turma trocou.
    const dados = JSON.parse(texto("letra-apa-da-turma-versao-56.apud"));
    const daApa = JSON.parse(texto("letra-georgia-apa-versao-56.apud")).modelo;
    dados.ajustes = {};
    for (const p of ["fonte", "tamanho"]) dados.modelo.valores.texto[p] = daApa.valores.texto[p];
    dados.modelo.atalhos.texto = daApa.atalhos.texto;
    dados.modelo.recusadas = [
      { elemento: "texto", propriedade: "fonte", valor: "Arial" },
      { elemento: "texto", propriedade: "tamanho", valor: "11 pt" },
    ];
    const t = abrir(JSON.stringify(dados));
    const mudou = oQueMudouNoTrabalho(t, atualDe(t));
    expect([mudou?.perguntar, mudou?.jaRecusadas]).toEqual([[], 2]);
    expect(letraETamanho(trabalhoComModeloNovo(t, atualDe(t), []).trabalho)).toEqual(["Times New Roman", "12 pt"]);
  });

  it("nem a de um bloco que passou a seguir o tamanho do texto (a citação longa)", () => {
    // A turma tinha a citação longa em 10 pt e tirou a linha: ela passou a seguir o texto (11 pt), e a pessoa recusou.
    const dados = JSON.parse(texto("letra-apa-da-turma-versao-56.apud"));
    dados.ajustes = {};
    dados.modelo.valores.citacaoLonga = { ...dados.modelo.valores.citacaoLonga, tamanho: { valor: "10 pt", origem: "A turma", de: "APA da turma" } };
    dados.modelo.recusadas = [{ elemento: "citacaoLonga", propriedade: "tamanho", valor: "11 pt" }];
    const t = abrir(JSON.stringify(dados));
    const mudou = oQueMudouNoTrabalho(t, atualDe(t));
    expect([mudou?.perguntar, mudou?.jaRecusadas]).toEqual([[], 1]);
    // Depois de salvar e abrir, continua assim.
    const deNovo = abrir(escreverArquivo(t));
    expect(oQueMudouNoTrabalho(deNovo, atualDe(deNovo))?.perguntar).toEqual([]);
  });

  it("um modelo salvo de um trabalho que tinha recusado a letra guardava o valor da APA fixo e sem o par: também fica ajustável", () => {
    const dados = JSON.parse(texto("apa-da-turma-versao-20.apudmodelo"));
    const daApa = { origem: "APA 7 (Student Paper Setup Guide)", de: "APA" };
    dados.modelo.valores.texto = { fonte: { valor: "Arial", ...daApa }, tamanho: { valor: "11 pt", origem: "Normas da turma" } };
    dados.modelo.atalhos = {};
    const lido = lerArquivoDeModelo(JSON.stringify(dados));
    if (!lido.ok) throw new Error(lido.erro);
    const doTexto = lido.modelo.diferencas.get("texto")!;
    // O que a própria turma fixou continua fixo.
    expect([doTexto.get("fonte")!.situacao.tipo, doTexto.get("tamanho")!.situacao.tipo]).toEqual(["ajustavel", "confirmada"]);
  });
});
