// A busca pelo ISBN e a busca por título (parte 5f-2c), no jeito da busca pelo DOI (buscaDoi.ts):
// a rede é uma função à parte que a tela e os testes trocam, e o resto é lógica pura. Nada é salvo
// aqui: a tela abre o formulário preenchido (o ISBN) ou a lista para escolher (o título), e a pessoa
// confere.
//
// O ISBN (escolha do Francisco, 05/12/2026): primeiro a BrasilAPI, que junta a Câmara Brasileira do
// Livro, o Mercado Editorial, a Open Library e o Google Books e devolve a resposta do mais rápido;
// se ela não acha o livro ou não responde, a Open Library.
//
// O título (ideia 33 da decisão 37): o Crossref devolve as obras mais parecidas, e o Apud mostra a
// lista (até 10), nunca a primeira sozinha. A obra que o trabalho já tem (pelo DOI) vem marcada.

import type { Referencia } from "../documento/modelo";
import { converterCrossref } from "./crossref";
import { normalizarDoi } from "./doi";
import { normalizarEndereco } from "./pagina";
import { igualEntre } from "../biblioteca/mesma-obra";
import { lerEmailDeContato } from "./contato";
import { acharPorIsbn, converterBrasilApi, converterOpenLibrary, normalizarIsbn } from "./isbn";
import { pedirJson, type PedidoDeEndereco } from "./rede";
import type { DesfechoDaBusca, OrigemDaBusca } from "./buscaDoi";

// ---------------------------------------------------------------------------
// O que a pessoa colou

/** O que um texto colado é: um DOI, um ISBN que confere, o endereço de uma página (5f-5b), ou outro texto (para buscar pelo título). */
export type Colado = { tipo: "doi"; doi: string } | { tipo: "isbn"; isbn: string } | { tipo: "endereco"; endereco: string } | { tipo: "texto"; texto: string };

export function oQueFoiColado(texto: string): Colado {
  const doi = normalizarDoi(texto);
  if (doi) return { tipo: "doi", doi };
  const isbn = normalizarIsbn(texto);
  if (isbn) return { tipo: "isbn", isbn };
  // O endereço do doi.org já voltou como DOI, acima. Um texto com espaços não é endereço.
  const endereco = normalizarEndereco(texto);
  if (endereco) return { tipo: "endereco", endereco };
  return { tipo: "texto", texto: texto.replace(/\s+/g, " ").trim() };
}

// ---------------------------------------------------------------------------
// O ISBN

export const enderecoDaBrasilApi = (isbn: string) => `https://brasilapi.com.br/api/isbn/v1/${isbn}`;
export const enderecoDaOpenLibrary = (isbn: string) => `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`;

export const MENSAGEM_DO_ISBN_VAZIO = "Cole o ISBN do livro no campo.";
export const MENSAGEM_DO_ISBN_INVALIDO = "Isso não parece um ISBN. Ele tem 10 ou 13 números (o de 13 começa por 978 ou 979), como 978-85-359-1484-9. Confira se nenhum número ficou de fora.";
export const MENSAGEM_DO_ISBN_SEM_INTERNET = "Não consegui falar com a BrasilAPI nem com a Open Library. Confira a conexão com a internet e tente de novo.";
export const MENSAGEM_DO_ISBN_NAO_ACHADO = "Nem a BrasilAPI nem a Open Library conhecem este ISBN. Confira os números ou use “Adicionar à mão”.";

/** O livro achado: se o trabalho já tem a mesma obra (pelo título, autor e ano), é repetida. */
function depoisDeAchar(referencia: Referencia, avisos: string[], origem: OrigemDaBusca, referencias: readonly Referencia[]): DesfechoDaBusca {
  const existente = igualEntre(referencias, referencia);
  return existente ? { tipo: "repetida", existente } : { tipo: "achou", referencia, avisos, origem };
}

/**
 * A busca inteira pelo ISBN. "pedir" é quem fala com a internet (pedirJson na tela; respostas de
 * exemplo nos testes).
 */
export async function buscarPorIsbn(
  entrada: string,
  referencias: readonly Referencia[],
  sinal: AbortSignal,
  pedir: PedidoDeEndereco = (endereco, s) => pedirJson(endereco, s),
  sorteio?: () => number,
): Promise<DesfechoDaBusca> {
  if (!entrada.trim()) return { tipo: "erro", mensagem: MENSAGEM_DO_ISBN_VAZIO };
  const isbn = normalizarIsbn(entrada);
  if (!isbn) return { tipo: "erro", mensagem: MENSAGEM_DO_ISBN_INVALIDO };
  const jaTem = acharPorIsbn(referencias, isbn);
  if (jaTem) return { tipo: "repetida", existente: jaTem };
  const opcoes = { existentes: referencias.map((r) => r.id), sorteio };

  const brasil = await pedir(enderecoDaBrasilApi(isbn), sinal);
  if (sinal.aborted || (!brasil.ok && brasil.erro === "cancelada")) return { tipo: "cancelada" };
  if (brasil.ok) {
    const convertida = converterBrasilApi(brasil.json, isbn, opcoes);
    if (convertida.ok) return depoisDeAchar(convertida.referencia, convertida.avisos, "BrasilAPI", referencias);
  }

  // A reserva: a Open Library, quando a BrasilAPI não achou, não respondeu ou respondeu o que o Apud não entende.
  const aberta = await pedir(enderecoDaOpenLibrary(isbn), sinal);
  if (sinal.aborted || (!aberta.ok && aberta.erro === "cancelada")) return { tipo: "cancelada" };
  if (aberta.ok) {
    const convertida = converterOpenLibrary(aberta.json, isbn, opcoes);
    if (convertida.ok) return depoisDeAchar(convertida.referencia, convertida.avisos, "Open Library", referencias);
  }
  const semInternet = !brasil.ok && brasil.erro === "sem-internet" && !aberta.ok && aberta.erro === "sem-internet";
  return { tipo: "erro", mensagem: semInternet ? MENSAGEM_DO_ISBN_SEM_INTERNET : MENSAGEM_DO_ISBN_NAO_ACHADO };
}

// ---------------------------------------------------------------------------
// O título

/** Quantas obras a lista mostra. */
export const OBRAS_NA_LISTA = 10;

/** O endereço da busca por título no Crossref (o título, os autores e o ano juntos, como a pessoa escreveu). */
export function enderecoDaBuscaPorTitulo(texto: string, email = ""): string {
  const contato = email.trim() ? `&mailto=${encodeURIComponent(email.trim())}` : "";
  return `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(texto)}&rows=${OBRAS_NA_LISTA}${contato}`;
}

export const MENSAGEM_DO_TITULO_CURTO = "Escreva pelo menos uma palavra do título (com três letras ou mais).";
export const MENSAGEM_DO_TITULO_SEM_RESULTADO = "O Crossref não achou nenhuma obra com esse título. Tente outras palavras, o nome de um autor junto, ou “Adicionar à mão”. Para um livro, o ISBN costuma achar melhor.";

const MENSAGENS_DO_CROSSREF: Record<string, string> = {
  "sem-internet": "Não consegui falar com o Crossref. Confira a conexão com a internet e tente de novo.",
  servico: "O Crossref não está respondendo agora. Tente de novo daqui a pouco.",
  demorou: "O Crossref demorou demais para responder. Tente de novo.",
  "fora-do-esperado": "O Crossref respondeu de um jeito que o Apud não entendeu. Tente de novo ou use “Adicionar à mão”.",
  "nao-existe": MENSAGEM_DO_TITULO_SEM_RESULTADO,
};

/** Uma obra da lista: a referência pronta para conferir, os avisos e, se o trabalho já a tem, a obra dele. */
export interface ObraEncontrada {
  referencia: Referencia;
  avisos: string[];
  jaNoTrabalho?: Referencia;
}

export type DesfechoDaBuscaPorTitulo = { tipo: "lista"; obras: ObraEncontrada[] } | { tipo: "erro"; mensagem: string } | { tipo: "cancelada" };

/** A busca por título no Crossref: a lista das obras mais parecidas, para a pessoa escolher. */
export async function buscarPorTitulo(
  entrada: string,
  referencias: readonly Referencia[],
  sinal: AbortSignal,
  pedir: PedidoDeEndereco = (endereco, s) => pedirJson(endereco, s),
  sorteio?: () => number,
  email: string = lerEmailDeContato(),
): Promise<DesfechoDaBuscaPorTitulo> {
  const texto = entrada.replace(/\s+/g, " ").trim();
  if (!/\p{L}{3}/u.test(texto)) return { tipo: "erro", mensagem: MENSAGEM_DO_TITULO_CURTO };
  const resposta = await pedir(enderecoDaBuscaPorTitulo(texto, email), sinal);
  if (sinal.aborted || (!resposta.ok && resposta.erro === "cancelada")) return { tipo: "cancelada" };
  if (!resposta.ok) return { tipo: "erro", mensagem: MENSAGENS_DO_CROSSREF[resposta.erro] };
  const json = resposta.json as { message?: { items?: unknown } } | null;
  const itens = Array.isArray(json?.message?.items) ? (json.message.items as unknown[]) : null;
  if (!itens) return { tipo: "erro", mensagem: MENSAGENS_DO_CROSSREF["fora-do-esperado"] };
  const existentes = new Set(referencias.map((r) => r.id));
  const obras: ObraEncontrada[] = [];
  for (const item of itens.slice(0, OBRAS_NA_LISTA)) {
    const convertida = converterCrossref({ message: item }, { existentes, sorteio });
    if (!convertida.ok) continue;
    existentes.add(convertida.referencia.id);
    const jaNoTrabalho = igualEntre(referencias, convertida.referencia);
    obras.push({ referencia: convertida.referencia, avisos: convertida.avisos, ...(jaNoTrabalho ? { jaNoTrabalho } : {}) });
  }
  return obras.length ? { tipo: "lista", obras } : { tipo: "erro", mensagem: MENSAGEM_DO_TITULO_SEM_RESULTADO };
}
