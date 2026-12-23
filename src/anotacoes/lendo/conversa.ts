// O que as duas janelas dizem uma à outra (R15e). O pop-up "Anotar lendo" não abre a Biblioteca, os trabalhos nem as anotações:
// pergunta à janela principal e espera a resposta. Só ela grava.
//
// Aqui ficam as formas e o correio: cada pedido leva um número, e a resposta volta com ele. O canal (canal.ts) é a única parte que
// sabe se está no programa, no navegador ou num teste.

import type { Localizador } from "../../documento/referencias";
import type { ObraDaAnotacao, TextoDaAnotacao } from "../modelo";

/** Um trabalho da pasta, como a página dele o guarda. */
export interface TrabalhoDoPopUp {
  arquivo: string;
  criadoEm: string;
  nome: string;
}

/** Onde se anota: uma obra, um trabalho, uma página sem obra que já existe, ou uma que vai nascer. */
export type AlvoDoPopUp = { tipo: "obra"; obra: ObraDaAnotacao } | { tipo: "trabalho"; trabalho: TrabalhoDoPopUp } | { tipo: "pagina"; codigo: string } | { tipo: "nova" };

export const chaveDoAlvo = (a: AlvoDoPopUp): string => (a.tipo === "obra" ? `o ${a.obra.codigo}` : a.tipo === "trabalho" ? `t ${a.trabalho.criadoEm} ${a.trabalho.arquivo}` : a.tipo === "pagina" ? `p ${a.codigo}` : "n");
export const mesmoTrabalho = (a: TrabalhoDoPopUp, b: TrabalhoDoPopUp) => a.criadoEm === b.criadoEm && a.arquivo === b.arquivo;

/** O que o pop-up mostra de onde se anota, com os nomes de hoje. */
export interface Ficha {
  alvo: AlvoDoPopUp;
  /** "CNDH", "Aqui na rua, não" ou "Sem título". */
  nome: string;
  ano: string;
  /** A página da última citação guardada ali. */
  ultimaPagina: Localizador | null;
  /** Os trabalhos do "Também em", os da obra primeiro, e em cada parte o mexido por último na frente. Vazio fora de uma obra. */
  trabalhos: Array<TrabalhoDoPopUp & { temAObra: boolean }>;
}

export interface LinhaDaTroca {
  alvo: AlvoDoPopUp;
  nome: string;
  ano: string;
  embaixo: string;
  /** Uma das poucas que aparecem sem busca. */
  recente: boolean;
}
export interface ListaDaTroca {
  obras: LinhaDaTroca[];
  trabalhos: LinhaDaTroca[];
  semObra: LinhaDaTroca[];
}

/** A anotação que o pop-up manda. O código nasce nele: mandar de novo a mesma nunca cria uma segunda. */
export interface AnotacaoMandada {
  codigo: string;
  alvo: AlvoDoPopUp;
  tipo: "citacao" | "texto";
  texto: TextoDaAnotacao;
  localizador?: Localizador;
  comentario?: TextoDaAnotacao;
  tambemEm: TrabalhoDoPopUp | null;
}

/** O que a janela principal pediu ao abrir o pop-up. */
export interface Abertura {
  /** Nulo: começa por "De que obra?". */
  alvo: AlvoDoPopUp | null;
  /** O trabalho de onde se abriu: o "Também em" já vem com ele. */
  trabalho?: TrabalhoDoPopUp;
  /** Aberto na tela da primeira vez: salvar a primeira anotação abre a página dela na janela principal. */
  abrirAoSalvar?: boolean;
}

/** `alvo`: a página que nasceu com a anotação, se ela não era de uma obra nem de um trabalho. */
export type Gravou = { ok: true; alvo: AlvoDoPopUp } | { ok: false; motivo: string };

export interface Perguntas {
  /** O pop-up abriu, ou foi chamado de novo. `rascunhos`: o que ele tem sem salvar; volta quais já estão guardadas, iguais. */
  ola: [{ rascunhos: AnotacaoMandada[] }, { abertura: Abertura | null; guardadas: string[] }];
  ficha: [{ alvo: AlvoDoPopUp }, Ficha | null];
  lista: [Record<string, never>, ListaDaTroca];
  salvar: [{ anotacao: AnotacaoMandada; abrir: boolean }, Gravou];
  /** Tira a anotação de todas as páginas em que ela está, numa mudança só. */
  desfazer: [{ codigo: string }, { ok: boolean }];
  "abrir-a-pagina": [{ alvo: AlvoDoPopUp }, null];
}
export type NomeDaPergunta = keyof Perguntas;

export type Mensagem =
  | { tipo: "pergunta"; n: string; nome: NomeDaPergunta; dados: unknown }
  | { tipo: "resposta"; n: string; valor: unknown }
  /** A principal chama o pop-up que já está aberto: ele pergunta de novo ("ola"). */
  | { tipo: "chamada" };

export interface Canal {
  mandar(m: Mensagem): void;
  ouvir(f: (m: Mensagem) => void): () => void;
}

export const SEM_RESPOSTA = "o programa não respondeu";
/** Uma gravação numa pasta sincronizada pode demorar; mais do que isto, a janela principal parou. */
export const PRAZO = 10_000;

export type Quem = { [N in NomeDaPergunta]: (dados: Perguntas[N][0]) => Promise<Perguntas[N][1]> | Perguntas[N][1] };

/** O lado da janela principal: responde ao que chega. */
export function responder(canal: Canal, quem: Quem): () => void {
  return canal.ouvir((m) => {
    if (m.tipo !== "pergunta" || !(m.nome in quem)) return;
    const f = quem[m.nome] as (dados: unknown) => unknown;
    // Um erro aqui não responde nada: o pop-up diz que o programa não respondeu, e o texto continua lá.
    void Promise.resolve()
      .then(() => f(m.dados))
      .then(
        (valor) => canal.mandar({ tipo: "resposta", n: m.n, valor }),
        (e: unknown) => console.error("Anotar lendo:", e),
      );
  });
}

export interface Correio {
  perguntar<N extends NomeDaPergunta>(nome: N, dados: Perguntas[N][0]): Promise<Perguntas[N][1]>;
  desligar(): void;
}

/** O lado do pop-up. `aoAtrasar`: a resposta que chegou depois do prazo (a anotação pode ter sido guardada). */
export function abrirOCorreio(canal: Canal, { aoSerChamado = () => {}, aoAtrasar = () => {}, prazo = PRAZO }: { aoSerChamado?: () => void; aoAtrasar?: (nome: NomeDaPergunta, dados: unknown, valor: unknown) => void; prazo?: number } = {}): Correio {
  const esperando = new Map<string, { nome: NomeDaPergunta; dados: unknown; responder: ((v: unknown) => void) | null }>();
  // Os números de uma janela que fechou não se confundem com os da que abriu depois.
  const daqui = Math.random().toString(36).slice(2);
  let conta = 0;
  const desligar = canal.ouvir((m) => {
    if (m.tipo === "chamada") return aoSerChamado();
    if (m.tipo !== "resposta") return;
    const p = esperando.get(m.n);
    if (!p) return;
    esperando.delete(m.n);
    if (p.responder) p.responder(m.valor);
    else aoAtrasar(p.nome, p.dados, m.valor);
  });
  return {
    desligar,
    perguntar: (nome, dados) =>
      new Promise((certo, errado) => {
        const n = `${daqui} ${++conta}`;
        const relogio = setTimeout(() => {
          const p = esperando.get(n);
          if (p) p.responder = null;
          errado(new Error(SEM_RESPOSTA));
        }, prazo);
        esperando.set(n, {
          nome,
          dados,
          responder: (v) => {
            clearTimeout(relogio);
            certo(v as never);
          },
        });
        canal.mandar({ tipo: "pergunta", n, nome, dados });
      }),
  };
}
