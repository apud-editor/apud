// As teclas desenhadas (R11d): uma caixinha suave para cada tecla, e a ação ao lado. Um desenho só em todo o programa.
// A dica só aparece quando a tecla faz algo que a pessoa não adivinha: nem as setas de uma lista, nem o Enter que só escolhe
// a linha marcada, nem o Esc que só fecha ou volta (documentos/consulta/sistema-de-design.md, seção 5, "Teclas").
// Só ajuda de leitura: o que a tecla faz está nos ouvintes de cada janela.

import type { ReactNode } from "react";

/** Uma tecla sozinha, para o meio de uma frase ou dentro de um botão. */
export function Tecla({ children }: { children: ReactNode }) {
  return <kbd className="ap-tecla">{children}</kbd>;
}

/** Uma dica: a tecla (ou as teclas apertadas juntas, uma caixinha cada, sem "+") e o que ela faz. */
export type DicaDeTecla = readonly [teclas: string | readonly string[], acao: string];

/** A linha de dicas. Sem dicas, não desenha nada. */
export function Teclas({ dicas, className = "" }: { dicas: ReadonlyArray<DicaDeTecla>; className?: string }) {
  if (!dicas.length) return null;
  return (
    <p className={`ap-teclas ${className}`.trim()}>
      {dicas.map(([teclas, acao]) => {
        const lista = typeof teclas === "string" ? [teclas] : teclas;
        return (
          <span key={lista.join(" ")} className="ap-teclas__dica">
            <span className="ap-teclas__juntas">
              {lista.map((t) => (
                <Tecla key={t}>{t}</Tecla>
              ))}
            </span>{" "}
            {acao}
          </span>
        );
      })}
    </p>
  );
}
