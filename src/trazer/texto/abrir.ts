// Abrir um arquivo como trabalho novo (16a): a lista dos formatos que o Apud abre e a peça de cada um.
//
// "Novo trabalho a partir de um arquivo", no Painel: a pessoa escolhe o arquivo e o modelo, e o Apud
// cria um .apud novo. O arquivo original só é lido, nunca alterado. Entram o .html (o mesmo caminho do
// colar) e o .txt (16a) e o .docx (16b); o Markdown (16c) e o .odt entram depois, cada um como mais uma
// linha de FORMATOS_PARA_ABRIR. A janela de escolher o arquivo mostra só os que estão na lista.
// A peça do .docx só é carregada quando a pessoa abre um .docx.

import type { DocumentoDeFora } from "./forma";
import { lerHtml } from "./html";
import { lerTxt, textoDosBytes } from "./txt";
import { traduzir, type OpcoesDoTradutor, type TextoTrazido } from "./tradutor";

export interface FormatoParaAbrir {
  /** Como a tela chama o formato. */
  nome: string;
  /** As extensões, com o ponto e em minúsculas. */
  extensoes: readonly string[];
  /** Lê os bytes do arquivo e entrega a forma comum; `titulo` é o título que o arquivo declara, se declarar. */
  ler: (bytes: Uint8Array) => Promise<{ documento: DocumentoDeFora; titulo?: string }> | { documento: DocumentoDeFora; titulo?: string };
}

export const FORMATOS_PARA_ABRIR: readonly FormatoParaAbrir[] = [
  {
    nome: "Documento do Word",
    extensoes: [".docx"],
    ler: async (bytes) => (await import("./docx")).lerDocx(bytes),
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
];

/** O que a janela "Abrir" aceita (as extensões, separadas por vírgula). */
export const EXTENSOES_PARA_ABRIR = FORMATOS_PARA_ABRIR.flatMap((f) => f.extensoes).join(",");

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

/** Lê e traduz um arquivo. Devolve o motivo, em português, quando ele não serve. */
export async function abrirArquivo(nome: string, bytes: Uint8Array, opcoes: OpcoesDoTradutor = {}): Promise<ArquivoAberto | { erro: string }> {
  const formato = formatoParaAbrir(nome);
  if (!formato) return { erro: `O Apud ainda não abre “${nome}”. Escolha um arquivo ${listaComOu(FORMATOS_PARA_ABRIR.map((f) => f.extensoes[0]))}.` };
  if (!bytes.length) return { erro: `“${nome}” está vazio.` };
  let lido: Awaited<ReturnType<FormatoParaAbrir["ler"]>>;
  try {
    lido = await formato.ler(bytes);
  } catch (e) {
    // O arquivo que não é do formato que o nome diz (estragado, com senha): o motivo, em português.
    if (e instanceof Error && e.name === "DocxQueNaoAbre") return { erro: `“${nome}” ${e.message}.` };
    throw e;
  }
  const { documento, titulo } = lido;
  const trazido = await traduzir(documento, opcoes);
  if (!trazido.blocos.length) return { erro: `Não achei texto em “${nome}”.` };
  return { nome, trazido, titulo: (titulo && titulo.trim()) || tituloDoNome(nome) };
}

/** ".docx, .html ou .txt". */
const listaComOu = (itens: string[]) => (itens.length < 2 ? itens.join("") : `${itens.slice(0, -1).join(", ")} ou ${itens[itens.length - 1]}`);

/** "TCC_final-v2.txt" → "TCC final v2". */
export function tituloDoNome(nome: string): string {
  const semPasta = nome.split(/[\\/]/).pop() ?? nome;
  return semPasta.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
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
