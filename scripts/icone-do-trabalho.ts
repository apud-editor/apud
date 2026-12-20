// O ícone do arquivo .apud no Explorador do Windows (R9d, W25): a folha do trabalho com o favo da marca (kit v2,
// src/marca/desenho.ts). Gera src-tauri/icons/trabalho-do-apud.svg e src-tauri/icons/trabalho-do-apud.ico (16 a 256 px),
// que o instalador põe ao lado do Apud.exe e registra como o ícone do .apud (src-tauri/windows/ganchos.nsh).
//
// Uso: npx tsx scripts/icone-do-trabalho.ts            (grava o ícone escolhido)
//      npx tsx scripts/icone-do-trabalho.ts --opcoes D (grava em D as imagens das três opções desenhadas na R9d)
// Precisa do Playwright e do Chromium dele (o mesmo das fotos das partes), para desenhar o SVG em cada tamanho.

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { ABELHA, CAIXA_DO_FAVO, LINHAS_DO_FAVO } from "../src/marca/desenho";

const COBALTO = "#1248D2";
const GRAFITE = "#262626";
const AZUL_CLARO = "#8EABFF";
const BRANCO = "#FFFFFF";
const FUNDO_CLARO = "#F6F8FC";
/** A borda da folha: o grafite misturado ao branco, para a folha branca não sumir no fundo branco do Explorador. */
const BORDA = "#8C93A3";

/** A folha (256 × 256): o corpo com o canto dobrado em cima, à direita. */
const FOLHA = { x: 36, y: 12, largura: 184, altura: 232, dobra: 52, canto: 14 };

function caminhoDaFolha(f = FOLHA): string {
  const { x, y, largura: l, altura: a, dobra: d, canto: c } = f;
  return `M${x + c} ${y} H${x + l - d} L${x + l} ${y + d} V${y + a - c} Q${x + l} ${y + a} ${x + l - c} ${y + a} H${x + c} Q${x} ${y + a} ${x} ${y + a - c} V${y + c} Q${x} ${y} ${x + c} ${y} Z`;
}
function caminhoDaDobra(f = FOLHA): string {
  const { x, y, largura: l, dobra: d } = f;
  return `M${x + l - d} ${y} V${y + d - 8} Q${x + l - d} ${y + d} ${x + l - d + 8} ${y + d} H${x + l} Z`;
}

/** O favo (as cinco linhas e a abelha) com a largura `largura`, o centro em (cx, cy). */
function favo(cx: number, cy: number, largura: number, linhas: string, abelha: string): string {
  const k = largura / CAIXA_DO_FAVO.largura;
  const tx = cx - (CAIXA_DO_FAVO.x + CAIXA_DO_FAVO.largura / 2) * k;
  const ty = cy - (CAIXA_DO_FAVO.y + CAIXA_DO_FAVO.altura / 2) * k;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(5)})">${LINHAS_DO_FAVO.map((d) => `<path d="${d}" fill="${linhas}"/>`).join("")}<circle cx="${ABELHA.cx}" cy="${ABELHA.cy}" r="${ABELHA.r}" fill="${abelha}"/></g>`;
}

const svg = (corpo: string, lado = 256) => `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">${corpo}</svg>`;

/** Opção A, a escolhida: a folha branca, com o favo cobalto e a abelha grafite (o "claro" do kit). */
export const OPCAO_A = svg(
  `<path d="${caminhoDaFolha()}" fill="${BRANCO}" stroke="${BORDA}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="${caminhoDaDobra()}" fill="${FUNDO_CLARO}" stroke="${BORDA}" stroke-width="6" stroke-linejoin="round"/>` +
    favo(128, 146, 140, COBALTO, GRAFITE),
);

/** Opção B: a folha com linhas de texto e o ícone do Apud (o quadrado cobalto) no canto de baixo, como os do Office. */
export const OPCAO_B = svg(
  `<path d="${caminhoDaFolha()}" fill="${BRANCO}" stroke="${BORDA}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="${caminhoDaDobra()}" fill="${FUNDO_CLARO}" stroke="${BORDA}" stroke-width="6" stroke-linejoin="round"/>` +
    [88, 116, 144].map((y, i) => `<rect x="${i === 0 ? 92 : 70}" y="${y}" width="${i === 0 ? 102 : 124}" height="12" rx="6" fill="#C9D0DE"/>`).join("") +
    `<rect x="16" y="140" width="112" height="112" rx="24" fill="${COBALTO}"/>` +
    favo(72, 196, 80, BRANCO, AZUL_CLARO),
);

/** Opção C: a folha cobalto, com o favo branco e a abelha azul clara (o ícone do programa em forma de folha). */
export const OPCAO_C = svg(
  `<path d="${caminhoDaFolha()}" fill="${COBALTO}"/>` + `<path d="${caminhoDaDobra()}" fill="${AZUL_CLARO}"/>` + favo(128, 146, 140, BRANCO, AZUL_CLARO),
);

/**
 * A opção A desenhada no grid de 16 px (como o ícone pequeno do kit): linhas inteiras, sem meio-pixel, para não borrar
 * no Explorador em "Detalhes" e "Lista". A folha com borda de 1 px e a dobra; o favo em quatro linhas de 2 px com o
 * recuo na primeira, e a abelha 2 × 2 no fim da última.
 */
export const OPCAO_A_16 = svg(
  `<path d="M2.5 0.5 H10 L13.5 4 V15.5 H2.5 Z" fill="${BRANCO}" stroke="${BORDA}" stroke-width="1" shape-rendering="crispEdges"/>` +
    `<path d="M9.5 0.5 V4.5 H13.5" fill="none" stroke="${BORDA}" stroke-width="1" shape-rendering="crispEdges"/>` +
    `<g fill="${COBALTO}" shape-rendering="crispEdges"><rect x="6" y="5" width="5" height="2"/><rect x="4" y="8" width="8" height="2"/><rect x="5" y="11" width="3" height="2"/></g>` +
    `<rect x="9" y="11" width="2" height="2" fill="${GRAFITE}" shape-rendering="crispEdges"/>`,
  16,
);

const TAMANHOS = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];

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

async function desenhar(svgs: Array<{ svg: string; lado: number }>): Promise<Uint8Array[]> {
  const require = createRequire(import.meta.url);
  const { chromium } = require("playwright");
  const navegador = await chromium.launch();
  try {
    const pagina = await navegador.newPage();
    const saidas: Uint8Array[] = [];
    for (const { svg: s, lado } of svgs) {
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
  const i = process.argv.indexOf("--opcoes");
  if (i >= 0) {
    const pasta = process.argv[i + 1];
    mkdirSync(pasta, { recursive: true });
    const opcoes = { a: OPCAO_A, b: OPCAO_B, c: OPCAO_C };
    for (const [nome, s] of Object.entries(opcoes)) {
      const lados = [256, 48, 32, 16];
      const pngs = await desenhar(lados.map((lado) => ({ svg: nome === "a" && lado === 16 ? OPCAO_A_16 : s, lado })));
      pngs.forEach((png, j) => writeFileSync(join(pasta, `opcao-${nome}-${lados[j]}.png`), png));
      writeFileSync(join(pasta, `opcao-${nome}.svg`), s);
    }
    console.log(`Opções gravadas em ${pasta}`);
    return;
  }
  const pngs = await desenhar(TAMANHOS.map((lado) => ({ svg: lado <= 20 ? OPCAO_A_16 : OPCAO_A, lado })));
  const pasta = join("src-tauri", "icons");
  writeFileSync(join(pasta, "trabalho-do-apud.svg"), OPCAO_A);
  writeFileSync(join(pasta, "trabalho-do-apud.ico"), montarIco(TAMANHOS.map((lado, j) => ({ lado, png: pngs[j] }))));
  console.log(`Ícone gravado em ${join(pasta, "trabalho-do-apud.ico")}`);
}

if (process.argv[1]?.endsWith("icone-do-trabalho.ts")) void principal();
