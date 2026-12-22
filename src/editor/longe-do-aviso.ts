// W40: o aviso do canto de baixo não fica por cima da linha em que a pessoa escreve. Quando um aviso aparece e a linha do
// cursor está embaixo dele, o texto rola só o que falta para ela ficar acima do aviso; enquanto o aviso está à mostra, a
// margem de baixo da rolagem do editor (o `scrollMargin` do ProseMirror) passa a ser a altura dele, e a escrita na última
// linha da tela também não desce para baixo do aviso. Sem aviso, volta a margem de sempre.

export type Caixa = { top: number; bottom: number; left: number; right: number };

/** O espaço entre a linha do cursor e o alto do aviso. */
export const FOLGA_DO_AVISO = 8;

const seCruzam = (a: Caixa, b: Caixa) => a.left < b.right && b.left < a.right;

/**
 * A margem de baixo da rolagem com o aviso à mostra: do alto do aviso (menos a folga) até o pé da área que rola. Zero (a de
 * sempre fica) quando o aviso não está sobre o texto: ao lado dele, ou fora da área que rola.
 */
export function margemPorCausaDoAviso(aviso: Caixa | null, area: Caixa, texto: Caixa): number {
  if (!aviso || !seCruzam(aviso, texto) || aviso.top >= area.bottom || aviso.bottom <= area.top) return 0;
  return Math.max(0, Math.ceil(area.bottom - aviso.top + FOLGA_DO_AVISO));
}

/** Quanto o texto rola para a linha do cursor sair de baixo do aviso (zero se ela já está acima, ou se o aviso não a cobre). */
export function quantoRolarPorCausaDoAviso(aviso: Caixa | null, cursor: Caixa, texto: Caixa): number {
  if (!aviso || !seCruzam(aviso, texto)) return 0;
  if (cursor.bottom <= aviso.top - FOLGA_DO_AVISO || cursor.top >= aviso.bottom) return 0;
  return Math.ceil(cursor.bottom - (aviso.top - FOLGA_DO_AVISO));
}

/** R14b: a folga embaixo do cursor, três ou quatro linhas: o texto sobe antes de a linha que se escreve chegar ao pé. */
export const FOLGA_EMBAIXO_DO_CURSOR = 96;

/** A margem de baixo da rolagem do editor: a folga de sempre, ou a do aviso, se ele pede mais. */
export const margemDeBaixo = (porCausaDoAviso: number) => Math.max(FOLGA_EMBAIXO_DO_CURSOR, porCausaDoAviso);
