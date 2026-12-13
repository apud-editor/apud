// O lugar das barras do bloco (17e-C, item 3): um quadro solto no alto da área de trabalho (por cima da Estrutura e do texto, até
// a borda do texto), de onde as barras caem sem empurrar nada: o texto não pula ao entrar e sair de uma tabela. Vazio, ele tem
// altura zero. Quando uma barra aparece e cobre a linha do cursor, a folha rola o pouco que for preciso.

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Editor } from "@tiptap/react";
import { quantoDescerOTexto } from "./barras-do-bloco";

/** Vai dentro do `.colunas`, junto da Estrutura e da folha do texto (a folha é a irmã `.folha`). */
export default function BarrasDoBloco({ editor, children }: { editor: Editor | null; children: ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);
  // A seleção do editor sobrevive quando o foco sai do texto. Com o foco na Abertura (ou em outra peça da folha que não é o
  // texto), a barra do bloco que ficou selecionado sairia de cima dela e do clique dela (R2d-2, M-14).
  const [foraDoTexto, setForaDoTexto] = useState(false);

  useEffect(() => {
    const folha = raiz.current?.parentElement?.querySelector<HTMLElement>(":scope > .folha");
    if (!folha || !editor) return;
    const olhar = (ev: FocusEvent) => {
      const alvo = ev.target;
      setForaDoTexto(alvo instanceof Node && folha.contains(alvo) && !editor.view.dom.contains(alvo));
    };
    document.addEventListener("focusin", olhar);
    return () => document.removeEventListener("focusin", olhar);
  }, [editor]);

  useEffect(() => {
    const el = raiz.current;
    const colunas = el?.parentElement;
    const folha = colunas?.querySelector<HTMLElement>(":scope > .folha");
    if (!el || !colunas || !folha || typeof ResizeObserver === "undefined") return;
    // A barra vai da borda de esquerda da área até a borda de direita do texto: a coluna de ícones e a Prévia, se abertas, ficam livres.
    const ajustarOLado = () => {
      el.style.right = `${Math.max(0, colunas.getBoundingClientRect().right - folha.getBoundingClientRect().right)}px`;
    };
    // Uma barra apareceu (ou mudou de altura) e cobre o cursor: o texto desce o pouco que for preciso.
    const verOCursor = () => {
      const altura = el.offsetHeight;
      if (!altura || !editor) return;
      try {
        const topo = editor.view.coordsAtPos(editor.state.selection.head).top;
        const descer = quantoDescerOTexto(topo, folha.getBoundingClientRect().top, altura);
        if (descer) folha.scrollTop -= descer;
      } catch {
        // O cursor ainda não tem lugar na tela (o editor está sendo montado ou trocado): não há o que rolar.
      }
    };
    ajustarOLado();
    const olhoDoLado = new ResizeObserver(ajustarOLado);
    olhoDoLado.observe(colunas);
    olhoDoLado.observe(folha);
    const olhoDaAltura = new ResizeObserver(verOCursor);
    olhoDaAltura.observe(el);
    return () => {
      olhoDoLado.disconnect();
      olhoDaAltura.disconnect();
    };
  }, [editor]);

  return (
    <div className="contexto-flutuante" ref={raiz} hidden={foraDoTexto}>
      {children}
    </div>
  );
}
