// O que a pessoa digita na fórmula e o programa entende (R27a-2): as palavras ("raiz", "alfa", "sen") e os sinais compostos
// ("<=", "->"). Só as listas e as contas; quem as usa é o campo da fórmula (campo.ts).

/** O que falta preencher se escreve `#?`, como no catálogo. */
const f = (nome: string) => `\\operatorname{${nome}}`;

/** Cada palavra e o que ela vira. As de duas letras confundiriam um produto ("mu"): só entra o pi. */
export const PALAVRAS: Readonly<Record<string, string>> = {
  raiz: "\\sqrt{#?}",
  fracao: "\\frac{#?}{#?}",
  soma: "\\sum",
  somatorio: "\\sum",
  produtorio: "\\prod",
  integral: "\\int",
  lim: "\\lim_{#?}",
  vetor: "\\vec{#?}",
  media: "\\bar{#?}",
  matriz: "\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}",
  sistema: "\\begin{cases}#?\\\\#?\\end{cases}",
  infinito: "\\infty",
  vezes: "\\times",
  pertence: "\\in",
  parcial: "\\partial",
  nabla: "\\nabla",
  graus: "^{\\circ}",
  // As funções com o nome que se usa no Brasil, e as que se escrevem igual em inglês.
  sen: f("sen"),
  seno: f("sen"),
  cosseno: "\\cos",
  tangente: f("tg"),
  senh: f("senh"),
  arcsen: f("arcsen"),
  tg: f("tg"),
  tgh: f("tgh"),
  arctg: f("arctg"),
  cotg: f("cotg"),
  cossec: f("cossec"),
  sin: "\\sin",
  cos: "\\cos",
  cosh: "\\cosh",
  tan: "\\tan",
  sec: "\\sec",
  arccos: "\\arccos",
  log: "\\log",
  ln: "\\ln",
  exp: "\\exp",
  max: "\\max",
  min: "\\min",
  det: "\\det",
  // O alfabeto grego, em português e como o LaTeX o chama.
  alfa: "\\alpha",
  alpha: "\\alpha",
  beta: "\\beta",
  gama: "\\gamma",
  gamma: "\\gamma",
  delta: "\\delta",
  epsilon: "\\varepsilon",
  zeta: "\\zeta",
  eta: "\\eta",
  teta: "\\theta",
  theta: "\\theta",
  iota: "\\iota",
  kappa: "\\kappa",
  lambda: "\\lambda",
  pi: "\\pi",
  rho: "\\rho",
  sigma: "\\sigma",
  tau: "\\tau",
  phi: "\\phi",
  chi: "\\chi",
  psi: "\\psi",
  omega: "\\omega",
  Gama: "\\Gamma",
  Gamma: "\\Gamma",
  Delta: "\\Delta",
  Teta: "\\Theta",
  Theta: "\\Theta",
  Lambda: "\\Lambda",
  Pi: "\\Pi",
  Sigma: "\\Sigma",
  Phi: "\\Phi",
  Psi: "\\Psi",
  Omega: "\\Omega",
};

/** Os sinais que se escrevem com mais de uma tecla. */
export const SINAIS_COMPOSTOS: Readonly<Record<string, string>> = {
  "<=": "\\leq",
  ">=": "\\geq",
  "!=": "\\neq",
  "=/": "\\neq",
  "+-": "\\pm",
  "-+": "\\mp",
  "->": "\\to",
  "<-": "\\leftarrow",
  "=>": "\\Rightarrow",
  "<=>": "\\Leftrightarrow",
  "<->": "\\leftrightarrow",
  "|->": "\\mapsto",
  "~=": "\\approx",
  ":=": "\\coloneqq",
  "<<": "\\ll",
  ">>": "\\gg",
  "...": "\\ldots",
};

/** Um sinal de uma tecla só que se desenha de outro jeito. O asterisco é o "vezes" de quem digita. */
export const SINAL_DA_TECLA: Readonly<Record<string, string>> = { "*": "\\cdot", "%": "\\%", "#": "\\#", $: "\\$", "&": "\\&", "~": "\\sim" };

const semAcento = (s: string): string => s.normalize("NFD").replace(/\p{M}/gu, "");

/**
 * A palavra que acabou de se completar, a mais comprida entre as que terminam aqui ("beta", e não "eta"). As muito curtas ("pi",
 * "tg", "ln") só valem sozinhas: no meio de letras, elas são um produto.
 */
export function palavraCompleta(escrito: string): { palavra: string; vira: string } | null {
  for (let i = 0; i < escrito.length; i++) {
    const palavra = escrito.slice(i);
    if (i > 0 && palavra.length < 3) return null;
    const vira = PALAVRAS[semAcento(palavra)];
    if (vira) return { palavra, vira };
  }
  return null;
}

/** O sinal composto que acabou de se completar. */
export function sinalCompleto(escrito: string): { palavra: string; vira: string } | null {
  for (let i = 0; i < escrito.length - 1; i++) {
    const vira = SINAIS_COMPOSTOS[escrito.slice(i)];
    if (vira) return { palavra: escrito.slice(i), vira };
  }
  return null;
}

/** A tecla morta do teclado brasileiro junta o circunflexo à letra: "x^a" chega como "xâ". Na fórmula, são os dois sinais. */
export function semTeclaMorta(texto: string): string {
  return [...texto]
    .map((c) => {
      const partes = c.normalize("NFD");
      return partes.length === 2 && partes[1] === "\u0302" ? `^${partes[0]}` : c;
    })
    .join("");
}
