// A prévia acompanha o cursor: as contas, em funções puras (testadas sem navegador).
//
// O conversor põe, só na prévia, uma marca antes de cada bloco do texto, e o
// motor diz onde cada marca ficou: (bloco, página, altura em pt desde o topo da
// página). Com isso a prévia sabe em que página está o bloco do cursor.

/** [bloco, página (a partir de 1), altura em pt desde o topo da página]. */
export type PosicaoDoBloco = [number, number, number];

/**
 * Onde está o bloco do cursor. Um bloco sem marca (parágrafo vazio, por exemplo)
 * fica onde está o último bloco marcado antes dele; antes de todos, no primeiro.
 */
export function lugarDoBloco(posicoes: PosicaoDoBloco[], indice: number): { pagina: number; y: number } | null {
  if (posicoes.length === 0) return null;
  // R27o-7: uma figura ou uma tabela que sai no fim do trabalho está longe do lugar dela no texto: só ela mesma a acha ali, e não o
  // parágrafo vazio que vem depois dela.
  const emOrdem = [...posicoes].sort((a, b) => a[0] - b[0]);
  const longe = new Set<PosicaoDoBloco>();
  for (let i = emOrdem.length - 1, primeira = Infinity, depois = Infinity; i >= 0; i--) {
    if (emOrdem[i][0] !== emOrdem[i + 1]?.[0]) depois = primeira;
    if (depois < emOrdem[i][1]) longe.add(emOrdem[i]);
    primeira = Math.min(primeira, emOrdem[i][1]);
  }
  const noFim = (p: PosicaoDoBloco) => p[0] !== indice && longe.has(p);
  let achado = posicoes[0];
  for (const p of posicoes) {
    if (p[0] <= indice && p[0] >= achado[0] && !noFim(p)) achado = p;
  }
  if (achado[0] > indice) achado = posicoes[0];
  return { pagina: achado[1], y: achado[2] };
}

/**
 * A altura, no desenho da prévia (em pt), de um ponto de uma página: as páginas
 * vêm uma embaixo da outra, com `espaco` entre elas.
 */
export function alturaNaPrevia(alturasDasPaginas: number[], espaco: number, pagina: number, y: number): number {
  let topo = 0;
  for (let i = 0; i < pagina - 1 && i < alturasDasPaginas.length; i++) topo += alturasDasPaginas[i] + espaco;
  return topo + y;
}

/** Uma folha no desenho da Prévia: onde ela começa, o tamanho com que aparece e a escala dela sobre o tamanho do papel. */
export interface FolhaNoDesenho {
  topo: number;
  largura: number;
  altura: number;
  escala: number;
}

/**
 * As folhas no desenho, uma embaixo da outra, todas na mesma largura (R26a): a deitada encolhe até a das outras, e as em pé ficam
 * do tamanho de sempre. A medida do desenho é a da folha mais estreita. As alturas de `paginaNaTela`, `paginasParaMontar` e
 * `alturaNaPrevia` são as daqui, e um ponto da página entra nelas multiplicado pela escala da folha dele.
 */
export function folhasNoDesenho(papeis: readonly { largura: number; altura: number }[], espaco: number): { largura: number; altura: number; folhas: FolhaNoDesenho[] } {
  const largura = Math.min(...papeis.map((x) => x.largura));
  let topo = 0;
  const folhas = papeis.map((papel) => {
    const escala = papel.largura > 0 ? largura / papel.largura : 1;
    const folha = { topo, largura, altura: papel.altura * escala, escala };
    topo += folha.altura + espaco;
    return folha;
  });
  return { largura: papeis.length ? largura : 0, altura: Math.max(0, topo - espaco), folhas };
}

/**
 * Quantas páginas cada página deitada do texto ocupou nesta montagem (R26a), na ordem delas: as folhas deitadas seguidas, da do
 * primeiro bloco dela até a do primeiro da seguinte. `blocos` são os do texto, na ordem das marcas; zero quando ela não saiu.
 */
export function paginasDasDeitadas(blocos: readonly { deitada?: true }[], posicoes: readonly PosicaoDoBloco[], papeis: readonly { largura: number; altura: number }[]): number[] {
  const deitado = (pagina: number) => !!papeis[pagina - 1] && papeis[pagina - 1].largura > papeis[pagina - 1].altura;
  const comecos: number[] = [];
  blocos.forEach((b, i) => {
    if (!b.deitada || blocos[i - 1]?.deitada) return;
    let fim = i;
    while (blocos[fim + 1]?.deitada) fim++;
    comecos.push(Math.min(...posicoes.filter(([n, pagina]) => n >= i && n <= fim && deitado(pagina)).map(([, pagina]) => pagina)));
  });
  return comecos.map((comeco) => {
    // A seguinte no PDF, que pode vir antes no texto (R27o-7: as tabelas e as figuras no fim do trabalho).
    const limite = Math.min(...comecos.filter((x) => x > comeco));
    let n = 0;
    while (Number.isFinite(comeco) && comeco + n < limite && deitado(comeco + n)) n++;
    return n;
  });
}

/**
 * Para onde rolar a prévia, ou null se o ponto já está à vista (aí não mexe,
 * para não pular à toa). O ponto vai para um terço da altura visível.
 * Tudo em pixels da tela.
 */
export function rolagemPara(alvo: number, topoVisivel: number, alturaVisivel: number, margem = 40): number | null {
  if (alvo >= topoVisivel + margem && alvo <= topoVisivel + alturaVisivel - margem) return null;
  return Math.max(0, alvo - alturaVisivel / 3);
}

/**
 * O ponto das páginas que a pessoa está olhando (R8d, linha 60 da lista final): a altura no desenho, em pt, que está a um terço
 * da altura visível (o mesmo ponto que dá o "Página X de N"). Guardado em pt, e não em pixels da rolagem, ele não muda quando a
 * Prévia muda de largura ("Ampliar", "Reduzir", a janela), e a página volta ao mesmo lugar.
 */
export function pontoDaRolagem(rolagem: number, alturaVisivel: number, topoDoDesenho: number, escala: number): number {
  return (rolagem + alturaVisivel / 3 - topoDoDesenho) / (escala || 1);
}

/** A rolagem que põe o ponto (em pt) a um terço da altura visível, com a escala de agora. */
export function rolagemDoPonto(ponto: number, alturaVisivel: number, topoDoDesenho: number, escala: number): number {
  return Math.max(0, Math.round(ponto * escala + topoDoDesenho - alturaVisivel / 3));
}

/** [folha (a partir de 1), o número impresso nela ("3", "iv")]: só as folhas que levam o número (R8d, linha 61). */
export type NumeroDaFolha = [number, string];

/**
 * O que o alto da Prévia diz sobre a página à vista (R8d, linha 61 da lista final): primeiro o número impresso na folha, e a
 * conta das folhas em segundo plano ("Página 2 · folha 18 de 33"). Quando os dois são iguais, ou a folha não tem número, um só
 * ("Folha 3 de 33").
 */
export function rotuloDaPagina(folha: number, total: number, numeros: readonly NumeroDaFolha[]): string {
  const impresso = numeros.find(([f]) => f === folha)?.[1]?.trim();
  if (!impresso || impresso === String(folha)) return `Folha ${folha} de ${total}`;
  return `Página ${impresso} · folha ${folha} de ${total}`;
}
