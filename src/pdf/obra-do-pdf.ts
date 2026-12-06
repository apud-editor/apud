// Do PDF até a obra (parte 5f-5a): ler o PDF (ler-obra.ts), buscar o DOI no Crossref ou o ISBN na
// BrasilAPI e na Open Library (a busca única da 5f-4c, buscaDeObra.ts), conferir o título e dizer o que
// houve. Nada é salvo aqui; a tela mostra e a pessoa confere.
//
// Vários PDFs de uma vez: `buscarObrasDosPdfs` faz poucos de cada vez, para não sobrecarregar os serviços.

import type { Referencia } from "../documento/modelo";
import type { OrigemDaBusca } from "../referencias/buscaDoi";
import { buscarObra, type OpcoesDaBuscaDeObra } from "../referencias/buscaDeObra";
import { avisoDaConferenciaDoDoi } from "./achados";
import { lerObraDoPdf, type LeituraDoPdf } from "./ler-obra";
import type { CarregarPdfjs } from "./leitor";

/** Quantos PDFs a tela aceita de uma vez. Passar disso é arrastar uma pasta inteira: melhor trazer em lotes. */
export const PDFS_DE_UMA_VEZ = 20;
/** Quantos PDFs se leem e se buscam ao mesmo tempo. O Crossref pede educação: poucos pedidos juntos (com o e-mail de contato, ele atende melhor). */
export const BUSCAS_AO_MESMO_TEMPO = 2;

export interface PdfParaLer {
  nome: string;
  bytes: Uint8Array;
  /** O PDF não chegou (grande demais, ou o computador não o abriu): sem bytes, com o motivo para a lista. */
  erro?: string;
}

export const MENSAGEM_DO_PDF_SEM_IDENTIFICADOR = "Não achei um DOI nem um ISBN neste PDF.";
export const MENSAGEM_DO_PDF_SO_IMAGEM = "Este PDF parece ser só imagem (escaneado): não deu para ler o texto dele.";

export type DesfechoDoPdf =
  /** Achou a obra: vem para a pessoa conferir. `via` diz o que o PDF tinha, e `avisos` traz os da busca e o da conferência do título. */
  | { tipo: "achou"; nome: string; referencia: Referencia; avisos: string[]; origem: OrigemDaBusca; via: "doi" | "isbn"; leitura: LeituraDoPdf }
  /** Não achou a obra: o motivo, o palpite do título para a busca preenchida e o que se leu (se deu para ler). */
  | { tipo: "sem-obra"; nome: string; motivo: string; titulo?: string; leitura?: LeituraDoPdf }
  | { tipo: "cancelada"; nome: string };

export interface OpcoesDoPdf extends OpcoesDaBuscaDeObra {
  /** Troca o pdf.js (testes). */
  carregar?: CarregarPdfjs;
}

/** O texto que se busca, para um PDF lido: o DOI ou o ISBN que ele tinha. */
export const buscaDoPdf = (leitura: LeituraDoPdf): string | undefined => (leitura.identificador?.tipo === "doi" ? leitura.identificador.doi : leitura.identificador?.isbn);

/** A frase de um PDF lido em que não se achou nada para buscar. */
export const motivoSemIdentificador = (leitura: Pick<LeituraDoPdf, "semTexto">) => (leitura.semTexto ? MENSAGEM_DO_PDF_SO_IMAGEM : MENSAGEM_DO_PDF_SEM_IDENTIFICADOR);

/** Busca a obra de um PDF já lido. */
export async function buscarObraDaLeitura(leitura: LeituraDoPdf, sinal: AbortSignal, opcoes: OpcoesDoPdf = {}): Promise<DesfechoDoPdf> {
  const { nome } = leitura;
  const texto = buscaDoPdf(leitura);
  if (!texto || !leitura.identificador) return { tipo: "sem-obra", nome, motivo: motivoSemIdentificador(leitura), titulo: leitura.titulo, leitura };
  const via = leitura.identificador.tipo;
  // Sem trabalho para comparar aqui: a lista marca as obras que a biblioteca já tem, como na lista de um arquivo.
  const d = await buscarObra(texto, [], sinal, opcoes);
  switch (d.tipo) {
    case "achou": {
      const conferencia = via === "doi" ? avisoDaConferenciaDoDoi(d.referencia, leitura.primeiraPagina) : null;
      return { tipo: "achou", nome, referencia: d.referencia, avisos: conferencia ? [...d.avisos, conferencia] : d.avisos, origem: d.origem, via, leitura };
    }
    case "cancelada":
      return { tipo: "cancelada", nome };
    case "erro":
      return { tipo: "sem-obra", nome, motivo: `Achei ${via === "doi" ? `o DOI ${texto}` : `o ISBN ${texto}`} no PDF, mas a busca não deu certo. ${d.mensagem}`, titulo: leitura.titulo, leitura };
    default:
      // "repetida" e "lista" não voltam sem trabalho para comparar e com um DOI ou ISBN; por garantia, vale como não achada.
      return { tipo: "sem-obra", nome, motivo: MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, titulo: leitura.titulo, leitura };
  }
}

/** Lê um PDF e busca a obra dele. Nunca lança erro. */
export async function buscarObraDoPdf(pdf: PdfParaLer, sinal: AbortSignal, opcoes: OpcoesDoPdf = {}): Promise<DesfechoDoPdf> {
  if (pdf.erro) return { tipo: "sem-obra", nome: pdf.nome, motivo: pdf.erro };
  const lido = await lerObraDoPdf(pdf.nome, pdf.bytes, opcoes.carregar);
  if (lido.tipo === "erro") return { tipo: "sem-obra", nome: pdf.nome, motivo: lido.erro.mensagem };
  if (sinal.aborted) return { tipo: "cancelada", nome: pdf.nome };
  return buscarObraDaLeitura(lido.leitura, sinal, opcoes);
}

/** Roda `fazer` em cada item, no máximo `limite` ao mesmo tempo; os resultados voltam na ordem dos itens. */
export async function emFila<T, R>(itens: readonly T[], limite: number, fazer: (item: T, posicao: number) => Promise<R>): Promise<R[]> {
  const resultados = new Array<R>(itens.length);
  let proximo = 0;
  const trabalhador = async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      resultados[i] = await fazer(itens[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, trabalhador));
  return resultados;
}

/**
 * Lê e busca vários PDFs, `BUSCAS_AO_MESMO_TEMPO` de cada vez. `aoTerminar` avisa a cada PDF pronto (para a tela
 * contar "3 de 5"). Cancelar (o sinal) faz os que faltam voltarem como cancelados.
 */
export async function buscarObrasDosPdfs(pdfs: readonly PdfParaLer[], sinal: AbortSignal, opcoes: OpcoesDoPdf = {}, aoTerminar?: (prontos: number) => void): Promise<DesfechoDoPdf[]> {
  let prontos = 0;
  return emFila(pdfs, BUSCAS_AO_MESMO_TEMPO, async (pdf) => {
    const d: DesfechoDoPdf = sinal.aborted ? { tipo: "cancelada", nome: pdf.nome } : await buscarObraDoPdf(pdf, sinal, opcoes);
    aoTerminar?.(++prontos);
    return d;
  });
}

/**
 * A frase sob o campo de buscar quando um PDF não deu a obra e a pessoa vai buscar pelo título: o motivo e o que se fez
 * com o título (escrito no campo para conferir, ou o campo vazio).
 */
export function avisoDaBuscaPeloTitulo(nome: string, motivo: string, titulo?: string): string {
  return `${motivo} ${titulo ? `Escrevi o título que li em “${nome}”; confira e busque.` : "Escreva o título da obra para buscar."}`;
}
