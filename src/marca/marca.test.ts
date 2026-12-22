// A marca nova (kit v2) em SVG: o favo com as cinco linhas e a abelha em peças
// separadas, o nome como desenho, acessível, nas cores do tema e parada para
// quem pediu menos movimento. A conferência com os PNG do kit (pixel a pixel)
// foi feita à parte, ao trocar a marca.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Logo, Simbolo } from "./Marca";
import { comMovimentoReduzido } from "../tema/movimento-css";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LETRAS_DE_EDITOR, LETRAS_DO_NOME, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, LOGO_HORIZONTAL } from "./desenho";

const css = readFileSync(new URL("./marca.css", import.meta.url), "utf8");
const tema = readFileSync(new URL("../tema/tema.css", import.meta.url), "utf8");
const conta = (texto: string, parte: string) => texto.split(parte).length - 1;

describe("o desenho do kit", () => {
  it("o favo tem cinco linhas e uma abelha só, redonda", () => {
    expect(LINHAS_DO_FAVO).toHaveLength(5);
    expect(ABELHA.r).toBeGreaterThan(50);
  });

  it("o favo cabe na caixa do símbolo (nada cortado)", () => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const d of LINHAS_DO_FAVO) {
      const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      n.forEach((v, i) => (i % 2 === 0 ? xs : ys).push(v));
    }
    const { x, y, largura, altura } = CAIXA_DO_FAVO;
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(x);
    expect(Math.max(...xs)).toBeLessThanOrEqual(x + largura);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(y);
    expect(ABELHA.cy + ABELHA.r).toBeLessThanOrEqual(y + altura);
  });

  it("o nome é desenho (não texto) e não leva ponto", () => {
    expect(LETRAS_DO_NOME.startsWith("M")).toBe(true);
    const html = renderToStaticMarkup(createElement(Logo, { altura: 32 }));
    expect(html).not.toContain("<text");
    expect(html).not.toContain("<tspan");
  });
});

describe("logo e símbolo", () => {
  it("a logo é um SVG com nome para leitores de tela e as peças da animação", () => {
    const html = renderToStaticMarkup(createElement(Logo, { altura: 32 }));
    const c = LOGO_HORIZONTAL.caixa;
    expect(html).toContain(`viewBox="${c.x} ${c.y} ${c.largura} ${c.altura}"`);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="apud"');
    expect(conta(html, 'class="mk-linha mk-linha-')).toBe(5);
    expect(conta(html, "--mk-pagina:path(")).toBe(5);
    expect(conta(html, 'class="mk-abelha"')).toBe(1);
  });

  it("a largura acompanha a proporção da logo", () => {
    const c = LOGO_HORIZONTAL.caixa;
    const html = renderToStaticMarkup(createElement(Logo, { altura: c.altura }));
    expect(html).toContain(`width:${c.largura}px`);
  });

  it("a logo de 32 px de altura passa do mínimo de 100 px de largura do kit", () => {
    const c = LOGO_HORIZONTAL.caixa;
    expect((32 * c.largura) / c.altura).toBeGreaterThanOrEqual(100);
  });

  it("o símbolo no botão pode ficar mudo (o botão já tem o nome)", () => {
    const html = renderToStaticMarkup(createElement(Simbolo, { altura: 34, titulo: "" }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
    const c = CAIXA_DO_FAVO;
    expect(html).toContain(`viewBox="${c.x} ${c.y} ${c.largura} ${c.altura}"`);
    expect(conta(html, 'class="mk-abelha"')).toBe(1);
  });

  it("usa as cores do tema, nunca uma cor fixa", () => {
    for (const h of [renderToStaticMarkup(createElement(Logo, { altura: 32 })), renderToStaticMarkup(createElement(Simbolo, { altura: 34 }))]) {
      expect(h).not.toMatch(/#[0-9a-fA-F]{3,6}/);
    }
    // Etapa 10 (o kit "tinta e mel"): o favo é de mel; o nome e a abelha, junto do favo, de tinta (branco no escuro).
    expect(css).toMatch(/\.mk-linha \{\s*fill: var\(--mel\);/);
    expect(css).toMatch(/\.mk-abelha \{\s*fill: var\(--logo\);/);
    expect(tema).toMatch(/--logo: #201e19/);
    expect(tema).toMatch(/--logo: #ffffff/);
    expect(tema).toMatch(/--mel: #e8a200/);
    expect(tema).toMatch(/--mel: #f4b92a/);
  });
});

const numeros = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

/** As bordas de um desenho com os comandos M, C, Q, L, H, V e Z (os pontos de controle contam). */
function bordas(d: string) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [, comando, resto] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const n = numeros(resto);
    if (comando === "H") xs.push(...n);
    else if (comando === "V") ys.push(...n);
    else n.forEach((v, i) => (i % 2 === 0 ? xs : ys).push(v));
  }
  return { esquerda: Math.min(...xs), direita: Math.max(...xs), topo: Math.min(...ys), pe: Math.max(...ys) };
}

describe('a palavra "editor" (R12b)', () => {
  const com = renderToStaticMarkup(createElement(Logo, { altura: 34, comEditor: true }));
  const sem = renderToStaticMarkup(createElement(Logo, { altura: 34 }));
  const c = LOGO_HORIZONTAL.caixa;

  it("entra como desenho, sem transform e sem texto digitado", () => {
    expect(com).toContain(`<path class="mk-editor" d="${LETRAS_DE_EDITOR}">`);
    expect(com).not.toContain("<text");
    expect(com).not.toContain("<tspan");
  });

  it('termina onde o "d" termina e fica embaixo do nome', () => {
    const editor = bordas(LETRAS_DE_EDITOR);
    const dx = numeros(LOGO_HORIZONTAL.nome)[0];
    const fimDoD = Math.max(...[...LETRAS_DO_NOME.matchAll(/(-?[\d.]+) -?[\d.]+/g)].map((m) => Number(m[1]))) + dx;
    expect(Math.abs(editor.direita - fimDoD)).toBeLessThan(1);
    expect(editor).toMatchObject({ esquerda: 2330, topo: 66, pe: 356 });
  });

  it("o logo ganha embaixo o espaço da palavra, sem encolher o favo nem o nome", () => {
    const altura = bordas(LETRAS_DE_EDITOR).pe - c.y;
    expect(com).toContain(`viewBox="${c.x} ${c.y} ${c.largura} ${altura}"`);
    // A mesma escala (px por unidade do desenho) de antes: a largura não muda, a altura cresce uns 5 px.
    expect(com).toContain(`height:${(34 * altura) / c.altura}px;width:${(34 * c.largura) / c.altura}px`);
  });

  it("a cor é a do texto de apoio, pelo tema, nunca mel", () => {
    expect(css).toMatch(/\.mk-editor \{\s*fill: var\(--texto-2\);/);
  });

  it('o leitor de tela lê "Apud Editor"', () => {
    expect(com).toContain('aria-label="Apud Editor"');
  });

  it("sem a opção, o logo sai como antes, e o símbolo não muda", () => {
    expect(sem).not.toContain("mk-editor");
    expect(sem).toContain(`viewBox="${c.x} ${c.y} ${c.largura} ${c.altura}"`);
    expect(sem).toContain('aria-label="apud"');
    expect(renderToStaticMarkup(createElement(Simbolo, { altura: 34 }))).not.toContain("mk-editor");
  });

  it('só a janela "Sobre" pede a palavra', () => {
    const ler = (caminho: string) => readFileSync(new URL(caminho, import.meta.url), "utf8");
    expect(ler("../telas/Sobre.tsx")).toContain("<Logo altura={34} comEditor />");
    expect(ler("../telas/trabalhos/BarraDoAlto.tsx")).not.toContain("comEditor");
  });
});

describe("a animação \"o favo vira página\"", () => {
  it("cada linha vira página com os mesmos pontos (para a forma poder mudar aos poucos)", () => {
    expect(LINHAS_DA_PAGINA).toHaveLength(5);
    LINHAS_DA_PAGINA.forEach((p, i) => expect(numeros(p).length).toBe(numeros(LINHAS_DO_FAVO[i]).length));
  });

  it("só a largura muda, nunca a altura (viraria um equalizador de som)", () => {
    LINHAS_DA_PAGINA.forEach((p, i) => {
      const ysPagina = numeros(p).filter((_, k) => k % 2 === 1);
      const ysFavo = numeros(LINHAS_DO_FAVO[i]).filter((_, k) => k % 2 === 1);
      expect(ysPagina).toEqual(ysFavo);
    });
    expect(css).not.toMatch(/scaleY|translateY|rotate|blink|shake|infinite/);
  });

  it("na página, as linhas se alinham: recuo na primeira, a última curta, e a abelha depois dela", () => {
    const esquerda = (d: string) => Math.min(...numeros(d).filter((_, k) => k % 2 === 0));
    const direita = (d: string) => Math.max(...numeros(d).filter((_, k) => k % 2 === 0));
    const [l1, l2, l3, l4, l5] = LINHAS_DA_PAGINA;
    expect(esquerda(l2)).toBe(esquerda(l3));
    expect(esquerda(l3)).toBe(esquerda(l4));
    expect(esquerda(l5)).toBe(esquerda(l2));
    expect(esquerda(l1)).toBeGreaterThan(esquerda(l2));
    for (const l of [l1, l3, l4]) expect(direita(l)).toBe(direita(l2));
    expect(direita(l5)).toBeLessThan(direita(l2));
    expect(ABELHA_NA_PAGINA.cx - ABELHA.r).toBeGreaterThan(direita(l5));
  });

  it("vira página enquanto o mouse está em cima, e o quique toca uma vez", () => {
    expect(css).toContain(".mk-gatilho:hover .mk-linha");
    expect(css).toContain("d: var(--mk-pagina)");
    expect(css).toContain("translate: var(--mk-passo) 0");
    expect(css).toContain("animation: mk-quique 0.8s linear 1;");
  });

  it("quem pediu menos movimento vê o favo parado, pronto", () => {
    // Tudo o que se mexe está em regras de quem anima; para quem pediu menos movimento, o favo fica parado.
    const parado = comMovimentoReduzido(css);
    for (const regra of [".mk-gatilho:hover", "transition:", "animation:", "d: var(--mk-pagina)", "translate: var(--mk-passo) 0"]) {
      expect(css).toContain(regra);
      expect(parado, regra).not.toContain(regra);
    }
  });
});
