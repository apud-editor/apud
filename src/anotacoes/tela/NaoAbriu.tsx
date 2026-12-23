// O que se mostra no lugar das anotações que não abriram (R15c).

import type { ReactNode } from "react";
import Icone from "../../pecas/Icone";

/** O cartão no lugar do que não abriu, no desenho do da Biblioteca. */
export function NaoAbriu({ titulo, erro, children }: { titulo: string; erro: string; children: ReactNode }) {
  return (
    <section className="ob-indisp" aria-labelledby="an-nao-abriu">
      <span className="ob-indisp__icone">
        <Icone nome="aviso" />
      </span>
      <h2 id="an-nao-abriu" className="ob-indisp__titulo">
        {titulo}
      </h2>
      <p className="ob-indisp__texto">
        {erro.charAt(0).toUpperCase() + erro.slice(1)}. {titulo === "Esta página não abriu" ? "O arquivo continua como está, e as outras páginas funcionam." : "Os arquivos continuam como estão."}
      </p>
      {children}
    </section>
  );
}
