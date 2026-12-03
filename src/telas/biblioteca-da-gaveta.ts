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

/** O que a aba "Biblioteca" da tela inicial sabe dos trabalhos (5e-5): ainda lendo, lidos, ou a pasta não abriu. */
export type LeituraDosTrabalhos = { tipo: "lendo" } | { tipo: "lidos" } | { tipo: "falhou" };

/**
 * Por que o "Apagar" de uma obra da biblioteca está apagado; nulo quando se pode apagar. Só se apaga
 * a obra que nenhum trabalho usa, e sem ter lido os trabalhos não se sabe quais usam: um trabalho
 * que ainda tem a obra a traz de volta à biblioteca ao abrir.
 */
export function motivoDeNaoApagar(leitura: LeituraDosTrabalhos, usadaEmNomes: readonly string[] | undefined): string | null {
  if (leitura.tipo === "lendo") return "Lendo os trabalhos para ver se algum usa esta obra.";
  if (leitura.tipo === "falhou") return "Não consegui ler os trabalhos, e não sei se algum usa esta obra.";
  return usadaEmNomes && usadaEmNomes.length > 0 ? `Esta obra está em uso (${fraseDeUsadaEm(usadaEmNomes)}).` : null;
}
