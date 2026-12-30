// O arranjo de uma figura com partes (R26b): a largura de cada imagem e de cada coluna, em cm. Uma conta só, para o PDF e
// o Word.
//
// - As colunas são iguais e dividem a largura da figura, que começa em 100% de onde ela fica (a coluna, em duas).
// - A figura não se parte entre páginas. Se ela passasse da altura da página (em pé ou deitada), as imagens encolhem por
//   igual, no meio das colunas, até caber: as legendas continuam com a largura toda da coluna.
// - Quanto o título, a fonte, a nota e as legendas ocupam é uma estimativa pelas larguras das letras, com folga.

import { formulaEmTexto } from "../equacoes/texto";
import { ehCitacao, ehFormula, ehReferenciaCruzada, ehTexto, type FiguraComPartes, type Imagem, type Trecho } from "../documento/modelo";
import { letraNaFigura } from "../modelos/partes-da-figura";
import { larguraDoTexto } from "../word/largura-do-texto";
import type { FormaResolvida } from "./index";
import { larguraDaArea } from "./ilustracoes";
import { emPontos } from "./medidas";
import { DA_LEGENDA } from "./pagina-deitada";

/** O vão entre duas colunas e entre duas linhas de imagens, em cm. */
const VAO = 0.4;
const ENTRE_AS_LINHAS = 0.35;
/** A folga da estimativa, em cm: os espaços em volta de cada parte da figura. */
const FOLGA = 0.8;
/** A altura de uma imagem sem as medidas (ou que falta no arquivo), pela largura. */
const PROPORCAO_SEM_MEDIDAS = 0.75;

const CM_POR_PONTO = 2.54 / 72;

export interface ArranjoDasPartes {
  /** Quantas colunas: as da arrumação, ou menos, quando há menos imagens. */
  colunas: number;
  /** A largura do conjunto, em cm e em porcentagem de onde a figura fica. */
  largura: number;
  porcentagem: number;
  /** A largura de cada coluna (a da legenda) e a de cada imagem, no meio dela, em cm. */
  coluna: number;
  imagem: number;
  vao: number;
  entreAsLinhas: number;
}

/** Quantas linhas um texto ocupa numa largura, quebrando entre as palavras. */
function linhasDe(texto: string, fonte: string, tamanho: number, larguraCm: number): number {
  const cabe = larguraCm / CM_POR_PONTO / 1.04;
  let linhas = 1;
  let usado = 0;
  for (const palavra of texto.split(/\s+/).filter(Boolean)) {
    const w = larguraDoTexto(palavra, fonte, tamanho);
    const comEspaco = usado ? usado + larguraDoTexto(" ", fonte, tamanho) + w : w;
    if (comEspaco <= cabe) {
      usado = comEspaco;
      continue;
    }
    if (usado) linhas++;
    // Uma palavra maior que a linha se parte.
    linhas += Math.max(0, Math.ceil(w / cabe) - 1);
    usado = w > cabe ? w % cabe : w;
  }
  return linhas;
}

/** O texto de uns trechos, só para medir: uma citação e uma referência contam como uma de tamanho comum. */
const paraMedir = (trechos: Trecho[] | undefined): string =>
  (trechos ?? []).map((t) => (ehTexto(t) ? t.texto : ehCitacao(t) ? "(Sobrenome; Sobrenome, 2020, p. 10)" : ehReferenciaCruzada(t) ? "Figura 10.10a" : ehFormula(t) ? formulaEmTexto(t.formula) : "")).join("");

/** `imagens`: a imagem de cada parte, na ordem (sem ela, a que falta no arquivo). */
export function arranjoDasPartes(b: FiguraComPartes, imagens: ReadonlyArray<Pick<Imagem, "largura" | "altura"> | undefined>, forma: Pick<FormaResolvida, "ilustracoes" | "pagina" | "texto">): ArranjoDasPartes {
  const il = forma.ilustracoes;
  const area = larguraDaArea(b, forma);
  const porcentagem = b.largura ?? 100;
  const largura = (area * porcentagem) / 100;
  const colunas = Math.min(b.porLinha, b.partes.length);
  const vao = colunas > 1 ? Math.min(VAO, largura / (6 * colunas)) : 0;
  const coluna = (largura - vao * (colunas - 1)) / colunas;

  // A altura das imagens se cada uma ocupasse a coluna toda, linha a linha, e a das legendas.
  const { fonte } = forma.texto;
  const letra = emPontos(forma.texto.tamanho);
  const pequena = emPontos(il.tamanhoDoRodape);
  const linha = (tamanho: number, entrelinha: number) => tamanho * 1.2 * entrelinha * CM_POR_PONTO;
  const doRodape = linha(pequena, il.entrelinhaDoRodape);
  let dasImagens = 0;
  let dasLegendas = 0;
  for (let i = 0; i < b.partes.length; i += colunas) {
    const daLinha = b.partes.slice(i, i + colunas);
    dasImagens += Math.max(...daLinha.map((_, k) => proporcao(imagens[i + k]))) * coluna;
    dasLegendas += Math.max(...daLinha.map((p, k) => linhasDe(`${letraNaFigura(il.partes, i + k)} ${paraMedir(p.legenda)}`, fonte, pequena, coluna))) * doRodape + pequena * 0.3 * CM_POR_PONTO;
  }
  const linhas = Math.ceil(b.partes.length / colunas);
  const larguraDoTitulo = il.naLarguraDaIlustracao ? largura : area;
  const doTitulo = (linhasDe(`Figura 10.10 – ${paraMedir(b.titulo)}`, fonte, letra, larguraDoTitulo) + (il.tituloNaLinhaDeBaixo ? 1 : 0)) * linha(letra, il.entrelinhaDaIdentificacao);
  const daFonte = b.fontePropria ? il.fonteSua : paraMedir(b.fonte);
  const doPe = [daFonte && `${il.rotuloDaFonte} ${daFonte}`, paraMedir(b.nota)].filter(Boolean).reduce((soma, t) => soma + linhasDe(t, fonte, pequena, larguraDoTitulo) * doRodape + pequena * 0.3 * CM_POR_PONTO, 0);

  // (A forma de uma página deitada já vem com o papel virado.)
  const { tamanho, margens } = forma.pagina.impressa;
  const daPagina = tamanho.altura - margens.superior - margens.inferior;
  const sobra = daPagina - Math.max(DA_LEGENDA, doTitulo + doPe + FOLGA) - dasLegendas - ENTRE_AS_LINHAS * (linhas - 1);
  const encolhe = Math.min(1, Math.max(sobra, 1) / dasImagens);
  return { colunas, largura, porcentagem, coluna, imagem: encolhe === 1 ? coluna : Math.floor(coluna * encolhe * 100) / 100, vao, entreAsLinhas: ENTRE_AS_LINHAS };
}

/** A altura de uma imagem pela largura dela. */
export const proporcao = (imagem: Pick<Imagem, "largura" | "altura"> | undefined): number => (imagem?.largura && imagem.altura ? imagem.altura / imagem.largura : PROPORCAO_SEM_MEDIDAS);
