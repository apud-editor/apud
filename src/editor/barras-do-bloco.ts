// As barras do bloco onde o cursor está (a da figura e da tabela, a da página em branco, a do índice) flutuam sobre o alto do
// texto (17e-C, item 3): elas não empurram o texto, que não pula ao entrar e sair de uma tabela. O preço é que cobrem a faixa
// de cima da folha; esta conta diz quanto rolar para a linha do cursor não ficar escondida debaixo delas.

/** O respiro, em px, entre a barra e a linha do cursor. */
export const RESPIRO_DA_BARRA = 8;

/**
 * Quantos px o texto precisa descer (a folha rola para cima) para o cursor não ficar sob a barra. 0 quando ele já está à vista
 * (abaixo da barra) ou quando está acima do alto da folha, rolado para fora: aí a pessoa não está olhando para ele.
 */
export function quantoDescerOTexto(topoDoCursor: number, topoDaFolha: number, alturaDaBarra: number, respiro = RESPIRO_DA_BARRA): number {
  const limite = topoDaFolha + alturaDaBarra + respiro;
  if (topoDoCursor >= limite || topoDoCursor < topoDaFolha) return 0;
  return limite - topoDoCursor;
}
