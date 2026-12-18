// A aba "Biblioteca" da gaveta (5e-2) e da tela inicial (5e-5): os textos que dependem das contas.
// Só conta, sem tela.

/** "usada em Relato", "usada em Relato e Artigo", "usada em A, B e mais 2"; nenhum trabalho, nenhum texto. */
export function fraseDeUsadaEm(nomes: readonly string[] | undefined): string | null {
  if (!nomes || nomes.length === 0) return null;
  if (nomes.length === 1) return `usada em ${nomes[0]}`;
  if (nomes.length === 2) return `usada em ${nomes[0]} e ${nomes[1]}`;
  const resto = nomes.length - 2;
  return `usada em ${nomes[0]}, ${nomes[1]} e mais ${resto}`;
}
