// @vitest-environment jsdom
// O Localizar e substituir de verdade (R6d): a barrinha do Ctrl+F, o cartão do Ctrl+H, as palavras marcadas no texto,
// o Esc, o "Substituir" e o "Substituir todos" (um Ctrl+Z só).

import { Editor } from "@tiptap/core";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { Localizar, buscaDaSelecao, type ModoDoLocalizar } from "./TelaDoLocalizar";
import { TextSelection } from "@tiptap/pm/state";
import { desfazer, mudarConfiguracao } from "./historico-unico";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const blocos: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "A casa é velha. Uma casa antiga, casa grande." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Outra linha com a Casa de novo." }] },
];

function Casca({ editor, inicial, aoFechado }: { editor: Editor; inicial: ModoDoLocalizar; aoFechado: () => void }) {
  const [modo, setModo] = useState<ModoDoLocalizar>(inicial);
  return <Localizar editor={editor} modo={modo} vez={0} textoInicial="" aoMudarModo={setModo} aoFechar={aoFechado} />;
}

describe("o Localizar e substituir no editor", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;
  let fechou: number;
  const abrir = async (modo: ModoDoLocalizar = "barra") => {
    await act(async () => raiz.render(<Casca editor={editor} inicial={modo} aoFechado={() => void fechou++} />));
  };
  beforeEach(() => {
    fechou = 0;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  });
  afterEach(() => {
    act(() => raiz.unmount());
    editor.destroy();
    div.remove();
  });

  const campo = (rotulo: string) => div.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
  const escrever = async (el: HTMLInputElement, valor: string, semEsperar = false) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    // A busca espera uma pausa na digitação (R17b).
    if (!semEsperar) await act(async () => new Promise((r) => setTimeout(r, 170)));
  };
  const tecla = async (el: Element, key: string, extra: KeyboardEventInit = {}) =>
    act(async () => void el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra })));
  const botao = (nome: string) => div.querySelector<HTMLButtonElement>(`button[aria-label^="${nome}"]`) ?? Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.includes(nome))!;
  const achadas = () => Array.from(editor.view.dom.querySelectorAll(".achado")).map((e) => e.textContent);
  const atual = () => Array.from(editor.view.dom.querySelectorAll(".achado-atual")).map((e) => e.textContent);
  const conta = () => div.querySelector(".localizar__conta")?.textContent;
  const texto = () => editor.state.doc.textContent;

  it("a barrinha tem o campo 'Localizar no texto', as setas, o ⋯ e o ✕; o campo recebe o foco", async () => {
    await abrir();
    expect(div.querySelector('[role="search"]')).not.toBeNull();
    expect(campo("Localizar no texto")).not.toBeNull();
    for (const nome of ["Anterior", "Próximo", "Substituir e mais opções", "Fechar"]) expect(botao(nome), nome).toBeTruthy();
    expect(document.activeElement).toBe(campo("Localizar no texto"));
    expect(div.querySelector(".localizar--cartao")).toBeNull();
  });

  it("escrever marca as palavras no texto, a atual com a marca forte, e conta '1 de 4'", async () => {
    await abrir();
    await escrever(campo("Localizar no texto"), "casa");
    expect(achadas()).toEqual(["casa", "casa", "casa", "Casa"]);
    expect(atual()).toEqual(["casa"]);
    expect(conta()).toBe("1 de 4");
  });

  it("a busca espera a pausa na digitação, e o Enter procura na hora (R17b, nº 34)", async () => {
    await abrir();
    const c = campo("Localizar no texto");
    await escrever(c, "c", true);
    await escrever(c, "ca", true);
    await escrever(c, "casa", true);
    expect(achadas()).toEqual([]);
    expect(conta()).toBe("");
    await tecla(c, "Enter");
    expect(achadas()).toHaveLength(4);
    expect(conta()).toBe("2 de 4");
    // Esc no meio da pausa não deixa a busca voltar depois de fechar.
    await escrever(c, "linha", true);
    await act(async () => raiz.render(<div />));
    await act(async () => new Promise((r) => setTimeout(r, 170)));
    expect(achadas()).toEqual([]);
  });

  it("Enter vai para a seguinte, Shift+Enter para a anterior, e dá a volta", async () => {
    await abrir();
    const c = campo("Localizar no texto");
    await escrever(c, "casa");
    await tecla(c, "Enter");
    expect(conta()).toBe("2 de 4");
    await tecla(c, "Enter", { shiftKey: true });
    await tecla(c, "Enter", { shiftKey: true });
    expect(conta()).toBe("4 de 4");
    await tecla(c, "Enter");
    expect(conta()).toBe("1 de 4");
  });

  it("sem achado, mostra '0 de 0' e as setas ficam paradas", async () => {
    await abrir();
    await escrever(campo("Localizar no texto"), "xyz");
    expect(conta()).toBe("0 de 0");
    expect(achadas()).toEqual([]);
    expect(botao("Próximo").disabled).toBe(true);
  });

  it("Esc fecha: a palavra atual fica selecionada no texto, o foco volta ao texto e as marcas saem", async () => {
    await abrir();
    const c = campo("Localizar no texto");
    await escrever(c, "casa");
    await tecla(c, "Enter");
    await tecla(c, "Escape");
    expect(fechou).toBe(1);
    const { from, to } = editor.state.selection;
    expect(editor.state.doc.textBetween(from, to)).toBe("casa");
    expect(from).toBeGreaterThan(14);
    await act(async () => raiz.render(<div />));
    expect(achadas()).toEqual([]);
  });

  it("sem achado, o Esc devolve o teclado ao texto sem rolar a folha até o cursor (R18a)", async () => {
    await abrir();
    const c = campo("Localizar no texto");
    await escrever(c, "xyz");
    let rolou = false;
    editor.on("transaction", ({ transaction }) => void (rolou ||= transaction.scrolledIntoView));
    await tecla(c, "Escape");
    await act(async () => new Promise((r) => setTimeout(r, 40)));
    expect(fechou).toBe(1);
    expect(rolou).toBe(false);
  });

  it("o Esc fecha também com o foco fora do cartão (no corpo da página)", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), "casa");
    (document.activeElement as HTMLElement | null)?.blur();
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(fechou).toBe(1);
  });

  it("depois de 'Substituir todos' o foco volta ao campo (o botão sem achados fica parado) e o Esc fecha", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), "casa");
    await act(async () => void botao("Substituir todos").click());
    expect(document.activeElement).toBe(campo("Localizar"));
    await tecla(document.activeElement!, "Escape");
    expect(fechou).toBe(1);
  });

  it("o ⋯ e o Ctrl+H abrem o cartão com 'Substituir por', os dois interruptores e os dois botões, guardando a busca", async () => {
    await abrir();
    await escrever(campo("Localizar no texto"), "casa");
    await act(async () => botao("Substituir e mais opções").click());
    expect(div.querySelector(".localizar--cartao")).not.toBeNull();
    expect(div.querySelector("h2")?.textContent).toBe("Localizar e substituir");
    // R8a, linha 19: o cartão do Ctrl+H é uma área de busca com nome, como a barrinha do Ctrl+F.
    expect(div.querySelector(".localizar--cartao")?.getAttribute("role")).toBe("search");
    expect(div.querySelector(".localizar--cartao")?.getAttribute("aria-label")).toBe("Localizar e substituir");
    expect(campo("Localizar").value).toBe("casa");
    expect(campo("Substituir por")).not.toBeNull();
    const nomes = Array.from(div.querySelectorAll(".ap-interruptor__nome")).map((e) => e.textContent);
    expect(nomes).toEqual(["Diferenciar maiúsculas e minúsculas", "Ignorar acentos"]);
    expect(botao("Substituir").textContent).toContain("Substituir");
    expect(botao("Substituir todos")).toBeTruthy();
    expect(conta()).toBe("1 de 4");
  });

  it("os interruptores mudam o que é achado", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), "casa");
    expect(achadas().length).toBe(4);
    const liga = (n: number) => act(async () => void div.querySelectorAll<HTMLInputElement>(".ap-interruptor__entrada")[n]!.click());
    await liga(0);
    expect(achadas()).toEqual(["casa", "casa", "casa"]);
    await liga(0);
    await escrever(campo("Localizar"), "é");
    await liga(1);
    expect(achadas().length).toBeGreaterThan(0);
  });

  it("'Substituir' troca só a atual e passa para a seguinte", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), "casa");
    await escrever(campo("Substituir por"), "rua");
    await act(async () => void botao("Substituir").click());
    expect(texto()).toBe("A rua é velha. Uma casa antiga, casa grande.Outra linha com a Casa de novo.");
    expect(conta()).toBe("1 de 3");
  });

  it("Enter no campo 'Substituir por' também troca a atual", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), "velha");
    const por = campo("Substituir por");
    await escrever(por, "nova");
    await tecla(por, "Enter");
    expect(texto()).toContain("A casa é nova.");
  });

  it("'Substituir todos' troca todas, avisa e um Ctrl+Z só desfaz tudo", async () => {
    await abrir("cartao");
    // Texto escrito um instante antes não pode se juntar à troca no histórico.
    act(() => void editor.chain().setTextSelection(3).insertContent("Oi ").run());
    await escrever(campo("Localizar"), "casa");
    await escrever(campo("Substituir por"), "rua");
    const antes = texto();
    await act(async () => void botao("Substituir todos").click());
    // W36: a troca acompanha as maiúsculas da palavra achada ("Casa" vira "Rua").
    expect(texto()).toBe(antes.replace(/casa/g, "rua").replace(/Casa/g, "Rua"));
    expect(achadas()).toEqual([]);
    act(() => void desfazer(editor.view));
    expect(texto()).toBe(antes);
    expect(texto().startsWith("A Oi casa")).toBe(true);
  });

  it("o “Desfazer” do aviso da troca recusa se a configuração mudou depois (R6k-2)", async () => {
    const avisos = document.createElement("div");
    document.body.appendChild(avisos);
    const raizDosAvisos = createRoot(avisos);
    await act(async () => raizDosAvisos.render(<LugarDosAvisos />));
    try {
      await abrir("cartao");
      await escrever(campo("Localizar"), "casa");
      await escrever(campo("Substituir por"), "rua");
      await act(async () => void botao("Substituir todos").click());
      const trocado = texto();
      await act(async () => void mudarConfiguracao(editor.view, 12, () => 14));
      const desfazerDoAviso = Array.from(avisos.querySelectorAll("button")).find((b) => b.textContent === "Desfazer")!;
      await act(async () => desfazerDoAviso.click());
      expect(texto()).toBe(trocado);
      expect(avisos.textContent).toContain("Use Ctrl+Z");
    } finally {
      act(() => limparOsAvisos());
      act(() => raizDosAvisos.unmount());
      avisos.remove();
    }
  });

  it("'Substituir todos' deixa o campo de troca vazio apagar as palavras", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), " antiga");
    await act(async () => void botao("Substituir todos").click());
    expect(texto()).toContain("Uma casa, casa grande.");
  });

  it("a busca pega o que está selecionado quando cabe numa linha curta", () => {
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 3, 7)));
    expect(buscaDaSelecao(editor)).toBe("casa");
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 3, 3)));
    expect(buscaDaSelecao(editor)).toBe("");
  });
});

describe("o Localizar lê as citações e as notas (R8d, linha 59)", () => {
  // Nos testes, a citação mostra "[citação]" (a descrição simples do editor sem a norma).
  const comPecas: Bloco[] = [
    { tipo: "paragrafo", trechos: [{ texto: "A casa " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "costa2021" }] } }, { texto: " e mais." }] },
    { tipo: "paragrafo", trechos: [{ texto: "Fim" }, { nota: { trechos: [{ texto: "Uma casa na nota" }] } }, { texto: "." }] },
  ];
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;
  beforeEach(async () => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    const lugar = document.createElement("div");
    document.body.appendChild(lugar);
    editor = new Editor({ element: lugar, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(comPecas) });
  });
  afterEach(() => {
    act(() => raiz.unmount());
    editor.view.dom.parentElement?.remove();
    editor.destroy();
    div.remove();
  });
  const abrir = async (modo: ModoDoLocalizar) =>
    act(async () => raiz.render(<Casca editor={editor} inicial={modo} aoFechado={() => {}} />));
  const campo = (rotulo: string) => div.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
  const escrever = async (el: HTMLInputElement, valor: string, semEsperar = false) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    // A busca espera uma pausa na digitação (R17b).
    if (!semEsperar) await act(async () => new Promise((r) => setTimeout(r, 170)));
  };
  const conta = () => div.querySelector(".localizar__conta")?.textContent;
  const botao = (nome: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.includes(nome))!;

  it("'Substituir' numa nota passa para a palavra seguinte, também quando a troca contém a procurada (R17b, nº 18)", async () => {
    editor.commands.setContent(
      editorDosBlocos([
        { tipo: "paragrafo", trechos: [{ texto: "Fim" }, { nota: { trechos: [{ texto: "A casa, a casa e a casa." }] } }, { texto: " da casa." }] },
        { tipo: "paragrafo", trechos: [{ texto: "Outra casa." }] },
      ]),
    );
    await abrir("cartao");
    await escrever(campo("Localizar"), "casa");
    await escrever(campo("Substituir por"), "casas", true);
    const nota = () => JSON.stringify(blocosDoEditor(editor.getJSON())[0]);
    const trocar = () => act(async () => botao("Substituir").click());
    await trocar();
    expect(nota()).toContain("A casas, a casa e a casa.");
    expect(conta()).toBe("2 de 5");
    await trocar();
    await trocar();
    expect(nota()).toContain("A casas, a casas e a casas.");
    expect(conta()).toBe("4 de 5");
    await trocar();
    await trocar();
    expect(editor.state.doc.textContent).toBe("Fim da casas.Outra casas.");
  });

  it("acha a palavra no texto da nota e o texto da citação; a citação fica marcada inteira", async () => {
    await abrir("barra");
    await escrever(campo("Localizar no texto"), "casa");
    expect(conta()).toBe("1 de 2");
    await escrever(campo("Localizar no texto"), "citação");
    expect(conta()).toBe("1 de 1");
    const marcada = editor.view.dom.querySelector(".achado-atual");
    expect(marcada?.matches('[data-type="citacao"], .citacao')).toBe(true);
  });

  it("ir até a citação não abre janelinha nenhuma, e o foco fica no Localizar", async () => {
    await abrir("barra");
    await escrever(campo("Localizar no texto"), "citação");
    await act(async () => void campo("Localizar no texto").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(document.activeElement).toBe(campo("Localizar no texto"));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("no cartão, a linha de apoio conta as de fora, e o \"Substituir todos\" troca só no texto e na nota", async () => {
    await abrir("cartao");
    await escrever(campo("Localizar"), "citação");
    expect(div.querySelector(".localizar__apoio")?.textContent).toBe("1 em citação não muda");
    expect(botao("Substituir todos").disabled).toBe(true);
    await escrever(campo("Localizar"), "casa");
    expect(div.querySelector(".localizar__apoio")?.textContent ?? "").toBe("");
    await escrever(campo("Substituir por"), "rua");
    await act(async () => void botao("Substituir todos").click());
    const json = JSON.stringify(editor.getJSON());
    expect(json).toContain("A rua ");
    expect(json).toContain("Uma rua na nota");
  });
});
