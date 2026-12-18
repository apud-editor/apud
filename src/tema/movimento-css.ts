// Ajuda dos testes de estilo (R6h-2): as regras que só valem com movimento (ou só sem) levam o atributo do <html> no
// seletor, dentro de `:where()` (que não pesa nada). Estas funções separam uma coisa da outra, para o teste conferir que
// "sem movimento nada anima". Não entra no programa: só os testes importam.

/** O começo do seletor de toda regra que só vale com movimento. */
export const COM_MOVIMENTO = ':where(html:not([data-movimento="reduzido"]))';
/** O começo do seletor de toda regra que só vale com o movimento reduzido. */
export const SEM_MOVIMENTO = ':where(html[data-movimento="reduzido"])';

/** Tira os `@keyframes` (eles só existem para quem anima; sem eles nada se mexe). */
export function semOsQuadros(css: string): string {
  let saida = css;
  for (let i = saida.indexOf("@keyframes"); i >= 0; i = saida.indexOf("@keyframes")) {
    let nivel = 0;
    let j = saida.indexOf("{", i);
    do {
      if (saida[j] === "{") nivel++;
      if (saida[j] === "}") nivel--;
      j++;
    } while (nivel > 0 && j < saida.length);
    saida = saida.slice(0, i) + saida.slice(j);
  }
  return saida;
}

/** Os comentários não contam. */
export const semOsComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** O CSS como ele vale para quem pediu menos movimento: sem as regras só de quem anima, sem os quadros das animações. */
export function comMovimentoReduzido(css: string): string {
  return semOsQuadros(semOsComentarios(css)).replace(/[^{}]*\{[^{}]*\}/g, (regra) => (regra.includes(COM_MOVIMENTO) ? "" : regra));
}

/** Só as regras de quem anima (as que levam o atributo no seletor). */
export function soAsRegrasQueAnimam(css: string): string {
  return (semOsComentarios(css).match(/[^{}]*\{[^{}]*\}/g) ?? []).filter((r) => r.includes(COM_MOVIMENTO)).join("\n");
}
