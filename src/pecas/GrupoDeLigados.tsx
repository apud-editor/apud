import type { ReactNode } from "react";

export type LigadoDoGrupo = {
  /** O nome para o leitor de tela e para a dica do mouse ("Negrito"). */
  nome: string;
  /** O que se vê no botão: a letra ("B"), já com o jeito dela (negrito, itálico…). */
  conteudo: ReactNode;
  ligado: boolean;
  aoAlternar: () => void;
};

type Props = {
  /** O nome do grupo, para o leitor de tela ("Estilo"). */
  rotulo: string;
  itens: LigadoDoGrupo[];
  /** Tudo parado (a regra está desligada por outra: os botões ficam sem resposta). */
  desabilitado?: boolean;
};

/**
 * O grupo de botões que ligam e desligam (R6m-1, polimento; aprovado pelo Francisco em 18/12/2026): Negrito, Itálico,
 * Sublinhado e Maiúsculas lado a lado, na mesma faixa cinza da escolha entre poucas. Diferente dela, cada botão liga e
 * desliga por conta própria (vários podem estar ligados); o ligado é branco, em relevo, peso 600. Regras:
 * `documentos/consulta/sistema-de-design.md`, seção 5.
 */
export function GrupoDeLigados({ rotulo, itens, desabilitado }: Props) {
  return (
    <div className="ap-grupo-de-ligados" role="group" aria-label={rotulo}>
      {itens.map((i) => (
        <button key={i.nome} type="button" className="ap-grupo-de-ligados__botao" disabled={desabilitado} aria-pressed={i.ligado} aria-label={i.nome} data-dica={i.nome} onClick={i.aoAlternar}>
          {i.conteudo}
        </button>
      ))}
    </div>
  );
}
