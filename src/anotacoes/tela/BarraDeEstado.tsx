// A barra no pé da página de anotações (R15c), com o desenho da do trabalho: o que há na página e se já está guardado.

import { useSyncExternalStore } from "react";
import type { LojaDasAnotacoes } from "../guardada";
import type { BlocoDaAnotacao } from "../modelo";
import { contagem } from "./lista";

const plural = (n: number, um: string, varios: string) => (n === 0 ? [] : [n === 1 ? `1 ${um}` : `${n} ${varios}`]);

export function BarraDeEstado({ loja, blocos }: { loja: LojaDasAnotacoes; blocos: readonly BlocoDaAnotacao[] }) {
  const salvando = useSyncExternalStore((f) => loja.ouvirAGravacao(f), () => loja.salvando());
  const erro = useSyncExternalStore((f) => loja.ouvir(f), () => loja.erroAoGravar());
  const { citacoes, comentarios } = contagem(blocos);
  return (
    <footer className="md-estado an-estado">
      <span>{[...plural(citacoes, "citação", "citações"), ...plural(comentarios, "comentário", "comentários")].join(" · ")}</span>
      <span className="md-estado__resto" role="status">
        {erro ? (
          <span className="aviso aviso-erro" data-dica={`${erro.charAt(0).toUpperCase()}${erro.slice(1)}.`} tabIndex={0}>
            Não salvo
          </span>
        ) : (
          <span className="aviso aviso-com-ponto">
            <span className="mk-ponto" data-estado={salvando ? "salvando" : "salvo"} data-pulsa={salvando ? "sim" : "nao"} aria-hidden="true" />
            {salvando ? "Salvando…" : "Salvo"}
          </span>
        )}
      </span>
    </footer>
  );
}
