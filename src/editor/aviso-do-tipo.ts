// O aviso das exceções "só este" que saem quando um bloco muda de tipo (etapa 3m-2; R6b).
//
// Uma frase curta diz o que saiu, com "Desfazer" ao lado. Desde a R6b é um aviso comum (`avisar`, no canto de baixo,
// 8 s), e não mais uma faixa junto do bloco: a R6a já tinha feito o mesmo com os outros avisos do texto (decisão 10).
// Ele sai antes dos 8 s quando a pessoa volta a escrever (inclusive ao desfazer).

import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { avisar } from "../pecas/Aviso";
import { fraseDoQueSaiu } from "./atalhos-do-tipo";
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
      acoes: [{ rotulo: "Desfazer", aoClicar: () => void editor.chain().focus().undo().run() }],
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
