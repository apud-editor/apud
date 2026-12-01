// O citeproc-js rodando separado da tela (um "worker"), como o motor de PDF:
// ler o estilo da APA leva quase meio segundo, e a digitação não pode travar
// enquanto isso (parte 5a, decisão 9).

import { montarLista, prepararEstilo, type ItemCsl, type ListaPronta } from "./lista";

export type PedidoDaLista =
  | { tipo: "preparar"; csl: string }
  | { tipo: "montar"; id: number; csl: string; itens: ItemCsl[] };

export type RespostaDaLista =
  | { tipo: "lista"; id: number; lista: ListaPronta }
  | { tipo: "erro"; id: number | null; mensagem: string };

self.onmessage = (e: MessageEvent<PedidoDaLista>) => {
  const p = e.data;
  const responder = (r: RespostaDaLista) => (self as unknown as Worker).postMessage(r);
  try {
    if (p.tipo === "preparar") prepararEstilo(p.csl);
    else responder({ tipo: "lista", id: p.id, lista: montarLista(p.csl, p.itens) });
  } catch (erro) {
    responder({ tipo: "erro", id: p.tipo === "montar" ? p.id : null, mensagem: erro instanceof Error ? erro.message : String(erro) });
  }
};
