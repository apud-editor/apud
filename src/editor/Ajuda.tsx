// O "?" pequeno (17e-A, item 7 da revisão de usabilidade): a explicação longa que a pessoa lê uma vez fica atrás dele, com o
// texto ao passar o mouse (e dito por inteiro a quem usa leitor de tela). A explicação curta fica escrita, numa linha.

/** Acima disto, a explicação não cabe numa linha da coluna da direita: vira um "?". */
export const EXPLICACAO_CURTA = 90;

/** O "?": o texto aparece ao passar o mouse; o leitor de tela lê o texto inteiro. */
export function Ajuda({ texto }: { texto: string }) {
  return (
    <span className="ajuda" role="img" tabIndex={0} data-dica={texto} aria-label={texto}>
      ?
    </span>
  );
}

/** Uma explicação: escrita, se cabe numa linha; senão, só o "?" (depois do nome a que ela pertence). */
export function ExplicacaoEmUmaLinha({ texto, classe = "dica-form" }: { texto: string; classe?: string }) {
  return texto.length <= EXPLICACAO_CURTA ? <p className={classe}>{texto}</p> : null;
}

/** O "?" da explicação longa, para pôr junto do nome (a legenda da escolha, o rótulo do grupo). Nada, se a explicação cabe numa linha. */
export function AjudaSeLonga({ texto }: { texto: string }) {
  return texto.length > EXPLICACAO_CURTA ? <Ajuda texto={texto} /> : null;
}
