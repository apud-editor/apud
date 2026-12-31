// R6k-4: a conta do menu do tamanho, da entrelinha e do alinhamento (menu-do-campo.ts): o alcance, a frase, os valores,
// o que escolher faz, o interruptor e o "Igualar". A frase e as barras saem de `oQueMuda`, que o PDF confere bloco a
// bloco (src/modelos/alcance-pdf.test.ts).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { carregarModelo, comoNaNorma, documentoDeProva, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { fimDaAbertura } from "../documento/lista";
import type { Bloco, Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import {
  alcancesDoMenu,
  alternarOInterruptor,
  aplicarIgualar,
  aplicarNoMenu,
  blocosQueMudam,
  fraseDoLeitor,
  fraseDoMenu,
  interruptorDoMenu,
  lerOOutro,
  rotuloDoIgualar,
  valoresDoGrupo,
  valoresDoMenu,
  valorForaDaLista,
  type ContextoDoMenu,
} from "./menu-do-campo";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const daPessoa = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Revista de teste", [["citacaoLonga", "tamanho", "como no texto"]])).modelo;

function comOTexto(base: ModeloResolvido, blocos: Bloco[]): Documento {
  const prova = comoNaNorma(documentoDeProva().documento, base);
  const inicio = fimDaAbertura(prova.blocos);
  return { ...prova, blocos: [...prova.blocos.slice(0, inicio), ...blocos] };
}
const par = (texto: string, excecoes?: Record<string, string>): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }], ...(excecoes ? { excecoes } : {}) });
const tabela = { tipo: "tabela", linhas: [[{ trechos: [{ texto: "x" }] }]] } as unknown as Bloco;
const lista = (excecoes?: Record<string, string>): Bloco => ({ tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "Item" }] }], ...(excecoes ? { excecoes } : {}) });
const TEXTO: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] }, // 0
  par("A"), // 1
  par("B", { tamanho: "10 pt" }), // 2
  lista({ tamanho: "14 pt" }), // 3
  { tipo: "citacaoLonga", paragrafos: [[{ texto: "Uma citação longa." }]] }, // 4
  { tipo: "figura", imagem: "" } as unknown as Bloco, // 5
  par("C"), // 6
  lista(), // 7
  tabela, // 8
  { tipo: "referencias" }, // 9
];

/** O contexto do menu no modelo, com os blocos selecionados (k: a posição no TEXTO). */
function ctx(base: ModeloResolvido, sel: number[], extra: Partial<ContextoDoMenu> = {}, blocos = TEXTO): ContextoDoMenu {
  const documento = comOTexto(base, blocos);
  const inicio = fimDaAbertura(documento.blocos);
  return { base, escolhas: {}, documento, selecionados: sel.map((k) => inicio + k), ...extra };
}
const k = (c: ContextoDoMenu, indices: number[]) => indices.map((i) => i - fimDaAbertura(c.documento.blocos));

describe("o alcance", () => {
  it("a ordem é fixa: Só este · Iguais · Trabalho todo; abre em Iguais, ou em Só este quando o bloco tem valor próprio", () => {
    expect(alcancesDoMenu(ctx(abnt, [1]), "tamanho")).toEqual({
      opcoes: [
        { valor: "este", rotulo: "Só este" },
        { valor: "iguais", rotulo: "Iguais" },
        { valor: "todo", rotulo: "Trabalho todo" },
      ],
      inicial: "iguais",
    });
    expect(alcancesDoMenu(ctx(abnt, [2]), "tamanho").inicial).toBe("este");
    expect(alcancesDoMenu(ctx(abnt, [2]), "entrelinha").inicial).toBe("iguais");
  });

  it("vários blocos: “Só estes”; os que não têm o campo ficam de fora", () => {
    expect(alcancesDoMenu(ctx(abnt, [1, 6]), "tamanho").opcoes![0]).toEqual({ valor: "este", rotulo: "Só estes" });
    // A figura não tem entrelinha: com um parágrafo, conta só o parágrafo.
    expect(alcancesDoMenu(ctx(abnt, [1, 5]), "entrelinha").opcoes![0]).toEqual({ valor: "este", rotulo: "Só este" });
  });

  it("sem “só este” onde o motor não aceita (a lista de referências); a posição do título e da figura sem “Trabalho todo”", () => {
    expect(alcancesDoMenu(ctx(abnt, [9]), "tamanho").opcoes!.map((o) => o.rotulo)).toEqual(["Iguais", "Trabalho todo"]);
    expect(alcancesDoMenu(ctx(abnt, [0]), "alinhamento").opcoes!.map((o) => o.rotulo)).toEqual(["Só este", "Iguais"]);
    expect(alcancesDoMenu(ctx(abnt, [5]), "alinhamento").opcoes!.map((o) => o.rotulo)).toEqual(["Só este", "Iguais"]);
  });

  it("Ctrl+A: sem escolha, o alto diz “Trabalho todo”; no Editor de modelo: Iguais · Modelo todo", () => {
    expect(alcancesDoMenu(ctx(abnt, [1, 2, 3], { textoTodo: true }), "tamanho")).toEqual({ opcoes: null, titulo: "Trabalho todo", inicial: "todo" });
    expect(alcancesDoMenu(ctx(abnt, [2], { emModelo: true }), "tamanho")).toEqual({
      opcoes: [
        { valor: "iguais", rotulo: "Iguais" },
        { valor: "todo", rotulo: "Modelo todo" },
      ],
      inicial: "iguais",
    });
  });

  it("a nota: Só este · Iguais", () => {
    expect(alcancesDoMenu(ctx(abnt, [1], { nota: {} }), "tamanho").opcoes!.map((o) => o.rotulo)).toEqual(["Só este", "Iguais"]);
    expect(alcancesDoMenu(ctx(abnt, [1], { nota: { excecoes: { tamanho: "9 pt" } } }), "tamanho").inicial).toBe("este");
  });
});

describe("a frase e as barras (a mesma conta)", () => {
  it("Iguais e Só este contam os blocos por tipo, na ordem do texto", () => {
    const um = ctx(abnt, [1]);
    expect(fraseDoMenu(um, "tamanho", "iguais")).toBe("Muda 2 parágrafos");
    expect(k(um, blocosQueMudam(um, "tamanho", "iguais"))).toEqual([1, 6]);
    expect(fraseDoMenu(um, "tamanho", "este")).toBe("Muda 1 parágrafo");
    const dois = ctx(abnt, [1, 7]);
    expect(fraseDoMenu(dois, "entrelinha", "iguais")).toBe("Muda 3 parágrafos e 2 listas");
    expect(fraseDoMenu(dois, "tamanho", "iguais")).toBe("Muda 2 parágrafos e 1 lista");
    // O bloco selecionado com "só este" muda (perde a exceção); o outro com "só este" fica.
    const comSoEste = ctx(abnt, [2]);
    expect(k(comSoEste, blocosQueMudam(comSoEste, "tamanho", "iguais"))).toEqual([1, 2, 6]);
  });

  it("Trabalho todo: nunca “todo” com um bloco do texto de fora; até três nomes; os blocos com “só este” no fim", () => {
    expect(fraseDoMenu(ctx(abnt, [1]), "tamanho", "todo")).toBe("Muda o texto, menos a citação longa e 2 blocos que você mudou");
    const limpo = [par("A"), { tipo: "citacaoLonga", paragrafos: [[{ texto: "c" }]] } as Bloco, tabela, { tipo: "referencias" } as Bloco];
    expect(fraseDoMenu(ctx(abnt, [0], {}, limpo), "entrelinha", "todo")).toBe("Muda o texto, menos a citação longa, as referências e as tabelas");
    expect(fraseDoMenu(ctx(apa, [0], {}, limpo), "tamanho", "todo")).toBe("Muda todo o texto");
    // O modelo da pessoa que faz a citação seguir o texto: a mesma frase da APA (nenhum modelo tem regra só dele).
    expect(fraseDoMenu(ctx(daPessoa, [0], {}, limpo), "tamanho", "todo")).toBe("Muda todo o texto");
    // Mais de três partes de fora.
    const muitas = { "Listas › entrelinha": "1", "Títulos › Nível 1 › entrelinha": "1" };
    const c = ctx(abnt, [1], { escolhas: muitas });
    expect(fraseDoMenu(c, "entrelinha", "todo")).toBe("Muda o texto, menos a citação longa, as referências, o Título 1 e mais 2 partes");
  });

  it("a nota: conta as notas, e não há barra", () => {
    const notas = [{}, { excecoes: { tamanho: "9 pt" } }, {}, {}];
    expect(fraseDoMenu(ctx(abnt, [1], { nota: notas[0], notas }), "tamanho", "iguais")).toBe("Muda 3 notas de rodapé");
    expect(fraseDoMenu(ctx(abnt, [1], { nota: notas[0], notas }), "tamanho", "este")).toBe("Muda 1 nota de rodapé");
    expect(blocosQueMudam(ctx(abnt, [1], { nota: notas[0], notas }), "tamanho", "iguais")).toEqual([]);
  });

  it("o leitor de tela ouve o valor e o que mudou", () => {
    expect(fraseDoLeitor("Tamanho", "11", "Muda 14 parágrafos")).toBe("Tamanho 11: 14 parágrafos");
    expect(fraseDoLeitor("Entrelinha", "1,5", "Muda todo o texto")).toBe("Entrelinha 1,5: todo o texto");
  });
});

describe("os valores", () => {
  it("o tamanho 10 a 14 e a entrelinha 1 a 2, o de agora marcado e o nome do modelo embaixo do que ele pede", () => {
    const v = valoresDoMenu(ctx(abnt, [1]), "tamanho", "iguais");
    expect(v.map((x) => x.rotulo)).toEqual(["10", "11", "12", "13", "14"]);
    expect(v.filter((x) => x.marcado).map((x) => x.rotulo)).toEqual(["12"]);
    expect(v.filter((x) => x.norma).map((x) => [x.rotulo, x.norma])).toEqual([["12", "ABNT"]]);
    expect(valoresDoMenu(ctx(abnt, [1]), "entrelinha", "todo").map((x) => x.rotulo)).toEqual(["1", "1,15", "1,5", "2"]);
  });

  it("valores diferentes nos blocos: nada marcado; um valor fora da lista vai para o “Outro”", () => {
    expect(valoresDoMenu(ctx(abnt, [1, 2]), "tamanho", "este").some((x) => x.marcado)).toBe(false);
    const fora = ctx(abnt, [1], { escolhas: { "Parágrafo › tamanho": "10,5 pt" } });
    expect(valorForaDaLista(fora, "tamanho", "iguais")).toBe("10,5");
    expect(valorForaDaLista(ctx(abnt, [1]), "tamanho", "iguais")).toBeUndefined();
  });

  it("o “Outro” fora do limite: a frase curta, e nada muda", () => {
    expect(lerOOutro("tamanho", "80")).toEqual({ ok: false, erro: expect.stringContaining("6 a 72") });
    expect(lerOOutro("tamanho", "10,5")).toEqual({ ok: true, escrito: "10,5 pt" });
  });

  it("no Trabalho todo, “ao centro” e “à direita” ficam à vista, apagados, com a dica", () => {
    const v = valoresDoMenu(ctx(abnt, [1]), "alinhamento", "todo");
    expect(v.filter((x) => x.desativado).map((x) => [x.rotulo, x.dica])).toEqual([
      ["Ao centro", "Só para um bloco ou para um tipo"],
      ["À direita", "Só para um bloco ou para um tipo"],
    ]);
    expect(valoresDoMenu(ctx(abnt, [1]), "alinhamento", "iguais").some((x) => x.desativado)).toBe(false);
  });
});

describe("escolher um valor", () => {
  it("Só estes: a exceção em cada bloco selecionado, sem mexer nas escolhas", () => {
    const c = ctx(abnt, [1, 6]);
    const r = aplicarNoMenu(c, "tamanho", "este", "11 pt");
    expect(r).toEqual({ ok: true, escolhas: {}, excecoes: c.selecionados.map((indice) => ({ indice, excecoes: { tamanho: "11 pt" } })) });
  });

  it("Iguais com três tipos: cada um muda, e o selecionado com “só este” perde a exceção", () => {
    const c = ctx(abnt, [0, 2, 3]);
    const r = aplicarNoMenu(c, "tamanho", "iguais", "11 pt");
    if (!r.ok) throw new Error(r.erro);
    expect(r.escolhas).toEqual({ "Títulos › Nível 1 › tamanho": "11 pt", "Parágrafo › tamanho": "11 pt", "Listas › tamanho": "11 pt" });
    expect(r.excecoes).toEqual([
      { indice: c.selecionados[1], excecoes: undefined },
      { indice: c.selecionados[2], excecoes: undefined },
    ]);
  });

  it("Trabalho todo: o Texto muda, e o Parágrafo mudado em Iguais volta a segui-lo", () => {
    const r = aplicarNoMenu(ctx(abnt, [1], { escolhas: { "Parágrafo › tamanho": "11 pt" } }), "tamanho", "todo", "14 pt");
    expect(r).toEqual({ ok: true, escolhas: { "Texto › tamanho": "14 pt" }, excecoes: [] });
    expect(aplicarNoMenu(ctx(abnt, [1]), "alinhamento", "todo", "centralizado")).toEqual({ ok: false, erro: "Só para um bloco ou para um tipo." });
  });

  it("a nota: Só este grava na nota; Iguais muda todas e tira a dela", () => {
    const nota = { excecoes: { tamanho: "9 pt" } };
    expect(aplicarNoMenu(ctx(abnt, [1], { nota }), "tamanho", "este", "11 pt")).toEqual({ ok: true, escolhas: {}, excecoes: [], notaExcecoes: { tamanho: "11 pt" } });
    expect(aplicarNoMenu(ctx(abnt, [1], { nota }), "tamanho", "iguais", "11 pt")).toEqual({ ok: true, escolhas: { "Nota de rodapé › tamanho": "11 pt" }, excecoes: [], notaExcecoes: undefined });
  });
});

describe("o pé: o interruptor e o “Igualar”", () => {
  it("o interruptor está em todos os modelos; na ABNT começa desligado, na APA ligado; o nome diz as partes do grupo", () => {
    expect(interruptorDoMenu(ctx(abnt, [1]), "tamanho", "todo")).toEqual({ rotulo: "Citação longa acompanha o texto", ligado: false });
    expect(interruptorDoMenu(ctx(abnt, [1]), "entrelinha", "todo")).toEqual({ rotulo: "Citação longa, referências e Abertura acompanham o texto", ligado: false });
    expect(interruptorDoMenu(ctx(apa, [1]), "tamanho", "todo")).toEqual({ rotulo: "Citação longa acompanha o texto", ligado: true });
    expect(interruptorDoMenu(ctx(abnt, [1]), "tamanho", "iguais")).toBeNull();
    expect(interruptorDoMenu(ctx(abnt, [1]), "alinhamento", "todo")).toBeNull();
  });

  it("ligar e desligar devolve o valor que a pessoa tinha antes", () => {
    const c = ctx(abnt, [1], { escolhas: { "Citação longa › tamanho": "11 pt" } });
    const antes = valoresDoGrupo(c, "tamanho");
    expect(antes).toEqual({ citacaoLonga: "11 pt" });
    const ligado = alternarOInterruptor(c, "tamanho", true);
    expect(interruptorDoMenu({ ...c, escolhas: ligado }, "tamanho", "todo")!.ligado).toBe(true);
    expect(alternarOInterruptor({ ...c, escolhas: ligado }, "tamanho", false, antes)).toEqual({ "Citação longa › tamanho": "11 pt" });
  });

  it("“Igualar” só quando há o que igualar, com o nome; tira o “Iguais” e o “só este”", () => {
    expect(rotuloDoIgualar(ctx(abnt, [1], {}, [par("A")]), "tamanho", "todo")).toBeNull();
    const c = ctx(abnt, [1], { escolhas: { "Títulos › Nível 1 › tamanho": "14 pt" } });
    expect(rotuloDoIgualar(c, "tamanho", "todo")).toBe("Igualar Título 1 e 2 blocos que você mudou");
    const r = aplicarIgualar(c, "tamanho");
    expect(r.escolhas).toEqual({});
    expect(k(c, r.excecoes.map((e) => e.indice))).toEqual([2, 3]);
  });
});

describe("o mesmo menu em todos os modelos", () => {
  it("nenhum código do menu lê o nome do modelo, a não ser para escrevê-lo embaixo do valor", () => {
    const codigo = readFileSync(new URL("./menu-do-campo.ts", import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(codigo).not.toMatch(/\babnt\b|\bapa\b|(?<!ilustracoes)\.codigo\b|cadeia/i);
    expect(codigo.match(/identificacao/g)).toEqual(["identificacao"]);
    expect(codigo).toMatch(/const nome = ctx\.base\.identificacao\.nome;/);
  });

  it("um modelo com outro nome dá o mesmo menu, só com o nome trocado", () => {
    const renomeado: ModeloResolvido = { ...apa, identificacao: { ...apa.identificacao, nome: "Outro nome" } };
    for (const campo of ["tamanho", "entrelinha", "alinhamento"] as const)
      for (const alcance of ["este", "iguais", "todo"] as const) {
        const a = ctx(apa, [1]);
        const b = ctx(renomeado, [1]);
        expect(fraseDoMenu(b, campo, alcance)).toBe(fraseDoMenu(a, campo, alcance));
        expect(valoresDoMenu(b, campo, alcance)).toEqual(valoresDoMenu(a, campo, alcance).map((v) => (v.norma ? { ...v, norma: "Outro nome" } : v)));
        expect(interruptorDoMenu(b, campo, alcance)).toEqual(interruptorDoMenu(a, campo, alcance));
      }
  });
});
