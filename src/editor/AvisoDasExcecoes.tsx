// O aviso das exceções "só este" que saem quando um bloco muda de tipo (etapa 3m-2; 17e-B, pendência 7a do Polimento).
//
// Fica junto do bloco que mudou, embaixo dele (como a janelinha da citação), com "Desfazer (Ctrl+Z)" ao lado. Antes
// flutuava no pé da tela, por cima do texto, e sumia em 10 s. Agora anda com o bloco quando a tela rola e some quando a
// pessoa volta a escrever, e não por tempo: quem estava lendo não perde o aviso.

import { useLayoutEffect, useRef, useState } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import type { EditorState } from "@tiptap/pm/state";
import { Icone } from "./icones";
import { ondeFica } from "./posicao";
import { posicaoDoRetangulo, topoLivre, useSeguirAAncora } from "./seguir";

/** O aviso na tela: a frase e onde está o bloco que mudou (a posição dele no texto). */
export interface AvisoDoTipo {
  frase: string;
  pos: number;
}

/** A posição do bloco do topo do texto em que a seleção está (onde o bloco que mudou de tipo ficou). */
export function posDoBlocoDaSelecao(estado: Pick<EditorState, "selection">): number {
  const { $from } = estado.selection;
  return $from.depth >= 1 ? $from.before(1) : $from.pos;
}

export function AvisoDasExcecoes({ editor, aviso, aoFechar }: { editor: EditorTipTap; aviso: AvisoDoTipo; aoFechar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const ancora = () => {
    try {
      return editor.view.nodeDOM(aviso.pos) as Element | null;
    } catch {
      return null;
    }
  };
  const [inicial] = useState(() => {
    const el = ancora();
    return el?.getBoundingClientRect ? posicaoDoRetangulo(el.getBoundingClientRect()) : null;
  });
  // Anda com o bloco quando a tela rola; com o bloco fora da vista, o aviso fecha.
  const posicao = useSeguirAAncora(inicial, ancora, caixa, aoFechar);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || !posicao) return;
    const r = el.getBoundingClientRect();
    const { x, y } = ondeFica(posicao, r.width, r.height, window.innerWidth, window.innerHeight, topoLivre());
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }, [posicao]);
  if (!posicao) return null;
  return (
    <div ref={caixa} className="aviso-das-excecoes" role="status">
      <span>{aviso.frase}</span>
      <button
        type="button"
        className="btn"
        onMouseDown={(ev) => {
          // O editor não perde o foco nem a seleção.
          ev.preventDefault();
          editor.chain().focus().undo().run();
        }}
      >
        Desfazer (Ctrl+Z)
      </button>
      <button type="button" className="fb" aria-label="Fechar o aviso" title="Fechar o aviso" onClick={aoFechar}>
        <Icone nome="fechar" tamanho={14} />
      </button>
    </div>
  );
}
