// A MathLive (MIT), a peça que desenha e edita fórmulas, num lugar só (R27a-2). Ela se carrega quando o trabalho tem uma fórmula ou
// quando a pessoa põe a primeira, com as letras dela dentro do programa: nada vem da internet.
//
// Uma fórmula fechada é só um desenho (o HTML que ela monta); o editor dela só existe na fórmula aberta (campo.ts).

import type { MathfieldElement as Campo } from "mathlive";
import { COMANDOS_DA_PECA, paraAPeca } from "./ida-e-volta";
import { lerCodigo, type FormulaEscrita } from "./ler";

export type Peca = typeof import("mathlive");
export type CampoDaPeca = Campo;

let peca: Peca | null = null;
let carregando: Promise<Peca | null> | null = null;
const ouvintes = new Set<() => void>();

/** Os comandos que ela não conhece, no jeito dela. `expand: false`: ela os devolve como foram escritos. */
export const macrosDaPeca = () => Object.fromEntries(Object.entries(COMANDOS_DA_PECA).map(([nome, m]) => [nome, { ...m, captureSelection: true, expand: false }]));

/**
 * O que ela mesma define por outros comandos (`\iff`, `\Alpha`, `\pmod`), com os nossos. No desenho, dar os nossos tira os dela, e
 * só um campo na página os diz: ele entra escondido e sai na mesma hora.
 */
let macrosDoDesenho: object = {};
function lerAsMacros({ MathfieldElement }: Peca) {
  const campo = new MathfieldElement();
  campo.hidden = true;
  document.body.append(campo);
  try {
    macrosDoDesenho = { ...campo.macros, ...macrosDaPeca() };
  } finally {
    campo.remove();
  }
}

/** Nos testes (o jsdom) não há letras nem medidas: ali a fórmula continua em texto. */
const daParaDesenhar = (): boolean => typeof document !== "undefined" && "fonts" in document && typeof customElements !== "undefined";

/** Carrega a peça, uma vez. Devolve null onde ela não funciona ou se não se carregou: a fórmula continua em texto. */
export function carregarAPeca(): Promise<Peca | null> {
  if (!daParaDesenhar()) return Promise.resolve(null);
  carregando ??= Promise.all([import("mathlive"), import("mathlive/fonts.css"), import("mathlive/static.css")]).then(
    ([m]) => {
      const { MathfieldElement } = m;
      // As letras vêm do fonts.css, que o programa leva dentro dele. Sem a pasta, ela não as procura em lugar nenhum.
      MathfieldElement.fontsDirectory = null;
      MathfieldElement.soundsDirectory = null;
      MathfieldElement.keypressSound = null;
      MathfieldElement.plonkSound = null;
      lerAsMacros(m);
      peca = m;
      desenhos.clear();
      ouvintes.forEach((f) => f());
      return m;
    },
    () => {
      // Uma falha ao ler o arquivo não fica para sempre: a próxima fórmula tenta de novo.
      carregando = null;
      return null;
    },
  );
  return carregando;
}

export const pecaPronta = (): Peca | null => peca;

/** Avisa quando a peça se carrega, para as fórmulas à vista se desenharem. Devolve como parar de ouvir. */
export function aoCarregarAPeca(f: () => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

const desenhos = new Map<string, string | null>();

/**
 * O desenho de uma fórmula, em HTML, ou null: a peça ainda não se carregou, ou o nosso leitor não entende o código. Só o que ele
 * entende se desenha, e por isso nenhum HTML de fora entra na tela por aqui. Na "amostra" (um botão, uma linha de lista), os limites
 * ficam ao lado, como na frase, e a fração tem o tamanho inteiro.
 */
export function desenhoDaFormula(f: FormulaEscrita, como: "linha" | "frase" | "amostra" = "linha"): string | null {
  return desenhoDoCodigo(f.vale ?? f.formula, como);
}

/** O mesmo, de um código que não usa os atalhos da pessoa: a amostra de um símbolo. */
export function desenhoDoCodigo(codigo: string, como: "linha" | "frase" | "amostra" = "linha"): string | null {
  if (!peca) return null;
  const chave = `${como} ${codigo}`;
  const guardado = desenhos.get(chave);
  if (guardado !== undefined) return guardado;
  let html: string | null = null;
  if (codigo.trim() && lerCodigo(codigo).formula) {
    try {
      // Na frase a fórmula é a baixa, como no PDF e no campo aberto. A peça só usa o `inline-math` para ler o código e desenha
      // sempre como em linha própria: o `\textstyle` diz o tamanho no próprio código.
      html = peca.convertLatexToMarkup((como === "frase" ? "\\textstyle " : "") + paraAPeca(codigo), { defaultMode: como === "linha" ? "math" : "inline-math", letterShapeStyle: "tex", macros: macrosDoDesenho } as never) || null;
    } catch {
      html = null;
    }
  }
  if (desenhos.size > 3000) desenhos.clear();
  desenhos.set(chave, html);
  return html;
}
