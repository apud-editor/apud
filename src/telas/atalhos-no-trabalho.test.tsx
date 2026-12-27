// @vitest-environment jsdom
// R24: os atalhos com a tela do trabalho inteira, e não um por um: cada tecla faz uma coisa só, com o foco onde ele estiver.

import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { act } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Bloco } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";

const m = montagem();
const medidas = { caixas: Range.prototype.getClientRects, caixa: Range.prototype.getBoundingClientRect };
beforeAll(() => {
  // O jsdom não mede o texto.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
  return () => {
    Range.prototype.getClientRects = medidas.caixas;
    Range.prototype.getBoundingClientRect = medidas.caixa;
  };
});
beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});
afterEach(() => localStorage.clear());

const calma = (ms = 20) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const doTexto = () => (document.body.querySelector(".ProseMirror:not(.an-texto)") as unknown as { editor: Editor }).editor;
const daColuna = () => (document.body.querySelector(".an-coluna .an-texto") as unknown as { editor: Editor }).editor;
const janela = () => document.body.querySelector('[role="dialog"]');
const codigo = (key: string) => (/^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : ({ ",": "Comma" }[key] ?? key));
const tecla = async (key: string, mais: KeyboardEventInit = {}, alvo: Element = document.activeElement ?? document.body) => {
  await act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key, code: codigo(key), bubbles: true, cancelable: true, ...mais })));
  await calma();
};
const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });

async function abrir() {
  const { exemploDeProva, guardadoDoExemplo } = await import("../anotacoes/tela/exemplo-de-prova");
  const e = exemploDeProva();
  const { arquivo, trabalho } = e.trabalhos.artigo;
  trabalho.documento.blocos = [p("A praça organiza a praça."), p("O fim da praça.")];
  for (const [chave, valor] of Object.entries(guardadoDoExemplo(e))) localStorage.setItem(chave, valor);
  const { ligarAsAnotacoes } = await import("../anotacoes/guardada");
  const { bibliotecaDaPessoa } = await import("../biblioteca/guardada");
  const { default: TelaDoTrabalho } = await import("./TelaDoTrabalho");
  await bibliotecaDaPessoa.carregar();
  ligarAsAnotacoes();
  await m.desenhar(<TelaDoTrabalho arquivo={arquivo} trabalho={trabalho} aoVoltar={() => {}} aoAbrirOutro={() => {}} temaEscolhido="claro" aoEscolherTema={() => {}} />);
  await calma(30);
  return e;
}
const selecionar = (ed: Editor, de: number, ate = de) =>
  act(async () => {
    ed.view.dispatch(ed.state.tr.setSelection(TextSelection.create(ed.state.doc, de, ate)));
    ed.view.focus();
  });

describe("os atalhos no trabalho aberto", () => {
  it("Ctrl+N com uma palavra selecionada põe em negrito, e nenhuma janela abre", async () => {
    await abrir();
    await selecionar(doTexto(), 3, 8);
    await tecla("n", { ctrlKey: true });
    expect(janela()).toBeNull();
    expect(JSON.stringify(doTexto().getJSON())).toContain('"marks":[{"type":"bold"}],"text":"praça"');
    await tecla("n", { ctrlKey: true }, document.body);
    expect(janela()).toBeNull();
  });

  it("Ctrl+N na coluna Anotações é o negrito da anotação, e o texto do trabalho não muda", async () => {
    await abrir();
    await selecionar(doTexto(), 3);
    await tecla("a", { altKey: true });
    const antes = JSON.stringify(doTexto().getJSON());
    let de = -1;
    daColuna().state.doc.descendants((no, pos) => void (de < 0 && no.isText && (de = pos)));
    await selecionar(daColuna(), de, de + 3);
    await tecla("n", { ctrlKey: true });
    expect(daColuna().isActive("negrito")).toBe(true);
    expect(JSON.stringify(doTexto().getJSON())).toBe(antes);
    expect(janela()).toBeNull();
  });

  it.each<[string, string, KeyboardEventInit, string]>([
    ["Ctrl+O", "o", { ctrlKey: true }, "Novo trabalho"],
    ["Ctrl+P", "p", { ctrlKey: true }, "Exportar"],
    ["Alt+X", "x", { altKey: true }, "Exportar"],
    ["Alt+,", ",", { altKey: true }, "Preferências"],
    ["Ctrl+,", ",", { ctrlKey: true }, "Configurações do trabalho"],
  ])("%s abre a sua janela, e só ela", async (_atalho, key, mais, nome) => {
    await abrir();
    await selecionar(doTexto(), 3);
    await tecla(key, mais);
    await calma(60);
    const abertas = Array.from(document.body.querySelectorAll('[aria-modal="true"]'));
    expect(abertas).toHaveLength(1);
    expect(abertas[0].textContent).toContain(nome);
  });

  it("Ctrl+Shift+, , vizinho do subscrito, não abre nada", async () => {
    await abrir();
    await selecionar(doTexto(), 3);
    await tecla(",", { ctrlKey: true, shiftKey: true });
    expect(janela()).toBeNull();
  });

  it("Ctrl+F vale também com o foco no cabeçalho; F3 e Ctrl+G andam entre as achadas, com o cursor no texto", async () => {
    await abrir();
    const doCabecalho = Array.from(document.body.querySelectorAll<HTMLElement>("button")).find((b) => !b.closest(".area"))!;
    doCabecalho.focus();
    await tecla("f", { ctrlKey: true });
    const campo = () => document.body.querySelector<HTMLInputElement>('input[aria-label="Localizar no texto"]')!;
    expect(document.activeElement).toBe(campo());
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo(), "praça");
      campo().dispatchEvent(new Event("input", { bubbles: true }));
    });
    await calma(200);
    const conta = () => document.body.querySelector(".localizar__conta")!.textContent;
    expect(conta()).toBe("1 de 3");
    await selecionar(doTexto(), 3);
    await tecla("F3");
    expect(conta()).toBe("2 de 3");
    await tecla("g", { ctrlKey: true });
    expect(conta()).toBe("3 de 3");
    await tecla("F3", { shiftKey: true });
    await tecla("g", { ctrlKey: true, shiftKey: true });
    expect(conta()).toBe("1 de 3");
    expect(doTexto().view.hasFocus()).toBe(true);
  });

  it("Ctrl+F com o cursor na nota de rodapé não tira o foco dela, nem para a busca de uma coluna aberta", async () => {
    const { ligarABuscaDaTela } = await import("./busca-da-tela");
    const desligar = ligarABuscaDaTela();
    await abrir();
    await selecionar(doTexto(), 3);
    await tecla("r", { altKey: true });
    expect(document.body.querySelector(".ap-busca input")).not.toBeNull();
    await selecionar(doTexto(), 3);
    await tecla("n", { altKey: true });
    await calma(60);
    const naNota = document.activeElement!;
    expect(naNota.closest('[role="dialog"]')).not.toBeNull();
    await tecla("f", { ctrlKey: true });
    expect(document.activeElement).toBe(naNota);
    expect(document.body.querySelector(".localizar")).toBeNull();
    desligar();
  });

  it("F3 com o Localizar fechado o abre", async () => {
    await abrir();
    await selecionar(doTexto(), 3);
    await tecla("F3");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Localizar no texto");
  });

  it("no modo foco, o primeiro Esc fecha a citação aberta, e só o segundo sai do modo", async () => {
    await abrir();
    const { lerExibicao } = await import("./exibicao");
    const { citacaoAberta } = await import("../editor/citacao-aberta");
    await selecionar(doTexto(), 3);
    await act(async () => {
      for (const letra of "@ieu") {
        const ed = doTexto();
        const { from, to } = ed.state.selection;
        if (!ed.view.someProp("handleTextInput", (f) => f(ed.view, from, to, letra, () => ed.state.tr.insertText(letra)))) ed.view.dispatch(ed.state.tr.insertText(letra));
      }
    });
    await calma();
    await tecla("m", { altKey: true });
    expect(lerExibicao().modoFoco).toBe(true);
    await tecla("Enter");
    expect(citacaoAberta(doTexto().state)).toBeTruthy();
    await tecla("Escape");
    expect(citacaoAberta(doTexto().state)).toBeFalsy();
    expect(lerExibicao().modoFoco).toBe(true);
    await tecla("Escape");
    expect(lerExibicao().modoFoco).toBe(false);
  });
});
