// @vitest-environment jsdom
// O rascunho das janelinhas de escrever (R8e, linha 6 da lista final; decisão do Francisco de 19/12/2026): o Esc, o ✕
// e o clique fora não gravam, mas nada escrito se perde sem volta. O aviso "Nota não salva" (ou "Citação não salva"…)
// traz "Continuar", que reabre a janelinha como estava, no lugar de agora do bloco.

import { Schema } from "@tiptap/pm/model";
import { EditorState, type Transaction } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DadosDoAviso } from "../pecas/Aviso";
import type { EditorView } from "@tiptap/pm/view";
import { AVISO_DO_RASCUNHO, descartarRascunho, descartarRascunhoDe, guardarRascunho, rascunhoGuardado, trazerParaAVista, type EditorDoRascunho } from "./rascunho-da-janelinha";

const avisos: { dados: DadosDoAviso; tirado: boolean }[] = [];
vi.mock("../pecas/Aviso", () => ({
  avisar: (dados: DadosDoAviso) => {
    const a = { dados, tirado: false };
    avisos.push(a);
    return () => (a.tirado = true);
  },
}));

const esquema = new Schema({
  nodes: { doc: { content: "inline*" }, text: { group: "inline" }, nota: { group: "inline", inline: true, atom: true } },
});

/** Um editor mínimo: o documento, as transações e o "destroy", como o TipTap. */
class EditorDeTeste implements EditorDoRascunho {
  state = EditorState.create({ doc: esquema.node("doc", null, [esquema.text("Antes "), esquema.node("nota"), esquema.text(" depois.")]) });
  isDestroyed = false;
  private ouvintes = { transaction: new Set<(p: { transaction: Transaction }) => void>(), destroy: new Set<() => void>() };
  on(evento: "transaction" | "destroy", f: never) {
    this.ouvintes[evento].add(f);
  }
  off(evento: "transaction" | "destroy", f: never) {
    this.ouvintes[evento].delete(f);
  }
  despachar(tr: Transaction) {
    this.state = this.state.apply(tr);
    this.ouvintes.transaction.forEach((f) => f({ transaction: tr }));
  }
  destruir() {
    this.isDestroyed = true;
    this.ouvintes.destroy.forEach((f) => f());
  }
}

const ehNota = (doc: EditorState["doc"], [p]: number[]) => doc.nodeAt(p)?.type.name === "nota";
const continuar = () => avisos[avisos.length - 1].dados.acoes!.find((a) => a.rotulo === "Continuar")!.aoClicar();

describe("o rascunho de uma janelinha de escrever (R8e)", () => {
  let editor: EditorDeTeste;
  let reabrir: ReturnType<typeof vi.fn<(posicoes: number[]) => void>>;
  beforeEach(() => {
    avisos.length = 0;
    editor = new EditorDeTeste();
    reabrir = vi.fn<(posicoes: number[]) => void>();
  });
  afterEach(() => descartarRascunho());

  // A nota está na posição 6 ("Antes " tem 6 letras).
  const guardar = () => guardarRascunho({ tipo: "nota", editor, posicoes: [6], ainda: ehNota, reabrir });

  it("mostra o aviso do tipo, com “Continuar”, que reabre a janelinha no lugar do bloco", () => {
    guardar();
    expect(avisos[0].dados.texto).toBe("Nota não salva");
    expect(rascunhoGuardado()).toBe("nota");
    continuar();
    expect(reabrir).toHaveBeenCalledWith([6]);
    expect(rascunhoGuardado()).toBeNull();
  });

  it("cada tipo tem o seu aviso", () => {
    expect(AVISO_DO_RASCUNHO).toEqual({ nota: "Nota não salva", citacao: "Citação não salva", termo: "Termo não salvo", referencia: "Referência não salva", original: "Obra original não salva" });
  });

  it("escrever antes do bloco não perde o lugar dele", () => {
    guardar();
    editor.despachar(editor.state.tr.insertText("Bem ", 0));
    continuar();
    expect(reabrir).toHaveBeenCalledWith([10]);
  });

  it("o bloco apagado leva o rascunho e o aviso junto", () => {
    guardar();
    editor.despachar(editor.state.tr.delete(6, 7));
    expect(rascunhoGuardado()).toBeNull();
    expect(avisos[0].tirado).toBe(true);
    continuar();
    expect(reabrir).not.toHaveBeenCalled();
  });

  it("o editor que fecha (o campo da nota) leva o rascunho", () => {
    guardar();
    editor.destruir();
    expect(rascunhoGuardado()).toBeNull();
  });

  it("o aviso que some (o ✕, o tempo, outro aviso) leva o rascunho", () => {
    guardar();
    avisos[0].dados.aoSumir!();
    expect(rascunhoGuardado()).toBeNull();
  });

  it("um rascunho por vez: o novo toma o lugar e tira o aviso do antigo", () => {
    guardar();
    const outro = vi.fn();
    guardarRascunho({ tipo: "citacao", editor, posicoes: [6], ainda: () => true, reabrir: outro });
    expect(avisos[0].tirado).toBe(true);
    expect(avisos[1].dados.texto).toBe("Citação não salva");
    // O "Continuar" do aviso antigo não faz mais nada.
    avisos[0].dados.acoes![0].aoClicar();
    expect(reabrir).not.toHaveBeenCalled();
    expect(rascunhoGuardado()).toBe("citacao");
  });

  it("abrir de novo, do zero, a mesma nota descarta o rascunho; abrir outro bloco não", () => {
    guardar();
    descartarRascunhoDe("nota", editor, 3);
    descartarRascunhoDe("citacao", editor, 6);
    descartarRascunhoDe("nota", new EditorDeTeste(), 6);
    expect(rascunhoGuardado()).toBe("nota");
    descartarRascunhoDe("nota", editor, 6);
    expect(rascunhoGuardado()).toBeNull();
    expect(avisos[0].tirado).toBe(true);
  });

  it("depois de descartado, o editor não é mais ouvido", () => {
    guardar();
    descartarRascunho();
    // Sem ouvinte, apagar a nota não chama nada (nem dá erro).
    editor.despachar(editor.state.tr.delete(6, 7));
    expect(reabrir).not.toHaveBeenCalled();
  });
});

// O "Continuar" depois de rolar a folha: o bloco volta à vista antes de a janelinha reabrir junto dele.
describe("trazer o bloco para a vista", () => {
  const elemento = (filho?: { rolar: ReturnType<typeof vi.fn> }) => {
    const rolar = vi.fn();
    const el = Object.create(Element.prototype) as Element;
    Object.assign(el, { scrollIntoView: rolar, querySelector: () => (filho ? { scrollIntoView: filho.rolar } : null) });
    return { el, rolar };
  };

  it("rola o mínimo até o bloco", () => {
    const { el, rolar } = elemento();
    trazerParaAVista({ nodeDOM: () => el } as unknown as EditorView, 5);
    expect(rolar).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("com `dentro`, rola até o pedaço do bloco (a referência dentro da lista)", () => {
    const filho = { rolar: vi.fn() };
    const { el, rolar } = elemento(filho);
    trazerParaAVista({ nodeDOM: () => el } as unknown as EditorView, 5, ".lr-ref");
    expect(filho.rolar).toHaveBeenCalledWith({ block: "nearest" });
    expect(rolar).not.toHaveBeenCalled();
  });
});
