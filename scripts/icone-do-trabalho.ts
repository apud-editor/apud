// O ícone do arquivo .apud no Explorador do Windows (R9d, W25; cores do kit "tinta e mel" na R10b; a colmeia que pinga na R16): a folha do trabalho
// com o canto dobrado e o favo da marca (src/marca/desenho.ts). Gera src-tauri/icons/trabalho-do-apud.svg e
// src-tauri/icons/trabalho-do-apud.ico (16 a 256 px), que o instalador põe ao lado do Apud.exe e registra como o ícone
// do .apud (src-tauri/windows/ganchos.nsh). As outras opções desenhadas na R9d (em cobalto) saíram com o kit novo.
//
// Uso: npx tsx scripts/icone-do-trabalho.ts
// Precisa do Playwright e do Chromium dele (o mesmo das fotos das partes), para desenhar o SVG em cada tamanho.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ABELHA, CAIXA_DO_FAVO, LINHAS_DO_FAVO } from "../src/marca/desenho";
import { MEL, TINTA, desenhar, montarIco } from "./icone-do-programa";

export { montarIco };

/** A folha, a dobra e a borda (a borda mais escura que a folha, para ela não sumir no branco do Explorador). */
export const FOLHA_DO_TRABALHO = "#fffdf7";
export const DOBRA = "#f4f2ea";
export const BORDA = "#a39b86";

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

/** O favo (as linhas e a abelha) com a largura `largura`, o centro em (cx, cy). */
function favo(cx: number, cy: number, largura: number, linhas: string, abelha: string): string {
  const k = largura / CAIXA_DO_FAVO.largura;
  const tx = cx - (CAIXA_DO_FAVO.x + CAIXA_DO_FAVO.largura / 2) * k;
  const ty = cy - (CAIXA_DO_FAVO.y + CAIXA_DO_FAVO.altura / 2) * k;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(5)})">${LINHAS_DO_FAVO.map((d) => `<path d="${d}" fill="${linhas}"/>`).join("")}<circle cx="${ABELHA.cx}" cy="${ABELHA.cy}" r="${ABELHA.r}" fill="${abelha}"/></g>`;
}

const svg = (corpo: string, lado = 256) => `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">${corpo}</svg>`;

/** A folha clara, com a dobra, o favo de mel e a abelha de tinta (a opção A da R9d, nas cores novas). */
export const OPCAO_A = svg(
  `<path d="${caminhoDaFolha()}" fill="${FOLHA_DO_TRABALHO}" stroke="${BORDA}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="${caminhoDaDobra()}" fill="${DOBRA}" stroke="${BORDA}" stroke-width="6" stroke-linejoin="round"/>` +
    favo(128, 150, 140, MEL, TINTA),
);

/**
 * A mesma folha no grid de 16 px (como o ícone pequeno do kit): linhas inteiras, sem meio-pixel, para não borrar
 * no Explorador em "Detalhes" e "Lista". A folha com borda de 1 px e a dobra; o favo em três linhas de 2 px com o
 * recuo na primeira, e a abelha, um círculo de 3 px, no fim da última.
 */
export const OPCAO_A_16 = svg(
  `<path d="M2.5 0.5 H10 L13.5 4 V15.5 H2.5 Z" fill="${FOLHA_DO_TRABALHO}" stroke="${BORDA}" stroke-width="1" shape-rendering="crispEdges"/>` +
    `<path d="M9.5 0.5 V4.5 H13.5 Z" fill="${DOBRA}" stroke="${BORDA}" stroke-width="1" shape-rendering="crispEdges"/>` +
    `<g fill="${MEL}" shape-rendering="crispEdges"><rect x="5" y="5" width="4" height="2"/><rect x="4" y="8" width="8" height="2"/><rect x="4" y="11" width="4" height="2"/></g>` +
    `<circle cx="10.5" cy="12.5" r="1.5" fill="${TINTA}"/>`,
  16,
);

const TAMANHOS = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];

async function principal() {
  const pngs = await desenhar(TAMANHOS.map((lado) => ({ svg: lado <= 20 ? OPCAO_A_16 : OPCAO_A, lado })));
  const pasta = join("src-tauri", "icons");
  writeFileSync(join(pasta, "trabalho-do-apud.svg"), OPCAO_A);
  writeFileSync(join(pasta, "trabalho-do-apud.ico"), montarIco(TAMANHOS.map((lado, j) => ({ lado, png: pngs[j] }))));
  console.log(`Ícone gravado em ${join(pasta, "trabalho-do-apud.ico")}`);
}

if (process.argv[1]?.endsWith("icone-do-trabalho.ts")) void principal();
