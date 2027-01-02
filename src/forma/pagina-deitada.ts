// A página deitada (R26a): a forma resolvida de quem está nela. O papel vira e as margens continuam cada uma no seu lado (a de cima
// em cima), numa coluna só, mesmo com o texto em duas. A figura e a tabela leem daqui a largura em que cabem, no PDF e no Word.

import { preguicoso } from "./preguicoso";
import type { FormaResolvida } from "./index";
import { larguraDoTextoDeitado } from "./tabelas";

/** O que se guarda, na altura da página, para a legenda e a fonte de uma figura que a encheria, em cm. */
export const DA_LEGENDA = 2.5;

/** A forma do modelo para as figuras e as tabelas que um trabalho em duas colunas põe no fim (R27o-7): uma por página, numa coluna só. */
export function formaDeUmaColuna(forma: FormaResolvida): FormaResolvida {
  const inteira = Object.create(forma) as FormaResolvida;
  preguicoso(inteira, "pagina", () => ({ ...forma.pagina, colunas: { duas: false } }));
  preguicoso(inteira, "ilustracoes", () => {
    const { tamanho, margens } = forma.pagina.impressa;
    // A imagem que enchia a coluna passa a encher a página: uma foto em pé não caberia de alto a baixo.
    return { ...forma.ilustracoes, alturaDaFigura: tamanho.altura - margens.superior - margens.inferior - DA_LEGENDA };
  });
  return inteira;
}

/** A forma do modelo para os blocos de uma página deitada. */
export function formaDeitada(forma: FormaResolvida): FormaResolvida {
  const deitada = Object.create(forma) as FormaResolvida;
  preguicoso(deitada, "pagina", () => {
    const { impressa } = forma.pagina;
    const { largura, altura } = impressa.tamanho;
    return { ...forma.pagina, impressa: { ...impressa, tamanho: { largura: altura, altura: largura } }, colunas: { duas: false } };
  });
  preguicoso(deitada, "ilustracoes", () => {
    const { tamanho, margens } = forma.pagina.impressa;
    return {
      ...forma.ilustracoes,
      larguraDoTexto: larguraDoTextoDeitado(forma.modelo),
      // A página ficou baixa: uma foto na largura toda não caberia de alto a baixo.
      alturaDaFigura: tamanho.largura - margens.superior - margens.inferior - DA_LEGENDA,
    };
  });
  return deitada;
}
