// Tudo o que a tela oferece na Abertura salva e abre de novo (R27o-1). A "Lista de figuras" era oferecida, e a leitura a recusava: o
// trabalho ficava sem salvar. Aqui passa cada peça do "+ Adicionar", da "/" e do menu Inserir, em cada modelo do programa.

import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { escreverConferido, lerArquivo } from "../arquivos/formato";
import { documentoParaTypst } from "../conversor/typst";
import { IDIOMA_OUTRO, adicionarAAbertura, type Abertura, type Bloco } from "../documento/modelo";
import { aberturaDoTrabalho, comAberturaDoTrabalho } from "../forma/abertura-na-lista";
import { modeloComAjustes } from "../modelos/ajustes";
import { modeloEmbutido, normasEmbutidas } from "../modelos/embutidos";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaWord } from "../word/word";
import { ordemDasListasDoModelo } from "./abertura";
import { pecasDaAbertura, type PecaDaAbertura } from "./pecas-da-abertura";
import { trabalhoNovo } from "./trabalho";

const novo = (modelo: ModeloResolvido) => trabalhoNovo({ dados: { tipo: "tcc", idioma: "pt-BR", titulo: "Trabalho de prova", autores: ["Ana Souza"] }, resumo: null } as never, modelo);
type T = ReturnType<typeof novo>;

/** O que a Abertura faz com a escolha da lista. */
function por(a: Abertura, p: PecaDaAbertura, modelo: ModeloResolvido): Abertura {
  const { pedido } = p;
  if (pedido.acao === "outro-idioma") return adicionarAAbertura(a, "resumo", IDIOMA_OUTRO, { rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова" });
  if (pedido.acao !== "adicionar") return a;
  return adicionarAAbertura(a, pedido.tipo, pedido.idioma, pedido.rotulos, pedido.especie, ordemDasListasDoModelo(modelo));
}

/** Salva como o programa salva (com a conferência de que abre de novo) e abre. */
function salvarEAbrir(t: T): Abertura {
  const r = lerArquivo(escreverConferido(t));
  if (!r.ok) throw new Error(r.erro);
  return aberturaDoTrabalho(r.trabalho);
}

const oferecidas = (t: T) => pecasDaAbertura(aberturaDoTrabalho(t), modeloComAjustes(t.modelo, t.ajustes), "tcc");

describe("tudo o que a tela oferece na Abertura salva e abre", () => {
  const modelos = [...normasEmbutidas(), "Em branco"].map(modeloEmbutido);

  it.each(modelos.map((m) => [m.identificacao.nome, m] as const))("%s", (_, modelo) => {
    const t = novo(modelo);
    const pecas = oferecidas(t).filter((p) => p.pedido.acao === "adicionar" || p.pedido.acao === "outro-idioma");
    expect(pecas.map((p) => p.rotulo)).toContain("Lista de figuras");
    for (const p of pecas) {
      const a = por(aberturaDoTrabalho(t), p, modelo);
      const salva = salvarEAbrir(comAberturaDoTrabalho(t, a));
      expect(salva.blocos.map((b) => b.tipo), p.rotulo).toEqual(a.blocos.map((b) => b.tipo));
    }
    // Todas juntas, uma depois da outra.
    const todas = pecas.reduce((a, p) => por(a, p, modelo), aberturaDoTrabalho(t));
    expect(salvarEAbrir(comAberturaDoTrabalho(t, todas)).blocos.length).toBe(todas.blocos.length);
  });

  it("o nome comprido de uma espécie do modelo da pessoa também salva", () => {
    const t = novo(modelos[0]);
    const comprida = `${"Fotografia aérea da região metropolitana ".repeat(3)}`;
    const a = adicionarAAbertura(aberturaDoTrabalho(t), "listaDeIlustracoes", undefined, undefined, comprida);
    expect(salvarEAbrir(comAberturaDoTrabalho(t, a)).blocos).toContainEqual({ tipo: "listaDeIlustracoes", especie: comprida.trim().slice(0, 60).trim() });
  });
});

describe("a Lista de figuras, ao lado das outras", () => {
  const abnt = modeloEmbutido("ABNT");
  const PONTO = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const figura = (id: string, titulo: string, especie?: string): Bloco => ({ tipo: "figura", id, imagem: "i1", titulo: [{ texto: titulo }], fonte: [{ texto: "IBGE" }], ...(especie ? { especie } : {}) }) as Bloco;
  const comAsListas = () => {
    const t = novo(abnt);
    t.documento.imagens = [{ id: "i1", formato: "png", dados: PONTO, largura: 1, altura: 1 } as never];
    let a = aberturaDoTrabalho(t);
    for (const especie of ["Figura", "Gráfico", undefined]) a = adicionarAAbertura(a, "listaDeIlustracoes", undefined, undefined, especie, ordemDasListasDoModelo(abnt));
    const com = comAberturaDoTrabalho(t, a);
    com.documento.blocos.push(figura("f1", "O mapa da rede"), figura("f2", "As vendas do ano", "Gráfico"));
    const r = lerArquivo(escreverConferido(com));
    if (!r.ok) throw new Error(r.erro);
    return r.trabalho;
  };

  it("no arquivo, as três listas voltam", () => {
    expect(aberturaDoTrabalho(comAsListas()).blocos.flatMap((b) => (b.tipo === "listaDeIlustracoes" ? [b.especie ?? "todas"] : [])).sort()).toEqual(["Figura", "Gráfico", "todas"]);
  });

  it("no PDF, a de figuras só tem as figuras", () => {
    const typ = documentoParaTypst(comAsListas().documento, abnt);
    const titulo = typ.indexOf("LISTA DE FIGURAS");
    expect(titulo).toBeGreaterThan(0);
    const dela = typ.slice(titulo, titulo + 900).split(/LISTA DE (?:GRÁFICOS|ILUSTRAÇÕES)/)[0];
    expect(dela).toContain("O mapa da rede");
    expect(dela).not.toContain("As vendas do ano");
  });

  it("no Word, também", async () => {
    const xml = strFromU8(unzipSync(await documentoParaWord(comAsListas().documento, abnt))["word/document.xml"]);
    expect(xml).toMatch(/LISTA DE FIGURAS/);
    expect(xml).toMatch(/TOC [^<]*\\c (?:"|&quot;)Figura/);
  });
});
