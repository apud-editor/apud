// O campo único "Buscar por DOI, ISBN, endereço ou título" (parte 5f-4c; a varinha do Zotero): o Apud vê o que
// foi colado e escolhe a busca. A rede continua só em rede.ts (`pedirJson`); aqui só se decide.

import type { Referencia } from "../documento/modelo";
import { buscarPorDoi, type Consultador, type DesfechoDaBusca, type OrigemDaBusca, type ViaDoEndereco } from "./buscaDoi";
import { buscarPorIsbn, buscarPorTitulo, MENSAGEM_DO_ISBN_INVALIDO, oQueFoiColado, type Colado, type ObraEncontrada } from "./buscaIsbn";
import type { PedidoDeEndereco, RespostaDaPagina } from "./rede";
import { buscarPorEndereco } from "./buscaPorEndereco";
import type { Data } from "../documento/modelo";
import { igualEntre, jaNaBiblioteca } from "../biblioteca/mesma-obra";
import type { Biblioteca, ObraDaBiblioteca } from "../biblioteca/biblioteca";

export type DesfechoDaBuscaDeObra = DesfechoDaBusca | { tipo: "lista"; obras: ObraEncontrada[] };

export interface OpcoesDaBuscaDeObra {
  /** Quem consulta o Crossref pelo DOI (os testes trocam). */
  consultar?: Consultador;
  /** Quem pede os outros endereços (ISBN e título; os testes trocam). */
  pedir?: PedidoDeEndereco;
  sorteio?: () => number;
  /** Quem lê a página de um endereço colado (5f-5b; os testes trocam). */
  lerPagina?: (endereco: string, sinal: AbortSignal) => Promise<RespostaDaPagina>;
  /** A data de hoje, para a data de acesso de uma obra achada por um endereço (os testes trocam). */
  hoje?: () => Data;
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
export function identificadorNoTexto(texto: string): IdentificadorColado | null {
  const c = oQueFoiColado(texto);
  if (c.tipo === "doi" || c.tipo === "endereco") return c;
  if (c.tipo === "isbn" && PARECE_ISBN.test(texto)) return c;
  return null;
}

/** O que o "@" cadastra e cita: um DOI, um ISBN ou o endereço de uma página (5f-4c, 5f-5b). */
export type IdentificadorColado = Extract<Colado, { tipo: "doi" | "isbn" | "endereco" }>;

/** A busca do campo único: DOI, ISBN, endereço ou título. */
export async function buscarObra(entrada: string, referencias: readonly Referencia[], sinal: AbortSignal, opcoes: OpcoesDaBuscaDeObra = {}): Promise<DesfechoDaBuscaDeObra> {
  const colado = oQueFoiColado(entrada);
  if (colado.tipo === "doi") return buscarPorDoi(entrada, referencias, sinal, opcoes.consultar, opcoes.sorteio);
  if (colado.tipo === "isbn") return buscarPorIsbn(entrada, referencias, sinal, opcoes.pedir, opcoes.sorteio);
  if (colado.tipo === "endereco") return buscarPorEndereco(colado.endereco, referencias, sinal, { lerPagina: opcoes.lerPagina, consultar: opcoes.consultar, pedir: opcoes.pedir, sorteio: opcoes.sorteio, hoje: opcoes.hoje });
  // Um ISBN com um número errado não passa na conferência do dígito: não vira busca por título (traria lixo).
  if (pareceIsbnComErro(entrada)) return { tipo: "erro", mensagem: MENSAGEM_DO_ISBN_INVALIDO };
  return buscarPorTitulo(entrada, referencias, sinal, opcoes.pedir, opcoes.sorteio, opcoes.email);
}

/** O título do formulário aberto pela busca: diz o que a pessoa colou e de onde veio. */
export const TITULO_DA_CONFERENCIA = { doi: "Conferir a obra do DOI", isbn: "Conferir o livro do ISBN", titulo: "Conferir a obra encontrada", pagina: "Conferir a obra da página" } as const;

/** O título do formulário aberto por um PDF (5f-5a): o DOI ou o ISBN veio dele. */
export const TITULO_DA_CONFERENCIA_DO_PDF = "Conferir a obra do PDF";

/** De onde veio a busca de um PDF: o nome do arquivo e o que se achou nele (o título escolhido na lista não conta: a pessoa o escolheu). */
export interface PdfDaBusca {
  nome: string;
  busca: "doi" | "isbn" | "titulo" | "pagina";
}

/** O título do formulário de uma obra buscada: o do PDF, se foi um DOI ou ISBN achado nele; senão, o de cada busca. */
export const tituloDaConferencia = (busca: "doi" | "isbn" | "titulo" | "pagina", doPdf?: string, doEndereco?: boolean): string =>
  doEndereco ? TITULO_DA_CONFERENCIA.pagina : doPdf && busca !== "titulo" && busca !== "pagina" ? TITULO_DA_CONFERENCIA_DO_PDF : TITULO_DA_CONFERENCIA[busca];

/** O que o formulário diz sobre a origem dos dados ("Estes dados vieram da BrasilAPI…", e, de um PDF, "…pelo DOI achado no PDF"). */
export const deOndeVieram = (servico: OrigemDaBusca, pdf?: PdfDaBusca, doEndereco?: ViaDoEndereco): string => {
  // Pelo endereço (5f-5b): da própria página, ou do serviço pelo DOI ou ISBN que a página traz.
  if (servico === "página") return "Estes dados vieram da própria página.";
  const de = `${servico === "Crossref" ? "do" : "da"} ${servico}`;
  if (doEndereco && doEndereco !== "pagina") return `Estes dados vieram ${de}, pelo ${doEndereco === "doi" ? "DOI" : "ISBN"} da página.`;
  return pdf && pdf.busca !== "titulo" ? `Estes dados vieram ${de}, pelo ${pdf.busca === "doi" ? "DOI" : "ISBN"} achado no PDF “${pdf.nome}”.` : `Estes dados vieram ${de}.`;
};

/** `botao`: o nome do botão que salva, como está escrito no lugar em que a frase aparece (R18a). */
export function fraseDaOrigem(servico: OrigemDaBusca, pdf?: PdfDaBusca, doEndereco?: ViaDoEndereco, botao = "Salvar"): string {
  return `${deOndeVieram(servico, pdf, doEndereco)} Confira cada campo e corrija o que precisar: a obra só é salva quando você clicar em “${botao}”. O que não veio ficou em branco.`;
}

// ---------------------------------------------------------------------------
// Colar um DOI ou ISBN no "@" (decisão 32): onde está a obra?

export type ResolvidoDoColado =
  /** O trabalho já tem a obra: cita-se a que existe, sem buscar e sem duplicar. */
  | { tipo: "no-trabalho"; obra: Referencia }
  /** Só a biblioteca tem: entra no trabalho (como "Usar neste trabalho") e é citada. */
  | { tipo: "na-biblioteca"; obra: ObraDaBiblioteca }
  /** Veio de fora: a janelinha mostra a referência pronta, e a pessoa decide. Nada foi salvo. */
  | { tipo: "achou"; referencia: Referencia; avisos: string[]; origem: OrigemDaBusca; via?: ViaDoEndereco }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "cancelada" };

/** Uma obra só com o identificador, para a regra de repetida comparar (DOI, ISBN ou endereço; o título vazio não conta). */
const soComOIdentificador = (c: IdentificadorColado): Referencia =>
  ({ id: "procurada", tipo: c.tipo === "endereco" ? "site" : "livro", autores: [], titulo: "", ...(c.tipo === "doi" ? { doi: c.doi } : c.tipo === "isbn" ? { isbn: c.isbn } : { url: c.endereco }) }) as Referencia;

/**
 * Onde está a obra do DOI ou ISBN colado: no trabalho, na biblioteca (as duas sem internet) ou
 * só fora, que se busca. A regra de repetida é a de sempre (DOI, ISBN, ou título, autor e ano).
 */
export async function resolverIdentificador(
  colado: IdentificadorColado,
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

  const d = await buscarObra(colado.tipo === "doi" ? colado.doi : colado.tipo === "isbn" ? colado.isbn : colado.endereco, trabalho, sinal, opcoes);
  switch (d.tipo) {
    case "repetida":
      return { tipo: "no-trabalho", obra: d.existente };
    case "achou": {
      // Achada com dados que a biblioteca já tem (o mesmo título, autor e ano): usa a que existe.
      const igual = biblioteca ? jaNaBiblioteca(biblioteca, d.referencia) : undefined;
      return igual ? { tipo: "na-biblioteca", obra: igual } : { tipo: "achou", referencia: d.referencia, avisos: d.avisos, origem: d.origem, ...(d.via ? { via: d.via } : {}) };
    }
    case "erro":
      return { tipo: "erro", mensagem: d.mensagem };
    case "cancelada":
      return { tipo: "cancelada" };
    case "lista":
      return { tipo: "erro", mensagem: "Não achei uma obra só para este identificador. Use “Cadastrar uma obra…”." };
  }
}
