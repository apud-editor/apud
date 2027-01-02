// @vitest-environment jsdom
// A Abertura em cartões (R6c): o "+" entre os elementos e entre as linhas da folha, a quebra de página que se tira com o ✕,
// o Delete no cartão selecionado (com o aviso e o "Desfazer"), o sumário com os títulos do texto e a barra de ferramentas
// que segue o cursor na Abertura (M-10). O desenho (as cores, o "+" que aparece com o mouse) é conferido no Chrome.

import { readFileSync } from "node:fs";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type Bloco } from "../documento/modelo";
import type { Editor } from "@tiptap/core";
import { colarNoCampo } from "../editor/colar-no-campo";
import { focoNaAbertura } from "../editor/foco-na-abertura";
import { ImagensNoEditor } from "../editor/imagens";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import AberturaEmBlocos, { SumarioNaTela } from "./AberturaEmBlocos";
import type { PedidoDaAbertura } from "./pecas-da-abertura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarPerfil("abnt.txt");
const dados = { ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"], instituicao: "Univali" };
const abertura = (p: Partial<Abertura>): Abertura => ({ ...aberturaVazia(), ...p });

describe("a Abertura em cartões", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let atual: Abertura;
  let mudar: (fazer: (a: Abertura) => Abertura) => void;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => limparOsAvisos());
    act(() => raiz.unmount());
    div.remove();
    document.body.innerHTML = "";
  });

  /** A Abertura com o estado de verdade: o que ela muda, ela desenha de novo. */
  function ComEstado({ inicial, aoIrAoTitulo, lerBlocos, pedidoDaPeca }: { inicial: Abertura; aoIrAoTitulo?: (i: number) => void; lerBlocos?: () => Bloco[]; pedidoDaPeca?: { n: number; pedido: PedidoDaAbertura } | null }) {
    const [a, setA] = useState(inicial);
    atual = a;
    mudar = (fazer) => setA(fazer);
    return (
      <>
        <AberturaEmBlocos
          abertura={a}
          dados={dados}
          nomeDaNorma="ABNT"
          modelo={abnt.modelo}
          aoMudar={(fazer) => setA((x) => fazer(x))}
          aoMudarDados={() => {}}
          imagens={new ImagensNoEditor(() => [], () => {})}
          abertaDeInicio
          aoIrAoTitulo={aoIrAoTitulo}
          lerBlocos={lerBlocos}
          pedidoDaPeca={pedidoDaPeca}
        />
        <LugarDosAvisos />
      </>
    );
  }
  const montar = async (a: Abertura, extra: { aoIrAoTitulo?: (i: number) => void; lerBlocos?: () => Bloco[]; pedidoDaPeca?: { n: number; pedido: PedidoDaAbertura } | null } = {}) => act(async () => raiz.render(<ComEstado inicial={a} {...extra} />));
  const tipos = () => atual.blocos.map((b) => b.tipo);
  const bloco = (nome: string) => div.querySelector<HTMLElement>(`.ab-bloco[data-etiqueta="${nome}"]`)!;
  const botao = (rotulo: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${rotulo}"]`);
  const linhasDoMenu = () => Array.from(document.querySelectorAll<HTMLElement>(".ap-menu [role^='menuitem']"));
  const escolher = async (texto: string) => {
    const linha = linhasDoMenu().find((l) => l.textContent?.trim() === texto);
    expect(linha, `"${texto}" no menu: ${linhasDoMenu().map((l) => l.textContent).join(" | ")}`).toBeDefined();
    await act(async () => linha!.click());
  };

  it("todo campo de um resumo leva o idioma dele, para o corretor, também depois de trocado (R27o-1, item 14)", async () => {
    await montar(abertura({ blocos: [{ tipo: "resumo", idioma: "en", paragrafos: [], palavrasChave: ["one"], titulo: "A title" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: ["um"] }, { tipo: "resumo", idioma: "outro", rotulo: "Резюме", paragrafos: [], palavrasChave: [] }] }));
    const idiomas = () => [...div.querySelectorAll(".ab-bloco")].map((b) => [...b.querySelectorAll("input, textarea, [contenteditable]")].map((c) => c.getAttribute("lang")));
    expect(idiomas()).toEqual([["en", "en", "en"], ["pt-BR", "pt-BR"], ["", "", "", "", ""]]);
    await act(async () => mudar((x) => ({ ...x, blocos: x.blocos.map((b, i) => (i ? b : ({ ...b, idioma: "es" } as typeof b))) })));
    expect(idiomas()[0]).toEqual(["es", "es", "es"]);
  });

  it("as palavras-chave e o título do resumo noutro idioma crescem com o texto; o Enter não cria linha e a quebra colada vira espaço (R18a)", async () => {
    await montar(abertura({ blocos: [{ tipo: "resumo", idioma: "en-US", paragrafos: [], palavrasChave: ["one"], titulo: "A title" }] }));
    const campo = (rotulo: RegExp) => Array.from(div.querySelectorAll<HTMLElement>(".ab-linha")).find((l) => rotulo.test(l.textContent!))!.querySelector<HTMLTextAreaElement>("textarea, .campo-do-titulo")!;
    const escrever = async (el: HTMLTextAreaElement, texto: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(el, texto);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
    for (const rotulo of [/Keywords/, /Título neste idioma/]) {
      const ev = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      await act(async () => void campo(rotulo).dispatchEvent(ev));
      expect(ev.defaultPrevented).toBe(true);
    }
    await escrever(campo(/Keywords/), "health;\r\n school");
    expect(campo(/Keywords/).value).toBe("health; school");
    // O título é um editorzinho desde a R27e-3 (ele aceita fórmula): cola-se nele.
    const titulo = campo(/Título neste idioma/) as HTMLElement as HTMLElement & { editor: Editor };
    await act(async () => void titulo.editor.commands.selectAll());
    await act(async () => void colarNoCampo(titulo.editor, { html: "", texto: "A longer\ntitle", soTexto: false }, { jeito: "unico" }));
    expect(atual.blocos[0]).toMatchObject({ palavrasChave: ["health", "school"], titulo: "A longer title" });
    expect(readFileSync("src/estilo/abertura.css", "utf-8")).toMatch(/\.ab-linha textarea \{[^}]*field-sizing: content;/);
  });

  it("o “+” entre dois cartões oferece o que a norma põe ali, e o elemento entra naquele lugar", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }] }));
    // Antes da capa não cabe nada (ela é a primeira da norma): o vão fica sem "+".
    expect(botao("Pôr antes do primeiro elemento")).toBeNull();
    await act(async () => botao("Pôr depois de Folha de rosto")!.click());
    const nomes = linhasDoMenu().map((l) => l.textContent?.trim());
    expect(nomes).toContain("Dedicatória");
    expect(nomes).toContain("Resumo (Português)");
    // O que a norma põe antes da folha de rosto não aparece neste vão.
    expect(nomes).not.toContain("Capa");
    await escolher("Dedicatória");
    expect(tipos()).toEqual(["capa", "folhaDeRosto", "dedicatoria", "sumario"]);
  });

  // R8c, linha 24: entre duas faixas com linhas havia dois "+" quase no mesmo lugar (o do fim da de cima e o do começo da de baixo).
  // O mouse alcança só o do fim da de cima; o do começo da de baixo fica para o Tab.
  it("entre duas faixas com linhas, só o “+” do fim da de cima é do mouse; o do começo da de baixo é do Tab", async () => {
    await montar(abertura({ blocos: [{ tipo: "folhaDeRosto" }] }));
    const faixas = Array.from(div.querySelectorAll<HTMLElement>(".ab-faixa:not(.vazia)"));
    expect(faixas.length).toBeGreaterThanOrEqual(2);
    const maisDoComeco = (f: HTMLElement) => f.querySelector<HTMLElement>(".ab-mais");
    expect(maisDoComeco(faixas[0])?.classList.contains("so-teclado")).toBe(false);
    for (const f of faixas.slice(1)) expect(maisDoComeco(f)?.classList.contains("so-teclado")).toBe(true);
    // O do fim de cada faixa (depois da última linha) continua com o mouse.
    for (const f of faixas) {
      const todos = Array.from(f.querySelectorAll<HTMLElement>(".ab-mais"));
      expect(todos[todos.length - 1].classList.contains("so-teclado")).toBe(false);
    }
  });

  it("o círculo do “+” escondido não pega o mouse (ele cobria a linha de cima e a de baixo), e o CSS dá a ele 24 × 24 px", () => {
    const css = readFileSync("src/estilo/abertura.css", "utf-8");
    expect(css).toMatch(/\.ab-mais__botao \{[^}]*pointer-events: none;/);
    expect(css).toMatch(/\.ab-mais:hover > \.ab-mais__botao,[^{]*\{\s*pointer-events: auto;/);
    expect(css).toMatch(/\.ab-mais__botao::after \{[^}]*inset: -2px;/);
    expect(css).toMatch(/\.ab-mais\.so-teclado:not\(:focus-within\) \{\s*pointer-events: none;/);
  });

  // R8c, linha 58: o que se escolhe no Inserir ou na “/” chega aqui como um pedido.
  it("um pedido de peça (do Inserir ou da “/”) põe o elemento no lugar da norma, leva até o que já existe e abre as escolhas do Resumo", async () => {
    const a = abertura({ blocos: [{ tipo: "capa" }, { tipo: "sumario" }] });
    await montar(a, { pedidoDaPeca: { n: 1, pedido: { acao: "adicionar", tipo: "dedicatoria" } } });
    expect(tipos()).toEqual(["capa", "dedicatoria", "sumario"]);
    await act(async () => raiz.unmount());
    raiz = createRoot(div);
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "dedicatoria", paragrafos: [] }, { tipo: "sumario" }] }), { pedidoDaPeca: { n: 1, pedido: { acao: "ir", indice: 1 } } });
    expect(tipos()).toEqual(["capa", "dedicatoria", "sumario"]);
    // (O foco no elemento é conferido no Chrome: o jsdom não foca o campo do TipTap.)
    await act(async () => raiz.unmount());
    raiz = createRoot(div);
    await montar(a, { pedidoDaPeca: { n: 1, pedido: { acao: "escolher", segunda: "idiomas" } } });
    expect(tipos()).toEqual(["capa", "sumario"]);
    expect(document.querySelector(".ab-listas")).not.toBeNull();
  });

  // R27o-1, item 15: com o cursor no texto, nada se via. O `.ab-engrenagem` (um span) não recebe foco, com a Abertura já aberta o
  // "ir até" não redesenhava nada, e a folha ficava onde estava.
  it("“ir até” uma lista leva o foco ao ⚙ dela e a traz à vista, também com a Abertura já aberta", async () => {
    const folha = document.createElement("main");
    folha.className = "folha";
    document.body.append(folha);
    folha.append(div);
    const levados: Element[] = [];
    const antes = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function () {
      levados.push(this);
    };
    const caixa = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return this.matches("main.folha") ? new DOMRect(0, 100, 800, 600) : new DOMRect(0, -5000, 800, 40);
    });
    try {
      const a = abertura({ blocos: [{ tipo: "capa" }, { tipo: "listaDeTabelas" }, { tipo: "sumario" }] });
      await montar(a);
      await montar(a, { pedidoDaPeca: { n: 1, pedido: { acao: "ir", indice: 1 } } });
      await act(async () => new Promise((f) => setTimeout(f, 400)));
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Ajustes: Lista de tabelas");
      expect(levados[0].className).toBe("ab-divisor");
      expect(levados.at(-1)).toBe(bloco("Lista de tabelas"));
    } finally {
      caixa.mockRestore();
      Element.prototype.scrollIntoView = antes;
    }
  });

  it("a quebra que se tira tem o ✕; tirada, o “+” daquele vão oferece pôr a quebra de volta", async () => {
    await montar(abertura({ blocos: [{ tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }, { tipo: "resumo", idioma: "en", paragrafos: [], palavrasChave: [] }] }));
    const lugarDoIngles = bloco("Resumo (Inglês)").parentElement!;
    expect(lugarDoIngles.querySelector(".ab-pagina-nova")).not.toBeNull();
    await act(async () => botao("Tirar a quebra de página antes de Resumo (Inglês)")!.click());
    expect(bloco("Resumo (Inglês)").parentElement!.querySelector(".ab-pagina-nova")).toBeNull();
    await act(async () => botao("Pôr depois de Resumo (Português)")!.click());
    await escolher("Quebra de página");
    expect(bloco("Resumo (Inglês)").parentElement!.querySelector(".ab-pagina-nova")).not.toBeNull();
  });

  it("a quebra fixa (depois de uma folha inteira) leva o cadeado e não se tira", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }] }));
    const quebra = bloco("Folha de rosto").parentElement!.querySelector(".ab-pagina-nova")!;
    expect(quebra.className).toContain("fixa");
    expect(quebra.textContent).toBe("Quebra de página");
    expect(quebra.querySelector("button")).toBeNull();
    expect(quebra.querySelector("svg")).not.toBeNull();
  });

  it("Delete no cartão selecionado tira o elemento, com o aviso e o “Desfazer”", async () => {
    await montar(abertura({ blocos: [{ tipo: "folhaDeRosto" }, { tipo: "dedicatoria", paragrafos: [] }] }));
    const cartao = bloco("Dedicatória");
    await act(async () => cartao.focus());
    await act(async () => void cartao.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true })));
    expect(tipos()).toEqual(["folhaDeRosto"]);
    expect(document.body.textContent).toContain("Dedicatória saiu da abertura.");
    const desfazer = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Desfazer")!;
    await act(async () => desfazer.click());
    expect(tipos()).toEqual(["folhaDeRosto", "dedicatoria"]);
  });

  it("W34: o ⚙ da peça mostra “Tirar da abertura” à vista, sem o “⋯”, e o clique tira a peça", async () => {
    await montar(abertura({ blocos: [{ tipo: "folhaDeRosto" }, { tipo: "epigrafe", paragrafos: [], autoria: "" }] }));
    await act(async () => botao("Ajustes: Epígrafe")!.click());
    const janelinha = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(janelinha).toBeTruthy();
    expect(janelinha.querySelector('button[aria-label="Mais ações"]')).toBeNull();
    const tirar = Array.from(janelinha.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === "Tirar da abertura")!;
    expect(tirar).toBeTruthy();
    expect(tirar.closest("[hidden]")).toBeNull();
    await act(async () => tirar.click());
    expect(tipos()).toEqual(["folhaDeRosto"]);
  });

  it("o Delete com o cursor num campo do cartão apaga a letra, não o cartão", async () => {
    await montar(abertura({ blocos: [{ tipo: "epigrafe", paragrafos: [], autoria: "Rubem Alves" }] }));
    const campo = bloco("Epígrafe").querySelector("input")!;
    await act(async () => void campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true })));
    expect(tipos()).toEqual(["epigrafe"]);
  });

  it("o “+” da folha (capa) põe um dado que falta, e a logo continua no menu depois da primeira, ao lado dela (R27o-4)", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }] }));
    await act(async () => botao("Pôr uma linha no Topo, no começo")!.click());
    const nomes = linhasDoMenu().map((l) => l.textContent?.trim());
    expect(nomes).toContain("Texto só nesta folha");
    expect(nomes.some((n) => n?.startsWith("Logo"))).toBe(true);
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    const comLogo = abertura({ blocos: [{ tipo: "capa", faixas: { topo: [{ tipo: "logo", imagem: "x" }], meio: [], pe: [] } }] });
    await act(async () => raiz.unmount());
    raiz = createRoot(div);
    await montar(comLogo);
    await act(async () => botao("Pôr uma linha no Topo, no começo")!.click());
    expect(linhasDoMenu().some((l) => l.textContent?.trim().startsWith("Logo"))).toBe(true);
  });

  it("com o cursor num campo de um cartão, a barra de ferramentas segue o cursor (M-10): o nome do elemento e o campo", async () => {
    await montar(abertura({ blocos: [{ tipo: "dedicatoria", paragrafos: [] }] }));
    const campo = bloco("Dedicatória").querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => campo.focus());
    const foco = focoNaAbertura.ler();
    expect(foco?.nome).toBe("Dedicatória");
    expect(foco?.campo).toBeTruthy();
    // O foco no texto (fora da Abertura, na folha) devolve a barra ao texto.
    const folha = document.createElement("main");
    folha.className = "folha";
    const noTexto = document.createElement("div");
    noTexto.tabIndex = 0;
    folha.append(noTexto);
    document.body.append(folha);
    await act(async () => noTexto.focus());
    expect(focoNaAbertura.ler()).toBeNull();
  });
});

describe("o sumário na tela (M-34)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  it("mostra os títulos do texto, um degrau por nível, e o clique leva ao título", async () => {
    const blocos: Bloco[] = [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      { tipo: "paragrafo", trechos: [{ texto: "texto" }] },
      { tipo: "titulo", nivel: 2, trechos: [{ texto: "Objetivos" }] },
    ] as Bloco[];
    const ir = vi.fn();
    await act(async () => raiz.render(<SumarioNaTela lerBlocos={() => blocos} aoIrAoTitulo={ir} />));
    const linhas = Array.from(div.querySelectorAll("li"));
    expect(linhas.map((l) => [l.dataset.nivel, l.textContent])).toEqual([
      ["1", "Introdução"],
      ["2", "Objetivos"],
    ]);
    await act(async () => linhas[1].querySelector("button")!.click());
    expect(ir).toHaveBeenCalledWith(2);
  });

  it("sem títulos no texto, diz que não há nenhum", async () => {
    await act(async () => raiz.render(<SumarioNaTela lerBlocos={() => []} />));
    expect(div.textContent).toBe("Nenhum título no texto ainda.");
  });
});
