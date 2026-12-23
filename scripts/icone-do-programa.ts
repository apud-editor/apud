// O ícone do programa (R16, o kit v4, "a colmeia que pinga"): um quadrado de cantos redondos cor de mel, com a colmeia e a
// abelha em tinta. Sem sombra e sem borda, com o fundo transparente nos cantos. O desenho é o de src/marca/desenho.ts, sem
// redesenhar. O grande (acima de 64 px) e o médio (de 25 a 64 px) mudam só a escala da colmeia dentro do quadrado; em 16,
// 20 e 24 px, cada tamanho tem um desenho próprio, na grade dele, para as linhas caírem em pixels inteiros.
//
// Gera de uma vez: src-tauri/icons/ (os PNG, o icon.ico, o icon.icns, os Square… e o StoreLogo) e public/favicon.ico.
// As cores são as mesmas nos dois temas do Windows. O fundo é o `--mel` do tema escuro, e a tinta, o
// `--logo` do tema claro (um teste confere).
//
// Uso: npx tsx scripts/icone-do-programa.ts            (grava todos os arquivos)
//      npx tsx scripts/icone-do-programa.ts --amostra D (grava em D os SVG e um PNG de cada tamanho, para olhar)
// Precisa do Playwright e do Chromium dele (o mesmo das fotos das partes), para desenhar o SVG em cada tamanho.

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { ABELHA, LINHAS_DO_FAVO } from "../src/marca/desenho";

/** O mel da marca no claro: o `--mel` do tema claro (src/tema/tema.css). É o do ícone do .apud. */
export const MEL = "#e8a200";
/** O fundo do ícone do programa: o `--mel` do tema escuro, que contrasta mais com a tinta. */
export const MEL_DO_ICONE = "#f4b92a";
/** A tinta: a abelha junto do favo (o `--logo` do tema claro). */
export const TINTA = "#201e19";

type Desenho = "grande" | "medio" | "pequeno";

/** Qual desenho vale para cada tamanho: pequeno até 24 px; médio de 25 a 64 px; grande acima de 64 px. */
export function desenhoDoTamanho(lado: number): Desenho {
  if (lado <= 24) return "pequeno";
  if (lado <= 64) return "medio";
  return "grande";
}

/** A escala da colmeia dentro do quadrado: um pouco maior no médio, para se ler melhor. */
const ESCALA = { grande: 0.975, medio: 1.034 } as const;

/** O grande e o médio, na grade de 1024, com o fundo transparente. */
export function svgGrandeOuMedio(qual: "grande" | "medio"): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">` +
    `<rect width="1024" height="1024" rx="225" fill="${MEL_DO_ICONE}"/>` +
    `<g transform="translate(512 512) scale(${ESCALA[qual]}) translate(-512 -512)" fill="${TINTA}">${LINHAS_DO_FAVO.map((d) => `<path d="${d}"/>`).join("")}` +
    `<circle cx="${ABELHA.cx}" cy="${ABELHA.cy}" r="${ABELHA.r}"/></g></svg>`
  );
}

/** Os pequenos: um desenho para cada tamanho, na grade dele, sem redimensionar. */
export const PEQUENOS = {
  16: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" rx="3.52" fill="${MEL_DO_ICONE}"/><rect x="5" y="2.0" width="6" height="2" rx="0.5" fill="${TINTA}"/><rect x="2" y="5.0" width="12" height="2" rx="0.5" fill="${TINTA}"/><rect x="2" y="8.0" width="6" height="2" rx="0.5" fill="${TINTA}"/><rect x="4" y="11.0" width="4" height="2" rx="0.5" fill="${TINTA}"/><path d="M10 6.4h3v1.1a1.5 0.8 0 0 1 -3 0z" fill="${TINTA}"/><circle cx="11.5" cy="12" r="2" fill="${TINTA}"/></svg>`,
  20: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><rect width="20" height="20" rx="4.40" fill="${MEL_DO_ICONE}"/><rect x="6" y="3" width="8" height="2" rx="0.5" fill="${TINTA}"/><rect x="3" y="7" width="14" height="2" rx="0.5" fill="${TINTA}"/><rect x="3" y="11" width="7" height="2" rx="0.5" fill="${TINTA}"/><rect x="5" y="15" width="5" height="2" rx="0.5" fill="${TINTA}"/><path d="M12 8.4h4v1.6a2.0 1.3 0 0 1 -4 0z" fill="${TINTA}"/><circle cx="14" cy="15.5" r="2.5" fill="${TINTA}"/></svg>`,
  24: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect width="24" height="24" rx="5.28" fill="${MEL_DO_ICONE}"/><rect x="8" y="3" width="8" height="3" rx="0.5" fill="${TINTA}"/><rect x="3" y="8" width="18" height="3" rx="0.5" fill="${TINTA}"/><rect x="3" y="13" width="9" height="3" rx="0.5" fill="${TINTA}"/><rect x="6" y="18" width="6" height="3" rx="0.5" fill="${TINTA}"/><path d="M14 10.4h5v1.85a2.5 1.55 0 0 1 -5 0z" fill="${TINTA}"/><circle cx="17" cy="18" r="3.2" fill="${TINTA}"/></svg>`,
} as const;

export function svgDoTamanho(lado: number): string {
  const qual = desenhoDoTamanho(lado);
  if (qual !== "pequeno") return svgGrandeOuMedio(qual);
  const pequeno = PEQUENOS[lado as keyof typeof PEQUENOS];
  if (!pequeno) throw new Error(`Não há desenho pequeno de ${lado} px: só de ${Object.keys(PEQUENOS).join(", ")}.`);
  return pequeno;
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
    for (const [lado, desenho] of Object.entries(PEQUENOS)) writeFileSync(join(pasta, `pequeno-${lado}.svg`), desenho);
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
