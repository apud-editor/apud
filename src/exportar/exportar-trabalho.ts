// Montar e salvar o arquivo exportado de um trabalho: o PDF, o PDF/A, o Word e o Markdown (6a a 6e). Antes da R6h isto
// morava dentro da tela do trabalho; agora a tela do trabalho e o "Exportar…" do ⋯ da tela Trabalhos (pendência 27, que
// exporta sem abrir o trabalho) usam o mesmo caminho, e o arquivo sai igual pelos dois.

import { destaquesDoTrabalho } from "../codigo/destaque";
import { nomeDoDocx, nomeDoMarkdown, nomeDoPdf, nomeDoPdfa, nomeDoZipDoMarkdown, type Armazenamento } from "../arquivos/armazenamento";
import { emAndamento } from "../atualizacao/em-andamento";
import { doProcessadorNoWorker } from "../citacoes/lista-no-worker";
import { arquivosDasImagens } from "../conversor/elementos";
import { motor } from "../conversor/motor";
import { PADRAO_DO_PDFA } from "../conversor/padrao-do-pdf";
import { documentoParaTypst } from "../conversor/typst";
import type { Documento } from "../documento/modelo";
import { avisoDasLargas } from "../equacoes/avisos";
import { tituloDasPropriedades } from "../forma/pecas";
import { pacoteDoMarkdown } from "../markdown/pacote";
import type { NormaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { desenharNoWorker } from "../pdf/motor-do-desenho";
import { svgNaPagina } from "../pdf/svg-na-pagina";
import { comOsPdfsDesenhados, montarComOsPdfsNovos } from "./pdfs-desenhados";
import { motorDoWord } from "../word/motor-do-word";
import type { FormatoDeExportacao } from "./formatos";
import { trabalhoDesenhadoParaPdfa } from "./pdfa";
import { lerOpcoesDoMarkdown, type OpcoesDoMarkdownNaJanela } from "./preferencia";

export interface PedidoDeExportar {
  formato: FormatoDeExportacao;
  doc: Documento;
  norma: Pick<NormaDoTrabalho, "modelo" | "csl">;
  /** O nome do trabalho: o título das propriedades do arquivo e o nome sugerido no "Salvar como". */
  titulo: string;
  /** As escolhas do Markdown na janela (sem elas, as da última vez). */
  markdown?: OpcoesDoMarkdownNaJanela;
  /** Onde o "Salvar como" começa (a pasta da última exportação deste trabalho). */
  pasta?: string;
  /** O que só se sabe depois de montar as páginas (R27a-1): a equação que saiu menor. O aviso de "salvo" o leva junto. */
  aoMontar?: (aviso: string) => void;
}

/**
 * O nome dos arquivos de dentro do Markdown (o .bib, que o texto cita, a pasta das imagens e a do .zip): o do trabalho.
 * Na versão sem identificação, o título dos Dados, como nas propriedades dos outros formatos. O "Salvar como" continua a
 * sugerir o nome do trabalho: a pessoa o vê e troca se quiser.
 */
export function nomeDentroDoMarkdown(doc: Documento, nomeDoTrabalho: string): string {
  return nomeDoMarkdown(tituloDasPropriedades(doc, nomeDoTrabalho) ?? "").replace(/\.md$/, "");
}

/** Monta o arquivo e abre o "Salvar como". Devolve onde ficou, ou null se a pessoa cancelou. Lança se algo deu errado. */
export function montarESalvar(pedido: PedidoDeExportar, guardar: Pick<Armazenamento, "exportarPdf" | "exportarDocx" | "exportarMarkdown">): Promise<string | null> {
  // Uma atualização do programa espera a exportação terminar (R12c).
  return emAndamento(montarESalvarAgora(pedido, guardar));
}

async function montarESalvarAgora({ formato, doc, norma, titulo, markdown, pasta, aoMontar }: PedidoDeExportar, guardar: Pick<Armazenamento, "exportarPdf" | "exportarDocx" | "exportarMarkdown">): Promise<string | null> {
  const { modelo, csl } = norma;
  // A lista e, num estilo importado (4a-3b), as citações do texto vêm do processador, no worker.
  const { listas, citacoes } = await doProcessadorNoWorker(doc, modelo, csl);
  if (formato === "docx") {
    // O Word (6a-2) é montado no worker dele, com a mesma lista e as mesmas citações do PDF.
    // Um SVG só se desenha aqui, na página; o PDF e o WEBP, no worker.
    const t = await comOsPdfsDesenhados(doc, modelo, { svg: svgNaPagina });
    const { bytes } = await motorDoWord.montar(t.doc, t.modelo, { titulo, listas, citacoes });
    return guardar.exportarDocx(nomeDoDocx(titulo), bytes, pasta);
  }
  if (formato === "md") {
    // O Markdown (6d) é montado aqui mesmo: é só texto, sem paginar. As citações e os arquivos vêm da escolha da janela.
    const opcoes = markdown ?? lerOpcoesDoMarkdown();
    const nomeBase = nomeDentroDoMarkdown(doc, titulo);
    const pacote = await pacoteDoMarkdown(doc, modelo, { nomeBase, listas, citacoes, citacoesComo: opcoes.citacoes, arquivos: opcoes.arquivos });
    return guardar.exportarMarkdown((pacote.tipo === "zip" ? nomeDoZipDoMarkdown : nomeDoMarkdown)(titulo), pacote, pasta);
  }
  // O PDF/A (6e): as imagens em PDF viram o desenho da primeira página delas (6b-1c; o PDF/A não aceita PDF dentro
  // dele), e as propriedades levam o título e os autores.
  const pdfa = formato === "pdfa";
  await destaquesDoTrabalho(doc);
  const montar = (t: { doc: Documento; modelo: ModeloResolvido }) =>
    motor.pdfComAvisos(documentoParaTypst(t.doc, t.modelo, { titulo, listas, citacoes, ...(pdfa ? { paraPdfa: true } : {}) }), arquivosDasImagens(t.doc, t.modelo), pdfa ? PADRAO_DO_PDFA : undefined);
  const { pdf, largas } = pdfa ? await montar(await trabalhoDesenhadoParaPdfa(doc, modelo, desenharNoWorker)) : await montarComOsPdfsNovos(doc, modelo, desenharNoWorker, montar);
  const aviso = avisoDasLargas(doc, largas);
  if (aviso) aoMontar?.(aviso);
  return guardar.exportarPdf((pdfa ? nomeDoPdfa : nomeDoPdf)(titulo), pdf, pasta);
}
