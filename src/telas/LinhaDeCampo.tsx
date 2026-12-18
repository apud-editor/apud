// Uma linha de campo nas Configurações › Dados (R6m-1): o nome à esquerda, o campo à direita, e embaixo a explicação pequena
// (`pc-nota`) ou o erro. Com `cheia`, o campo desce para uma linha inteira (textos longos, listas de nomes).
// Mesma estrutura das outras linhas da janela (`pc-linha`), dentro de um `CartaoDeLinhas`.

import type { ReactNode } from "react";

export function LinhaDeCampo({
  id,
  rotulo,
  dica,
  erro,
  cheia,
  children,
}: {
  /** O `id` do campo: o nome é o `label` dele. Sem ele, o nome é só um texto (uma lista de campos). */
  id?: string;
  rotulo: string;
  dica?: ReactNode;
  erro?: string;
  cheia?: boolean;
  children: ReactNode;
}) {
  const idDoErro = id ? `${id}-erro` : undefined;
  return (
    <div className="pc-linha cfg-linha dd-linha" data-cheia={cheia ? "" : undefined}>
      <div className="pc-rotulo-linha">
        {id ? (
          <label htmlFor={id} className="pc-rotulo">
            {rotulo}
          </label>
        ) : (
          <span className="pc-rotulo">{rotulo}</span>
        )}
      </div>
      <div className="pc-controle">{children}</div>
      {dica && <p className="pc-nota">{dica}</p>}
      {erro && (
        <p className="dd-erro" id={idDoErro} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
