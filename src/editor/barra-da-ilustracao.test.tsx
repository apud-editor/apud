// @vitest-environment jsdom
// A barra da figura e da tabela numa linha só (17e-C, item 3): o que se usa ao montar fica à vista, e o que se mexe uma vez só
// (Fio embaixo, Primeira linha é o cabeçalho, Fonte da obra…, Elaborado pelo próprio autor, Apagar) mora no "⋯" do fim.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco, Referencia, Tabela } from "../documento/modelo";
import BarraDaIlustracao from "./BarraDaIlustracao";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { figuraNova, tabelaNova } from "./ilustracoes";
import { TitulosDoTrabalho } from "./titulos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };

describe("a barra da figura e da tabela", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;

  beforeEach(() => {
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
  const nomes = () => Array.from(div.querySelectorAll("button, select, label")).map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim() ?? "");
  const abrirOMais = async () => {
    const mais = div.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!;
    await act(async () => mais.click());
    return mais;
  };
  const item = (rotulo: string) => Array.from(div.querySelectorAll<HTMLElement>('[role^="menuitem"]')).find((e) => e.textContent?.trim() === rotulo);
  const escolher = async (rotulo: string) => {
    const i = item(rotulo);
    expect(i, rotulo).toBeTruthy();
    await act(async () => i!.click());
  };
  const tabelaDoEditor = () => blocosDoEditor(editor.state.doc.toJSON()).find((b): b is Tabela => b.tipo === "tabela")!;

  it("a tabela: à vista o que se usa ao montar; Fio embaixo, cabeçalho, fonte, “elaborado pelo autor” e Apagar só no “⋯”", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(div.querySelector('[role="toolbar"]')?.getAttribute("aria-label")).toBe("Opções da tabela");
    const antes = nomes();
    for (const a of ["Chamar de", "Acrescentar linha", "Apagar linha", "Acrescentar coluna", "Apagar coluna", "Largura", "Juntar células", "Separar célula juntada", "Alinhar à esquerda", "Centralizar", "Alinhar à direita", "Alinhamento do modelo"]) {
      expect(antes.some((n) => n.startsWith(a)), a).toBe(true);
    }
    // Nada do que foi para o "⋯" fica à vista fora do menu.
    for (const fora of ["Fio embaixo", "Primeira linha é o cabeçalho", "Fonte da obra…", "Elaborado pelo próprio autor", "Apagar tabela"]) expect(antes, fora).not.toContain(fora);
    expect(div.querySelector('input[type="checkbox"]')).toBeNull();
    // O menu fechado não está no DOM; aberto, traz os cinco, com o Apagar por último.
    expect(div.querySelector('[role="menu"]')).toBeNull();
    await abrirOMais();
    const itens = Array.from(div.querySelectorAll('[role="menu"] [role^="menuitem"]')).map((e) => e.textContent?.trim());
    expect(itens).toEqual(["Fio embaixo", "Primeira linha é o cabeçalho", "Fonte da obra…", "Elaborado pelo próprio autor", "Apagar tabela"]);
    expect(item("Apagar tabela")?.className).toContain("perigo");
    expect(item("Fio embaixo")?.getAttribute("role")).toBe("menuitemcheckbox");
  });

  it("a barra é uma linha só: os botões de linha e coluna têm o nome e o ícone, e o CSS mostra um dos dois conforme a largura", async () => {
    await montar([tabelaNova(3, 3)]);
    const linha = Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label") === "Acrescentar linha")!;
    expect(linha.querySelector('[data-nivel="2"]')?.textContent).toBe("+ Linha");
    expect(linha.querySelector("svg.so-na-estreita")).not.toBeNull();
    const juntar = Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label") === "Juntar células")!;
    expect(juntar.querySelector('[data-nivel="1"]')?.textContent).toBe("Juntar células");
    // O nome sempre está na dica e no nome acessível, mesmo quando o texto some da tela.
    expect(linha.getAttribute("title")).toMatch(/Acrescenta uma linha/);
  });

  it("“Primeira linha é o cabeçalho” liga e desliga a linha de cabeçalho e mostra a marca no menu", async () => {
    await montar([tabelaNova(3, 3)]);
    const antes = tabelaDoEditor().cabecalho;
    await abrirOMais();
    expect(item("Primeira linha é o cabeçalho")?.getAttribute("aria-checked")).toBe(String(antes > 0));
    await escolher("Primeira linha é o cabeçalho");
    expect(tabelaDoEditor().cabecalho > 0).toBe(!(antes > 0));
    await abrirOMais();
    expect(item("Primeira linha é o cabeçalho")?.getAttribute("aria-checked")).toBe(String(!(antes > 0)));
    // O menu fecha ao escolher.
    await escolher("Primeira linha é o cabeçalho");
    expect(tabelaDoEditor().cabecalho > 0).toBe(antes > 0);
  });

  it("“Elaborado pelo próprio autor” marca a tabela e a marca aparece no menu", async () => {
    await montar([tabelaNova(2, 2)]);
    expect(tabelaDoEditor().fontePropria).toBeFalsy();
    await abrirOMais();
    expect(item("Elaborado pelo próprio autor")?.getAttribute("aria-checked")).toBe("false");
    await escolher("Elaborado pelo próprio autor");
    expect(tabelaDoEditor().fontePropria).toBe(true);
    await abrirOMais();
    expect(item("Elaborado pelo próprio autor")?.getAttribute("aria-checked")).toBe("true");
  });

  it("“Fio embaixo” põe e tira o fio da linha do cursor", async () => {
    await montar([tabelaNova(3, 3)]);
    expect(tabelaDoEditor().fios ?? []).toEqual([]);
    await abrirOMais();
    expect(item("Fio embaixo")?.getAttribute("aria-checked")).toBe("false");
    await escolher("Fio embaixo");
    expect((tabelaDoEditor().fios ?? []).length).toBe(1);
    await abrirOMais();
    expect(item("Fio embaixo")?.getAttribute("aria-checked")).toBe("true");
    await escolher("Fio embaixo");
    expect(tabelaDoEditor().fios ?? []).toEqual([]);
  });

  it("“Apagar tabela” apaga a tabela inteira (o Ctrl+Z traz de volta)", async () => {
    await montar([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }, tabelaNova(2, 2), { tipo: "paragrafo", trechos: [{ texto: "Depois" }] }]);
    pôrOCursorNoBloco(0);
    await act(async () => raiz.render(<BarraDaIlustracao editor={editor} titulos={new TitulosDoTrabalho()} aoEscolherImagem={() => {}} emDuasColunas={false} />));
    await abrirOMais();
    await escolher("Apagar tabela");
    expect(blocosDoEditor(editor.state.doc.toJSON()).some((b) => b.tipo === "tabela")).toBe(false);
  });

  it("o quadro diz “Apagar quadro”, e sem obras cadastradas (o texto de exemplo) não há “Fonte da obra…”", async () => {
    await montar([tabelaNova(2, 2, "quadro")], { lerReferencias: undefined });
    expect(div.querySelector('[role="toolbar"]')?.getAttribute("aria-label")).toBe("Opções do quadro");
    await abrirOMais();
    const itens = Array.from(div.querySelectorAll('[role="menu"] [role^="menuitem"]')).map((e) => e.textContent?.trim());
    expect(itens).toEqual(["Fio embaixo", "Primeira linha é o cabeçalho", "Elaborado pelo próprio autor", "Apagar quadro"]);
  });

  it("“Fonte da obra…” abre a janelinha da obra logo ao lado do “⋯”, e o Esc a fecha", async () => {
    await montar([tabelaNova(2, 2)]);
    expect(div.querySelector('[role="dialog"]')).toBeNull();
    await abrirOMais();
    await escolher("Fonte da obra…");
    const janelinha = div.querySelector('[role="dialog"]');
    expect(janelinha?.getAttribute("aria-label")).toBe("Fonte da obra");
    expect(janelinha?.textContent).toContain("Silva");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(div.querySelector('[role="dialog"]')).toBeNull();
  });

  it("a figura: Trocar imagem, Chamar de e Largura à vista; fonte, “elaborado pelo autor” e Apagar no “⋯”", async () => {
    const trocar = vi.fn();
    await montar([figuraNova("img1")], { aoEscolherImagem: trocar });
    expect(div.querySelector('[role="toolbar"]')?.getAttribute("aria-label")).toBe("Opções da figura");
    const antes = nomes();
    for (const a of ["Trocar imagem", "Chamar de", "Largura"]) expect(antes.some((n) => n.startsWith(a)), a).toBe(true);
    for (const fora of ["Fonte da obra…", "Elaborado pelo próprio autor", "Apagar figura"]) expect(antes, fora).not.toContain(fora);
    await abrirOMais();
    expect(Array.from(div.querySelectorAll('[role="menu"] [role^="menuitem"]')).map((e) => e.textContent?.trim())).toEqual(["Fonte da obra…", "Elaborado pelo próprio autor", "Apagar figura"]);
  });

  it("“Ocupar as duas colunas” só aparece no menu quando o modelo tem duas colunas", async () => {
    await montar([figuraNova("img1")], { emDuasColunas: true });
    await abrirOMais();
    expect(Array.from(div.querySelectorAll('[role="menu"] [role^="menuitem"]')).map((e) => e.textContent?.trim())).toContain("Ocupar as duas colunas");
  });
});
