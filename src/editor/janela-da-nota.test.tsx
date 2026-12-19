// @vitest-environment jsdom
// A janela da nota é uma janelinha de escrever (R8e, linha 6 da lista final; decisão do Francisco de 19/12/2026): só
// "Salvar" ("Inserir nota") e o Enter gravam. O Esc, o ✕ e o clique fora fecham sem gravar; com algo mudado, o que estava
// escrito vira um rascunho (o aviso "Nota não salva" com "Continuar"). "Cancelar" descarta calado. Antes (17e-B), o Esc
// gravava a nota.

import { act } from "react";
import { carregarModelo } from "../../scripts/prova-lib";
import { TitulosDoTrabalho } from "./titulos";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NotaDeRodape } from "../documento/modelo";
import JanelaDaNota from "./JanelaDaNota";
import { oQueFazOEsc, type EstadoDaJanelaDaNota, type RascunhoDaNota } from "./notas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nota = (texto: string): NotaDeRodape => ({ trechos: [{ texto }] });

// "guardar" quer dizer, desde a R8e, guardar o rascunho (não gravar a nota).
describe("o que o Esc faz na nota", () => {
  it("sem texto, só fecha", () => {
    expect(oQueFazOEsc(null, null, false)).toBe("fechar");
    expect(oQueFazOEsc(null, nota("Antes"), false)).toBe("fechar");
  });
  it("com texto numa nota nova, guarda", () => {
    expect(oQueFazOEsc(nota("Escrevi isto"), null, false)).toBe("guardar");
  });
  it("numa nota que já existia, guarda só se mudou", () => {
    expect(oQueFazOEsc(nota("Antes"), nota("Antes"), false)).toBe("fechar");
    expect(oQueFazOEsc(nota("Depois"), nota("Antes"), false)).toBe("guardar");
    // Os ajustes “só esta” mexidos também valem: o Esc não os perde.
    expect(oQueFazOEsc(nota("Antes"), nota("Antes"), true)).toBe("guardar");
  });
});

describe("a janela da nota", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    // O jsdom não mede texto: o ProseMirror pede os retângulos do trecho para rolar até o cursor.
    const retangulo = { left: 10, right: 40, top: 10, bottom: 30, width: 30, height: 20, x: 10, y: 10 };
    window.scrollBy = () => {};
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const estado = (modo: "inserir" | "editar", n: NotaDeRodape | null, rascunho?: RascunhoDaNota): EstadoDaJanelaDaNota => ({ aberta: true, chave: 1, modo, de: 1, ate: 1, nota: n, rascunho });
  async function abrir(modo: "inserir" | "editar", n: NotaDeRodape | null, extras: { rascunho?: RascunhoDaNota; titulos?: TitulosDoTrabalho; aoMudarTodos?: () => { ok: true; avisos: string[] } } = {}) {
    const aoConfirmar = vi.fn();
    const aoFechar = vi.fn();
    const aoGuardarRascunho = vi.fn();
    await act(async () =>
      raiz.render(
        <JanelaDaNota estado={estado(modo, n, extras.rascunho)} aoConfirmar={aoConfirmar} aoRemover={() => {}} aoFechar={aoFechar} aoGuardarRascunho={aoGuardarRascunho} titulos={extras.titulos} aoMudarTodos={extras.aoMudarTodos} />,
      ),
    );
    // O foco fica dentro da janela (o campo da nota recebe o foco ao abrir; no jsdom, o botão).
    document.querySelector<HTMLButtonElement>("button[type=submit]")!.focus();
    return { aoConfirmar, aoFechar, aoGuardarRascunho };
  }
  const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === texto || b.getAttribute("aria-label") === texto)!;
  const clicar = (b: HTMLElement) => act(async () => b.click());
  const esc = () => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
  /** Escreve no campo da nota como a pessoa escreveria: o ProseMirror lê a mudança do que apareceu na página. */
  const escrever = async (texto: string) => {
    const campo = document.querySelector<HTMLElement>(".campo-da-nota")!;
    await act(async () => {
      campo.textContent = texto;
      await new Promise((r) => setTimeout(r, 30));
    });
    document.querySelector<HTMLButtonElement>("button[type=submit]")!.focus();
  };

  it("nota nova com texto: o Esc não grava nem insere; guarda o rascunho (o aviso “Nota não salva”)", async () => {
    const { aoConfirmar, aoFechar, aoGuardarRascunho } = await abrir("inserir", null);
    await escrever("Ver Silva, 2019, p. 15.");
    await esc();
    expect(aoConfirmar).not.toHaveBeenCalled();
    expect(aoFechar).not.toHaveBeenCalled();
    expect(aoGuardarRascunho).toHaveBeenCalledTimes(1);
    const r: RascunhoDaNota = aoGuardarRascunho.mock.calls[0][0];
    expect(JSON.stringify(r.conteudo)).toContain("Ver Silva, 2019, p. 15.");
  });

  it("o ✕ faz o mesmo que o Esc: fecha sem gravar e guarda o rascunho", async () => {
    const { aoConfirmar, aoGuardarRascunho } = await abrir("editar", nota("Já estava assim."));
    await escrever("Agora está assim.");
    await clicar(botao("Fechar"));
    expect(aoConfirmar).not.toHaveBeenCalled();
    expect(aoGuardarRascunho).toHaveBeenCalledTimes(1);
  });

  it("o rascunho volta como estava (o “Continuar”), e o Salvar grava o que foi escrito", async () => {
    const primeira = await abrir("editar", nota("Já estava assim."));
    await escrever("Agora está assim.");
    await esc();
    const r: RascunhoDaNota = primeira.aoGuardarRascunho.mock.calls[0][0];
    act(() => raiz.unmount());
    raiz = createRoot(div);
    const { aoConfirmar } = await abrir("editar", nota("Já estava assim."), { rascunho: r });
    expect(document.querySelector(".campo-da-nota")!.textContent).toBe("Agora está assim.");
    await clicar(botao("Salvar"));
    expect(aoConfirmar.mock.calls[0][0]).toEqual({ trechos: [{ texto: "Agora está assim." }] });
  });

  it("nota nova sem texto: o Esc só fecha", async () => {
    const { aoConfirmar, aoFechar } = await abrir("inserir", null);
    await esc();
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it("nota que já existia e não mudou: o Esc só fecha, sem refazer a nota", async () => {
    const { aoConfirmar, aoFechar } = await abrir("editar", nota("Já estava assim."));
    await esc();
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it("nota que já existia e mudou: o Esc não grava a mudança", async () => {
    const { aoConfirmar, aoFechar, aoGuardarRascunho } = await abrir("editar", nota("Já estava assim."));
    await escrever("Agora está assim.");
    await esc();
    expect(aoConfirmar).not.toHaveBeenCalled();
    expect(aoFechar).not.toHaveBeenCalled();
    expect(aoGuardarRascunho).toHaveBeenCalledTimes(1);
  });

  it("“Cancelar” descarta o que foi escrito, calado (sem rascunho)", async () => {
    const { aoConfirmar, aoFechar, aoGuardarRascunho } = await abrir("inserir", null);
    await escrever("Texto que a pessoa quer jogar fora.");
    const cancelar = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Cancelar")!;
    await act(async () => cancelar.click());
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
    expect(aoGuardarRascunho).not.toHaveBeenCalled();
  });

  // Os ajustes da nota no PDF esperam o "Salvar" nos dois alcances (R8e; antes, "Iguais" valia na hora).
  describe("os ajustes da nota no PDF", () => {
    const titulos = () => {
      const t = new TitulosDoTrabalho();
      t.mudar(carregarModelo("abnt.txt"), "disciplina");
      return t;
    };
    const opcao = (texto: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(".jn-ajustes button[role=radio]")).find((b) => b.textContent === texto)!;

    it("“Iguais” não muda o modelo na hora: vai junto com o Salvar", async () => {
      const aoMudarTodos = vi.fn(() => ({ ok: true as const, avisos: [] }));
      const { aoConfirmar } = await abrir("editar", nota("Já estava assim."), { titulos: titulos(), aoMudarTodos });
      expect(opcao("Iguais").getAttribute("aria-checked")).toBe("true");
      await clicar(opcao("12"));
      expect(aoMudarTodos).not.toHaveBeenCalled();
      // A janelinha já mostra o valor escolhido.
      expect(opcao("12").getAttribute("aria-checked")).toBe("true");
      await clicar(botao("Salvar"));
      expect(aoConfirmar).toHaveBeenCalledTimes(1);
      const [, opcoes] = aoConfirmar.mock.calls[0];
      expect(opcoes.todos).toEqual([["tamanho", "12 pt"]]);
    });

    it("“Iguais” mexido e o Esc: nada vale; fica no rascunho", async () => {
      const aoMudarTodos = vi.fn(() => ({ ok: true as const, avisos: [] }));
      const { aoConfirmar, aoGuardarRascunho } = await abrir("editar", nota("Já estava assim."), { titulos: titulos(), aoMudarTodos });
      await clicar(opcao("12"));
      await esc();
      expect(aoMudarTodos).not.toHaveBeenCalled();
      expect(aoConfirmar).not.toHaveBeenCalled();
      expect(aoGuardarRascunho.mock.calls[0][0].todos).toEqual([["tamanho", "12 pt"]]);
    });

    it("“Só este” mexido também espera o Salvar", async () => {
      const { aoConfirmar, aoGuardarRascunho } = await abrir("editar", nota("Já estava assim."), { titulos: titulos() });
      await clicar(opcao("Só este"));
      await clicar(opcao("12"));
      await clicar(botao("Cancelar"));
      expect(aoConfirmar).not.toHaveBeenCalled();
      expect(aoGuardarRascunho).not.toHaveBeenCalled();
    });
  });
});
