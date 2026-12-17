// Andar pelas setas numa lista de cartões ou de linhas (M-73): a lista é uma parada só do Tab, e as setas, Home e End
// andam dentro dela. Na grade, ↑ e ↓ pulam uma linha de cartões (as colunas saem do que está desenhado).

/** O próximo índice para a tecla, ou nulo se a tecla não anda. */
export function proximoIndice(tecla: string, atual: number, total: number, colunas: number): number | null {
  if (total <= 0) return null;
  const c = Math.max(1, colunas);
  switch (tecla) {
    case "ArrowRight":
      return Math.min(atual + 1, total - 1);
    case "ArrowLeft":
      return Math.max(atual - 1, 0);
    case "ArrowDown":
      return atual + c < total ? atual + c : atual;
    case "ArrowUp":
      return atual - c >= 0 ? atual - c : atual;
    case "Home":
      return 0;
    case "End":
      return total - 1;
    default:
      return null;
  }
}

/** Quantas colunas a grade tem: os itens que estão na mesma altura do primeiro. */
export function colunasDaGrade(itens: HTMLElement[]): number {
  if (!itens.length) return 1;
  const topo = itens[0].getBoundingClientRect().top;
  const n = itens.filter((i) => Math.abs(i.getBoundingClientRect().top - topo) < 2).length;
  return Math.max(1, n);
}
