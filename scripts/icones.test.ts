// Os ícones do programa e do arquivo .apud (R10b, etapa 10): os arquivos gravados pelos roteiros
// (scripts/icone-do-programa.ts e scripts/icone-do-trabalho.ts) têm todos os tamanhos, e o mel da marca é um só.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ABELHA, CAIXA_DO_FAVO, LINHAS_DO_FAVO, SEGUNDA_LINHA_SEM_PINGO } from "../src/marca/desenho";
import {
  MEL,
  ALTURAS,
  COLMEIA,
  FIM_DO_PINGO,
  PARTES_DO_ICNS,
  PEQUENOS,
  PNGS,
  TAMANHOS_DO_FAVICON,
  TAMANHOS_DO_ICO,
  TINTA,
  desenhoDoTamanho,
  montarIcns,
  montarIco,
  svgDoTamanho,
  svgGrandeOuMedio,
  svgPequeno,
  tamanhosDoIco,
} from "./icone-do-programa";
import { bordas, comandos, numeros } from "../src/marca/medir-no-teste";
import { BORDA, DOBRA, FOLHA_DO_TRABALHO, OPCAO_A, OPCAO_A_16, folhaPequena, trabalhoDoTamanho } from "./icone-do-trabalho";

const RAIZ = join(import.meta.dirname, "..");
const ler = (...partes: string[]) => new Uint8Array(readFileSync(join(RAIZ, ...partes)));
const TEMA = readFileSync(join(RAIZ, "src", "tema", "tema.css"), "utf8");
/** O valor de uma variável no tema claro (a primeira vez que ela aparece no tema.css). */
const doClaro = (nome: string) => TEMA.match(new RegExp(`--${nome}:\\s*(#[0-9a-fA-F]{6})`))?.[1]?.toLowerCase();
/** E no tema escuro (a última vez). */
const doEscuro = (nome: string) => [...TEMA.matchAll(new RegExp(`--${nome}:\\s*(#[0-9a-fA-F]{6})`, "g"))].map((m) => m[1].toLowerCase()).at(-1);

/** Lado de um PNG (lido do cabeçalho IHDR). */
const ladoDoPng = (png: Uint8Array) => new DataView(png.buffer, png.byteOffset).getUint32(16);

describe("o ícone do programa", () => {
  it("o icon.ico tem os tamanhos de 16 a 256, com os das telas ampliadas", () => {
    expect(TAMANHOS_DO_ICO).toEqual([16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 96, 128, 256]);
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

  it("o desenho vem pelo tamanho: o próprio nos pequenos, o médio nos outros até 96 px, o grande acima", () => {
    expect([16, 20, 24, 30, 32, 36, 40, 48, 60, 64].map(desenhoDoTamanho)).toEqual(Array(10).fill("pequeno"));
    expect([44, 50, 71, 72, 89, 96].map(desenhoDoTamanho)).toEqual(Array(6).fill("medio"));
    expect([107, 128, 256, 1024].map(desenhoDoTamanho)).toEqual(Array(4).fill("grande"));
  });

  it("R16: o quadrado de mel de cantos redondos, com a colmeia e a abelha em tinta, sem sombra e sem borda", () => {
    for (const lado of [...Object.keys(PEQUENOS).map(Number), 72, 256]) {
      const svg = svgDoTamanho(lado);
      expect([...new Set([...svg.matchAll(/fill="([^"]+)"/g)].map((m) => m[1]))], String(lado)).toEqual([MEL, TINTA]);
      expect(svg).not.toMatch(/stroke=|filter|opacity/);
      // O quadrado ocupa o quadro inteiro, com o canto de 22% do lado.
      const [, largura, altura, canto] = /<rect width="(\d+)" height="(\d+)" rx="([\d.]+)"/.exec(svg)!;
      expect(largura).toBe(altura);
      expect(svg).toContain(`viewBox="0 0 ${largura} ${largura}"`);
      expect(Number(canto) / Number(largura)).toBeCloseTo(0.22, 2);
    }
  });

  it("o grande e o médio levam o desenho da marca inteiro, sem redesenhar, cada um na sua escala", () => {
    for (const [qual, escala] of [["grande", "0.98"], ["medio", "1.039"]] as const) {
      const svg = svgGrandeOuMedio(qual);
      LINHAS_DO_FAVO.forEach((d) => expect(svg).toContain(`<path d="${d}"/>`));
      expect(svg).toContain(`<circle cx="${ABELHA.cx}" cy="${ABELHA.cy}" r="${ABELHA.r}"/>`);
      expect(svg).toContain(`translate(512 512) scale(${escala}) translate(-512 -512)`);
      // Com folga em volta: a colmeia ocupa de 65% a 71% do quadrado.
      const parte = (CAIXA_DO_FAVO.largura * Number(escala)) / 1024;
      expect(parte).toBeGreaterThan(0.65);
      expect(parte).toBeLessThan(0.71);
    }
  });

  /** As linhas de um ícone pequeno e a bolinha dele. */
  const pecas = (svg: string) => ({ linhas: [...svg.matchAll(/<path d="([^"]+)" fill="[^"]+"\/>/g)].map((m) => m[1]), bolinhas: svg.match(/<circle/g)?.length });

  it("os pequenos são o desenho da marca, com cada linha em pixels inteiros; outro tamanho pequeno é recusado", () => {
    for (const lado of Object.keys(PEQUENOS).map(Number) as (keyof typeof PEQUENOS)[]) {
      const svg = svgPequeno(lado);
      expect(svgDoTamanho(lado)).toBe(svg);
      expect(svg).toContain(`width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}"`);
      const { linhas, bolinhas } = pecas(svg);
      expect(bolinhas).toBe(1);
      expect(linhas.map(comandos)).toEqual(LINHAS_DO_FAVO.map(comandos));
      const { topo, linha, vao, ponta } = PEQUENOS[lado];
      linhas.forEach((d, i) => {
        const b = bordas(d);
        const comeca = topo + i * (linha + vao);
        expect(Number.isInteger(comeca) && Number.isInteger(linha)).toBe(true);
        expect(b.topo, `${lado} px, linha ${i + 1}`).toBeCloseTo(comeca, 2);
        // Na segunda, o corpo acaba num pixel inteiro, e o pingo, na ponta dele.
        expect(b.pe, `${lado} px, linha ${i + 1}`).toBeCloseTo(i === 1 ? ponta : comeca + linha, 2);
        if (i === 1) expect(numeros(d).filter((v, k) => k % 2 === 1 && Math.abs(v - comeca - linha) < 0.005).length).toBeGreaterThan(5);
      });
    }
    expect(() => svgDoTamanho(18)).toThrow("18 px");
  });

  it("as medidas do encaixe são as do desenho da marca (se ela mudar, o ícone não fica para trás)", () => {
    const b = LINHAS_DO_FAVO.map(bordas);
    ALTURAS.forEach(([de, ate], i) => {
      expect(b[i].topo).toBeCloseTo(de, 1);
      if (i !== 1) expect(b[i].pe).toBeCloseTo(ate, 1);
    });
    expect(bordas(SEGUNDA_LINHA_SEM_PINGO).pe).toBeCloseTo(ALTURAS[1][1], 1);
    expect(b[1].pe).toBeCloseTo(FIM_DO_PINGO, 1);
    const esquerda = Math.min(...b.map((x) => x.esquerda));
    expect(Math.abs(esquerda - COLMEIA.x)).toBeLessThan(0.5);
    expect(Math.abs(Math.max(...b.map((x) => x.direita)) - esquerda - COLMEIA.largura)).toBeLessThan(0.5);
  });

  it("montarIco e montarIcns guardam o que recebem", () => {
    const png = new Uint8Array([1, 2, 3]);
    expect(tamanhosDoIco(montarIco([{ lado: 16, png }, { lado: 256, png }]))).toEqual([16, 256]);
    expect(montarIcns([{ tipo: "icp4", png }]).length).toBe(8 + 8 + 3);
  });
});

describe("um mel só", () => {
  it("os roteiros dos ícones usam o mel do tema, igual nos dois, e a tinta do claro", () => {
    expect(MEL).toBe(doClaro("mel"));
    expect(MEL).toBe(doEscuro("mel"));
    expect(TINTA).toBe(doClaro("logo"));
  });

  it("o ícone do .apud: a folha clara com a dobra, a borda, o favo de mel e a abelha de tinta, também nos pequenos", () => {
    expect([FOLHA_DO_TRABALHO, DOBRA, BORDA]).toEqual(["#fffdf7", "#f6eedd", "#b09a7c"]);
    for (const svg of [OPCAO_A, OPCAO_A_16, folhaPequena(20), folhaPequena(24), folhaPequena(32)]) {
      for (const cor of [FOLHA_DO_TRABALHO, DOBRA, MEL, TINTA]) expect(svg).toContain(`fill="${cor}"`);
      expect(svg).toContain(`stroke="${BORDA}"`);
      expect(svg.toLowerCase()).not.toMatch(/#1248d2|#8eabff|#262626/);
    }
  });

  it("R16c: 20, 24 e 32 px têm a colmeia da marca inteira, em pixels inteiros; 16 px tem desenho próprio, e os outros usam a folha grande", () => {
    for (const lado of [20, 24, 32]) {
      const linhas = [...trabalhoDoTamanho(lado).matchAll(new RegExp(`<path d="([^"]+)" fill="${MEL}"/>`, "g"))].map((m) => m[1]);
      expect(linhas.map(comandos)).toEqual(LINHAS_DO_FAVO.map(comandos));
      linhas.forEach((d) => expect(bordas(d).topo % 1).toBeCloseTo(0, 2));
    }
    expect(trabalhoDoTamanho(16)).toBe(OPCAO_A_16);
    for (const lado of [40, 48, 64, 96, 128, 256]) expect(trabalhoDoTamanho(lado)).toBe(OPCAO_A);
  });

  it("o ícone do .apud gravado tem de 16 a 256 px", () => {
    expect(tamanhosDoIco(ler("src-tauri", "icons", "trabalho-do-apud.ico"))).toEqual([16, 20, 24, 32, 40, 48, 64, 96, 128, 256]);
  });
});
