// O que a pessoa traz por arrastar ou pela janela "Abrir" (parte 5f-5a): um arquivo de obras (CSL-JSON,
// BibTeX ou RIS) ou PDFs de artigos e livros, mas não os dois juntos. Aqui se decide qual dos dois é e se
// lêem os arquivos; o resto é das telas.

import { MENSAGENS_DO_PDF, TAMANHO_MAXIMO_DO_PDF } from "../pdf/leitor";
import { PDFS_DE_UMA_VEZ, type PdfParaLer } from "../pdf/obra-do-pdf";
import { EXTENSOES_PARA_TRAZER, formatoDoArquivo } from "./arquivo";
import { textoDosBytes } from "./texto/txt";

/** O arquivo de obras que a pessoa escolheu: o nome e o texto. */
export interface ArquivoDeObras {
  arquivo: string;
  conteudo: string;
}

/** O que a pessoa trouxe: um arquivo de obras (o texto) ou PDFs (os bytes de cada um). */
export type EscolhaDeObras = { tipo: "arquivo"; arquivo: ArquivoDeObras } | { tipo: "pdfs"; pdfs: PdfParaLer[] };

/** Os tipos de arquivo que a janela "Abrir" mostra para trazer, com o ponto: os de obras e o PDF. */
export const EXTENSOES_DA_ESCOLHA: readonly string[] = [...EXTENSOES_PARA_TRAZER, ".pdf"];

export const ehPdf = (nome: string, tipo = "") => /\.pdf$/i.test(nome.trim()) || tipo === "application/pdf";

export const MENSAGEM_DOS_DOIS_TIPOS = "Traga só PDFs ou só um arquivo de obras (.json, .bib ou .ris): os dois juntos, não.";
export const MENSAGEM_DE_VARIOS_ARQUIVOS = "Traga um arquivo de obras de cada vez. Para vários arquivos, só PDFs.";
export const mensagemDePdfsDemais = (n: number) => `Traga até ${PDFS_DE_UMA_VEZ} PDFs de uma vez (foram ${n}).`;

/** O PDF cujos bytes não vieram (grande demais, ou que não abriu): chega sem bytes e com o motivo. */
const semBytes = (nome: string, erro: string): PdfParaLer => ({ nome, bytes: new Uint8Array(0), erro });

/**
 * Lê o que a pessoa arrastou (ou escolheu no navegador). Lança um Error com a frase em português quando
 * a mistura não serve: PDFs com arquivo de obras, vários arquivos de obras, PDFs demais ou um arquivo que
 * não é de nenhum tipo conhecido. Devolve nulo quando não veio arquivo nenhum.
 */
export async function escolhaDeArquivos(arquivos: readonly File[]): Promise<EscolhaDeObras | null> {
  if (arquivos.length === 0) return null;
  const pdfs = arquivos.filter((a) => ehPdf(a.name, a.type));
  if (pdfs.length > 0) {
    if (pdfs.length !== arquivos.length) throw new Error(MENSAGEM_DOS_DOIS_TIPOS);
    if (pdfs.length > PDFS_DE_UMA_VEZ) throw new Error(mensagemDePdfsDemais(pdfs.length));
    const lidos = await Promise.all(
      pdfs.map(async (a): Promise<PdfParaLer> => {
        if (a.size > TAMANHO_MAXIMO_DO_PDF) return semBytes(a.name, MENSAGENS_DO_PDF["grande-demais"](a.name));
        try {
          return { nome: a.name, bytes: new Uint8Array(await a.arrayBuffer()) };
        } catch {
          return semBytes(a.name, `Não consegui abrir “${a.name}”.`);
        }
      }),
    );
    return { tipo: "pdfs", pdfs: lidos };
  }
  if (arquivos.length > 1) throw new Error(MENSAGEM_DE_VARIOS_ARQUIVOS);
  const [arquivo] = arquivos;
  if (!formatoDoArquivo(arquivo.name)) throw new Error(`“${arquivo.name}” não é um arquivo de obras (.json, .bib ou .ris) nem um PDF.`);
  return { tipo: "arquivo", arquivo: { arquivo: arquivo.name, conteudo: textoDosBytes(new Uint8Array(await arquivo.arrayBuffer())) } };
}

/** Um arquivo do bloco que o programa devolve: o nome, o estado (0 inteiro, 1 grande demais, 2 sem abrir) e os dados. */
interface ArquivoDoBloco {
  nome: string;
  estado: number;
  dados: Uint8Array;
}

/**
 * Desfaz o bloco de bytes que o programa devolve ao escolher (src-tauri/arquivos/src/lib.rs, `empacotar_escolha`):
 * a quantidade (4 bytes), e para cada arquivo o tamanho do nome (4), o nome em UTF-8, o estado (1: 0 inteiro,
 * 1 grande demais, 2 sem abrir), o tamanho dos dados (4) e os dados. Bloco vazio: a pessoa cancelou (nenhum).
 */
function arquivosDoBloco(bloco: ArrayBuffer): ArquivoDoBloco[] {
  if (bloco.byteLength === 0) return [];
  const visao = new DataView(bloco);
  const bytes = new Uint8Array(bloco);
  const utf8 = new TextDecoder("utf-8");
  let p = 0;
  const numero = () => {
    const n = visao.getUint32(p, true);
    p += 4;
    return n;
  };
  const quantos = numero();
  const arquivos: ArquivoDoBloco[] = [];
  for (let i = 0; i < quantos; i++) {
    const tamanhoDoNome = numero();
    const nome = utf8.decode(bytes.subarray(p, p + tamanhoDoNome));
    p += tamanhoDoNome;
    const estado = bytes[p++];
    const tamanhoDosDados = numero();
    arquivos.push({ nome, estado, dados: bytes.slice(p, p + tamanhoDosDados) });
    p += tamanhoDosDados;
  }
  return arquivos;
}

/** O bloco de obras: os PDFs (cada um com o estado) ou o arquivo de obras (o texto). Bloco vazio: a pessoa cancelou (nulo). */
export function desempacotarEscolha(bloco: ArrayBuffer): EscolhaDeObras | null {
  const arquivos = arquivosDoBloco(bloco);
  const utf8 = new TextDecoder("utf-8");
  if (arquivos.length > 0 && arquivos.every((a) => ehPdf(a.nome))) {
    return {
      tipo: "pdfs",
      pdfs: arquivos.map((a) =>
        a.estado === 0 ? { nome: a.nome, bytes: a.dados } : semBytes(a.nome, a.estado === 1 ? MENSAGENS_DO_PDF["grande-demais"](a.nome) : utf8.decode(a.dados)),
      ),
    };
  }
  const [um] = arquivos;
  return um ? { tipo: "arquivo", arquivo: { arquivo: um.nome, conteudo: textoDosBytes(um.dados) } } : null;
}

/**
 * O bloco de "A partir de um arquivo…" (R2d-2, M-6): os arquivos que a pessoa escolheu, como `File` (o que o Painel já recebia do
 * campo de arquivo da página). Nulo se ela cancelou. Um arquivo que o programa não leu (grande demais, não abriu) lança o motivo.
 */
export function desempacotarArquivos(bloco: ArrayBuffer): File[] | null {
  const arquivos = arquivosDoBloco(bloco);
  if (arquivos.length === 0) return null;
  const utf8 = new TextDecoder("utf-8");
  return arquivos.map((a) => {
    if (a.estado === 1) throw new Error(`“${a.nome}” é grande demais para abrir.`);
    if (a.estado !== 0) throw new Error(utf8.decode(a.dados) || `Não consegui abrir “${a.nome}”.`);
    return new File([a.dados as BlobPart], a.nome);
  });
}
