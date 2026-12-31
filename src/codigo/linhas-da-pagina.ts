// Como as linhas de um código caem na página (R27d-1): a tabulação vira espaços e a linha comprida se reparte em várias, com o recuo
// dela. Uma letra de largura fixa deixa fazer a conta aqui, sem perguntar ao Typst: 2 mil linhas não custam nada, e o "↪" sai onde a
// continuação começa.

import type { PedacoDoCodigo } from "./destaque";

/** De quantas em quantas colunas a tabulação para, na página e na tela. No arquivo, no Word e no Markdown, ela continua tabulação. */
export const COLUNAS_DA_TABULACAO = 4;

/** O avanço de cada letra, em vezes o tamanho dela. */
export const AVANCO_DA_LETRA = { "Liberation Mono": 0.6001, "Latin Modern Mono": 0.6001, "Latin Modern Mono sozinha": 0.525 } as const;

// O que a Liberation Mono tem, com a largura dela: o latim, o grego, o cirílico, os sinais de matemática e os traços de caixa.
const DA_LETRA = /^[\u0020-\u024f\u02c6-\u02dd\u0370-\u03ff\u0400-\u04ff\u1e00-\u1eff\u2010-\u2044\u20ac\u2116\u2122\u2190-\u2195\u2200-\u2265\u2500-\u25ff]$/;
// O que a Latin Modern Mono também tem: o resto vem da Liberation Mono, mais larga.
const DO_LATIM = /^[\u0020-\u017f]$/;
const SEM_LARGURA = /^[\p{Mn}\p{Me}\p{Cf}]+$/u;

/** A largura de um sinal, em vezes o tamanho da letra. O que não é da letra (chinês, emoji) conta a mais, para nunca passar da margem. */
function larguraDoSinal(c: string, latinModern: boolean): number {
  if (latinModern && DO_LATIM.test(c)) return AVANCO_DA_LETRA["Latin Modern Mono sozinha"];
  if (DA_LETRA.test(c)) return AVANCO_DA_LETRA["Liberation Mono"];
  return SEM_LARGURA.test(c) ? 0 : 1.4;
}

const cortes = new Intl.Segmenter("pt", { granularity: "grapheme" });
/** Os sinais como se veem: a letra com o acento dela, o emoji com o tom de pele. */
export const sinaisDe = (texto: string): string[] => (/^[\u0020-\u017e]*$/.test(texto) ? [...texto] : [...cortes.segment(texto)].map((s) => s.segment));

/** A linha com as tabulações trocadas por espaços até a parada seguinte. */
export function semTabulacoes(linha: readonly PedacoDoCodigo[]): PedacoDoCodigo[] {
  if (!linha.some((p) => p.texto.includes("\t"))) return [...linha];
  let coluna = 0;
  return linha.map((p) => {
    let texto = "";
    for (const c of sinaisDe(p.texto)) {
      const novo = c === "\t" ? " ".repeat(COLUNAS_DA_TABULACAO - (coluna % COLUNAS_DA_TABULACAO)) : c;
      texto += novo;
      coluna += c === "\t" ? novo.length : 1;
    }
    return { ...p, texto };
  });
}

export interface LinhaNaPagina {
  /** O que cabe em cada linha da página. A primeira é o começo do código; as outras são a continuação dele. */
  partes: PedacoDoCodigo[][];
  /** O recuo da continuação, em vezes o tamanho da letra. */
  recuo: number;
  /** Quanto os espaços do fim de cada parte passam da margem, em vezes o tamanho da letra. */
  sobras?: number[];
}

/** O lugar do "↪", antes da continuação, em vezes o tamanho da letra. */
export const LARGURA_DA_SETA = 1.2;

/**
 * Reparte uma linha (já sem tabulações) no que cabe em `largura` (em vezes o tamanho da letra). A quebra vem depois de um espaço,
 * se houver, ou em qualquer sinal: nada passa da margem. A continuação tem o recuo da linha, até a metade da largura.
 */
export function repartirLinha(linha: PedacoDoCodigo[], largura: number, latinModern: boolean): LinhaNaPagina {
  const tamanho = linha.reduce((n, p) => n + p.texto.length, 0);
  // Quase toda linha cabe com folga: nem se conta sinal por sinal.
  if (tamanho * 0.61 <= largura && linha.every((p) => /^[\u0020-\u017e]*$/.test(p.texto))) return { partes: [linha], recuo: 0 };
  const sinais = linha.flatMap((p) => sinaisDe(p.texto).map((c) => ({ c, tipo: p.tipo, largura: larguraDoSinal(c, latinModern) })));
  if (sinais.reduce((n, s) => n + s.largura, 0) <= largura) return { partes: [linha], recuo: 0 };
  let recuo = 0;
  for (const s of sinais) {
    if (s.c !== " " && s.c !== "\u00a0") break;
    recuo += s.largura;
  }
  recuo = Math.min(recuo, largura / 2);
  const comeco = sinais.findIndex((s) => s.c !== " ");
  const partes: PedacoDoCodigo[][] = [];
  const sobras: number[] = [];
  let i = 0;
  while (i < sinais.length) {
    const cabe = partes.length ? largura - recuo - LARGURA_DA_SETA : largura;
    let fim = i;
    let usado = 0;
    while (fim < sinais.length && (usado + sinais[fim].largura <= cabe || fim === i)) usado += sinais[fim++].largura;
    if (fim < sinais.length) {
      // Volta até depois do último espaço, sem contar os do recuo; muito atrás (uma palavra enorme), corta onde está.
      let volta = fim;
      while (volta > i && sinais[volta - 1].c !== " ") volta--;
      if (volta > i && volta > comeco && volta - i > (fim - i) * 0.4) fim = volta;
      // Os espaços que sobraram no corte ficam no fim da linha de cima, onde não aparecem.
      while (fim < sinais.length && sinais[fim].c === " ") fim++;
    }
    const parte: PedacoDoCodigo[] = [];
    for (const s of sinais.slice(i, fim)) {
      const ultimo = parte[parte.length - 1];
      if (ultimo && ultimo.tipo === s.tipo) ultimo.texto += s.c;
      else parte.push({ texto: s.c, ...(s.tipo ? { tipo: s.tipo } : {}) });
    }
    partes.push(parte);
    sobras.push(Math.max(0, sinais.slice(i, fim).reduce((n, s) => n + s.largura, 0) - cabe));
    i = fim;
  }
  return { partes, recuo, sobras };
}
