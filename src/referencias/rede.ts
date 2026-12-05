// Pedir um JSON a um serviço da internet (o Crossref, a BrasilAPI, a Open Library), com o limite de
// tempo e o cancelar. Era a parte de rede da busca pelo DOI (buscaDoi.ts); desde a 5f-2c, a busca
// pelo ISBN e a busca por título usam a mesma.
//
// O pedido é simples (só GET, com "Accept: application/json"), do tipo que esses serviços aceitam de
// qualquer página. Nunca lança erro: todo problema vira { ok: false } com o motivo.

/** Quanto esperar o serviço responder, antes de desistir. */
export const LIMITE_DA_CONSULTA_MS = 15_000;

export type ErroDaConsulta = "sem-internet" | "nao-existe" | "servico" | "demorou" | "fora-do-esperado";

export type RespostaDaConsulta = { ok: true; json: unknown } | { ok: false; erro: ErroDaConsulta | "cancelada" };

export interface OpcoesDoPedido {
  /** Troca o "fetch" do navegador (testes). */
  buscar?: typeof fetch;
  limiteMs?: number;
}

/** Quem pede um endereço de verdade. A tela usa pedirJson; os testes usam respostas de exemplo. */
export type PedidoDeEndereco = (endereco: string, sinal: AbortSignal) => Promise<RespostaDaConsulta>;

/** Pede o JSON do endereço. 404 e 400 são "não existe"; outro erro do serviço, "servico". */
export async function pedirJson(endereco: string, sinal: AbortSignal, opcoes: OpcoesDoPedido = {}): Promise<RespostaDaConsulta> {
  if (sinal.aborted) return { ok: false, erro: "cancelada" };
  const controle = new AbortController();
  let demorou = false;
  const relogio = setTimeout(() => {
    demorou = true;
    controle.abort();
  }, opcoes.limiteMs ?? LIMITE_DA_CONSULTA_MS);
  const cancelar = () => controle.abort();
  sinal.addEventListener("abort", cancelar, { once: true });
  try {
    const resposta = await (opcoes.buscar ?? fetch)(endereco, { signal: controle.signal, headers: { Accept: "application/json" } });
    if (resposta.status === 404 || resposta.status === 400) return { ok: false, erro: "nao-existe" };
    if (!resposta.ok) return { ok: false, erro: "servico" };
    try {
      return { ok: true, json: await resposta.json() };
    } catch (e) {
      if (controle.signal.aborted) throw e;
      return { ok: false, erro: "fora-do-esperado" };
    }
  } catch {
    if (sinal.aborted) return { ok: false, erro: "cancelada" };
    if (demorou) return { ok: false, erro: "demorou" };
    // Sem internet, sem rota até o serviço ou o pedido barrado: para a pessoa, é tudo "não consegui falar".
    return { ok: false, erro: "sem-internet" };
  } finally {
    clearTimeout(relogio);
    sinal.removeEventListener("abort", cancelar);
  }
}
