// O texto sobrescrito como letras sobrescritas (¹˒²), para as frases que a
// tela escreve em texto simples (os avisos "o Apud escreveria agora …", 14b-2).
// O PDF e o editor usam a marca de verdade; aqui só o que não tem marca.

const ALGARISMOS: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

/** Os algarismos de um texto como sobrescritos ("p. 4" vira "p. ⁴"); o resto fica como está (as letras não têm forma sobrescrita completa). */
export function algarismosSobrescritos(texto: string): string {
  return [...texto].map((c) => ALGARISMOS[c] ?? c).join("");
}

/** As marcas de afiliação como letras sobrescritas ("1,2" vira "¹˒²"); os símbolos ficam como estão. */
export function emSobrescrito(texto: string): string {
  return [...texto].map((c) => (c === "," ? "˒" : (ALGARISMOS[c] ?? c))).join("");
}

/**
 * Um pedaço para as frases em texto simples (o aviso "o Apud escreveria agora …"): o sobrescrito vira
 * algarismos sobrescritos, "¹, p. ⁴", e não "1, p. 4", que parece a chamada na linha.
 */
export function textoDoPedacoNoAviso(p: { texto: string; sobrescrito?: boolean }): string {
  return p.sobrescrito ? algarismosSobrescritos(p.texto) : p.texto;
}

/**
 * A chamada que começa sobrescrita (o número, 14a) cola na palavra de antes, como no PDF (`#h(0pt, weak: true)`):
 * o espaço que a pessoa deixou antes dela não aparece no editor (14b-2). `textoAntes` é o texto que vem
 * logo antes da citação; sem espaço no fim dele, não há o que colar.
 */
export function chamadaColaNaPalavra(pedacos: ReadonlyArray<{ texto: string; sobrescrito?: boolean }> | undefined, textoAntes: string | undefined): boolean {
  return !!pedacos?.[0]?.sobrescrito && /\s$/.test(textoAntes ?? "");
}

/** A chamada é um número, sobrescrito ou na linha ("(1)", "[1]"), e não autor e data: no editor, fica junto da palavra de antes (R18a). */
export function ehNumeroDeChamada(pedacos: ReadonlyArray<{ texto: string; sobrescrito?: boolean }> | undefined): boolean {
  const primeiro = pedacos?.find((p) => p.texto);
  if (!primeiro) return false;
  // Quatro algarismos são um ano ("Silva (2020)").
  return !!primeiro.sobrescrito || /^[([]?\d{1,3}(?!\d)/.test(pedacos!.map((p) => p.texto).join(""));
}
