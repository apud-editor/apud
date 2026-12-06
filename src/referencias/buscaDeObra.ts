// O campo único "Buscar por DOI, ISBN ou título" (parte 5f-4c; a varinha do Zotero): o Apud vê o que
// foi colado e escolhe a busca. A rede continua só em rede.ts (`pedirJson`); aqui só se decide.

import type { Referencia } from "../documento/modelo";
import { buscarPorDoi, type Consultador, type DesfechoDaBusca, type OrigemDaBusca } from "./buscaDoi";
import { buscarPorIsbn, buscarPorTitulo, MENSAGEM_DO_ISBN_INVALIDO, oQueFoiColado, type Colado, type ObraEncontrada } from "./buscaIsbn";
import type { PedidoDeEndereco } from "./rede";
import { igualEntre, jaNaBiblioteca } from "../trazer/biblioteca";
import type { Biblioteca, ObraDaBiblioteca } from "../biblioteca/biblioteca";

export type DesfechoDaBuscaDeObra = DesfechoDaBusca | { tipo: "lista"; obras: ObraEncontrada[] };

export interface OpcoesDaBuscaDeObra {
  /** Quem consulta o Crossref pelo DOI (os testes trocam). */
  consultar?: Consultador;
  /** Quem pede os outros endereços (ISBN e título; os testes trocam). */
  pedir?: PedidoDeEndereco;
  sorteio?: () => number;
  /** O e-mail de contato do Crossref na busca por título (sem ele, o guardado neste computador). */
  email?: string;
}

/** Só números, hífens, espaços, um X e o "ISBN" do começo, com números demais para ser outra coisa: um ISBN com erro. */
const PARECE_ISBN = /^\s*(?:isbn(?:-1[03])?[\s:]*)?[\dXx\s-]+$/i;

/** O texto parece um ISBN (8 números ou mais) e não confere: não vira uma busca por título. */
export function pareceIsbnComErro(texto: string): boolean {
  return PARECE_ISBN.test(texto) && (texto.match(/\d/g) ?? []).length >= 8;
}

/**
 * O texto inteiro é um DOI ou um ISBN que confere? (O "@" só cadastra assim; um título é só a busca
 * entre as obras que já existem.) "ISBN 978-85-359-1484-9" vale; "silva 9788535914849", não.
 */
export function identificadorNoTexto(texto: string): Extract<Colado, { tipo: "doi" | "isbn" }> | null {
  const c = oQueFoiColado(texto);
  if (c.tipo === "doi") return c;
  if (c.tipo === "isbn" && PARECE_ISBN.test(texto)) return c;
  return null;
}

/** A busca do campo único: DOI, ISBN ou título. */
export async function buscarObra(entrada: string, referencias: readonly Referencia[], sinal: AbortSignal, opcoes: OpcoesDaBuscaDeObra = {}): Promise<DesfechoDaBuscaDeObra> {
  const colado = oQueFoiColado(entrada);
  if (colado.tipo === "doi") return buscarPorDoi(entrada, referencias, sinal, opcoes.consultar, opcoes.sorteio);
  if (colado.tipo === "isbn") return buscarPorIsbn(entrada, referencias, sinal, opcoes.pedir, opcoes.sorteio);
  // Um ISBN com um número errado não passa na conferência do dígito: não vira busca por título (traria lixo).
  if (pareceIsbnComErro(entrada)) return { tipo: "erro", mensagem: MENSAGEM_DO_ISBN_INVALIDO };
  return buscarPorTitulo(entrada, referencias, sinal, opcoes.pedir, opcoes.sorteio, opcoes.email);
}

/** O título do formulário aberto pela busca: diz o que a pessoa colou e de onde veio. */
export const TITULO_DA_CONFERENCIA = { doi: "Conferir a fonte do DOI", isbn: "Conferir o livro do ISBN", titulo: "Conferir a obra encontrada" } as const;

/** O título do formulário aberto por um PDF (5f-5a): o DOI ou o ISBN veio dele. */
export const TITULO_DA_CONFERENCIA_DO_PDF = "Conferir a obra do PDF";

/** De onde veio a busca de um PDF: o nome do arquivo e o que se achou nele (o título escolhido na lista não conta: a pessoa o escolheu). */
export interface PdfDaBusca {
  nome: string;
  busca: "doi" | "isbn" | "titulo";
}

/** O título do formulário de uma obra buscada: o do PDF, se foi um DOI ou ISBN achado nele; senão, o de cada busca. */
export const tituloDaConferencia = (busca: "doi" | "isbn" | "titulo", doPdf?: string): string => (doPdf && busca !== "titulo" ? TITULO_DA_CONFERENCIA_DO_PDF : TITULO_DA_CONFERENCIA[busca]);

/** O que o formulário diz sobre a origem dos dados ("Estes dados vieram da BrasilAPI…", e, de um PDF, "…pelo DOI achado no PDF"). */
export const deOndeVieram = (servico: OrigemDaBusca, pdf?: PdfDaBusca): string => {
  const de = `${servico === "Crossref" ? "do" : "da"} ${servico}`;
  return pdf && pdf.busca !== "titulo" ? `Estes dados vieram ${de}, pelo ${pdf.busca === "doi" ? "DOI" : "ISBN"} achado no PDF “${pdf.nome}”.` : `Estes dados vieram ${de}.`;
};

export function fraseDaOrigem(servico: OrigemDaBusca, pdf?: PdfDaBusca): string {
  return `${deOndeVieram(servico, pdf)} Confira cada campo e corrija o que precisar: a fonte só é salva quando você clicar em “Salvar fonte”. O que não veio ficou em branco.`;
}

// ---------------------------------------------------------------------------
// Colar um DOI ou ISBN no "@" (decisão 32): onde está a obra?

export type ResolvidoDoColado =
  /** O trabalho já tem a obra: cita-se a que existe, sem buscar e sem duplicar. */
  | { tipo: "no-trabalho"; obra: Referencia }
  /** Só a biblioteca tem: entra no trabalho (como "Usar neste trabalho") e é citada. */
  | { tipo: "na-biblioteca"; obra: ObraDaBiblioteca }
  /** Veio de fora: a janelinha mostra a referência pronta, e a pessoa decide. Nada foi salvo. */
  | { tipo: "achou"; referencia: Referencia; avisos: string[]; origem: OrigemDaBusca }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "cancelada" };

/** Uma obra só com o identificador, para a regra de repetida comparar (DOI ou ISBN; o título vazio não conta). */
const soComOIdentificador = (c: Extract<Colado, { tipo: "doi" | "isbn" }>): Referencia =>
  ({ id: "procurada", tipo: "livro", autores: [], titulo: "", ...(c.tipo === "doi" ? { doi: c.doi } : { isbn: c.isbn }) }) as Referencia;

/**
 * Onde está a obra do DOI ou ISBN colado: no trabalho, na biblioteca (as duas sem internet) ou
 * só fora, que se busca. A regra de repetida é a de sempre (DOI, ISBN, ou título, autor e ano).
 */
export async function resolverIdentificador(
  colado: Extract<Colado, { tipo: "doi" | "isbn" }>,
  trabalho: readonly Referencia[],
  biblioteca: Biblioteca | null,
  sinal: AbortSignal,
  opcoes: OpcoesDaBuscaDeObra = {},
): Promise<ResolvidoDoColado> {
  const procurada = soComOIdentificador(colado);
  const noTrabalho = igualEntre(trabalho, procurada);
  if (noTrabalho) return { tipo: "no-trabalho", obra: noTrabalho };
  const daBiblioteca = biblioteca ? jaNaBiblioteca(biblioteca, procurada) : undefined;
  if (daBiblioteca) return { tipo: "na-biblioteca", obra: daBiblioteca };

  const d = await buscarObra(colado.tipo === "doi" ? colado.doi : colado.isbn, trabalho, sinal, opcoes);
  switch (d.tipo) {
    case "repetida":
      return { tipo: "no-trabalho", obra: d.existente };
    case "achou": {
      // Achada com dados que a biblioteca já tem (o mesmo título, autor e ano): usa a que existe.
      const igual = biblioteca ? jaNaBiblioteca(biblioteca, d.referencia) : undefined;
      return igual ? { tipo: "na-biblioteca", obra: igual } : { tipo: "achou", referencia: d.referencia, avisos: d.avisos, origem: d.origem };
    }
    case "erro":
      return { tipo: "erro", mensagem: d.mensagem };
    case "cancelada":
      return { tipo: "cancelada" };
    case "lista":
      return { tipo: "erro", mensagem: "Não achei uma obra só para este identificador. Use “Cadastrar uma referência…”." };
  }
}
