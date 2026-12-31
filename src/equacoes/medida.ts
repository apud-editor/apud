import type { FormulaLida, No } from "./ler";
import { nosDaFormula } from "./typst";

// Quanto uma equação ocupa no Word (R27b), sem o Word: a largura de cada letra da Cambria Math, medida uma vez, e as regras de
// montagem dela, arredondadas. Serve para três contas do conversor: em que página cada título cai (o sumário), onde fica a coluna
// do "=" quando cada linha leva um número, e se a conta cabe numa página. Erra pouco para mais; nada do que se lê depende dela.

/** Uma caixa: a largura, o que sobe e o que desce da linha, em relação ao tamanho da letra. */
export interface Medida {
  largura: number;
  sobe: number;
  desce: number;
}

const LETRAS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const INCLINADAS = [582, 561, 492, 611, 518, 579, 629, 572, 349, 376, 581, 348, 855, 591, 555, 570, 569, 498, 482, 419, 599, 573, 768, 563, 577, 500, 643, 683, 641, 722, 664, 650, 674, 757, 411, 401, 729, 552, 875, 757, 701, 645, 706, 667, 549, 617, 708, 657, 989, 669, 627, 617];
const RETAS = [488, 547, 441, 555, 488, 303, 494, 552, 278, 266, 524, 271, 832, 558, 531, 556, 547, 414, 430, 338, 552, 504, 774, 483, 504, 455, 623, 611, 563, 662, 575, 537, 611, 687, 324, 307, 629, 537, 815, 681, 653, 568, 653, 621, 496, 593, 648, 604, 921, 571, 570, 538];
const SINAIS: Readonly<Record<string, number>> = { "⋅": 282, "∈": 623, "→": 838, "⇒": 866, "(": 415, ")": 415, "[": 350, "]": 350, "{": 387, "}": 387, "|": 316, ",": 205, ".": 205, ";": 264, ":": 264, "!": 286, "/": 490, "⟨": 359, "⟩": 359, "‖": 529, "∑": 708, "∫": 789, "∏": 812, "∮": 804, "…": 752, "⋯": 856, "∞": 851 };

const larguraDaLetra = (c: string, reta: boolean): number => {
  const k = LETRAS.indexOf(c);
  if (k >= 0) return (reta ? RETAS : INCLINADAS)[k] / 1000;
  if (/[0-9]/.test(c)) return 0.554;
  return (SINAIS[c] ?? (/[α-ωά-ώϑϕϱϵ]/.test(c) ? 580 : /\p{L}/u.test(c) ? 690 : c === " " ? 220 : /\p{M}/u.test(c) ? 0 : 747)) / 1000;
};
const doTexto = (texto: string): Medida => ({ largura: [...texto].reduce((n, c) => n + larguraDaLetra(c, true), 0), sobe: 0.7, desce: 0.2 });

const NADA: Medida = { largura: 0, sobe: 0, desce: 0 };
/** O eixo da conta: o traço da fração, o meio do "+". */
const EIXO = 0.28;
/** O tamanho do índice, e o do índice do índice. */
const MENOR = 0.73;

const lado = (ms: readonly Medida[]): Medida => ({ largura: ms.reduce((n, m) => n + m.largura, 0), sobe: Math.max(0, ...ms.map((m) => m.sobe)), desce: Math.max(0, ...ms.map((m) => m.desce)) });
const vezes = (m: Medida, k: number): Medida => ({ largura: m.largura * k, sobe: m.sobe * k, desce: m.desce * k });
const altura = (m: Medida): number => m.sobe + m.desce;
/** Uma embaixo da outra, no meio do eixo. */
function empilhadas(ms: readonly Medida[], entre: number): Medida {
  const total = ms.reduce((n, m) => n + Math.max(0.85, altura(m)), 0) + entre * (ms.length - 1);
  return { largura: Math.max(0, ...ms.map((m) => m.largura)), sobe: total / 2 + EIXO, desce: total / 2 - EIXO };
}
const emVolta = (m: Medida, abre: string, fecha: string): Medida => {
  const cresce = altura(m) > 1.2 ? 1.15 : 1;
  return lado([{ ...m, sobe: m.sobe + 0.03, desce: m.desce + 0.03 }, { ...NADA, largura: ((abre ? larguraDaLetra(abre, false) : 0) + (fecha ? larguraDaLetra(fecha, false) : 0)) * cresce }]);
};

/** Em linha própria; dentro de uma fração em linha própria (as somas diminuem, e as frações, não); na frase. */
type Tamanho = 2 | 1 | 0;

/** `grande` 2: em linha própria, fora de uma fração. `escala` 1: o texto; nos índices, o espaço dos sinais some. */
function lista(nos: readonly No[], grande: Tamanho, noIndice: boolean): Medida {
  return lado(nos.map((n, i) => peca(n, grande, noIndice, nos[i - 1])));
}

function indices(base: Medida, sobe: readonly No[] | undefined, desce: readonly No[] | undefined, linhas = 0): Medida {
  const cima = sobe || linhas ? vezes(lado([...(sobe ? [lista(sobe, 0, true)] : []), { largura: 0.3 * linhas, sobe: 0.7, desce: 0 }]), MENOR) : NADA;
  const baixo = desce ? vezes(lista(desce, 0, true), MENOR) : NADA;
  return {
    largura: base.largura + Math.max(cima.largura, baixo.largura) + 0.08,
    sobe: Math.max(base.sobe, sobe || linhas ? Math.max(0.35, base.sobe - 0.35) + cima.sobe : 0),
    desce: Math.max(base.desce, desce ? Math.max(0.15, base.desce - 0.1) + baixo.desce : 0),
  };
}

function limites(base: Medida, sobe: readonly No[] | undefined, desce: readonly No[] | undefined): Medida {
  const cima = sobe && vezes(lista(sobe, 0, true), MENOR);
  const baixo = desce && vezes(lista(desce, 0, true), MENOR);
  return {
    largura: Math.max(base.largura, cima?.largura ?? 0, baixo?.largura ?? 0),
    sobe: base.sobe + (cima ? altura(cima) + 0.12 : 0),
    desce: base.desce + (baixo ? altura(baixo) + 0.12 : 0),
  };
}

function peca(no: No, grande: Tamanho, noIndice: boolean, antes?: No): Medida {
  const dentro = (nos: readonly No[], g = grande) => lista(nos, g, noIndice);
  const letra = (c: string, reta = false): Medida => ({ largura: [...c].reduce((n, x) => n + larguraDaLetra(x, reta), 0), sobe: 0.7, desce: 0.2 });
  switch (no.tipo) {
    case "letra":
      return letra(no.letra, no.alfabeto === "reto" || no.alfabeto === "semSerifa");
    case "numero":
      return letra(no.numero);
    case "sinal": {
      if (no.papel === "grande" && /[∫-∳]/.test(no.sinal)) return { largura: larguraDaLetra(no.sinal, false) * (grande === 2 ? 1.2 : 1) + 0.17, sobe: grande === 2 ? 1.35 : 1.1, desce: grande === 2 ? 0.8 : 0.55 };
      if (no.papel === "grande") return { largura: larguraDaLetra(no.sinal, false) * (grande === 2 ? 1.4 : 1) + 0.17, sobe: grande === 2 ? 1.05 : 0.85, desce: grande === 2 ? 0.5 : 0.3 };
      // O "−" de "−x" é da letra; o de "a − b" tem espaço dos dois lados.
      const conta = no.papel === "conta" && !!antes && !(antes.tipo === "sinal" && antes.papel !== "fecha" && antes.papel !== "letra");
      const espaco = noIndice ? 0 : no.papel === "relacao" ? 10 / 18 : conta ? 8 / 18 : no.papel === "pontuacao" ? 3 / 18 : 0;
      const m = letra(no.sinal);
      return { ...m, largura: m.largura + espaco };
    }
    case "funcao": {
      const m = lista(no.nome, 0, noIndice);
      return { ...m, largura: m.largura + (noIndice ? 0 : 3 / 18) };
    }
    case "grupo":
      return dentro(no.nos);
    case "texto":
      return lado(no.pedacos.map((p) => ("espaco" in p ? { ...NADA, largura: p.espaco } : "formula" in p ? dentro(p.formula) : doTexto(p.texto))));
    case "indices": {
      const base = no.base ? peca(no.base, grande, noIndice, antes) : NADA;
      const b = no.base;
      const emCima = b && (b.tipo === "chave" || ((b.tipo === "funcao" || b.tipo === "sinal") && !("semLimites" in b && b.semLimites) && (b.forcado || (grande === 2 && !!b.limites))) || (b.tipo === "papel" && b.papel === "grande" && grande === 2));
      return emCima && !no.linhas ? limites(base, no.sobe, no.desce) : indices(base, no.sobe, no.desce, no.linhas);
    }
    case "esquerda":
      return indices(peca(no.base, grande, noIndice, antes), no.sobe, no.desce);
    case "ligacao":
      return letra(no.sinal);
    case "junto":
      return dentro(no.dentro);
    case "fracao": {
      const g = no.tamanho ? no.tamanho === "grande" : grande > 0;
      const k = noIndice || g ? 1 : MENOR;
      const [cima, baixo] = [no.cima, no.baixo].map((x) => vezes(lista(x, g ? 1 : 0, noIndice || !g), k));
      // No Word, a fração dentro de outra em linha própria não diminui.
      const vao = no.combinacao ? 0.2 : 0.12;
      const m = { largura: Math.max(cima.largura, baixo.largura) + 0.1, sobe: EIXO + vao + Math.max(0.75 * k, altura(cima)), desce: vao - EIXO + Math.max(0.75 * k, altura(baixo)) };
      return no.combinacao ? emVolta(m, "(", ")") : m;
    }
    case "raiz": {
      const m = dentro(no.dentro);
      return { largura: m.largura + 0.66 + (no.grau ? Math.max(0, lista(no.grau, 0, true).largura * 0.6 - 0.3) : 0), sobe: m.sobe + 0.35, desce: m.desce + 0.15 };
    }
    case "acento": {
      const m = dentro(no.dentro);
      return { ...m, sobe: m.sobe + 0.15 };
    }
    case "traco": {
      const m = dentro(no.dentro);
      return no.onde === "cima" ? { ...m, sobe: m.sobe + 0.15 } : { ...m, desce: m.desce + 0.15 };
    }
    case "chave": {
      const m = dentro(no.dentro);
      return no.onde === "cima" ? { ...m, sobe: m.sobe + 0.35 } : { ...m, desce: m.desce + 0.35 };
    }
    case "seta": {
      const [cima, baixo] = [no.cima, no.baixo].map((x) => vezes(lista(x, 0, true), MENOR));
      return { largura: Math.max(0.84, cima.largura + 0.3, baixo.largura + 0.3) + 10 / 18, sobe: 0.5 + (no.cima.length ? altura(cima) : 0), desce: no.baixo.length ? altura(baixo) : 0.1 };
    }
    case "empilhar":
      return no.onde === "cima" ? limites(dentro(no.base), no.nota, undefined) : limites(dentro(no.base), undefined, no.nota);
    case "linhasDoLimite":
      return empilhadas(no.linhas.map((l) => dentro(l, 0)), 0.1);
    case "riscar":
    case "caixa": {
      const m = dentro(no.dentro);
      return no.tipo === "riscar" ? m : { largura: m.largura + 0.3, sobe: m.sobe + 0.15, desce: m.desce + 0.15 };
    }
    case "esconder": {
      const m = dentro(no.dentro);
      return { largura: no.largura ? m.largura : 0, sobe: no.altura ? m.sobe : 0, desce: no.altura ? m.desce : 0 };
    }
    case "papel": {
      const m = dentro(no.dentro);
      return { ...m, largura: m.largura + (no.papel === "relacao" || no.papel === "conta" ? 0.5 : 0) };
    }
    case "negar":
      return peca(no.dentro, grande, noIndice, antes);
    case "cerca":
      return emVolta(lado([...no.partes.map((p) => dentro(p)), ...no.meios.map((x) => letra(x))]), no.abre, no.fecha);
    case "delimitador":
      return { ...letra(no.sinal), sobe: EIXO + no.em / 2, desce: no.em / 2 - EIXO };
    case "matriz":
      return emVolta(tabela(no.linhas, noIndice, 0.8), no.borda[0], no.borda[1]);
    case "casos":
      return emVolta(tabela(no.linhas, noIndice, 1), "{", "");
    case "contas":
      return medidaDaConta(no.linhas, no.alinhada).tudo;
    case "espaco":
      return { ...NADA, largura: Math.max(0, no.em) };
    case "espacoMedido":
      return { ...NADA, largura: Math.max(0, no.pt / 12) };
    case "tamanho":
      return NADA;
    case "modulo":
      return lado([dentro(no.dentro), { ...NADA, largura: 3.2 }]);
  }
}

function tabela(linhas: readonly No[][][], noIndice: boolean, vao: number): Medida {
  const ms = linhas.map((l) => l.map((c) => lista(c, 0, noIndice)));
  const colunas = Math.max(0, ...ms.map((l) => l.length));
  const largura = Array.from({ length: colunas }, (_, k) => Math.max(0, ...ms.map((l) => l[k]?.largura ?? 0))).reduce((n, x) => n + x, 0) + vao * Math.max(0, colunas - 1);
  return { ...empilhadas(ms.map(lado), 0.12), largura };
}

/** As linhas de uma conta: a largura de cada coluna (a do lado do "=" e a do outro), a medida de cada linha e a do conjunto. */
export function medidaDaConta(linhas: readonly (readonly No[][])[], alinhada: boolean): { colunas: number[]; linhas: Medida[]; tudo: Medida } {
  // O "=" que começa uma célula tem espaço dos dois lados, como na linha.
  const ms = linhas.map((l) => l.map((c) => lista(c, 2, false)));
  const quantas = Math.max(0, ...ms.map((l) => l.length));
  const colunas = alinhada ? Array.from({ length: quantas }, (_, k) => Math.max(0, ...ms.map((l) => l[k]?.largura ?? 0))) : [Math.max(0, ...ms.map((l) => lado(l).largura))];
  const dasLinhas = ms.map(lado);
  const largura = colunas.reduce((n, x) => n + x, 0) + 2 * Math.max(0, Math.ceil(colunas.length / 2) - 1);
  return { colunas, linhas: dasLinhas, tudo: { ...empilhadas(dasLinhas, 0.08), largura } };
}

/** A medida da fórmula inteira. */
/** Um pedaço de uma fórmula, na frase (a metade de um número da tabela, R27e-2). */
export const medidaDosNos = (nos: readonly No[]): Medida => lista(nos, 0, false);

export const medidaDaFormula = (formula: FormulaLida, propria: boolean): Medida => lista(nosDaFormula(formula), propria ? 2 : 0, false);

/** A linha do Word em que a caixa cabe: nunca menor que uma linha da Cambria Math. */
export const linhaDoWord = (m: Medida): Medida => ({ largura: m.largura, sobe: Math.max(0.95, m.sobe + 0.1), desce: Math.max(0.22, m.desce) });
