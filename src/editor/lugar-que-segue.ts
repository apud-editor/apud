// Um lugar do texto que acompanha o que a pessoa escreve enquanto o programa prepara outra coisa (R17b): uma foto colada ou
// escolhida leva um instante para ficar pronta, e nesse meio-tempo o texto anda. Sem isto, a foto entrava onde o cursor
// estivesse, ou não achava mais a figura dela.

import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";

interface Seguindo<T> {
  /** Onde o lugar está agora. */
  ler: () => T;
  parar: () => void;
}

function seguir<T>(editor: Editor, inicio: T, passar: (lugar: T, tr: Transaction) => T): Seguindo<T> {
  let lugar = inicio;
  const aoMudar = ({ transaction, appendedTransactions }: { transaction: Transaction; appendedTransactions: Transaction[] }) => {
    for (const tr of [transaction, ...appendedTransactions]) if (tr.docChanged) lugar = passar(lugar, tr);
  };
  editor.on("transaction", aoMudar);
  return { ler: () => lugar, parar: () => void editor.off("transaction", aoMudar) };
}

/** Segue um trecho (ou um ponto, quando de = ate). O que se escreve bem na borda fica de fora dele. */
export function seguirOTrecho(editor: Editor, de: number, ate: number): Seguindo<{ de: number; ate: number }> {
  return seguir(editor, { de, ate }, (l, tr) => {
    if (l.de === l.ate) {
      const p = tr.mapping.map(l.de, -1);
      return { de: p, ate: p };
    }
    const inicio = tr.mapping.mapResult(l.de, 1);
    const fim = tr.mapping.mapResult(l.ate, -1);
    if (fim.pos > inicio.pos && !(inicio.deletedAfter && fim.deletedBefore)) return { de: inicio.pos, ate: fim.pos };
    // O trecho saiu (a pessoa escreveu por cima dele): o lugar é antes do que entrou.
    const p = tr.mapping.map(l.de, -1);
    return { de: p, ate: p };
  });
}

/** Segue o bloco que começa em `pos`, pelo que há dentro dele. Nulo quando ele saiu dali (apagado ou movido). */
export function seguirOBloco(editor: Editor, pos: number): Seguindo<number | null> {
  return seguir<number | null>(editor, pos, (p, tr) => {
    if (p === null) return null;
    const dentro = tr.mapping.mapResult(p + 1, 1);
    return dentro.deletedAfter ? null : dentro.pos - 1;
  });
}
