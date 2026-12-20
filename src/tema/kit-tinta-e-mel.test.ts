import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CORES, contraste } from "../pecas/contraste";
import { VARIAVEIS_DE_ANTES } from "./variaveis-de-antes";

// A etapa 10 (o kit "tinta e mel", R10a, 20/12/2026): cada cor tem um papel só.
// - Papel: o fundo e as superfícies. Tinta: tudo o que se lê e se aperta (`texto`, `principal`). Mel: só marca (a citação,
//   onde você está, o bloco selecionado, o "Salvo", o favo). Flores: só o que pede atenção (lavanda, papoula, borragem).
// Ficha: documentos/consulta/sistema-de-design.md, seção 2.

/** Todos os arquivos de um tipo dentro de uma pasta, com o caminho a partir da raiz do repositório. */
function arquivos(pasta: string, fins: string[]): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho, fins));
    else if (fins.some((f) => nome.endsWith(f))) saida.push(caminho);
  }
  return saida;
}

const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** As regras de um CSS: o seletor e o corpo. */
function regras(css: string): { seletor: string; corpo: string }[] {
  return [...semComentarios(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ seletor: m[1].trim().replace(/\s+/g, " "), corpo: m[2] }));
}

const CSS = arquivos("src", [".css"]).filter((a) => !a.endsWith("tema.css"));
const TODAS_AS_REGRAS = CSS.flatMap((a) => regras(readFileSync(a, "utf-8")).map((r) => ({ ...r, arquivo: a })));

describe("o kit “tinta e mel”: o que saiu não volta", () => {
  // A lista dos que saíram (a do teste de antes da reforma, com os da etapa 10 no fim).
  const SAIRAM = ["--destaque", "--sobre-destaque", "--interruptor-hover", "--pasta-ambar", "--pasta-ambar-fundo", "--pasta-petroleo", "--pasta-petroleo-fundo"];

  it("os nomes que saíram na etapa 10 estão na lista que barra a volta", () => {
    for (const nome of SAIRAM) expect(VARIAVEIS_DE_ANTES, nome).toContain(nome);
  });

  it("nenhum arquivo de src/ usa as variáveis que saíram nem os azuis antigos (#1248d2, #8eabff)", () => {
    const usos: string[] = [];
    for (const arquivo of arquivos("src", [".css", ".ts", ".tsx", ".svg"])) {
      if (arquivo.endsWith("variaveis-de-antes.ts") || arquivo.endsWith("kit-tinta-e-mel.test.ts")) continue;
      const texto = readFileSync(arquivo, "utf-8");
      for (const nome of SAIRAM) if (new RegExp(`${nome}(?![a-z0-9-])`).test(texto)) usos.push(`${arquivo}: ${nome}`);
      for (const azul of ["#1248d2", "#8eabff"]) if (texto.toLowerCase().includes(azul)) usos.push(`${arquivo}: ${azul}`);
    }
    expect(usos).toEqual([]);
  });

  it("as pastas: mel, azul, verde, rosa, violeta e terra, com a amostra de cada uma no ⋯ e no quadrado", () => {
    const menu = readFileSync("src/estilo/pecas-menu.css", "utf-8");
    const trabalhos = readFileSync("src/estilo/trabalhos.css", "utf-8");
    for (const cor of ["azul", "verde", "rosa", "violeta", "terra"]) {
      expect(menu, cor).toContain(`.ap-menu__amostra[data-cor="${cor}"]::before`);
      expect(trabalhos, cor).toContain(`.tt-pasta__icone[data-cor="${cor}"]`);
    }
    // A mel é a padrão: a regra sem cor usa a mel.
    expect(menu).toMatch(/\.ap-menu__amostra::before \{[^}]*background: var\(--pasta-mel\)/);
    expect(trabalhos).toMatch(/border-radius: var\(--canto-10\);\s*background: var\(--pasta-mel-fundo\);\s*color: var\(--pasta-mel\);/);
  });
});

describe("o kit “tinta e mel”: cada cor no seu papel", () => {
  it("`citacao` só aparece nas regras da citação (e no número da obra do cartão, que é a citação)", () => {
    const fora = TODAS_AS_REGRAS.filter((r) => /var\(--citacao\)/.test(r.corpo) && !/citacao|cartao-numero/.test(r.seletor));
    expect(fora.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
  });

  it("`mudou` só nos dois usos: o valor que a pessoa mudou (e o ⚙ do bloco mudado) e a citação da frase do cursor no modo foco", () => {
    const usos = TODAS_AS_REGRAS.filter((r) => /var\(--mudou\)/.test(r.corpo));
    expect(usos.length).toBeGreaterThan(4);
    const fora = usos.filter((r) => !/data-diferente|\.fn-item__valor|\.foco-frase/.test(r.seletor));
    expect(fora.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
  });

  it("o mel nunca é letra nem fundo de botão", () => {
    const letra = TODAS_AS_REGRAS.filter((r) => /(^|[^-])color: var\(--mel\)/.test(r.corpo));
    expect(letra.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
    const botao = TODAS_AS_REGRAS.filter((r) => /background: var\(--mel\)/.test(r.corpo) && /botao|button|\.ap-botao/.test(r.seletor));
    expect(botao.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
  });

  it("o botão principal, o interruptor ligado, o quadrado e o círculo escolhidos são de tinta (`principal`)", () => {
    const css = CSS.map((a) => semComentarios(readFileSync(a, "utf-8"))).join("\n");
    expect(css).toMatch(/\.ap-botao\[data-variante="principal"\] \{[^}]*background: var\(--principal\);[^}]*color: var\(--sobre-principal\)/);
    expect(css).toMatch(/\.ap-interruptor__entrada:checked ~ \.ap-interruptor__trilho \{[^}]*background: var\(--principal\)/);
    expect(css).toMatch(/\.ap-selecionar\[aria-checked="true"\] \.ap-selecionar__quadrado \{[^}]*background: var\(--principal\)/);
    expect(css).toMatch(/\.ap-escolha-descrita__circulo \{[^}]*border: 5px solid var\(--principal\)/);
  });

  it("onde você está leva o traço de mel e o peso 600 (o mel perto de 2:1 nunca é o único jeito de saber)", () => {
    for (const [arquivo, seletor] of [
      ["src/estilo/moldura.css", ".md-estrutura__item[data-marcado]"],
      ["src/estilo/configuracoes.css", ".cfg-assunto[data-aberto]"],
      ["src/estilo/editor-de-modelo.css", ".em-item[data-marcado]"],
      ["src/estilo/trabalhos.css", '.tt-barra__aba[aria-current="page"]'],
    ]) {
      const rs = regras(readFileSync(arquivo, "utf-8"));
      const propria = rs.find((r) => r.seletor === seletor);
      expect(propria?.corpo, seletor).toMatch(/font-weight: 600/);
      expect(propria?.corpo, seletor).not.toMatch(/background/);
      const traco = rs.find((r) => r.seletor === `${seletor}::before` || r.seletor === `${seletor}::after`);
      expect(traco?.corpo, `${seletor}: o traço`).toMatch(/background: var\(--mel\)/);
      expect(traco?.corpo, `${seletor}: o traço`).toMatch(/(width|height): 3px/);
    }
  });

  it("o foco do teclado e o campo com o cursor são de tinta; o bloco selecionado tem a moldura de mel, sem halo", () => {
    const tema = semComentarios(readFileSync("src/tema/tema.css", "utf-8"));
    expect(tema).toMatch(/--contorno-foco: 2px solid var\(--texto\);/);
    expect(tema).toMatch(/--contorno-bloco: 0 0 0 1px var\(--moldura-do-bloco\);/);
    const campo = regras(readFileSync("src/estilo/pecas-campo.css", "utf-8")).find((r) => r.seletor.startsWith(".ap-campo:is(:focus-within"));
    expect(campo?.corpo).toMatch(/border-color: var\(--texto\)/);
    expect(campo?.corpo).toMatch(/box-shadow: var\(--contorno-campo\)/);
  });
});

describe("o kit “tinta e mel”: o contraste da tabela", () => {
  /** [letra, fundo]: os pares de letra da tabela da seção 2 da ficha. */
  const PARES: [string, string][] = [
    ...["fundo", "superficie", "campo", "marcado", "hover", "hover-marcado", "hover-linha", "escolhida", "etiqueta", "selecao", "citacao", "tabela-cabecalho", "achado", "achado-atual", "hover-perigo", "moldura-previa"].map((f): [string, string] => ["texto", f]),
    ...["fundo", "superficie", "campo", "marcado", "hover", "etiqueta", "tabela-cabecalho"].map((f): [string, string] => ["texto-2", f]),
    ["sobre-principal", "principal"],
    ["sobre-principal", "principal-hover"],
    ["mudou", "superficie"],
    ["mudou", "fundo"],
    ["mudou", "campo"],
    ["folha-letra", "folha"],
    ["sobre-perigo", "perigo"],
    ["perigo", "superficie"],
    ["falta-letra", "falta-fundo"],
    ...["mel", "azul", "verde", "rosa", "violeta", "terra"].map((p): [string, string] => [`pasta-${p}`, `pasta-${p}-fundo`]),
  ];

  for (const tema of ["claro", "escuro"] as const) {
    it(`${tema}: todo par de letra passa de 4,5:1`, () => {
      const abaixo = PARES.map(([a, b]) => ({ par: `${a} sobre ${b}`, razao: contraste(CORES[tema].get(a)!, CORES[tema].get(b)!) })).filter((p) => !(p.razao >= 4.5));
      expect(abaixo).toEqual([]);
    });
  }

  it("as duas exceções do modo foco ficam acima de 2:1, e o mel do claro fica perto de 2:1, de propósito", () => {
    for (const tema of ["claro", "escuro"] as const) {
      expect(contraste(CORES[tema].get("foco-outros")!, CORES[tema].get("fundo")!)).toBeGreaterThan(2);
      expect(contraste(CORES[tema].get("foco-citacao-fora")!, CORES[tema].get("fundo")!)).toBeGreaterThan(2);
    }
    expect(contraste(CORES.claro.get("mel")!, CORES.claro.get("superficie")!)).toBeLessThan(2.5);
  });
});

describe("o kit “tinta e mel”: sobre a folha branca valem as cores do claro, também no tema escuro", () => {
  const tema = semComentarios(readFileSync("src/tema/tema.css", "utf-8"));
  const inicio = tema.indexOf(':root,\n:root[data-tema="claro"]');
  const seletorDoClaro = tema.slice(inicio, tema.indexOf("{", inicio));
  const folhas = seletorDoClaro
    .split(",")
    .map((s) => s.trim())
    .filter((s) => !s.startsWith(":root"));

  it("a lista das folhas mora num lugar só: o seletor do tema claro", () => {
    expect(folhas.length).toBeGreaterThan(4);
    expect(folhas).toContain(".tt-cartao__previa"); // o carregando pequeno nas prévias de Trabalhos
    expect(folhas).toContain(".pb-folha"); // a barra na amostra do parágrafo, nas Configurações
    expect(folhas).toContain(".previa-folha"); // a seleção na Prévia
    // E o bloco do claro é o único lugar: nenhum CSS de tela redefine cor para a folha no escuro.
    for (const r of TODAS_AS_REGRAS) expect(`${r.arquivo}: ${r.seletor}`).not.toMatch(/data-tema="escuro"\][^,]*(previa-folha|pb-folha|tt-cartao__previa|cm-folha)/);
  });

  it("toda regra com o fundo `folha` (que não seja uma imagem) está na lista, ou mora dentro de uma folha da lista", () => {
    const fora = TODAS_AS_REGRAS.filter((r) => /background: var\(--folha\)/.test(r.corpo))
      .flatMap((r) => r.seletor.split(",").map((s) => ({ arquivo: r.arquivo, s: s.trim() })))
      .filter(({ s }) => !/\bimg$/.test(s))
      .filter(({ s }) => !folhas.some((f) => s === f || s.startsWith(`${f} `) || s.startsWith(`${f}[`) || s.startsWith(`${f}:`)) && !folhas.some((f) => s.includes(`${f} `)));
    expect(fora.map((f) => `${f.arquivo}: ${f.s}`)).toEqual([]);
  });
});
