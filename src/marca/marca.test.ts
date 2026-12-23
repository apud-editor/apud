// A marca (kit v4, "a colmeia que pinga", R16) em SVG: as linhas do favo e a abelha em peças
// separadas, o nome como desenho, acessível, nas cores do tema e parada para
// quem pediu menos movimento.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Logo, PASSO_DA_ABELHA, Simbolo, misturarCaminhos } from "./Marca";
import { comMovimentoReduzido } from "../tema/movimento-css";
import { ABELHA, ABELHA_NA_PAGINA, CAIXA_DO_FAVO, LETRAS_DE_EDITOR, LETRAS_DO_NOME, LINHAS_DA_PAGINA, LINHAS_DO_FAVO, LOGO_HORIZONTAL, PE_DE_EDITOR, SEGUNDA_LINHA_SEM_PINGO } from "./desenho";

const css = readFileSync(new URL("./marca.css", import.meta.url), "utf8");
const tema = readFileSync(new URL("../tema/tema.css", import.meta.url), "utf8");
const conta = (texto: string, parte: string) => texto.split(parte).length - 1;

describe("o desenho do kit", () => {
  it("o favo tem quatro linhas e uma abelha só, redonda", () => {
    expect(LINHAS_DO_FAVO).toHaveLength(4);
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
    expect(conta(html, 'class="mk-linha mk-linha-')).toBe(LINHAS_DO_FAVO.length);
    expect(conta(html, "--mk-pagina:path(")).toBe(LINHAS_DO_FAVO.length);
    expect(conta(html, 'class="mk-abelha"')).toBe(1);
  });

  it("a largura acompanha a proporção da logo", () => {
    const c = LOGO_HORIZONTAL.caixa;
    const html = renderToStaticMarkup(createElement(Logo, { altura: c.altura }));
    expect(html).toContain(`width:${c.largura}px`);
  });

  it("a logo do alto do programa não fica abaixo do mínimo de 100 px de largura do kit", () => {
    const c = LOGO_HORIZONTAL.caixa;
    const barra = readFileSync(new URL("../telas/trabalhos/BarraDoAlto.tsx", import.meta.url), "utf8");
    const altura = Number(/<Logo altura=\{(\d+)\} \/>/.exec(barra)![1]);
    expect(altura).toBe(30);
    expect((altura * c.largura) / c.altura).toBeGreaterThanOrEqual(100);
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
    // Embaixo da linha de base do nome, e inteira dentro do logo.
    expect(editor.topo).toBeGreaterThan(0);
    expect(PE_DE_EDITOR - editor.pe).toBeGreaterThanOrEqual(0);
    expect(PE_DE_EDITOR - editor.pe).toBeLessThanOrEqual(1);
  });

  it("o logo ganha embaixo o espaço da palavra, sem encolher o favo nem o nome", () => {
    const altura = PE_DE_EDITOR - c.y;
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

describe("a animação \"a colmeia vira página\"", () => {
  it("cada linha vira página com os mesmos pontos (para a forma poder mudar aos poucos)", () => {
    expect(LINHAS_DA_PAGINA).toHaveLength(LINHAS_DO_FAVO.length);
    LINHAS_DA_PAGINA.forEach((p, i) => expect(numeros(p).length).toBe(numeros(LINHAS_DO_FAVO[i]).length));
  });

  it("o corpo das linhas só muda de largura, nunca de altura (viraria um equalizador de som); a exceção é o pingo da segunda", () => {
    const ys = (d: string) => numeros(d).filter((_, k) => k % 2 === 1);
    LINHAS_DA_PAGINA.forEach((p, i) => expect(ys(p)).toEqual(ys(i === 1 ? SEGUNDA_LINHA_SEM_PINGO : LINHAS_DO_FAVO[i])));
    // Na segunda, só os pontos do pingo mudam de altura, e só para baixo do corpo da linha.
    const [sem, com] = [ys(SEGUNDA_LINHA_SEM_PINGO), ys(LINHAS_DO_FAVO[1])];
    const pe = Math.max(...sem);
    com.forEach((y, k) => y !== sem[k] && expect(Math.min(y, sem[k])).toBeGreaterThanOrEqual(pe));
    expect(Math.max(...com)).toBeGreaterThan(pe + 100);
    expect(css).not.toMatch(/scaleY|translateY|rotate|blink|shake|infinite/);
  });

  it("na página, as linhas se alinham: recuo na primeira, a última curta, e a abelha depois dela", () => {
    const esquerda = (d: string) => Math.min(...numeros(d).filter((_, k) => k % 2 === 0));
    const direita = (d: string) => Math.max(...numeros(d).filter((_, k) => k % 2 === 0));
    const primeira = LINHAS_DA_PAGINA[0];
    const ultima = LINHAS_DA_PAGINA[LINHAS_DA_PAGINA.length - 1];
    const doMeio = LINHAS_DA_PAGINA.slice(1, -1);
    for (const l of [...doMeio, ultima]) expect(esquerda(l)).toBe(esquerda(doMeio[0]));
    expect(esquerda(primeira)).toBeGreaterThan(esquerda(doMeio[0]));
    for (const l of [primeira, ...doMeio]) expect(direita(l)).toBe(direita(doMeio[0]));
    expect(direita(ultima)).toBeLessThan(direita(doMeio[0]));
    expect(ABELHA_NA_PAGINA.cx - ABELHA.r * ABELHA_NA_PAGINA.escala).toBeGreaterThan(direita(ultima));
  });

  /** A curva `ease-in-out` do CSS, para simular a animação sem navegador. */
  const suave = (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let [a, b] = [0, 1];
    for (let k = 0; k < 40; k++) {
      const s = (a + b) / 2;
      if (3 * (1 - s) ** 2 * s * 0.42 + 3 * (1 - s) * s ** 2 * 0.58 + s ** 3 < x) a = s;
      else b = s;
    }
    return 3 * (1 - a) * a ** 2 + a ** 3;
  };
  /** A menor distância da borda da abelha às linhas, num momento: `linha(i)` e `abelha` dizem quanto cada uma já é página (0 a 1). */
  const folga = (linha: (i: number) => number, abelha: number, quique = 1) => {
    const cx = ABELHA.cx + (ABELHA_NA_PAGINA.cx - ABELHA.cx) * abelha;
    const cy = ABELHA.cy + (ABELHA_NA_PAGINA.cy - ABELHA.cy) * abelha;
    const r = ABELHA.r * (1 + (ABELHA_NA_PAGINA.escala - 1) * abelha) * quique;
    const distancias = LINHAS_DO_FAVO.flatMap((d, i) => {
      const n = numeros(misturarCaminhos(d, LINHAS_DA_PAGINA[i], linha(i)));
      const pontos = Array.from({ length: n.length / 2 }, (_, k) => [n[2 * k], n[2 * k + 1]]);
      return pontos.map(([x1, y1], k) => {
        const [x2, y2] = pontos[(k + 1) % pontos.length];
        const t = Math.max(0, Math.min(1, ((cx - x1) * (x2 - x1) + (cy - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)));
        return Math.hypot(cx - x1 - t * (x2 - x1), cy - y1 - t * (y2 - y1));
      });
    });
    return Math.min(...distancias) - r;
  };
  /** O valor em segundos de uma variável de atraso de cada linha (0 sem ela). */
  const atraso = (nome: string) =>
    LINHAS_DO_FAVO.map((_, i) => {
      const regra = [...css.matchAll(/((?:\.mk-linha-\d,?\s*)+)\{([^}]*)\}/g)].find(([, sel, corpo]) => sel.includes(`.mk-linha-${i + 1}`) && corpo.includes(nome));
      return regra ? Number(new RegExp(`${nome}: ([\\d.]+)s`).exec(regra[2])![1]) : 0;
    });

  it("a abelha nunca encosta nas linhas nem no pingo, na ida e na volta (R16)", () => {
    expect(css).toMatch(/transition: d 0\.45s ease-in-out var\(--volta, 0s\);/);
    expect(css).toMatch(/translate 0\.42s ease-in-out 0\.2s,\s*scale 0\.42s ease-in-out 0\.2s;/);
    expect(css).toMatch(/transition-duration: 0\.4s;\s*transition-delay: 0s;/);
    const ida = atraso("--ida");
    const volta = atraso("--volta");
    // Na ida, a terceira linha espera a abelha sair; na volta, é ela que recua primeiro.
    expect(ida).toEqual([0, 0, 0.22, 0]);
    expect(volta[2]).toBe(0);
    for (let t = 0; t <= 0.8; t += 0.01) {
      // O quique, no maior tamanho dele, desde que a abelha chega.
      const naIda = folga((i) => suave((t - ida[i]) / 0.45), suave(t / 0.4), t > 0.4 ? 1.22 : 1);
      const naVolta = folga((i) => 1 - suave((t - volta[i]) / 0.45), 1 - suave((t - 0.2) / 0.42));
      expect(naIda, `ida, ${t.toFixed(2)} s`).toBeGreaterThan(15);
      expect(naVolta, `volta, ${t.toFixed(2)} s`).toBeGreaterThan(15);
    }
  });

  it("vira página enquanto o mouse está em cima, e o quique toca uma vez", () => {
    expect(css).toContain(".mk-gatilho:hover .mk-linha");
    expect(css).toContain("d: var(--mk-pagina)");
    expect(css).toContain("translate: var(--mk-passo);");
    expect(css).toContain("scale: var(--mk-escala);");
    expect(css).toContain("animation: mk-quique 0.7s linear 1;");
    // O quique multiplica o tamanho da página (um `transform`), em vez de trocar o `scale`.
    expect(css).toMatch(/@keyframes mk-quique[^]*transform: scale\(1\.22\)/);
    const html = renderToStaticMarkup(createElement(Simbolo, { altura: 34 }));
    expect(html).toContain(`--mk-passo:${PASSO_DA_ABELHA};--mk-escala:0.62`);
    expect(PASSO_DA_ABELHA).toBe("-67.7px 32.2px");
  });

  it("quem pediu menos movimento vê o favo parado, pronto", () => {
    // Tudo o que se mexe está em regras de quem anima; para quem pediu menos movimento, o favo fica parado.
    const parado = comMovimentoReduzido(css);
    for (const regra of [".mk-gatilho:hover", "transition:", "animation:", "d: var(--mk-pagina)", "translate: var(--mk-passo)"]) {
      expect(css).toContain(regra);
      expect(parado, regra).not.toContain(regra);
    }
  });
});
