// Onde uma peça que flutua (menu, janelinha, dica, "?") se põe, sem sair da janela. Só a conta, sem tela.
//
// Regras (sistema-de-design.md, seção 5, Menu): abre embaixo do botão ou do cursor; se não couber à direita, alinha
// pela borda direita do botão; se não couber embaixo, abre para cima; e se não couber em nenhum dos dois lados, fica
// do lado que tem mais espaço, com a altura limitada (o miolo da peça rola por dentro).

export type Retangulo = { left: number; top: number; right: number; bottom: number };
export type Tamanho = { largura: number; altura: number };

export type Posicao = {
  left: number;
  top: number;
  /** A altura máxima que a peça pode ter ali; a peça passa disso rolando por dentro. */
  alturaMaxima: number;
  /** Abriu para cima do âncora? */
  paraCima: boolean;
  /** Ficou alinhada pela borda direita do âncora? */
  alinhadaADireita: boolean;
};

/** O quadro de que as peças não saem: a janela. No pop-up "Anotar lendo", a janela é maior do que o cartão, e o quadro é ele (R15h). */
export function quadroDasPecas(): Retangulo {
  const r = document.querySelector("[data-quadro-das-pecas]")?.getBoundingClientRect();
  return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
}

/** O cursor é um âncora sem tamanho. */
export const noPonto = (x: number, y: number): Retangulo => ({ left: x, top: y, right: x, bottom: y });

/**
 * A linha em que se digita, do alto ao pé, para as listas do "@", do "#" e da "/" (R14a). `y` e `acima` são os pontos que
 * os controles guardam: o pé da linha mais 6 e o alto menos 6.
 */
export const naLinha = ({ x, y, acima }: { x: number; y: number; acima: number }): Retangulo => ({ left: x, top: acima + 6, right: x, bottom: y - 6 });

/** A altura que a peça vai ter: a medida, cortada na altura máxima dela (a lista comprida rola por dentro). */
export const alturaDaPeca = (medida: number, maxima?: number): number => (maxima ? Math.min(medida, maxima) : medida);

export function posicionar(opcoes: {
  ancora: Retangulo;
  peca: Tamanho;
  janela: Tamanho;
  /** A folga entre o âncora e a peça (8 px na janelinha, 4 px no menu). */
  folga: number;
  /** A distância mínima da borda da janela. */
  margem: number;
  /** A beira de cima que a peça não passa (a de baixo do cabeçalho, na tela de escrita; R8e). Sem isto, o alto da janela. */
  topo?: number;
  /** O lado já escolhido ao abrir (R18b): a peça fica nele, mesmo que encolha. */
  lado?: "cima" | "baixo" | null;
  /** A altura que conta para escolher o lado, se não for a de agora: a maior que a peça pode ter (R18b). */
  alturaParaOLado?: number;
}): Posicao {
  const { ancora, peca, janela, folga, margem, topo = 0, lado, alturaParaOLado = peca.altura } = opcoes;

  // Para o lado: alinhada pela esquerda do âncora; se passar da borda direita, pela borda direita do âncora.
  let left = ancora.left;
  let alinhadaADireita = false;
  if (left + peca.largura > janela.largura - margem) {
    left = ancora.right - peca.largura;
    alinhadaADireita = true;
  }
  // Nunca sai pela esquerda nem pela direita (numa janela mais estreita que a peça, vale a esquerda).
  left = Math.min(left, janela.largura - margem - peca.largura);
  left = Math.max(left, margem);

  // Para baixo ou para cima.
  const embaixo = janela.altura - margem - (ancora.bottom + folga);
  const emCima = ancora.top - folga - margem - topo;
  const cabeEmbaixo = alturaParaOLado <= embaixo;
  const paraCima = lado ? lado === "cima" : !cabeEmbaixo && emCima > embaixo;
  const espaco = Math.max(paraCima ? emCima : embaixo, 0);
  const altura = Math.min(peca.altura, espaco);
  const top = paraCima ? ancora.top - folga - altura : ancora.bottom + folga;

  return { left, top, alturaMaxima: espaco, paraCima, alinhadaADireita };
}
