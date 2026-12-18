// O aviso das exceções "só este" que saem quando um bloco muda de tipo (etapa 3m-2; R6b).
//
// Uma frase curta diz o que saiu, com "Desfazer" ao lado. Desde a R6b é um aviso comum (`avisar`, no canto de baixo,
// 8 s), e não mais uma faixa junto do bloco: a R6a já tinha feito o mesmo com os outros avisos do texto (decisão 10).
// Ele sai antes dos 8 s quando a pessoa volta a escrever (inclusive ao desfazer).

import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { avisar } from "../pecas/Aviso";
import { fraseDoQueSaiu } from "./atalhos-do-tipo";
import { desfazer, oTopoEPassoDoApud } from "./historico-unico";
import { META_DO_TRANSFORMAR, type MarcaDoTransformar } from "./transformar";

/** Liga o aviso ao editor. Devolve a função que desliga (e tira o aviso que estiver à mostra). */
export function ligarOAvisoDoTipo(editor: Editor): () => void {
  let tirar: (() => void) | null = null;
  const aoMudar = ({ transaction }: { transaction: Transaction }) => {
    const marca = transaction.getMeta(META_DO_TRANSFORMAR) as MarcaDoTransformar | undefined;
    if (!marca && !transaction.docChanged) return;
    tirar?.();
    tirar = null;
    const frase = marca ? fraseDoQueSaiu(marca.saiu, marca.para) : "";
    if (!frase) return;
    tirar = avisar({
      texto: frase,
      // O aviso sai a cada mudança (uma configuração também é uma), então o topo do histórico é a troca do tipo (R6k-2).
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            if (editor.isDestroyed || oTopoEPassoDoApud(editor.state)) return;
            desfazer(editor.view);
            editor.commands.focus();
          },
        },
      ],
      aoSumir: () => {
        tirar = null;
      },
    });
  };
  editor.on("transaction", aoMudar);
  return () => {
    editor.off("transaction", aoMudar);
    tirar?.();
    tirar = null;
  };
}
