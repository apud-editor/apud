import type { ReactNode } from "react";

/** As letras dos botões de estilo (Negrito, Itálico, Sublinhado, Maiúsculas) no grupo de ligados; o nome inteiro vai na dica e no leitor de tela. */
export const LETRA_DO_ESTILO: Record<string, ReactNode> = {
  Negrito: <strong>B</strong>,
  Itálico: <em className="aj-letra-italico">I</em>,
  Sublinhado: <span className="aj-letra-sublinhado">U</span>,
  Maiúsculas: <span>AA</span>,
};
