// O cartão de linhas das Configurações (R6k, aprovado pelo Francisco em 18/12/2026): o nome do grupo em cima, pequeno, e as
// linhas dentro de um cartão com borda, uma divisória leve entre elas. O mesmo jeito em todas as páginas da janela.

import type { ReactNode } from "react";

export default function CartaoDeLinhas({ titulo, children, ...resto }: { titulo?: string; children: ReactNode } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className="cfg-grupo" aria-label={titulo} {...resto}>
      {titulo && <h4 className="cfg-grupo-titulo">{titulo}</h4>}
      <div className="cfg-cartao">{children}</div>
    </section>
  );
}
