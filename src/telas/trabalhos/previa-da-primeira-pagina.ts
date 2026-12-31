// A prévia da primeira página de um trabalho (R6f, pendência 6): a imagem pequena que o cartão da tela Trabalhos
// mostra. É o mesmo caminho da exportação para PDF (a lista e as citações no worker do processador, o Typst no worker
// do motor) e o mesmo desenho das miniaturas de PDF da Abertura (src/pdf/desenho.ts), numa largura de cartão.
//
// O custo foi medido no Chromium (documentos/estado/R6f.md): montar o PDF de um trabalho inteiro leva de uns décimos de
// segundo a alguns segundos, conforme o tamanho. Por isso a prévia não é refeita a cada gravação: ela é feita ao
// voltar para a tela Trabalhos (o trabalho que acabou de ser fechado) e, na própria tela, para os trabalhos que ainda
// não têm uma ou cuja prévia ficou mais velha que o arquivo (um de cada vez, sem pressa).

import { destaquesDoTrabalho } from "../../codigo/destaque";
import type { Trabalho } from "../../arquivos/formato";
import { doProcessadorNoWorker } from "../../citacoes/lista-no-worker";
import { arquivosDasImagens } from "../../conversor/elementos";
import { motor } from "../../conversor/motor";
import { documentoParaTypst } from "../../conversor/typst";
import { estilosEmbutidos } from "../../modelos/embutidos";
import { normaDoTrabalho } from "../../modelos/norma";
import type { DesenharPdf } from "../../pdf/desenho";
import { desenharNoWorker } from "../../pdf/motor-do-desenho";

/**
 * A largura da imagem, em pixels. O cartão tem no mínimo 236 px (a prévia, uns 200 px de folha); a imagem tem o dobro,
 * para ficar nítida nas telas de alta densidade.
 */
export const LARGURA_DA_PREVIA = 960;

/** O que a prévia precisa de fora (os testes passam os de mentira). */
export interface PecasDaPrevia {
  /** O PDF do trabalho. */
  pdf: (t: Trabalho) => Promise<Uint8Array>;
  desenhar: DesenharPdf;
}

/** O PDF do trabalho, como a exportação o monta (sem o PDF/A). */
export async function pdfDoTrabalho(t: Trabalho): Promise<Uint8Array> {
  const norma = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  const doc = t.documento;
  const { listas, citacoes } = await doProcessadorNoWorker(doc, norma.modelo, norma.csl);
  await destaquesDoTrabalho(doc);
  const typst = documentoParaTypst(doc, norma.modelo, { titulo: t.nome, listas, citacoes });
  return motor.pdf(typst, arquivosDasImagens(doc, norma.modelo));
}

const PECAS: PecasDaPrevia = { pdf: pdfDoTrabalho, desenhar: desenharNoWorker };

/** A imagem PNG da primeira página, ou `undefined` quando o PDF não sai ou não desenha. Nunca lança. */
export async function previaDaPrimeiraPagina(t: Trabalho, pecas: PecasDaPrevia = PECAS): Promise<Uint8Array | undefined> {
  try {
    const pdf = await pecas.pdf(t);
    const pagina = await pecas.desenhar(pdf, { largura: LARGURA_DA_PREVIA });
    return pagina?.png;
  } catch {
    return undefined;
  }
}
