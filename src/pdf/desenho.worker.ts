// O desenho da primeira página de um PDF separado da tela (6b-1c): o PDF/A
// troca a ficha ou a capa em PDF pelo desenho dela, e desenhar uma página a
// 300 ppp leva um tempo (o Word desenha no worker dele, word.worker.ts).

import { desenharNoNavegador } from "./desenho-no-navegador";
import type { OpcoesDoDesenho, PaginaDesenhada } from "./desenho";

export interface PedidoDoDesenho {
  id: number;
  pdf: Uint8Array;
  /** A largura do desenho em pixels; sem ela, a página inteira a 300 ppp. */
  largura?: number;
  /** A página, quando não é a primeira. */
  pagina?: number;
}

export interface RespostaDoDesenho {
  id: number;
  pagina?: PaginaDesenhada;
}

self.onmessage = async (e: MessageEvent<PedidoDoDesenho>) => {
  const { id, pdf, largura, pagina: qual } = e.data;
  const opcoes: OpcoesDoDesenho = { ...(largura ? { largura } : {}), ...(qual ? { pagina: qual } : {}) };
  const pagina = await desenharNoNavegador(pdf, opcoes);
  const resposta: RespostaDoDesenho = { id, ...(pagina ? { pagina } : {}) };
  // O PNG é copiado: o desenho guardado (para a próxima exportação) continua inteiro aqui.
  (self as unknown as Worker).postMessage(resposta);
};
