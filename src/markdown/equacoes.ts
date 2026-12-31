// As equações em Markdown (R27a-1): `$…$` na frase e `$$…$$` em linha própria, com o número em `\tag{}`. É o jeito do
// Obsidian, do Pandoc, do Jupyter e do GitHub, e a fórmula vai como a pessoa a escreveu.

import { linhasDoCodigo } from "../documento/equacao";
import { semONumeroDoCodigo, semPontas } from "../equacoes/de-fora";
import { codigoInteiro, lerFormula, semCifroes, type FormulaEscrita } from "../equacoes/ler";
import { formulaEmTexto } from "../equacoes/texto";
import { fimDaChave } from "../equacoes/unidades";
import type { NumeroDaEquacao } from "../modelos/equacoes";
import { entreCrases, type Peca } from "./inline";

/**
 * O código para outro programa ler: o `%` e o `#` soltos, que ali seriam um comentário e um comando, ganham a barra. O `#` da
 * química é a ligação tripla, e fica como é.
 */
function paraLatex(codigo: string): string {
  const limpo = semCifroes(codigo);
  const quimicas = [...limpo.matchAll(/\\ce\s*(?=\{)/g)].map((m) => [m.index + m[0].length, fimDaChave(limpo, m.index + m[0].length)]);
  return limpo.replace(/\\[\s\S]|[%#]/g, (s, i: number) => (s.length > 1 || (s === "#" && quimicas.some(([de, ate]) => i > de && i < ate)) ? s : `\\${s}`));
}

/** Um código que fecharia o `$` antes da hora: ele sai entre crases, como código, e nada depois dele se estraga. */
const quebraria = (codigo: string): boolean => {
  const semBarras = codigo.replace(/\\[\s\S]/g, "");
  return semBarras.includes("$") || semBarras.endsWith("\\");
};

/** A fórmula na frase. */
export function formulaNaFraseEmMarkdown(f: FormulaEscrita): Peca | undefined {
  // O `$` não fecha depois de um espaço, nem do que é da fórmula: um grupo vazio fica entre os dois.
  const codigo = semPontas(paraLatex(codigoInteiro(f)).replace(/\s+/g, " ")).replace(/ $/, " {}");
  if (!codigo) return undefined;
  return { texto: quebraria(codigo) ? entreCrases(codigo) : `$${codigo}$`, bruto: true, formula: formulaEmTexto(f) };
}

/** O que se lê ao pé da letra dentro da fórmula, e onde um comando não vale: as colunas de `array` e o texto (`\text{a|b}`). */
const AO_PE_DA_LETRA = /\\begin\s*\{array\}(?:\s*\[[tbc]\])?\s*\{[^{}]*\}|\\(?:text[a-z]*|mbox)\s*\{(?:[^{}\\]|\\[\s\S])*\}/g;
/** A barra em pé pelo nome que o LaTeX tem para ela; o espaço depois só onde uma letra emendaria no nome. */
const barrasPeloNome = (s: string): string => s.replace(/\\\|(?=([A-Za-z])?)|\|(?=([A-Za-z])?)/g, (b: string, l1?: string, l2?: string) => `${b.length > 1 ? "\\Vert" : "\\vert"}${l1 || l2 ? " " : ""}`);

/** A fórmula dentro de uma célula: a barra em pé separaria as colunas. */
export function formulaNaCelula(p: Peca): Peca {
  if (p.formula === undefined || !p.texto.includes("|")) return p;
  // Entre crases, e onde o comando não vale, a barra leva a de escape, que o leitor de tabelas tira.
  const escapada = (s: string) => s.replace(/\|/g, "\\|");
  if (p.texto.startsWith("`")) return { ...p, texto: escapada(p.texto) };
  let texto = "";
  let desde = 0;
  for (const m of p.texto.matchAll(AO_PE_DA_LETRA)) {
    texto += barrasPeloNome(p.texto.slice(desde, m.index)) + escapada(m[0]);
    desde = m.index + m[0].length;
  }
  return { ...p, texto: texto + barrasPeloNome(p.texto.slice(desde)) };
}

const numeroEscrito = (numero: string | undefined, colchetes: boolean): string => (numero === undefined ? "" : colchetes ? ` \\tag*{[${numero}]}` : ` \\tag{${numero}}`);
/** A equação em linha própria. */
export function equacaoEmMarkdown(n: NumeroDaEquacao, colchetes: boolean): string {
  const formula = codigoInteiro(n.bloco);
  const lida = lerFormula(n.bloco).formula;
  const inteira = semONumeroDoCodigo(paraLatex(formula)).replace(/\n\s*\n/g, "\n");
  // O que não se entende vai como está; se ele fecharia o `$$` antes da hora, num quadro de código.
  if (quebraria(inteira)) return `\`\`\`latex\n${inteira.replace(/`{3,}/g, "``")}\n\`\`\``;
  const umaSo = lida?.linhas.length === 1 && lida.linhas[0].celulas.length === 1 ? lida.linhas[0] : null;
  // De uma linha só, vai o que está dentro do ambiente (`equation`), que não vale entre cifrões.
  if (!lida || umaSo) return `$$\n${umaSo ? semONumeroDoCodigo(paraLatex(umaSo.codigo)).replace(/\n\s*\n/g, "\n") : inteira}${numeroEscrito(n.numero ?? n.linhas?.[0]?.numero, colchetes)}\n$$`;
  const linhas = linhasDoCodigo(n.bloco).map((l) => semONumeroDoCodigo(paraLatex(l)).replace(/\s*\n\s*/g, " "));
  // Com um número por linha, `align*`, que aceita um `\tag` em cada uma; com um para o conjunto, um bloco só com ele do lado.
  const ambiente = n.linhas ? (lida.alinhada ? "align*" : "gather*") : lida.alinhada ? "aligned" : "gathered";
  const corpo = linhas.map((l, i) => `${l}${n.linhas ? numeroEscrito(n.linhas[i]?.numero, colchetes) : ""}`).join(" \\\\\n");
  return `$$\n\\begin{${ambiente}}\n${corpo}\n\\end{${ambiente}}${n.linhas ? "" : numeroEscrito(n.numero, colchetes)}\n$$`;
}
