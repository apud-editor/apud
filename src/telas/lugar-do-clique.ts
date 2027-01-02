// Onde a pessoa clicou, num texto parado que vai virar campo (R27o-6, item 45): a capa mostra o título como texto, o clique abre o campo,
// e o cursor tem de ficar na letra clicada, e não no fim. A conta é em letras: uma fórmula vale uma, e a passagem de uma linha para
// outra também, como nos campos.

/** O que não é do texto do campo: as notas ao lado dele e o nome da fórmula para o leitor de tela. */
const FORA = ".ap-so-leitor, .ab-peca-nota, .ab-selo-peca";

/** Quantas letras há antes do ponto, ou null se o ponto não é do texto ou se o texto parado não tem as `total` letras do campo. */
export function letraDoClique(caixa: Element | null, x: number, y: number, total: number): number | null {
  const doc = caixa?.ownerDocument;
  const ponto = doc?.caretPositionFromPoint?.(x, y);
  if (!caixa || !doc || !ponto || !caixa.contains(ponto.offsetNode)) return null;
  let letras = 0;
  let achado: number | null = null;
  const andar = (no: Node) => {
    if (no instanceof Element) {
      if (no.matches(FORA)) return;
      if (no.matches(".ab-peca-linha") && no.previousElementSibling) letras++;
      if (no.matches(".eq-amostra")) {
        if (no.contains(ponto.offsetNode)) {
          const r = no.getBoundingClientRect();
          achado = letras + (x > r.left + r.width / 2 ? 1 : 0);
        }
        letras++;
        return;
      }
    }
    if (no === ponto.offsetNode) {
      if (no.nodeType === 3) achado = letras + ponto.offset;
      else {
        // Entre dois pedaços: depois dos que vêm antes.
        Array.from(no.childNodes).forEach((f, i) => {
          if (i === ponto.offset) achado = letras;
          andar(f);
        });
        achado ??= letras;
        return;
      }
    }
    if (no.nodeType === 3) letras += (no as Text).length;
    else no.childNodes.forEach(andar);
  };
  andar(caixa);
  return letras === total ? achado : null;
}
