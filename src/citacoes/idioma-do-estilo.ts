// O idioma da lista de referências (3n-3a; ideia 14 da decisão 37): num
// trabalho em outro idioma, o citeproc-js monta a lista com os termos do
// idioma ("Available at", "ed.", "Accessed"), nos estilos do Apud e nos
// importados. Em português, nada muda: o "pt-BR" de sempre.
//
// O idioma vai dentro do próprio estilo, num comentário que a norma do
// trabalho escreve (modelos/norma.ts): assim o estilo, que já é a chave da
// memória dos motores (lista.ts) e o que o worker recebe, leva o idioma junto,
// sem mudar as mensagens do worker.

import { escaparXml } from "./por-cima";

const MARCA = /<!-- idioma do trabalho: ([A-Za-z]{2,3}(?:-[A-Za-z]{2})?) -->/;

/** O idioma dos termos do CSL com que o estilo monta: o da marca ou, sem ela, o pt-BR. */
export const idiomaDoEstilo = (csl: string): string => csl.match(MARCA)?.[1] ?? "pt-BR";

const desescapar = (t: string) => t.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/**
 * O estilo num trabalho em outro idioma:
 *   - a marca do idioma, logo depois do <style>;
 *   - as palavras que o estilo escreve direto (`<text value="Versão"/>`, no
 *     estilo da ABNT), traduzidas pela tabela do modelo. Uma palavra fora da
 *     tabela (o [S. l.] latino) fica como está;
 *   - os termos do bloco do pt-BR que o estilo traz (o da ABNT: "In", "p.",
 *     "Disponível em:", os meses), num bloco do idioma, traduzidos: só os que a
 *     tabela conhece e os sem letras (o "-" entre as páginas). Os outros ("org.", "v.", "Tradução:") ficam com os termos
 *     do idioma (os do arquivo de termos do CSL: "ed.", "vol.").
 *   - o dia e o mês que o estilo da APA do Apud escreve em português ("3 de
 *     julho", `<date-part name="day" suffix=" de "/>` e o mês), na ordem e com
 *     o separador da data por extenso do idioma (`molde`, "{mês} {dia}, {ano}":
 *     "July 3").
 * `naTabela` dá a palavra no idioma, ou undefined fora da tabela.
 */
export function estiloNoIdioma(csl: string, idioma: string, naTabela: (p: string) => string | undefined, molde?: string): string {
  const traduzir = (texto: string) => {
    // Um termo sem letras (o "-" entre as páginas da ABNT) vale em qualquer idioma.
    if (!/\p{L}/u.test(texto)) return texto;
    const t = naTabela(desescapar(texto));
    return t === undefined ? undefined : escaparXml(t);
  };
  let traduzido = csl.replace(/(<text\b[^>]*?\bvalue=")([^"]*)(")/g, (tudo: string, antes: string, valor: string, depois: string) => {
    const t = traduzir(valor);
    return t === undefined ? tudo : antes + t + depois;
  });
  traduzido = comOsTermosDoPortugues(traduzido, idioma, traduzir);
  const diaEMes = molde ? diaEMesNoMolde(molde) : undefined;
  if (diaEMes) traduzido = traduzido.replace(/<date-part name="day" suffix=" de "\/>(\s*)<date-part name="month"\/>/g, (_, espaco: string) => diaEMes.replace("\n", espaco));
  const estilo = traduzido.match(/<style\b[^>]*>/);
  if (!estilo || estilo.index === undefined) return traduzido;
  const fim = estilo.index + estilo[0].length;
  return `${traduzido.slice(0, fim)}\n  <!-- idioma do trabalho: ${idioma} -->${traduzido.slice(fim)}`;
}

/** O dia e o mês na ordem do molde ("{mês} {dia}, {ano}" → o mês, um espaço e o dia), com "\n" entre as duas partes. */
function diaEMesNoMolde(molde: string): string | undefined {
  const dia = molde.indexOf("{dia}");
  const mes = molde.indexOf("{mês}");
  if (dia < 0 || mes < 0) return undefined;
  const [primeiro, segundo] = dia < mes ? ["day", "month"] : ["month", "day"];
  const entre = dia < mes ? molde.slice(dia + "{dia}".length, mes) : molde.slice(mes + "{mês}".length, dia);
  return `<date-part name="${primeiro}" suffix="${escaparXml(entre)}"/>\n<date-part name="${segundo}"/>`;
}

/** Os termos do bloco do pt-BR, traduzidos, num bloco novo do idioma logo antes dele (se o estilo ainda não tem um). */
function comOsTermosDoPortugues(csl: string, idioma: string, traduzir: (t: string) => string | undefined): string {
  const bloco = csl.match(/<locale\b[^>]*\bxml:lang="pt-BR"[^>]*>([\s\S]*?)<\/locale>/);
  if (!bloco || bloco.index === undefined || new RegExp(`<locale\\b[^>]*\\bxml:lang="${idioma}"`).test(csl)) return csl;
  const termos: string[] = [];
  for (const termo of bloco[1].matchAll(/<term\b([^>]*[^/])?>([\s\S]*?)<\/term>/g)) {
    const [, atributos = "", dentro] = termo;
    const partes = [...dentro.matchAll(/<(single|multiple)>([^<]*)<\/\1>/g)];
    if (partes.length) {
      const traduzidas = partes.map(([, tipo, t]) => [tipo, traduzir(t)] as const);
      if (traduzidas.some(([, t]) => t === undefined)) continue;
      termos.push(`<term${atributos}>${traduzidas.map(([tipo, t]) => `<${tipo}>${t}</${tipo}>`).join("")}</term>`);
    } else if (!/</.test(dentro)) {
      const t = traduzir(dentro);
      if (t !== undefined) termos.push(`<term${atributos}>${t}</term>`);
    }
  }
  if (!termos.length) return csl;
  const novo = `<locale xml:lang="${idioma}">\n    <terms>\n${termos.map((t) => `      ${t}`).join("\n")}\n    </terms>\n  </locale>\n  `;
  return csl.slice(0, bloco.index) + novo + csl.slice(bloco.index);
}
