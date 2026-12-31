// Conversa com o worker do desenho (desenho.worker.ts): manda o PDF, recebe o
// desenho da primeira página. O worker só abre quando um PDF precisa ser
// desenhado (o PDF/A de um trabalho com a ficha em PDF, 6b-1c).

import type { DesenharPdf, PaginaDesenhada } from "./desenho";
import type { PedidoDoDesenho, RespostaDoDesenho } from "./desenho.worker";

let worker: Worker | null = null;
let proximoId = 1;
const esperando = new Map<number, (p: PaginaDesenhada | undefined) => void>();

function abrir(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL("./desenho.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = (e: MessageEvent<RespostaDoDesenho>) => {
    esperando.get(e.data.id)?.(e.data.pagina);
    esperando.delete(e.data.id);
  };
  w.onerror = () => {
    // O worker parou: quem esperava fica sem o desenho (a imagem sai em branco), e o próximo pedido abre outro.
    for (const responder of esperando.values()) responder(undefined);
    esperando.clear();
    worker = null;
  };
  worker = w;
  return w;
}

/** Desenha uma página de um PDF no worker do desenho. */
export const desenharNoWorker: DesenharPdf = (pdf, opcoes) =>
  new Promise((responder) => {
    const id = proximoId++;
    esperando.set(id, responder);
    const pedido: PedidoDoDesenho = { id, pdf, ...(opcoes?.largura ? { largura: opcoes.largura } : {}), ...(opcoes?.pagina ? { pagina: opcoes.pagina } : {}) };
    abrir().postMessage(pedido);
  });
