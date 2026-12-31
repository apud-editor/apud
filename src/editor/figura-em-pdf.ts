// A figura que vem num PDF (R27e-2): o gráfico que sai do R, do Python ou do MATLAB. Aqui o arquivo é lido e conferido, e a
// página, escolhida. O PDF fica guardado como veio: no PDF do trabalho ele entra em desenho, e na tela, no Word e no PDF/A,
// desenhado como imagem (figura-na-tela.ts e src/exportar/pdfs-desenhados.ts).

import type { Imagem } from "../documento/modelo";
import { carregarPdfjs, parecePdf, type CarregarPdfjs, type Pdfjs } from "../pdf/leitor";
import type { DesenharPdf } from "../pdf/desenho";
import { desenharNoWorker } from "../pdf/motor-do-desenho";
import { ehArquivoPdf, ImagemRecusada, imagemDosBytes, lerImagemDoArquivo } from "./imagens";

/** O maior PDF de uma figura: o arquivo do trabalho guarda tudo dentro dele. */
export const LIMITE_DA_FIGURA_EM_PDF = 10 * 1024 * 1024;

/** O PDF de várias páginas, para a janela que pergunta qual entra. */
export interface PdfParaEscolher {
  nome: string;
  bytes: Uint8Array;
  paginas: number;
}

/** Pergunta qual página entra na figura; nulo se a pessoa desistiu. */
export type EscolherPagina = (pdf: PdfParaEscolher) => Promise<number | null>;

export interface OpcoesDaFigura {
  /** Sem isto (o texto trazido de um arquivo), entra a primeira página. */
  escolherPagina?: EscolherPagina;
  /** A página já sabida: não se pergunta. */
  pagina?: number;
  carregar?: CarregarPdfjs;
  desenhar?: DesenharPdf;
}

const ESTRAGADO = "Não consegui abrir este PDF. Ele pode estar estragado.";

/** Lê o arquivo de uma figura: uma imagem, como sempre, ou um PDF. Nulo se a pessoa desistiu de escolher a página. Lança ImagemRecusada com uma frase pronta. */
export async function lerFiguraDoArquivo(arquivo: File, opcoes: OpcoesDaFigura = {}): Promise<Imagem | null> {
  if (!ehArquivoPdf(arquivo.type, arquivo.name)) return lerImagemDoArquivo(arquivo, true);
  if (arquivo.size > LIMITE_DA_FIGURA_EM_PDF) throw new ImagemRecusada("Esse PDF é grande demais para uma figura (mais de 10 MB). Salve só a página do gráfico num PDF à parte.");
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!parecePdf(bytes)) throw new ImagemRecusada("Esse arquivo não parece um PDF. Ele pode estar estragado.");
  const { carregar = carregarPdfjs, desenhar = desenharNoWorker } = opcoes;
  let tarefa: ReturnType<Pdfjs["getDocument"]> | null = null;
  try {
    // O pdf.js toma os bytes para si: ele recebe uma cópia.
    tarefa = (await carregar()).getDocument({ data: bytes.slice(), verbosity: 0 });
    const pdf = await tarefa.promise;
    let qual = 1;
    if (opcoes.pagina) qual = Math.min(opcoes.pagina, pdf.numPages);
    else if (pdf.numPages > 1 && opcoes.escolherPagina) {
      const escolhida = await opcoes.escolherPagina({ nome: arquivo.name, bytes, paginas: pdf.numPages });
      if (escolhida === null) return null;
      qual = escolhida;
    }
    // O tamanho da página como ela se mostra: o recorte e a posição contam. Em pontos, e inteiro, como o arquivo pede.
    const vista = (await pdf.getPage(qual)).getViewport({ scale: 1 });
    // A página que não se desenha não apareceria na tela nem no Word: melhor dizer agora.
    if (!(await desenhar(bytes, { largura: 800, ...(qual > 1 ? { pagina: qual } : {}) }))) throw new ImagemRecusada(ESTRAGADO);
    const inteiro = (x: number) => Math.max(1, Math.round(x));
    return await imagemDosBytes(bytes, "pdf", arquivo.name, { largura: inteiro(vista.width), altura: inteiro(vista.height) }, qual);
  } catch (e) {
    if (e instanceof ImagemRecusada) throw e;
    if (e instanceof Error && e.name === "PasswordException") throw new ImagemRecusada("Este PDF pede senha para abrir. Salve uma cópia sem senha e escolha de novo.");
    throw new ImagemRecusada(ESTRAGADO);
  } finally {
    await tarefa?.destroy().catch(() => {});
  }
}
