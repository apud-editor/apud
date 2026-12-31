// @vitest-environment jsdom
// R6k-4 (motor, item 6): o menu da barra grava as escolhas e o "só este" dos blocos num passo só do histórico. Um Ctrl+Z
// desfaz tudo, um Ctrl+Y refaz tudo; e os índices do motor (os de `documento.blocos`, com a Abertura na frente) caem no
// bloco certo do editor, mesmo com um nó que não vira bloco (a referência da obra sem a obra).

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { carregarModelo, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { fimDaAbertura } from "../documento/lista";
import type { Bloco, Documento } from "../documento/modelo";
import { blocosDoEditor, blocosDoNo, editorDosBlocos, NO_DA_REFERENCIA_DA_OBRA } from "../documento/tiptap";
import { escreverExcecoesNosBlocos, excecoesQueMudaram, indicesNaSelecao, posicoesDosBlocos } from "../editor/blocos-no-editor";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { desfazer, ligarAConfiguracao, mudarConfiguracao, refazer } from "../editor/historico-unico";
import { estilosEmbutidos } from "../modelos/embutidos";
import { igualar, iguaisAPartirDoSoEste, mudarOTrabalhoTodo, oQueMuda } from "../modelos/alcance";
import { opcoesDaLinha, valoresComuns } from "../editor/painel-controles";
import { ABAS, painelDoElemento } from "../modelos/painel";
import { aplicarNoMenu, type ContextoDoMenu } from "../editor/menu-do-campo";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao } from "./configuracao-do-trabalho";

const abnt = carregarModelo("abnt.txt");
const par = (texto: string, excecoes?: Record<string, string>): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }], ...(excecoes ? { excecoes } : {}) });
const TEXTO: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] },
  par("A"),
  par("B", { tamanho: "10 pt", entrelinha: "simples" }),
  { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "Item" }] }], excecoes: { tamanho: "14 pt" } },
  { tipo: "citacaoLonga", paragrafos: [[{ texto: "Uma citação longa." }]], excecoes: { tamanho: "11 pt" } },
  { tipo: "titulo", nivel: 2, trechos: [{ texto: "Meio" }] },
  par("C", { tamanho: "13 pt" }),
  { tipo: "referencias" },
];

let editor: Editor | undefined;
const desligar: Array<() => void> = [];
afterEach(() => {
  for (const d of desligar.splice(0)) d();
  editor?.destroy();
  editor = undefined;
});

/** O trabalho aberto: a Abertura do documento de prova e o texto no editor, com uma referência da obra vazia no meio. */
function abrir(escolhas: Record<string, string> = {}) {
  const ed = (editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(TEXTO) }));
  // Um nó que não vira bloco: os índices do editor e os do documento se separam depois dele.
  ed.view.dispatch(ed.state.tr.insert(ed.state.doc.child(0).nodeSize, ed.schema.nodes[NO_DA_REFERENCIA_DA_OBRA].create({ obra: "" })));
  const prova = comoNaNorma(documentoDeProva().documento, abnt);
  const abertura = prova.blocos.slice(0, fimDaAbertura(prova.blocos));
  const documento = (): Documento => ({ ...prova, blocos: [...abertura, ...blocosDoEditor(ed.getJSON())] });
  let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo: abnt, ajustes: Object.keys(escolhas).length ? { [abnt.identificacao.nome]: escolhas } : {}, pergunta: undefined, decisoes: {}, origem: null, atalhos: [] };
  const configuracao = new ConfiguracaoDoTrabalho({
    ler: () => estado,
    por: (e) => void (estado = e),
    historico: () => (antes, fazer, junto) => mudarConfiguracao(ed.view, antes, fazer, junto ? { junto } : {}),
    estilos: estilosEmbutidos,
  });
  desligar.push(ligarAConfiguracao(ed, (e) => configuracao.andar(e as EstadoDaConfiguracao)));
  const escolhasAgora = () => estado.ajustes[abnt.identificacao.nome] ?? {};
  const soEste = () => documento().blocos.map((b) => ("excecoes" in b ? (b.excecoes ?? null) : null));
  return { ed, documento, configuracao, escolhasAgora, soEste, inicio: abertura.length };
}

describe("os índices do motor no editor", () => {
  it("cada índice de documento.blocos cai no nó do editor que dá aquele bloco", () => {
    const { ed, documento, inicio } = abrir();
    const doc = documento();
    const posicoes = posicoesDosBlocos(ed.state.doc, inicio);
    expect([...posicoes.keys()]).toEqual(doc.blocos.map((_, i) => i).filter((i) => i >= inicio));
    for (const [indice, pos] of posicoes) expect(blocosDoNo(ed.state.doc.nodeAt(pos)!.toJSON())).toEqual([doc.blocos[indice]]);
  });

  it("a seleção conta todos os blocos que ela toca (e o cursor parado, o bloco dele)", () => {
    const { ed, inicio } = abrir();
    const posicoes = [...posicoesDosBlocos(ed.state.doc, inicio).entries()];
    const [i1, p1] = posicoes[1];
    const [i3, p3] = posicoes[3];
    expect(indicesNaSelecao(ed.state.doc, inicio, p1 + 1, p1 + 1)).toEqual([i1]);
    expect(indicesNaSelecao(ed.state.doc, inicio, p1 + 1, p3 + 2)).toEqual([i1, i1 + 1, i3]);
    // A seleção que acaba no começo de um bloco não o toca.
    expect(indicesNaSelecao(ed.state.doc, inicio, p1 + 1, p3)).toEqual([i1, i1 + 1]);
  });
});

describe("um passo só: as escolhas e o “só este” dos blocos", () => {
  it("“Igualar” com o Título e dois blocos com “só este”: um Ctrl+Z desfaz tudo, um Ctrl+Y refaz tudo", () => {
    const { ed, documento, configuracao, escolhasAgora, soEste, inicio } = abrir({ "Títulos › Nível 1 › tamanho": "14 pt" });
    const antes = { escolhas: escolhasAgora(), soEste: soEste() };
    const doc = documento();
    const r = igualar(abnt, escolhasAgora(), doc, "tamanho");
    const mudancas = excecoesQueMudaram(doc, r.documento);
    // O parágrafo B, a lista e o parágrafo C perdem o tamanho; a citação longa (do grupo dela) fica.
    expect(mudancas.map((m) => m.indice)).toEqual([inicio + 2, inicio + 3, inicio + 6]);
    expect(configuracao.mudarEscolhas(r.escolhas, (tr) => void escreverExcecoesNosBlocos(tr, inicio, mudancas)).ok).toBe(true);
    const depois = { escolhas: escolhasAgora(), soEste: soEste() };
    expect(depois.escolhas).toEqual({});
    expect(depois.soEste.slice(inicio, inicio + TEXTO.length)).toEqual([null, null, { entrelinha: "simples" }, null, { tamanho: "11 pt" }, null, null, null]);
    // O "só este" saiu só onde o motor disse que muda.
    expect(oQueMuda(abnt, antes.escolhas, doc, { tipo: "igualar" }, "tamanho").mudam).toEqual(expect.arrayContaining(mudancas.map((m) => m.indice)));

    desfazer(ed.view);
    expect({ escolhas: escolhasAgora(), soEste: soEste() }).toEqual(antes);
    refazer(ed.view);
    expect({ escolhas: escolhasAgora(), soEste: soEste() }).toEqual(depois);
  });

  it("“Iguais” a partir de um bloco com “só este”: o elemento muda e o bloco perde a exceção, num passo", () => {
    const { ed, documento, configuracao, escolhasAgora, soEste, inicio } = abrir();
    const antes = { escolhas: escolhasAgora(), soEste: soEste() };
    const indice = inicio + 2;
    const bloco = documento().blocos[indice] as { excecoes?: Record<string, string> };
    const r = iguaisAPartirDoSoEste(abnt, escolhasAgora(), bloco.excecoes, "paragrafo", "tamanho", "11 pt");
    if (!r.ok) throw new Error(r.erro);
    configuracao.mudarEscolhas(r.resultado.escolhas, (tr) => void escreverExcecoesNosBlocos(tr, inicio, [{ indice, excecoes: r.resultado.excecoes }]));
    expect(escolhasAgora()).toEqual({ "Parágrafo › tamanho": "11 pt" });
    expect(soEste()[indice]).toEqual({ entrelinha: "simples" });
    desfazer(ed.view);
    expect({ escolhas: escolhasAgora(), soEste: soEste() }).toEqual(antes);
  });

  it("uma escolha que o modelo não aceita não muda nada (nem o texto)", () => {
    const { ed, configuracao, escolhasAgora, soEste, inicio } = abrir();
    const antes = { escolhas: escolhasAgora(), soEste: soEste(), doc: ed.state.doc };
    const r = configuracao.mudarEscolhas({ "Texto › tamanho": "abacaxi" }, (tr) => void escreverExcecoesNosBlocos(tr, inicio, [{ indice: inicio + 2, excecoes: undefined }]));
    expect(r.ok).toBe(false);
    expect({ escolhas: escolhasAgora(), soEste: soEste(), doc: ed.state.doc }).toEqual(antes);
  });
  it("“Iguais” com três tipos selecionados (parágrafo, lista e citação longa): os três mudam e os “só este” saem, num passo", () => {
    const { ed, documento, configuracao, escolhasAgora, soEste, inicio } = abrir();
    const antes = { escolhas: escolhasAgora(), soEste: soEste() };
    const ctx: ContextoDoMenu = { base: abnt, escolhas: escolhasAgora(), documento: documento(), selecionados: [inicio + 2, inicio + 3, inicio + 4] };
    const r = aplicarNoMenu(ctx, "tamanho", "iguais", "13 pt");
    if (!r.ok) throw new Error(r.erro);
    configuracao.mudarEscolhas(r.escolhas, (tr) => void escreverExcecoesNosBlocos(tr, inicio, r.excecoes));
    expect(Object.keys(escolhasAgora()).sort()).toEqual(["Citação longa › tamanho", "Listas › tamanho", "Parágrafo › tamanho"]);
    // Os três selecionados perdem o tamanho deles; o parágrafo C (não selecionado) guarda o dele.
    expect(soEste().slice(inicio + 2, inicio + 7)).toEqual([{ entrelinha: "simples" }, null, null, null, { tamanho: "13 pt" }]);
    desfazer(ed.view);
    expect({ escolhas: escolhasAgora(), soEste: soEste() }).toEqual(antes);
    refazer(ed.view);
    expect(Object.keys(escolhasAgora())).toHaveLength(3);
  });

  it("“Só estes” em dois blocos: as duas exceções entram e saem num passo só", () => {
    const { ed, documento, soEste, inicio } = abrir();
    const antes = soEste();
    const ctx: ContextoDoMenu = { base: abnt, escolhas: {}, documento: documento(), selecionados: [inicio + 1, inicio + 2] };
    const r = aplicarNoMenu(ctx, "entrelinha", "este", "2");
    if (!r.ok) throw new Error(r.erro);
    const tr = ed.state.tr;
    escreverExcecoesNosBlocos(tr, inicio, r.excecoes);
    ed.view.dispatch(tr);
    expect(soEste().slice(inicio + 1, inicio + 3)).toEqual([{ entrelinha: "duplo" }, { tamanho: "10 pt", entrelinha: "duplo" }]);
    desfazer(ed.view);
    expect(soEste()).toEqual(antes);
  });
});

describe("as Configurações e o menu da barra fazem a mesma conta (R6k-4)", () => {
  it.each([
    ["tamanho", "14 pt"],
    ["entrelinha", "duplo"],
    ["alinhamento", "à esquerda"],
  ] as const)("Texto › %s nas Configurações grava o mesmo que o “Trabalho todo” do menu", (propriedade, valor) => {
    const { configuracao, escolhasAgora } = abrir();
    const doMenu = mudarOTrabalhoTodo(abnt, {}, propriedade, valor);
    if (!doMenu.ok) throw new Error(doMenu.erro);
    expect(configuracao.mudarTodos("texto", [[propriedade, valor]]).ok).toBe(true);
    expect(escolhasAgora()).toEqual(doMenu.resultado);
  });

  it("o alinhamento do Texto só tem “À esquerda” e “Justificado”; o centralizado é recusado, e o trabalho que já o tem continua a mostrá-lo", () => {
    const { configuracao, escolhasAgora } = abrir();
    const linha = (m = abnt) => ABAS.flatMap((a) => painelDoElemento(abnt, m, "texto").secoes[0].abas[a]).find((l) => l.propriedade === "alinhamento")!;
    expect(opcoesDaLinha(linha())).toEqual(["à esquerda", "justificado"]);
    const r = configuracao.mudarTodos("texto", [["alinhamento", "centralizado"]]);
    expect(r).toEqual({ ok: false, erro: "Só para um bloco ou para um tipo." });
    expect(escolhasAgora()).toEqual({});
    // Um trabalho antigo com o texto todo centralizado: a linha mostra o valor dele.
    const antigo = { ...linha(), valor: "centralizado" };
    expect(opcoesDaLinha(antigo)).toEqual(["à esquerda", "justificado", "centralizado"]);
  });

  it("o tamanho e a entrelinha de cada parte têm “Como no texto” (o Texto, não)", () => {
    const linhaDe = (elemento: string, propriedade: string) => ABAS.flatMap((a) => painelDoElemento(abnt, abnt, elemento).secoes[0].abas[a]).find((l) => l.propriedade === propriedade && l.todosEm === elemento)!;
    for (const elemento of ["paragrafo", "listas", "citacaoLonga", "nota"]) {
      expect(valoresComuns(linhaDe(elemento, "tamanho")), elemento).toContain("como no texto");
      expect(linhaDe(elemento, "entrelinha").tipo, elemento).toContain("“como no texto”");
    }
    expect(valoresComuns(linhaDe("texto", "tamanho"))).not.toContain("como no texto");
  });
});
