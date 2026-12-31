// A grade da tabela com células juntadas (etapa 3f): as contas que o arquivo,
// o editor e o conversor fazem do mesmo jeito.
//
// A grade guardada é sempre retangular (todas as linhas com o mesmo número de
// células). Uma junção diz que a célula (linha, coluna) cobre um retângulo de
// "linhas" × "colunas"; as outras células desse retângulo ficam vazias e não
// aparecem no editor nem no PDF. Uma junção não atravessa a divisa entre o
// cabeçalho e o corpo (o cabeçalho se repete sozinho em cada página, e uma
// célula meio no cabeçalho, meio no corpo, não teria como se repetir).
//
// A largura das colunas (3l-1) é uma por coluna da grade, em porcentagem da
// largura do texto, e não muda com as junções: a célula juntada ocupa a soma
// das colunas que cobre (como no Word). A lista acompanha a grade:
//   - uma coluna nova (inserida, ou criada ao colar) ganha a média das outras;
//     se a soma passar de 100, todas encolhem na mesma proporção;
//   - uma coluna tirada leva a largura dela, e a tabela fica mais estreita
//     (como no Word, com as larguras fixas);
//   - sem nenhuma largura, a tabela é "automática" (a conta de sempre).

import {
  ALINHAMENTOS_DA_CELULA,
  type AlinhamentoDaCelula,
  type AlinhamentoNaCelula,
  type JuncaoDeCelulas,
  type Tabela,
  type Trecho,
} from "./modelo";

/** O que ocupa cada posição da grade: a própria célula, ou a junção que a cobre. */
export interface PosicaoNaGrade {
  /** A célula que aparece neste lugar (ela mesma, ou a de cima e à esquerda da junção). */
  linha: number;
  coluna: number;
  /** Se este lugar é a própria célula (e não um pedaço coberto por uma junção). */
  dona: boolean;
}

/** A junção que começa em cada célula, pela chave "linha,coluna". */
const chave = (l: number, c: number) => `${l},${c}`;

/**
 * Quem ocupa cada lugar da grade. Supõe as junções já conferidas
 * (conferirGrade); sem junções, cada lugar é a própria célula.
 */
export function mapaDaGrade(linhas: number, colunas: number, juncoes: JuncaoDeCelulas[] = []): PosicaoNaGrade[][] {
  const mapa: PosicaoNaGrade[][] = Array.from({ length: linhas }, (_, l) => Array.from({ length: colunas }, (_, c) => ({ linha: l, coluna: c, dona: true })));
  for (const j of juncoes)
    for (let l = j.linha; l < j.linha + j.linhas; l++)
      for (let c = j.coluna; c < j.coluna + j.colunas; c++) if (l !== j.linha || c !== j.coluna) mapa[l][c] = { linha: j.linha, coluna: j.coluna, dona: false };
  return mapa;
}

/** As junções pela célula onde começam. */
export function juncoesPorCelula(juncoes: JuncaoDeCelulas[] = []): Map<string, JuncaoDeCelulas> {
  return new Map(juncoes.map((j) => [chave(j.linha, j.coluna), j]));
}

/** O alinhamento escolhido em cada célula, pela chave "linha,coluna". */
export function alinhamentosPorCelula(alinhamentos: AlinhamentoNaCelula[] = []): Map<string, AlinhamentoDaCelula> {
  return new Map(alinhamentos.map((a) => [chave(a.linha, a.coluna), a.alinhamento]));
}

export const chaveDaCelula = chave;

const inteiro = (v: unknown, min: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min;

// ---------------------------------------------------------------------------
// A largura das colunas (3l-1)

/** A menor largura de uma coluna, em porcentagem da largura do texto. */
export const LARGURA_MINIMA_DA_COLUNA = 1;

/** A soma das larguras pode passar de 100 só pelo arredondamento. */
const FOLGA_DA_SOMA = 1e-6;

/** A largura da tabela, em porcentagem da largura do texto: a soma das colunas. */
export const larguraDaTabela = (larguras: readonly number[]): number => larguras.reduce((a, b) => a + b, 0);

const umaCasa = (x: number) => Math.round(x * 10) / 10;

/** Confere a lista das larguras de uma tabela com "colunas" colunas. Devolve o motivo, ou null. */
export function conferirLarguras(larguras: unknown, colunas: number): string | null {
  if (larguras === undefined) return null;
  if (!Array.isArray(larguras) || larguras.length === 0) return "a lista das larguras das colunas está estragada";
  if (larguras.length !== colunas) return `a lista das larguras tem ${larguras.length} coluna${larguras.length === 1 ? "" : "s"}, e a tabela tem ${colunas}`;
  if (larguras.some((l) => typeof l !== "number" || !Number.isFinite(l) || l < LARGURA_MINIMA_DA_COLUNA || l > 100))
    return `a largura de uma coluna está fora do lugar (cada uma vai de ${LARGURA_MINIMA_DA_COLUNA} a 100% da largura do texto)`;
  if (larguraDaTabela(larguras) > 100 + FOLGA_DA_SOMA) return "as larguras das colunas passam da largura do texto (a soma vai até 100%)";
  return null;
}

/**
 * Completa as larguras lidas (uma por coluna; undefined, null ou 0 onde a
 * coluna não tem largura): a coluna sem largura ganha a média das outras; nenhuma
 * fica abaixo da mínima; se a soma passar de 100, todas encolhem na mesma
 * proporção. Sem nenhuma largura, devolve undefined (a tabela automática).
 * Uma lista que já está certa volta igual, sem arredondar.
 */
export function completarLarguras(lidas: readonly (number | null | undefined)[]): number[] | undefined {
  const valida = (l: number | null | undefined): l is number => typeof l === "number" && Number.isFinite(l) && l > 0;
  const conhecidas = lidas.filter(valida);
  if (!conhecidas.length || !lidas.length) return undefined;
  if (conhecidas.length === lidas.length && conferirLarguras(lidas, lidas.length) === null) return [...(lidas as number[])];
  // Mais colunas do que cabem com a largura mínima: a tabela fica automática.
  if (lidas.length * LARGURA_MINIMA_DA_COLUNA > 100) return undefined;
  const media = larguraDaTabela(conhecidas) / conhecidas.length;
  let larguras = lidas.map((l) => Math.min(100, Math.max(LARGURA_MINIMA_DA_COLUNA, valida(l) ? l : media)));
  if (larguraDaTabela(larguras) > 100) {
    // Encolhe na mesma proporção; a coluna que ficaria abaixo da mínima fica na mínima, e as outras dividem o resto.
    const presas = new Set<number>();
    for (let mudou = true; mudou; ) {
      mudou = false;
      const livres = larguras.map((_, k) => k).filter((k) => !presas.has(k));
      const resto = 100 - presas.size * LARGURA_MINIMA_DA_COLUNA;
      const somaLivre = livres.reduce((a, k) => a + larguras[k], 0);
      const novas = larguras.map((l, k) => (presas.has(k) ? LARGURA_MINIMA_DA_COLUNA : (l * resto) / somaLivre));
      for (const k of livres)
        if (novas[k] < LARGURA_MINIMA_DA_COLUNA) {
          presas.add(k);
          mudou = true;
        }
      if (!mudou) larguras = novas;
    }
    larguras = larguras.map((l, k) => (presas.has(k) ? LARGURA_MINIMA_DA_COLUNA : l));
  }
  larguras = larguras.map((l) => Math.max(LARGURA_MINIMA_DA_COLUNA, umaCasa(l)));
  // O arredondamento (ou a mínima) pode passar um pouco de 100: a sobra sai da coluna mais larga.
  const sobra = umaCasa(larguraDaTabela(larguras) - 100);
  if (sobra > 0) {
    const k = larguras.indexOf(Math.max(...larguras));
    larguras[k] = umaCasa(larguras[k] - sobra);
  }
  return larguras;
}

/** Colunas iguais que somam "total" (100: a largura do texto). Para o "distribuir as colunas" da tela. */
export function largurasIguais(colunas: number, total = 100): number[] {
  return completarLarguras(Array.from({ length: Math.max(1, colunas) }, () => total / Math.max(1, colunas)))!;
}

/** As larguras com uma coluna nova na posição (0 = antes da primeira), com a média das outras. */
export function inserirColuna(larguras: readonly number[] | undefined, posicao: number): number[] | undefined {
  if (!larguras) return undefined;
  const lidas: (number | undefined)[] = [...larguras];
  lidas.splice(Math.max(0, Math.min(posicao, larguras.length)), 0, undefined);
  return completarLarguras(lidas);
}

/** As larguras sem a coluna da posição: a tabela fica mais estreita, como no Word. */
export function tirarColuna(larguras: readonly number[] | undefined, posicao: number): number[] | undefined {
  if (!larguras || larguras.length <= 1) return larguras ? [...larguras] : undefined;
  return larguras.filter((_, k) => k !== posicao);
}

/**
 * Confere as junções, os alinhamentos e os fios de uma tabela já com a grade
 * retangular. Devolve o motivo do problema, em português, ou null.
 */
export function conferirGrade(t: Pick<Tabela, "linhas" | "cabecalho" | "juncoes" | "alinhamentos" | "fios" | "larguras">): string | null {
  const nl = t.linhas.length;
  const nc = t.linhas[0]?.length ?? 0;
  const ocupado = new Set<string>();
  let anterior = -1;
  for (const j of t.juncoes ?? []) {
    if (!inteiro(j.linha, 0) || !inteiro(j.coluna, 0) || !inteiro(j.linhas, 1) || !inteiro(j.colunas, 1)) return "uma junção de células está estragada";
    if (j.linhas * j.colunas < 2) return "uma junção de células junta uma célula só";
    if (j.linha + j.linhas > nl || j.coluna + j.colunas > nc) return "uma junção de células sai da tabela";
    const ordem = j.linha * nc + j.coluna;
    if (ordem <= anterior) return "as junções de células estão fora de ordem";
    anterior = ordem;
    if (j.linha < t.cabecalho && j.linha + j.linhas > t.cabecalho) return "uma junção de células atravessa a divisa entre o cabeçalho e o corpo";
    for (let l = j.linha; l < j.linha + j.linhas; l++)
      for (let c = j.coluna; c < j.coluna + j.colunas; c++) {
        if (ocupado.has(chave(l, c))) return "duas junções de células se sobrepõem";
        ocupado.add(chave(l, c));
        if ((l !== j.linha || c !== j.coluna) && t.linhas[l][c].length > 0) return "uma célula coberta por uma junção tem texto";
      }
  }
  const mapa = mapaDaGrade(nl, nc, t.juncoes);
  if (mapa.some((linha) => linha.every((p) => !p.dona))) return "uma linha da tabela está toda coberta por junções de células";
  anterior = -1;
  for (const a of t.alinhamentos ?? []) {
    if (!inteiro(a.linha, 0) || !inteiro(a.coluna, 0) || a.linha >= nl || a.coluna >= nc) return "o alinhamento de uma célula está fora da tabela";
    if (!(ALINHAMENTOS_DA_CELULA as readonly string[]).includes(a.alinhamento)) return `“${String(a.alinhamento)}” não é um alinhamento de célula (à esquerda, centralizado, à direita ou pela vírgula)`;
    const ordem = a.linha * nc + a.coluna;
    if (ordem <= anterior) return "os alinhamentos das células estão fora de ordem ou repetidos";
    anterior = ordem;
    if (!mapa[a.linha][a.coluna].dona) return "uma célula coberta por uma junção tem alinhamento";
  }
  anterior = -1;
  for (const f of t.fios ?? []) {
    if (!inteiro(f, 0) || f >= nl) return "um fio de linha está fora da tabela";
    if (f <= anterior) return "os fios das linhas estão fora de ordem ou repetidos";
    anterior = f;
  }
  return conferirLarguras(t.larguras, nc);
}

/**
 * Lê os três campos da 3f de um objeto do arquivo (ainda sem tipo). Devolve
 * os campos (ausentes quando vazios) ou o motivo do erro.
 */
export function lerGradeDoArquivo(
  b: Record<string, unknown>,
  linhas: Trecho[][][],
  cabecalho: number,
): { juncoes?: JuncaoDeCelulas[]; alinhamentos?: AlinhamentoNaCelula[]; fios?: number[]; larguras?: number[] } | string {
  const lista = (v: unknown) => v === undefined || Array.isArray(v);
  if (!lista(b.juncoes) || !lista(b.alinhamentos) || !lista(b.fios)) return "as células juntadas, os alinhamentos ou os fios da tabela estão estragados";
  // A largura das colunas (versão 17, etapa 3l-1): uma por coluna, ou nenhuma.
  const larguras = b.larguras === undefined ? undefined : Array.isArray(b.larguras) ? [...(b.larguras as number[])] : (b.larguras as number[]);
  const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  const juncoes = ((b.juncoes as unknown[]) ?? []).map((j) => (objeto(j) ? { linha: j.linha, coluna: j.coluna, linhas: j.linhas, colunas: j.colunas } : {})) as JuncaoDeCelulas[];
  const alinhamentos = ((b.alinhamentos as unknown[]) ?? []).map((a) => (objeto(a) ? { linha: a.linha, coluna: a.coluna, alinhamento: a.alinhamento } : {})) as AlinhamentoNaCelula[];
  const fios = ((b.fios as unknown[]) ?? []) as number[];
  const erro = conferirGrade({ linhas, cabecalho, juncoes, alinhamentos, fios, larguras });
  if (erro) return erro;
  return {
    ...(juncoes.length ? { juncoes } : {}),
    ...(alinhamentos.length ? { alinhamentos } : {}),
    ...(fios.length ? { fios } : {}),
    ...(larguras ? { larguras } : {}),
  };
}

/** Se a tabela usa alguma coisa da 3f (junção, alinhamento de célula ou fio de linha). */
export const temGradeDaTabela = (t: Pick<Tabela, "juncoes" | "alinhamentos" | "fios">): boolean =>
  !!(t.juncoes?.length || t.alinhamentos?.length || t.fios?.length);

// ---------------------------------------------------------------------------
// A grade como o editor a vê: só as células que aparecem, cada uma com quantas
// linhas e colunas ocupa (como no HTML e no ProseMirror).

export interface CelulaDoEditor {
  trechos: Trecho[];
  colunas: number;
  linhas: number;
  /** Célula de cabeçalho (th). */
  cabecalho: boolean;
  alinhamento?: AlinhamentoDaCelula;
  /**
   * A largura de cada coluna que a célula cobre (3l-1), como o "colwidth" do
   * editor: uma por coluna, null ou 0 onde ainda não há (uma coluna nova).
   */
  larguras?: (number | null)[];
}

export interface LinhaDoEditor {
  celulas: CelulaDoEditor[];
  /** Fio embaixo desta linha (3f). */
  fio: boolean;
}

export type GradeDaTabela = Pick<Tabela, "linhas" | "cabecalho" | "juncoes" | "alinhamentos" | "fios" | "larguras">;

const vezes = (n: unknown) => Math.max(1, Math.floor(Number(n) || 1));

/**
 * Da grade do editor para a grade guardada (retangular). Cada célula vai para
 * o primeiro lugar livre da linha, como no HTML; o que ela cobre fica vazio.
 * O resultado sempre passa em conferirGrade:
 *   - linhas mais curtas ganham células vazias no fim;
 *   - uma junção que passaria do fim da tabela é cortada;
 *   - uma linha toda coberta por junções sai (as junções encolhem);
 *   - uma junção do cabeçalho que desce para o corpo leva essas linhas para o cabeçalho.
 * O cabeçalho são as primeiras linhas cujas células são todas de cabeçalho.
 */
export function gradeDoEditor(linhasDoEditor: LinhaDoEditor[]): GradeDaTabela {
  const linhasComCelulas = linhasDoEditor.filter((l) => l.celulas.length);
  if (!linhasComCelulas.length) return { linhas: [[[]]], cabecalho: 0 };
  const nl = linhasComCelulas.length;
  const ocupado: boolean[][] = Array.from({ length: nl }, () => []);
  const linhas: Trecho[][][] = Array.from({ length: nl }, () => []);
  const juncoes: JuncaoDeCelulas[] = [];
  const alinhamentos: AlinhamentoNaCelula[] = [];
  // A largura de cada coluna: a primeira célula que a diz (o editor deixa todas iguais).
  const lidas: (number | null | undefined)[] = [];
  linhasComCelulas.forEach((linha, l) => {
    let c = 0;
    for (const celula of linha.celulas) {
      while (ocupado[l][c]) c++;
      const altura = Math.min(vezes(celula.linhas), nl - l);
      const largura = vezes(celula.colunas);
      for (let k = 0; k < largura; k++) {
        const w = celula.larguras?.[k];
        if (!lidas[c + k] && typeof w === "number" && w > 0) lidas[c + k] = w;
      }
      for (let i = l; i < l + altura; i++) for (let k = c; k < c + largura; k++) {
        ocupado[i][k] = true;
        linhas[i][k] = i === l && k === c ? celula.trechos : [];
      }
      if (altura * largura > 1) juncoes.push({ linha: l, coluna: c, linhas: altura, colunas: largura });
      if (celula.alinhamento && (ALINHAMENTOS_DA_CELULA as readonly string[]).includes(celula.alinhamento)) alinhamentos.push({ linha: l, coluna: c, alinhamento: celula.alinhamento });
      c += largura;
    }
  });
  const nc = Math.max(...linhas.map((l) => l.length));
  for (const l of linhas) for (let k = 0; k < nc; k++) if (l[k] === undefined) l[k] = [];
  // O cabeçalho: as primeiras linhas com todas as células de cabeçalho.
  let cabecalho = 0;
  while (cabecalho < nl && linhasComCelulas[cabecalho].celulas.every((x) => x.cabecalho)) cabecalho++;
  // Uma junção que começa no cabeçalho e desce para o corpo leva essas linhas junto.
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (const j of juncoes)
      if (j.linha < cabecalho && j.linha + j.linhas > cabecalho) {
        cabecalho = j.linha + j.linhas;
        mudou = true;
      }
  }
  const fios = linhasComCelulas.flatMap((l, i) => (l.fio ? [i] : []));
  const ordenar = <T extends { linha: number; coluna: number }>(xs: T[]) => xs.sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
  const larguras = completarLarguras(Array.from({ length: nc }, (_, k) => lidas[k]));
  return semLinhasCobertas({
    linhas,
    cabecalho,
    ...(juncoes.length ? { juncoes: ordenar(juncoes) } : {}),
    ...(alinhamentos.length ? { alinhamentos: ordenar(alinhamentos) } : {}),
    ...(fios.length ? { fios } : {}),
    ...(larguras ? { larguras } : {}),
  });
}

/**
 * Tira as linhas em que todo lugar está coberto por uma junção que começou
 * acima (não têm nenhuma célula própria): as junções que as cobrem encolhem
 * uma linha. O fio de uma linha tirada passa para a linha de cima.
 */
export function semLinhasCobertas(g: GradeDaTabela): GradeDaTabela {
  let grade = g;
  for (;;) {
    const nc = grade.linhas[0].length;
    const mapa = mapaDaGrade(grade.linhas.length, nc, grade.juncoes);
    const k = mapa.findIndex((linha) => linha.every((p) => !p.dona));
    if (k < 0) return grade;
    const desce = (l: number) => (l > k ? l - 1 : l);
    const juncoes = (grade.juncoes ?? [])
      .map((j) => (j.linha < k && j.linha + j.linhas > k ? { ...j, linhas: j.linhas - 1 } : { ...j, linha: desce(j.linha) }))
      .filter((j) => j.linhas * j.colunas > 1);
    const alinhamentos = (grade.alinhamentos ?? []).map((a) => ({ ...a, linha: desce(a.linha) }));
    const fios = [...new Set((grade.fios ?? []).map((f) => (f === k ? k - 1 : desce(f))))].filter((f) => f >= 0).sort((a, b) => a - b);
    grade = {
      linhas: grade.linhas.filter((_, i) => i !== k),
      cabecalho: grade.cabecalho > k ? grade.cabecalho - 1 : grade.cabecalho,
      ...(juncoes.length ? { juncoes } : {}),
      ...(alinhamentos.length ? { alinhamentos } : {}),
      ...(fios.length ? { fios } : {}),
      ...(grade.larguras ? { larguras: grade.larguras } : {}),
    };
  }
}

/** Da grade guardada para a do editor: só as células que aparecem, com o tamanho de cada uma. */
export function gradeParaOEditor(t: GradeDaTabela): LinhaDoEditor[] {
  const nc = t.linhas[0]?.length ?? 0;
  const mapa = mapaDaGrade(t.linhas.length, nc, t.juncoes);
  const juncoes = juncoesPorCelula(t.juncoes);
  const alinhamentos = alinhamentosPorCelula(t.alinhamentos);
  const fios = new Set(t.fios ?? []);
  return t.linhas.map((linha, l) => ({
    fio: fios.has(l),
    celulas: linha.flatMap((trechos, c) => {
      if (!mapa[l][c].dona) return [];
      const j = juncoes.get(chave(l, c));
      const alinhamento = alinhamentos.get(chave(l, c));
      const colunas = j?.colunas ?? 1;
      const larguras = t.larguras?.slice(c, c + colunas);
      return [{ trechos, colunas, linhas: j?.linhas ?? 1, cabecalho: l < t.cabecalho, ...(alinhamento ? { alinhamento } : {}), ...(larguras ? { larguras } : {}) }];
    }),
  }));
}

/** A coluna da grade onde fica a i-ésima célula (do editor) da linha l. */
export function colunaDaCelula(linhasDoEditor: LinhaDoEditor[], l: number, i: number): number {
  const ocupado: boolean[][] = linhasDoEditor.map(() => []);
  for (let r = 0; r <= l; r++) {
    let c = 0;
    const celulas = linhasDoEditor[r]?.celulas ?? [];
    for (let k = 0; k < celulas.length; k++) {
      while (ocupado[r][c]) c++;
      if (r === l && k === i) return c;
      const altura = Math.min(vezes(celulas[k].linhas), linhasDoEditor.length - r);
      for (let a = r; a < r + altura; a++) for (let b = c; b < c + vezes(celulas[k].colunas); b++) ocupado[a][b] = true;
      c += vezes(celulas[k].colunas);
    }
  }
  return 0;
}

/**
 * Cola uma grade de textos a partir de (linha, coluna): sobrescreve as células
 * e cria as linhas e colunas que faltam (as linhas novas são do corpo; as
 * colunas novas, nas linhas do cabeçalho, são de cabeçalho). Uma junção que
 * recebe texto colado em qualquer parte dela é desfeita, como no Word: cada
 * célula fica com o seu texto.
 */
export function colarNaGradeGuardada(g: GradeDaTabela, linha: number, coluna: number, dados: string[][]): GradeDaTabela {
  const altura = Math.max(g.linhas.length, linha + dados.length);
  const largura = Math.max(g.linhas[0]?.length ?? 1, coluna + Math.max(0, ...dados.map((l) => l.length)));
  const linhas = Array.from({ length: altura }, (_, l) => Array.from({ length: largura }, (_, c) => g.linhas[l]?.[c] ?? []));
  const colado = (l: number, c: number) => l >= linha && l < linha + dados.length && c >= coluna && c < coluna + (dados[l - linha]?.length ?? 0);
  const juncoes = (g.juncoes ?? []).filter((j) => {
    for (let l = j.linha; l < j.linha + j.linhas; l++) for (let c = j.coluna; c < j.coluna + j.colunas; c++) if (colado(l, c)) return false;
    return true;
  });
  dados.forEach((l, i) => l.forEach((texto, j) => (linhas[linha + i][coluna + j] = texto ? [{ texto }] : [])));
  // As colunas criadas ao colar entram no fim, com a média das outras (3l-1).
  const larguras = g.larguras ? completarLarguras(Array.from({ length: largura }, (_, k) => g.larguras![k])) : undefined;
  return {
    linhas,
    cabecalho: g.cabecalho,
    ...(juncoes.length ? { juncoes } : {}),
    ...(g.alinhamentos?.length ? { alinhamentos: g.alinhamentos } : {}),
    ...(g.fios?.length ? { fios: g.fios } : {}),
    ...(larguras ? { larguras } : {}),
  };
}
