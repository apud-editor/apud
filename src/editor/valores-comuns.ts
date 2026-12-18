// Os valores comuns de cada propriedade, num lugar só (R6k, M-36): a barra, o ⚙ do bloco e as Opções do bloco leem
// daqui a lista de valores que oferecem, e as três escrevem do mesmo jeito. Antes cada uma tinha a sua lista
// (a barra não tinha; o ⚙ dizia "simples"/"duplo"; o painel trazia "1,15"), e o mesmo valor aparecia com nomes
// diferentes.
//
// Os valores são os que o modelo lê. A pessoa vê a entrelinha sempre como número (1 · 1,15 · 1,5 · 2; as palavras
// "simples" e "duplo" saem da tela, reforma-decisoes-ux.md, seção 3.4), e o tamanho como número de pontos, sem "pt".

import { normalizar } from "../perfis/texto";
import type { NomeDeIcone } from "../pecas/funcoes";

/** Uma opção de uma lista: o que o modelo lê, o nome na lista e o ícone (a lista de alinhamentos tem). */
export interface OpcaoComIcone {
  escrito: string;
  rotulo: string;
  icone?: NomeDeIcone;
}

/** A entrelinha: o que a lista oferece, como a pessoa lê. */
export const ENTRELINHAS_COMUNS = ["1", "1,15", "1,5", "2"] as const;

/** O tamanho da letra, em pontos: o que a lista oferece (a lista do Word, sem os tamanhos de cartaz). */
export const TAMANHOS_COMUNS = ["9", "10", "10,5", "11", "12", "14", "16", "18"] as const;

/** Os limites que o modelo aceita (testados no Projeto em 17/12/2026, R6k). */
export const LIMITES = {
  tamanho: { minimo: 6, maximo: 72, passo: 0.5 },
  entrelinha: { minimo: 1, maximo: 3 },
} as const;

/** O texto do modelo para a entrelinha, como a pessoa lê: "simples" é 1, "duplo" é 2, o resto fica. */
export function entrelinhaParaATela(texto: string): string {
  const t = normalizar(texto.trim());
  if (t === "simples") return "1";
  if (t === "duplo") return "2";
  return texto.trim();
}

/** O tamanho como a pessoa lê: "12 pt" vira "12", "10,5 pt" vira "10,5". */
export function tamanhoParaATela(texto: string): string {
  return texto.replace(/\s*pt$/i, "").trim();
}

/** Dois números escritos ("1,5" e "1.5", "12" e "12 pt") são o mesmo valor? */
export function mesmoNumero(a: string, b: string): boolean {
  const n = (t: string) => Number(t.replace(/\s*pt$/i, "").trim().replace(",", "."));
  const x = n(a);
  const y = n(b);
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < 1e-9;
}

export type LeituraDoValor = { ok: true; escrito: string } | { ok: false; erro: string };

const virgula = (n: number) => String(n).replace(".", ",");

/**
 * O que a pessoa escreveu no campo do tamanho: "12", "12 pt", "10,5", "10.5pt". O modelo aceita de 6 a 72 pt, mas o
 * Word só guarda meios pontos, então outro valor (10,3) sairia diferente no PDF e no .docx: o campo só aceita de meio
 * em meio ponto. Fora do limite, a frase é curta e o campo fica com o valor de antes.
 */
export function lerOTamanho(escrito: string): LeituraDoValor {
  const t = escrito.trim().replace(/\s*pt$/i, "").replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(t)) return { ok: false, erro: "Escreva o tamanho em pontos, como 12 ou 10,5." };
  const n = Number(t);
  const { minimo, maximo } = LIMITES.tamanho;
  if (n < minimo || n > maximo) return { ok: false, erro: `O tamanho vai de ${minimo} a ${maximo} pt.` };
  if (Math.abs(n * 2 - Math.round(n * 2)) > 1e-9) return { ok: false, erro: "O tamanho vai de meio em meio ponto: 10,5 ou 12,5." };
  return { ok: true, escrito: `${virgula(n)} pt` };
}

/** O que a pessoa escreveu no campo da entrelinha: "1,5", "1.15", "2", "simples", "duplo". De 1 a 3 (1,15 e 1,37 valem). */
export function lerAEntrelinha(escrito: string): LeituraDoValor {
  const t = normalizar(escrito.trim());
  if (t === "simples") return { ok: true, escrito: "simples" };
  if (t === "duplo") return { ok: true, escrito: "duplo" };
  const numero = t.replace(",", ".");
  const { minimo, maximo } = LIMITES.entrelinha;
  if (!/^\d+(?:\.\d+)?$/.test(numero)) return { ok: false, erro: `Escreva a entrelinha, como 1,5. Vai de ${minimo} a ${maximo}.` };
  const n = Number(numero);
  if (n < minimo || n > maximo) return { ok: false, erro: `A entrelinha vai de ${minimo} a ${maximo}.` };
  return { ok: true, escrito: virgula(n) };
}

/** Os alinhamentos do texto, na ordem da barra: o texto que o modelo lê, o nome e o ícone. */
export const ALINHAMENTOS_DO_TEXTO: readonly OpcaoComIcone[] = [
  { escrito: "à esquerda", rotulo: "À esquerda", icone: "alinhar-esquerda" },
  { escrito: "centralizado", rotulo: "Ao centro", icone: "alinhar-centro" },
  { escrito: "à direita", rotulo: "À direita", icone: "alinhar-direita" },
  { escrito: "justificado", rotulo: "Justificado", icone: "alinhar-justificado" },
];

/** A posição de um título (R6k: é o que o alinhamento do título escreve). */
export const POSICOES_DO_TITULO: readonly OpcaoComIcone[] = [
  { escrito: "à esquerda", rotulo: "À esquerda", icone: "alinhar-esquerda" },
  { escrito: "centralizado", rotulo: "Ao centro", icone: "alinhar-centro" },
  { escrito: "com recuo", rotulo: "Com recuo" },
];

/** A posição de uma figura. */
export const POSICOES_DA_FIGURA: readonly OpcaoComIcone[] = [
  { escrito: "à esquerda", rotulo: "À esquerda", icone: "alinhar-esquerda" },
  { escrito: "centralizada", rotulo: "Ao centro", icone: "alinhar-centro" },
];
