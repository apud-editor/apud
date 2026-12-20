// O cartão de linhas das Configurações (R6k, aprovado pelo Francisco em 18/12/2026): o nome do grupo em cima, pequeno, e as
// linhas dentro de um cartão com borda, uma divisória leve entre elas. O mesmo jeito em todas as páginas da janela.

import type { ReactNode } from "react";

export default function CartaoDeLinhas({ titulo, nivel = 4, children, ...resto }: { titulo?: string; /** O nível do título: 4 nas Configurações; 3 na coluna do Editor de modelo, onde o título da coluna é o 2 (R8h). */ nivel?: 3 | 4; children: ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const Titulo = nivel === 3 ? "h3" : "h4";
  return (
    <section className="cfg-grupo" aria-label={titulo} {...resto}>
      {titulo && <Titulo className="cfg-grupo-titulo">{titulo}</Titulo>}
      <div className="cfg-cartao">{children}</div>
    </section>
  );
}
