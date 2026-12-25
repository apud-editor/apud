// O texto mudou de tamanho na tela (R20b): o aviso que as peças presas a uma palavra ou a um bloco ouvem. As que só mostram ou
// escolhem (o menu, a lista, a dica, a janelinha de ajustar) fecham, como já fazem quando a tela rola; a de escrever acompanha
// a palavra e não fecha. Vem a cada quadro de uma pinça e outra vez quando o texto chega ao tamanho final.

export const TEXTO_MUDOU_DE_TAMANHO = "apud:texto-mudou-de-tamanho";

/** Quando foi a última vez, para não tomar por uma rolagem da pessoa a que o próprio zoom faz. */
let ultima = -Infinity;
/** A rolagem que o zoom faz chega como evento no quadro seguinte. */
const ROLAGEM_DO_ZOOM_MS = 120;

export function avisarQueOTextoMudouDeTamanho(): void {
  ultima = performance.now();
  window.dispatchEvent(new Event(TEXTO_MUDOU_DE_TAMANHO));
}

/** A rolagem de agora é a que o zoom fez para o ponto olhado não sair do lugar? */
export const rolouPeloZoom = (): boolean => performance.now() - ultima < ROLAGEM_DO_ZOOM_MS;

export function aoMudarDeTamanho(fazer: () => void): () => void {
  window.addEventListener(TEXTO_MUDOU_DE_TAMANHO, fazer);
  return () => window.removeEventListener(TEXTO_MUDOU_DE_TAMANHO, fazer);
}

/** Quanto o CSS aumenta este elemento (1 sem zoom). O que se mede na tela (`getBoundingClientRect`, o mouse) já vem aumentado; o
 *  que se lê do estilo e o que se escreve nele (`padding`, `clientWidth`, `top`, `translate`), não: é este número que passa de um
 *  para o outro. */
export const zoomDe = (el: Element | null | undefined): number => (el as (Element & { currentCSSZoom?: number }) | null | undefined)?.currentCSSZoom || 1;
