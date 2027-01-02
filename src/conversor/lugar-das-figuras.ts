// R27o-4 (item 39): a figura que fica "onde couber melhor", no alto ou no pé da página.
//
// Quem põe a figura no alto ou no pé é o Typst (`place(auto, float: true)`). Ele guarda a fila das que não couberam, mas não
// promete três coisas que o trabalho precisa: a ordem dos números (uma figura que flutua e outra que não), o capítulo (o alto da
// página em que ele começa ainda é do capítulo de antes) e a página em que a figura é citada. Por isso as páginas são montadas, o
// lugar de cada figura é medido, e a que ficou fora do lugar muda de jeito: o pé, o alto ou, no fim das contas, onde está no texto.
// O caminho começa sempre do mesmo ponto: o mesmo trabalho dá sempre o mesmo PDF, e a Prévia é igual a ele.
//
// O jeito de cada figura é uma letra numa linha do código. Trocá-la não muda o tamanho de nada, e o Typst aproveita o que já montou.

/** O jeito de uma figura: o Typst escolhe ("a"), só no pé ("p"), só no alto ("t") ou onde está no texto ("x"). */
type Jeito = "a" | "p" | "t" | "x";

const COMECO = `#let apud-lugares = "`;
const ETIQUETA_DA_FIGURA = "apud-figura";
const ETIQUETA_DO_CAPITULO = "apud-capitulo";
const ETIQUETA_DA_CITADA = "apud-citada";
export const ETIQUETA_DOS_LUGARES = "apud-lugares-medidos";

/** A figura que não flutua, e a que já ocupa as duas colunas (o Typst a põe por cima delas). */
export const NO_TEXTO = -1;
export const POR_CIMA_DAS_COLUNAS = -2;

/** As ajudas que o código do trabalho usa. `quantas`: as figuras que flutuam. */
export const ajudasDasFiguras = (quantas: number): string[] => [
  `${COMECO}${"a".repeat(quantas)}"`,
  `#let apud-flutua(n, capitulo, qual, fora, abaixo, corpo) = context {`,
  `  let jeito = apud-lugares.at(qual)`,
  `  let dentro = [#metadata((n, capitulo, qual))<${ETIQUETA_DA_FIGURA}>#corpo]`,
  `  if jeito == "x" { place.flush(); dentro } else {`,
  `    place(if jeito == "p" { bottom } else if jeito == "t" { top } else { auto }, float: true, clearance: calc.max(fora.to-absolute(), abaixo.to-absolute()), dentro)`,
  `  }`,
  `}`,
];

/** A marca de uma figura que não flutua: a ordem dos números vale para todas. */
export const marcaDaFigura = (n: number, capitulo: number, qual: number): string => `#metadata((${n}, ${capitulo}, ${qual}))<${ETIQUETA_DA_FIGURA}>`;
/** A marca de antes do título de um capítulo (ou de uma parte depois do texto). */
export const marcaDoCapitulo = (n: number): string => `#metadata(${n})<${ETIQUETA_DO_CAPITULO}>`;
/** As figuras que ainda esperam lugar saem antes do que vem embaixo. */
export const SAIAM_AS_FIGURAS = `#place.flush()`;
/** A marca da primeira vez que o texto cita a figura. */
export const marcaDaCitada = (n: number): string => `#metadata(${n})<${ETIQUETA_DA_CITADA}>`;

/** No fim do texto: onde cada marca ficou. */
export const MEDIDA_DOS_LUGARES = [
  `#context {`,
  `  let lugar(m, onde) = { let p = onde.location().position(); (m.value, p.page, p.x / page.width, p.y / page.height) }`,
  `  [#metadata((`,
  `    figuras: query(<${ETIQUETA_DA_FIGURA}>).map(m => lugar(m, m)),`,
  `    capitulos: query(<${ETIQUETA_DO_CAPITULO}>).map(m => lugar(m, query(selector(heading.where(level: 1)).after(m.location())).at(0, default: m))),`,
  `    citadas: query(<${ETIQUETA_DA_CITADA}>).map(m => lugar(m, m)),`,
  `  ))<${ETIQUETA_DOS_LUGARES}>]`,
  `}`,
].join("\n");

type Lugar<T> = [valor: T, pagina: number, x: number, y: number];
export interface LugaresMedidos {
  figuras: Lugar<[n: number, capitulo: number, qual: number]>[];
  capitulos: Lugar<number>[];
  citadas: Lugar<number>[];
}

/** O lugar na ordem em que a página se lê: a página, a coluna e a altura. O que ocupa as duas colunas vem antes delas ou depois. */
function naLeitura([, pagina, x, y]: Lugar<unknown>, porCima = false): number {
  return pagina * 10 + (porCima ? (y < 0.5 ? 0 : 3) : x > 0.5 ? 2 : 1) + y / 2;
}

/** O jeito seguinte de uma figura fora do lugar: para `baixo` ou para o alto; o que já se tentou não se tenta de novo. */
function seguinte(tentados: Set<Jeito>, baixo: boolean): Jeito {
  const quer = baixo ? "p" : "t";
  return tentados.has(quer) ? "x" : quer;
}

/** As figuras que mudam de jeito: em cada capítulo, a primeira fora do lugar (a que vem depois dela muda de lugar com ela). */
function foraDoLugar({ figuras, capitulos, citadas }: LugaresMedidos, jeitos: readonly Jeito[]): Map<number, boolean> {
  const mudam = new Map<number, boolean>();
  const comMudanca = new Set<number>();
  const flutua = (qual: number) => qual >= 0 && jeitos[qual] !== "x";
  const capitulo = new Map(capitulos.map((c) => [c[0], naLeitura(c)]));
  const citada = new Map<number, number>();
  for (const [n, pagina] of citadas) if (!citada.has(n)) citada.set(n, pagina);
  const ordem = [...figuras].sort((a, b) => a[0][0] - b[0][0]);
  const mudar = (qual: number, doCapitulo: number, baixo: boolean) => {
    if (!comMudanca.has(doCapitulo)) mudam.set(qual, baixo);
    comMudanca.add(doCapitulo);
  };
  ordem.forEach((f, i) => {
    const [n, c, qual] = f[0];
    const onde = naLeitura(f, qual === POR_CIMA_DAS_COLUNAS);
    if (flutua(qual)) {
      if (onde < (capitulo.get(c) ?? 0) || f[1] < (citada.get(n) ?? 0)) mudar(qual, c, true);
      else if (onde > (capitulo.get(c + 1) ?? Infinity)) mudar(qual, c, false);
    }
    const antes = ordem[i - 1];
    if (!antes || naLeitura(antes, antes[0][2] === POR_CIMA_DAS_COLUNAS) < onde) return;
    if (flutua(qual)) mudar(qual, c, true);
    else if (flutua(antes[0][2])) mudar(antes[0][2], antes[0][1], false);
  });
  return mudam;
}

/** Depois de tantas montagens, quem ainda está fora do lugar fica onde está no texto. */
const MONTAGENS = 8;

/**
 * O código com o jeito de cada figura resolvido. Pede uma montagem a cada vez (`yield` do código) e recebe a medida dela; sem a
 * medida (o Typst não montou), devolve o código como está, e quem o monta de verdade diz o erro.
 */
export function* lugaresResolvidos(typst: string): Generator<string, string, LugaresMedidos | undefined> {
  const inicio = typst.indexOf(COMECO);
  if (inicio < 0) return typst;
  const de = inicio + COMECO.length;
  const ate = typst.indexOf('"', de);
  const jeitos = [...typst.slice(de, ate)] as Jeito[];
  const tentados = jeitos.map((j) => new Set<Jeito>([j]));
  const comOsJeitos = () => typst.slice(0, de) + jeitos.join("") + typst.slice(ate);
  // Cada volta muda pelo menos uma figura, e cada figura muda no máximo três vezes.
  for (let volta = 1; ; volta++) {
    const medidos = yield comOsJeitos();
    if (!medidos) return comOsJeitos();
    const mudam = foraDoLugar(medidos, jeitos);
    if (!mudam.size) return comOsJeitos();
    for (const [qual, baixo] of mudam) {
      jeitos[qual] = volta >= MONTAGENS ? "x" : seguinte(tentados[qual], baixo);
      tentados[qual].add(jeitos[qual]);
    }
  }
}

/** O mesmo, com quem mede na hora (os scripts e os testes). */
export function comOsLugares(typst: string, medir: (typst: string) => LugaresMedidos | undefined): string {
  const passos = lugaresResolvidos(typst);
  let p = passos.next();
  while (!p.done) p = passos.next(medir(p.value));
  return p.value;
}

/** O mesmo, com quem mede no motor do programa. */
export async function comOsLugaresNoMotor(typst: string, medir: (typst: string) => Promise<LugaresMedidos | undefined>): Promise<string> {
  const passos = lugaresResolvidos(typst);
  let p = passos.next();
  while (!p.done) p = passos.next(await medir(p.value));
  return p.value;
}
