// Os números "Pela vírgula" de uma tabela no Word (R27e-2; a conta de onde cada um se parte é a de documento/numero-na-celula.ts).
//
// O Word tem a tabulação decimal: numa célula, ela alinha o número sozinha, sem ninguém apertar Tab, e continua valendo quando a
// pessoa troca o número. Se ela procura a vírgula ou o ponto, quem diz é a região do Windows de quem abre o arquivo.
//
// Ela não acha a vírgula de uma equação, nem a de um número com espaço de milhar. Uma coluna que tem um desses números usa o recuo
// calculado, em todas as células: os dois jeitos na mesma coluna deixariam as vírgulas em lugares diferentes.

import type { Tabela, Trecho } from "../documento/modelo";
import { ehNota, ehTexto } from "../documento/modelo";
import { metadesDaCelula, numerosDaTabela, sinalDecimalDoIdioma, type Metade } from "../documento/numero-na-celula";
import { chaveDaCelula } from "../documento/tabela";
import { medidaDosNos } from "../equacoes/medida";
import { larguraDoTexto } from "./largura-do-texto";

/** Se alguma célula do corpo de alguma tabela é "Pela vírgula". */
export const temPelaVirgula = (blocos: readonly { tipo: string }[]): boolean => blocos.some((b) => b.tipo === "tabela" && !!(b as Tabela).alinhamentos?.some((a) => a.alinhamento === "pela vírgula"));

/** As larguras do que há em volta de um número, em milésimos da letra: as das fontes de `public/fontes`, que medem como as do Word. */
interface LetrasDoNumero {
  algarismo: number;
  sinal: number;
  espaco: number;
  operador: number;
  asterisco: number;
}
const TIMES: LetrasDoNumero = { algarismo: 500, sinal: 250, espaco: 250, operador: 564, asterisco: 500 };
const DE_CADA_LETRA: readonly [RegExp, LetrasDoNumero][] = [
  [/calibri|carlito/i, { algarismo: 507, sinal: 250, espaco: 226, operador: 498, asterisco: 498 }],
  [/georgia|gelasio/i, { algarismo: 614, sinal: 270, espaco: 241, operador: 643, asterisco: 472 }],
  [/arial|helvetica|liberation sans|sans/i, { algarismo: 556, sinal: 278, espaco: 278, operador: 584, asterisco: 389 }],
];
/** O tamanho do que o Word põe alto ou baixo. */
const ALTO = 0.65;

function larguraDoNumero(texto: string, fonte: string, tamanho: number): number {
  const l = DE_CADA_LETRA.find(([r]) => r.test(fonte))?.[1] ?? TIMES;
  let resto = "";
  let milesimos = 0;
  for (const c of texto) {
    if (/\d/.test(c)) milesimos += l.algarismo;
    else if (c === "," || c === ".") milesimos += l.sinal;
    else if (c === " " || c === "\u00a0") milesimos += l.espaco;
    else if (c === "\u2009" || c === "\u202f") milesimos += 200;
    else if (/[-]/.test(c)) milesimos += 333;
    else if (/[+\u2212<>=\u2264\u2265\u2248\u00b1\u2213~\u00d7]/.test(c)) milesimos += l.operador;
    else if (c === "*" || c === "\u2217") milesimos += l.asterisco;
    else resto += c;
  }
  return (milesimos / 1000) * tamanho + larguraDoTexto(resto, fonte, tamanho);
}

function larguraDaMetade(metade: Metade, fonte: string, tamanho: number, escrever: (t: Trecho) => string): number {
  return metade.reduce((soma, t) => {
    if ("pedaco" in t) return soma + medidaDosNos(t.pedaco).largura * tamanho;
    if (!ehTexto(t)) return soma + (ehNota(t) ? ALTO * larguraDoNumero("1", fonte, tamanho) : larguraDoNumero(escrever(t), fonte, tamanho));
    const alto = t.marcas?.some((m) => m === "sobrescrito" || m === "subscrito") ? ALTO : 1;
    const negrito = t.marcas?.includes("negrito") ? 1.05 : 1;
    return soma + larguraDoNumero(t.texto, fonte, tamanho) * alto * negrito;
  }, 0);
}

/** Como a célula sai: com a tabulação decimal neste lugar, com este recuo à esquerda, ou no centro (em pontos, a partir do começo do texto). */
export type LugarDoNumero = { tabulacao: number } | { recuo: number } | "centro";

export interface NumerosDaTabelaNoWord {
  /** O que o conjunto de cada coluna ocupa, em pontos: a maior parte de antes da vírgula mais a maior de depois. */
  larguras: ReadonlyMap<number, number>;
  /** Onde vai cada célula "Pela vírgula", com a largura que a coluna dela tem para o texto. */
  lugares(larguraDaColuna: (coluna: number) => number): ReadonlyMap<string, LugarDoNumero>;
}

export function numerosNoWord(b: Tabela, { idioma, fonte, tamanho, escrever }: { idioma: string | undefined; fonte: string; tamanho: number; escrever: (t: Trecho) => string }): NumerosDaTabelaNoWord | null {
  const numeros = numerosDaTabela(b, sinalDecimalDoIdioma(idioma ?? "pt-BR"));
  if (!numeros.size) return null;
  const colunas = new Map<number, { chave: string; antes: number; depois: number; simples: boolean }[]>();
  for (const [chave, numero] of numeros) {
    if (!numero) continue;
    const [l, c] = chave.split(",").map(Number);
    const [antes, depois] = metadesDaCelula(b.linhas[l][c], numero).map((m) => larguraDaMetade(m, fonte, tamanho, escrever));
    colunas.set(c, [...(colunas.get(c) ?? []), { chave: chaveDaCelula(l, c), antes, depois, simples: numero.simples }]);
  }
  const conjuntos = [...colunas].map(([coluna, celulas]) => ({ coluna, celulas, antes: Math.max(...celulas.map((x) => x.antes)), depois: Math.max(...celulas.map((x) => x.depois)) }));
  return {
    larguras: new Map(conjuntos.map((c) => [c.coluna, c.antes + c.depois])),
    lugares(larguraDaColuna) {
      const saida = new Map<string, LugarDoNumero>([...numeros.keys()].map((chave) => [chave, "centro"]));
      for (const { coluna, celulas, antes, depois } of conjuntos) {
        const cabe = larguraDaColuna(coluna);
        // O conjunto não cabe na coluna: as células ficam no centro, como na tela e no PDF.
        if (antes + depois > cabe + 0.5) continue;
        const comeco = Math.max(0, (cabe - antes - depois) / 2);
        const comTabulacao = celulas.every((x) => x.simples);
        for (const x of celulas) saida.set(x.chave, comTabulacao ? { tabulacao: comeco + antes } : { recuo: comeco + antes - x.antes });
      }
      return saida;
    },
  };
}
