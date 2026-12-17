// @vitest-environment jsdom
// A Abertura em cartões (R6c): o "+" entre os elementos e entre as linhas da folha, a quebra de página que se tira com o ✕,
// o Delete no cartão selecionado (com o aviso e o "Desfazer"), o sumário com os títulos do texto e a barra de ferramentas
// que segue o cursor na Abertura (M-10). O desenho (as cores, o "+" que aparece com o mouse) é conferido no Chrome.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type Bloco } from "../documento/modelo";
import { focoNaAbertura } from "../editor/foco-na-abertura";
import { ImagensNoEditor } from "../editor/imagens";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import AberturaEmBlocos, { SumarioNaTela } from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarPerfil("abnt.txt");
const dados = { ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"], instituicao: "Univali" };
const abertura = (p: Partial<Abertura>): Abertura => ({ ...aberturaVazia(), ...p });

describe("a Abertura em cartões", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let atual: Abertura;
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
  function ComEstado({ inicial, aoIrAoTitulo, lerBlocos }: { inicial: Abertura; aoIrAoTitulo?: (i: number) => void; lerBlocos?: () => Bloco[] }) {
    const [a, setA] = useState(inicial);
    atual = a;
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
        />
        <LugarDosAvisos />
      </>
    );
  }
  const montar = async (a: Abertura, extra: { aoIrAoTitulo?: (i: number) => void; lerBlocos?: () => Bloco[] } = {}) => act(async () => raiz.render(<ComEstado inicial={a} {...extra} />));
  const tipos = () => atual.blocos.map((b) => b.tipo);
  const bloco = (nome: string) => div.querySelector<HTMLElement>(`.ab-bloco[data-etiqueta="${nome}"]`)!;
  const botao = (rotulo: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${rotulo}"]`);
  const linhasDoMenu = () => Array.from(document.querySelectorAll<HTMLElement>(".ap-menu [role^='menuitem']"));
  const escolher = async (texto: string) => {
    const linha = linhasDoMenu().find((l) => l.textContent?.trim() === texto);
    expect(linha, `"${texto}" no menu: ${linhasDoMenu().map((l) => l.textContent).join(" | ")}`).toBeDefined();
    await act(async () => linha!.click());
  };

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

  it("a quebra que se tira tem o ✕; tirada, o “+” daquele vão oferece pôr a quebra de volta", async () => {
    await montar(abertura({ blocos: [{ tipo: "resumo", idioma: "pt-BR", trechos: [], palavrasChave: [] }, { tipo: "resumo", idioma: "en", trechos: [], palavrasChave: [] }] }));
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
    expect(quebra.textContent).toBe("quebra de página");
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

  it("o Delete com o cursor num campo do cartão apaga a letra, não o cartão", async () => {
    await montar(abertura({ blocos: [{ tipo: "epigrafe", paragrafos: [], autoria: "Rubem Alves" }] }));
    const campo = bloco("Epígrafe").querySelector("input")!;
    await act(async () => void campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true })));
    expect(tipos()).toEqual(["epigrafe"]);
  });

  it("o “+” da folha (capa) põe um dado que falta, e só oferece a logo quando a folha não tem uma", async () => {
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
    expect(linhasDoMenu().some((l) => l.textContent?.trim().startsWith("Logo"))).toBe(false);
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
