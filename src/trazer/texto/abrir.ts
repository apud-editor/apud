// Abrir um arquivo como trabalho novo (16a): a lista dos formatos que o Apud abre e a peça de cada um.
//
// "Novo trabalho a partir de um arquivo", no Painel: a pessoa escolhe o arquivo e o modelo, e o Apud
// cria um .apud novo. O arquivo original só é lido, nunca alterado. Na 16a entraram o .html (o mesmo
// caminho do colar) e o .txt; na 16c, o Markdown (.md) e o .zip com um Markdown dentro (o que o Apud e o
// Notion exportam); na 16b, o .docx; na 16e, o .odt (LibreOffice).
// A janela de escolher o arquivo mostra só os que estão na lista.

import type { ArquivoDeApoio } from "./apoio";
import type { DocumentoDeFora } from "./forma";
import { lerHtml } from "./html";
import { lerTxt, textoDosBytes } from "./txt";
import { traduzir, type OpcoesDoTradutor, type TextoTrazido } from "./tradutor";
import { aplicarSugestoes, reconhecer, type SugestaoDaConferencia } from "./reconhecer";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";

/** O que a leitura de um arquivo pode precisar além dos bytes dele (16c). */
export interface ContextoDaLeitura {
  /** O nome do arquivo (com a pasta, quando veio de um pacote). */
  nome: string;
  /** Os arquivos que vieram junto: as imagens de um Markdown e o .bib. */
  apoio: readonly ArquivoDeApoio[];
}

export interface LeituraDoArquivo {
  documento: DocumentoDeFora;
  /** O título que o arquivo declara, se declarar. */
  titulo?: string;
  /** O autor que o arquivo declara, se declarar (as propriedades do .docx e do .odt). */
  autores?: string[];
}

export interface FormatoParaAbrir {
  /** Como a tela chama o formato. */
  nome: string;
  /** As extensões, com o ponto e em minúsculas. */
  extensoes: readonly string[];
  /** Lê os bytes do arquivo e entrega a forma comum; `titulo` é o título que o arquivo declara, se declarar. Devolve o motivo quando o arquivo não serve. */
  ler: (bytes: Uint8Array, contexto: ContextoDaLeitura) => Promise<LeituraDoArquivo | { erro: string }> | LeituraDoArquivo | { erro: string };
}

export const FORMATOS_PARA_ABRIR: readonly FormatoParaAbrir[] = [
  {
    nome: "Documento do Word",
    extensoes: [".docx"],
    // A peça do .docx só é carregada quando a pessoa abre um.
    ler: async (bytes, contexto) => {
      const { lerDocx } = await import("./docx");
      try {
        return lerDocx(bytes);
      } catch (e) {
        // O arquivo que não é do formato que o nome diz (estragado, com senha): o motivo, em português.
        if (e instanceof Error && e.name === "DocxQueNaoAbre") return { erro: `“${contexto.nome}” ${e.message}.` };
        throw e;
      }
    },
  },
  {
    nome: "Documento do LibreOffice",
    extensoes: [".odt"],
    // A peça do .odt só é carregada quando a pessoa abre um.
    ler: async (bytes, contexto) => {
      const { lerOdt } = await import("./odt");
      try {
        return lerOdt(bytes);
      } catch (e) {
        // O arquivo que não é do formato que o nome diz (estragado, com senha, de outro programa): o motivo, em português.
        if (e instanceof Error && e.name === "OdtQueNaoAbre") return { erro: `“${contexto.nome}” ${e.message}.` };
        throw e;
      }
    },
  },
  {
    nome: "Página da web",
    extensoes: [".html", ".htm"],
    ler: (bytes) => {
      const html = textoDoHtml(bytes);
      const titulo = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
      return { documento: lerHtml(html, { arquivo: true }), ...(titulo ? { titulo: textoDoTitulo(titulo) } : {}) };
    },
  },
  { nome: "Texto simples", extensoes: [".txt"], ler: (bytes) => ({ documento: lerTxt(textoDosBytes(bytes)) }) },
  {
    nome: "Markdown",
    extensoes: [".md", ".markdown", ".mdown", ".mkd"],
    // A leitura do Markdown (a micromark, a js-yaml, a citation-js do .bib) só é carregada quando a pessoa traz um.
    ler: async (bytes, contexto) => (await import("./markdown")).lerMarkdown(textoDosBytes(bytes), contexto),
  },
  {
    nome: "Pacote com Markdown",
    extensoes: [".zip"],
    ler: async (bytes, contexto) => {
      const pacote = (await import("./pacote")).lerPacote(bytes, contexto.nome);
      if ("erro" in pacote) return pacote;
      const lido = await (await import("./markdown")).lerMarkdown(textoDosBytes(pacote.texto.bytes), { nome: pacote.texto.caminho, apoio: [...pacote.apoio, ...contexto.apoio] });
      lido.documento.avisos.unshift(...pacote.avisos);
      // Sem título declarado, o do trabalho é o nome do .md de dentro (o do pacote costuma ser "Export-…").
      return { ...lido, titulo: lido.titulo ?? tituloDoNome(pacote.texto.caminho) };
    },
  },
];

/** O que a janela "Abrir" aceita (as extensões, separadas por vírgula). */
export const EXTENSOES_PARA_ABRIR = FORMATOS_PARA_ABRIR.flatMap((f) => f.extensoes).join(",");

/** O que vai junto com o texto na mesma escolha: as imagens de um Markdown (também em PDF, R27e-2) e o .bib das citações (16c). */
export const EXTENSOES_DE_APOIO = ".bib,.png,.jpg,.jpeg,.gif,.webp,.svg,.pdf";

/** O que a janela "Abrir" aceita quando a pessoa pode escolher o texto e o que vai com ele. */
export const EXTENSOES_DA_ESCOLHA = `${EXTENSOES_PARA_ABRIR},${EXTENSOES_DE_APOIO}`;

/** O título da janela do sistema de "A partir de um arquivo…" (o Rust a abre; R2d-2, M-6). */
export const TITULO_DA_JANELA_DE_ABRIR = "A partir de um arquivo";

/** O nome do filtro dessa janela: os formatos que o Apud abre (a primeira extensão de cada um) e o que vai com o texto. */
export const FILTRO_DA_ESCOLHA_DE_TEXTO = `Textos (${FORMATOS_PARA_ABRIR.map((f) => f.extensoes[0]).join(", ")}), imagens e .bib`;

/**
 * Da escolha de vários arquivos, o texto principal (o único de um formato que o Apud abre) e o resto, que é apoio.
 * Devolve o motivo, em português, quando a escolha não serve: sem texto, ou com mais de um.
 */
export function separarAEscolha<T extends { name: string }>(arquivos: readonly T[]): { principal: T; apoio: T[] } | { erro: string } {
  const textos = arquivos.filter((a) => formatoParaAbrir(a.name));
  if (!textos.length && arquivos.length && arquivos.every((a) => /\.pdf$/i.test(a.name.trim()))) return { erro: `O programa não importa PDF. Escolha um arquivo ${extensoesPorExtenso()}.` };
  if (!textos.length) return { erro: `Escolha também o texto (um arquivo ${extensoesPorExtenso()}).` };
  if (textos.length > 1) return { erro: "Escolha um texto de cada vez. Com ele, só as imagens e o .bib." };
  return { principal: textos[0], apoio: arquivos.filter((a) => a !== textos[0]) };
}

/** As extensões que o Apud abre, para a frase ("…, .txt, .md ou .zip"). */
function extensoesPorExtenso(): string {
  const todas = FORMATOS_PARA_ABRIR.map((f) => f.extensoes[0]);
  return `${todas.slice(0, -1).join(", ")} ou ${todas[todas.length - 1]}`;
}

/** O formato de um arquivo, pelo nome; nulo se o Apud ainda não abre esse tipo. */
export function formatoParaAbrir(nome: string): FormatoParaAbrir | null {
  const extensao = /(\.[^./\\]+)$/.exec(nome.trim())?.[1]?.toLowerCase();
  return (extensao && FORMATOS_PARA_ABRIR.find((f) => f.extensoes.includes(extensao))) || null;
}

/** O arquivo aberto: o texto traduzido e o título sugerido para o trabalho novo. */
export interface ArquivoAberto {
  nome: string;
  trazido: TextoTrazido;
  /** O título que o assistente propõe: o que o arquivo declara ou, sem isso, o nome do arquivo. */
  titulo: string;
}

export interface OpcoesDeAbrir extends OpcoesDoTradutor {
  /** Os arquivos escolhidos junto com o principal, ou a pasta que a pessoa apontou: as imagens de um Markdown e o .bib. */
  apoio?: readonly ArquivoDeApoio[];
  /** As obras da biblioteca da pessoa (16f): a citação escrita à mão que só pode ser de uma delas é sugerida. */
  biblioteca?: readonly ObraDaBiblioteca[];
}

/** Lê e traduz um arquivo. Devolve o motivo, em português, quando ele não serve. */
export async function abrirArquivo(nome: string, bytes: Uint8Array, opcoes: OpcoesDeAbrir = {}): Promise<ArquivoAberto | { erro: string }> {
  const formato = formatoParaAbrir(nome);
  if (!formato) return { erro: `O programa ainda não abre “${nome}”. Escolha um arquivo ${extensoesPorExtenso()}.` };
  if (!bytes.length) return { erro: `“${nome}” está vazio.` };
  const lido = await formato.ler(bytes, { nome, apoio: opcoes.apoio ?? [] });
  if ("erro" in lido) return lido;
  const { documento, titulo, autores } = lido;
  const traduzido = await traduzir(documento, { prepararImagem: opcoes.prepararImagem });
  if (!traduzido.blocos.length) return { erro: `Não achei texto em “${nome}”.` };
  // 16f: o que o arquivo não marcou (o sumário escrito, o resumo com rótulo, os títulos feitos à mão, as citações escritas).
  const trazido = reconhecer(traduzido, { titulo, obras: documento.obras?.map((o) => o.referencia), biblioteca: opcoes.biblioteca });
  // O autor das propriedades do arquivo preenche o assistente; o que o texto diz ("Autora: …") vale mais (R2d-2, M-6).
  if (autores?.length && !trazido.dados?.autores?.length) trazido.dados = { ...trazido.dados, autores };
  return { nome, trazido, titulo: (titulo && titulo.trim()) || tituloDoNome(nome) };
}

/** O arquivo aberto com as sugestões que a pessoa confirmou na conferência (16f). */
export function comAsSugestoes(aberto: ArquivoAberto, escolhidas: readonly SugestaoDaConferencia[]): ArquivoAberto {
  return escolhidas.length ? { ...aberto, trazido: aplicarSugestoes(aberto.trazido, escolhidas) } : aberto;
}

/** "TCC_final-v2.txt" → "TCC final v2". */
export function tituloDoNome(nome: string): string {
  const semPasta = nome.split(/[\\/]/).pop() ?? nome;
  // O Notion acrescenta ao nome do arquivo o código da página ("Meu texto 1a2b3c…", 32 letras e números).
  return semPasta.replace(/\.[^.]+$/, "").replace(/ [0-9a-f]{32}$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

/** O texto do HTML, na codificação que ele declara (o <meta charset>), ou o UTF-8, ou o Windows-1252. */
function textoDoHtml(bytes: Uint8Array): string {
  const comeco = new TextDecoder("latin1").decode(bytes.subarray(0, 2048));
  const declarada = /<meta[^>]+charset=["']?([\w-]+)/i.exec(comeco)?.[1]?.toLowerCase();
  if (declarada && declarada !== "utf-8" && declarada !== "utf8") {
    try {
      return new TextDecoder(declarada).decode(bytes);
    } catch {
      // Uma codificação que o navegador não conhece: segue pelo caminho de sempre.
    }
  }
  return textoDosBytes(bytes);
}

/** O título da página: sem as entidades e os espaços sobrando. */
function textoDoTitulo(html: string): string {
  const div = new DOMParser().parseFromString(`<p>${html}</p>`, "text/html");
  return (div.body.textContent ?? "").replace(/\s+/g, " ").trim();
}
