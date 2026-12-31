// As linhas do algoritmo (R27d-2): os níveis, os números, o "fim" que o programa escreve e o que acontece quando uma linha muda de lugar.
//
// Cada linha tem um nível, e a de baixo fica no máximo um nível depois da de cima. São contas puras, sobre a lista dos níveis: o editor,
// o PDF, o Word e o Markdown perguntam aqui, e por isso os quatro contam igual.

import type { Papel, PapelDaLinha } from "./palavras";

/** O nível mais fundo. Dali em diante, a linha fica no mesmo. */
export const NIVEL_MAXIMO = 12;

/**
 * Os níveis que valem: a primeira linha no de fora, e cada uma no máximo um nível depois da de cima. As que eram irmãs continuam irmãs:
 * [1, 2, 2, 1] vira [0, 1, 1, 0]. Serve também ao que se cola, em que o nível vem dos espaços do começo (0, 4, 8). Uma lista que já
 * vale sai igual.
 */
export function niveisQueValem(niveis: readonly number[]): number[] {
  const abertos: number[] = [];
  return niveis.map((n) => {
    const nivel = Number.isFinite(n) ? n : 0;
    while (abertos.length && abertos[abertos.length - 1] >= nivel) abertos.pop();
    abertos.push(nivel);
    return Math.min(abertos.length - 1, NIVEL_MAXIMO);
  });
}

/** Até onde vai o que está dentro da linha `i` (o índice depois da última). */
export function fimDoQueEstaDentro(niveis: readonly number[], i: number): number {
  let fim = i + 1;
  while (fim < niveis.length && niveis[fim] > niveis[i]) fim++;
  return fim;
}

/** Os níveis com a linha `i`, e o que está dentro dela, em outro nível. */
export function comALinhaNoNivel(niveis: readonly number[], i: number, nivel: number): number[] {
  const fim = fimDoQueEstaDentro(niveis, i);
  const mudou = nivel - niveis[i];
  return niveisQueValem(niveis.map((n, k) => (k >= i && k < fim ? n + mudou : n)));
}

/** Tab e Shift+Tab nas linhas de `de` a `ate` (as duas entram): cada uma vai com o que há dentro dela. Null quando não dá para mudar. */
export function comOTab(niveis: readonly number[], de: number, ate: number, passo: 1 | -1): number[] | null {
  let saida = [...niveis];
  let mudou = false;
  for (let i = de; i <= ate; ) {
    const fim = fimDoQueEstaDentro(niveis, i);
    const nivel = saida[i] + passo;
    const cabe = passo === -1 ? nivel >= 0 : i > 0 && nivel <= saida[i - 1] + 1 && Math.max(...saida.slice(i, fim)) < NIVEL_MAXIMO;
    if (cabe) {
      saida = saida.map((n, k) => (k >= i && k < fim ? n + passo : n));
      mudou = true;
    }
    i = fim;
  }
  return mudou ? niveisQueValem(saida) : null;
}

/** De que linha aberta a que começa por "senão", "senão se" ou "até" faz parte, na linha `i`: o índice dela. Undefined se não há nenhuma. */
export function linhaQueElaContinua(niveis: readonly number[], papeis: readonly PapelDaLinha[], i: number, papel: Papel): number | undefined {
  const serve = (p: PapelDaLinha) => (papel === "ate" ? p.papel === "repita" && p.abre : (p.papel === "se" || p.papel === "senaoSe") && !p.fechada);
  let nivel = niveis[i];
  for (let k = i - 1; k >= 0 && nivel >= 0; k--) {
    if (niveis[k] > nivel) continue;
    if (serve(papeis[k])) return k;
    // Outra linha no mesmo nível fecha o que vinha antes dela ali: só o que está em volta continua aberto.
    nivel = niveis[k] - 1;
  }
  return undefined;
}

/** A linha `i` continua o bloco aberto pela `antes`, no mesmo nível: o "senão" de um "se", o "até" de um "repita". */
const continua = (antes: PapelDaLinha | undefined, depois: PapelDaLinha | undefined) =>
  depois?.papel === "senao" || depois?.papel === "senaoSe" ? (antes?.papel === "se" || antes?.papel === "senaoSe") && !antes.fechada : depois?.papel === "ate" ? antes?.papel === "repita" && antes.abre : false;

/** Uma linha do algoritmo como ela sai. */
export interface LinhaQueSai {
  /** O índice da linha da pessoa. Ausente no "fim", que é do programa. */
  indice?: number;
  nivel: number;
  /** O número da linha. Ausente em Entrada e Saída. */
  numero?: number;
}

export interface LinhaParaContar {
  nivel: number;
  papel: PapelDaLinha;
  /** Sem nada escrito: não sai e não conta. */
  vazia: boolean;
}

/**
 * As linhas que saem, na ordem, com o número de cada uma. Uma linha vazia não sai nem conta. Entrada e Saída, e o que está dentro
 * delas, não têm número. Com o "fim" escrito, ele entra depois de cada bloco, no nível da linha que o abriu, e conta, como no LaTeX:
 * "se … senão …" tem um só, depois do "senão", e "repita … até" não tem, porque o "até" fecha.
 */
export function linhasQueSaem(linhas: readonly LinhaParaContar[], comFim: boolean): LinhaQueSai[] {
  const escritas = linhas.map((l, indice) => ({ ...l, indice })).filter((l) => !l.vazia);
  const niveis = niveisQueValem(escritas.map((l) => l.nivel));
  const saida: LinhaQueSai[] = [];
  let numero = 0;
  // Os blocos abertos, do de fora ao de dentro: a linha que abriu (ou o "senão" que a continua) e se há algo dentro deles.
  const abertos: { papel: PapelDaLinha; nivel: number; temDentro: boolean }[] = [];
  let naEntrada: number | undefined;
  const fechar = (ate: number, quemVem?: PapelDaLinha) => {
    while (abertos.length && abertos[abertos.length - 1].nivel >= ate) {
      const b = abertos.pop()!;
      if (b.nivel === ate && continua(b.papel, quemVem)) return b;
      // O que está dentro da Entrada não conta; o bloco em que ela está, sim.
      const semFim = !b.temDentro || (naEntrada !== undefined && b.nivel >= naEntrada);
      if (comFim && !semFim) saida.push({ nivel: b.nivel, numero: ++numero });
    }
    return undefined;
  };
  escritas.forEach((l, k) => {
    const nivel = niveis[k];
    const continuado = fechar(nivel, l.papel);
    if (abertos.length) abertos[abertos.length - 1].temDentro = true;
    // O "até" fecha o "repita", e o bloco dele acaba ali.
    abertos.push({ papel: l.papel, nivel, temDentro: !!continuado?.temDentro && l.papel.papel !== "ate" });
    if (naEntrada !== undefined && nivel <= naEntrada) naEntrada = undefined;
    if (naEntrada === undefined && (l.papel.papel === "entrada" || l.papel.papel === "saida")) naEntrada = nivel;
    saida.push({ indice: l.indice, nivel, ...(naEntrada === undefined ? { numero: ++numero } : {}) });
  });
  fechar(0);
  return saida;
}

/** O que se move com a linha `i`: ela, o que há dentro dela e o resto do bloco ("senão", "até"). O fim é o índice depois da última. */
export function blocoDaLinha(niveis: readonly number[], papeis: readonly PapelDaLinha[], i: number): number {
  let fim = fimDoQueEstaDentro(niveis, i);
  for (let quem = i; fim < niveis.length && niveis[fim] === niveis[i] && continua(papeis[quem], papeis[fim]); ) {
    quem = fim;
    fim = fimDoQueEstaDentro(niveis, fim);
  }
  return fim;
}

/** Para onde vai o bloco de linhas [de, ate): antes da linha `para` (contada na lista de antes), no nível `nivel`. */
export interface MudancaDeLugar {
  de: number;
  ate: number;
  para: number;
  nivel: number;
}

/**
 * Alt+↑ e Alt+↓: a linha anda uma casa, com o que há dentro dela. Passa pela linha comum ao lado; diante de um bloco, entra nele; na beira
 * do bloco em que está, sai dele. Nunca fica entre um "se" e o "senão" dele. Null no começo e no fim do algoritmo.
 */
export function andarComALinha(niveis: readonly number[], papeis: readonly PapelDaLinha[], i: number, paraCima: boolean): MudancaDeLugar | null {
  const de = i;
  const ate = blocoDaLinha(niveis, papeis, i);
  const nivel = niveis[i];
  const temDentro = (k: number) => fimDoQueEstaDentro(niveis, k) > k + 1;
  const continuaAlguem = (k: number) => papeis[k].papel === "senao" || papeis[k].papel === "senaoSe" || papeis[k].papel === "ate";
  const entra = (k: number) => (temDentro(k) || papeis[k].abre) && nivel < NIVEL_MAXIMO;
  if (paraCima) {
    if (de === 0) return null;
    const cima = de - 1;
    if (niveis[cima] < nivel) {
      // A primeira de dentro sai para antes de quem a contém; diante de um "senão", vai para o fim do ramo de cima.
      return continuaAlguem(cima) && cima > 0 && linhaQueElaContinua(niveis, papeis, cima, papeis[cima].papel!) !== undefined ? { de, ate, para: cima, nivel } : { de, ate, para: cima, nivel: nivel - 1 };
    }
    let vizinha = cima;
    while (niveis[vizinha] > nivel) vizinha--;
    if (papeis[vizinha].papel === "ate" && !temDentro(vizinha) && linhaQueElaContinua(niveis, papeis, vizinha, "ate") !== undefined) return { de, ate, para: vizinha, nivel: nivel + 1 };
    return entra(vizinha) ? { de, ate, para: de, nivel: nivel + 1 } : { de, ate, para: vizinha, nivel };
  }
  if (ate >= niveis.length) return nivel > 0 ? { de, ate, para: de, nivel: nivel - 1 } : null;
  if (niveis[ate] < nivel) {
    // A última de dentro: sai do bloco, ou passa para o ramo de baixo.
    const deBaixo = niveis[ate] === nivel - 1 && continuaAlguem(ate) && linhaQueElaContinua(niveis, papeis, ate, papeis[ate].papel!) !== undefined;
    if (!deBaixo) return { de, ate, para: de, nivel: nivel - 1 };
    return papeis[ate].papel === "ate" ? { de, ate, para: ate + 1, nivel: nivel - 1 } : { de, ate, para: ate + 1, nivel };
  }
  return entra(ate) ? { de, ate, para: ate + 1, nivel: nivel + 1 } : { de, ate, para: ate + 1, nivel };
}
