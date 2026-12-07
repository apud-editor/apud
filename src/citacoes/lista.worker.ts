// O citeproc-js rodando separado da tela (um "worker"), como o motor de PDF:
// ler o estilo da APA leva quase meio segundo, e a digitação não pode travar
// enquanto isso (parte 5a, decisão 9).

import { montarCitacoes, montarLista, prepararEstilo, type CitacoesDoEstilo, type ItemCsl, type ListaPronta, type ObraNaChamada } from "./lista";

export type PedidoDaLista =
  | { tipo: "preparar"; csl: string }
  | { tipo: "montar"; id: number; csl: string; itens: ItemCsl[] }
  // Num estilo importado (4a-3b): as citações do texto e, se pedida, a lista, do mesmo processador.
  | { tipo: "citar"; id: number; csl: string; itens: ItemCsl[]; chamadas: ObraNaChamada[][]; comLista: boolean; notas?: number[] };

export type RespostaDaLista =
  | { tipo: "lista"; id: number; lista: ListaPronta }
  | { tipo: "citacoes"; id: number; pronto: CitacoesDoEstilo }
  | { tipo: "erro"; id: number | null; mensagem: string };

self.onmessage = (e: MessageEvent<PedidoDaLista>) => {
  const p = e.data;
  const responder = (r: RespostaDaLista) => (self as unknown as Worker).postMessage(r);
  try {
    if (p.tipo === "preparar") prepararEstilo(p.csl);
    else if (p.tipo === "citar") responder({ tipo: "citacoes", id: p.id, pronto: montarCitacoes(p.csl, p.itens, p.chamadas, p.comLista, p.notas) });
    else responder({ tipo: "lista", id: p.id, lista: montarLista(p.csl, p.itens) });
  } catch (erro) {
    responder({ tipo: "erro", id: p.tipo === "preparar" ? null : p.id, mensagem: erro instanceof Error ? erro.message : String(erro) });
  }
};
