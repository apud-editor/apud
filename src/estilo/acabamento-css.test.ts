// O acabamento de base (R19a): a barra de rolagem fina, o toque, a margem das quatro abas e os campos da barra sem caixa.
// O jsdom não desenha: aqui se confere o que está escrito no CSS; o desenho se vê no Chrome e na prova do Windows.

import { describe, expect, it } from "vitest";
import { lerOEstilo, nomesDoIndice } from "./ler-o-estilo";

const css = lerOEstilo().replace(/\/\*[\s\S]*?\*\//g, "");
/** O corpo da primeira regra com este seletor, escrito sozinho no começo da linha. */
const regra = (seletor: string) => {
  const i = css.indexOf(`\n${seletor} {`);
  expect(i, seletor).toBeGreaterThanOrEqual(0);
  return css.slice(i, css.indexOf("}", i));
};

describe("a barra de rolagem", () => {
  it("é a do Apud, em todo lugar: 12 px de área, sem trilho e com o polegar de pontas redondas", () => {
    expect(nomesDoIndice()).toContain("rolagem.css");
    expect(regra("::-webkit-scrollbar")).toMatch(/width:\s*12px/);
    expect(regra("::-webkit-scrollbar-thumb")).toMatch(/border:\s*3px solid transparent/);
    expect(regra("::-webkit-scrollbar-thumb")).toMatch(/background-clip:\s*content-box/);
  });

  // No WebView2 (Chromium), uma destas duas propriedades desliga a ::-webkit-scrollbar e volta a barra do Windows.
  it("nenhuma regra usa scrollbar-color, nem scrollbar-width além do “none” do modo foco", () => {
    expect(css).not.toMatch(/scrollbar-color\s*:/);
    expect([...css.matchAll(/scrollbar-width\s*:\s*([a-z-]+)/g)].map((m) => m[1]).filter((v) => v !== "none")).toEqual([]);
  });
});

describe("o toque", () => {
  it("só existe com movimento: nada muda devagar nem afunda com “Reduzir o movimento”", () => {
    const toque = css.slice(css.indexOf(":where(.ap-botao, .ap-botao-de-icone, .ap-marca-de-estado") - 80, css.indexOf("/* A etapa 6") > 0 ? css.indexOf("/* A etapa 6") : undefined);
    const seletores = [...toque.matchAll(/(^|\n)(:where\(html[^{]*)\{[^}]*?(scale: 0\.98|transition:)/g)].map((m) => m[2]);
    expect(seletores.length).toBeGreaterThanOrEqual(2);
    for (const s of seletores) for (const um of s.split(",\n")) expect(um.trim().startsWith(':where(html:not([data-movimento="reduzido"]))'), um).toBe(true);
    expect(css).toMatch(/scale:\s*0\.98/);
  });
});

describe("as quatro abas com a mesma margem", () => {
  it("o miolo não tem largura máxima, e a esquerda é de 40 px; à direita, 28 px mais os 12 da barra, sempre reservados", () => {
    expect(regra(".tt-conteudo__miolo")).not.toMatch(/max-width/);
    expect(regra(".tt-conteudo__miolo")).toMatch(/padding:\s*36px var\(--esp-28\) 96px 40px/);
    expect(css).not.toMatch(/\.tt-conteudo:has\(\.vazio-de-aba\)/);
    expect(regra(".ob-corpo")).toMatch(/padding:\s*36px 40px/);
  });
});

describe("o cabeçalho, a Estrutura e os campos da barra", () => {
  it("o nome do trabalho tem a largura do texto, e o selo vem logo depois", () => {
    expect(regra(".md-cabecalho__nome")).toMatch(/field-sizing:\s*content/);
  });
  it("a Estrutura tem 12 px de cada lado, com o lugar da barra reservado", () => {
    expect(regra(".md-estrutura__lista")).toMatch(/scrollbar-gutter:\s*stable/);
    expect(regra(".md-estrutura__lista")).toMatch(/padding:\s*var\(--esp-8\) 0 var\(--esp-8\) var\(--esp-12\)/);
  });
  it("o campo da barra fica sem contorno nem fundo, menos com o foco ou o menu aberto", () => {
    expect(regra('.md-barra__campo > .ap-campo:not(:focus-within, :has([aria-expanded="true"]))')).toMatch(/border-color:\s*transparent;\s*background:\s*transparent/);
  });
});

// R19a-2: a 1279 × 752 (a tela do Francisco) as obras de "Comece por uma obra" ficavam cortadas. Os vãos eram margens fixas.
describe("a primeira tela das Anotações cabe na janela", () => {
  const tela = ".an-primeira:has(> .an-comece)";
  it("os dois vãos, o de cima e o que separa as obras, encolhem quando falta altura, até 24 px", () => {
    expect(regra(`${tela}::before`)).toMatch(/flex:\s*0 1 max\(var\(--esp-24\), calc\(50vh - 200px\)\);[\s\S]*min-height:\s*var\(--esp-24\)/);
    expect(regra(`${tela}::after`)).toMatch(/flex:\s*0 1 64px;[\s\S]*min-height:\s*var\(--esp-24\)/);
    expect(regra(`${tela} > .ap-vazio`)).toMatch(/margin-top:\s*0/);
    expect(regra(`${tela} > .an-comece`)).toMatch(/margin-top:\s*0/);
  });
});

describe("o subscrito na tela (R23)", () => {
  it("não afasta as linhas do parágrafo", () => {
    expect(regra("sub")).toMatch(/line-height:\s*0/);
  });
});
