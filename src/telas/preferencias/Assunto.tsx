import { useId, type ReactNode, type Ref } from "react";
import Icone from "../../pecas/Icone";
import type { NomeDeIcone } from "../../pecas/funcoes";

/** Um assunto das Preferências: o ícone, o nome e as linhas. Ao lado do nome, o "?"; à direita, uma ação quieta. */
export function Assunto({ icone, titulo, ajuda, acao, secao, children, ...resto }: { icone: NomeDeIcone; titulo: string; ajuda?: ReactNode; acao?: ReactNode; secao?: Ref<HTMLElement>; children: ReactNode; "data-texto-na-tela"?: boolean }) {
  const id = useId();
  return (
    <section ref={secao} className="pf-assunto" aria-labelledby={id} {...resto}>
      <div className="pf-assunto__cabeca">
        <h3 className="pf-assunto__titulo">
          <Icone nome={icone} />
          <span id={id}>{titulo}</span>
        </h3>
        {ajuda}
        {acao ? <span className="pf-assunto__acao">{acao}</span> : null}
      </div>
      <div className="pf-assunto__linhas">{children}</div>
    </section>
  );
}
