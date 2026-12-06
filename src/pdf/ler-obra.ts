// Ler um PDF para achar a obra dele (parte 5f-5a): o DOI, o ISBN e um palpite para o título.
//
// Onde procurar o DOI, nesta ordem (escolha do prompt da parte, com os números que a sessão decidiu):
//   1. os dados guardados no próprio PDF: onde muitas revistas gravam o DOI (o XMP, as informações);
//   2. o texto da página 1 e, se faltar, o da página 2. O fim do artigo fica de fora de propósito:
//      as referências citadas também têm DOI, e o Apud não pode confundir com o do próprio artigo.
// Sem DOI, o ISBN: nas primeiras 6 páginas (num livro ele vem na ficha catalográfica, depois da capa e
// da folha de rosto). Só vale o ISBN que passa na conferência do dígito.

import { doisNoTexto, isbnsNoTexto, tituloDosDados } from "./achados";
import { abrirPdf, MENSAGENS_DO_PDF, type CarregarPdfjs, type ErroDoPdf } from "./leitor";

/** As páginas em que se procura o DOI (a primeira e, se faltar, a segunda). */
export const PAGINAS_DO_DOI = 2;
/** As páginas em que se procura o ISBN. */
export const PAGINAS_DO_ISBN = 6;

export type IdentificadorNoPdf = { tipo: "doi"; doi: string; onde: "dados" | "texto" } | { tipo: "isbn"; isbn: string };

export interface LeituraDoPdf {
  nome: string;
  /** O que o PDF tem para buscar a obra, ou nada. */
  identificador?: IdentificadorNoPdf;
  /** O palpite para a busca por título: o título dos dados do PDF ou a linha de letra maior da primeira página. */
  titulo?: string;
  /** O texto da primeira página, para conferir o título da obra que o Crossref devolver (vazio se for só imagem). */
  primeiraPagina: string;
  /** O PDF não tem texto nas páginas lidas (é uma imagem escaneada). */
  semTexto: boolean;
}

export type DesfechoDaLeitura = { tipo: "lido"; leitura: LeituraDoPdf } | { tipo: "erro"; erro: ErroDoPdf };

/** Os DOIs que os dados do PDF guardam: as marcas do XMP primeiro (prism:doi, pdfx:doi, dc:identifier), depois os outros textos. */
export function doisNosDados(dados: { textos: readonly string[]; xmp: string }): string[] {
  const dasMarcas = [...dados.xmp.matchAll(/<(?:prism:doi|pdfx:doi|dc:identifier|prism:url|prism:id)[^>]*>([^<]+)</gi)].flatMap((m) => doisNoTexto(m[1]));
  const dosOutros = [...dados.textos, dados.xmp].flatMap(doisNoTexto);
  return [...new Set([...dasMarcas, ...dosOutros])];
}

/** Lê o PDF e diz o que achou para buscar a obra. Nunca lança erro. */
export async function lerObraDoPdf(nome: string, bytes: Uint8Array, carregar?: CarregarPdfjs): Promise<DesfechoDaLeitura> {
  const aberto = await abrirPdf(nome, bytes, carregar);
  if ("erro" in aberto) return { tipo: "erro", erro: aberto.erro };
  try {
    const textos: string[] = [];
    let linhaMaior: string | undefined;
    let identificador: IdentificadorNoPdf | undefined;

    const doDosDados = doisNosDados(aberto.dados)[0];
    if (doDosDados) identificador = { tipo: "doi", doi: doDosDados, onde: "dados" };

    /** Lê a página n e põe o texto dela na lista; falso se ela não abriu. */
    const ler = async (n: number) => {
      try {
        const pagina = await aberto.lerPagina(n);
        textos.push(pagina.texto);
        if (n === 1) linhaMaior = pagina.linhaMaior;
        return true;
      } catch {
        return false;
      }
    };

    // As duas primeiras páginas: a primeira sempre (o título e a conferência precisam dela); a segunda só sem DOI.
    if (!(await ler(1))) return { tipo: "erro", erro: { motivo: "estragado", mensagem: MENSAGENS_DO_PDF.estragado(nome) } };
    if (!identificador) {
      const doi = doisNoTexto(textos[0])[0];
      if (doi) identificador = { tipo: "doi", doi, onde: "texto" };
    }
    if (!identificador && aberto.paginas >= 2 && (await ler(2))) {
      const doi = doisNoTexto(textos[1])[0];
      if (doi) identificador = { tipo: "doi", doi, onde: "texto" };
    }
    // Sem DOI nas duas primeiras: o ISBN delas e, se nelas não houver, o das páginas até a sexta.
    for (let n = 1; !identificador && n <= Math.min(aberto.paginas, PAGINAS_DO_ISBN); n++) {
      if (textos.length < n && !(await ler(n))) break;
      const isbn = isbnsNoTexto(textos[n - 1])[0];
      if (isbn) identificador = { tipo: "isbn", isbn };
    }

    return {
      tipo: "lido",
      leitura: {
        nome,
        identificador,
        titulo: tituloDosDados(aberto.dados.titulo, nome) ?? linhaMaior,
        primeiraPagina: textos[0] ?? "",
        semTexto: textos.every((t) => !t.trim()),
      },
    };
  } finally {
    await aberto.fechar().catch(() => {});
  }
}
