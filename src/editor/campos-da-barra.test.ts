import { describe, expect, it } from "vitest";
import { chaveDaEscolha, mudarTodos } from "../modelos/excecoes";
import { normaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { carregarModelo, estilosDoApud, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { camposDoBloco, combinarCampos } from "./campos-da-barra";
import { escritaDoCampo } from "./escrita-do-campo-no-teste";
import type { BlocoAjustavel } from "./janelinha";

const PARAGRAFO: BlocoAjustavel = { elemento: "paragrafo", tipo: "parágrafo" };
const TITULO2: BlocoAjustavel = { elemento: "titulos.nivel2", tipo: "título", nivel: 2 };
const FIGURA: BlocoAjustavel = { elemento: "ilustracoes.figura", tipo: "figura" };
const CITACAO: BlocoAjustavel = { elemento: "citacaoLonga", tipo: "citação longa", paragrafos: 1 };

const MODELOS: [string, ModeloResolvido][] = [
  ["ABNT", carregarModelo("abnt.txt")],
  ["APA", carregarModelo("apa.txt")],
  ["ABNT com Vancouver", modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl", "ABNT com Vancouver").modelo],
];

/** O modelo do trabalho com uma escolha de "todos os iguais" (como o trabalho guarda). */
function comEscolha(base: ModeloResolvido, elemento: string, propriedade: string, escrito: string): ModeloResolvido {
  const r = mudarTodos(base, {}, elemento, propriedade, escrito);
  if (!r.ok) throw new Error(r.erro);
  return normaDoTrabalho(base, estilosDoApud(), r.resultado).modelo;
}

describe.each(MODELOS)("os campos da barra em %s", (nome, base) => {
  it("lê o valor do modelo, sem marcar diferença", () => {
    const c = camposDoBloco(base, base, PARAGRAFO);
    expect(c.entrelinha.valor).not.toBe("");
    expect(c.entrelinha.diferenca).toBeNull();
    expect(c.entrelinha.opcoes.filter((o) => o.norma === nome)).toHaveLength(1);
  });

  it("marca “diferente da norma” com o nome do modelo deste trabalho, não o da ABNT", () => {
    const antes = camposDoBloco(base, base, PARAGRAFO).entrelinha.valor;
    const novo = antes === "3" ? "2" : "3";
    const modelo = comEscolha(base, "paragrafo", "entrelinha", novo);
    const c = camposDoBloco(modelo, base, PARAGRAFO).entrelinha;
    expect(c.valor).toBe(novo);
    expect(c.diferenca).toEqual({ norma: nome, daNorma: antes, soEste: false });
    // O outro bloco, que não mudou, não fica em `mudou`.
    expect(camposDoBloco(modelo, base, CITACAO).entrelinha.diferenca).toBeNull();
  });

  it("uma exceção do bloco aparece como “só este”", () => {
    const c = camposDoBloco(base, base, { ...PARAGRAFO, excecoes: { entrelinha: "3" } }).entrelinha;
    expect(c.valor).toBe("3");
    expect(c.diferenca?.soEste).toBe(true);
    expect(camposDoBloco(base, base, PARAGRAFO).entrelinha.diferenca).toBeNull();
  });

  it("a letra é sempre do trabalho todo, e a escrita é a do modelo (a APA escreve letra e tamanho juntos)", () => {
    const c = camposDoBloco(base, base, PARAGRAFO).letra;
    expect(c.alcance).toEqual({ todos: "trabalho", soEste: false });
    const { elemento, escrita } = escritaDoCampo(base, c, "todos", "Arial");
    expect(elemento).toBe("texto");
    if (nome === "APA") expect(escrita[0][0]).toBe("fonte e tamanho");
    else expect(escrita[0]).toEqual(["fonte", "Arial"]);
  });

  it("onde o PDF não muda, o campo fica apagado e diz de onde o valor vem", () => {
    const t = camposDoBloco(base, base, TITULO2);
    expect(t.entrelinha.apagado).toBe(true);
    expect(t.entrelinha.porque).toBeTruthy();
    const f = camposDoBloco(base, base, FIGURA);
    expect(f.tamanho.apagado).toBe(true);
    expect(f.entrelinha.apagado).toBe(true);
  });

  it("o tamanho do parágrafo e o da lista são deles (R6k-4): “Iguais” escreve no Parágrafo e na Lista, não no Texto", () => {
    const c = camposDoBloco(base, base, PARAGRAFO).tamanho;
    expect(c.alcance).toEqual({ todos: "iguais", soEste: true });
    expect(c.elementoDeTodos).toBe("paragrafo");
    expect(escritaDoCampo(base, c, "todos", "14 pt")).toEqual({ elemento: "paragrafo", escrita: [["tamanho", "14 pt"]] });
    const l = camposDoBloco(base, base, { elemento: "listas", tipo: "lista" }).tamanho;
    expect(l.elementoDeTodos).toBe("listas");
  });

  it("o alinhamento do título e da figura é a posição deles", () => {
    expect(camposDoBloco(base, base, TITULO2).alinhamento).toMatchObject({ propriedade: "posição", rotulo: "Posição" });
    expect(camposDoBloco(base, base, FIGURA).alinhamento).toMatchObject({ propriedade: "posição", rotulo: "Posição" });
  });
});

describe("vários blocos selecionados (R6k-4)", () => {
  const base = carregarModelo("abnt.txt");
  it("o mesmo valor em todos: o campo mostra o valor", () => {
    const c = combinarCampos([camposDoBloco(base, base, PARAGRAFO).entrelinha, camposDoBloco(base, base, { elemento: "listas", tipo: "lista" }).entrelinha]);
    expect(c.valor).toBe(camposDoBloco(base, base, PARAGRAFO).entrelinha.valor);
  });
  it("valores diferentes: o campo mostra “—” e nenhuma opção marcada", () => {
    const c = combinarCampos([camposDoBloco(base, base, PARAGRAFO).tamanho, camposDoBloco(base, base, CITACAO).tamanho]);
    expect(c.valor).toBe("—");
    expect(c.opcoes.some((o) => o.ativa)).toBe(false);
  });
  it("o bloco sem o campo (a figura, no tamanho) fica de fora da conta", () => {
    const c = combinarCampos([camposDoBloco(base, base, PARAGRAFO).tamanho, camposDoBloco(base, base, FIGURA).tamanho]);
    expect(c.valor).toBe(camposDoBloco(base, base, PARAGRAFO).tamanho.valor);
  });
  it("a chave da escolha é a do trabalho", () => expect(chaveDaEscolha("paragrafo", "entrelinha")).toContain("entrelinha"));
});
