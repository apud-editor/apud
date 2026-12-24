// O Editor de modelo por dentro (4b-6a): mudar um valor no modelo da pessoa.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { comDadosDaInstituicao, escreverArquivoDeModelo, modeloAPartirDe } from "./arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "./conferir";
import { conferirModelosDaPessoa } from "./da-pessoa";
import { comEstiloDeCima, elementosComValorProprio, mudancasNaoSalvas, mudarNoModelo, mudarUmValor, origemNoModelo } from "./editar";
import { comEstiloImportado } from "./arquivo-de-modelo";
import { importarEstilo } from "../citacoes/estilo-importado";
import { porCimaDe, valorEfetivo } from "./herdar";
import type { Modelo, ModeloResolvido } from "./tipos";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const resolvidos = conferirModelos(doApud);
const doApudPeloNome = (nome: string) => resolvidos.find((r) => r.resolvido?.identificacao.nome === nome)!.resolvido!;
const apa = doApudPeloNome("APA");
const abnt = doApudPeloNome("ABNT");
const revista = (de: ModeloResolvido = apa): Modelo => modeloAPartirDe(de, "Revista X", { codigo: "m-1a2b3c4d", data: "01/12/2026" });
const texto = (m: ModeloResolvido, el: string, p: string) => valorEfetivo(m, el, p)?.texto;
const mudar = (m: Modelo, el: string, p: string, t: string, deCima = apa) => {
  const r = mudarUmValor(deCima, m, el, p, t);
  if (!r.ok) throw new Error(r.erro);
  return r;
};

describe("mudar um valor no modelo da pessoa", () => {
  it("o valor vira uma diferença do modelo, com a situação do de cima e o aviso de norma", () => {
    const r = mudar(revista(), "citacaoLonga", "recuo à esquerda", "2 cm");
    const v = r.modelo.diferencas.get("citacaoLonga")!.get("recuo à esquerda")!;
    expect(v).toMatchObject({ texto: "2 cm", de: "Revista X", origem: origemNoModelo("Revista X"), situacao: { tipo: "confirmada" } });
    expect(r.avisos).toEqual(["A APA pede “1,27 cm” (APA 7). Com “2 cm”, o modelo sai da norma neste ponto."]);
    expect(texto(porCimaDe(apa, r.modelo), "citacaoLonga", "recuo à esquerda")).toBe("2 cm");
  });

  it("voltar ao valor do de cima apaga a diferença (o modelo volta a seguir a APA)", () => {
    const com = mudar(revista(), "citacaoLonga", "recuo à esquerda", "2 cm").modelo;
    const volta = mudar(com, "citacaoLonga", "recuo à esquerda", "1,27 cm");
    expect(volta.modelo.diferencas.get("citacaoLonga")).toBeUndefined();
    expect(volta.avisos).toEqual([]);
    expect(mudancasNaoSalvas(revista(), volta.modelo)).toEqual([]);
  });

  it("um valor igual ao que o elemento de cima do próprio modelo dá não vira diferença; um diferente dele fica", () => {
    // A revista põe o texto em 11 pt: a citação longa herda.
    const onze = mudar(revista(), "texto", "tamanho", "11 pt").modelo;
    expect(texto(porCimaDe(apa, onze), "citacaoLonga", "tamanho")).toBe("11 pt");
    // 11 pt na citação longa é o que ela já tem: nada a escrever.
    expect(mudar(onze, "citacaoLonga", "tamanho", "11 pt").modelo.diferencas.get("citacaoLonga")).toBeUndefined();
    // 12 pt é o da APA, mas sem a linha a citação ficaria com 11: a linha fica.
    const doze = mudar(onze, "citacaoLonga", "tamanho", "12 pt").modelo;
    expect(doze.diferencas.get("citacaoLonga")?.get("tamanho")?.texto).toBe("12 pt");
    expect(texto(porCimaDe(apa, doze), "citacaoLonga", "tamanho")).toBe("12 pt");
  });

  it("a fonte e o tamanho da APA vão pelo atalho; mudar só o tamanho desfaz o atalho do modelo", () => {
    const par = mudar(revista(), "texto", "fonte e tamanho", "Arial 11 pt");
    expect(par.avisos).toEqual([]);
    expect(par.modelo.atalhos.get("texto")?.get("fonte e tamanho")?.texto).toBe("Arial 11 pt");
    const r1 = porCimaDe(apa, par.modelo);
    expect([texto(r1, "texto", "fonte"), texto(r1, "texto", "tamanho")]).toEqual(["Arial", "11 pt"]);
    const doze = mudar(par.modelo, "texto", "tamanho", "12 pt");
    expect(doze.modelo.atalhos.get("texto")).toBeUndefined();
    const r2 = porCimaDe(apa, doze.modelo);
    expect([texto(r2, "texto", "fonte"), texto(r2, "texto", "tamanho")]).toEqual(["Arial", "12 pt"]);
    // O par de volta ao da APA: sai inteiro.
    const volta = mudar(par.modelo, "texto", "fonte e tamanho", "Times New Roman 12 pt");
    expect(volta.modelo.atalhos.get("texto")).toBeUndefined();
    expect(volta.modelo.diferencas.get("texto")).toBeUndefined();
  });

  it("um par fora das opções da APA entra com o aviso e vira mais uma opção do modelo", () => {
    const r = mudar(revista(), "texto", "fonte e tamanho", "Arial 12 pt");
    expect(r.avisos[0]).toContain("o modelo sai da norma");
    const s = r.modelo.atalhos.get("texto")!.get("fonte e tamanho")!.situacao;
    expect(s.tipo === "escolha" && s.opcoes.includes("Arial 12 pt")).toBe(true);
  });

  it("o que o modelo já escrevia guarda a origem e o comentário; só o valor muda", () => {
    const base = mudar(revista(), "citacaoLonga", "recuo à esquerda", "2 cm").modelo;
    const comNota: Modelo = {
      ...base,
      diferencas: new Map([["citacaoLonga", new Map([["recuo à esquerda", { ...base.diferencas.get("citacaoLonga")!.get("recuo à esquerda")!, origem: "Normas da Revista X", nota: "A revista pede 2 cm." }]])]]),
    };
    const v = mudar(comNota, "citacaoLonga", "recuo à esquerda", "3 cm").modelo.diferencas.get("citacaoLonga")!.get("recuo à esquerda")!;
    expect(v).toMatchObject({ texto: "3 cm", origem: "Normas da Revista X", nota: "A revista pede 2 cm." });
  });

  it("vale também para a montagem e as opções, mesmo fixas na norma, e para as regras de citação (4b-6b); o estilo se troca à parte", () => {
    const titulo = mudar(revista(abnt), "referencias", "título", "BIBLIOGRAFIA", abnt);
    expect(titulo.modelo.diferencas.get("referencias")?.get("título")?.texto).toBe("BIBLIOGRAFIA");
    const etAl = mudar(revista(), "citacoes", "citação, três ou mais autores", "todos os autores");
    expect(etAl.modelo.diferencas.get("citacoes")?.get("citação, três ou mais autores")?.texto).toBe("todos os autores");
    expect(texto(porCimaDe(apa, etAl.modelo), "citacoes", "citação, três ou mais autores")).toBe("todos os autores");
    const citacao = mudarUmValor(apa, revista(), "citacoes", "estilo csl", "abnt");
    expect(citacao).toEqual({ ok: false, erro: "O estilo das referências se troca em “Trocar o estilo…”." });
    expect(mudarUmValor(apa, revista(), "texto", "cor", "azul")).toEqual({ ok: false, erro: "Texto não tem “cor”." });
    expect(mudarUmValor(apa, revista(), "citacaoLonga", "recuo à esquerda", "bastante").ok).toBe(false);
  });

  it("várias propriedades de uma vez; o modelo continua sendo lido e somado sem erros", () => {
    const r = mudarNoModelo(apa, revista(), "citacaoLonga", [
      ["espaço antes", "6 pt"],
      ["espaço depois", "meia linha"],
    ]);
    if (!r.ok) throw new Error(r.erro);
    const lidos = conferirModelosDaPessoa(doApud, [{ nome: "Revista X.apudmodelo", conteudo: escreverArquivoDeModelo(r.modelo) }]);
    expect(lidos[0].mensagens.filter((m) => m.gravidade === "erro")).toEqual([]);
    expect([texto(lidos[0].resolvido!, "citacaoLonga", "espaço antes"), texto(lidos[0].resolvido!, "citacaoLonga", "espaço depois")]).toEqual(["6 pt", "meia linha"]);
    expect(elementosComValorProprio(r.modelo)).toEqual(new Set(["citacaoLonga"]));
    expect(mudancasNaoSalvas(revista(), r.modelo).map((d) => `${d.propriedade}: ${d.depois}`)).toEqual(["espaço antes: 6 pt", "espaço depois: meia linha"]);
  });

  it("o estilo importado trocado por outra versão dele, com o mesmo nome, conta como mudança não salva (R17e)", () => {
    const importado = importarEstilo(readFileSync(join(raiz, "testes", "estilos", "ieee.csl"), "utf8"));
    if (!importado.ok) throw new Error(importado.erro);
    const com = comEstiloImportado(revista(), importado.estilo);
    const outra = { ...com, estilos: com.estilos!.map((e) => ({ ...e, conteudo: `${e.conteudo}<!-- nova -->` })) };
    const { nome } = importado.estilo;
    expect(mudancasNaoSalvas(com, outra)).toEqual([{ elemento: "citacoes", propriedade: "estilo csl", antes: nome, depois: nome }]);
    expect(mudancasNaoSalvas(com, { ...com })).toEqual([]);
    expect(mudancasNaoSalvas(revista(), com).filter((d) => d.propriedade === "estilo csl")).toHaveLength(1);
  });

  it("o estilo de uma revista entra e sai: volta ao da APA, sem o estilo guardado nem o recuo “como no estilo” (4b-6b)", () => {
    const csl = readFileSync(join(raiz, "testes", "estilos", "ieee.csl"), "utf8");
    const importado = importarEstilo(csl);
    if (!importado.ok) throw new Error(importado.erro);
    const com = comEstiloImportado(revista(), importado.estilo);
    const somado = porCimaDe(apa, com);
    expect(texto(somado, "citacoes", "estilo csl")).toBe(importado.estilo.nome);
    expect(texto(somado, "referencias", "recuo das linhas seguintes")).toBe("como no estilo");
    const volta = comEstiloDeCima(com);
    expect(volta.estilos).toBeUndefined();
    expect(volta.diferencas.get("citacoes")).toBeUndefined();
    expect(volta.diferencas.get("referencias")).toBeUndefined();
    expect(texto(porCimaDe(apa, volta), "citacoes", "estilo csl")).toBe(texto(apa, "citacoes", "estilo csl"));
    expect(mudancasNaoSalvas(revista(), volta)).toEqual([]);
  });
});

describe("os dados da instituição no Editor de modelo (4b-6c)", () => {
  it("o nome, o curso, a cidade e a logo contam como mudanças não salvas", () => {
    const salvo = revista();
    const logo = { id: "img-logo", formato: "png" as const, dados: "AAAA", largura: 10, altura: 10 };
    const novo = comDadosDaInstituicao(salvo, { instituicao: "Univali", cidade: "Itajaí", logo });
    const m = mudancasNaoSalvas(salvo, novo);
    expect(m.map((d) => `${d.elemento} › ${d.propriedade}: ${d.depois}`)).toEqual([
      "dadosDaInstituicao › instituicao: Univali",
      "dadosDaInstituicao › cidade: Itajaí",
      "dadosDaInstituicao › logo: img-logo",
    ]);
    // Um campo vazio volta a seguir o modelo de cima.
    expect(comDadosDaInstituicao(novo, { cidade: "  " }).dadosDaInstituicao).toBeUndefined();
    expect(mudancasNaoSalvas(novo, novo)).toEqual([]);
  });
});
