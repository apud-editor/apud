// @vitest-environment jsdom
// O aviso das exceções que saem ao mudar o tipo do bloco (R6b): um aviso comum, no canto, com "Desfazer"; antes era uma
// faixa junto do bloco (17e-B), que a R6a deixou para esta parte.

import { act } from "react";
import { Editor } from "@tiptap/core";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import { montagem } from "../pecas/montar-no-teste";
import { ligarOAvisoDoTipo } from "./aviso-do-tipo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { mudarConfiguracao, oTopoEPassoDoApud } from "./historico-unico";

const blocos: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Segundo parágrafo, com mais texto." }], excecoes: { "recuo da primeira linha": "nenhum" } } as Bloco,
];

describe("o aviso das exceções que saem", () => {
  const m = montagem();
  let editor: Editor;
  let desligar: () => void;
  const aviso = () => document.querySelector<HTMLElement>(".ap-aviso");

  beforeEach(async () => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    desligar = ligarOAvisoDoTipo(editor);
    await m.desenhar(<LugarDosAvisos />);
  });
  afterEach(() => {
    desligar();
    editor.destroy();
    act(() => limparOsAvisos());
  });

  const mudarOSegundoParaCitacao = async () => {
    const fim = editor.state.doc.content.size - 1;
    await act(async () => void editor.chain().setTextSelection(fim).transformarBloco("citacao").run());
  };

  it("é um aviso comum no canto, com a frase e o “Desfazer”; não há mais a faixa junto do bloco", async () => {
    await mudarOSegundoParaCitacao();
    expect(aviso()).not.toBeNull();
    expect(aviso()!.textContent).toContain("Saiu o “só este” de recuo da primeira linha, que não vale na Citação longa.");
    expect(Array.from(aviso()!.querySelectorAll("button")).map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual(["Desfazer", "Fechar o aviso"]);
    expect(document.querySelector(".aviso-das-excecoes")).toBeNull();
  });

  it("“Desfazer” desfaz a mudança do tipo e o aviso sai", async () => {
    await mudarOSegundoParaCitacao();
    await m.clicar(aviso()!.querySelector("button")!);
    expect(editor.state.doc.child(1).type.name).toBe("paragraph");
    expect(aviso()).toBeNull();
  });

  it("sai quando a configuração muda, e o Ctrl+Z desfaz primeiro a configuração (R6k-2)", async () => {
    await mudarOSegundoParaCitacao();
    expect(aviso()).not.toBeNull();
    await act(async () => void mudarConfiguracao(editor.view, 12, () => 14));
    expect(aviso()).toBeNull();
    expect(oTopoEPassoDoApud(editor.state)).toBe(true);
    expect(editor.state.doc.child(1).type.name).toBe("citacaoLonga");
  });

  it("sai quando a pessoa volta a escrever", async () => {
    await mudarOSegundoParaCitacao();
    expect(aviso()).not.toBeNull();
    await act(async () => void editor.chain().insertContent("x").run());
    expect(aviso()).toBeNull();
  });

  it("não diz nada quando nenhuma exceção saiu", async () => {
    await act(async () => void editor.chain().setTextSelection(3).transformarBloco("citacao").run());
    expect(aviso()).toBeNull();
  });
});

describe("o Editor", () => {
  it("liga o aviso do tipo pela função nova, sem a faixa de antes", () => {
    const fonte = readFileSync(`${process.cwd()}/src/editor/Editor.tsx`, "utf8");
    expect(fonte).toContain("ligarOAvisoDoTipo(editor)");
    expect(fonte).not.toContain("AvisoDasExcecoes");
  });
});
