import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CORES, contraste } from "../pecas/contraste";
import { VARIAVEIS_DE_ANTES } from "./variaveis-de-antes";

// A etapa 10 (o kit "tinta e mel", R10a, 20/12/2026): cada cor tem um papel só.
// - Papel: o fundo e as superfícies, em cinza puro. Tinta: tudo o que se lê e se aperta (`texto`, `principal`). Mel (R10e: só
//   em quatro lugares): a marca (o favo, o "Salvo"), onde você está, a letra da citação e do valor mudado, e a pasta Mel. Flores: só o que pede atenção (lavanda, papoula, borragem).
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
  it("`citacao` (a letra) e `citacao-marcada` (o fundo) só aparecem nas regras da citação (e no número da obra do cartão, que é a citação)", () => {
    const fora = TODAS_AS_REGRAS.filter((r) => /var\(--citacao(-marcada)?\)/.test(r.corpo) && !/citacao|cartao-numero/.test(r.seletor));
    expect(fora.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
  });

  it("a citação é só a letra: `citacao` nunca é fundo, e `citacao-marcada` nunca é letra", () => {
    const fundo = TODAS_AS_REGRAS.filter((r) => /background(-color)?: var\(--citacao\)/.test(r.corpo));
    expect(fundo.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
    const letra = TODAS_AS_REGRAS.filter((r) => /(^|[^-])color: var\(--citacao-marcada\)/.test(r.corpo));
    expect(letra.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
  });

  it("nenhuma cor neutra tem tom: os três canais são iguais (é o que impede o amarelado de voltar)", () => {
    const NEUTRAS = ["fundo", "superficie", "campo", "linha", "linha-leve", "borda", "texto", "texto-2", "icone", "principal", "sobre-principal", "principal-hover", "moldura-do-bloco", "marcado", "hover", "hover-marcado", "hover-linha", "escolhida", "etiqueta", "selecao", "moldura-previa", "atras-da-folha", "folha", "folha-letra", "tabela-cabecalho", "tabela-linha", "quebra", "linha-mais", "foco-outros", "apagado", "apagado-fundo"];
    const tom: string[] = [];
    for (const tema of ["claro", "escuro"] as const) {
      for (const nome of NEUTRAS) {
        const v = CORES[tema].get(nome);
        const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v ?? "");
        if (!m || !(m[1] === m[2] && m[2] === m[3])) tom.push(`${tema}: ${nome} = ${v}`);
      }
    }
    expect(tom).toEqual([]);
  });

  it("`var(--mel)` só aparece na marca, e o traço (`traco-lugar`, mel no tema comum) só em “onde você está” e nas marcas de arrastar e ajustar", () => {
    // [arquivo, seletor]: a lista é o que pode ser mel. Julgue pela regra: se não é marca nem lugar, sai.
    const PODE: [string, RegExp][] = [
      ["src/estilo/trabalhos.css", /tt-barra__aba|tt-lugar\[data-marcado\]/], // onde você está: a aba e a coluna de Trabalhos (R21)
      ["src/estilo/moldura.css", /md-estrutura__item/], // onde você está: a Estrutura
      ["src/estilo/configuracoes.css", /cfg-assunto|amostra|pb-|cfg-barra|barra/], // onde você está e as marcas da amostra
      ["src/estilo/editor-de-modelo.css", /em-item/], // onde você está: o Editor de modelo
      ["src/estilo/obras.css", /ob-linha\[data-aberta\]/], // onde você está: a obra aberta no painel da Biblioteca (R15g)
      ["src/estilo/anotacoes.css", /an-item|data-chegou/], // onde você está: a lista das anotações (R15c) e a que acabou de chegar à coluna (R15d)
      ["src/estilo/texto-do-editor.css", /linha-de-soltura|linha-do-mais|barras-do-alcance|ProseMirror-selectednode|citacao-aberta|onde-o-trecho-cai/], // onde o trecho anotado cai (R15d), arrastar, ajustar, onde o parágrafo entra (R14g), a citação selecionada e a aberta (R14g)
      ["src/estilo/tabela-e-figura.css", /divisa|data-soltar|recebe-imagem/], // a divisa da coluna da tabela; onde a imagem arrastada cai e a figura que recebe um arquivo (R26b)
      ["src/estilo/trabalhos.css", /data-alvo/], // a pasta que recebe o que se arrasta (R14e)
    ];
    // R25: a marca continua em mel; o resto passa pelo traço, que "Mais contraste" troca por `texto`.
    const marca = TODAS_AS_REGRAS.filter((r) => /var\(--mel\)/.test(r.corpo) && !r.arquivo.replace(/\\/g, "/").startsWith("src/marca/"));
    expect(marca.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
    const fora = TODAS_AS_REGRAS.filter((r) => /var\(--traco-lugar\)/.test(r.corpo)).filter((r) => !PODE.some(([arq, sel]) => r.arquivo.replace(/\\/g, "/").startsWith(arq) && sel.test(r.seletor)));
    expect(fora.map((r) => `${r.arquivo}: ${r.seletor}`)).toEqual([]);
  });

  it("`mudou` só nos dois usos: o valor que a pessoa mudou (e o ⚙ do bloco mudado e o “2 mudadas” das Configurações) e a citação da frase do cursor no modo foco", () => {
    const usos = TODAS_AS_REGRAS.filter((r) => /var\(--mudou\)/.test(r.corpo));
    expect(usos.length).toBeGreaterThan(4);
    const fora = usos.filter((r) => !/data-diferente|\.fn-item__valor|\.foco-frase|\.cfg-mudadas/.test(r.seletor));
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

  it("onde você está leva o traço de mel, o peso 600 e (nas listas do lado) o fundo `marcado` (o mel perto de 2:1 nunca é o único jeito de saber)", () => {
    for (const [arquivo, seletor] of [
      ["src/estilo/moldura.css", ".md-estrutura__item[data-marcado]"],
      ["src/estilo/configuracoes.css", ".cfg-assunto[data-aberto]"],
      ["src/estilo/editor-de-modelo.css", ".em-item[data-marcado]"],
      ["src/estilo/anotacoes.css", ".an-item[data-marcado]"],
      ["src/estilo/trabalhos.css", '.tt-barra__aba[aria-current="page"]'],
      ["src/estilo/trabalhos.css", ".tt-lugar[data-marcado]"],
    ]) {
      const rs = regras(readFileSync(arquivo, "utf-8"));
      const propria = rs.find((r) => r.seletor === seletor);
      expect(propria?.corpo, seletor).toMatch(/font-weight: 600/);
      // R10e: nas três listas do lado o item atual ganha o fundo `marcado`; a aba do alto fica sem fundo.
      if (seletor.startsWith(".tt-barra__aba")) expect(propria?.corpo, seletor).not.toMatch(/background/);
      else {
        expect(propria?.corpo, seletor).toMatch(/background: var\(--marcado\)/);
        const hover = rs.find((r) => r.seletor.startsWith(`${seletor}:hover`));
        expect(hover?.corpo, `${seletor}: o mouse em cima`).toMatch(/background: var\(--hover-marcado\)/);
      }
      // Na aba do alto o traço é um elemento (R14e: ele desliza de uma aba para a outra).
      const traco = rs.find((r) => r.seletor === `${seletor}::before` || r.seletor === `${seletor}::after` || r.seletor === `${seletor} > .tt-barra__traco`);
      expect(traco?.corpo, `${seletor}: o traço`).toMatch(/background: var\(--traco-lugar\)/);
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
    ...["fundo", "superficie", "campo", "marcado", "hover", "hover-marcado", "hover-linha", "escolhida", "etiqueta", "selecao", "tabela-cabecalho", "achado", "achado-atual", "hover-perigo", "moldura-previa"].map((f): [string, string] => ["texto", f]),
    ...["fundo", "superficie", "campo", "marcado", "hover", "etiqueta", "tabela-cabecalho"].map((f): [string, string] => ["texto-2", f]),
    // R10e: a citação é só a letra (`citacao`), sem fundo. R10f: em âmbar no claro; sobre a seleção e a palavra achada ela
    // perde contraste, e ali a letra é `texto` (os pares ["texto", "selecao"] e ["texto", "achado"], acima).
    ...["fundo", "superficie", "campo", "citacao-marcada", "tabela-cabecalho"].map((f): [string, string] => ["citacao", f]),
    ...["fundo", "superficie", "campo", "hover", "escolhida"].map((f): [string, string] => ["mudou", f]),
    ["sobre-principal", "principal"],
    ["sobre-principal", "principal-hover"],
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
    // E o bloco do claro é o único lugar: nenhum CSS de tela redefine cor para a folha no escuro. A única exceção (R19b,
    // pedido do Francisco) é o brilho um pouco menor da miniatura em Trabalhos, que não troca cor nenhuma.
    const soBrilho = /^\s*filter:\s*brightness\(0\.9\);?\s*$/;
    for (const r of TODAS_AS_REGRAS.filter((r) => !soBrilho.test(r.corpo))) expect(`${r.arquivo}: ${r.seletor}`).not.toMatch(/data-tema="escuro"\][^,]*(previa-folha|pb-folha|tt-cartao__previa|cm-folha)/);
  });

  it("toda regra com o fundo `folha` (que não seja uma imagem) está na lista, ou mora dentro de uma folha da lista", () => {
    const fora = TODAS_AS_REGRAS.filter((r) => /background: var\(--folha\)/.test(r.corpo))
      .flatMap((r) => r.seletor.split(",").map((s) => ({ arquivo: r.arquivo, s: s.trim() })))
      .filter(({ s }) => !/\bimg$/.test(s))
      .filter(({ s }) => !folhas.some((f) => s === f || s.startsWith(`${f} `) || s.startsWith(`${f}[`) || s.startsWith(`${f}:`)) && !folhas.some((f) => s.includes(`${f} `)));
    expect(fora.map((f) => `${f.arquivo}: ${f.s}`)).toEqual([]);
  });
});
