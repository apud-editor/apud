// O mel da marca (kit v5): como a segunda linha do favo muda enquanto o pingo entra, assenta e recolhe, e como a gota cai.
// Veio do roteiro do kit, com as medidas que o Francisco aprovou vendo as animações: não ajustar os números à mão.
// Todo caminho daqui tem os mesmos comandos de LINHAS_DO_FAVO[1], na mesma ordem: entre dois passos, é só misturar os números.

import { ABELHA, LINHAS_DO_FAVO } from "./desenho";

type P = [number, number];
type Medidas = { D: number; rb: number; rv: number; nk: number; yk: number; xs: number; v: number; xc: number; h: number; wt: number; wf: number };

/** A escala do desenho original e onde fica a base da segunda linha; as medidas abaixo estão nessa escala. */
const ESCALA = 1.294293;
const BASE = 476.02;
const X = (x: number) => (x - 873) * ESCALA + 512;
const CENTRO = 1019.95;
const curvas = (d: string): P[][] => {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const p = Array.from({ length: n.length / 2 }, (_, i): P => [(n[2 * i] - 512) / ESCALA + 873, (n[2 * i + 1] - BASE) / ESCALA]);
  return Array.from({ length: (p.length - 1) / 3 }, (_, i) => p.slice(3 * i, 3 * i + 4));
};
const LINHA = curvas(LINHAS_DO_FAVO[1]);
const DIREITA = LINHA[3][3];
const ESQUERDA = LINHA[LINHA.length - 4][3];

const entre = (x: number) => Math.max(0, Math.min(1, x));
const suave = (x: number) => entre(x) ** 2 * (3 - 2 * entre(x));
const mais = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const longe = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const reta = (a: P, b: P): P[] => [a, [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + ((b[0] - a[0]) * 2) / 3, a[1] + ((b[1] - a[1]) * 2) / 3], b];

/** Uma medida ao longo do tempo: passa por todos os pontos sem trancos e sem passar deles (interpolação PCHIP). */
export function trilha(pontos: readonly P[]): (x: number) => number {
  const n = pontos.length - 1;
  const h = Array.from({ length: n }, (_, i) => pontos[i + 1][0] - pontos[i][0]);
  const s = h.map((v, i) => (pontos[i + 1][1] - pontos[i][1]) / v);
  const ponta = (h0: number, h1: number, s0: number, s1: number) => {
    const d = ((2 * h0 + h1) * s0 - h0 * s1) / (h0 + h1);
    if (Math.sign(d) !== Math.sign(s0)) return 0;
    return Math.sign(s0) !== Math.sign(s1) && Math.abs(d) > 3 * Math.abs(s0) ? 3 * s0 : d;
  };
  const m = pontos.map((_, i) => {
    if (i === 0) return ponta(h[0], h[1], s[0], s[1]);
    if (i === n) return ponta(h[n - 1], h[n - 2], s[n - 1], s[n - 2]);
    if (s[i - 1] * s[i] <= 0) return 0;
    const [a, b] = [2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]];
    return (a + b) / (a / s[i - 1] + b / s[i]);
  });
  return (x) => {
    const v = Math.max(pontos[0][0], Math.min(pontos[n][0], x));
    const i = Math.max(0, pontos.findIndex((p, k) => k > 0 && v <= p[0]) - 1);
    const u = (v - pontos[i][0]) / h[i];
    return (2 * u ** 3 - 3 * u * u + 1) * pontos[i][1] + (u ** 3 - 2 * u * u + u) * h[i] * m[i] + (3 * u * u - 2 * u ** 3) * pontos[i + 1][1] + (u ** 3 - u * u) * h[i] * m[i + 1];
  };
}

/** A segunda linha com um pingo: D é a altura dele; rb e rv, a barriga; nk e yk, o pescoço; xs, o ombro esquerdo; v, xc, h, wt e wf, o mel que corre pela linha. */
function linha(o: Medidas, centro = CENTRO): string {
  const { rb, rv, nk, yk, xs, v, xc, wt, wf } = o;
  const D = Math.max(o.D, 0.01);
  const angulo = (Math.PI / 2) * (1 - (1 - Math.min(1, D / 98)) ** 1.45);
  const s = suave((D - 44) / 88);
  const lado = (sg: 1 | -1) => {
    const t: P = [sg * Math.cos(angulo), -Math.sin(angulo)];
    const yc = D - rv;
    const yw = Math.min(yk, yc - 12 * (1 - suave((D - 110) / 30)) - 2.3 * Math.max(0, rb - nk));
    const meio: P = [centro + sg * rb, D * 0.45 * (1 - s) + ((yc + yw) / 2) * s];
    const c = 0.2 * rb * (1 - s) + Math.abs(yc - yw) * s;
    const z = suave(((rb - nk) / rb) * 2.2);
    return { t, a: mais(mais(meio, t, c / 2), [-sg * (rb - nk) * s, 0]), b: mais(meio, t, -c / 2), k: c * (1 / 3 + 0.17 * z), kb: c * (1 / 3 + 0.13 * z) };
  };
  const d = lado(1);
  const e = lado(-1);
  const hq = (1 - s) * 0.4 * rb + s * 0.5523 * rb;
  const hv = (1 - s) * 0.33 * rb + s * 0.5523 * rv;
  const vao = DIREITA[0] - d.a[0];
  const lr = Math.max(3, Math.min(22 + Math.max(0, vao - 39) * 0.62, s < 0.5 ? vao * 0.62 : 200));
  const curva = Math.max(0, yk - 60.6) * 0.35;
  const er = Math.min(longe(d.a, DIREITA) * 0.45, (1 - s) * 0.38 * rb + s * (46.6 + curva));
  const ombro: P = [xs, v];
  const el = Math.min(longe(e.a, ombro) * 0.45, (1 - s) * 0.4 * rb + s * (48 + curva));
  const sl = (e.a[0] - xs) * (s > 0.5 ? 0.637 : 0.5 + 0.274 * s);
  const fundo: P = [centro, D];
  const x2 = Math.min(xc + wf, xs - 1);
  const x1 = Math.min(xc, x2 - 1);
  const x0 = x1 - wt;
  const h = Math.max(o.h, v);
  const pingo: P[][] = [
    [DIREITA, [DIREITA[0] - lr, DIREITA[1]], mais(d.a, d.t, er), d.a],
    [d.a, mais(d.a, d.t, -d.k), mais(d.b, d.t, d.kb), d.b],
    [d.b, mais(d.b, d.t, -hv), [centro + hq, D], fundo],
    [fundo, [centro - hq, D], mais(e.b, e.t, -hv), e.b],
    [e.b, mais(e.b, e.t, e.kb), mais(e.a, e.t, -e.k), e.a],
    [e.a, mais(e.a, e.t, el), [xs + sl, v], ombro],
    reta(ombro, [x2, v]),
    [[x2, v], [x2 - (x2 - x1) * 0.5, v], [x1 + (x2 - x1) * 0.5, h], [x1, h]],
    [[x1, h], [x1 - wt * 0.42, h], [x0 + wt * 0.42, 0], [x0, 0]],
    reta([x0, 0], ESQUERDA),
  ];
  const n = (p: P) => `${X(p[0]).toFixed(1)} ${(BASE + p[1] * ESCALA).toFixed(1)}`;
  const todas = [...LINHA.slice(0, 4), ...pingo, ...LINHA.slice(-3)];
  return `M${n(todas[0][0])}${todas.map((c) => `C${c.slice(1).map(n).join(" ")}`).join("")}Z`;
}

/** O pingo em cada altura D: a barriga, a parte de baixo, o pescoço e o ombro (a partir do centro). O pescoço tem a largura da barriga: ele nunca afina. */
const TAMANHOS = [[0, 44, 20, 0, -74], [15, 47, 28, 7, -84], [38, 54, 38, 17, -100], [96, 60, 57, 42, -116], [136, 61, 61, 57, -118], [145.9, 61.3, 61.3, 60.6, -161.95], [156, 61.3, 61.3, 66, -161.95]];
const [RB, RV, YK, XS] = [1, 2, 3, 4].map((i) => trilha(TAMANHOS.map((t): P => [t[0], t[i]])));
const PRONTO = 145.9;

function pingo(D: number, anda = 0, cauda = 0): string {
  const xs = CENTRO + anda + XS(D) - cauda;
  return linha({ D, rb: RB(D), rv: RV(D), nk: RB(D), yk: YK(D), xs, v: 0, xc: xs - 140, h: 0, wt: 60, wf: 40 }, CENTRO + anda);
}

const ANDA = trilha([[0, -250], [0.12, -226], [0.3, -160], [0.48, -84], [0.64, -26], [0.8, 0], [1, 0]]);
const CRESCE = trilha([[0, 0], [0.12, 9], [0.3, 21], [0.48, 37], [0.64, 72], [0.8, 118], [0.92, 140], [1, PRONTO]]);
const CAUDA = trilha([[0, 0], [0.15, 14], [0.4, 46], [0.65, 34], [0.85, 6], [1, 0]]);

/** O mel entra (t de 0 a 1): o pingo nasce no meio da linha, desliza para a direita enquanto cresce e para no lugar. */
export const melEntrando = (t: number) => (t >= 1 ? LINHAS_DO_FAVO[1] : pingo(CRESCE(t), ANDA(t), CAUDA(t)));

/** O pingo recolhe (t de 0 a 1), depois que a gota saiu: volta inteiro para a linha, sem afinar. */
export const melRecolhendo = (t: number) => (t <= 0 ? LINHAS_DO_FAVO[1] : pingo(PRONTO * (1 - suave(t))));

const CHEGADA: { [k in keyof Medidas]: (x: number) => number } = {
  D: trilha([[0, 0], [0.22, 2], [0.36, 15], [0.5, 38], [0.7, 96], [0.84, 136], [0.93, 148.5], [1, PRONTO]]),
  rb: trilha([[0, 40], [0.36, 46], [0.5, 54], [0.7, 60], [0.84, 61], [1, 61.3]]),
  rv: trilha([[0, 20], [0.5, 38], [0.7, 57], [0.84, 61], [1, 61.3]]),
  nk: trilha([[0, 40], [0.36, 46], [0.5, 54], [0.7, 59.5], [0.84, 61], [1, 61.3]]),
  yk: trilha([[0, 0], [0.36, 7], [0.5, 17], [0.7, 42], [0.84, 57], [0.93, 61.5], [1, 60.6]]),
  xs: trilha([[0, 905], [0.3, 895], [0.5, 872], [0.7, 855], [1, 858]]),
  v: trilha([[0, 0], [0.26, 0], [0.38, 11], [0.48, 11.5], [0.7, 4], [1, 0]]),
  xc: trilha([[0, 762], [0.05, 765], [0.18, 790], [0.32, 830], [0.44, 850], [1, 850]]),
  h: trilha([[0, 0], [0.03, 0.6], [0.16, 12], [0.28, 16], [0.4, 13.5], [0.5, 11.5], [0.7, 4], [1, 0]]),
  wt: trilha([[0, 64], [0.18, 84], [0.4, 112], [1, 130]]),
  wf: trilha([[0, 64], [0.16, 80], [0.3, 66], [0.44, 24], [1, 8]]),
};

/** O mel no fim da montagem do PDF (t de 0 a 1): chega e para em cima da abelha, que já está no lugar. */
export const melChegando = (t: number) =>
  t >= 1 ? LINHAS_DO_FAVO[1] : linha(Object.fromEntries(Object.entries(CHEGADA).map(([k, f]) => [k, f(t)])) as Medidas);

/** Quanto a gota já caiu na hora em que chega ao lugar da abelha; daí até 1, ela amassa um pouco e para. */
export const GOTA_CHEGA = 0.42;

/**
 * A gota (t de 0 a 1), a partir do lugar da abelha: quanto subir (dy, no espaço do desenho), as escalas e quanto já tem da
 * cor da abelha (0 é mel, 1 é a cor dela). Sai do pingo com a mesma largura dele.
 */
export function gota(t: number): { dy: number; sx: number; sy: number; cor: number } {
  if (t < GOTA_CHEGA) {
    const a = entre(t / GOTA_CHEGA);
    const k = 1.195 - 0.195 * suave(a);
    const estica = 4 * a * (1 - a);
    return { dy: -192.4 * (1 - a ** 3), sx: k * (1 - 0.06 * estica), sy: k * (1 + 0.12 * estica), cor: entre((a - 0.55) / 0.45) };
  }
  if (t >= 1) return { dy: 0, sx: 1, sy: 1, cor: 1 };
  const q = (t - GOTA_CHEGA) / (1 - GOTA_CHEGA);
  const amassa = Math.exp(-4.4 * q) * Math.cos(14 * q);
  return { dy: ABELHA.r * 0.15 * amassa, sx: 1 + 0.1 * amassa, sy: 1 - 0.15 * amassa, cor: 1 };
}
