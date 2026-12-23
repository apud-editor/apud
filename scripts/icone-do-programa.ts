// O ícone do programa (R16c, o kit v5, "a colmeia que pinga" no desenho do Francisco): um quadrado de cantos redondos cor de
// mel, com a colmeia e a abelha em tinta. Sem sombra e sem borda, com o fundo transparente nos cantos. O desenho é o de
// src/marca/desenho.ts, sem redesenhar. O grande (acima de 96 px) e o médio (de 25 a 96 px) mudam só a escala da colmeia
// dentro do quadrado; nos tamanhos de `PEQUENOS`, as linhas da marca se encaixam em pixels inteiros, para não borrar.
//
// Gera de uma vez: src-tauri/icons/ (os PNG, o icon.ico, o icon.icns, os Square… e o StoreLogo) e public/favicon.ico.
// As cores são as mesmas nos dois temas do Windows. O mel é o `--mel` do tema, e a tinta, o
// `--logo` do tema claro (um teste confere).
//
// Uso: npx tsx scripts/icone-do-programa.ts            (grava todos os arquivos)
//      npx tsx scripts/icone-do-programa.ts --amostra D (grava em D os SVG e um PNG de cada tamanho, para olhar)
// Precisa do Playwright e do Chromium dele (o mesmo das fotos das partes), para desenhar o SVG em cada tamanho.

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { ABELHA, LINHAS_DO_FAVO } from "../src/marca/desenho";

/** O mel da marca, um só: o `--mel` dos dois temas (src/tema/tema.css). É o do ícone do programa e o do .apud. */
export const MEL = "#ffb113";
/** A tinta: a abelha junto do favo (o `--logo` do tema claro). */
export const TINTA = "#271602";

type Desenho = "grande" | "medio" | "pequeno";

/** Qual desenho vale para cada tamanho: o próprio, se estiver em `PEQUENOS`; senão, o médio até 96 px e o grande acima. */
export function desenhoDoTamanho(lado: number): Desenho {
  if (lado in PEQUENOS || lado <= 24) return "pequeno";
  if (lado <= 96) return "medio";
  return "grande";
}

/** A escala da colmeia dentro do quadrado: um pouco maior no médio, para se ler melhor. */
const ESCALA = { grande: 0.98, medio: 1.039 } as const;

/** O grande e o médio, na grade de 1024, com o fundo transparente. */
export function svgGrandeOuMedio(qual: "grande" | "medio"): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">` +
    `<rect width="1024" height="1024" rx="225" fill="${MEL}"/>` +
    `<g transform="translate(512 512) scale(${ESCALA[qual]}) translate(-512 -512)" fill="${TINTA}">${LINHAS_DO_FAVO.map((d) => `<path d="${d}"/>`).join("")}` +
    `<circle cx="${ABELHA.cx}" cy="${ABELHA.cy}" r="${ABELHA.r}"/></g></svg>`
  );
}

/**
 * As medidas dos ícones pequenos, em pixels do próprio ícone: `topo` é onde começa a primeira linha; `linha` e `vao`, a altura
 * das linhas e do espaço entre elas (sempre inteiros, para não borrar); `margem` e `largura`, o lugar da colmeia na
 * horizontal; `ponta`, onde o pingo acaba; e a bolinha. O desenho é sempre o da marca.
 */
export type Encaixe = { topo: number; linha: number; vao: number; margem: number; largura: number; ponta: number; bolinha: { cx: number; cy: number; r: number } };
export const PEQUENOS = {
  16: { topo: 2, linha: 2, vao: 1, margem: 2, largura: 12, ponta: 9.4, bolinha: { cx: 11.5, cy: 12, r: 1.5 } },
  20: { topo: 3, linha: 2, vao: 2, margem: 2.5, largura: 15, ponta: 11.9, bolinha: { cx: 14, cy: 15.5, r: 1.75 } },
  24: { topo: 3, linha: 3, vao: 2, margem: 2.5, largura: 19, ponta: 14.6, bolinha: { cx: 17.5, cy: 18.8, r: 2.1 } },
  30: { topo: 4, linha: 4, vao: 2, margem: 3, largura: 24, ponta: 19.4, bolinha: { cx: 21.5, cy: 23.75, r: 2.5 } },
  32: { topo: 5, linha: 4, vao: 2, margem: 4, largura: 24, ponta: 20.4, bolinha: { cx: 22.5, cy: 24.75, r: 2.5 } },
  36: { topo: 5, linha: 5, vao: 2, margem: 4, largura: 28, ponta: 24.2, bolinha: { cx: 25.5, cy: 28.3, r: 2.9 } },
  40: { topo: 5, linha: 5, vao: 3, margem: 4, largura: 32, ponta: 26.4, bolinha: { cx: 29, cy: 31.2, r: 3.1 } },
  48: { topo: 8, linha: 6, vao: 3, margem: 6, largura: 36, ponta: 32.4, bolinha: { cx: 34, cy: 38, r: 3.5 } },
  60: { topo: 8, linha: 8, vao: 4, margem: 7, largura: 46, ponta: 40.6, bolinha: { cx: 42.5, cy: 48, r: 4.45 } },
  64: { topo: 10, linha: 8, vao: 4, margem: 9, largura: 46, ponta: 42.6, bolinha: { cx: 44.5, cy: 50, r: 4.45 } },
} as const satisfies Record<number, Encaixe>;

/** Onde cada linha da colmeia começa e acaba na vertical, no espaço de 1024 do desenho, e onde o pingo acaba. */
export const ALTURAS = [[179.5, 296.6], [358.9, 476], [539.2, 656.3], [719.5, 836.6]] as const;
export const FIM_DO_PINGO = 665.1;
/** O começo e a largura da colmeia na horizontal, no mesmo espaço. */
export const COLMEIA = { x: 166.57, largura: 689.82 } as const;

/** A colmeia da marca com cada linha encaixada em pixels inteiros: só a altura das linhas e do pingo se ajusta; as pontas e as curvas são as do desenho. */
export function colmeiaEncaixada(m: Encaixe, linhas: string, bolinha: string): string {
  const escala = m.largura / COLMEIA.largura;
  const caminhos = LINHAS_DO_FAVO.map((d, i) => {
    const [de, ate] = ALTURAS[i];
    const topo = m.topo + i * (m.linha + m.vao);
    const y = (v: number) => {
      const w = Math.max(de, v);
      return w <= ate ? topo + ((w - de) / (ate - de)) * m.linha : i === 1 ? topo + m.linha + ((w - ate) / (FIM_DO_PINGO - ate)) * (m.ponta - topo - m.linha) : topo + m.linha;
    };
    return `<path d="${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${(m.margem + (Number(a) - COLMEIA.x) * escala).toFixed(2)} ${y(Number(b)).toFixed(2)}`)}" fill="${linhas}"/>`;
  });
  return `${caminhos.join("")}<circle cx="${m.bolinha.cx}" cy="${m.bolinha.cy}" r="${m.bolinha.r}" fill="${bolinha}"/>`;
}

/** O ícone do programa num dos tamanhos de `PEQUENOS`. */
export function svgPequeno(lado: keyof typeof PEQUENOS): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">` +
    `<rect width="${lado}" height="${lado}" rx="${(lado * 0.22).toFixed(2)}" fill="${MEL}"/>${colmeiaEncaixada(PEQUENOS[lado], TINTA, TINTA)}</svg>`
  );
}

export function svgDoTamanho(lado: number): string {
  const qual = desenhoDoTamanho(lado);
  if (qual !== "pequeno") return svgGrandeOuMedio(qual);
  if (!(lado in PEQUENOS)) throw new Error(`Não há desenho pequeno de ${lado} px: só de ${Object.keys(PEQUENOS).join(", ")}.`);
  return svgPequeno(lado as keyof typeof PEQUENOS);
}

/** Os tamanhos de dentro do icon.ico (o Windows escolhe o mais perto de cada lugar; vários são os das telas ampliadas). */
export const TAMANHOS_DO_ICO = [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 96, 128, 256];
/** Os do favicon.ico (a aba do navegador, na prévia do `npm run dev`). */
export const TAMANHOS_DO_FAVICON = [16, 32, 48];
/** Os PNG soltos de src-tauri/icons (os nomes do Tauri). */
export const PNGS: Array<{ nome: string; lado: number }> = [
  { nome: "32x32.png", lado: 32 },
  { nome: "64x64.png", lado: 64 },
  { nome: "128x128.png", lado: 128 },
  { nome: "128x128@2x.png", lado: 256 },
  { nome: "icon.png", lado: 512 },
  { nome: "Square30x30Logo.png", lado: 30 },
  { nome: "Square44x44Logo.png", lado: 44 },
  { nome: "Square71x71Logo.png", lado: 71 },
  { nome: "Square89x89Logo.png", lado: 89 },
  { nome: "Square107x107Logo.png", lado: 107 },
  { nome: "Square142x142Logo.png", lado: 142 },
  { nome: "Square150x150Logo.png", lado: 150 },
  { nome: "Square284x284Logo.png", lado: 284 },
  { nome: "Square310x310Logo.png", lado: 310 },
  { nome: "StoreLogo.png", lado: 50 },
];
/** As partes do icon.icns (macOS): o tipo e o lado em pixels. */
export const PARTES_DO_ICNS: Array<{ tipo: string; lado: number }> = [
  { tipo: "icp4", lado: 16 },
  { tipo: "icp5", lado: 32 },
  { tipo: "icp6", lado: 64 },
  { tipo: "ic07", lado: 128 },
  { tipo: "ic08", lado: 256 },
  { tipo: "ic09", lado: 512 },
  { tipo: "ic10", lado: 1024 },
  { tipo: "ic11", lado: 32 },
  { tipo: "ic12", lado: 64 },
  { tipo: "ic13", lado: 256 },
  { tipo: "ic14", lado: 512 },
];

/** Um .ico com uma imagem PNG por tamanho (o Windows lê PNG dentro do .ico desde o Vista). */
export function montarIco(imagens: Array<{ lado: number; png: Uint8Array }>): Uint8Array {
  const cabeca = 6 + 16 * imagens.length;
  const total = cabeca + imagens.reduce((s, i) => s + i.png.length, 0);
  const saida = new Uint8Array(total);
  const v = new DataView(saida.buffer);
  v.setUint16(0, 0, true);
  v.setUint16(2, 1, true);
  v.setUint16(4, imagens.length, true);
  let onde = cabeca;
  imagens.forEach((im, i) => {
    const e = 6 + 16 * i;
    v.setUint8(e, im.lado >= 256 ? 0 : im.lado);
    v.setUint8(e + 1, im.lado >= 256 ? 0 : im.lado);
    v.setUint16(e + 4, 1, true);
    v.setUint16(e + 6, 32, true);
    v.setUint32(e + 8, im.png.length, true);
    v.setUint32(e + 12, onde, true);
    saida.set(im.png, onde);
    onde += im.png.length;
  });
  return saida;
}

/** Os tamanhos que um .ico diz ter (0 no cabeçalho quer dizer 256). */
export function tamanhosDoIco(ico: Uint8Array): number[] {
  const v = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
  const n = v.getUint16(4, true);
  return Array.from({ length: n }, (_, i) => v.getUint8(6 + 16 * i) || 256);
}

/** Um .icns com uma imagem PNG por parte. */
export function montarIcns(partes: Array<{ tipo: string; png: Uint8Array }>): Uint8Array {
  const total = 8 + partes.reduce((s, p) => s + 8 + p.png.length, 0);
  const saida = new Uint8Array(total);
  const v = new DataView(saida.buffer);
  const tipo = (onde: number, t: string) => [...t].forEach((c, i) => v.setUint8(onde + i, c.charCodeAt(0)));
  tipo(0, "icns");
  v.setUint32(4, total);
  let onde = 8;
  for (const p of partes) {
    tipo(onde, p.tipo);
    v.setUint32(onde + 4, 8 + p.png.length);
    saida.set(p.png, onde + 8);
    onde += 8 + p.png.length;
  }
  return saida;
}

/** Desenha cada SVG no tamanho pedido, com o fundo transparente. */
export async function desenhar(pedidos: Array<{ svg: string; lado: number }>): Promise<Uint8Array[]> {
  const require = createRequire(import.meta.url);
  const { chromium } = require("playwright");
  const navegador = await chromium.launch();
  try {
    const pagina = await navegador.newPage();
    const saidas: Uint8Array[] = [];
    for (const { svg: s, lado } of pedidos) {
      await pagina.setViewportSize({ width: lado, height: lado });
      const ajustado = s.replace(/width="\d+" height="\d+"/, `width="${lado}" height="${lado}"`);
      await pagina.setContent(`<html><body style="margin:0;background:transparent">${ajustado}</body></html>`);
      saidas.push(new Uint8Array(await pagina.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: lado, height: lado } })));
    }
    return saidas;
  } finally {
    await navegador.close();
  }
}

async function principal() {
  const lados = [...new Set([...TAMANHOS_DO_ICO, ...TAMANHOS_DO_FAVICON, ...PNGS.map((p) => p.lado), ...PARTES_DO_ICNS.map((p) => p.lado)])];
  const pngs = await desenhar(lados.map((lado) => ({ svg: svgDoTamanho(lado), lado })));
  const png = (lado: number) => pngs[lados.indexOf(lado)];
  const i = process.argv.indexOf("--amostra");
  if (i >= 0) {
    const pasta = process.argv[i + 1];
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, "grande.svg"), svgGrandeOuMedio("grande"));
    writeFileSync(join(pasta, "medio.svg"), svgGrandeOuMedio("medio"));
    for (const lado of Object.keys(PEQUENOS)) writeFileSync(join(pasta, `pequeno-${lado}.svg`), svgDoTamanho(Number(lado)));
    for (const lado of lados) writeFileSync(join(pasta, `${lado}.png`), png(lado));
    console.log(`Amostra gravada em ${pasta}`);
    return;
  }
  const pasta = join("src-tauri", "icons");
  for (const p of PNGS) writeFileSync(join(pasta, p.nome), png(p.lado));
  writeFileSync(join(pasta, "icon.ico"), montarIco(TAMANHOS_DO_ICO.map((lado) => ({ lado, png: png(lado) }))));
  writeFileSync(join(pasta, "icon.icns"), montarIcns(PARTES_DO_ICNS.map((p) => ({ tipo: p.tipo, png: png(p.lado) }))));
  writeFileSync(join("public", "favicon.ico"), montarIco(TAMANHOS_DO_FAVICON.map((lado) => ({ lado, png: png(lado) }))));
  console.log("Ícones gravados em src-tauri/icons/ e public/favicon.ico");
}

if (process.argv[1]?.endsWith("icone-do-programa.ts")) void principal();
