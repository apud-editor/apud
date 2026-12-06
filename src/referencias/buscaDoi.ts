// A busca pelo DOI: da frase que a pessoa colou até uma fonte pronta para
// conferir. A chamada de rede é uma função à parte (consultarCrossref) que a
// tela e os testes podem trocar; o resto é lógica pura.
//
// O que acontece, na ordem:
//   1. o texto vira um DOI limpo (doi.ts); se não parece um DOI, avisa;
//   2. se o trabalho já tem esse DOI, mostra a fonte que existe (nada é repetido);
//   3. consulta o Crossref, sem travar a digitação (assíncrono, com cancelar);
//   4. converte a resposta (crossref.ts) e devolve a fonte e os avisos.
// Nada é salvo aqui: a tela abre o formulário preenchido e a pessoa confere.

import type { Referencia } from "../documento/modelo";
import { converterCrossref } from "./crossref";
import { acharPorDoi, normalizarDoi } from "./doi";
import { lerEmailDeContato } from "./contato";
import { pedirJson, type ErroDaConsulta, type RespostaDaConsulta } from "./rede";

// A parte de rede ficou em rede.ts (5f-2c), que a busca pelo ISBN e a por título também usam.
export { LIMITE_DA_CONSULTA_MS, type ErroDaConsulta, type RespostaDaConsulta } from "./rede";

/** Quem faz a consulta de verdade. A tela usa consultarCrossref; os testes usam respostas de exemplo. */
export type Consultador = (doi: string, sinal: AbortSignal) => Promise<RespostaDaConsulta>;

/**
 * O endereço da ficha do DOI. A barra do DOI fica como está; o resto é codificado.
 * Com o e-mail da pessoa (contato.ts), a consulta vai para o grupo "educado" do Crossref.
 */
export function enderecoDaConsulta(doi: string, email = ""): string {
  const caminho = doi.split("/").map(encodeURIComponent).join("/");
  const contato = email.trim() ? `?mailto=${encodeURIComponent(email.trim())}` : "";
  return `https://api.crossref.org/works/${caminho}${contato}`;
}

export interface OpcoesDaConsulta {
  /** Troca o "fetch" do navegador (testes). */
  buscar?: typeof fetch;
  /** O e-mail de contato; sem ele, vale o que a pessoa guardou (contato.ts). */
  email?: string;
  limiteMs?: number;
}

/**
 * Pergunta ao Crossref. Nunca lança erro: todo problema vira { ok: false } com
 * o motivo. O pedido é simples (só GET, sem cabeçalhos especiais), do tipo que o
 * Crossref aceita de qualquer página, e por isso não precisa de permissão
 * própria do programa.
 */
export async function consultarCrossref(doi: string, sinal: AbortSignal, opcoes: OpcoesDaConsulta = {}): Promise<RespostaDaConsulta> {
  return pedirJson(enderecoDaConsulta(doi, opcoes.email ?? lerEmailDeContato()), sinal, opcoes);
}

// ---------------------------------------------------------------------------
// O que a tela mostra

const MENSAGENS: Record<ErroDaConsulta, string> = {
  "nao-existe":
    "O Crossref não achou esse DOI. Confira se ele está completo e sem erro de digitação. Alguns DOIs não estão no Crossref: nesse caso, use “Adicionar à mão”.",
  "sem-internet": "Não consegui falar com o Crossref. Confira a conexão com a internet e tente de novo.",
  servico: "O Crossref não está respondendo agora. Tente de novo daqui a pouco.",
  demorou: "O Crossref demorou demais para responder. Tente de novo.",
  "fora-do-esperado": "O Crossref respondeu de um jeito que o Apud não entendeu. Use “Adicionar à mão” para cadastrar esta fonte.",
};

export const MENSAGEM_DO_DOI_VAZIO = "Cole o DOI da fonte no campo.";
export const MENSAGEM_DO_DOI_INVALIDO =
  "Isso não parece um DOI. Ele começa com “10.” e tem uma barra no meio, como 10.1037/0033-295x.84.2.191. Também vale o endereço https://doi.org/….";

/** O serviço de onde os dados vieram (o formulário diz a origem certa, 5f-4c). */
export type OrigemDaBusca = "Crossref" | "BrasilAPI" | "Open Library" | "página";

/** Como a busca começou, quando foi por um endereço (5f-5b): pelo DOI da página, pelo ISBN dela, ou só pelos dados dela. */
export type ViaDoEndereco = "doi" | "isbn" | "pagina";

export type DesfechoDaBusca =
  /** Achou: a fonte vem para a pessoa conferir. Nada foi salvo. `origem` diz de onde vieram os dados. */
  | { tipo: "achou"; referencia: Referencia; avisos: string[]; origem: OrigemDaBusca; via?: ViaDoEndereco }
  /** O trabalho já tem esse DOI: mostra a fonte que existe. */
  | { tipo: "repetida"; existente: Referencia }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "cancelada" };

/**
 * A busca inteira. "consultar" é quem fala com o Crossref (consultarCrossref
 * na tela; respostas de exemplo nos testes).
 */
export async function buscarPorDoi(
  entrada: string,
  referencias: readonly Referencia[],
  sinal: AbortSignal,
  consultar: Consultador = (doi, s) => consultarCrossref(doi, s),
  sorteio?: () => number,
): Promise<DesfechoDaBusca> {
  if (!entrada.trim()) return { tipo: "erro", mensagem: MENSAGEM_DO_DOI_VAZIO };
  const doi = normalizarDoi(entrada);
  if (!doi) return { tipo: "erro", mensagem: MENSAGEM_DO_DOI_INVALIDO };

  // Já está no trabalho: nem precisa da internet.
  const jaTem = acharPorDoi(referencias, doi);
  if (jaTem) return { tipo: "repetida", existente: jaTem };

  const resposta = await consultar(doi, sinal);
  if (sinal.aborted) return { tipo: "cancelada" };
  if (!resposta.ok) return resposta.erro === "cancelada" ? { tipo: "cancelada" } : { tipo: "erro", mensagem: MENSAGENS[resposta.erro] };

  const convertida = converterCrossref(resposta.json, { existentes: referencias.map((r) => r.id), doiPedido: doi, sorteio });
  if (!convertida.ok) return { tipo: "erro", mensagem: MENSAGENS["fora-do-esperado"] };

  // O Crossref pode devolver o DOI em outra forma (um DOI antigo que aponta para o novo): confere de novo.
  const repetida = convertida.referencia.doi ? acharPorDoi(referencias, convertida.referencia.doi) : undefined;
  if (repetida) return { tipo: "repetida", existente: repetida };

  return { tipo: "achou", referencia: convertida.referencia, avisos: convertida.avisos, origem: "Crossref" };
}
