// A abelha na interface (0d-2): o favo se escrevendo (Prévia, botão do PDF), o
// ponto ao lado do "Salvo" e o favo apagado das telas vazias. Confere o desenho,
// os estados e as regras do kit (claude/v2-marca-revisao.md): a abelha é sempre
// o ponto, na cor de destaque, sem pisca, tremor, giro nem linhas subindo e
// descendo, e parada para quem pediu menos movimento.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Escrevendo, FavoApagado } from "./Marca";
import { ABELHA, CAIXA_DO_FAVO } from "./desenho";
import { Situacao } from "../telas/TelaDoTrabalho";

const css = readFileSync(new URL("./abelha.css", import.meta.url), "utf8");
const conta = (texto: string, parte: string) => texto.split(parte).length - 1;

/** O CSS sem os blocos de `@media (prefers-reduced-motion: no-preference)`. */
function semMovimento(texto: string): string {
  let saida = texto;
  const marca = "@media (prefers-reduced-motion: no-preference)";
  for (let i = saida.indexOf(marca); i >= 0; i = saida.indexOf(marca)) {
    let fundo = saida.indexOf("{", i);
    let nivel = 1;
    let j = fundo + 1;
    while (nivel > 0 && j < saida.length) {
      if (saida[j] === "{") nivel++;
      if (saida[j] === "}") nivel--;
      j++;
    }
    saida = saida.slice(0, i) + saida.slice(j);
  }
  return saida;
}

/** Os pares "x y" de cada `translate:` do quadro-chave `mk-escreve-abelha`. */
function passosDaAbelha(): { x: number; y: number }[] {
  const i = css.indexOf("@keyframes mk-escreve-abelha");
  const bloco = css.slice(i, css.indexOf("@keyframes mk-respira"));
  return [...bloco.matchAll(/translate:\s*(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s*;/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
}

describe("o favo se escrevendo (carregando)", () => {
  const html = renderToStaticMarkup(createElement(Escrevendo, { altura: 48 }));

  it("tem cinco linhas e uma abelha só, redonda e do tamanho do kit; é desenho, não texto", () => {
    expect(conta(html, 'class="mk-e-linha"')).toBe(5);
    expect(conta(html, "<circle")).toBe(1);
    expect(html).toContain(`r="${ABELHA.r}"`);
    expect(html).not.toContain("<text");
  });

  it("é só enfeite (o texto ao lado diz o que acontece) e respeita a proporção do favo", () => {
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("role=");
    const largura = Number(/width:([\d.]+)px/.exec(html)![1]);
    expect(largura).toBeCloseTo((48 * CAIXA_DO_FAVO.largura) / CAIXA_DO_FAVO.altura, 0);
  });

  it("as linhas nascem uma por vez, de cima para baixo, em 0,425 s cada, e tudo acaba em menos de 3 s", () => {
    expect(css).toMatch(/animation:\s*mk-escreve-linha 0\.425s linear both/);
    expect(css).toMatch(/animation-delay:\s*calc\(var\(--i\) \* 525ms\)/);
    expect(css).toMatch(/mk-escreve-abelha 2\.525s linear both/);
    expect(4 * 0.525 + 0.425).toBeLessThan(3);
    // As linhas só mudam de largura (clip-path da esquerda para a direita).
    expect(css).toMatch(/from\s*\{\s*clip-path:\s*inset\(0 100% 0 0\)/);
  });

  it("a abelha anda junto com a escrita: chega ao começo de cada linha quando ela começa e ao fim quando ela termina", () => {
    const i = css.indexOf("@keyframes mk-escreve-abelha");
    const bloco = css.slice(i, css.indexOf("@keyframes mk-respira"));
    // Os tempos (em segundos) dos quadros-chave que têm `translate`.
    const tempos = [...bloco.matchAll(/([\d.]+)%\s*\{([^}]*)\}/g)]
      .filter((m) => m[2].includes("translate"))
      .map((m) => (Number(m[1]) / 100) * 2.525);
    // Duas por linha: o começo (i × 0,525 s) e o fim (0,425 s depois). A abelha também
    // espera a escrita no começo (0 s) e termina junto com a última linha (2,525 s).
    const esperados = [0, 0.425, 0.525, 0.95, 1.05, 1.475, 1.575, 2.0, 2.1, 2.525];
    expect(tempos.length).toBe(esperados.length);
    tempos.forEach((t, k) => expect(Math.abs(t - esperados[k])).toBeLessThan(0.005));
  });

  it("a versão rápida (esperas curtas) escreve as cinco linhas em 0,87 s, com a abelha junto, e só muda os tempos", () => {
    const rapido = createElement(Escrevendo, { altura: 14, rapida: true });
    expect(renderToStaticMarkup(rapido)).toContain('class="mk-escrevendo mk-rapida"');
    expect(renderToStaticMarkup(createElement(Escrevendo, { altura: 14 }))).toContain('class="mk-escrevendo"');
    expect(css).toMatch(/\.mk-rapida \.mk-e-linha\s*\{\s*animation:\s*mk-escreve-linha 0\.15s linear both;\s*animation-delay:\s*calc\(var\(--i\) \* 180ms\)/);
    expect(css).toMatch(/mk-escreve-abelha-rapida 0\.87s linear both/);
    expect(4 * 0.18 + 0.15).toBeCloseTo(0.87, 5);
    // Os tempos dos quadros-chave seguem os das linhas e as posições são as mesmas da versão normal.
    const i = css.indexOf("@keyframes mk-escreve-abelha-rapida");
    const bloco = css.slice(i, css.indexOf("}\n  }\n", i) + 1);
    const tempos = [...bloco.matchAll(/([\d.]+)%\s*\{([^}]*)\}/g)]
      .filter((m) => m[2].includes("translate"))
      .map((m) => (Number(m[1]) / 100) * 0.87);
    const esperados = [0, 0.15, 0.18, 0.33, 0.36, 0.51, 0.54, 0.69, 0.72, 0.87];
    expect(tempos.length).toBe(esperados.length);
    tempos.forEach((t, k) => expect(Math.abs(t - esperados[k])).toBeLessThan(0.005));
    const normal = css.slice(css.indexOf("@keyframes mk-escreve-abelha {"), css.indexOf("@keyframes mk-respira"));
    const posicoes = (t: string) => [...t.matchAll(/translate:\s*(-?[\d.]+)px\s+(-?[\d.]+|0)(?:px)?/g)].map((m) => `${m[1]} ${m[2]}`);
    expect(posicoes(bloco)).toEqual(posicoes(normal));
  });

  it("a abelha só desce de linha em linha (nunca sobe) e termina no ponto final", () => {
    const passos = passosDaAbelha();
    expect(passos.length).toBeGreaterThanOrEqual(9);
    const ys = passos.map((p) => p.y);
    ys.forEach((y, k) => k > 0 && expect(y).toBeGreaterThanOrEqual(ys[k - 1]));
    expect(passos[passos.length - 1]).toEqual({ x: 0, y: 0 });
    // O começo é na primeira linha, bem acima do ponto final.
    expect(passos[0].y).toBeLessThan(-500);
  });

  it("depois de escrito, só a abelha respira, devagar, e é a única repetição do arquivo", () => {
    // Há duas respirações (a da escrita normal e a da rápida), e são as únicas repetições.
    expect(conta(css, "infinite")).toBe(2);
    expect(conta(css, "mk-respira 1.9s ease-in-out")).toBe(2);
    expect(css).toMatch(/mk-respira 1\.9s ease-in-out 2\.6s infinite/);
    expect(css).toMatch(/@keyframes mk-respira\s*\{[^}]*\}[^}]*scale: 1\.16/s);
  });
});

describe("o favo apagado (telas vazias)", () => {
  const html = renderToStaticMarkup(createElement(FavoApagado, { altura: 72 }));

  it("tem cinco linhas apagadas e a abelha firme, só enfeite, sem movimento nenhum", () => {
    expect(conta(html, 'class="mk-a-linha"')).toBe(5);
    expect(conta(html, 'class="mk-a-abelha"')).toBe(1);
    expect(html).toContain('aria-hidden="true"');
    expect(css).toMatch(/\.mk-a-abelha\s*\{\s*fill:\s*var\(--destaque\)/);
    expect(css).toMatch(/\.mk-a-linha\s*\{[^}]*color-mix\(in srgb, var\(--destaque\) 20%/);
    // Nada em .mk-a-* se mexe.
    const [, resto] = css.split("O favo apagado, das telas vazias");
    expect(resto).not.toMatch(/animation|transition|@keyframes/);
  });
});

describe("o ponto do Salvo", () => {
  const render = (s: Parameters<typeof Situacao>[0]["s"]) => renderToStaticMarkup(createElement(Situacao, { s }));

  it("fica sempre ao lado do texto: apagado ao salvar, firme ao salvar de verdade", () => {
    const salvando = render({ tipo: "salvando" });
    expect(salvando).toContain("Salvando…");
    expect(salvando).toContain('data-estado="salvando"');
    const salvo = render({ tipo: "salvo", quando: new Date(2026, 11, 1, 14, 32) });
    expect(salvo).toContain("Salvo às 14:32");
    expect(salvo).toContain('data-estado="salvo"');
    expect(render({ tipo: "salvo", quando: null })).toContain(">Salvo<");
  });

  it("no erro o ponto continua apagado (nunca em cor de aviso) e o texto é o de antes", () => {
    const erro = render({ tipo: "erro" } as never);
    expect(erro).toContain("Não salvo: tentando de novo");
    expect(erro).toContain('data-estado="salvando"');
    expect(css).not.toMatch(/--erro|--aviso|#[0-9a-f]{3,8}\b/i);
  });

  it("é só enfeite, e ao abrir um trabalho já salvo ele não pulsa", () => {
    const salvo = render({ tipo: "salvo", quando: null });
    expect(salvo).toContain('class="mk-ponto"');
    expect(salvo).toContain('aria-hidden="true"');
    expect(salvo).toContain('data-pulsa="nao"');
  });

  it("o pulso é um só, de 0,6 s, e acontece só depois de ter visto 'Salvando'", () => {
    expect(css).toMatch(/\.mk-ponto\[data-estado="salvo"\]\[data-pulsa="sim"\]\s*\{\s*animation:\s*mk-pulso 0\.6s ease-out 1;/);
    expect(css).toMatch(/@keyframes mk-pulso[^]*?40%\s*\{\s*scale:\s*1\.7/);
  });
});

describe("as regras do kit para a abelha na interface", () => {
  it("nada se mexe para quem pediu menos movimento", () => {
    const parado = semMovimento(css);
    expect(parado).not.toMatch(/animation|transition|@keyframes/);
    // O favo se escrevendo e o ponto, parados, já aparecem prontos e visíveis.
    expect(parado).toMatch(/\.mk-ponto\[data-estado="salvo"\]\s*\{\s*opacity:\s*1/);
  });

  it("nada pisca, treme ou gira, e as linhas nunca mudam de altura nem sobem e descem", () => {
    expect(css).not.toMatch(/scaleY|translateY|rotate|blink|shake|skew/);
    // Os únicos `scale` são os da abelha (o ponto e a respiração); as linhas só usam clip-path.
    expect(css).not.toMatch(/\.mk-e-linha[^}]*scale/);
  });

  it("as cores vêm do tema: destaque e cor do texto no botão, nunca uma cor fixa nem amarelo", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/yellow|amarel|gold|orange/i);
    expect(css).toMatch(/\.btn \.mk-e-linha,\s*\.btn \.mk-e-abelha\s*\{\s*fill:\s*currentColor/);
  });
});
