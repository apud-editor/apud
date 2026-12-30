import type { Alfabeto } from "./catalogo";

// As letras da matemática no Unicode (R27a-1): "𝑥", "𝐫" e "ℒ" são sinais próprios, e não um "x" com itálico. Escritas
// assim, nem o negrito do título nem o itálico da legenda as mudam, e quem copia do PDF leva o sinal certo.

/** Os começos de cada alfabeto: maiúsculas e minúsculas latinas, maiúsculas e minúsculas gregas, algarismos. */
interface Comecos {
  A?: number;
  a?: number;
  Alfa?: number;
  alfa?: number;
  zero?: number;
}

const COMECOS: Record<Alfabeto, Comecos> = {
  // No LaTeX, a grega maiúscula é reta; a minúscula, inclinada.
  italico: { A: 0x1d434, a: 0x1d44e, alfa: 0x1d6fc },
  reto: {},
  negrito: { A: 0x1d400, a: 0x1d41a, Alfa: 0x1d6a8, alfa: 0x1d6c2, zero: 0x1d7ce },
  negritoItalico: { A: 0x1d468, a: 0x1d482, Alfa: 0x1d6a8, alfa: 0x1d736, zero: 0x1d7ce },
  caligrafica: { A: 0x1d49c, a: 0x1d4b6 },
  dupla: { A: 0x1d538, a: 0x1d552, zero: 0x1d7d8 },
  gotica: { A: 0x1d504, a: 0x1d51e },
  semSerifa: { A: 0x1d5a0, a: 0x1d5ba, zero: 0x1d7e2 },
  maquina: { A: 0x1d670, a: 0x1d68a, zero: 0x1d7f6 },
};

/** As que o Unicode já tinha noutro lugar, antes de abrir o bloco da matemática. */
const EXCECOES: Partial<Record<Alfabeto, Readonly<Record<string, string>>>> = {
  italico: { h: "ℎ", ı: "𝚤", ȷ: "𝚥" },
  caligrafica: { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ", e: "ℯ", g: "ℊ", o: "ℴ" },
  dupla: { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" },
  gotica: { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" },
};

/** As gregas que não seguem a ordem do alfabeto, na ordem do bloco, a partir do ômega. */
const GREGAS_DE_FORA = ["∂", "ϵ", "ϑ", "ϰ", "ϕ", "ϱ", "ϖ"];

/** A letra (ou o algarismo) no alfabeto pedido. A que ele não tem fica como está. */
export function letraMatematica(letra: string, alfabeto: Alfabeto): string {
  const pronta = EXCECOES[alfabeto]?.[letra];
  if (pronta) return pronta;
  const c = COMECOS[alfabeto];
  const p = letra.codePointAt(0) as number;
  const de = (comeco: number | undefined, base: number) => (comeco === undefined ? letra : String.fromCodePoint(comeco + p - base));
  if (/^[A-Z]$/.test(letra)) return de(c.A, 65);
  if (/^[a-z]$/.test(letra)) return de(c.a, 97);
  if (/^[0-9]$/.test(letra)) return de(c.zero, 48);
  if (/^[Α-ΡΣ-Ω]$/.test(letra)) return de(c.Alfa, 0x391);
  if (/^[α-ω]$/.test(letra)) return de(c.alfa, 0x3b1);
  const fora = GREGAS_DE_FORA.indexOf(letra);
  // O ∂ sozinho já é desenhado inclinado pela letra de matemática.
  if (fora >= 0 && c.alfa !== undefined && !(letra === "∂" && alfabeto === "italico")) return String.fromCodePoint(c.alfa + 25 + fora);
  if (letra === "∇" && c.Alfa !== undefined) return String.fromCodePoint(c.Alfa + 25);
  return letra;
}
