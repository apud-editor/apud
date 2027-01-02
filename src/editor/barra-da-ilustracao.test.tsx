// @vitest-environment jsdom
// A barra da figura e da tabela (R6c, M-13 e M-14): mora na barra de ferramentas, no lugar do Inserir. Na tabela, o
// "Tabela ▾" e oito à vista (linha e coluna, juntar e separar, o "⋯" e apagar), cada um com o nome para o mouse e para o
// leitor de tela; na janela estreita (abaixo de 1360 px), juntar e separar vão para o "Tabela ▾" (ficha, seção 6).
// O que se mexe uma vez só (as larguras, alinhar, cabeçalho, borda inferior, fonte, "elaborado pelo próprio autor") mora na
// janelinha "Propriedades da tabela", aberta pelo "⋯", como no Word e no Google Docs, e as partes dela seguem o que está
// selecionado (revisão das fotos da R6c: o Francisco pediu que ela fosse "dinâmica com base no que está selecionado").

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco, Figura, Referencia, Tabela } from "../documento/modelo";
import BarraDaIlustracao, { LARGURA_DO_MENU, LARGURA_DO_MENU_DA_TABELA } from "./BarraDaIlustracao";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { figuraNova, tabelaNova } from "./ilustracoes";
import { partesDaFigura } from "./partes-da-figura";
import { TitulosDoTrabalho } from "./titulos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };

describe("a barra da figura e da tabela", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;

  /** A largura da janela (o jsdom começa com 1024: a estreita). */
  const janela = (largura: number) => Object.defineProperty(window, "innerWidth", { configurable: true, value: largura });
  beforeEach(() => {
    janela(1400);
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    editor?.destroy();
    div.remove();
  });

  /** O cursor na primeira célula da `n`-ésima tabela, ou no começo do bloco quando não é tabela. */
  const pôrOCursorNoBloco = (n: number) => {
    let achada: number | null = null;
    let vistas = 0;
    editor.state.doc.descendants((no, pos) => {
      if (achada === null && (no.type.name === "tableCell" || no.type.name === "tableHeader") && vistas++ === n) achada = pos + 2;
      return achada === null;
    });
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(achada ?? 2))));
  };
  const montar = async (blocos: Bloco[], extra: Partial<Parameters<typeof BarraDaIlustracao>[0]> = {}) => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    // O cursor dentro do primeiro bloco: a primeira célula da tabela, ou a figura.
    pôrOCursorNoBloco(0);
    await act(async () => raiz.render(<BarraDaIlustracao editor={editor} titulos={new TitulosDoTrabalho()} aoEscolherImagem={() => {}} emDuasColunas={false} lerReferencias={() => [silva]} {...extra} />));
  };
  const visiveis = () => Array.from(div.querySelectorAll("button")).map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim() ?? "");
  /** Abre o primeiro menu da barra (o "Tabela ▾" ou o "Figura ▾"). O menu vai num portal, em document.body. */
  const abrirOMenu = async (n = 0) => {
    const botao = div.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="menu"]')[n]!;
    await act(async () => botao.click());
    return botao;
  };
  const itensDoMenu = () => Array.from(document.querySelectorAll('[role="menu"] [role^="menuitem"]')).map((e) => e.textContent?.trim());
  const item = (rotulo: string) => Array.from(document.querySelectorAll<HTMLElement>('[role="menu"] [role^="menuitem"]')).find((e) => e.textContent?.trim() === rotulo);
  const escolher = async (rotulo: string) => {
    const i = item(rotulo);
    expect(i, rotulo).toBeTruthy();
    await act(async () => i!.click());
  };
  /** O "⋯" da barra da tabela. */
  const botaoDoMais = () => Array.from(div.querySelectorAll("button")).find((x) => x.getAttribute("aria-label")?.startsWith("Propriedades d"))!;
  /** Abre a janelinha "Propriedades da tabela" pelo "⋯" da barra. */
  const abrirPropriedades = async () => {
    const b = botaoDoMais();
    expect(b, "⋯").toBeTruthy();
    await act(async () => b.click());
    return document.querySelector<HTMLElement>('[role="dialog"]')!;
  };
  /** O interruptor da janelinha com este nome. */
  const interruptor = (nome: string) =>
    Array.from(document.querySelectorAll<HTMLLabelElement>('[role="dialog"] .ap-interruptor')).find((l) => l.textContent?.trim() === nome)?.querySelector<HTMLInputElement>('input[role="switch"]');
  const virar = async (nome: string) => {
    const i = interruptor(nome);
    expect(i, nome).toBeTruthy();
    await act(async () => i!.click());
  };
  const secoes = () => Array.from(document.querySelectorAll('[role="dialog"] section')).map((x) => x.getAttribute("aria-label"));
  /** As posições das células (na ordem do documento). */
  const posicoesDasCelulas = () => {
    const ps: number[] = [];
    editor.state.doc.descendants((no, pos) => {
      if (no.type.name === "tableCell" || no.type.name === "tableHeader") ps.push(pos);
      return true;
    });
    return ps;
  };
  /** Seleciona da célula `de` à célula `ate` (índices na ordem do documento), como o arrasto do mouse. */
  const selecionar = async (de: number, ate: number) => {
    const ps = posicoesDasCelulas();
    await act(async () => editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(editor.state.doc, ps[de], ps[ate]))));
  };
  const tabelaDoEditor = () => blocosDoEditor(editor.state.doc.toJSON()).find((b): b is Tabela => b.tipo === "tabela")!;

  it("a tabela, na janela larga: “Tabela ▾” e oito à vista, cada um com o nome no aria-label e na dica", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(div.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("Opções da tabela");
    const botoes = Array.from(div.querySelectorAll("button"));
    expect(botoes[0].textContent).toContain("Tabela");
    expect(botoes[0].getAttribute("aria-haspopup")).toBe("menu");
    const oito = botoes.slice(1).map((b) => b.getAttribute("aria-label") ?? b.textContent?.trim());
    expect(oito).toHaveLength(8);
    expect(oito[0]).toBe("Linha abaixo");
    expect(oito[1]).toBe("Tirar a linha");
    expect(oito[2]).toBe("Coluna à direita");
    expect(oito[3]).toBe("Tirar a coluna");
    expect(oito[4]).toMatch(/^Juntar células/);
    expect(oito[5]).toMatch(/^Separar células/);
    expect(oito[6]).toBe("Propriedades da tabela");
    expect(oito[7]).toBe("Apagar a tabela");
    // Os ícones têm o nome para o mouse (a dica) e para o leitor de tela (aria-label).
    for (const b of botoes.slice(1, 8)) {
      expect(b.querySelector("svg")).not.toBeNull();
      expect(b.getAttribute("data-dica")).toBe(b.getAttribute("aria-label"));
    }
    // Sem seleção de células, juntar e separar ficam apagados e dizem por quê.
    expect(botoes[5].disabled).toBe(true);
    expect(botoes[5].getAttribute("aria-label")).toMatch(/^Juntar células: /);
    // O "⋯" é só o ícone (o Francisco pediu o "⋯" no lugar de "Propriedades…"), e abre uma janelinha.
    expect(botoes[7].textContent?.trim()).toBe("");
    expect(botoes[7].getAttribute("aria-haspopup")).toBe("dialog");
    // Nada de caixas de marcar na barra: o que liga e desliga mora na janelinha.
    expect(div.querySelector('input[type="checkbox"]')).toBeNull();
  });

  it("o “Tabela ▾” na janela larga é só a troca Tabela · Quadro (ficha, seção 6), com uma marca só", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    await abrirOMenu();
    expect(itensDoMenu()).toEqual(["Tabela", "Quadro"]);
    expect(item("Tabela")?.getAttribute("aria-checked")).toBe("true");
    expect(document.querySelector<HTMLElement>(".ap-menu")!.style.width).toBe("168px");
  });

  it("o “⋯” abre a janelinha com a tabela toda, a coluna e a linha do cursor e a fonte", async () => {
    await montar([tabelaNova(2, 2)]);
    const janelinha = await abrirPropriedades();
    expect(botaoDoMais().getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(janelinha.getAttribute("aria-labelledby") ?? "")?.textContent).toBe("Propriedades da tabela");
    // A tabela nova tem cabeçalho: a coluna e a linha dizem o nome, para a pessoa saber qual muda.
    expect(secoes()).toEqual(["Tabela toda", expect.stringMatching(/^Esta coluna/), expect.stringMatching(/^Esta linha/), "Título", "Fonte"]);
    // Nada de várias linhas acesas num menu: o que liga e desliga é interruptor. "Ocupar as duas colunas" só no modelo de
    // duas colunas.
    expect(Array.from(janelinha.querySelectorAll(".ap-interruptor")).map((l) => l.textContent?.trim())).toEqual([
      "Números pela vírgula",
      "Borda inferior",
      "Elaborado pelo próprio autor",
    ]);
    // Alinhar fica na parte da coluna (a linha do cursor não tem: alinha-se a coluna, ou as linhas selecionadas).
    expect(Array.from(janelinha.querySelectorAll('[role="radiogroup"]')).map((g) => g.getAttribute("aria-label"))).toEqual(["Linhas do cabeçalho", "Alinhar o texto desta coluna"]);
    expect(janelinha.textContent).toContain("Fonte da obra…");
  });

  it("as partes seguem a seleção: colunas inteiras, linhas inteiras ou células soltas", async () => {
    // 3 × 3, com a primeira linha de cabeçalho: as células 0–2 são o cabeçalho, 3–5 e 6–8 o corpo.
    await montar([tabelaNova(3, 3)]);
    // A coluna do meio, só no corpo (o arrasto de quem quer mudar a coluna dos números): conta como a coluna inteira.
    await selecionar(4, 7);
    await abrirPropriedades();
    expect(secoes()).toEqual(["Tabela toda", expect.stringMatching(/^Esta coluna/), "Título", "Fonte"]);
    // Duas colunas inteiras.
    await selecionar(0, 7);
    expect(secoes()).toEqual(["Tabela toda", "Colunas selecionadas (2)", "Título", "Fonte"]);
    // As duas linhas do corpo, de ponta a ponta (sem o cabeçalho): são linhas, e não a tabela toda.
    await selecionar(3, 8);
    expect(secoes()).toEqual(["Tabela toda", "Linhas selecionadas (2)", "Título", "Fonte"]);
    expect(interruptor("Borda inferior")).toBeTruthy();
    // Um bloco de células soltas: só alinhar.
    await selecionar(3, 4);
    expect(secoes()).toEqual(["Tabela toda", "Células selecionadas (2)", "Título", "Fonte"]);
    expect(interruptor("Borda inferior")).toBeUndefined();
    // A tabela toda: alinhar entra na parte da tabela toda.
    await selecionar(0, 8);
    expect(secoes()).toEqual(["Tabela toda", "Título", "Fonte"]);
    expect(document.querySelector('[role="dialog"] [role="radiogroup"]:not([aria-label="Linhas do cabeçalho"])')?.getAttribute("aria-label")).toBe("Alinhar o texto da tabela toda");
  });

  it("o mouse numa parte acende as células que ela muda, e sair dela apaga", async () => {
    await montar([tabelaNova(3, 3)]);
    const janelinha = await abrirPropriedades();
    const acesas = () => editor.view.dom.querySelectorAll(".celula-em-destaque").length;
    const parte = (n: number) => janelinha.querySelectorAll("section")[n]!;
    await act(async () => parte(0).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(acesas()).toBe(9);
    await act(async () => parte(0).dispatchEvent(new MouseEvent("mouseout", { bubbles: true })));
    expect(acesas()).toBe(0);
    // A coluna do cursor (a primeira): as 3 células dela.
    await act(async () => parte(1).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(acesas()).toBe(3);
    // A Fonte não muda célula nenhuma.
    await act(async () => parte(1).dispatchEvent(new MouseEvent("mouseout", { bubbles: true })));
    await act(async () => parte(3).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(acesas()).toBe(0);
    // Escrever na tabela apaga o destaque (as posições das células mudam).
    await act(async () => parte(1).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(acesas()).toBe(3);
    await act(async () => editor.view.dispatch(editor.state.tr.insertText("x")));
    expect(acesas()).toBe(0);
    // Fechar a janelinha apaga o destaque.
    await act(async () => parte(1).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    await act(async () => botaoDoMais().click());
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(acesas()).toBe(0);
  });

  it("o alinhamento da coluna: “Modelo” está escolhido de início, e escolher outro alinha a coluna toda", async () => {
    await montar([tabelaNova(2, 2)]);
    const janelinha = await abrirPropriedades();
    const opcao = (r: string) => Array.from(janelinha.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find((b) => b.textContent?.trim() === r)!;
    expect(opcao("Modelo").getAttribute("aria-checked")).toBe("true");
    await act(async () => opcao("Centro").click());
    expect(tabelaDoEditor().alinhamentos).toEqual([
      { linha: 0, coluna: 0, alinhamento: "centralizado" },
      { linha: 1, coluna: 0, alinhamento: "centralizado" },
    ]);
    expect(opcao("Centro").getAttribute("aria-checked")).toBe("true");
    await act(async () => opcao("Modelo").click());
    expect(tabelaDoEditor().alinhamentos ?? []).toEqual([]);
    expect(opcao("Modelo").getAttribute("aria-checked")).toBe("true");
    // Os números pela vírgula (R27e-2): o cabeçalho fica como estava, e nenhuma das quatro fica escolhida.
    await virar("Números pela vírgula");
    expect(tabelaDoEditor().alinhamentos).toEqual([{ linha: 1, coluna: 0, alinhamento: "pela vírgula" }]);
    expect(interruptor("Números pela vírgula")?.checked).toBe(true);
    expect(janelinha.querySelectorAll('[role="radiogroup"]:not([aria-label="Linhas do cabeçalho"]) [role="radio"][aria-checked="true"]')).toHaveLength(0);
    await virar("Números pela vírgula");
    expect(tabelaDoEditor().alinhamentos ?? []).toEqual([]);
    expect(opcao("Modelo").getAttribute("aria-checked")).toBe("true");
  });

  it("desligar “Números pela vírgula” não tira o alinhamento que a pessoa deu ao cabeçalho", async () => {
    await montar([{ ...(tabelaNova(2, 2) as Tabela), alinhamentos: [{ linha: 0, coluna: 0, alinhamento: "à direita" }, { linha: 1, coluna: 0, alinhamento: "pela vírgula" }] }]);
    await abrirPropriedades();
    expect(interruptor("Números pela vírgula")?.checked).toBe(true);
    await virar("Números pela vírgula");
    expect(tabelaDoEditor().alinhamentos).toEqual([{ linha: 0, coluna: 0, alinhamento: "à direita" }]);
  });

  it("na janela estreita (1000 px), a barra fica com “Tabela ▾”, linha, coluna, “⋯” e apagar; juntar e separar vão para o “Tabela ▾”", async () => {
    janela(1000);
    await montar([tabelaNova(3, 3)]);
    expect(visiveis()).toEqual(["Tabela", "Linha abaixo", "Tirar a linha", "Coluna à direita", "Tirar a coluna", "Propriedades da tabela", "Apagar a tabela"]);
    await abrirOMenu();
    const itens = itensDoMenu();
    expect(itens).toEqual(["Tabela", "Quadro", "Juntar células", "Separar células"]);
    expect(document.querySelector<HTMLElement>(".ap-menu")!.style.width).toBe(`${LARGURA_DO_MENU_DA_TABELA}px`);
    // Juntar sem seleção: apagado no menu, com o motivo na dica.
    expect(item("Juntar células")?.getAttribute("aria-disabled")).toBe("true");
    expect(item("Juntar células")?.getAttribute("data-dica")).toBeTruthy();
  });

  it("W35: na janela estreita, com mais de uma célula selecionada, “Juntar células” aparece na barra; juntada, “Separar células”", async () => {
    janela(1000);
    await montar([tabelaNova(3, 3)]);
    expect(visiveis().some((v) => v.startsWith("Juntar células") || v.startsWith("Separar células"))).toBe(false);
    await selecionar(3, 4);
    expect(visiveis()).toEqual(["Tabela", "Linha abaixo", "Tirar a linha", "Coluna à direita", "Tirar a coluna", "Juntar células", "Propriedades da tabela", "Apagar a tabela"]);
    const juntar = Array.from(div.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.getAttribute("aria-label") === "Juntar células")!;
    await act(async () => juntar.click());
    expect(visiveis()).toContain("Separar células");
    expect(visiveis().some((v) => v.startsWith("Juntar células"))).toBe(false);
  });

  it("os ícones de linha e coluna acrescentam e tiram", async () => {
    await montar([tabelaNova(2, 2)]);
    const clicar = async (nome: string) => {
      const b = Array.from(div.querySelectorAll("button")).find((x) => x.getAttribute("aria-label") === nome)!;
      await act(async () => b.click());
    };
    await clicar("Linha abaixo");
    expect(tabelaDoEditor().linhas).toHaveLength(3);
    await clicar("Coluna à direita");
    expect(tabelaDoEditor().linhas[0]).toHaveLength(3);
    await clicar("Tirar a coluna");
    expect(tabelaDoEditor().linhas[0]).toHaveLength(2);
    await clicar("Tirar a linha");
    expect(tabelaDoEditor().linhas).toHaveLength(2);
  });

  it("“Linhas do cabeçalho” vai de nenhuma a três, e a célula juntada não deixa cortar no meio (R27o-3)", async () => {
    await montar([tabelaNova(2, 3)]);
    await abrirPropriedades();
    const opcoes = () => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="radiogroup"][aria-label="Linhas do cabeçalho"] button'));
    const marcada = () => opcoes().find((b) => b.getAttribute("aria-checked") === "true")?.textContent;
    const escolher = (nome: string) => act(async () => opcoes().find((b) => b.textContent === nome)!.click());
    expect(opcoes().map((b) => b.textContent)).toEqual(["Nenhuma", "1", "2", "3"]);
    expect(marcada()).toBe("1");
    // A tabela só tem duas linhas: três não dá, e o botão diz por quê.
    expect(opcoes().map((b) => b.disabled)).toEqual([false, false, false, true]);
    expect(opcoes()[3].dataset.dica).toBe("A tabela não tem tantas linhas.");
    for (const [nome, quantas] of [["2", 2], ["Nenhuma", 0], ["1", 1]] as const) {
      await escolher(nome);
      expect(tabelaDoEditor().cabecalho).toBe(quantas);
      expect(marcada()).toBe(nome);
    }
  });

  it("“Elaborado pelo próprio autor” marca a tabela, e o interruptor acompanha", async () => {
    await montar([tabelaNova(2, 2)]);
    expect(tabelaDoEditor().fontePropria).toBeFalsy();
    await abrirPropriedades();
    expect(interruptor("Elaborado pelo próprio autor")?.checked).toBe(false);
    await virar("Elaborado pelo próprio autor");
    expect(tabelaDoEditor().fontePropria).toBe(true);
    expect(interruptor("Elaborado pelo próprio autor")?.checked).toBe(true);
  });

  it("“Borda inferior” põe e tira o traço embaixo da linha do cursor, e o interruptor acompanha", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(tabelaDoEditor().fios ?? []).toEqual([]);
    await abrirPropriedades();
    expect(interruptor("Borda inferior")?.checked).toBe(false);
    await virar("Borda inferior");
    expect(tabelaDoEditor().fios).toEqual([0]);
    expect(interruptor("Borda inferior")?.checked).toBe(true);
    await virar("Borda inferior");
    expect(tabelaDoEditor().fios ?? []).toEqual([]);
  });

  it("“Borda inferior” com duas linhas selecionadas põe o traço nas duas", async () => {
    await montar([tabelaNova(3, 3)]);
    await selecionar(3, 8);
    await abrirPropriedades();
    await virar("Borda inferior");
    expect(tabelaDoEditor().fios).toEqual([1, 2]);
    expect(interruptor("Borda inferior")?.checked).toBe(true);
  });

  it("“Quadro” no menu troca a espécie, e a barra passa a dizer “Quadro”", async () => {
    await montar([tabelaNova(2, 2)]);
    await abrirOMenu();
    await escolher("Quadro");
    expect(tabelaDoEditor().especie).toBe("quadro");
    expect(div.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("Opções do quadro");
    expect(visiveis()[0]).toBe("Quadro");
    expect(visiveis()).toContain("Apagar o quadro");
  });

  it("o apagar apaga a tabela inteira", async () => {
    await montar([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }, tabelaNova(2, 2), { tipo: "paragrafo", trechos: [{ texto: "Depois" }] }]);
    pôrOCursorNoBloco(0);
    await act(async () => raiz.render(<BarraDaIlustracao editor={editor} titulos={new TitulosDoTrabalho()} aoEscolherImagem={() => {}} emDuasColunas={false} />));
    const apagar = Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label") === "Apagar a tabela")!;
    await act(async () => apagar.click());
    expect(blocosDoEditor(editor.state.doc.toJSON()).some((b) => b.tipo === "tabela")).toBe(false);
  });

  it("sem obras cadastradas (o texto de exemplo), não há “Fonte da obra…”", async () => {
    await montar([tabelaNova(2, 2, "quadro")], { lerReferencias: undefined });
    const janelinha = await abrirPropriedades();
    expect(document.getElementById(janelinha.getAttribute("aria-labelledby") ?? "")?.textContent).toBe("Propriedades do quadro");
    expect(janelinha.textContent).not.toContain("Fonte da obra…");
  });

  it("“Fonte da obra…” abre a janelinha da obra, e o Esc a fecha", async () => {
    await montar([tabelaNova(2, 2)]);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    const propriedades = await abrirPropriedades();
    const fonte = Array.from(propriedades.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Fonte da obra…")!;
    await act(async () => fonte.click());
    const janelinha = document.querySelector('[role="dialog"]');
    const titulo = (d: Element | null) => document.getElementById(d?.getAttribute("aria-labelledby") ?? "")?.textContent;
    expect(titulo(janelinha)).toBe("Fonte da obra");
    expect(janelinha?.textContent).toContain("Silva");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("o “Figura ▾” tem a largura em que cabe “Elaborado pelo próprio autor” com a marca", async () => {
    await montar([figuraNova("img1")]);
    await abrirOMenu();
    // A 264 px, "Primeira linha é o cabeçalho" (até a R27o-3) saía com reticências no menu da tabela (visto no Chrome): o da figura ficou
    // com a mesma largura.
    expect(document.querySelector<HTMLElement>(".ap-menu")!.style.width).toBe(`${LARGURA_DO_MENU}px`);
    expect(LARGURA_DO_MENU).toBeGreaterThanOrEqual(296);
  });

  it("a figura, na janela larga: “Figura ▾”, Trocar…, Largura, Fonte…, adicionar imagem e apagar", async () => {
    const trocar = vi.fn();
    await montar([figuraNova("img1")], { aoEscolherImagem: trocar });
    expect(div.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("Opções da figura");
    expect(visiveis()).toEqual(["Figura", "Trocar…", "Largura", "Fonte…", "Adicionar imagem", "Apagar a figura"]);
    await act(async () => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Trocar…")!.click());
    expect(trocar).toHaveBeenCalled();
    await abrirOMenu();
    expect(itensDoMenu()).toEqual(["Figura", "Gráfico", "Quadro", "Título curto para a lista…", "Elaborado pelo próprio autor"]);
  });

  it("a figura, na janela estreita: só “Figura ▾”, adicionar imagem e apagar; trocar, largura e fonte vão para o menu", async () => {
    janela(1000);
    await montar([figuraNova("img1")]);
    expect(visiveis()).toEqual(["Figura", "Adicionar imagem", "Apagar a figura"]);
    await abrirOMenu();
    const itens = itensDoMenu();
    for (const i of ["Trocar a imagem…", "Tamanho da imagem", "80% do texto", "Fonte da obra…", "Elaborado pelo próprio autor"]) expect(itens, i).toContain(i);
    await escolher("80% do texto");
    expect(blocosDoEditor(editor.state.doc.toJSON())[0]).toMatchObject({ tipo: "figura", largura: 80 });
  });

  describe("a figura com partes (R26b)", () => {
    const comPartes = (n: number): Bloco => ({ ...figuraNova("img1"), imagem: undefined, partes: Array.from({ length: n }, (_, i) => ({ imagem: `img${i}` })), porLinha: 2 }) as unknown as Bloco;
    const botao = (nome: string) => Array.from(div.querySelectorAll("button")).find((b) => (b.getAttribute("aria-label") ?? b.textContent?.trim()) === nome)!;
    const figura = () => blocosDoEditor(editor.state.doc.toJSON())[0] as Figura;
    const partes = () => partesDaFigura(editor.state.doc.child(0), 0);
    const selecionarAImagem = async (i: number) => act(async () => editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, partes()[i].pos))));

    it("a arrumação só aparece com duas imagens ou mais, antes do apagar, também na janela estreita", async () => {
      await montar([comPartes(3)]);
      expect(visiveis().slice(-3)).toEqual(["Adicionar imagem", "Arrumação das imagens", "Apagar a figura"]);
      for (const nome of ["Adicionar imagem", "Arrumação das imagens"]) expect(botao(nome).getAttribute("data-dica")).toBe(nome);
      await act(async () => botao("Arrumação das imagens").click());
      expect(itensDoMenu()).toEqual(["Uma por linha", "Duas por linha", "Três por linha"]);
      expect(item("Duas por linha")!.getAttribute("aria-checked")).toBe("true");
      await escolher("Três por linha");
      expect(figura().porLinha).toBe(3);
      act(() => raiz.unmount());
      raiz = createRoot(div);
      editor.destroy();
      janela(1000);
      await montar([comPartes(3)]);
      expect(visiveis()).toEqual(["Figura", "Adicionar imagem", "Arrumação das imagens", "Apagar a figura"]);
    });

    it("com uma imagem selecionada, trocar e apagar valem só para ela, e as dicas dizem qual", async () => {
      const escolherImagem = vi.fn();
      await montar([comPartes(3)], { aoEscolherImagem: escolherImagem });
      await selecionarAImagem(1);
      expect(botao("Trocar…").getAttribute("data-dica")).toBe("Trocar a imagem (b) por outra do computador");
      await act(async () => botao("Trocar…").click());
      expect(escolherImagem).toHaveBeenCalledWith({ tipo: "parte", pos: partes()[1].pos });
      await act(async () => botao("Adicionar imagem").click());
      expect(escolherImagem).toHaveBeenLastCalledWith({ tipo: "acrescentar", pos: 0 });
      expect(botao("Apagar a imagem (b)").getAttribute("data-dica")).toBe("Apagar a imagem (b)");
      await act(async () => botao("Apagar a imagem (b)").click());
      expect(figura().partes!.map((p) => p.imagem)).toEqual(["img0", "img2"]);
    });

    it("sem uma imagem selecionada, apagar é da figura inteira e o “Trocar…” fica parado, com o motivo", async () => {
      await montar([comPartes(3), { tipo: "paragrafo", trechos: [{ texto: "Fim." }] }]);
      expect(botao("Trocar…").disabled).toBe(true);
      expect(botao("Trocar…").getAttribute("data-dica")).toBe("Clique antes na imagem que quer trocar");
      await act(async () => botao("Apagar a figura").click());
      expect(blocosDoEditor(editor.state.doc.toJSON()).some((b) => b.tipo === "figura")).toBe(false);
    });

    it("com 12 imagens, “Adicionar imagem” fica parado e diz o motivo", async () => {
      await montar([comPartes(12)]);
      const b = botao("Adicionar imagem: Uma figura tem até 12 imagens");
      expect(b.disabled).toBe(true);
      expect(b.getAttribute("data-dica")).toContain("até 12 imagens");
    });

    it("a largura é do conjunto e começa em 100%", async () => {
      janela(1000);
      await montar([comPartes(2)]);
      await abrirOMenu();
      expect(itensDoMenu()).not.toContain("Tamanho da imagem");
      expect(item("100% do texto")!.getAttribute("aria-checked")).toBe("true");
    });
  });

  it("“Ocupar as duas colunas” só aparece no menu quando o modelo tem duas colunas", async () => {
    await montar([figuraNova("img1")]);
    await abrirOMenu();
    expect(itensDoMenu()).not.toContain("Ocupar as duas colunas");
    act(() => raiz.unmount());
    raiz = createRoot(div);
    editor.destroy();
    await montar([figuraNova("img1")], { emDuasColunas: true });
    await abrirOMenu();
    expect(itensDoMenu()).toContain("Ocupar as duas colunas");
  });
});
