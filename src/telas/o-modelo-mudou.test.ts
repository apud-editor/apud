// Parte 4b-3: o texto da janela "o modelo mudou" (uma linha por mudança, as do
// mesmo atalho juntas) e o selo "Modelo novo" do Painel.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { escreverArquivoDeModelo, modeloAPartirDe, novaRevisao } from "../modelos/arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { conferirModelosDaPessoa } from "../modelos/da-pessoa";
import { oQueMudou } from "../modelos/mudou";
import type { ModeloResolvido, ValorNoModelo } from "../modelos/tipos";
import { trabalhosComModeloNovo } from "./modelo-ao-abrir";
import { frasePorQuantidade, linhasDoModeloMudou, revisoesParaMostrar, notaDaUltimaRevisao, notasDasRevisoesDoMeio } from "./o-modelo-mudou";
import { trabalhoNovo } from "./trabalho";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const resolvido = (arquivos: Arquivo[], nome: string): ModeloResolvido => {
  const r = conferirModelos(arquivos).find((x) => x.resolvido?.identificacao.nome === nome);
  if (!r?.resolvido) throw new Error(`o modelo ${nome} não confere`);
  return r.resolvido;
};
const apa = resolvido(doApud, "APA");

/** A APA numa revisão nova, com as linhas trocadas. */
function apaComRevisao(trocas: Array<[RegExp, string]>): ModeloResolvido {
  const arquivos = doApud.map((a) => {
    if (a.nome !== "apa.txt") return a;
    let conteudo = a.conteudo.replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) + 1}`);
    for (const [de, para] of trocas) {
      const antes = conteudo;
      conteudo = conteudo.replace(de, para);
      if (conteudo === antes) throw new Error(`a troca de “${de}” não achou a linha`);
    }
    return { nome: a.nome, conteudo };
  });
  return resolvido(arquivos, "APA");
}

describe("as linhas da janela \"o modelo mudou\"", () => {
  const agora = apaComRevisao([[/^fonte: Times New Roman( +\|)/m, "fonte: Arial$1"], [/^tamanho: 12 pt( +\|)/m, "tamanho: 11 pt$1"]]);

  it("a letra e o tamanho são duas linhas: cada uma se atualiza sozinha (R22b)", () => {
    expect(linhasDoModeloMudou(oQueMudou(apa, agora)!).map((l) => [l.titulo, l.chaves])).toEqual([
      ["Texto › fonte", ["texto › fonte"]],
      ["Texto › tamanho", ["texto › tamanho"]],
    ]);
  });

  it("as linhas do mesmo atalho viram uma linha só, com uma caixa que liga as chaves", () => {
    const mudou = oQueMudou(apa, apaComRevisao([[/^margens: 2,54 cm( +\|)/m, "margens: 3 cm$1"]]))!;
    expect(mudou.perguntar).toHaveLength(4);
    const linhas = linhasDoModeloMudou(mudou);
    expect(linhas).toHaveLength(1);
    const [l] = linhas;
    expect(l.titulo).toBe("Página › margens");
    expect(l.chaves).toHaveLength(4);
    expect(l.valores.map((v) => [v.antes, v.depois])).toEqual([1, 2, 3, 4].map(() => ["2,54 cm", "3 cm"]));
    expect(l.quem).toBe("APA");
    expect(frasePorQuantidade(linhas.length)).toBe("1 mudança");
  });

  it("um valor sozinho mostra onde ele está no título e só o antes e o depois", () => {
    const so = apaComRevisao([[/^recuo da primeira linha: [^\n|]+( +\|)/m, "recuo da primeira linha: 2 cm$1"]]);
    const mudou = oQueMudou(apa, so)!;
    const linhas = linhasDoModeloMudou(mudou);
    expect(linhas.length).toBeGreaterThan(0);
    const l = linhas.find((x) => x.titulo.endsWith("recuo da primeira linha"))!;
    expect(l.valores).toHaveLength(1);
    expect(l.valores[0].rotulo).toBeUndefined();
    expect(l.valores[0].depois).toBe("2 cm");
  });

  it("a nota da revisão e a revisão de cada modelo aparecem no alto", () => {
    const mudou = oQueMudou(apa, agora)!;
    const r = revisoesParaMostrar(mudou);
    expect(r).toHaveLength(1);
    expect(r[0].texto).toBe(`“APA” passou da revisão ${apa.identificacao.revisao} para a ${agora.identificacao.revisao}.`);
  });

  it("a escolha do trabalho num valor que mudou aparece como frase, e continua valendo", () => {
    const mudou = oQueMudou(apa, agora, { "Texto › fonte": "Calibri" })!;
    const [l] = linhasDoModeloMudou(mudou);
    expect(l.escolhas).toEqual(["Neste trabalho você escolheu “Calibri”; a sua escolha continua valendo por cima."]);
  });
});

describe("o selo \"Modelo novo\" do Painel", () => {
  const revista = modeloAPartirDe(carregarModelo("abnt.txt"), "Revista X", { codigo: "m-aaaaaaaaaaaa", data: "01/12/2026" });
  const daPessoa = (m: typeof revista) => conferirModelosDaPessoa(doApud, [{ nome: "x.apudmodelo", conteudo: escreverArquivoDeModelo(m) }]);
  const embutido = (nome: string) => (nome === "ABNT" ? carregarModelo("abnt.txt") : undefined);
  const trabalhoCom = (m: ModeloResolvido) =>
    trabalhoNovo({ dados: { tipo: "tcc", idioma: "pt-BR", titulo: "T", autores: ["Ana"], ano: 2026 }, resumo: null }, m);

  it("só o trabalho cujo modelo mudou no que mexe no PDF ganha o selo", () => {
    const [antes] = daPessoa(revista);
    const fonte: ValorNoModelo = { valor: { tipo: "texto", valor: "Arial" }, texto: "Arial", origem: "Normas da revista", situacao: { tipo: "ajustavel" }, de: "Revista X" };
    const [depois] = daPessoa(novaRevisao({ ...revista, diferencas: new Map([["texto", new Map([["fonte", fonte]])]]) }, "A revista pede Arial."));
    const igual = { arquivo: "igual.apud", trabalho: trabalhoCom(antes.resolvido!) };
    const semTrabalho = { arquivo: "estragado.apud" };
    const com = trabalhosComModeloNovo([igual, semTrabalho], embutido, [depois]);
    expect([...com]).toEqual(["igual.apud"]);
    expect([...trabalhosComModeloNovo([igual, semTrabalho], embutido, [antes])]).toEqual([]);
  });

  it("um trabalho de um modelo que a pessoa não tem mais não ganha o selo", () => {
    const [antes] = daPessoa(revista);
    expect([...trabalhosComModeloNovo([{ arquivo: "a.apud", trabalho: trabalhoCom(antes.resolvido!) }], embutido, [])]).toEqual([]);
  });
});

describe("a nota da revisão na janela (5c)", () => {
  it("só a nota da revisão nova, sem o histórico das de antes", () => {
    expect(notaDaUltimaRevisao("Conferido sobre a revisão 13 do Em branco. Revisão 21: Conferido sobre a 12. Revisão 20: A lista única.")).toBe("Conferido sobre a revisão 13 do Em branco.");
    expect(notaDaUltimaRevisao("Revisão 13 (etapa 5c): as palavras. Revisão 12 (etapa 4a-3): o estilo.")).toBe("Revisão 13 (etapa 5c): as palavras.");
    expect(notaDaUltimaRevisao("Uma nota só.")).toBe("Uma nota só.");
  });
});

describe("as revisões do meio (17b)", () => {
  const nota = "Nota de 40. Revisão 39: Nota de 39. Revisão 38 (etapa 3n): Nota de 38. Revisão 37: Nota de 37. Revisão 36: Nota de 36.";

  it("o trabalho que pulou revisões vê as notas das do meio, da mais nova para a mais velha, sem a da cópia nem a de agora", () => {
    expect(notasDasRevisoesDoMeio(nota, 36, 40)).toEqual([
      { revisao: 39, nota: "Nota de 39." },
      { revisao: 38, nota: "Nota de 38." },
      { revisao: 37, nota: "Nota de 37." },
    ]);
  });

  it("de uma revisão para a seguinte não há do meio, e uma nota só não tem o que mostrar", () => {
    expect(notasDasRevisoesDoMeio(nota, 39, 40)).toEqual([]);
    expect(notasDasRevisoesDoMeio("Uma nota só.", 1, 5)).toEqual([]);
  });

  it("a janela recebe as anteriores junto da revisão que mudou, e só quando pulou", () => {
    const pulou = { cadeia: [{ id: "x", nome: "X", antes: 36, agora: 40, nota }, { id: "y", nome: "Y", antes: 3, agora: 4, nota: "Nota de 4." }], perguntar: [], sozinhas: 0, jaRecusadas: 0 };
    const [x, y] = revisoesParaMostrar(pulou);
    expect(x.nota).toBe("Nota de 40.");
    expect(x.anteriores?.map((a) => a.revisao)).toEqual([39, 38, 37]);
    expect(y.anteriores).toBeUndefined();
  });
});
