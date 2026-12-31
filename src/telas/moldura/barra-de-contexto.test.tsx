// @vitest-environment jsdom
// R6c: a barra de contexto mora dentro da barra de ferramentas (M-14), e a barra acompanha o cursor na Abertura (M-10).
//  - Com o cursor no texto comum, os botões de inserir; numa tabela, figura, página em branco ou índice, a barra de contexto
//    toma o lugar deles, e o "Ver elementos" fica só com o ícone (para caber).
//  - Na Abertura, nem inserir nem contexto: o campo do tipo diz o elemento ("Capa"), e o Ctrl+Z da barra é o da Abertura.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorDosBlocos } from "../../documento/tiptap";
import type { Bloco } from "../../documento/modelo";
import { ControleDaBarra, extensoesDoApud } from "../../editor/extensoes";
import { extensoesDoTitulo } from "../../editor/CampoDoTitulo";
import { focoNaAbertura } from "../../editor/foco-na-abertura";
import { tabelaNova } from "../../editor/ilustracoes";
import { TitulosDoTrabalho } from "../../editor/titulos";
import BarraDeFerramentas from "./BarraDeFerramentas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a barra de contexto na barra de ferramentas", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;
  const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Texto comum" }] }, tabelaNova(2, 2)];

  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1400 });
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  });
  afterEach(() => {
    act(() => focoNaAbertura.pôr(null));
    act(() => raiz.unmount());
    editor.destroy();
    div.remove();
  });

  const desenhar = async () =>
    act(async () =>
      raiz.render(
        <BarraDeFerramentas
          editor={editor as never}
          aoInserir={() => {}}
          aoInserirDaLista={() => {}}
          titulos={new TitulosDoTrabalho()}
          verElementos={false}
          aoAlternarVerElementos={() => {}}
          contexto={<span data-testid="contexto">Opções da tabela</span>}
        />,
      ),
    );
  const cursorEm = (pos: number) => act(() => void editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(pos)))));
  /** Onde fica a primeira célula da tabela. */
  const naTabela = () => {
    let achada = 0;
    editor.state.doc.descendants((no, pos) => {
      if (!achada && (no.type.name === "tableCell" || no.type.name === "tableHeader")) achada = pos + 2;
      return !achada;
    });
    return achada;
  };
  const nomes = () => Array.from(div.querySelectorAll("button")).map((b) => b.getAttribute("aria-label") ?? b.textContent?.trim());

  it("a barra de ferramentas fica numa área com nome (R8a, linha 19)", async () => {
    await desenhar();
    const area = div.querySelector(".md-regiao");
    expect(area?.tagName).toBe("SECTION");
    expect(area?.getAttribute("aria-label")).toBe("Barra de ferramentas");
    expect(area?.querySelector(".md-barra")).not.toBeNull();
  });

  it("no texto comum, os botões de inserir e o “Ver elementos” com o nome", async () => {
    cursorEm(2);
    await desenhar();
    expect(div.querySelector('[data-testid="contexto"]')).toBeNull();
    expect(nomes()).toContain("Tabela (dá para colar da planilha)");
    expect(nomes()).toContain("Inserir");
    expect(nomes()).toContain("Ver elementos");
  });

  it("numa tabela, a barra de contexto toma o lugar dos botões de inserir, e o “Ver elementos” fica só com o ícone", async () => {
    cursorEm(2);
    await desenhar();
    cursorEm(naTabela());
    await desenhar();
    expect(div.querySelector('[data-testid="contexto"]')).not.toBeNull();
    expect(nomes()).not.toContain("Tabela (dá para colar da planilha)");
    expect(nomes()).not.toContain("Inserir");
    expect(nomes().some((n) => n?.startsWith("Ver elementos ("))).toBe(true);
    // A barra de contexto fica dentro da barra de ferramentas, e não flutua sobre o texto.
    expect(div.querySelector('.md-barra [data-testid="contexto"]')).not.toBeNull();
  });

  it("numa tabela, o “Tabela ▾” toma o lugar do campo do tipo, as listas saem e o alinhamento é o das células", async () => {
    const desenharComTipo = async () =>
      act(async () =>
        raiz.render(
          <BarraDeFerramentas
            editor={editor as never}
            aoInserir={() => {}}
            aoInserirDaLista={() => {}}
            titulos={new TitulosDoTrabalho()}
            verElementos={false}
            aoAlternarVerElementos={() => {}}
            contexto={<span data-testid="contexto">Opções da tabela</span>}
            contextoNoTipo={<span data-testid="no-tipo">Tabela ▾</span>}
          />,
        ),
      );
    cursorEm(2);
    await desenharComTipo();
    // No texto comum: o campo do tipo, as listas e o alinhamento do parágrafo.
    expect(div.querySelector('[data-testid="no-tipo"]')).toBeNull();
    expect(nomes()).toContain("Lista");
    expect(nomes()).not.toContain("Alinhar o texto das células");
    cursorEm(naTabela());
    await desenharComTipo();
    expect(div.querySelector('[data-testid="no-tipo"]')).not.toBeNull();
    expect(nomes()).not.toContain("Lista");
    expect(nomes()).not.toContain("Lista em sequência");
    // O sobrescrito fica à vista (sobra lugar sem as listas).
    expect(nomes()).toContain("Sobrescrito (Ctrl+.)");
    const alinhar = Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label") === "Alinhar o texto das células")!;
    expect(alinhar.getAttribute("aria-haspopup")).toBe("menu");
    await act(async () => alinhar.click());
    const item = (r: string) => Array.from(document.querySelectorAll<HTMLElement>('[role="menu"] [role^="menuitem"]')).find((e) => e.textContent?.trim() === r)!;
    expect(item("Como o modelo").getAttribute("aria-checked")).toBe("true");
    await act(async () => item("Ao centro").click());
    let alinhamento: unknown = null;
    editor.state.doc.descendants((no) => {
      if (alinhamento === null && (no.type.name === "tableCell" || no.type.name === "tableHeader")) alinhamento = no.attrs.alinhamento;
      return alinhamento === null;
    });
    expect(alinhamento).toBe("centralizado");
  });

  it.each([1400, 1200, 1010])("a %i px, o “Tabela ▾” ocupa a largura do campo do tipo: nada depois dele sai do lugar (R18b)", async (janela) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: janela });
    const larguras = async () => {
      await act(async () =>
        raiz.render(
          <BarraDeFerramentas key={janela} editor={editor as never} aoInserir={() => {}} aoInserirDaLista={() => {}} titulos={new TitulosDoTrabalho()} verElementos={false} aoAlternarVerElementos={() => {}} contexto={<span />} contextoNoTipo={<span data-testid="no-tipo">Tabela ▾</span>} />,
        ),
      );
      return Array.from(div.querySelectorAll<HTMLElement>(".md-barra__campo")).map((c) => c.style.width);
    };
    cursorEm(2);
    const fora = await larguras();
    cursorEm(naTabela());
    const dentro = await larguras();
    expect(div.querySelector('.md-barra__campo > [data-testid="no-tipo"]')).not.toBeNull();
    expect(fora).toHaveLength(4);
    expect(dentro).toEqual(fora);
  });

  it("na Abertura, nem inserir nem contexto: o campo do tipo diz o elemento, e o Desfazer é o da Abertura", async () => {
    cursorEm(naTabela());
    await desenhar();
    const desfazer = vi.fn();
    const refazer = vi.fn();
    await act(async () => focoNaAbertura.pôr({ nome: "Capa", campo: null, desfazer, refazer, podeDesfazer: true, podeRefazer: true }));
    expect(div.querySelector('[data-testid="contexto"]')).toBeNull();
    expect(nomes()).not.toContain("Inserir");
    const tipo = div.querySelector<HTMLInputElement>('input[aria-label="Tipo do bloco"]')!;
    expect(tipo.value).toBe("Capa");
    expect(tipo.disabled).toBe(true);
    // Sem campo de texto no foco, o negrito fica apagado; a lista não existe na Abertura.
    const botao = (nome: string) => Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label")?.startsWith(nome))!;
    expect(botao("Negrito").disabled).toBe(true);
    expect(botao("Lista").disabled).toBe(true);
    await act(async () => botao("Desfazer").click());
    await act(async () => botao("Refazer").click());
    expect(desfazer).toHaveBeenCalledTimes(1);
    expect(refazer).toHaveBeenCalledTimes(1);
    // R14b: sem passo no histórico da Abertura, os dois ficam apagados.
    await act(async () => focoNaAbertura.passos(false, false));
    expect(botao("Desfazer").disabled).toBe(true);
    expect(botao("Refazer").disabled).toBe(true);
    await act(async () => focoNaAbertura.passos(true, false));
    expect(botao("Desfazer").disabled).toBe(false);
    expect(botao("Refazer").disabled).toBe(true);
    // O foco volta ao texto: a barra volta a ser a do texto.
    await act(async () => focoNaAbertura.pôr(null));
    expect(div.querySelector('[data-testid="contexto"]')).not.toBeNull();
  });

  it("com o cursor num campo da Abertura, o negrito acende na hora (antes da primeira tecla) e vale no campo", async () => {
    cursorEm(2);
    await desenhar();
    const campo = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: "<p>Dedicatória</p>" });
    try {
      await act(async () => focoNaAbertura.pôr({ nome: "Dedicatória", campo, desfazer: () => {}, refazer: () => {}, podeDesfazer: false, podeRefazer: false }));
      const negrito = Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label")?.startsWith("Negrito"))!;
      expect(negrito.disabled).toBe(false);
      await act(async () => void campo.commands.selectAll());
      await act(async () => negrito.click());
      expect(campo.getHTML()).toContain("<strong>Dedicatória</strong>");
      expect(negrito.getAttribute("aria-pressed") ?? negrito.className).toMatch(/true|ligado/);
    } finally {
      campo.destroy();
    }
  });

  it("no campo de um título (R27e-3), o itálico e os índices valem, e o que ele não aceita fica apagado; fechado o campo, tudo", async () => {
    cursorEm(2);
    await desenhar();
    const campo = new Editor({ element: document.createElement("div"), extensions: extensoesDoTitulo(""), content: "<p>Título</p>" });
    const botao = (nome: string) => Array.from(div.querySelectorAll("button")).find((b) => b.getAttribute("aria-label")?.startsWith(nome))!;
    const apagados = () => ["Negrito", "Itálico", "Sublinhado", "Sobrescrito", "Subscrito", "Código"].filter((n) => botao(n).disabled);
    const foco = { nome: "Capa", campo, desfazer: () => {}, refazer: () => {}, podeRefazer: false };
    await act(async () => focoNaAbertura.pôr({ ...foco, podeDesfazer: false }));
    expect(apagados()).toEqual(["Negrito", "Sublinhado", "Código"]);
    // O campo da folha se desmonta ao guardar, e a barra ainda o tem.
    campo.destroy();
    await act(async () => focoNaAbertura.pôr({ ...foco, podeDesfazer: true }));
    expect(apagados()).toHaveLength(6);
  });
});
