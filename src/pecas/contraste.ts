// Ajuda dos testes das peças: lê as cores do src/tema/tema.css e calcula o contraste (fórmula do WCAG 2.x).

import { readFileSync } from "node:fs";

const tema = readFileSync("src/tema/tema.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
const iniClaro = tema.indexOf(':root,\n:root[data-tema="claro"]');
const iniEscuro = tema.indexOf(':root[data-tema="escuro"]');
const iniFinal = tema.lastIndexOf(":root {");

function cores(trecho: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const m of trecho.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) mapa.set(m[1].slice(2), m[2].toLowerCase());
  return mapa;
}

export type Tema = "claro" | "escuro";
export const CORES: Record<Tema, Map<string, string>> = {
  claro: cores(tema.slice(iniClaro, iniEscuro)),
  escuro: cores(tema.slice(iniEscuro, iniFinal)),
};

// "Mais contraste" (R25): o tema comum com o que o src/tema/mais-contraste.css troca por cima.
const mais = readFileSync("src/tema/mais-contraste.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
const trocas = (seletor: string): Map<string, string> => {
  const inicio = mais.indexOf(seletor);
  if (inicio < 0) throw new Error(`não achei ${seletor} no mais-contraste.css`);
  return cores(mais.slice(inicio, mais.indexOf("}", inicio)));
};
export const CORES_COM_MAIS_CONTRASTE: Record<Tema, Map<string, string>> = {
  claro: new Map([...CORES.claro, ...trocas(':root[data-contraste="mais"]:not([data-tema="escuro"]) {')]),
  escuro: new Map([...CORES.escuro, ...trocas(':root[data-contraste="mais"][data-tema="escuro"] {')]),
};

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** Mistura em sRGB, como o color-mix(in srgb, a N%, b) do CSS. */
export function misturar(a: string, porcentagemDeA: number, b: string): string {
  const [ra, rb] = [rgb(a), rgb(b)];
  const p = porcentagemDeA / 100;
  return "#" + ra.map((v, i) => Math.round(v * p + rb[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
}

function luminancia(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
