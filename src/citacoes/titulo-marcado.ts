// O título de uma obra com fórmula, sobrescrito ou subscrito (R27e-3), a caminho do citeproc-js e de volta.
//
// O processador só conhece texto. O sobrescrito e o subscrito ele tem (`<sup>`, `<sub>`). A fórmula vai como o texto legível dela, para
// a ordem alfabética, a pontuação e as letras do ano darem o certo, entre sinais que não aparecem e que a ordem ignora, com o código
// da fórmula escrito neles, e dentro de `<span class="nocase">`, que nenhum estilo põe em maiúsculas. Na volta, o código diz o que
// desenhar, e o texto do meio, que o estilo pode ter mexido, se joga fora.
//
// Os sinais são os "tags" do Unicode (U+E0020 a U+E007E), que espelham o ASCII. As chaves e a barra em pé deles só existem aqui: as
// bandeiras que usam tags (a da Escócia) só levam letras.

import { ehFormula, type Referencia, type TrechoDoTitulo } from "../documento/modelo";
import { formaQueVale, FORMA_DO_CAMPO, temAparencia, trechosDoTitulo, type CampoDoTitulo, type ComTitulo } from "../documento/titulo-com-forma";

/** Um pedaço de texto com as marcas dele e, se for uma fórmula, o código a desenhar (`texto` é como ela se lê). */
interface ComFormula {
  texto: string;
  formula?: string;
  sobrescrito?: true;
  subscrito?: true;
}

const ABRE = "\u{E007B}";
const MEIO = "\u{E007C}";
const FECHA = "\u{E007D}";
const SINAIS = /[\u{E007B}-\u{E007D}]/gu;

const emSinais = (s: string): string => [...encodeURIComponent(s)].map((c) => String.fromCodePoint(0xe0000 + c.codePointAt(0)!)).join("");
const dosSinais = (s: string): string => decodeURIComponent([...s].map((c) => String.fromCodePoint(c.codePointAt(0)! - 0xe0000)).join(""));

/** Os sinais da fórmula fora de um texto que vem de fora: ali eles não querem dizer nada. */
export const semSinais = (texto: string): string => (texto.includes("\udb40") ? texto.replace(SINAIS, "") : texto);

/** O texto do meio não pode ter o que o processador lê como marca ou aspas. */
const PERIGOSOS = /[<>&"'‘’“”«»]/g;

function trechoMarcado(t: TrechoDoTitulo): string {
  if (ehFormula(t)) return `<span class="nocase">${ABRE}${emSinais(t.vale ?? t.formula)}${MEIO}${emSinais(t.legivel)}${FECHA}${semSinais(t.legivel).replace(PERIGOSOS, "")}${ABRE}${FECHA}</span>`;
  const texto = semSinais(t.texto);
  const etiqueta = t.marcas?.includes("sobrescrito") ? "sup" : t.marcas?.includes("subscrito") ? "sub" : undefined;
  if (!etiqueta) return texto;
  // Em "TiO₂" e em "Kₛ", o índice é símbolo: as maiúsculas do estilo não o mudam.
  return `<${etiqueta}>${/\p{L}/u.test(texto) ? `<span class="nocase">${texto}</span>` : texto}</${etiqueta}>`;
}

/** Trechos de um título como o processador os lê. */
export const trechosMarcados = (trechos: readonly TrechoDoTitulo[]): string => trechos.map(trechoMarcado).join("");

/** Um título como o processador o lê. Sem aparência, é o texto dele. */
export const tituloMarcado = (d: ComTitulo, campo: CampoDoTitulo = "titulo"): string => trechosMarcados(trechosDoTitulo(d, campo));

function comMarcados<T extends ComTitulo>(d: T): T {
  let novo = d;
  for (const campo of ["titulo", "subtitulo"] as const) {
    const forma = formaQueVale(d[campo], d[FORMA_DO_CAMPO[campo]]);
    const texto = forma && temAparencia(forma) ? trechosMarcados(forma) : d[campo] && semSinais(d[campo]);
    if (texto === d[campo]) continue;
    novo = { ...novo, [campo]: texto };
  }
  return novo;
}

/** A obra com os títulos como o processador os lê. */
export function comTitulosMarcados(r: Referencia): Referencia {
  const obra = comMarcados(r);
  const publicacao = obra.publicacao && comMarcados(obra.publicacao);
  return publicacao === obra.publicacao ? obra : { ...obra, publicacao };
}

const FORMULA = String.raw`\u{E007B}([^\u{E007B}-\u{E007D}]*)\u{E007C}([^\u{E007B}-\u{E007D}]*)\u{E007D}[\s\S]*?\u{E007B}\u{E007D}`;
/** O que as contas com as palavras de um título não partem nem mudam: a fórmula e o índice. */
const INTEIROS = new RegExp(String.raw`<span class="nocase">${FORMULA}</span>|<(sup|sub)>[\s\S]*?</\3>`, "gu");
/** Um não caractere do Unicode: nenhum texto o tem. */
const LUGAR = "\ufdd0";

/** Uma conta com o texto de um título marcado, em que cada fórmula e cada índice é uma letra só, que não muda. */
export function comInteiros<T>(marcado: string, conta: (texto: string, devolver: (s: string) => string) => T): T {
  const guardados: string[] = [];
  const texto = marcado.replace(INTEIROS, (m) => (guardados.push(m), LUGAR));
  if (!guardados.length) return conta(marcado, (s) => s);
  // Os pedaços voltam na ordem do texto: `devolver` se chama na ordem deles.
  let k = 0;
  return conta(texto, (s) => s.replace(/\ufdd0/g, () => guardados[k++] ?? ""));
}

const lerFormula = (codigo: string, legivel: string): ComFormula => ({ texto: dosSinais(legivel), formula: dosSinais(codigo) });

/** Um título marcado em pedaços, com as marcas de `base`. */
export function pedacosDoMarcado<M extends object>(marcado: string, base: M): (ComFormula & M)[] {
  const saida: (ComFormula & M)[] = [];
  const texto = (s: string, mais: Partial<ComFormula> = {}) => {
    const limpo = semSinais(s).replace(/<\/?span[^>]*>/g, "");
    if (limpo) saida.push({ ...base, ...mais, texto: limpo });
  };
  let ate = 0;
  for (const m of marcado.matchAll(INTEIROS)) {
    if (m.index > ate) saida.push({ ...base, texto: marcado.slice(ate, m.index) });
    if (m[3]) texto(m[0].slice(5, -6), m[3] === "sup" ? { sobrescrito: true } : { subscrito: true });
    else saida.push({ ...base, ...lerFormula(m[1], m[2]) });
    ate = m.index + m[0].length;
  }
  if (ate < marcado.length) saida.push({ ...base, texto: marcado.slice(ate) });
  return saida;
}

/** Um título marcado como ele se lê. */
export const semMarcados = (marcado: string): string => pedacosDoMarcado(marcado, {}).map((p) => p.texto).join("");

const NA_SAIDA = new RegExp(FORMULA, "gu");

/**
 * O que o processador devolve, sem as fórmulas: no lugar de cada uma fica um sinal, e `formulaDoSinal` diz qual é. O texto do meio
 * sai, com o que o estilo pôs nele, menos as etiquetas que abrem ou fecham para além dele.
 */
export function tirarFormulas(html: string): { html: string; formulas: ComFormula[] } {
  const formulas: ComFormula[] = [];
  if (!html.includes("\udb40")) return { html, formulas };
  const sem = html.replace(NA_SAIDA, (todo, codigo: string, legivel: string) => {
    formulas.push(lerFormula(codigo, legivel));
    return LUGAR + (todo.match(/<[^>]*>/g) ?? []).join("");
  });
  return { html: semSinais(sem), formulas };
}

/** O texto de um pedaço, com as fórmulas nos lugares delas. `proxima` anda pela lista de `tirarFormulas`. */
export function comFormulas<M extends object>(texto: string, marcas: M, proxima: () => ComFormula | undefined): (ComFormula & M)[] {
  if (!texto.includes(LUGAR)) return [{ ...marcas, texto }];
  return texto.split(LUGAR).flatMap((parte, i) => {
    const f = i ? proxima() : undefined;
    return [...(f ? [{ ...marcas, ...f }] : []), ...(parte ? [{ ...marcas, texto: parte }] : [])];
  });
}
