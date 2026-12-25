// O traço de mel que mostra onde o trecho vai entrar, com o mouse em "Usar no texto" (R15d): em pé no lugar do cursor, se ele entra
// na frase; deitado embaixo do parágrafo, se é um bloco. Só desenho, numa camada solta dentro da folha.

import type { Editor } from "@tiptap/core";
import { useEffect, useImperativeHandle, useState, type Ref, type RefObject } from "react";
import type { ModeloResolvido } from "../modelos/tipos";
import { zoomDe } from "../pecas/zoom";
import { comoEntraria, type LugarDoTrecho, type TrechoAnotado } from "./usar-trecho";

export interface ControleDoTraco {
  mostrar: (texto: TrechoAnotado["texto"] | null) => void;
}

type Traco = { deitado: boolean; top: number; left: number; tamanho: number };

/** Metade do vão entre dois blocos do texto. */
const MEIO_VAO = 8;

function medir(editor: Editor, folha: HTMLElement, { pos, naFrase }: LugarDoTrecho): Traco | null {
  const r = folha.getBoundingClientRect();
  const topo = (y: number) => y - r.top + folha.scrollTop;
  const lado = (x: number) => x - r.left + folha.scrollLeft;
  try {
    if (naFrase) {
      const c = editor.view.coordsAtPos(pos, -1);
      return { deitado: false, top: topo(c.top), left: lado(c.left), tamanho: c.bottom - c.top };
    }
    const antes = editor.state.doc.resolve(pos).nodeBefore;
    const bloco = antes && (editor.view.nodeDOM(pos - antes.nodeSize) as HTMLElement | null)?.getBoundingClientRect?.();
    const texto = editor.view.dom.firstElementChild?.getBoundingClientRect();
    if (!texto) return null;
    const meioVao = MEIO_VAO * zoomDe(editor.view.dom);
    return { deitado: true, top: topo(bloco ? bloco.bottom + meioVao : texto.top - meioVao), left: lado(texto.left), tamanho: texto.width };
  } catch {
    // Sem medidas (os testes): nada a mostrar.
    return null;
  }
}

export function OndeOTrechoCai({ editor, folha, modelo, ref }: { editor: Editor; folha: RefObject<HTMLElement | null>; modelo: () => ModeloResolvido | null | undefined; ref: Ref<ControleDoTraco> }) {
  const [traco, setTraco] = useState<Traco | null>(null);
  useImperativeHandle(
    ref,
    () => ({
      mostrar: (texto) => {
        const m = modelo();
        const como = texto && m && !editor.isDestroyed ? comoEntraria(editor.state, texto, m) : null;
        setTraco(como && folha.current ? medir(editor, folha.current, como.lugar) : null);
      },
    }),
    [editor, folha, modelo],
  );
  // O texto mudou (o trecho entrou): o lugar já é outro.
  useEffect(() => {
    const sumir = () => setTraco(null);
    editor.on("update", sumir);
    return () => void editor.off("update", sumir);
  }, [editor]);
  if (!traco) return null;
  const { deitado, top, left, tamanho } = traco;
  return <div className="onde-o-trecho-cai" data-deitado={deitado ? "" : undefined} style={deitado ? { top, left, width: tamanho } : { top, left, height: tamanho }} aria-hidden="true" />;
}
