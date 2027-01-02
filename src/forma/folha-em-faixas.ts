// A folha em faixas arrumada (6b-1b): a capa, a folha de rosto, a página de
// título e a folha de aprovação como o PDF e o Word as montam. Até a 6b-1b,
// esta regra morava dentro do conversor do Typst (`folhaEmFaixasParaTypst`);
// agora o Typst e o Word leem a mesma, e cada um só escreve.
//
// A folha é uma grade de uma coluna (etapa 3c): as peças do Topo em cima, as do
// Pé embaixo e as do Meio no espaço entre elas ("posição do meio" diz como o
// espaço que sobra se divide). Uma peça com "afastar" começa um grupo novo,
// separado do de cima por uma parte do espaço que sobra (o autor na capa).
// Dentro de um grupo, as peças vão uma embaixo da outra, com o espaço antes de
// cada uma; peças seguidas com a mesma forma e sem espaço entre elas saem num
// parágrafo só, uma linha cada (um trecho). O título seguido do subtítulo sai
// na mesma linha, depois de dois-pontos. Peças sem dado não saem; o autor
// escondido na versão sem identificação deixa o espaço antes dele para a de baixo.

import { FAIXAS, type Documento, type FaixasDaFolha, type FolhaEmFaixas, type PecaDaFolha, type TamanhoDoEspaco } from "../documento/modelo";
import { alturaDaLinhaEmPontos } from "./texto";
import type { FormaDaBanca, FormaDaNotaDoAutor } from "./folhas";
import type { FormaResolvida } from "./index";
import { emLinhas, lugaresDasLogos } from "./linha-de-logos";
import { emCm, LINHA_SIMPLES, mesmaMedida, type Destaque, type Medida } from "./medidas";
import { paginaImpressa } from "./pagina";
import { larguraDoTextoNaPagina } from "./tabelas";
import { afiliacoesDaFolha, faixasDaFolha, membrosDaBanca, textoDaPeca, type AfiliacoesNaFolha, type MembroNaFolha, type PedacoDaPeca } from "./pecas";

/** O que toda peça arrumada tem: a forma dela na folha. */
interface BaseDaPeca {
  peca: PecaDaFolha;
  /** "à esquerda", "centralizada", "à direita" ou "do meio para a direita". */
  posicao: string;
  afastar: boolean;
  espacoAntes: TamanhoDoEspaco;
  tamanho: Medida;
  /** A letra (R27o-3). */
  fonte: string;
  /** 1 = simples. */
  entrelinha: number;
}

/** Uma logo numa linha de logos, em cm: o `x` conta da margem do texto ou, com `daBeira`, da beira esquerda do papel. */
export interface LogoNaLinha {
  imagem: string;
  largura: number;
  x: number;
}

/** Uma peça pronta para a folha. */
export type PecaArrumada = BaseDaPeca &
  (
    | { tipo: "logo"; imagem: string; largura: Medida }
    /**
     * R27o-4: duas logos ou mais na mesma linha, ou uma mais perto da beira da folha. `daBeira`: a distância da beira,
     * em cm. `noAlto`: a linha abre a folha, e a distância vale também para a beira de cima.
     */
    | { tipo: "logos"; logos: LogoNaLinha[]; daBeira?: number; noAlto?: boolean }
    | {
        tipo: "texto";
        /** As linhas, cada uma em pedaços (o texto e as marcas das afiliações). */
        linhas: PedacoDaPeca[][];
        destaque: Destaque;
        /** 3n-1b: no título, o subtítulo que vem junto vai na linha de baixo. */
        subtituloEmbaixo: boolean;
      }
    | { tipo: "notaDoAutor"; paragrafos: string[]; nota: FormaDaNotaDoAutor }
    | { tipo: "banca"; membros: MembroNaFolha[]; banca: FormaDaBanca }
    /** A peça escondida (versão sem identificação): deixa o espaço antes dela para a de baixo. */
    | { tipo: "escondida" }
  );

export type PecaVisivel = Exclude<PecaArrumada, { tipo: "escondida" }>;

/**
 * Peças seguidas que saem juntas, num parágrafo só (uma linha cada), com a
 * posição e a letra da primeira. O espaço antes do trecho é o da primeira
 * peça (já com o que a peça escondida de cima deixou).
 */
export interface TrechoDaFolha {
  pecas: PecaVisivel[];
}

/** As linhas da grade: um grupo de trechos, ou uma parte do espaço que sobra (as frações, como o "1fr" do Typst). */
export type LinhaDaFolha = { fracao: number } | { grupo: TrechoDaFolha[] };

export interface FolhaArrumada {
  linhas: LinhaDaFolha[];
  /** As afiliações da folha (etapa 3k-1b), com a forma delas. */
  afiliacoes?: AfiliacoesNaFolha;
  /** Alguma peça leva a chamada de uma nota de rodapé de afiliação (ABNT): a folha fica no fluxo da página, para as notas caberem no pé. */
  comNotas: boolean;
}

/** Onde fica o Meio: as partes do espaço que sobra acima e abaixo dele. */
const ESPACO_DO_MEIO: Record<string, [number, number]> = { "no meio": [1, 1], "mais para cima": [1, 2], "mais para baixo": [2, 1] };

/** Se dois trechos têm a mesma entrelinha, como as saídas a escrevem (três casas). */
const mesmaEntrelinha = (a: number, b: number) => Math.round((a - 1) * LINHA_SIMPLES * 1000) === Math.round((b - 1) * LINHA_SIMPLES * 1000);

/** O título seguido do subtítulo: saem juntos, depois de dois-pontos. */
export const tituloESubtitulo = (a: PecaDaFolha, b: PecaDaFolha) => a.tipo === "dado" && a.campo === "titulo" && b.tipo === "dado" && b.campo === "subtitulo";

/** Duas peças seguidas saem no mesmo parágrafo: dois textos com a mesma posição e a mesma letra, sem espaço entre eles. */
function juntam(a: PecaVisivel, b: PecaVisivel): boolean {
  if (a.tipo !== "texto" || b.tipo !== "texto") return false;
  return (("pontos" in b.espacoAntes ? b.espacoAntes.pontos : b.espacoAntes.linhas) === 0) && a.posicao === b.posicao && mesmaMedida(a.tamanho, b.tamanho) && a.fonte === b.fonte && mesmaEntrelinha(a.entrelinha, b.entrelinha);
}

/**
 * A folha arrumada. `noAlto` (etapa 3k-1b, MLA): a página de título no alto da
 * primeira página, com as peças das três faixas num grupo só (sem o "afastar"
 * nem o espaço do Meio, que dividem a página inteira).
 */
export function folhaArrumada(doc: Documento, forma: FormaResolvida, folha: FolhaEmFaixas, arrumadas: FaixasDaFolha | undefined, noAlto = false): FolhaArrumada {
  const modelo = forma.modelo;
  const faixas = faixasDaFolha(modelo, folha, arrumadas, doc.dados);
  const afiliacoes = afiliacoesDaFolha(modelo, folha, faixas, doc.dados, !!doc.semIdentificacao);
  let comNotas = false;

  const preparar = (p: PecaDaFolha): PecaArrumada | undefined => {
    const f = forma.abertura.daPeca(p, folha);
    const base: BaseDaPeca = { peca: p, posicao: f.posicao, afastar: f.afastar, espacoAntes: f.espacoAntes, tamanho: f.tamanho, fonte: f.fonte, entrelinha: f.entrelinha };
    if (p.tipo === "logo") return { ...base, tipo: "logo", imagem: p.imagem, largura: f.largura! };
    const t = textoDaPeca(p, doc.dados, modelo, !!doc.semIdentificacao, folha, afiliacoes, doc);
    if (t.escondida) return { ...base, tipo: "escondida" };
    // A afiliação na nota de rodapé (ABNT) não ocupa lugar: ela sai no pé da página, pelas chamadas dos autores.
    if (!t.linhas.length || t.emNota) return undefined;
    if (p.tipo === "dado" && p.campo === "notaDoAutor") return { ...base, tipo: "notaDoAutor", paragrafos: t.linhas, nota: f.notaDoAutor! };
    // Etapa 3j: a banca, com a linha da assinatura de cada membro (menos quando a pessoa escreveu diferente só aqui).
    if (p.tipo === "dado" && p.campo === "banca" && !t.soAqui) return { ...base, tipo: "banca", membros: membrosDaBanca(doc.dados, modelo, folha), banca: f.banca! };
    const linhas = t.pedacos ?? t.linhas.map((l) => [{ texto: l }]);
    if (afiliacoes?.forma === "nota de rodapé" && linhas.some((l) => l.some((x) => "afiliacoes" in x && x.afiliacoes.length))) comNotas = true;
    // 3n-1b (decisão 38, item 3): o subtítulo na linha de baixo do título.
    const subtituloEmbaixo = p.tipo === "dado" && p.campo === "titulo" && f.subtituloNaLinhaDeBaixo === true;
    return { ...base, tipo: "texto", linhas, destaque: f.destaque!, subtituloEmbaixo };
  };

  // As peças de uma faixa: as logos da mesma linha são uma peça só, com o lugar da primeira na folha.
  const daFaixa = (pecas: readonly PecaDaFolha[]): PecaArrumada[] =>
    emLinhas(pecas).flatMap((g): PecaArrumada[] => {
      const primeira = preparar(g[0]);
      if (!primeira) return [];
      const daBeira = primeira.tipo === "logo" ? forma.abertura.daPeca(g[0], folha).daBeira : undefined;
      if (primeira.tipo !== "logo" || (g.length < 2 && !daBeira)) return [primeira];
      const beira = daBeira && emCm(daBeira);
      const total = beira === undefined ? larguraDoTextoNaPagina(modelo) : paginaImpressa(modelo).tamanho.largura - 2 * beira;
      const larguras = g.map((p) => emCm(forma.abertura.daPeca(p, folha).largura!));
      const logos = lugaresDasLogos(larguras, total, primeira.posicao).map((l, i) => ({ imagem: (g[i] as { imagem: string }).imagem, largura: l.largura, x: l.x + (beira ?? 0) }));
      const { imagem: _imagem, largura: _largura, ...base } = primeira;
      return [{ ...base, tipo: "logos", logos, ...(beira === undefined ? {} : { daBeira: beira }) }];
    });
  /** A linha de logos perto da beira que abre a folha sobe até a distância escolhida, sem o espaço antes dela. */
  const comALinhaNoAlto = (linhas: LinhaDaFolha[]): LinhaDaFolha[] => {
    const trecho = "grupo" in linhas[0] ? linhas[0].grupo[0] : undefined;
    const p = trecho?.pecas[0];
    if (trecho && p?.tipo === "logos" && p.daBeira !== undefined) trecho.pecas[0] = { ...p, noAlto: true, espacoAntes: { linhas: 0 } };
    return linhas;
  };

  // Um grupo: os trechos uma embaixo do outro. A peça escondida deixa o espaço antes dela para a de baixo.
  const linha = alturaDaLinhaEmPontos(modelo);
  const altura = (t: TamanhoDoEspaco) => ("pontos" in t ? t.pontos : t.linhas * linha);
  const grupoDe = (pecas: PecaArrumada[]): TrechoDaFolha[] => {
    const visiveis: PecaVisivel[] = [];
    let guardado: TamanhoDoEspaco = { linhas: 0 };
    for (const p of pecas) {
      if (p.tipo === "escondida") guardado = altura(p.espacoAntes) > altura(guardado) ? p.espacoAntes : guardado;
      else {
        visiveis.push(altura(guardado) > altura(p.espacoAntes) ? { ...p, espacoAntes: guardado } : p);
        guardado = { linhas: 0 };
      }
    }
    const trechos: TrechoDaFolha[] = [];
    for (const p of visiveis) {
      const ultimo = trechos[trechos.length - 1];
      if (ultimo && juntam(ultimo.pecas[ultimo.pecas.length - 1], p)) ultimo.pecas.push(p);
      else trechos.push({ pecas: [p] });
    }
    return trechos;
  };

  if (noAlto) {
    const pecas = FAIXAS.flatMap((f) => daFaixa(faixas[f]));
    return { linhas: comALinhaNoAlto([{ grupo: grupoDe(pecas) }]), ...(afiliacoes ? { afiliacoes } : {}), comNotas };
  }

  const [acimaDoMeio, abaixoDoMeio] = ESPACO_DO_MEIO[forma.abertura.posicaoDoMeio(folha)] ?? ESPACO_DO_MEIO["no meio"];
  const linhas: LinhaDaFolha[] = [];
  for (const faixa of FAIXAS) {
    if (faixa === "meio") linhas.push({ fracao: acimaDoMeio });
    if (faixa === "pe") linhas.push({ fracao: abaixoDoMeio });
    const grupos: PecaArrumada[][] = [];
    for (const p of daFaixa(faixas[faixa])) {
      if (!grupos.length || (p.afastar && grupos[grupos.length - 1].length)) grupos.push([]);
      grupos[grupos.length - 1].push(p);
    }
    for (const [i, g] of grupos.entries()) {
      if (i > 0) linhas.push({ fracao: 1 });
      linhas.push({ grupo: grupoDe(g) });
    }
  }
  return { linhas: comALinhaNoAlto(linhas), ...(afiliacoes ? { afiliacoes } : {}), comNotas };
}
