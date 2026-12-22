// O ícone do programa (R10b, etapa 10, o kit "tinta e mel"; folha maior na R10d; proporções na R10g): o "papel". Uma folha clara de cantos redondos, sem borda,
// solta do fundo por uma sombra leve, com o favo de mel e a abelha de tinta. O desenho do favo é o de
// src/marca/desenho.ts, sem redesenhar. Três desenhos, pelo tamanho: o grande (acima de 64 px) e o médio (de 32 a 64 px),
// na grade de 1024, e o pequeno (16, 20 e 24 px), na grade de 16, com a sombra virando só o fio de baixo. A folha ocupa 99% do quadro e o favo cerca de 74% da folha
// (no pequeno, 12 dos 16 px), com folga em volta (R10g).
//
// Gera de uma vez: src-tauri/icons/ (os PNG, o icon.ico, o icon.icns, os Square… e o StoreLogo) e public/favicon.ico.
// As cores são as mesmas nos dois temas do Windows. O mel é um só: o `--mel` do tema claro (um teste confere).
//
// Uso: npx tsx scripts/icone-do-programa.ts            (grava todos os arquivos)
//      npx tsx scripts/icone-do-programa.ts --amostra D (grava em D os SVG e um PNG de cada tamanho, para olhar)
// Precisa do Playwright e do Chromium dele (o mesmo das fotos das partes), para desenhar o SVG em cada tamanho.

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { ABELHA, LINHAS_DO_FAVO } from "../src/marca/desenho";

/** O mel da marca: um só, o `--mel` do tema claro (src/tema/tema.css). */
export const MEL = "#e8a200";
/** A tinta: a abelha junto do favo (o `--logo` do tema claro). */
export const TINTA = "#201e19";
/** A folha do ícone. */
export const FOLHA = "#fffdf7";
/** A cor da sombra (usada com opacidade). */
export const SOMBRA = "#4a3a10";

type Desenho = "grande" | "medio" | "pequeno";

/** Qual desenho vale para cada tamanho: pequeno até 24 px; médio de 25 a 64 px; grande acima de 64 px. */
export function desenhoDoTamanho(lado: number): Desenho {
  if (lado <= 24) return "pequeno";
  if (lado <= 64) return "medio";
  return "grande";
}

const MEDIDAS = {
  grande: {
    baixo: { x: 8, y: 18, l: 1008, a: 1002, rx: 218, opacidade: 0.34, desfoque: 9 },
    volta: { x: 4, y: 2, l: 1016, a: 1006, rx: 218, opacidade: 0.3, desfoque: 5 },
    favo: "translate(512 505) scale(0.99) translate(-512 -517)",
    raio: ABELHA.r,
  },
  medio: {
    baixo: { x: 8, y: 22, l: 1008, a: 998, rx: 218, opacidade: 0.45, desfoque: 10 },
    volta: { x: 4, y: 2, l: 1016, a: 1004, rx: 218, opacidade: 0.5, desfoque: 8 },
    favo: "translate(512 504) scale(0.99) translate(-512 -517)",
    raio: 58.4,
  },
} as const;

/** O grande e o médio, na grade de 1024, com o fundo transparente. */
export function svgGrandeOuMedio(qual: "grande" | "medio"): string {
  const m = MEDIDAS[qual];
  const r = (q: { x: number; y: number; l: number; a: number; rx: number }, resto: string) =>
    `<rect x="${q.x}" y="${q.y}" width="${q.l}" height="${q.a}" rx="${q.rx}" ${resto}/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">` +
    `<defs><filter id="d1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${m.baixo.desfoque}"/></filter>` +
    `<filter id="d2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${m.volta.desfoque}"/></filter></defs>` +
    r(m.baixo, `fill="${SOMBRA}" opacity="${m.baixo.opacidade}" filter="url(#d1)"`) +
    r(m.volta, `fill="${SOMBRA}" opacity="${m.volta.opacidade}" filter="url(#d2)"`) +
    r(m.volta, `fill="${FOLHA}"`) +
    `<g transform="${m.favo}">${LINHAS_DO_FAVO.map((d) => `<path d="${d}" fill="${MEL}"/>`).join("")}` +
    `<circle cx="${ABELHA.cx}" cy="${ABELHA.cy}" r="${m.raio}" fill="${TINTA}"/></g></svg>`
  );
}

/** O pequeno (16, 20 e 24 px), na grade de 16. */
export function svgPequeno(): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">` +
    `<rect width="16" height="16" rx="3.5" fill="${SOMBRA}" opacity="0.34"/>` +
    `<rect width="16" height="15" rx="3.5" fill="${FOLHA}"/>` +
    `<path d="M5 2h6v2H5z M3 5h10v2H3z M2 8h12v2H2z M4 11h4v2H4z" fill="${MEL}"/>` +
    `<path d="M9 11h2v2H9z" fill="${TINTA}"/></svg>`
  );
}

export function svgDoTamanho(lado: number): string {
  const qual = desenhoDoTamanho(lado);
  return qual === "pequeno" ? svgPequeno() : svgGrandeOuMedio(qual);
}

/** Os tamanhos de dentro do icon.ico (o Windows escolhe o mais perto de cada lugar). */
export const TAMANHOS_DO_ICO = [16, 20, 24, 32, 40, 48, 64, 128, 256];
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
    writeFileSync(join(pasta, "pequeno.svg"), svgPequeno());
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
