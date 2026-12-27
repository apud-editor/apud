/**
 * A prévia de um trabalho grande vira um SVG com dezenas de milhares de peças
 * (um trabalho de 38 páginas tem mais de 100 mil). Colocar tudo na tela de uma
 * vez trava a janela por mais de um segundo, e o ponto do carregando para junto.
 * Então o SVG é dividido: a tela recebe só o "esqueleto" (as páginas vazias, no
 * lugar certo) e o conteúdo de cada página entra quando ela chega perto de ser vista.
 */

export interface PaginasDoSvg {
  /** O SVG com todas as páginas, mas sem o conteúdo delas. */
  esqueleto: string;
  /** O que vai dentro de cada página (na mesma ordem do esqueleto). */
  conteudos: string[];
}

const COMECO_DA_PAGINA = '<g class="typst-page"';

/** O tamanho do papel de cada página do SVG, em pt. */
export const papeisDoSvg = (svg: string): { largura: number; altura: number }[] =>
  [...svg.matchAll(/<g class="typst-page"[^>]*?data-page-width="([\d.]+)"[^>]*?data-page-height="([\d.]+)"/g)].map(([, l, a]) => ({ largura: Number(l), altura: Number(a) }));

/** Divide o SVG do Typst em esqueleto + conteúdo de cada página. Devolve null se não reconhecer a forma (aí a tela recebe o SVG inteiro, como antes). */
export function dividirPaginas(svg: string): PaginasDoSvg | null {
  const fimDoSvg = svg.lastIndexOf("</svg>");
  const primeira = svg.indexOf(COMECO_DA_PAGINA);
  if (fimDoSvg < 0 || primeira < 0) return null;
  const inicios: number[] = [];
  for (let i = primeira; i >= 0 && i < fimDoSvg; i = svg.indexOf(COMECO_DA_PAGINA, i + COMECO_DA_PAGINA.length)) inicios.push(i);
  let esqueleto = svg.slice(0, primeira);
  const conteudos: string[] = [];
  for (let n = 0; n < inicios.length; n++) {
    const pagina = svg.slice(inicios[n], n + 1 < inicios.length ? inicios[n + 1] : fimDoSvg);
    const fimDaAbertura = pagina.indexOf(">");
    if (fimDaAbertura < 0 || !pagina.endsWith("</g>")) return null;
    esqueleto += pagina.slice(0, fimDaAbertura + 1) + "</g>";
    conteudos.push(pagina.slice(fimDaAbertura + 1, pagina.length - "</g>".length));
  }
  return { esqueleto: esqueleto + svg.slice(fimDoSvg), conteudos };
}

/**
 * Quais páginas precisam de conteúdo agora: as que estão na janela de rolagem
 * ou a menos de `margem` px dela. Medidas em px da tela; as alturas das folhas,
 * em pt (a escala converte).
 */
export function paginasParaMontar(
  alturas: number[],
  espaco: number,
  escala: number,
  topoDoDesenho: number,
  rolagem: number,
  alturaDaJanela: number,
  margem: number,
): number[] {
  const indices: number[] = [];
  let topo = topoDoDesenho;
  for (let i = 0; i < alturas.length; i++) {
    const fundo = topo + alturas[i] * escala;
    if (fundo >= rolagem - margem && topo <= rolagem + alturaDaJanela + margem) indices.push(i);
    topo = fundo + espaco * escala;
  }
  return indices;
}

/**
 * Em que página a pessoa está olhando (1 a N; 0 sem páginas): a que está a um terço da janela, contando de cima. Entre duas
 * páginas, a de baixo. As medidas são as de `paginasParaMontar`.
 */
export function paginaNaTela(alturas: number[], espaco: number, escala: number, topoDoDesenho: number, rolagem: number, alturaDaJanela: number): number {
  if (alturas.length === 0) return 0;
  const ponto = rolagem + alturaDaJanela / 3;
  let topo = topoDoDesenho;
  for (let i = 0; i < alturas.length; i++) {
    const fundo = topo + alturas[i] * escala;
    if (ponto <= fundo) return i + 1;
    topo = fundo + espaco * escala;
  }
  return alturas.length;
}
