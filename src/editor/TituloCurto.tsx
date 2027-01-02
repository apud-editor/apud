// "Título curto para a lista" (R27o-3): o que a lista de ilustrações (ou a de tabelas) mostra no lugar do título comprido da legenda.
// A legenda não muda. Mora no "Figura ▾", nas propriedades da tabela e no menu do código e do algoritmo.

import { useState } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import type { TrechoDoResumo, TrechoDoTitulo } from "../documento/modelo";
import { comoTitulo, tituloCurtoParaGuardar } from "../documento/titulo-com-forma";
import { Janelinha } from "../pecas/Janelinha";
import type { Ancora } from "../pecas/useFlutuar";
import CampoDoTitulo from "./CampoDoTitulo";
import { mudarIlustracao } from "./ilustracoes";

export const NOME_DO_TITULO_CURTO = "Título curto para a lista";
export const DICA_DO_TITULO_CURTO = "A lista mostra este título no lugar do da legenda, que continua inteiro.";

/** O título curto guardado, como o campo o recebe. */
function doBloco(editor: EditorTipTap, pos: number): TrechoDoTitulo[] {
  const guardado = editor.state.doc.nodeAt(pos)?.attrs.tituloCurto as TrechoDoResumo[] | null | undefined;
  const { texto, forma } = comoTitulo(guardado ?? []);
  return forma ?? (texto ? [{ texto }] : []);
}

export function JanelinhaDoTituloCurto({ editor, posDoBloco, ancora, aoFechar }: { editor: EditorTipTap; posDoBloco: number; ancora: Ancora; aoFechar: () => void }) {
  // O que está escrito fica aqui: o que se guarda não tem espaço nas pontas, e o campo perderia o da palavra seguinte.
  const [trechos, setTrechos] = useState(() => doBloco(editor, posDoBloco));
  const mudar = (novos: TrechoDoTitulo[]) => {
    setTrechos(novos);
    const tr = mudarIlustracao(editor.state, posDoBloco, { tituloCurto: tituloCurtoParaGuardar(novos) ?? null });
    if (tr) editor.view.dispatch(tr);
  };
  const fechar = () => {
    aoFechar();
    editor.view.focus();
  };
  return (
    <Janelinha nome={NOME_DO_TITULO_CURTO} titulo={NOME_DO_TITULO_CURTO} aoRolar="ficar" ancora={ancora} largura={360} aoFechar={aoFechar}>
      <CampoDoTitulo
        id="titulo-curto"
        comCaixa
        autoFocar
        rotulo={NOME_DO_TITULO_CURTO}
        convite="Como o da legenda"
        trechos={trechos}
        aoMudar={mudar}
        aoTeclar={(ev) => {
          if (ev.key !== "Enter") return false;
          fechar();
          return true;
        }}
      />
    </Janelinha>
  );
}
