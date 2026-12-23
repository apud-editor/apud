// O rascunho de uma janelinha de escrever (R8e, linha 6 da lista final; decisão do Francisco de 19/12/2026).
//
// Nas janelinhas de escrever (a nota, a citação, o termo do índice e a referência escrita à mão), só o botão principal
// ("Salvar", "Inserir nota") e o Enter gravam. O Esc, o ✕ e o clique fora fecham sem gravar; para nada escrito se perder
// sem volta, o que a pessoa tinha mudado fica aqui, e aparece o aviso "Nota não salva" (ou "Citação não salva"…), com
// "Continuar", que reabre a janelinha como estava. É o mesmo jeito da obra pela metade (R7u e R8b, `obra-pela-metade.ts`).
// "Cancelar" descarta sem aviso, porque a pessoa pediu; sem mudança, a janelinha fecha calada.
//
// O rascunho mora só na memória, e um de cada vez. Ele some quando o aviso sai (o ✕, os 8 s, outro aviso no lugar),
// quando o bloco dele sai do texto, quando o texto dele deixa de existir (o campo da nota fechou), quando outro rascunho
// toma o lugar dele ou quando a mesma nota (ou citação…) é aberta de novo, do zero. Abrir uma janelinha de outro bloco não
// o apaga: o clique fora que fecha uma janelinha costuma ser o mesmo que abre a outra, e o aviso precisa ficar.
// As posições acompanham o texto: escrever antes da nota não perde o lugar dela.

import type { Node as NoDoPM } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { avisar } from "../pecas/Aviso";

export type TipoDoRascunho = "nota" | "citacao" | "termo" | "referencia" | "original";

/** O texto do aviso, por tipo. */
export const AVISO_DO_RASCUNHO: Record<TipoDoRascunho, string> = {
  nota: "Nota não salva",
  citacao: "Citação não salva",
  termo: "Termo não salvo",
  referencia: "Referência não salva",
  original: "Obra original não salva",
};

/** O que o rascunho precisa do editor: o documento de agora e ouvir as mudanças (o TipTap). */
export interface EditorDoRascunho {
  readonly state: { readonly doc: NoDoPM };
  readonly isDestroyed: boolean;
  on(evento: "transaction", f: (p: { transaction: Transaction }) => void): unknown;
  on(evento: "destroy", f: () => void): unknown;
  off(evento: "transaction", f: (p: { transaction: Transaction }) => void): unknown;
  off(evento: "destroy", f: () => void): unknown;
}

interface Pedido {
  tipo: TipoDoRascunho;
  editor: EditorDoRascunho;
  /** As posições do bloco no texto (a nota, a citação; o começo e o fim de um trecho). Acompanham as mudanças do texto. */
  posicoes: number[];
  /** O bloco ainda está lá? Sem ele, o rascunho some (e o aviso também). */
  ainda: (doc: NoDoPM, posicoes: number[]) => boolean;
  /** "Continuar": reabre a janelinha como estava, nas posições de agora. */
  reabrir: (posicoes: number[]) => void;
}

interface Guardado {
  tipo: TipoDoRascunho;
  editor: EditorDoRascunho;
  posicoes: () => number[];
  tirarAviso: () => void;
  desligar: () => void;
}

let atual: Guardado | null = null;

/** Esquece o rascunho de agora, sem tirar o aviso (quem chama já sabe que ele saiu, ou vai sair). */
function esquecer() {
  const g = atual;
  atual = null;
  g?.desligar();
}

/**
 * A janelinha fechou sem gravar o que a pessoa mudou: guarda o rascunho e mostra o aviso com "Continuar". Toma o lugar
 * do rascunho que houvesse (um de cada vez).
 */
export function guardarRascunho(p: Pedido): void {
  descartarRascunho();
  let posicoes = [...p.posicoes];
  const aoMudar = ({ transaction }: { transaction: Transaction }) => {
    if (!transaction.docChanged) return;
    posicoes = posicoes.map((pos) => transaction.mapping.map(pos));
    if (!p.ainda(transaction.doc, posicoes)) descartarRascunho();
  };
  const aoDestruir = () => descartarRascunho();
  p.editor.on("transaction", aoMudar);
  p.editor.on("destroy", aoDestruir);
  const guardado: Guardado = {
    tipo: p.tipo,
    editor: p.editor,
    posicoes: () => posicoes,
    tirarAviso: () => {},
    desligar: () => {
      p.editor.off("transaction", aoMudar);
      p.editor.off("destroy", aoDestruir);
    },
  };
  atual = guardado;
  guardado.tirarAviso = avisar({
    texto: AVISO_DO_RASCUNHO[p.tipo],
    acoes: [
      {
        rotulo: "Continuar",
        aoClicar: () => {
          if (atual !== guardado) return;
          esquecer();
          if (p.editor.isDestroyed || !p.ainda(p.editor.state.doc, posicoes)) return;
          p.reabrir(posicoes);
        },
      },
    ],
    aoSumir: () => {
      if (atual === guardado) esquecer();
    },
  });
}

/** Some com o rascunho e com o aviso dele (abriu-se outra janelinha de escrever, o bloco saiu do texto). */
export function descartarRascunho(): void {
  const g = atual;
  if (!g) return;
  esquecer();
  g.tirarAviso();
}

/** A janelinha do mesmo bloco abriu de novo, do zero (não pelo "Continuar"): o rascunho dele some, com o aviso. */
export function descartarRascunhoDe(tipo: TipoDoRascunho, editor: EditorDoRascunho | null | undefined, pos: number): void {
  if (atual && atual.tipo === tipo && atual.editor === editor && atual.posicoes()[0] === pos) descartarRascunho();
}

/** Há um rascunho guardado? (Para os testes e para quem quer saber de que tipo.) */
export const rascunhoGuardado = (): TipoDoRascunho | null => atual?.tipo ?? null;

/**
 * O "Continuar" pode vir depois de a pessoa rolar a folha: antes de reabrir, o bloco volta à vista (o mínimo de rolagem),
 * para a janelinha abrir junto dele e não fora da tela. `dentro`: um pedaço do bloco (a referência dentro da lista).
 */
export function trazerParaAVista(view: EditorView, pos: number, dentro?: string): void {
  const no = view.nodeDOM(pos);
  const doBloco = no instanceof Element ? no : null;
  const alvo = (dentro && doBloco?.querySelector(dentro)) || doBloco || view.domAtPos(pos).node.parentElement;
  alvo?.scrollIntoView?.({ block: "nearest" });
}
