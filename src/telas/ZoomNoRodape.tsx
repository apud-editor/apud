import { aumentarOTexto, diminuirOTexto, MAIOR_ZOOM, MENOR_ZOOM, tamanhoNormalDoTexto, useZoomMostrado } from "./zoom-do-texto";
import { ATALHOS_DO_ZOOM } from "./atalhos";

/**
 * O zoom do texto no rodapé (R20b): − 100% +, na letra dele. Os sinais andam pelos degraus e se apagam no limite; o número volta
 * a 100% e acompanha a pinça. Mora aqui, e não na barra de ferramentas, para ninguém o tomar pelo tamanho da letra do trabalho.
 * O clique não tira o cursor do texto, como no contador de palavras; nem no sinal apagado, que por isso é `aria-disabled`: um botão
 * `disabled` não avisa do clique, e o foco se perderia.
 */
export default function ZoomNoRodape() {
  const zoom = useZoomMostrado();
  const semTirarOCursor = (ev: React.MouseEvent) => ev.preventDefault();
  return (
    <span className="md-zoom" role="group" aria-label="Tamanho do texto na tela">
      <button type="button" className="md-zoom__passo" aria-disabled={zoom <= MENOR_ZOOM} onMouseDown={semTirarOCursor} onClick={diminuirOTexto} aria-label="Diminuir o texto na tela" data-dica={`Diminuir o texto na tela (${ATALHOS_DO_ZOOM.diminuir})`}>
        −
      </button>
      <button type="button" className="md-zoom__numero" onMouseDown={semTirarOCursor} onClick={tamanhoNormalDoTexto} aria-label={`${zoom}%. Voltar ao tamanho normal`} data-dica={`Voltar ao tamanho normal (${ATALHOS_DO_ZOOM.normal})`}>
        {zoom}%
      </button>
      <button type="button" className="md-zoom__passo" aria-disabled={zoom >= MAIOR_ZOOM} onMouseDown={semTirarOCursor} onClick={aumentarOTexto} aria-label="Aumentar o texto na tela" data-dica={`Aumentar o texto na tela (${ATALHOS_DO_ZOOM.aumentar})`}>
        +
      </button>
    </span>
  );
}
