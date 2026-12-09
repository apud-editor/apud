// A medição da Abertura no Word (6b-1b), pelo paginador da `docx`
// (`docx/layout`). O Apud monta só as folhas da Abertura, com os espaços das
// frações em zero, e vê em cada página:
//
// - nas folhas em faixas (a capa, a folha de rosto, a página de título, a folha
//   de aprovação), onde termina o conteúdo e quanto sobra até o pé da área do
//   texto (acima das notas das afiliações). Esse espaço é repartido pelas
//   frações da folha (forma/folha-em-faixas.ts), como a grade do PDF faz;
//   meia linha do texto fica de fora, como folga, para uma diferença pequena
//   de medida no Word não levar o Pé para a página seguinte;
// - na última folha da Abertura que divide a página com o texto (o artigo,
//   pendência 18), quantas páginas ela ocupa: com duas, a primeira fica com o
//   cabeçalho da Abertura (sem número), como no PDF. Desde a 6c, também quando
//   ela enche a página dela e o começo do texto (o título e duas linhas) só
//   cabe na seguinte.

import type { Document } from "docx";
import { layoutDocument } from "docx/layout";
import type { FormaResolvida } from "../forma";
import { alturaDaLinhaSimplesEmPontos } from "../forma/texto";
import { twipsDeCm } from "./medidas";

/** O que a montagem guarda da medição. */
export interface MedidasDaAbertura {
  /** O espaço de cada fração (twips), pela posição do elemento entre os que saem. */
  espacos: Map<number, number>;
  /** A última folha da Abertura, ligada ao texto, ocupa duas páginas: a primeira com o cabeçalho da Abertura. */
  primeiraComoAbertura: boolean;
}

/** A Abertura montada só para a medição (word.ts). */
export interface AberturaParaMedir {
  documento: Document;
  forma: FormaResolvida;
  /** As folhas em faixas: a posição do elemento, a seção do Word dela e a soma das frações. */
  folhasEmFaixas: { elemento: number; secao: number; fracoes: number }[];
  /** A seção da última folha da Abertura, quando o texto continua na mesma página. */
  ultimaLigadaAoTexto?: number;
  /** A mesma Abertura com o começo do texto depois dela (6c): ele cabe na página em que a Abertura termina? */
  comOComecoDoTexto?: Document;
}

/** Twips por pixel (96 por polegada; 1440 twips por polegada). */
const TWIPS_POR_PIXEL = 15;
const PIXELS_POR_PONTO = 96 / 72;

type Bloco = ReturnType<typeof layoutDocument>["pages"][number]["body"][number];

/** Onde termina um bloco na página (pixels). */
const fimDoBloco = (b: Bloco): number =>
  b.type === "paragraph"
    ? Math.max(0, ...b.lines.map((l) => l.y + l.height))
    : Math.max(0, ...b.rows.map((r) => r.y + r.height));

export function medirAAbertura(a: AberturaParaMedir): MedidasDaAbertura {
  const medidas: MedidasDaAbertura = { espacos: new Map(), primeiraComoAbertura: false };
  const comFracoes = a.folhasEmFaixas.filter((f) => f.fracoes > 0);
  if (!comFracoes.length && a.ultimaLigadaAoTexto === undefined) return medidas;
  const { pages } = layoutDocument(a.documento, { guess: true });
  const impressa = a.forma.pagina.impressa;
  const inferior = twipsDeCm(impressa.margens.inferior) / TWIPS_POR_PIXEL;
  const folga = (alturaDaLinhaSimplesEmPontos(a.forma.modelo) * PIXELS_POR_PONTO) / 2;
  for (const f of comFracoes) {
    const daFolha = pages.filter((p) => p.section === f.secao);
    // A folha que já passou de uma página não tem espaço para repartir.
    if (daFolha.length !== 1) continue;
    const pagina = daFolha[0];
    const conteudo = Math.max(0, ...pagina.body.map(fimDoBloco));
    // As notas das afiliações tomam o pé da área do texto (o filete fica uma linha da nota acima da primeira).
    const linha = pagina.footnotes.flatMap((n) => n.content).flatMap((b) => (b.type === "paragraph" ? b.lines : []))[0];
    const fimDaArea = linha ? linha.y - linha.height : pagina.height - inferior;
    const livre = fimDaArea - conteudo - folga;
    if (livre <= 0) continue;
    medidas.espacos.set(f.elemento, Math.floor((livre * TWIPS_POR_PIXEL) / f.fracoes));
  }
  if (a.ultimaLigadaAoTexto !== undefined) {
    const ligada = a.ultimaLigadaAoTexto;
    // 6c: a Abertura que enche a página dela e empurra o texto para a seguinte; a página, como no PDF, fica sem número.
    const comOTexto = a.comOComecoDoTexto ? layoutDocument(a.comOComecoDoTexto, { guess: true }).pages : [];
    const textoNaSeguinte = comOTexto.some((p) => p.section === ligada + 1);
    medidas.primeiraComoAbertura = pages.filter((p) => p.section === ligada).length === 2 || textoNaSeguinte;
  }
  return medidas;
}
