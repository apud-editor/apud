// @vitest-environment jsdom
// Citar pelo "@" (R6i): a obra da biblioteca entra no trabalho ao ser citada, a citação fica aberta, com a dica das teclas embaixo
// (R14g), a "Nova obra" é um formulário curto, e o cartão da citação também vem pelo teclado (M-74).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import type { Referencia } from "../documento/modelo";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { ESPERA_DO_CARTAO_MS } from "./cartao-da-citacao";
import { CitacoesNoTexto } from "./citacoes";
import Editor from "./Editor";
import JanelinhaDaObraNova, { obraDoFormularioCurto } from "./JanelinhaDaObraNova";
import { montagem } from "../pecas/montar-no-teste";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const livro = (id: string, sobrenome: string, titulo: string, ano = 2019): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano } }) as Referencia;
const obras = [livro("silva", "Silva", "Um livro de Silva"), livro("santos", "Santos", "Outro livro", 2021)];
const daBiblioteca = { codigo: "b1", revisao: 1, obra: livro("pavan", "Pavan", "Redes de cuidado", 2025) } as unknown as ObraDaBiblioteca;
const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "" }] }] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("citar pelo @ (R6i)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let observador: MutationObserver;
  const quadro = globalThis.requestAnimationFrame;
  const guardados = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect, rolar: window.scrollBy };
  beforeEach(() => {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
    const retangulo = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
    window.scrollBy = () => {};
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    observador = new MutationObserver(() => div.querySelector(".ProseMirror")?.setAttribute("tabindex", "0"));
    observador.observe(div, { childList: true, subtree: true });
  });
  afterEach(() => {
    observador.disconnect();
    globalThis.requestAnimationFrame = quadro;
    Range.prototype.getClientRects = guardados.range;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getBoundingClientRect = guardados.medida;
    window.scrollBy = guardados.rolar;
    act(() => raiz.unmount());
    div.remove();
  });

  async function abrirOTexto(props: Partial<React.ComponentProps<typeof Editor>> = {}) {
    await act(async () => raiz.render(<Editor inicial={inicial} lerReferencias={() => obras} {...props} />));
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await espera(20);
    });
    return { texto, editor: (texto as unknown as { editor: EditorTipTap }).editor };
  }
  const digitar = (editor: EditorTipTap, t: string) =>
    act(async () => {
      editor.view.dispatch(editor.state.tr.insertText(t));
      await espera(30);
    });
  const apertar = (alvo: Element, tecla: string) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key: tecla, code: tecla, bubbles: true, cancelable: true })));
  const citacoesNoTexto = (editor: EditorTipTap) => {
    const achadas: unknown[] = [];
    editor.state.doc.descendants((n) => void (n.type.name === "citacao" && achadas.push(n.attrs.dados)));
    return achadas as { obras?: { referencia: string }[] }[];
  };

  it("escolher uma obra só da biblioteca a traz para o trabalho e a cita", async () => {
    const aoTrazerObras = vi.fn();
    const { texto, editor } = await abrirOTexto({ lerBiblioteca: () => [daBiblioteca], aoTrazerObras });
    await digitar(editor, "@pav");
    const linhas = Array.from(document.body.querySelectorAll<HTMLElement>("[role=listbox].ap-menu__lista [role=option]"));
    expect(linhas.some((l) => l.textContent?.includes("Pavan"))).toBe(true);
    await apertar(texto, "Enter");
    await act(async () => void (await espera(30)));
    expect(aoTrazerObras).toHaveBeenCalledTimes(1);
    expect(aoTrazerObras.mock.calls[0][0][0].titulo).toBe("Redes de cuidado");
    const c = citacoesNoTexto(editor);
    expect(c).toHaveLength(1);
    expect(c[0].obras?.[0].referencia).toBe(aoTrazerObras.mock.calls[0][0][0].id);
  });

  const dica = () => document.body.querySelector<HTMLElement>(".citar-dica--aberta");
  const anuncio = () => Array.from(document.body.querySelectorAll('.ap-so-leitor[role="status"]')).map((e) => e.textContent).join("");
  const citar = async (texto: Element, editor: EditorTipTap, busca = "@silva", shiftKey = false) => {
    await digitar(editor, busca);
    await act(async () => void texto.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", shiftKey, bubbles: true, cancelable: true })));
    await act(async () => void (await espera(30)));
  };

  it("depois de citar, a citação fica aberta e a dica diz as três teclas até ela fechar (R14g)", async () => {
    const { texto, editor } = await abrirOTexto();
    await citar(texto, editor);
    expect(dica()?.textContent).toBe(", 15 página; outra obraEspaço termina");
    expect(anuncio()).toBe("Citação aberta. Vírgula e o número: página. Ponto e vírgula: outra obra. Espaço: termina.");
    await digitar(editor, ", 1");
    expect(dica()).not.toBeNull();
    await digitar(editor, " ");
    expect(dica()).toBeNull();
    expect(anuncio()).toBe("");
  });

  it("o leitor de tela ouve a citação aberta uma vez, e não a cada tecla", async () => {
    const { texto, editor } = await abrirOTexto();
    await citar(texto, editor);
    const lugar = document.body.querySelector('.ap-so-leitor[role="status"]')!;
    const mudou = vi.fn();
    const olho = new MutationObserver(mudou);
    olho.observe(lugar, { childList: true, characterData: true, subtree: true });
    await digitar(editor, ", 15");
    await digitar(editor, ";");
    await act(async () => void (await espera(30)));
    olho.disconnect();
    expect(mudou).not.toHaveBeenCalled();
  });

  it("clicar em “outra obra” faz o mesmo que o “;”: a lista abre, sem a obra que já está na citação", async () => {
    const { texto, editor } = await abrirOTexto();
    await citar(texto, editor);
    await act(async () => void dica()!.querySelector("button")!.click());
    await act(async () => void (await espera(30)));
    const linhas = Array.from(document.body.querySelectorAll("[role=listbox].ap-menu__lista [role=option]")).map((l) => l.textContent);
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toContain("Santos");
    expect(dica()).toBeNull();
    await apertar(texto, "Enter");
    await act(async () => void (await espera(30)));
    expect(citacoesNoTexto(editor)[0].obras?.map((o) => o.referencia)).toEqual(["silva", "santos"]);
    // A citação continua aberta; sem mais nenhuma obra para juntar, a dica não fala do ";".
    expect(dica()?.textContent).toBe(", 15 páginaEspaço termina");
  });

  it.each([
    ["a citação aberta", "@silva", ""],
    ["a citação aberta com a lista do “;” à mostra", "@silva", ";san"],
    ["a lista do “@” à mostra", "@sil", null],
  ])("na nota de rodapé, a dica fica por cima da janelinha, e o Esc com %s fecha só isso: a nota e o cursor nela continuam", async (_, busca, depois) => {
    const { texto } = await abrirOTexto();
    await act(async () => void texto.dispatchEvent(new KeyboardEvent("keydown", { key: "n", code: "KeyN", altKey: true, bubbles: true, cancelable: true })));
    await act(async () => void (await espera(30)));
    const campo = document.body.querySelector<HTMLElement>(".campo-da-nota")!;
    campo.setAttribute("tabindex", "0");
    const daNota = (campo as unknown as { editor: EditorTipTap }).editor;
    await act(async () => campo.focus());
    if (depois === null) await digitar(daNota, busca);
    else {
      await citar(campo, daNota, busca);
      expect(dica()!.parentElement).toBe(document.body);
      expect(dica()!.hasAttribute("data-na-nota")).toBe(true);
      if (depois) await digitar(daNota, depois);
    }
    await apertar(campo, "Escape");
    await act(async () => void (await espera(30)));
    expect(document.body.contains(campo)).toBe(true);
    expect(document.activeElement).toBe(campo);
    expect(dica()).toBeNull();
    expect(document.body.querySelector("[role=listbox].ap-menu__lista [role=option]")).toBeNull();
  });

  it("com uma obra só no trabalho, e com o autor na frase, a dica não mostra o “;”", async () => {
    const { texto, editor } = await abrirOTexto({ lerReferencias: () => [obras[0]] });
    await citar(texto, editor);
    expect(dica()?.textContent).toBe(", 15 páginaEspaço termina");
    await digitar(editor, " ");
    act(() => raiz.unmount());
    raiz = createRoot(div);
    const outro = await abrirOTexto();
    await citar(outro.texto, outro.editor, "@silva", true);
    expect(dica()?.textContent).toBe(", 15 páginaEspaço termina");
  });

  it("o cartão da citação aparece também quando se chega nela pelo teclado (M-74), e não vem com o clique", async () => {
    class Dizendo extends CitacoesNoTexto {
      override textoDe() {
        return { pedacos: [{ texto: "(Silva, 2019)" }], obras: ["silva"], avisos: [] } as unknown as ReturnType<CitacoesNoTexto["textoDe"]>;
      }
    }
    const citacoes = new Dizendo((async () => ({ citacoes: [], avisos: [] })) as never, () => ({}), () => obras);
    const { texto, editor } = await abrirOTexto({ citacoes });
    await digitar(editor, "@silva");
    await apertar(texto, "Enter");
    await act(async () => void (await espera(30)));
    const selecionar = () =>
      act(async () => {
        editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, editor.state.selection.from - 1)));
      });
    // Pelo teclado: uma tecla, a seleção chega na citação, e depois da espera o cartão aparece.
    await apertar(texto, "ArrowLeft");
    await selecionar();
    expect(document.body.querySelector(".cartao-da-citacao")).toBeNull();
    await act(async () => void (await espera(ESPERA_DO_CARTAO_MS + 150)));
    expect(document.body.querySelector(".cartao-da-citacao")?.textContent).toContain("Silva");
  });
});

describe("a janelinha da Nova obra (R6i, M-24)", () => {
  const m = montagem();
  const campo = (nome: string) => document.body.querySelector<HTMLInputElement>(`input[aria-label="${nome}"]`)!;
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const botao = (nome: string) => Array.from(document.body.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === nome)!;
  const montar = (props: Partial<React.ComponentProps<typeof JanelinhaDaObraNova>> = {}) =>
    m.desenhar(<JanelinhaDaObraNova sobrenome="Tavares" posicao={{ x: 10, y: 10, acima: 0 }} existentes={[]} aoCitar={() => {}} aoMaisDados={() => {}} aoFechar={() => {}} {...props} />);

  it("o autor já vem escrito, o foco entra no título, e “Citar” só vale com o título", async () => {
    await montar();
    expect(campo("Autor (sobrenome)").value).toBe("Tavares");
    expect(document.activeElement).toBe(campo("Título"));
    expect(botao("Citar").disabled).toBe(true);
  });

  it("Citar entrega um livro com o autor, o título e o ano", async () => {
    const aoCitar = vi.fn();
    await montar({ aoCitar });
    await escrever(campo("Título"), "Cuidado em liberdade");
    await escrever(campo("Ano"), "2021");
    await m.clicar(botao("Citar"));
    expect(aoCitar).toHaveBeenCalledTimes(1);
    expect(aoCitar.mock.calls[0][0]).toMatchObject({ tipo: "livro", titulo: "Cuidado em liberdade", autores: [{ sobrenome: "Tavares" }], data: { ano: 2021 } });
  });

  it("ano com menos de quatro algarismos não deixa citar; sem ano, cita sem data", async () => {
    await montar();
    await escrever(campo("Título"), "Um título");
    await escrever(campo("Ano"), "20");
    expect(botao("Citar").disabled).toBe(true);
    await escrever(campo("Ano"), "");
    expect(botao("Citar").disabled).toBe(false);
    expect(obraDoFormularioCurto("Tavares", "Um título", "", []).data).toBeUndefined();
  });

  it("“Mais dados…” leva o que foi escrito para o formulário completo", async () => {
    const aoMaisDados = vi.fn();
    await montar({ aoMaisDados });
    await escrever(campo("Título"), "Um título");
    await escrever(campo("Ano"), "2021");
    await m.clicar(botao("Mais dados…"));
    expect(aoMaisDados).toHaveBeenCalledWith({ sobrenome: "Tavares", titulo: "Um título", ano: "2021" });
  });

  it("Esc fecha sem citar", async () => {
    const aoFechar = vi.fn();
    const aoCitar = vi.fn();
    await montar({ aoFechar, aoCitar });
    await m.tecla(campo("Título"), "Escape");
    expect(aoFechar).toHaveBeenCalled();
    expect(aoCitar).not.toHaveBeenCalled();
  });
});
