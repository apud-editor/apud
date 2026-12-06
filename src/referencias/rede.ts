// Pedir uma coisa a um serviço ou a uma página da internet (o Crossref, a BrasilAPI, a Open Library e, desde a
// 5f-5b, o endereço de uma página), com o limite de tempo e o cancelar. Era a parte de rede da busca pelo DOI
// (buscaDoi.ts); desde a 5f-2c, a busca pelo ISBN e a busca por título usam a mesma.
//
// **Dois caminhos, escolhidos sozinhos** (5f-5b):
// - no programa instalado, o pedido sai pelo lado do Rust (comando `ler_pagina`, src-tauri/leitor): a janela do
//   Apud funciona como um navegador, e a maioria dos sites não deixa uma página de fora ler o conteúdo deles.
//   O Rust também leva um "User-Agent" com o nome do Apud e um contato (o Crossref pede) e recusa a rede local;
// - no navegador (o desenvolvimento e os testes), o `fetch`.
// As duas maneiras dão a mesma resposta e os mesmos erros. O pedido é simples (só GET); nunca lança erro: todo
// problema vira { ok: false } com o motivo.

import { invoke } from "@tauri-apps/api/core";

/** Quanto esperar o serviço responder, antes de desistir. O Rust usa o mesmo limite (src-tauri/leitor). */
export const LIMITE_DA_CONSULTA_MS = 15_000;

export type ErroDaConsulta = "sem-internet" | "nao-existe" | "servico" | "demorou" | "fora-do-esperado";

export type RespostaDaConsulta = { ok: true; json: unknown } | { ok: false; erro: ErroDaConsulta | "cancelada" };

/** Quem pede um endereço de verdade. A tela usa pedirJson; os testes usam respostas de exemplo. */
export type PedidoDeEndereco = (endereco: string, sinal: AbortSignal) => Promise<RespostaDaConsulta>;

/** O que pode dar errado ao ler uma página (os de uma consulta, e mais estes). */
export type ErroDaPagina =
  | ErroDaConsulta
  /** O endereço não é http ou https, ou está torto. */
  | "invalido"
  /** O endereço leva à rede local (o Apud nunca vai lá). */
  | "rede-local"
  /** A página passa do limite de tamanho. */
  | "grande-demais"
  /** Redirecionamentos demais. */
  | "redirecionamentos"
  /** Pede entrada (login) ou barrou o Apud (401 e 403). */
  | "bloqueada"
  | "cancelada";

export type RespostaDaPagina = { ok: true; status: number; tipo: string; endereco: string; texto: string } | { ok: false; erro: ErroDaPagina };

/** A resposta crua de um transporte (o Rust ou o fetch), antes de olhar o código de resposta. */
export type RespostaCrua = { ok: true; status: number; tipo: string; endereco: string; texto: string } | { ok: false; erro: ErroDaPagina };

/** Quem leva o pedido até a internet. `aceitar` é o "Accept" (JSON ou HTML). Só os testes trocam. */
export type Transporte = (endereco: string, aceitar: string, sinal: AbortSignal) => Promise<RespostaCrua>;

export interface OpcoesDoPedido {
  /** Troca o "fetch" do navegador (testes). */
  buscar?: typeof fetch;
  limiteMs?: number;
  /** Troca o caminho inteiro (testes): sem isto, o programa usa o Rust e o navegador, o `fetch`. */
  transporte?: Transporte;
}

/** O Apud está rodando como programa (com o lado do Rust)? */
export function rodandoComORust(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const CODIGOS_DO_RUST: Record<string, ErroDaPagina> = {
  invalido: "invalido",
  "rede-local": "rede-local",
  "sem-internet": "sem-internet",
  demorou: "demorou",
  "grande-demais": "grande-demais",
  redirecionamentos: "redirecionamentos",
};

/** O caminho do programa: o comando `ler_pagina` do Rust. */
export const transporteDoRust: Transporte = async (endereco, aceitar) => {
  try {
    const p = await invoke<{ status: number; tipo: string; enderecoFinal: string; texto: string }>("ler_pagina", { endereco, aceitar });
    return { ok: true, status: p.status, tipo: p.tipo, endereco: p.enderecoFinal, texto: p.texto };
  } catch (e) {
    return { ok: false, erro: CODIGOS_DO_RUST[String(e)] ?? "sem-internet" };
  }
};

/** O caminho do navegador: o `fetch`. */
function transporteDoNavegador(buscar: typeof fetch): Transporte {
  return async (endereco, aceitar, sinal) => {
    try {
      const r = await buscar(endereco, { signal: sinal, headers: { Accept: aceitar } });
      return { ok: true, status: r.status, tipo: (r.headers?.get?.("content-type") ?? "").split(";")[0].trim().toLowerCase(), endereco: r.url || endereco, texto: await r.text() };
    } catch {
      return { ok: false, erro: "sem-internet" };
    }
  };
}

/** Pede o endereço pelo caminho certo, com o limite de tempo e o cancelar. Devolve a resposta crua. */
async function pedir(endereco: string, aceitar: string, sinal: AbortSignal, opcoes: OpcoesDoPedido): Promise<RespostaCrua> {
  if (sinal.aborted) return { ok: false, erro: "cancelada" };
  const controle = new AbortController();
  const transporte = opcoes.transporte ?? (opcoes.buscar ? transporteDoNavegador(opcoes.buscar) : rodandoComORust() ? transporteDoRust : transporteDoNavegador(fetch));
  let relogio: ReturnType<typeof setTimeout> | undefined;
  let cancelar: (() => void) | undefined;
  // O Rust não se interrompe de fora (ele mesmo desiste no mesmo limite de tempo); aqui a pessoa já para de esperar.
  const desistencia = new Promise<RespostaCrua>((resolve) => {
    relogio = setTimeout(() => {
      controle.abort();
      resolve({ ok: false, erro: "demorou" });
    }, opcoes.limiteMs ?? LIMITE_DA_CONSULTA_MS);
    cancelar = () => {
      controle.abort();
      resolve({ ok: false, erro: "cancelada" });
    };
    sinal.addEventListener("abort", cancelar, { once: true });
  });
  try {
    const feito = transporte(endereco, aceitar, controle.signal).catch((): RespostaCrua => ({ ok: false, erro: "sem-internet" }));
    return await Promise.race([feito, desistencia]);
  } finally {
    clearTimeout(relogio);
    if (cancelar) sinal.removeEventListener("abort", cancelar);
  }
}

/** Pede o JSON do endereço. 404 e 400 são "não existe"; outro erro do serviço, "servico". */
export async function pedirJson(endereco: string, sinal: AbortSignal, opcoes: OpcoesDoPedido = {}): Promise<RespostaDaConsulta> {
  const r = await pedir(endereco, "application/json", sinal, opcoes);
  if (!r.ok) return { ok: false, erro: paraConsulta(r.erro) };
  if (r.status === 404 || r.status === 400) return { ok: false, erro: "nao-existe" };
  if (r.status < 200 || r.status >= 300) return { ok: false, erro: "servico" };
  try {
    return { ok: true, json: JSON.parse(r.texto) };
  } catch {
    return { ok: false, erro: "fora-do-esperado" };
  }
}

/** Um serviço de endereço fixo não tem como cair em "rede-local" & cia.; se cair, é um serviço fora do esperado. */
function paraConsulta(erro: ErroDaPagina): ErroDaConsulta | "cancelada" {
  switch (erro) {
    case "invalido":
    case "rede-local":
    case "grande-demais":
    case "redirecionamentos":
      return "fora-do-esperado";
    case "bloqueada":
      return "servico";
    default:
      return erro;
  }
}

/**
 * Pede uma página (HTML) e devolve o texto dela. 404 e 410 são "não existe"; 401 e 403, "bloqueada" (a página pede
 * entrada ou barrou o Apud); outro código que não é de sucesso, "servico".
 */
export async function lerPagina(endereco: string, sinal: AbortSignal, opcoes: OpcoesDoPedido = {}): Promise<RespostaDaPagina> {
  const r = await pedir(endereco, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", sinal, opcoes);
  if (!r.ok) return r;
  if (r.status === 404 || r.status === 410) return { ok: false, erro: "nao-existe" };
  if (r.status === 401 || r.status === 403) return { ok: false, erro: "bloqueada" };
  if (r.status < 200 || r.status >= 300) return { ok: false, erro: "servico" };
  return r;
}
