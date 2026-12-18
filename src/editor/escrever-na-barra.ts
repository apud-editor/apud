// Escrever o que a barra escolhe, no bloco do cursor (R6k): "só este" grava a exceção no próprio bloco (ou na nota), num
// passo sozinho do Ctrl+Z (R6k-2), e devolve o "Desfazer" do aviso; "todos os iguais" vai pelo `aoMudarTodos` da tela do trabalho (as escolhas do trabalho).
// A conta de onde cada campo escreve é de `campos-da-barra.ts`; aqui só se mexe no documento.

import type { Editor as EditorTipTap } from "@tiptap/react";
import type { Excecoes, NotaDeRodape } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { notaSelecionada, trocarNota } from "./notas";
import { escreverSoEste, type BlocoAjustavel, type Escrita } from "./janelinha";
import { desfazerOPasso, despacharComoPasso } from "./historico-unico";

/** Onde fica o bloco do cursor: a posição dele no documento e, na nota de rodapé, a nota. */
export interface LugarDoBloco {
  pos: number;
  nota: NotaDeRodape | null;
  /** O tipo do nó (para o "desfazer" não escrever noutro bloco, se o texto andou). */
  tipo: string;
}

/** O bloco do cursor (o de nível mais alto) ou a nota selecionada. */
export function lugarDoBloco(editor: EditorTipTap): LugarDoBloco | null {
  const nota = notaSelecionada(editor.state);
  if (nota) return { pos: nota.pos, nota: nota.nota, tipo: editor.state.doc.nodeAt(nota.pos)?.type.name ?? "" };
  const { doc, selection } = editor.state;
  const indice = selection.$from.index(0);
  if (indice >= doc.childCount) return null;
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  return { pos, nota: null, tipo: doc.child(indice).type.name };
}

/**
 * Grava as exceções (ou tira todas, com `undefined`) no bloco ou na nota que estão em `lugar`. É um passo sozinho no
 * Ctrl+Z (R6k-2); devolve a marca dele, ou null se o bloco não está mais lá.
 */
function gravarExcecoes(editor: EditorTipTap, lugar: LugarDoBloco, excecoes: Excecoes | undefined): number | null {
  const { state, view } = editor;
  if (state.doc.nodeAt(lugar.pos)?.type.name !== lugar.tipo) return null;
  if (lugar.nota) {
    const tr = trocarNota(state, lugar.pos, { ...lugar.nota, excecoes: excecoes ?? {} });
    return tr ? despacharComoPasso(view, tr) : null;
  }
  const no = state.doc.nodeAt(lugar.pos);
  if (!no) return null;
  return despacharComoPasso(view, state.tr.setNodeMarkup(lugar.pos, undefined, { ...no.attrs, excecoes: excecoes ?? null }));
}

/** `desfazer` é o do "Desfazer" do aviso: devolve false (e não desfaz nada) se a pessoa já fez outra coisa depois. */
export type ResultadoDaBarra = { ok: true; avisos: string[]; desfazer: () => boolean } | { ok: false; erro: string };

/** "Só este": escreve a exceção no bloco do cursor. `desfazer` desfaz só esta mudança, se ela ainda for a última (R6k-2). */
export function escreverSoEsteNoBloco(editor: EditorTipTap, modelo: ModeloResolvido, bloco: BlocoAjustavel, escrita: Escrita): ResultadoDaBarra {
  const lugar = lugarDoBloco(editor);
  if (!lugar) return { ok: false, erro: "Coloque o cursor num bloco." };
  const r = escreverSoEste(modelo, bloco, escrita);
  if (!r.ok) return r;
  const marca = gravarExcecoes(editor, lugar, r.excecoes);
  if (marca === null) return { ok: false, erro: "Não foi possível mudar este bloco." };
  return { ok: true, avisos: r.avisos, desfazer: () => !editor.isDestroyed && desfazerOPasso(editor.view, marca) };
}
