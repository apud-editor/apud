// @vitest-environment jsdom
// As opções avançadas de um bloco nas Configurações (R6k, decisão do Francisco de 18/12/2026): o "Opções avançadas…" do ⚙,
// o Alt+O e Exibir › "Opções do bloco…" abrem as Configurações na página do bloco, e não mais uma gaveta à direita do texto.
// No alto, "Só este | Iguais" (R6k-4), quantos blocos mudam e a amostra da página; embaixo, as opções em cartões, com
// valores que se escrevem (não só os da lista).

import { Editor } from "@tiptap/core";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { Bloco, Excecoes } from "../documento/modelo";
import { aplicarAjustes } from "../modelos/ajustes";
import { editorDosBlocos } from "../documento/tiptap";
import type { MudarTodos } from "../editor/Ajustes";
import { camposDoBloco } from "../editor/campos-da-barra";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { cabemLadoALado } from "../editor/LinhaNaTela";
import { linhasDaFonte } from "../editor/janelinha";
import { amostraDoBloco, espacoNaAmostra, fatorDaEntrelinha, jeitoDaAmostra, LETRAS_DA_AMOSTRA, PX_POR_PT, type OpcoesDoBloco } from "../editor/opcoes-do-bloco";
import { leituraDoEstado } from "../editor/localizar";
import { assuntoDoElemento } from "./configuracoes-assuntos";
import { montarMenus, type ContextoDosMenus } from "./menus";
import PaginaDoBloco, { pluralDoBloco, quantosMudam } from "./PaginaDoBloco";

const abnt = carregarModelo("abnt.txt");

const paragrafo = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });

describe("em que página das Configurações cada bloco abre", () => {
  it("o parágrafo e a lista em Página e texto; o título, a citação, a figura, a nota e as referências no assunto delas", () => {
    expect(assuntoDoElemento("paragrafo")).toBe("pagina-e-texto");
    expect(assuntoDoElemento("listas")).toBe("pagina-e-texto");
    expect(assuntoDoElemento("titulos.nivel1")).toBe("titulos");
    expect(assuntoDoElemento("citacao_longa")).toBe("citacoes");
    expect(assuntoDoElemento("ilustracoes.figura")).toBe("ilustracoes");
    expect(assuntoDoElemento("nota")).toBe("notas");
    expect(assuntoDoElemento("referencias")).toBe("referencias");
    expect(assuntoDoElemento("abertura.capa")).toBe("abertura");
  });
});

describe("a amostra da página", () => {
  let editor: Editor | undefined;
  afterEach(() => editor?.destroy());
  const doc = (blocos: Bloco[]) => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    return editor.state.doc;
  };

  it("leva o bloco, os vizinhos (dizendo quais são do mesmo tipo) e quantos iguais o trabalho tem", () => {
    const d = doc([titulo("Introdução"), paragrafo("Primeiro."), paragrafo("Segundo."), titulo("Método"), paragrafo("Terceiro.")]);
    expect(amostraDoBloco(d, 1, "paragrafo")).toEqual({
      antes: { texto: "Introdução", igual: false },
      este: "Primeiro.",
      depois: { texto: "Segundo.", igual: true },
      iguais: 3,
    });
  });

  it("corta o texto longo e não tem amostra para bloco sem texto", () => {
    const d = doc([paragrafo("a".repeat(LETRAS_DA_AMOSTRA + 50)), paragrafo("")]);
    const a = amostraDoBloco(d, 0, "paragrafo")!;
    expect(a.este.length).toBe(LETRAS_DA_AMOSTRA + 1);
    expect(a.este.endsWith("…")).toBe(true);
    expect(a.depois).toBeUndefined();
    expect(amostraDoBloco(d, 1, "paragrafo")).toBeUndefined();
  });

  it("um código de programação guarda as linhas e o recuo dele, e só as primeiras (R27d-1)", () => {
    const cod = (codigo: string): Bloco => ({ tipo: "codigo", codigo, titulo: [{ texto: "Média" }], fonte: [] });
    const d = doc([paragrafo("Antes."), cod("for i in x:\n    y  = 1"), cod(Array.from({ length: 30 }, (_, i) => `a${i}`).join("\n"))]);
    const a = amostraDoBloco(d, 1, "ilustracoes.codigo")!;
    expect(a).toMatchObject({ este: "for i in x:\n    y  = 1", codigo: true, antes: { texto: "Antes." } });
    expect(a.antes).not.toHaveProperty("codigo");
    expect(a.depois).toMatchObject({ texto: "a0\na1\na2\na3\na4\n…", codigo: true });
  });

  it("um algoritmo guarda um passo por linha, com o recuo de cada um (R27d-2)", () => {
    const passo = (nivel: number, texto: string) => ({ nivel, trechos: texto ? [{ texto }] : [] });
    const d = doc([paragrafo("Antes."), { tipo: "algoritmo", linhas: [passo(0, "enquanto a faça"), passo(1, "some"), passo(0, "")], titulo: [{ texto: "Média" }], fonte: [] }]);
    const a = amostraDoBloco(d, 1, "ilustracoes.algoritmo")!;
    expect(a).toMatchObject({ este: "enquanto a faça\n   some", passos: true, iguais: 1 });
    expect(a).not.toHaveProperty("codigo");
  });

  it("desenha o parágrafo como o modelo pede, e com a exceção em “Só este”", () => {
    const todos = jeitoDaAmostra(abnt, "paragrafo");
    expect(todos.alinhamento).toBe("justify");
    expect(todos.recuo).toBeGreaterThan(0);
    expect(todos.fonte).toBe("Times New Roman");
    const centrado = jeitoDaAmostra(abnt, "paragrafo", { alinhamento: "centralizado", "recuo da primeira linha": "nenhum" } as Excecoes);
    expect(centrado.alinhamento).toBe("center");
    expect(centrado.recuo).toBe(0);
    expect([fatorDaEntrelinha("simples"), fatorDaEntrelinha("1,5"), fatorDaEntrelinha("duplo")]).toEqual([1, 1.5, 2]);
  });

  it("a letra da amostra é a do trabalho em todos os blocos (R22; antes, só o parágrafo e as referências a tinham)", () => {
    const comLatinModern = carregarNorma("abnt.txt", { "Texto › fonte": "Latin Modern" }).modelo;
    // Um modelo escrito à mão pode dizer o nome que o Word dá à letra: a amostra e a lista a reconhecem.
    const peloNomeDoWord = carregarNorma("abnt.txt", { "Texto › fonte": "LM Roman 10" }).modelo;
    expect(jeitoDaAmostra(peloNomeDoWord, "paragrafo").fonte).toBe("Latin Modern");
    expect(linhasDaFonte(peloNomeDoWord)[0].opcoes?.filter((o) => o.ativa).map((o) => o.rotulo)).toEqual(["Latin Modern"]);
    const naBarra = camposDoBloco(peloNomeDoWord, peloNomeDoWord, { elemento: "paragrafo", tipo: "parágrafo" }).letra;
    expect(naBarra.opcoes.filter((o) => o.ativa).map((o) => o.rotulo)).toEqual(["Latin Modern"]);
    for (const elemento of ["paragrafo", "titulos.nivel1", "citacaoLonga", "listas", "nota", "referencias"]) expect(jeitoDaAmostra(comLatinModern, elemento).fonte, elemento).toBe("Latin Modern");
  });

  it("as citações entram na amostra com o texto que mostram (R8d, linha 63; antes: “Segundo , ele começa”)", () => {
    const d = doc([
      { tipo: "paragrafo", trechos: [{ texto: "Segundo " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "costa2021" }] } }, { texto: ", ele começa." }] },
      paragrafo("Depois."),
    ]);
    // Nos testes, sem a norma, a citação mostra "[citação]"; na tela do trabalho, "(Silva, 2019, p. 15)".
    expect(amostraDoBloco(d, 0, "paragrafo", leituraDoEstado(editor!.state))!.este).toBe("Segundo [citação], ele começa.");
  });

  it("o espaço antes e depois do bloco entra na amostra (R8d, linha 63)", () => {
    expect(espacoNaAmostra("1 linha", 20)).toBe(20);
    expect(espacoNaAmostra("2 linhas", 20)).toBe(40);
    expect(espacoNaAmostra("1,5 linha", 20)).toBe(30);
    expect(espacoNaAmostra("12 pt", 20)).toBe(Math.round(12 * PX_POR_PT));
    expect(espacoNaAmostra("nenhum", 20)).toBe(0);
    // O título da ABNT tem espaço antes e depois; o parágrafo, não.
    const t = jeitoDaAmostra(abnt, "titulos.nivel1");
    expect(t.antes + t.depois).toBeGreaterThan(0);
    const p = jeitoDaAmostra(abnt, "paragrafo");
    expect([p.antes, p.depois]).toEqual([0, 0]);
  });
});

describe("quantos blocos mudam", () => {
  const alvo = { nome: "Parágrafo", frase: "este parágrafo", amostra: { este: "x", iguais: 3 } };
  it("diz o número em “Iguais” e “Só este” no outro modo", () => {
    expect(quantosMudam(alvo, "todos")).toBe("3 parágrafos mudam");
    expect(quantosMudam(alvo, "este")).toBe("Só este parágrafo muda");
    expect(quantosMudam({ ...alvo, amostra: { este: "x", iguais: 1 } }, "todos")).toBe("Só este parágrafo muda");
    expect(quantosMudam({ ...alvo, amostra: undefined }, "todos")).toBe("Os iguais mudam");
  });
  it("põe o bloco no plural", () => {
    expect(pluralDoBloco("Título 2", 4)).toBe("títulos de nível 2");
    expect(pluralDoBloco("Citação longa", 2)).toBe("citações longas");
    expect(pluralDoBloco("Outra coisa", 2)).toBe("blocos iguais");
  });
});

describe("as poucas opções lado a lado", () => {
  it("o alinhamento (com ícones) e até quatro opções curtas; o resto fica em lista", () => {
    expect(cabemLadoALado(["à esquerda", "justificado", "centralizado", "à direita"])).toBe(true);
    expect(cabemLadoALado(["sim", "não"])).toBe(true);
    expect(cabemLadoALado(["um"])).toBe(false);
    expect(cabemLadoALado(["a", "b", "c", "d", "e"])).toBe(false);
    expect(cabemLadoALado(["uma opção bem comprida", "outra opção bem comprida"])).toBe(false);
  });
});

describe("Exibir › Opções do bloco…", () => {
  const contexto = (p: Partial<ContextoDosMenus>): ContextoDosMenus => {
    const nada = () => {};
    return {
      norma: "abnt",
      modelos: [{ id: "abnt", nome: "ABNT", grupo: "apud" }],
      painelAberto: null,
      estruturaRecolhida: false,
      verElementos: false,
      modoFoco: false,
      aoAlternarEstrutura: nada,
      aoAlternarVerElementos: nada,
      aoAlternarModoFoco: nada,
      podeCitar: true,
      exportando: false,
      temEscolhasDoAutor: true,
      aoVoltar: nada,
      aoExportar: nada,
      aoAbrirConfiguracoes: nada,
      aoAbrirPreferencias: nada,
      aoTrocarNorma: nada,
      aoAlternarPainel: nada,
      desfazer: nada,
      refazer: nada,
      colar: nada,
      copiar: nada,
      inserir: nada,
      ...p,
    };
  };
  it("no trabalho, abre uma janela (com “…”, sem marca de painel aberto); no Editor de modelo, segue um painel", () => {
    const aoAlternarPainel = vi.fn();
    const item = montarMenus(contexto({ opcoesNaJanela: true, aoAlternarPainel }))
      .find((m) => m.id === "exibir")!
      .itens.find((i) => i.id === "opcoes-do-bloco");
    if (item?.tipo !== "acao") throw new Error("o item devia ser uma ação");
    expect(item.rotulo).toBe("Opções do bloco…");
    expect(item.atalho).toBe("Alt+O");
    item.aoEscolher();
    expect(aoAlternarPainel).toHaveBeenCalledWith("ajustes");
    const noEditorDeModelo = montarMenus(contexto({}))
      .find((m) => m.id === "exibir")!
      .itens.find((i) => i.id === "opcoes-do-bloco");
    expect(noEditorDeModelo?.tipo).toBe("opcao");
  });
});

describe("a página do bloco", () => {
  let raiz: Root | undefined;
  let div: HTMLDivElement | undefined;
  afterEach(() => {
    act(() => raiz?.unmount());
    div?.remove();
  });

  function abrir(modoInicial: "todos" | "este", excecoes?: Excecoes, modelo = abnt) {
    const gravadas: (Excecoes | undefined)[] = [];
    const aoMudarTodos = vi.fn<MudarTodos>(() => ({ ok: true, avisos: [] }));
    const alvo: OpcoesDoBloco = {
      chave: "bloco:1:paragrafo",
      elemento: "paragrafo",
      nome: "Parágrafo",
      frase: "este parágrafo",
      excecoes,
      escreverExcecoes: (ex) => gravadas.push(ex),
      amostra: { antes: { texto: "Introdução", igual: false }, este: "O texto do bloco.", depois: { texto: "Outro parágrafo.", igual: true }, iguais: 5 },
    };
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    act(() => raiz!.render(createElement(PaginaDoBloco, { alvo, modoInicial, base: abnt, modelo, aoMudarTodos })));
    return { gravadas, aoMudarTodos };
  }
  const opcao = (nome: string) => Array.from(div!.querySelectorAll<HTMLElement>('[role="radio"]')).find((b) => (b.getAttribute("aria-label") ?? b.textContent?.trim()) === nome)!;
  const campo = (propriedade: string) => div!.querySelector<HTMLInputElement>(`.pc-linha[data-propriedade="${propriedade}"] input`)!;
  const digitar = (c: HTMLInputElement, texto: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(c, texto);
      c.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const apertar = (c: HTMLElement, tecla: string) => act(() => void c.dispatchEvent(new KeyboardEvent("keydown", { key: tecla, bubbles: true, cancelable: true })));

  it("em “Iguais”, diz quantos mudam, marca os vizinhos iguais na amostra e grava no modelo do trabalho", () => {
    const { gravadas, aoMudarTodos } = abrir("todos");
    expect(div!.querySelector(".pb-quantos")?.textContent).toBe("5 parágrafos mudam");
    expect(div!.querySelector('.pb-trecho[data-lado="depois"][data-muda]')).not.toBeNull();
    expect(div!.querySelector('.pb-trecho[data-lado="antes"][data-muda]')).toBeNull();
    act(() => opcao("Ao centro").click());
    expect(aoMudarTodos).toHaveBeenCalledWith("paragrafo", [["alinhamento", "centralizado"]]);
    expect(gravadas).toEqual([]);
  });

  it("em “Só este”, apaga os vizinhos na amostra e grava a exceção só no bloco", () => {
    const { gravadas, aoMudarTodos } = abrir("todos");
    act(() => opcao("Só este parágrafo").click());
    expect(div!.querySelector(".pb-quantos")?.textContent).toBe("Só este parágrafo muda");
    expect(div!.querySelectorAll(".pb-trecho[data-muda]").length).toBe(1);
    act(() => opcao("Ao centro").click());
    expect(aoMudarTodos).not.toHaveBeenCalled();
    expect(gravadas.at(-1)).toEqual({ alinhamento: "centralizado" });
    // A amostra do bloco mostra a exceção.
    expect(div!.querySelector<HTMLElement>(".pb-trecho[data-este]")!.style.textAlign).toBe("center");
  });

  it("o valor do modelo escrito por cima do “Trabalho todo” não oferece “Voltar”; outro valor, sim (R17e)", () => {
    const voltar = () => div!.querySelector('.pc-linha[data-propriedade="entrelinha"] [data-voltar]');
    const com = (paragrafo: string) => aplicarAjustes(abnt, { "Texto › entrelinha": "1,15", "Parágrafo › entrelinha": paragrafo }).modelo!;
    abrir("todos", undefined, com("1,5"));
    expect(voltar()).toBeNull();
    act(() => raiz!.unmount());
    div!.remove();
    abrir("todos", undefined, com("2"));
    expect(voltar()).not.toBeNull();
  });

  it("abre em “Só este” quando a janelinha estava assim, e mostra a exceção que o bloco já tem", () => {
    abrir("este", { alinhamento: "à direita" } as Excecoes);
    expect(opcao("Só este parágrafo").getAttribute("aria-checked")).toBe("true");
    expect(opcao("À direita").getAttribute("aria-checked")).toBe("true");
  });

  it("aceita um valor escrito: Enter grava; Esc desfaz o que se escreveu", () => {
    const { aoMudarTodos } = abrir("todos");
    const antes = campo("espaço antes");
    expect(antes.readOnly).toBe(false);
    digitar(antes, "9");
    apertar(antes, "Escape");
    expect(antes.value).not.toBe("9");
    expect(aoMudarTodos).not.toHaveBeenCalled();
    digitar(antes, "9 pt");
    apertar(antes, "Enter");
    expect(aoMudarTodos).toHaveBeenCalledWith("paragrafo", [["espaço antes", "9 pt"]]);
  });
});

describe("a amostra do título", () => {
  it("usa a posição do título e não herda o recuo da primeira linha do texto", () => {
    const j = jeitoDaAmostra(abnt, "titulos.nivel1");
    expect(j.alinhamento).toBe("left");
    expect(j.recuo).toBe(0);
    expect(j.negrito && j.maiusculas).toBe(true);
  });
});
