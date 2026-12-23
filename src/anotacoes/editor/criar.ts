// O editor de uma página de anotações, pronto para a tela e para os testes (R15c). Cada página tem o seu: o Ctrl+Z começa vazio
// ao trocar de página, e nada do que se desfaz numa mexe na outra.

import type { AnyExtension, EditorOptions } from "@tiptap/core";
import type { LojaDasAnotacoes } from "../guardada";
import { novoCodigo, type BlocoDaAnotacao, type DonoDaPagina } from "../modelo";
import { AreaDeTransferencia } from "./area-de-transferencia";
import { CodigosDosBlocos } from "./codigos";
import { docDosBlocos } from "./conversao";
import { EXTENSOES_DO_TEXTO } from "./esquema";
import { Teclado, type OpcoesDoTeclado } from "./teclado";

export interface OpcoesDoEditor {
  loja: LojaDasAnotacoes;
  dono: DonoDaPagina;
  blocos: readonly BlocoDaAnotacao[];
  teclado?: Partial<OpcoesDoTeclado>;
  mais?: AnyExtension[];
}

export function opcoesDoEditor({ loja, dono, blocos, teclado = {}, mais = [] }: OpcoesDoEditor): Partial<EditorOptions> {
  return {
    extensions: [...EXTENSOES_DO_TEXTO, CodigosDosBlocos, AreaDeTransferencia.configure({ pagina: { dono, anotacoes: () => loja.atual() } }), Teclado.configure(teclado), ...mais],
    content: null,
    enablePasteRules: false,
    // Os blocos entram pelo esquema, e não por HTML: nenhum atributo se perde.
    onBeforeCreate: ({ editor }) => {
      editor.options.content = docDosBlocos(editor.schema, blocos, () => novoCodigo("a")).toJSON();
    },
  };
}
