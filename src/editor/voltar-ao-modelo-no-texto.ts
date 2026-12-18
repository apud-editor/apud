// "Voltar ao modelo" de uma linha de Fora da norma (pedido do Francisco, 18/12/2026): tira UMA exceção ("só este") de um
// bloco do texto, ou de uma nota de rodapé dentro dele, sem mexer nas outras. É um passo sozinho do Ctrl+Z (R6k-2).

import type { Editor as EditorTipTap } from "@tiptap/react";
import { NO_DA_NOTA } from "../documento/tiptap";
import type { Excecoes, NotaDeRodape } from "../documento/modelo";
import { tirarExcecao } from "../modelos/excecoes";
import { posicoesDosBlocos } from "./blocos-no-editor";
import { despacharComoPasso } from "./historico-unico";
import { trocarNota } from "./notas";

/**
 * Tira a exceção `propriedade` do bloco número `bloco` do texto (a ordem de `textoDe`, sem a Abertura) ou, com `nota`, da
 * nota de rodapé de número `nota` dentro dele. Devolve false (sem mudar nada) se o bloco ou a nota já não estão lá, ou se
 * eles não tinham essa exceção.
 */
export function tirarExcecaoNoTexto(editor: EditorTipTap, bloco: number, nota: number | undefined, propriedade: string): boolean {
  if (editor.isDestroyed) return false;
  const { state, view } = editor;
  const pos = posicoesDosBlocos(state.doc, 0).get(bloco);
  if (pos === undefined) return false;
  const no = state.doc.nodeAt(pos);
  if (!no) return false;
  if (nota === undefined) {
    const atuais = (no.attrs.excecoes as Excecoes | null) ?? undefined;
    if (!atuais) return false;
    const novas = tirarExcecao(atuais, propriedade);
    if (Object.keys(novas ?? {}).length === Object.keys(atuais).length) return false;
    despacharComoPasso(view, state.tr.setNodeMarkup(pos, undefined, { ...no.attrs, excecoes: novas ?? null }));
    return true;
  }
  let k = 0;
  let achada: { pos: number; dados: NotaDeRodape } | null = null;
  no.descendants((filho, p) => {
    if (filho.type.name !== NO_DA_NOTA || !filho.attrs.dados) return;
    if (k++ === nota) achada = { pos: pos + 1 + p, dados: filho.attrs.dados as NotaDeRodape };
  });
  if (!achada) return false;
  const { pos: onde, dados } = achada as { pos: number; dados: NotaDeRodape };
  if (!dados.excecoes) return false;
  const novas = tirarExcecao(dados.excecoes, propriedade);
  if (Object.keys(novas ?? {}).length === Object.keys(dados.excecoes).length) return false;
  const tr = trocarNota(state, onde, { ...dados, excecoes: novas ?? {} });
  if (!tr) return false;
  despacharComoPasso(view, tr);
  return true;
}
