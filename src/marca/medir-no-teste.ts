// Medidas do desenho da marca, só para os testes. Desde o kit v5 os caminhos são curvas: os números de um caminho incluem
// pontos de controle, que ficam fora do desenho. Aqui se mede a curva de verdade, em pontos ao longo dela.

export type Ponto = [number, number];

export const numeros = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
/** Os comandos de um caminho, sem os números: dois caminhos com os mesmos comandos podem virar um o outro. */
export const comandos = (d: string) => d.replace(/-?\d+(?:\.\d+)?/g, "#");

/** Pontos ao longo do contorno, com os comandos M, L, C e Z. */
export function contorno(d: string, passos = 16): Ponto[] {
  const saida: Ponto[] = [];
  for (const [, comando, resto] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const n = numeros(resto);
    const p = Array.from({ length: n.length / 2 }, (_, i): Ponto => [n[2 * i], n[2 * i + 1]]);
    if (comando === "Z") continue;
    if (comando === "M" || comando === "L") saida.push(...p);
    else if (comando === "C") {
      const de = saida[saida.length - 1];
      for (let k = 1; k <= passos; k++) {
        const [u, v] = [k / passos, 1 - k / passos];
        const conta = (e: 0 | 1) => v ** 3 * de[e] + 3 * v * v * u * p[0][e] + 3 * v * u * u * p[1][e] + u ** 3 * p[2][e];
        saida.push([conta(0), conta(1)]);
      }
    } else throw new Error(`comando ${comando}`);
  }
  return saida;
}

export function bordas(d: string) {
  const p = contorno(d);
  const xs = p.map(([x]) => x);
  const ys = p.map(([, y]) => y);
  return { esquerda: Math.min(...xs), direita: Math.max(...xs), topo: Math.min(...ys), pe: Math.max(...ys) };
}

/** A distância de um ponto ao contorno de um desenho. */
export function distancia([cx, cy]: Ponto, d: string): number {
  const p = contorno(d);
  let menor = Infinity;
  p.forEach(([x1, y1], k) => {
    const [x2, y2] = p[(k + 1) % p.length];
    const t = Math.max(0, Math.min(1, ((cx - x1) * (x2 - x1) + (cy - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)));
    menor = Math.min(menor, Math.hypot(cx - x1 - t * (x2 - x1), cy - y1 - t * (y2 - y1)));
  });
  return menor;
}
