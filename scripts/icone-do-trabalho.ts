// O ícone do arquivo .apud no Explorador do Windows (R9d, W25; cores do kit "tinta e mel" na R10b; a colmeia que pinga na R16, no desenho do Francisco na R16c): a folha do trabalho
// com o canto dobrado e o favo da marca (src/marca/desenho.ts). Gera src-tauri/icons/trabalho-do-apud.svg e
// src-tauri/icons/trabalho-do-apud.ico (16 a 256 px), que o instalador põe ao lado do Apud.exe e registra como o ícone
// do .apud (src-tauri/windows/ganchos.nsh). As outras opções desenhadas na R9d (em cobalto) saíram com o kit novo.
//
// Uso: npx tsx scripts/icone-do-trabalho.ts
// Precisa do Playwright e do Chromium dele (o mesmo das fotos das partes), para desenhar o SVG em cada tamanho.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ABELHA, CAIXA_DO_FAVO, LINHAS_DO_FAVO } from "../src/marca/desenho";
import { MEL, TINTA, colmeiaEncaixada, desenhar, montarIco, type Encaixe } from "./icone-do-programa";

export { montarIco };

/** A folha, a dobra e a borda (a borda mais escura que a folha, para ela não sumir no branco do Explorador). */
export const FOLHA_DO_TRABALHO = "#fffdf7";
export const DOBRA = "#f6eedd";
export const BORDA = "#b09a7c";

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
    favo(128, 152, 136, MEL, TINTA),
);

/** As medidas da colmeia nas folhas pequenas (o de 16 px não tem lugar para as quatro linhas e tem desenho próprio). */
const FOLHAS_PEQUENAS: Record<number, { folha: { x: number; direita: number; altura: number; dobra: number }; colmeia: Encaixe }> = {
  20: { folha: { x: 2.5, direita: 16.5, altura: 19.5, dobra: 4 }, colmeia: { topo: 6, linha: 2, vao: 1, margem: 4, largura: 12, ponta: 13.6, bolinha: { cx: 13.4, cy: 16.1, r: 1.45 } } },
  24: { folha: { x: 3.5, direita: 20.5, altura: 23.5, dobra: 5 }, colmeia: { topo: 7, linha: 2, vao: 2, margem: 5, largura: 14.5, ponta: 17.2, bolinha: { cx: 16.3, cy: 20, r: 1.7 } } },
  32: { folha: { x: 4.5, direita: 27.5, altura: 31.5, dobra: 6 }, colmeia: { topo: 9, linha: 3, vao: 2, margem: 6.5, largura: 19, ponta: 22.2, bolinha: { cx: 21.3, cy: 25.6, r: 2.1 } } },
};

/** A folha em 20, 24 e 32 px: a borda de 1 px e a colmeia da marca, encaixada em pixels inteiros. */
export function folhaPequena(lado: number): string {
  const { folha: f, colmeia } = FOLHAS_PEQUENAS[lado];
  const quina = f.direita - f.dobra;
  return svg(
    `<path d="M${f.x} .5H${quina}L${f.direita} ${f.dobra + 0.5}V${f.altura}H${f.x}Z" fill="${FOLHA_DO_TRABALHO}" stroke="${BORDA}" stroke-linejoin="round"/>` +
      `<path d="M${quina} .5V${f.dobra + 0.5}H${f.direita}Z" fill="${DOBRA}" stroke="${BORDA}" stroke-linejoin="round"/>${colmeiaEncaixada(colmeia, MEL, TINTA)}`,
    lado,
  );
}

/** Em 16 px: três linhas, com o pingo e a bolinha. */
export const OPCAO_A_16 = svg(
  `<path d="M2.5 .5H10L13.5 4V15.5H2.5Z" fill="${FOLHA_DO_TRABALHO}" stroke="${BORDA}"/><path d="M9.5 .5V4.5H13.5Z" fill="${DOBRA}" stroke="${BORDA}"/>` +
    `<path fill="${MEL}" d="M5 5h3.4l.8 2H5zM4.6 8h7.2l.7 1.6-.5.4h-.6v.6a1.2 1.2 0 0 1-2.4 0V10H4zM4 11h3.6l.8 2H5z"/><circle cx="10.4" cy="13.1" r="1.2" fill="${TINTA}"/>`,
  16,
);

/** O desenho de cada tamanho: o próprio em 16, 20, 24 e 32 px, e a folha grande nos outros. */
export function trabalhoDoTamanho(lado: number): string {
  if (lado === 16) return OPCAO_A_16;
  return lado in FOLHAS_PEQUENAS ? folhaPequena(lado) : OPCAO_A;
}

const TAMANHOS = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];

async function principal() {
  const pngs = await desenhar(TAMANHOS.map((lado) => ({ svg: trabalhoDoTamanho(lado), lado })));
  const pasta = join("src-tauri", "icons");
  writeFileSync(join(pasta, "trabalho-do-apud.svg"), OPCAO_A);
  writeFileSync(join(pasta, "trabalho-do-apud.ico"), montarIco(TAMANHOS.map((lado, j) => ({ lado, png: pngs[j] }))));
  console.log(`Ícone gravado em ${join(pasta, "trabalho-do-apud.ico")}`);
}

if (process.argv[1]?.endsWith("icone-do-trabalho.ts")) void principal();
