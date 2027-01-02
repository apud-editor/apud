// @vitest-environment jsdom
// R27o-8 (item 62): o segundo bloco "Lista de referências" diz que a lista já saiu e oferece fazer uma em cada bloco, num passo
// do Ctrl+Z; com a opção ligada, diz por que está vazio. E "Inserir › Lista de referências" põe outra quando o trabalho tem
// mais de uma lista (por capítulo também: o aviso mandava pôr, e o menu ia até a primeira).

import type { Editor as EditorTipTap } from "@tiptap/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { listasDoEditor } from "../citacoes/lista-no-editor";
import { doProcessador } from "../conversor/com-lista";
import { documentoVazio, type Bloco } from "../documento/modelo";
import { blocosDoEditor } from "../documento/tiptap";
import Editor from "../editor/Editor";
import { explicacaoDaLinha } from "../editor/exemplos-do-painel";
import { desfazer, ligarAConfiguracao, mudarConfiguracao } from "../editor/historico-unico";
import { jaExistem } from "../editor/lista-de-inserir";
import { ListasNoTexto } from "../editor/listas-no-texto";
import type { AlcanceDaTela } from "../editor/menu-do-campo";
import { TitulosDoTrabalho } from "../editor/titulos";
import { estilosEmbutidos } from "../modelos/embutidos";
import { notaDoEstilo } from "../modelos/notas-das-regras";
import { gravarNoBloco } from "./ListaDeReferenciasNoTexto";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao } from "./configuracao-do-trabalho";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LISTAS = "Lista de referências › listas";
const referencias = [{ id: "a", tipo: "livro" as const, autores: [{ sobrenome: "Alves", prenomes: "Ana" }], titulo: "Obra", data: { ano: 2019 } }];
const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "Texto " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "a" }] } }] }, { tipo: "referencias" }, { tipo: "paragrafo", trechos: [{ texto: "Métodos." }] }, { tipo: "referencias" }] as Bloco[];
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const abnt = carregarModelo("abnt.txt");

describe("mais de um bloco da lista no texto", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const desligar: Array<() => void> = [];
  const guardados = { range: Range.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect };
  beforeEach(() => {
    const retangulo = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    for (const d of desligar.splice(0)) d();
    act(() => raiz.unmount());
    Range.prototype.getClientRects = guardados.range;
    Range.prototype.getBoundingClientRect = guardados.medida;
    div.remove();
  });

  async function abrir(ajustes: Record<string, string> = {}, blocosDoTexto: Bloco[] = inicial) {
    let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo: abnt, ajustes: { ABNT: ajustes }, pergunta: undefined, decisoes: {}, origem: null, atalhos: [] };
    const editor = () => (div.querySelector(".ProseMirror") as unknown as { editor: EditorTipTap }).editor;
    const titulos = new TitulosDoTrabalho();
    const norma = () => carregarNorma("abnt.txt", estado.ajustes.ABNT ?? {});
    const listas = new ListasNoTexto(async (blocos) => {
      const doc = { ...documentoVazio(), referencias, blocos };
      return listasDoEditor(doc, doProcessador(doc, norma().modelo, norma().csl).listas);
    });
    const por = (e: EstadoDaConfiguracao) => {
      estado = e;
      titulos.mudar(norma().modelo, "artigo");
      listas.agendar(0);
    };
    const configuracao = new ConfiguracaoDoTrabalho({ ler: () => estado, por, historico: () => (antes, fazer, junto) => mudarConfiguracao(editor().view, antes, fazer, junto ? { junto } : {}), estilos: estilosEmbutidos });
    const alcance: AlcanceDaTela = {
      ler: () => ({ base: abnt, escolhas: estado.ajustes.ABNT ?? {}, documento: { ...documentoVazio(), blocos: blocosDoEditor(editor().getJSON() as never) }, emModelo: false }),
      gravar: (_antes, depois, junto) => configuracao.mudarEscolhas(depois, junto),
    };
    titulos.mudar(norma().modelo, "artigo");
    await act(async () => raiz.render(<Editor inicial={blocosDoTexto} titulos={titulos} listas={listas} alcanceDoMenu={alcance} />));
    desligar.push(ligarAConfiguracao(editor(), (e) => configuracao.andar(e as EstadoDaConfiguracao)));
    await act(async () => void (await espera(400)));
    return { editor, ajustes: () => estado.ajustes.ABNT ?? {} };
  }
  const blocos = () => Array.from(div.querySelectorAll("[data-lista-corpo]"));
  const botao = () => blocos()[1].querySelector("button");

  it("o segundo diz que a lista já saiu, e o botão liga uma em cada bloco; um Ctrl+Z volta", async () => {
    const t = await abrir();
    expect(blocos()[0].textContent).toContain("ALVES");
    expect(blocos()[0].querySelector("button")).toBeNull();
    expect(blocos()[1].textContent).toContain("A lista de referências já saiu, no primeiro bloco.");
    await act(async () => {
      botao()!.click();
      await espera(400);
    });
    expect(t.ajustes()).toEqual({ [LISTAS]: "uma em cada bloco de lista" });
    expect(blocos()[1].textContent).toContain("Nenhuma obra nova foi citada desde a lista anterior.");
    expect(botao()).toBeNull();
    await act(async () => {
      desfazer(t.editor().view);
      await espera(400);
    });
    expect(t.ajustes()).toEqual({});
    expect(botao()).not.toBeNull();
  });

  it("com uma lista em cada bloco, a referência escrita à mão no primeiro aparece na lista em que a obra está, e mudar ali vale nos dois", async () => {
    const aMao = { a: { texto: [{ texto: "Do meu jeito." }], automatica: "x" } };
    const t = await abrir({ [LISTAS]: "uma em cada bloco de lista" }, [inicial[3], inicial[0], inicial[2], inicial[3]].map((b, i) => (i ? { ...b } : { ...b, aMao })) as Bloco[]);
    expect(blocos()[1].textContent).toContain("Do meu jeito.");
    const guardado = () => blocosDoEditor(t.editor().getJSON() as never).flatMap((b) => (b.tipo === "referencias" ? [b.aMao?.a?.texto[0].texto] : []));
    const pos = t.editor().state.doc.content.size - 1;
    await act(async () => gravarNoBloco(t.editor() as never, pos, { aMao: { a: { texto: [{ texto: "De outro jeito." }], automatica: "x" } } }, true));
    expect(guardado()).toEqual(["De outro jeito.", "De outro jeito."]);
    await act(async () => gravarNoBloco(t.editor() as never, pos, { aMao: undefined }, true));
    expect(guardado()).toEqual([undefined, undefined]);
    expect(blocos()[1].textContent).toContain("ALVES");
    // Um passo só do Ctrl+Z para os dois blocos.
    await act(async () => void desfazer(t.editor().view));
    expect(guardado()).toEqual(["De outro jeito.", "De outro jeito."]);
  });

  it("o menu de inserir vai até a lista, quando é uma só, e põe outra quando o trabalho tem várias", async () => {
    const t = await abrir();
    expect(jaExistem(t.editor().state, t.editor().storage).has("lista-de-referencias")).toBe(true);
    act(() => raiz.render(null));
    for (const valor of ["uma em cada bloco de lista", "ao fim de cada capítulo"]) {
      const u = await abrir({ [LISTAS]: valor });
      expect(jaExistem(u.editor().state, u.editor().storage).has("lista-de-referencias")).toBe(false);
      act(() => raiz.render(null));
    }
  });
});

describe("as frases das linhas novas", () => {
  it("a lista em cada bloco diz como pôr outra; a ordem dos números só vale com números; a data original, num estilo de revista, não muda nada", () => {
    const bloco = carregarNorma("abnt.txt", { [LISTAS]: "uma em cada bloco de lista" }).modelo;
    expect(explicacaoDaLinha(bloco, "referencias", "listas", "uma em cada bloco de lista")).toContain("digite /");
    expect(explicacaoDaLinha(abnt, "referencias", "listas", "no fim do trabalho")).toBeUndefined();
    const obras = (m: typeof abnt) => explicacaoDaLinha(m, "referencias", "obras só em tabelas e figuras", "depois das do texto");
    expect(obras(abnt)).toBe("Só vale quando as citações são por número.");
    expect(obras(carregarNorma("abnt.txt", { "sistema de chamada": "numérico" }).modelo)).toBeUndefined();
    expect(obras(normaComEstiloDoZotero("abnt.txt", "nlm-citation-sequence.csl").modelo)).toBeUndefined();
    expect(notaDoEstilo("citação, data da obra original", "abnt.csl")).toBeUndefined();
    expect(notaDoEstilo("citação, data da obra original", "ieee.csl")).toContain("o próprio estilo monta a citação");
  });
});
