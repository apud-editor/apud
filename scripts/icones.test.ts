// Os ícones do programa e do arquivo .apud (R10b, etapa 10): os arquivos gravados pelos roteiros
// (scripts/icone-do-programa.ts e scripts/icone-do-trabalho.ts) têm todos os tamanhos, e o mel da marca é um só.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CAIXA_DO_FAVO } from "../src/marca/desenho";
import {
  FOLHA,
  MEL,
  PARTES_DO_ICNS,
  PNGS,
  TAMANHOS_DO_FAVICON,
  TAMANHOS_DO_ICO,
  TINTA,
  desenhoDoTamanho,
  montarIcns,
  montarIco,
  svgGrandeOuMedio,
  svgPequeno,
  tamanhosDoIco,
} from "./icone-do-programa";
import { BORDA, DOBRA, FOLHA_DO_TRABALHO, OPCAO_A, OPCAO_A_16 } from "./icone-do-trabalho";

const RAIZ = join(import.meta.dirname, "..");
const ler = (...partes: string[]) => new Uint8Array(readFileSync(join(RAIZ, ...partes)));
const TEMA = readFileSync(join(RAIZ, "src", "tema", "tema.css"), "utf8");
/** O valor de uma variável no tema claro (a primeira vez que ela aparece no tema.css). */
const doClaro = (nome: string) => TEMA.match(new RegExp(`--${nome}:\\s*(#[0-9a-fA-F]{6})`))?.[1]?.toLowerCase();

/** Lado de um PNG (lido do cabeçalho IHDR). */
const ladoDoPng = (png: Uint8Array) => new DataView(png.buffer, png.byteOffset).getUint32(16);

describe("o ícone do programa", () => {
  it("o icon.ico tem os tamanhos 16, 20, 24, 32, 40, 48, 64, 128 e 256", () => {
    expect(TAMANHOS_DO_ICO).toEqual([16, 20, 24, 32, 40, 48, 64, 128, 256]);
    expect(tamanhosDoIco(ler("src-tauri", "icons", "icon.ico"))).toEqual(TAMANHOS_DO_ICO);
  });

  it("o favicon.ico da prévia tem 16, 32 e 48", () => {
    expect(tamanhosDoIco(ler("public", "favicon.ico"))).toEqual(TAMANHOS_DO_FAVICON);
  });

  it("cada PNG de src-tauri/icons tem o lado do nome", () => {
    for (const p of PNGS) expect(ladoDoPng(ler("src-tauri", "icons", p.nome)), p.nome).toBe(p.lado);
  });

  it("o icon.icns tem as onze partes, cada uma com o lado certo", () => {
    const icns = ler("src-tauri", "icons", "icon.icns");
    const v = new DataView(icns.buffer, icns.byteOffset);
    expect(String.fromCharCode(...icns.slice(0, 4))).toBe("icns");
    expect(v.getUint32(4)).toBe(icns.length);
    const achadas: Array<{ tipo: string; lado: number }> = [];
    for (let i = 8; i < icns.length; i += v.getUint32(i + 4)) {
      achadas.push({ tipo: String.fromCharCode(...icns.slice(i, i + 4)), lado: ladoDoPng(icns.slice(i + 8)) });
    }
    expect(achadas).toEqual(PARTES_DO_ICNS);
  });

  it("o desenho vem pelo tamanho: pequeno até 24 px, médio de 32 a 64, grande acima", () => {
    expect([16, 20, 24].map(desenhoDoTamanho)).toEqual(["pequeno", "pequeno", "pequeno"]);
    expect([30, 32, 40, 48, 50, 64].map(desenhoDoTamanho)).toEqual(Array(6).fill("medio"));
    expect([71, 128, 256, 1024].map(desenhoDoTamanho)).toEqual(Array(4).fill("grande"));
  });

  it("os três desenhos: folha clara sem borda, favo de mel, abelha de tinta, a sombra da cor pedida", () => {
    for (const svg of [svgGrandeOuMedio("grande"), svgGrandeOuMedio("medio"), svgPequeno()]) {
      expect(svg).toContain(`fill="${FOLHA}"`);
      expect(svg).toContain(`fill="${MEL}"`);
      expect(svg).toContain(`fill="${TINTA}"`);
      expect(svg).toContain('fill="#4a3a10"');
      expect(svg).not.toContain("stroke=");
    }
    expect(svgGrandeOuMedio("grande")).toContain("translate(512 505) scale(0.99) translate(-512 -517)");
    expect(svgGrandeOuMedio("medio")).toContain("translate(512 504) scale(0.99) translate(-512 -517)");
    expect(svgGrandeOuMedio("medio")).toContain('r="58.4"');
  });

  it("R10g: a folha ocupa ao menos 99% do quadro (100% no pequeno) e o favo, de 72% a 76% da folha", () => {
    const proporcao = (favo: number, folha: number) => {
      expect(favo / folha).toBeGreaterThanOrEqual(0.72);
      expect(favo / folha).toBeLessThanOrEqual(0.76);
    };
    for (const qual of ["grande", "medio"] as const) {
      const svg = svgGrandeOuMedio(qual);
      const folha = Number(/<rect x="\d+" y="\d+" width="(\d+)"[^>]*fill="#fffdf7"/.exec(svg)?.[1]);
      expect(folha / 1024).toBeGreaterThanOrEqual(0.99);
      const escala = Number(/scale\(([\d.]+)\)/.exec(svg)?.[1]);
      proporcao(CAIXA_DO_FAVO.largura * escala, folha);
    }
    const p = svgPequeno();
    const folha = Number(/<rect width="(\d+)"[^>]*fill="#fffdf7"/.exec(p)?.[1]);
    expect(folha / 16).toBe(1);
    // As linhas do favo e a abelha: cada retângulo é um "Mx yhL" no desenho.
    const retangulos = [...p.matchAll(/M(\d+) \d+h(\d+)/g)].map((m) => [Number(m[1]), Number(m[1]) + Number(m[2])]);
    proporcao(Math.max(...retangulos.map((r) => r[1])) - Math.min(...retangulos.map((r) => r[0])), folha);
  });

  it("montarIco e montarIcns guardam o que recebem", () => {
    const png = new Uint8Array([1, 2, 3]);
    expect(tamanhosDoIco(montarIco([{ lado: 16, png }, { lado: 256, png }]))).toEqual([16, 256]);
    expect(montarIcns([{ tipo: "icp4", png }]).length).toBe(8 + 8 + 3);
  });
});

describe("um mel só", () => {
  it("o roteiro dos ícones usa o mesmo mel e a mesma tinta do tema claro", () => {
    expect(MEL).toBe(doClaro("mel"));
    expect(TINTA).toBe(doClaro("logo"));
  });

  it("o ícone do .apud: a folha clara com a dobra, a borda, o favo de mel e a abelha de tinta, também em 16 px", () => {
    expect([FOLHA_DO_TRABALHO, DOBRA, BORDA]).toEqual(["#fffdf7", "#f4f2ea", "#a39b86"]);
    for (const svg of [OPCAO_A, OPCAO_A_16]) {
      for (const cor of [FOLHA_DO_TRABALHO, DOBRA, MEL, TINTA]) expect(svg).toContain(`fill="${cor}"`);
      expect(svg).toContain(`stroke="${BORDA}"`);
      expect(svg.toLowerCase()).not.toMatch(/#1248d2|#8eabff|#262626/);
    }
  });

  it("o ícone do .apud gravado tem de 16 a 256 px", () => {
    expect(tamanhosDoIco(ler("src-tauri", "icons", "trabalho-do-apud.ico"))).toEqual([16, 20, 24, 32, 40, 48, 64, 96, 128, 256]);
  });
});
