// Abrir um PDF e ler o texto das primeiras páginas (parte 5f-5a). O leitor é o pdf.js, da Mozilla
// (Apache-2.0), carregado só quando um PDF chega (import dinâmico, como a citation-js): quem nunca
// arrasta um PDF não paga o peso dele na abertura do programa.
//
// Aqui só se lê: abrir, dados do arquivo (o dicionário de informações e o XMP), o texto de uma página e a
// linha de letra maior dela. O que fazer com isso está em ler-obra.ts, e o que se acha no texto, em achados.ts.

/** O que o Apud usa do pdf.js (a interface mínima, para os testes trocarem). */
export type Pdfjs = typeof import("pdfjs-dist");

export type CarregarPdfjs = () => Promise<Pdfjs>;

let carregando: Promise<Pdfjs> | null = null;

/** Carrega o pdf.js uma vez e aponta o "worker" dele (o trabalho pesado, fora da tela) para o arquivo empacotado. */
export const carregarPdfjs: CarregarPdfjs = () => {
  carregando ??= (async () => {
    const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  })().catch((e) => {
    carregando = null; // tenta de novo na próxima vez
    throw e;
  });
  return carregando;
};

export type MotivoDoErroDoPdf = "nao-e-pdf" | "grande-demais" | "senha" | "estragado";

export interface ErroDoPdf {
  motivo: MotivoDoErroDoPdf;
  /** A frase para a pessoa, já com o nome do arquivo. */
  mensagem: string;
}

/** O maior PDF que o Apud lê: 40 MB (um artigo tem poucos MB; um livro escaneado passa disso, e esse não tem texto para ler). */
export const TAMANHO_MAXIMO_DO_PDF = 40 * 1024 * 1024;

export const MENSAGENS_DO_PDF: Record<MotivoDoErroDoPdf, (nome: string) => string> = {
  "nao-e-pdf": (nome) => `“${nome}” não é um PDF.`,
  "grande-demais": (nome) => `“${nome}” é grande demais para o Apud ler (mais de 40 MB).`,
  senha: (nome) => `“${nome}” está protegido por senha, e o Apud não abre PDF protegido. Tire a senha e tente de novo.`,
  estragado: (nome) => `Não consegui abrir “${nome}”: o arquivo está estragado ou incompleto.`,
};

const erro = (motivo: MotivoDoErroDoPdf, nome: string): { erro: ErroDoPdf } => ({ erro: { motivo, mensagem: MENSAGENS_DO_PDF[motivo](nome) } });

/** Os dados que o PDF guarda sobre si mesmo. */
export interface DadosDoPdf {
  /** O título do dicionário de informações (ou do XMP, se faltar). */
  titulo?: string;
  /** Os textos dos dados onde um DOI pode estar: assunto, palavras-chave, campos extras. */
  textos: string[];
  /** O XMP inteiro, como texto (onde muitas revistas gravam o DOI em prism:doi, pdfx:doi ou dc:identifier). */
  xmp: string;
}

export interface PaginaLida {
  /** O texto da página, uma linha por linha do PDF. */
  texto: string;
  /** A linha (ou as linhas seguidas) de letra maior da página: o palpite para o título. */
  linhaMaior?: string;
}

export interface PdfAberto {
  paginas: number;
  dados: DadosDoPdf;
  /** Lê uma página (a primeira é a 1). */
  lerPagina(n: number): Promise<PaginaLida>;
  fechar(): Promise<void>;
}

/** O PDF começa com "%PDF-" (o PDF aceita até 1024 bytes de lixo antes). */
export function parecePdf(bytes: Uint8Array): boolean {
  const comeco = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return comeco.includes("%PDF-");
}

interface ItemDeTexto {
  str: string;
  height: number;
  hasEOL: boolean;
  transform: number[];
}

/** As linhas de uma página: o texto de cada uma e o maior tamanho de letra nela. */
export function linhasDaPagina(itens: readonly ItemDeTexto[]): { texto: string; tamanho: number }[] {
  const linhas: { texto: string; tamanho: number }[] = [];
  let atual = { texto: "", tamanho: 0, y: NaN };
  const fechar = () => {
    if (atual.texto.trim()) linhas.push({ texto: atual.texto.replace(/\s+/g, " ").trim(), tamanho: atual.tamanho });
    atual = { texto: "", tamanho: 0, y: NaN };
  };
  for (const item of itens) {
    const y = item.transform?.[5] ?? 0;
    // Mudou de altura sem avisar que a linha acabou: é outra linha.
    if (!Number.isNaN(atual.y) && Math.abs(y - atual.y) > Math.max(2, item.height * 0.5) && item.str.trim()) fechar();
    if (item.str.trim()) {
      atual.texto += item.str;
      atual.tamanho = Math.max(atual.tamanho, item.height);
      atual.y = y;
    } else atual.texto += item.str;
    if (item.hasEOL) fechar();
  }
  fechar();
  return linhas;
}

/** Junta as linhas de um título quebrado ("Peda-" e "gogia" voltam a ser "Pedagogia"). */
const juntarLinhas = (linhas: string[]) => linhas.reduce((acc, l) => (/\p{L}-$/u.test(acc) && /^\p{Ll}/u.test(l) ? acc.slice(0, -1) + l : `${acc} ${l}`.trim()), "");

/**
 * A linha de letra maior: a primeira linha com o maior tamanho da página (com letras e ao menos duas
 * palavras) e as seguintes do mesmo tamanho, que são o resto de um título quebrado em linhas.
 */
export function linhaMaiorDaPagina(linhas: readonly { texto: string; tamanho: number }[]): string | undefined {
  const boas = linhas.filter((l) => /\p{L}{3,}/u.test(l.texto) && l.texto.split(" ").length >= 2 && l.texto.length >= 8);
  if (boas.length === 0) return undefined;
  const maior = Math.max(...boas.map((l) => l.tamanho));
  const inicio = linhas.findIndex((l) => boas.includes(l) && l.tamanho >= maior * 0.95);
  const partes: string[] = [];
  for (let i = inicio; i < linhas.length && linhas[i].tamanho >= maior * 0.95 && linhas[i].tamanho <= maior * 1.05; i++) partes.push(linhas[i].texto);
  const titulo = juntarLinhas(partes);
  return titulo.length > 300 ? titulo.slice(0, 300).trim() : titulo;
}

/** O nome do erro que o pdf.js lança, para saber se é senha ou arquivo estragado. */
const nomeDoErro = (e: unknown) => (e && typeof e === "object" && "name" in e ? String((e as { name: unknown }).name) : "");

/** Abre o PDF. Devolve o PDF aberto ou o motivo, em português, de não dar (nunca lança). */
export async function abrirPdf(nome: string, bytes: Uint8Array, carregar: CarregarPdfjs = carregarPdfjs): Promise<PdfAberto | { erro: ErroDoPdf }> {
  if (bytes.length > TAMANHO_MAXIMO_DO_PDF) return erro("grande-demais", nome);
  if (!parecePdf(bytes)) return erro("nao-e-pdf", nome);
  let tarefa: ReturnType<Pdfjs["getDocument"]> | null = null;
  try {
    const pdfjs = await carregar();
    // O pdf.js toma os bytes para si (os passa ao worker): ele recebe uma cópia, e quem chamou continua com os dele.
    tarefa = pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 });
    const pdf = await tarefa.promise;
    const dados = await lerDados(pdf);
    const aberta = tarefa;
    return {
      paginas: pdf.numPages,
      dados,
      lerPagina: async (n) => {
        const pagina = await pdf.getPage(n);
        const conteudo = await pagina.getTextContent();
        const itens = conteudo.items.filter((i): i is typeof i & ItemDeTexto => "str" in i) as ItemDeTexto[];
        const linhas = linhasDaPagina(itens);
        pagina.cleanup();
        return { texto: linhas.map((l) => l.texto).join("\n"), linhaMaior: linhaMaiorDaPagina(linhas) };
      },
      fechar: async () => {
        await aberta.destroy();
      },
    };
  } catch (e) {
    await tarefa?.destroy().catch(() => {});
    if (nomeDoErro(e) === "PasswordException") return erro("senha", nome);
    return erro("estragado", nome);
  }
}

async function lerDados(pdf: Awaited<ReturnType<Pdfjs["getDocument"]>["promise"]>): Promise<DadosDoPdf> {
  let meta: Awaited<ReturnType<typeof pdf.getMetadata>> | null = null;
  try {
    meta = await pdf.getMetadata();
  } catch {
    // Sem dados legíveis: o texto das páginas ainda serve.
  }
  const info = (meta?.info ?? {}) as Record<string, unknown>;
  const textos: string[] = [];
  const juntar = (v: unknown) => typeof v === "string" && v.trim() && textos.push(v.trim());
  for (const [chave, valor] of Object.entries(info)) {
    if (chave === "Custom" && valor && typeof valor === "object") Object.values(valor as Record<string, unknown>).forEach(juntar);
    else if (chave !== "Title") juntar(valor);
  }
  const xmp = typeof meta?.metadata?.getRaw === "function" ? String(meta.metadata.getRaw() ?? "") : "";
  const tituloDoXmp = typeof meta?.metadata?.get === "function" ? meta.metadata.get("dc:title") : undefined;
  const titulo = typeof info.Title === "string" && info.Title.trim() ? info.Title : typeof tituloDoXmp === "string" ? tituloDoXmp : undefined;
  return { titulo, textos, xmp };
}
