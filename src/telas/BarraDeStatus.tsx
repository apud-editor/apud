import type { ReactNode } from "react";
import { textoDaBarra } from "./contagem-na-tela";

interface Props {
  /** As palavras do texto (do primeiro título até antes das referências, sem as notas). null: ainda não contou. */
  palavras: number | null;
  /** As palavras do trecho selecionado no texto, ou null sem seleção. */
  selecionadas: { noTexto: number; fora: number } | null;
  /** Abre a janela com a contagem por parte. */
  aoAbrirContagem: () => void;
  /** O "Salvo às 14:32" (a mesma peça de antes, que morava no alto da tela). */
  children: ReactNode;
}

/**
 * A barra de estado discreta (17c; decisão 32; iA Writer e Ulysses), embaixo da tela do trabalho: as palavras e o
 * "Salvo", com o ponto (a abelha). Clicar nas palavras abre a contagem por parte. Fica também no modo foco.
 * Desde a R6a: 30 px, `superficie`, a letra da interface (sistema-de-design.md, seção 4).
 * O clique do mouse não tira o cursor do texto: ao fechar a contagem, o teclado volta para ele (R18a).
 */
export default function BarraDeStatus({ palavras, selecionadas, aoAbrirContagem, children }: Props) {
  return (
    <footer className="md-estado" aria-label="Estado do trabalho">
      {palavras !== null && (
        <button type="button" className="md-estado__palavras" onMouseDown={(ev) => ev.preventDefault()} onClick={aoAbrirContagem} data-dica="Palavras do texto, sem a Abertura, as notas e os apêndices. Clique para ver por parte." aria-haspopup="dialog">
          {textoDaBarra(palavras, selecionadas)}
        </button>
      )}
      <span className="md-estado__resto">{children}</span>
    </footer>
  );
}
