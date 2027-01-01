// Imagens das figuras no editor: escolher o arquivo, descobrir o formato,
// reduzir foto grande ao tamanho de impressão e guardar com um código feito do
// conteúdo. As partes de decisão são funções puras (testadas); só ler e
// reduzir de verdade usam o navegador.

import { FORMATOS_DE_IMAGEM, type FormatoDeImagem, type Imagem } from "../documento/modelo";
import { pareceUmPdf, tamanhoDaPrimeiraPagina } from "./pdf";
import type { CarregarPdfjs } from "../pdf/leitor";
import { paraBase64 } from "../conversor/elementos";

/** Largura útil do texto em A4 (21 cm menos as margens de 3 e 2 cm) a 300 pontos por polegada. */
export const LARGURA_DE_IMPRESSAO_PX = 1890;
/** Altura útil, com folga: uma figura não passa de uma página. */
export const ALTURA_DE_IMPRESSAO_PX = 2600;

const POR_TIPO: Record<string, FormatoDeImagem> = {
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/jpg": "jpeg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

const POR_EXTENSAO: Record<string, FormatoDeImagem> = {
  png: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
  gif: "gif",
  webp: "webp",
  svg: "svg",
};

/** O formato do arquivo, pelo tipo que o navegador informa ou, se faltar, pela extensão. Null se o Apud não aceita. */
export function formatoDaImagem(tipo: string, nome: string): FormatoDeImagem | null {
  const porTipo = POR_TIPO[tipo.toLowerCase()];
  if (porTipo) return porTipo;
  const ext = nome.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return (ext && POR_EXTENSAO[ext]) || null;
}

/** O tipo (MIME) de cada formato, para mostrar a imagem no editor. */
export function tipoDoFormato(f: FormatoDeImagem): string {
  return f === "svg" ? "image/svg+xml" : f === "pdf" ? "application/pdf" : `image/${f}`;
}

/** A imagem como endereço que o navegador entende (<img src>). */
export const enderecoDaImagem = (i: Imagem): string => `data:${tipoDoFormato(i.formato)};base64,${i.dados}`;

/**
 * Como ficar no tamanho de impressão: a imagem só diminui, nunca aumenta, e
 * mantém a proporção. Devolve null quando já cabe (nada a fazer).
 */
export function tamanhoParaImpressao(largura: number, altura: number): { largura: number; altura: number } | null {
  if (!(largura > 0) || !(altura > 0)) return null;
  const escala = Math.min(1, LARGURA_DE_IMPRESSAO_PX / largura, ALTURA_DE_IMPRESSAO_PX / altura);
  if (escala >= 1) return null;
  return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

/** Só imagens que perdem pouco ao serem refeitas: GIF (pode ser animado) e SVG (é desenho, não tem pixels) ficam como estão. */
export const PODE_REDUZIR: readonly FormatoDeImagem[] = ["png", "jpeg", "webp"];

/** Os formatos que a logo aceita: o PDF é das figuras, da ficha catalográfica e das folhas prontas (a logo se mostra com <img>). */
export const TIPOS_ACEITOS = FORMATOS_DE_IMAGEM.filter((f) => f !== "pdf").map((f) => tipoDoFormato(f)).join(",");

/** O que a janela de arquivo da figura (R27e-2) e a da ficha catalográfica mostram: as imagens e o PDF. */
export const TIPOS_DA_FIGURA = `${TIPOS_ACEITOS},application/pdf`;
export const TIPOS_DA_FICHA = TIPOS_DA_FIGURA;

// ---------------------------------------------------------------------------
// Código e base64

// O base64 mora com o deBase64 (conversor/elementos.ts): o worker do Word também o usa (6b-1c).
export { paraBase64 };

/**
 * O código da imagem: os 16 primeiros dígitos do SHA-256 do conteúdo (a mesma imagem, o mesmo código). A página de um PDF entra
 * na conta, menos a primeira: duas figuras com páginas diferentes do mesmo arquivo são duas imagens (R27e-2).
 */
export async function codigoDaImagem(bytes: Uint8Array, pagina = 1): Promise<string> {
  let conta = bytes;
  if (pagina > 1) {
    const daPagina = new TextEncoder().encode(`#page=${pagina}`);
    conta = new Uint8Array(bytes.length + daPagina.length);
    conta.set(bytes);
    conta.set(daPagina, bytes.length);
  }
  const resumo = new Uint8Array(await crypto.subtle.digest("SHA-256", conta as BufferSource));
  return Array.from(resumo, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

/** Monta a imagem do .apud a partir dos bytes já prontos. `pagina`: a de um PDF, quando não é a primeira. */
export async function imagemDosBytes(bytes: Uint8Array, formato: FormatoDeImagem, nome: string, tamanho?: { largura: number; altura: number }, pagina = 1): Promise<Imagem> {
  return {
    id: await codigoDaImagem(bytes, pagina),
    formato,
    ...(pagina > 1 ? { pagina } : {}),
    dados: paraBase64(bytes),
    ...(tamanho ? { largura: tamanho.largura, altura: tamanho.altura } : {}),
    nome,
  };
}

// ---------------------------------------------------------------------------
// Ler o arquivo (navegador)

export class ImagemRecusada extends Error {}

/**
 * Lê o arquivo escolhido: confere o formato, descobre o tamanho e, se a foto
 * for maior que a folha pode mostrar, reduz ao tamanho de impressão. Lança
 * ImagemRecusada com uma frase pronta para mostrar, se não der.
 */
export async function lerImagemDoArquivo(arquivo: File, aceitaPdf = false): Promise<Imagem> {
  const formato = formatoDaImagem(arquivo.type, arquivo.name);
  if (!formato) throw new ImagemRecusada(`Esse arquivo não é uma imagem que o programa aceite. Use ${aceitaPdf ? "PNG, JPEG, GIF, WebP, SVG ou PDF" : "PNG, JPEG, GIF, WebP ou SVG"}.`);
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const tamanho = await medir(bytes, formato).catch(() => null);
  if (!tamanho && formato !== "svg") throw new ImagemRecusada("Não consegui abrir essa imagem. Ela pode estar estragada.");

  if (tamanho && PODE_REDUZIR.includes(formato)) {
    const menor = tamanhoParaImpressao(tamanho.largura, tamanho.altura);
    if (menor) {
      const reduzida = await reduzir(bytes, formato, menor).catch(() => null);
      if (reduzida) return imagemDosBytes(reduzida, formato, arquivo.name, menor);
    }
  }
  return imagemDosBytes(bytes, formato, arquivo.name, tamanho ?? undefined);
}

/** Um PDF maior que isto não entra: o arquivo do trabalho (.apud) guarda tudo dentro dele. A ficha da biblioteca costuma ter poucas dezenas de KB. */
export const LIMITE_DA_FICHA_EM_PDF = 10 * 1024 * 1024;

/** 3n-1b (ideia 2): a capa, a folha de rosto ou a página em branco que a pessoa traz pronta, num PDF ou numa imagem. */
export const lerFolhaProntaDoArquivo = (arquivo: File) => lerFichaDoArquivo(arquivo, true);

/** O arquivo é um PDF, pelo tipo que o navegador informa ou, se faltar, pela extensão. */
export const ehArquivoPdf = (tipo: string, nome: string) => tipo.toLowerCase() === "application/pdf" || /\.pdf$/i.test(nome);

/**
 * Lê o arquivo da ficha catalográfica: uma imagem, como a figura lê, ou um
 * PDF. No PDF, guarda o tamanho da primeira página (em pontos, na largura e
 * na altura), para o PDF do trabalho reconhecer a ficha que já vem numa
 * página A4 inteira. Lança ImagemRecusada com uma frase pronta, se não der.
 */
export async function lerFichaDoArquivo(arquivo: File, folhaPronta = false, carregar?: CarregarPdfjs): Promise<Imagem> {
  if (!ehArquivoPdf(arquivo.type, arquivo.name)) return lerImagemDoArquivo(arquivo);
  if (arquivo.size > LIMITE_DA_FICHA_EM_PDF)
    throw new ImagemRecusada(
      folhaPronta
        ? "Esse PDF é grande demais (mais de 10 MB). Salve só essa folha num PDF à parte."
        : "Esse PDF é grande demais para a ficha (mais de 10 MB). A ficha da biblioteca costuma ser bem menor.",
    );
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!pareceUmPdf(bytes)) throw new ImagemRecusada("Esse arquivo não parece um PDF. Ele pode estar estragado.");
  if (await pedeSenha(arquivo.name, bytes, carregar)) throw new ImagemRecusada("Este PDF pede senha para abrir. Salve uma cópia sem senha e escolha de novo.");
  const tamanho = await tamanhoDaPrimeiraPagina(bytes);
  return imagemDosBytes(bytes, "pdf", arquivo.name, tamanho ?? undefined);
}

/**
 * O PDF pede senha para abrir? O motor não o aceita, e a Prévia parava (R14a). Não vale procurar "/Encrypt": o PDF que só
 * proíbe copiar também o tem, abre sem senha e o motor o aceita. Se o leitor falhar por outra causa, segue como antes.
 * O leitor (e o pdf.js com ele) só é carregado quando chega um PDF.
 */
async function pedeSenha(nome: string, bytes: Uint8Array, carregarLeitor?: CarregarPdfjs): Promise<boolean> {
  try {
    const { abrirPdf } = await import("../pdf/leitor");
    const aberto = await abrirPdf(nome, bytes, carregarLeitor);
    if ("erro" in aberto) return aberto.erro.motivo === "senha";
    await aberto.fechar();
    return false;
  } catch {
    return false;
  }
}

function carregar(bytes: Uint8Array, formato: FormatoDeImagem): Promise<HTMLImageElement> {
  const endereco = URL.createObjectURL(new Blob([bytes as BlobPart], { type: tipoDoFormato(formato) }));
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(endereco);
      ok(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(endereco);
      erro(new Error("imagem ilegível"));
    };
    img.src = endereco;
  });
}

async function medir(bytes: Uint8Array, formato: FormatoDeImagem): Promise<{ largura: number; altura: number } | null> {
  const img = await carregar(bytes, formato);
  // SVG sem tamanho próprio: o navegador devolve 0; nesse caso o tamanho fica desconhecido.
  return img.naturalWidth > 0 && img.naturalHeight > 0 ? { largura: img.naturalWidth, altura: img.naturalHeight } : null;
}

async function reduzir(bytes: Uint8Array, formato: FormatoDeImagem, para: { largura: number; altura: number }): Promise<Uint8Array | null> {
  const img = await carregar(bytes, formato);
  const tela = document.createElement("canvas");
  tela.width = para.largura;
  tela.height = para.altura;
  const contexto = tela.getContext("2d");
  if (!contexto) return null;
  contexto.imageSmoothingQuality = "high";
  contexto.drawImage(img, 0, 0, para.largura, para.altura);
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, tipoDoFormato(formato), 0.9));
  // Só vale se o navegador gravou no mesmo formato e a imagem ficou menor.
  if (!blob || blob.type !== tipoDoFormato(formato) || blob.size >= bytes.length) return null;
  return new Uint8Array(await blob.arrayBuffer());
}

// ---------------------------------------------------------------------------
// A janela de escolher arquivo (navegador)

/**
 * Abre a janela de escolher arquivo e lê o escolhido com `ler`. Null se a
 * pessoa desistiu. `aoEscolher` roda com o arquivo já escolhido, quando a
 * leitura começa: a espera ("Lendo a imagem") só aparece aí (R27o-1). A janela só abre por um clique da pessoa (regra do
 * navegador): chame dentro do clique.
 */
export function escolherArquivo<T>(aceitar: string, ler: (arquivo: File) => Promise<T>, aoEscolher?: () => void): Promise<T | null> {
  return new Promise((resolver, recusar) => {
    const campo = document.createElement("input");
    campo.type = "file";
    campo.accept = aceitar;
    campo.onchange = () => {
      const arquivo = campo.files?.[0];
      if (!arquivo) return resolver(null);
      aoEscolher?.();
      ler(arquivo).then(resolver, recusar);
    };
    campo.oncancel = () => resolver(null);
    campo.click();
  });
}

/** A janela de escolher uma pasta: todos os arquivos dela, com o caminho de cada um em `webkitRelativePath`. Null se a pessoa desistiu. */
export function escolherPasta(): Promise<File[] | null> {
  return new Promise((resolver) => {
    const campo = document.createElement("input");
    campo.type = "file";
    campo.webkitdirectory = true;
    campo.onchange = () => resolver(campo.files?.length ? Array.from(campo.files) : null);
    campo.oncancel = () => resolver(null);
    campo.click();
  });
}

// ---------------------------------------------------------------------------
// As imagens do trabalho, vistas pelo editor

/**
 * Guarda as imagens do trabalho para o editor: a figura pergunta pelo código e
 * o editor entrega o endereço para mostrar. As imagens ficam na tela do
 * trabalho (fora do editor), como as referências.
 */
export class ImagensNoEditor extends EventTarget {
  constructor(
    private lista: () => Imagem[],
    private guardar: (i: Imagem) => void,
  ) {
    super();
  }

  buscar(id: string): Imagem | undefined {
    return id ? this.lista().find((i) => i.id === id) : undefined;
  }

  /** Guarda a imagem (se ainda não estiver) e avisa as figuras. */
  adicionar(i: Imagem) {
    if (!this.buscar(i.id)) this.guardar(i);
    this.dispatchEvent(new Event("mudou"));
  }
}
