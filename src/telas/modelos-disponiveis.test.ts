// Parte 4b-1: a loja dos modelos (os do Apud e os da pasta da pessoa): criar,
// duplicar, renomear e apagar, sempre conferindo de novo e avisando quem ouve.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { modelosDoNavegador } from "../arquivos/armazenamento";
import { escreverArquivoDeModelo, modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import type { ValorNoModelo } from "../modelos/tipos";
import { LojaDeModelos, mensagemDeQuemDepende } from "./modelos-disponiveis";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const prontos = conferirModelos(doApud).map((r) => r.resolvido!).filter((m) => m.cadeia.length === 2);
const apa = prontos.find((m) => m.identificacao.nome === "APA")!;

class Memoria {
  private dados = new Map<string, string>();
  getItem = (k: string) => this.dados.get(k) ?? null;
  setItem = (k: string, v: string) => void this.dados.set(k, v);
  removeItem = (k: string) => void this.dados.delete(k);
  keys = () => [...this.dados.keys()];
}

describe("a loja dos modelos (4b-1)", () => {
  let loja: LojaDeModelos;
  beforeEach(() => {
    const m = new Memoria();
    (globalThis as { localStorage?: unknown }).localStorage = new Proxy(m, { ownKeys: () => m.keys(), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
    loja = new LojaDeModelos(modelosDoNavegador(), () => doApud, () => prontos);
  });

  it("começa com os do Apud e nenhum da pessoa", async () => {
    const m = await loja.carregar();
    expect(m.doApud.map((x) => x.identificacao.nome)).toEqual(["ABNT", "APA"]);
    expect(m.daPessoa).toEqual([]);
  });

  it("criar, duplicar e renomear gravam na pasta, conferem e avisam", async () => {
    const vistos: number[] = [];
    loja.ouvir((m) => vistos.push(m.daPessoa.length));
    const revista = await loja.criar(modeloAPartirDe(apa, "Revista X"));
    expect(revista.arquivo).toBe("Revista X.apudmodelo");
    expect(revista.resolvido?.cadeia.map((c) => c.nome)).toEqual(["Em branco", "APA", "Revista X"]);
    const copia = await loja.duplicar(revista, "Revista X (cópia)");
    expect(copia.modelo!.identificacao.id).not.toBe(revista.modelo!.identificacao.id);
    const renomeado = await loja.renomear(copia, "Revista Z");
    expect(renomeado.arquivo).toBe("Revista Z.apudmodelo");
    expect(renomeado.modelo!.identificacao).toMatchObject({ id: copia.modelo!.identificacao.id, nome: "Revista Z" });
    expect(renomeado.resolvido).toBeTruthy();
    expect(vistos).toEqual([0, 1, 2, 2]);
  });

  it("um modelo de baixo continua funcionando depois de o de cima ser renomeado", async () => {
    const revista = await loja.criar(modeloAPartirDe(apa, "Revista X"));
    const deBaixo = await loja.criar(modeloAPartirDe(revista.resolvido!, "Minha revista"));
    await loja.renomear(revista, "Revista Y");
    const m = await loja.recarregar();
    const agora = m.daPessoa.find((x) => x.modelo?.identificacao.id === deBaixo.modelo!.identificacao.id)!;
    expect(agora.mensagens.filter((x) => x.gravidade === "erro")).toEqual([]);
    expect(agora.resolvido?.cadeia.map((c) => c.nome)).toEqual(["Em branco", "APA", "Revista Y", "Minha revista"]);
  });

  it("apagar tira o arquivo; recusa, explicando, quando outro modelo vem dele", async () => {
    const revista = await loja.criar(modeloAPartirDe(apa, "Revista X"));
    const deBaixo = await loja.criar(modeloAPartirDe(revista.resolvido!, "Minha revista"));
    await expect(loja.apagar(revista)).rejects.toThrow(mensagemDeQuemDepende("Revista X", ["Minha revista"]));
    await loja.apagar(deBaixo);
    await loja.apagar(revista);
    expect((await loja.recarregar()).daPessoa).toEqual([]);
  });

  it("um modelo que a leitura recusaria não é gravado, e a mensagem diz o motivo", async () => {
    const m = modeloAPartirDe(apa, "Revista X");
    const ruim: ValorNoModelo = { valor: { tipo: "opcao", valor: "não" }, texto: "não", origem: "x", situacao: { tipo: "escolha", opcoes: ["só no modo profissional", "sempre"] }, de: "Revista X" };
    m.diferencas.set("pagina.cabecalho", new Map([["título curto", ruim]]));
    await expect(loja.criar(m)).rejects.toThrow(/Não consegui fazer o modelo: .*não está entre as opções.*Nada foi gravado\./);
    expect((await loja.recarregar()).daPessoa).toEqual([]);
  });

  it("um arquivo estragado aparece com o problema", async () => {
    localStorage.setItem("apud:modelo:Estragado.apudmodelo", JSON.stringify({ conteudo: "{", modificado: 1 }));
    localStorage.setItem("apud:modelo:Bom.apudmodelo", JSON.stringify({ conteudo: escreverArquivoDeModelo(modeloAPartirDe(apa, "Bom")), modificado: 2 }));
    const m = await loja.carregar();
    expect(m.daPessoa.map((x) => [x.arquivo, !!x.resolvido])).toEqual([
      ["Bom.apudmodelo", true],
      ["Estragado.apudmodelo", false],
    ]);
  });
});

describe("a mensagem de quem depende", () => {
  it("no singular e no plural", () => {
    expect(mensagemDeQuemDepende("X", ["A"])).toBe("Não dá para apagar “X”: o modelo “A” vem dele e deixaria de funcionar. Apague primeiro esse modelo.");
    expect(mensagemDeQuemDepende("X", ["A", "B"])).toMatch(/os modelos “A”, “B” vêm dele e deixariam de funcionar\. Apague primeiro esses modelos\./);
  });
});
