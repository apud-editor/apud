// @vitest-environment jsdom
// O campo de um título (R27e-3): um editorzinho com cara de campo de uma linha, que aceita só fórmula, itálico, sobrescrito e
// subscrito, e que segue o valor de quem o usa.

import type { Editor } from "@tiptap/core";
import { act, useLayoutEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DadosDoTrabalho, TrechoDoTitulo } from "../documento/modelo";
import { dadosVazios } from "../documento/modelo";
import { MARCAS_DO_TITULO_DA_OBRA, trechosDoTitulo } from "../documento/titulo-com-forma";
import CamposDosDados from "../telas/CamposDosDados";
import { avisarOsAtalhos, ligarOsAtalhosDoTrabalho } from "./atalhos-no-texto";
import CampoDoTitulo, { type PropsDoCampoDoTitulo } from "./CampoDoTitulo";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root;
let div: HTMLDivElement;
beforeEach(() => {
  const retangulo = { left: 10, right: 40, top: 10, bottom: 30, width: 30, height: 20, x: 10, y: 10 };
  window.scrollBy = () => {};
  Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
  Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
  div = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  document.body.innerHTML = "";
});

const campo = (id = "t") => document.getElementById(id) as HTMLElement & { editor: Editor };
const editor = (id = "t") => campo(id).editor;
const tecla = (id: string, o: KeyboardEventInit) => {
  const ev = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...o });
  act(() => void campo(id).dispatchEvent(ev));
  return ev;
};

describe("o campo do título", () => {
  let atual: readonly TrechoDoTitulo[];
  let trocar: (t: readonly TrechoDoTitulo[]) => void;
  let vezes: number;
  function Tela(p: Partial<PropsDoCampoDoTitulo> & { inicial: readonly TrechoDoTitulo[] }) {
    const { inicial, ...resto } = p;
    const [t, setT] = useState(inicial);
    atual = t;
    trocar = setT;
    return (
      <>
        <label htmlFor="t">Título</label>
        <button type="button">fora</button>
        <CampoDoTitulo {...resto} id="t" rotulo="Título" trechos={t} aoMudar={(x) => (vezes++, setT(x))} />
      </>
    );
  }
  const abrir = async (inicial: readonly TrechoDoTitulo[], p: Partial<PropsDoCampoDoTitulo> = {}) => {
    vezes = 0;
    await act(async () => raiz.render(<Tela inicial={inicial} {...p} />));
  };
  const colar = async (html: string) => {
    const ev = Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { getData: (t: string) => (t === "text/html" ? html : ""), types: ["text/html"], items: [], files: [] } });
    await act(async () => void campo().dispatchEvent(ev));
    await act(async () => vi.waitFor(() => expect(vezes).toBe(1)));
  };

  it("mostra e devolve a fórmula, o itálico e os índices", async () => {
    await abrir([{ texto: "Energia " }, { formula: "\\hbar\\omega", legivel: "ℏω" }, { texto: " em " }, { texto: "E. coli", marcas: ["italico"] }]);
    expect(campo().textContent).toBe("Energia ℏω em E. coli");
    await act(async () => void editor().chain().focus("end").insertContent(" x").toggleSubscript().insertContent("i").run());
    expect(atual).toEqual([{ texto: "Energia " }, { formula: "\\hbar\\omega", legivel: "ℏω" }, { texto: " em " }, { texto: "E. coli x", marcas: ["italico"] }, { texto: "i", marcas: ["italico", "subscrito"] }]);
  });

  it("não tem negrito, sublinhado nem código, e o Enter não cria outra linha", async () => {
    await abrir([{ texto: "Um título" }]);
    act(() => void editor().commands.selectAll());
    for (const code of ["KeyB", "KeyU", "KeyN"]) expect(tecla("t", { key: code.at(-1)!.toLowerCase(), code, ctrlKey: true }).defaultPrevented, code).toBe(true);
    expect(tecla("t", { key: "Enter" }).defaultPrevented).toBe(true);
    expect(Object.keys(editor().schema.marks).sort()).toEqual(["italic", "subscript", "superscript"]);
    expect(atual).toEqual([{ texto: "Um título" }]);
    expect(vezes).toBe(0);
  });

  it("no título de uma obra não há itálico", async () => {
    await abrir([], { marcas: MARCAS_DO_TITULO_DA_OBRA });
    await colar("<p><i>Homo</i> CO<sub>2</sub></p>");
    expect(atual).toEqual([{ texto: "Homo CO" }, { texto: "2", marcas: ["subscrito"] }]);
  });

  it("o que se cola vira uma linha, só com o que o título aceita", async () => {
    await abrir([]);
    await colar('<h1><b>Massa</b> e <u>energia</u></h1><p>de <code>x</code><sup>2</sup> e <i>y</i></p><ul><li>fim</li></ul>');
    expect(atual).toEqual([{ texto: "Massa e energia de x" }, { texto: "2", marcas: ["sobrescrito"] }, { texto: " e " }, { texto: "y", marcas: ["italico"] }, { texto: " fim" }]);
    expect(editor().state.doc.childCount).toBe(1);
  });

  it("uma nota e uma citação coladas não entram, e o texto em volta fica", async () => {
    await abrir([]);
    await colar('<p>Antes <span data-citacao="{}" data-x="1">(Silva, 2020)</span>depois <math><mi>x</mi></math></p>');
    expect(atual.every((t) => "formula" in t || !("nota" in t))).toBe(true);
    expect(atual.at(-1)).toMatchObject({ formula: "x" });
    expect(editor().state.doc.childCount).toBe(1);
  });

  it("segue o valor de fora sem avisar de volta, e não mexe no cursor de quem escreve", async () => {
    await abrir([{ texto: "Um" }]);
    await act(async () => void editor().chain().focus("end").insertContent(" dois").run());
    expect(vezes).toBe(1);
    expect(editor().state.selection.from).toBe(8);
    await act(async () => trocar([{ texto: "Outro " }, { formula: "x", legivel: "x" }]));
    expect(campo().textContent).toBe("Outro x");
    expect(vezes).toBe(1);
  });

  it("uma letra que chega antes de a tela responder à anterior não leva o cursor para o fim", async () => {
    let titulo: readonly TrechoDoTitulo[] = [{ texto: "Um titulo longo" }];
    let deFora: (t: readonly TrechoDoTitulo[]) => void = () => {};
    let fez = false;
    function Lenta() {
      const [t, setT] = useState(titulo);
      titulo = t;
      deFora = setT;
      // Entre o desenho com o "X" e o efeito do campo, chega o "Y".
      useLayoutEffect(() => {
        if (fez || (t[0] as { texto: string }).texto !== "Um Xtitulo longo") return;
        fez = true;
        editor().commands.insertContent("Y");
      });
      return <CampoDoTitulo id="t" rotulo="Título" trechos={t} aoMudar={setT} />;
    }
    await act(async () => raiz.render(<Lenta />));
    await act(async () => void editor().chain().setTextSelection(4).insertContent("X").run());
    expect(fez).toBe(true);
    expect(titulo).toEqual([{ texto: "Um XYtitulo longo" }]);
    expect(editor().state.selection.from).toBe(6);
    // E um valor que o campo já teve, quando vem de fora (o Ctrl+Z do trabalho), vale.
    await act(async () => deFora([{ texto: "Um Xtitulo longo" }]));
    expect(campo().textContent).toBe("Um Xtitulo longo");
  });

  it("o atalho de fórmula do trabalho vale aqui, e a mudança dele não conta como escrita", async () => {
    let lista = [{ nome: "R", valor: "\\mathbb{R}" }];
    const desligar = ligarOsAtalhosDoTrabalho(() => lista);
    try {
      await abrir([{ texto: "Em " }]);
      await act(async () => void editor().chain().focus("end").insertContent({ type: "formula", attrs: { formula: "\\R^2" } }).run());
      expect(atual.at(-1)).toMatchObject({ formula: "\\R^2", vale: "\\mathbb{R}^2" });
      const antes = vezes;
      lista = [{ nome: "R", valor: "\\mathbf{R}" }];
      await act(async () => avisarOsAtalhos());
      expect(vezes).toBe(antes);
    } finally {
      desligar();
    }
  });

  it("avisa quando o foco sai, e o clique no nome dele traz o cursor", async () => {
    const aoSair = vi.fn();
    await abrir([{ texto: "Um" }], { aoSair });
    await act(async () => div.querySelector("label")!.click());
    await vi.waitFor(() => expect(document.activeElement).toBe(campo()));
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    expect(aoSair).not.toHaveBeenCalled();
    await act(async () => div.querySelector("button")!.focus());
    await vi.waitFor(() => expect(aoSair).toHaveBeenCalledTimes(1));
  });
});

describe("o título em Configurações › Dados", () => {
  it("a fórmula posta ali vai para os dados, com o texto que se lê; apagar o subtítulo o tira", async () => {
    let dados: DadosDoTrabalho = { ...dadosVazios(), titulo: "Energia ", subtitulo: "x" };
    function Tela() {
      const [d, setD] = useState(dados);
      dados = d;
      return <CamposDosDados dados={d} aoMudar={setD} />;
    }
    await act(async () => raiz.render(<Tela />));
    const [titulo, subtitulo] = Array.from(div.querySelectorAll<HTMLElement>(".campo-do-titulo")).map((e) => (e as HTMLElement & { editor: Editor }).editor);
    await act(async () => void titulo.chain().focus("end").insertContent({ type: "formula", attrs: { formula: "x^2" } }).run());
    expect(dados).toMatchObject({ titulo: "Energia x²", formaDoTitulo: [{ texto: "Energia " }, { formula: "x^2", legivel: "x²" }] });
    await act(async () => void titulo.chain().selectAll().deleteSelection().insertContent("Só texto").run());
    expect(trechosDoTitulo(dados)).toEqual([{ texto: "Só texto" }]);
    expect(dados).not.toHaveProperty("formaDoTitulo");
    await act(async () => void subtitulo.chain().selectAll().deleteSelection().run());
    expect(dados).not.toHaveProperty("subtitulo");
  });
});
