import type { ReactNode } from "react";
import claro from "./vazio/vazio-claro.svg?raw";
import escuro from "./vazio/vazio-escuro.svg?raw";

type Props = {
  /** O título, no tamanho de quem manda: 18 px nas telas inteiras, 15 px em colunas e janelas. */
  titulo: string;
  /** 96 px nas telas inteiras (o padrão); 64 px em colunas e janelas. É sempre o mesmo desenho, reduzido por igual. */
  tamanho?: 96 | 64;
  /** Os botões, depois do título (`Botao` de 36 px na tela inteira, de 32 px na coluna). Pode não ter nenhum. */
  children?: ReactNode;
  /** Qual título de seção é este na tela (2 por padrão). */
  nivel?: 1 | 2 | 3 | 4;
};

/** O vazio ("a abelha saiu de casa"): o desenho parado, o título e os botões. Os dois arquivos são os de
 * documentos/consulta/reforma-visual/ (cópia em src/pecas/vazio/); cada tema mostra o seu, e a abelha só existe aqui. */
export function Vazio({ titulo, tamanho = 96, children, nivel = 2 }: Props) {
  const Titulo = `h${nivel}` as "h2";
  return (
    <section className="ap-vazio" data-tamanho={tamanho}>
      <div className="ap-vazio__desenho ap-vazio__desenho--claro" aria-hidden="true" dangerouslySetInnerHTML={{ __html: claro }} />
      <div className="ap-vazio__desenho ap-vazio__desenho--escuro" aria-hidden="true" dangerouslySetInnerHTML={{ __html: escuro }} />
      <Titulo className="ap-vazio__titulo">{titulo}</Titulo>
      {children ? <div className="ap-vazio__acoes">{children}</div> : null}
    </section>
  );
}
