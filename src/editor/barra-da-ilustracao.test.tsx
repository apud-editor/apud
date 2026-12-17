// @vitest-environment jsdom
// A barra da figura e da tabela (R6c, M-13 e M-14): mora na barra de ferramentas, no lugar do Inserir. Na tabela, o
// "Tabela ▾" e oito à vista (linha e coluna, juntar e separar, "Larguras…" e apagar), cada um com o nome para o mouse e para
// o leitor de tela; na janela estreita (abaixo de 1360 px), o que sai da barra vai para o "Tabela ▾" (ficha, seção 6). O que
// se mexe uma vez só (alinhar, fio, cabeçalho, fonte, "elaborado pelo próprio autor") mora no "Tabela ▾".

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco, Referencia, Tabela } from "../documento/modelo";
import BarraDaIlustracao, { LARGURA_DO_MENU } from "./BarraDaIlustracao";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { figuraNova, tabelaNova } from "./ilustracoes";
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
    expect(oito[6]).toBe("Larguras…");
    expect(oito[7]).toBe("Apagar a tabela");
    // Os ícones têm o nome para o mouse (a dica) e para o leitor de tela (aria-label).
    for (const b of botoes.slice(1, 7)) {
      expect(b.querySelector("svg")).not.toBeNull();
      expect(b.getAttribute("title")).toBe(b.getAttribute("aria-label"));
    }
    // Sem seleção de células, juntar e separar ficam apagados e dizem por quê.
    expect(botoes[5].disabled).toBe(true);
    expect(botoes[5].getAttribute("aria-label")).toMatch(/^Juntar células: /);
    // Nada de caixas de marcar na barra: o que liga e desliga mora no menu.
    expect(div.querySelector('input[type="checkbox"]')).toBeNull();
  });

  it("o “Tabela ▾” na janela larga: Tabela · Quadro, alinhar, fio, cabeçalho e a fonte", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    await abrirOMenu();
    expect(itensDoMenu()).toEqual(["Tabela", "Quadro", "À esquerda", "Ao centro", "À direita", "Como o modelo", "Fio embaixo", "Primeira linha é o cabeçalho", "Fonte da obra…", "Elaborado pelo próprio autor"]);
    expect(item("Tabela")?.getAttribute("aria-checked")).toBe("true");
    expect(item("Fio embaixo")?.getAttribute("role")).toBe("menuitemcheckbox");
    // A 264 px, "Primeira linha é o cabeçalho" saía com reticências (visto no Chrome): o menu tem a largura dela.
    expect(document.querySelector<HTMLElement>(".ap-menu")!.style.width).toBe(`${LARGURA_DO_MENU}px`);
    expect(LARGURA_DO_MENU).toBeGreaterThanOrEqual(296);
  });

  it("na janela estreita (1000 px), a barra fica com “Tabela ▾”, linha, coluna e apagar; o resto vai para o “Tabela ▾”", async () => {
    janela(1000);
    await montar([tabelaNova(3, 3)]);
    expect(visiveis()).toEqual(["Tabela", "Linha abaixo", "Coluna à direita", "Apagar a tabela"]);
    await abrirOMenu();
    const itens = itensDoMenu();
    for (const saiu of ["Tirar a linha", "Tirar a coluna", "Juntar células", "Separar células", "Larguras das colunas…"]) expect(itens, saiu).toContain(saiu);
    // Juntar sem seleção: apagado no menu, com o motivo na dica.
    expect(item("Juntar células")?.getAttribute("aria-disabled")).toBe("true");
    expect(item("Juntar células")?.getAttribute("title")).toBeTruthy();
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

  it("“Primeira linha é o cabeçalho” liga e desliga a linha de cabeçalho e mostra a marca no menu", async () => {
    await montar([tabelaNova(3, 3)]);
    const antes = tabelaDoEditor().cabecalho;
    await abrirOMenu();
    expect(item("Primeira linha é o cabeçalho")?.getAttribute("aria-checked")).toBe(String(antes > 0));
    await escolher("Primeira linha é o cabeçalho");
    expect(tabelaDoEditor().cabecalho > 0).toBe(!(antes > 0));
    await abrirOMenu();
    expect(item("Primeira linha é o cabeçalho")?.getAttribute("aria-checked")).toBe(String(!(antes > 0)));
    await escolher("Primeira linha é o cabeçalho");
    expect(tabelaDoEditor().cabecalho > 0).toBe(antes > 0);
  });

  it("“Elaborado pelo próprio autor” marca a tabela e a marca aparece no menu", async () => {
    await montar([tabelaNova(2, 2)]);
    expect(tabelaDoEditor().fontePropria).toBeFalsy();
    await abrirOMenu();
    expect(item("Elaborado pelo próprio autor")?.getAttribute("aria-checked")).toBe("false");
    await escolher("Elaborado pelo próprio autor");
    expect(tabelaDoEditor().fontePropria).toBe(true);
    await abrirOMenu();
    expect(item("Elaborado pelo próprio autor")?.getAttribute("aria-checked")).toBe("true");
  });

  it("“Fio embaixo” põe e tira o fio da linha do cursor", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(tabelaDoEditor().fios ?? []).toEqual([]);
    await abrirOMenu();
    expect(item("Fio embaixo")?.getAttribute("aria-checked")).toBe("false");
    await escolher("Fio embaixo");
    expect((tabelaDoEditor().fios ?? []).length).toBe(1);
    await abrirOMenu();
    expect(item("Fio embaixo")?.getAttribute("aria-checked")).toBe("true");
    await escolher("Fio embaixo");
    expect(tabelaDoEditor().fios ?? []).toEqual([]);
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
    await abrirOMenu();
    expect(itensDoMenu()).not.toContain("Fonte da obra…");
  });

  it("“Fonte da obra…” abre a janelinha da obra, e o Esc a fecha", async () => {
    await montar([tabelaNova(2, 2)]);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await abrirOMenu();
    await escolher("Fonte da obra…");
    const janelinha = document.querySelector('[role="dialog"]');
    const titulo = (d: Element | null) => document.getElementById(d?.getAttribute("aria-labelledby") ?? "")?.textContent;
    expect(titulo(janelinha)).toBe("Fonte da obra");
    expect(janelinha?.textContent).toContain("Silva");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("“Larguras…” abre a janelinha das larguras das colunas", async () => {
    await montar([tabelaNova(2, 2)]);
    const larguras = Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Larguras…")!;
    expect(larguras.getAttribute("aria-haspopup")).toBe("dialog");
    await act(async () => larguras.click());
    const janelinha = document.querySelector('[role="dialog"]');
    expect(document.getElementById(janelinha?.getAttribute("aria-labelledby") ?? "")?.textContent).toBe("Larguras das colunas");
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Esta coluna");
  });

  it("a figura, na janela larga: “Figura ▾”, Trocar…, Largura, Fonte… e apagar", async () => {
    const trocar = vi.fn();
    await montar([figuraNova("img1")], { aoEscolherImagem: trocar });
    expect(div.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("Opções da figura");
    expect(visiveis()).toEqual(["Figura", "Trocar…", "Largura", "Fonte…", "Apagar a figura"]);
    await act(async () => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Trocar…")!.click());
    expect(trocar).toHaveBeenCalled();
    await abrirOMenu();
    expect(itensDoMenu()).toEqual(["Figura", "Gráfico", "Quadro", "Elaborado pelo próprio autor"]);
  });

  it("a figura, na janela estreita: só “Figura ▾” e apagar; trocar, largura e fonte vão para o menu", async () => {
    janela(1000);
    await montar([figuraNova("img1")]);
    expect(visiveis()).toEqual(["Figura", "Apagar a figura"]);
    await abrirOMenu();
    const itens = itensDoMenu();
    for (const i of ["Trocar a imagem…", "Tamanho da imagem", "80% do texto", "Fonte da obra…", "Elaborado pelo próprio autor"]) expect(itens, i).toContain(i);
    await escolher("80% do texto");
    expect(blocosDoEditor(editor.state.doc.toJSON())[0]).toMatchObject({ tipo: "figura", largura: 80 });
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
