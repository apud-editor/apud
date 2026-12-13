// R0d-5: onde um endereço da internet pode partir no fim da linha.
//
// A APA 7 (que a ABNT não contraria: ela não tem regra própria) manda partir
// o endereço só antes da maioria das pontuações (ponto, vírgula, barra
// simples, hífen, sublinhado, "?", "#", "%", "&", "=", "~") ou depois de ":"
// e de "//"; nunca no meio de uma sequência de letras e números, e nunca com
// um hífen acrescentado. O Word já faz parecido (passa o endereço para a linha
// de baixo e só parte o que não cabe numa linha inteira). O Typst, sozinho,
// parte dentro de um link depois da pontuação e, num pedaço longo, em qualquer
// letra; por isso o conversor (typst.ts) lhe dá cada pedaço entre dois pontos
// numa caixa que não se parte.

/** As pontuações antes das quais o endereço pode partir. */
const ANTES_DE = new Set([".", ",", "/", "-", "_", "?", "#", "%", "&", "=", "~"]);

/** As posições (de 1 ao fim menos 1) antes das quais o endereço pode partir. */
export function pontosDeQuebra(endereco: string): number[] {
  const pontos: number[] = [];
  for (let i = 1; i < endereco.length; i++) {
    const c = endereco[i];
    const antes = endereco[i - 1];
    // As duas barras de "//" ficam juntas.
    if (c === "/" && antes === "/") continue;
    const depoisDosDoisPontos = antes === ":";
    const depoisDasDuasBarras = antes === "/" && endereco[i - 2] === "/";
    if (depoisDosDoisPontos || depoisDasDuasBarras || ANTES_DE.has(c)) pontos.push(i);
  }
  return pontos;
}

/** O endereço cortado nos pontos em que ele pode partir. */
export function pedacosDoEndereco(endereco: string): string[] {
  const pedacos: string[] = [];
  let de = 0;
  for (const i of pontosDeQuebra(endereco)) {
    pedacos.push(endereco.slice(de, i));
    de = i;
  }
  pedacos.push(endereco.slice(de));
  return pedacos.filter(Boolean);
}

/**
 * Os endereços escritos num texto (o começo e o fim de cada um): os que começam por "http://", "https://" ou
 * "www.", até o primeiro espaço. A pontuação que fecha a frase ("." "," ")"…) fica fora do endereço.
 */
export function enderecosNoTexto(texto: string): [number, number][] {
  return [...texto.matchAll(/(?:https?:\/\/|www\.)[^\s<>"«»“”]*[^\s<>"«»“”.,;:!?)\]}'’]/gi)].map((m) => [m.index, m.index + m[0].length]);
}
