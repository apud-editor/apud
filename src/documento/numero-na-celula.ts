// O número de uma célula "Pela vírgula" (R27e-2): onde ele se parte para a vírgula decimal ficar embaixo da vírgula das outras.
//
// Uma conta só, para a tela, o PDF e o Word. Ela lê a célula inteira: o que não é um número (um traço, "n.d.", uma data, um
// intervalo) não se parte, e fica no centro da coluna. O texto nunca muda; a conta só diz o lugar.

import { lerFormula, type No } from "../equacoes/ler";
import { nosDaFormula } from "../equacoes/typst";
import { ehFormula, ehTexto, type Tabela, type Trecho, type TrechoDeFormula } from "./modelo";
import { alinhamentosPorCelula, chaveDaCelula, juncoesPorCelula } from "./tabela";

export type SinalDecimal = "," | ".";

/** O sinal decimal do idioma do trabalho: dos seis do Apud, só o inglês usa o ponto. */
export const sinalDecimalDoIdioma = (idioma: string): SinalDecimal => (/^en\b/i.test(idioma) ? "." : ",");

/** Onde o número se parte: antes da letra `letra` do trecho, ou dentro da fórmula, com as duas metades da árvore dela. */
export type LugarDoCorte = { trecho: number; letra: number } | { trecho: number; metades: readonly [antes: No[], depois: No[]] };

export interface NumeroDaCelula {
  corte: LugarDoCorte;
  /** O sinal decimal do número. Ausente: um número inteiro, que se alinha pelo último algarismo. */
  sinal?: SinalDecimal;
  /** A tabulação decimal do Word acha o mesmo lugar: não há fórmula, nem espaço de milhar, nem outro sinal que a engane. */
  simples: boolean;
}

/** O espaço entre os milhares: o comum, o que não quebra, e os finos. */
const VAO = "[ \\u00a0\\u2009\\u202f]";
const MILHARES_COM_ESPACO = new RegExp(`^(\\d{1,3}(?:${VAO}\\d{3})+)(?![\\d])`, "u");
const ALGARISMOS = /^(?:\d+(?:[.,]\d+)*|[.,]\d+)/u;

/**
 * Onde acaba a parte inteira de um número escrito só com algarismos, pontos, vírgulas e espaços de milhar. Nulo quando não é
 * um número ("12.10.2024").
 *   - com os dois sinais, o último é o decimal;
 *   - com um só, repetido, é milhar;
 *   - com um só e três algarismos depois, decide o idioma;
 *   - com outra quantidade de algarismos, é o decimal.
 */
export function parteInteira(numero: string, idioma: SinalDecimal): { fim: number; sinal?: SinalDecimal } | null {
  const comEspaco = MILHARES_COM_ESPACO.exec(numero);
  if (comEspaco) {
    const fim = comEspaco[1].length;
    const resto = numero.slice(fim);
    if (!resto) return { fim };
    return /^[.,]\d+$/.test(resto) ? { fim, sinal: resto[0] as SinalDecimal } : null;
  }
  if (!new RegExp(`${ALGARISMOS.source}$`, "u").test(numero)) return null;
  const sinais = [...numero].flatMap((c, i) => (c === "," || c === "." ? [{ c: c as SinalDecimal, i }] : []));
  if (!sinais.length) return { fim: numero.length };
  const ultimo = sinais[sinais.length - 1];
  /** Os grupos de milhar bem escritos: de um a três algarismos, e depois sempre três. */
  const milhares = (s: string, sinal: string) => {
    const grupos = s.split(sinal);
    return /^\d{1,3}$/.test(grupos[0]) && grupos.slice(1).every((g) => /^\d{3}$/.test(g));
  };
  if (sinais.length === 1) {
    const daqui = numero.slice(ultimo.i + 1);
    // "0.053" não é milhar em idioma nenhum: nenhum número começa por um zero à esquerda.
    const pareceMilhar = daqui.length === 3 && ultimo.i > 0 && !numero.startsWith("0") && milhares(numero, ultimo.c);
    return pareceMilhar && ultimo.c !== idioma ? { fim: numero.length } : { fim: ultimo.i, sinal: ultimo.c };
  }
  const antes = numero.slice(0, ultimo.i);
  if (sinais.every((s) => s.c === ultimo.c)) return milhares(numero, ultimo.c) ? { fim: numero.length } : null;
  const doMilhar = ultimo.c === "," ? "." : ",";
  return antes.includes(ultimo.c) || !milhares(antes, doMilhar) ? null : { fim: ultimo.i, sinal: ultimo.c };
}

// Na leitura da célula, cada peça que não é letra vira um sinal que ninguém digita.
const FORMULA = "\ufdd1";
/** A citação, a nota, a referência cruzada e o que está sobrescrito ou subscrito. */
const MARCA = "\ufdd2";

const MENOS = "[-+\u2212\u2013\u00b1\u2213]";
/** O que pode vir antes: o parêntese, o "<", o sinal e a moeda. */
const ANTES = new RegExp(`^\\s*[([]?\\s*[<>\u2264\u2265=\u2248~\u2245\u223c]?\\s*(?:${MENOS}\\s*)?(?:(?:R\\$|US\\$|[$\u20ac\u00a3\u00a5])\\s*)?(?:${MENOS}\\s*)?`, "u");
/** O que pode vir depois do número, uma coisa atrás da outra, sem deixar de ser um número só. */
const NUMERO_DEPOIS = `(?:\\d+(?:[.,]\\d+)*|[.,]\\d+)`;
const DEPOIS: readonly RegExp[] = [
  // "(5)", "(0,12)", "[0,1; 0,9]", "(34,5%)".
  /^\s*(?:\([^()]*\)|\[[^[\]]*\])/u,
  new RegExp(`^\\s*\u00b1\\s*${NUMERO_DEPOIS}`, "u"),
  // "× 10⁻¹", com o expoente sobrescrito, digitado ou com os algarismos altos do Unicode.
  new RegExp(`^\\s*[\u00d7\u22c5\u00b7x*]\\s*10(?:\\^?[-\u2212]?\\d*|[\u207b\u2070\u00b9\u00b2\u00b3\u2074-\u2079]*)(?!\\d)`, "u"),
  /^[eE][-+\u2212]?\d+/u,
  // A moeda depois do valor, como em espanhol, francês, italiano e alemão: "5,00 €".
  /^\s*(?:R\$|US\$|[$\u20ac\u00a3\u00a5])(?![\d])(?:\/\p{L}{1,14}(?!\p{L}))?/u,
  /^\s*[%\u2030\u00b0\u2032\u2033]+/u,
  /^\s*[*\u2217\u2020\u2021\u00a7\u00b6#]+/u,
  new RegExp(`^\\s*[${FORMULA}${MARCA}\u207b\u2070\u00b9\u00b2\u00b3\u2074-\u2079\u00aa\u00ba]+`, "u"),
  /^\s*[)\]]/u,
];
/** Uma unidade ou uma palavra só: "kg", "mg/L", "kJ·mol⁻¹", "anos". */
const UNIDADE = /^\s*[\p{L}\u00b5\u00b0\u03a9%][\p{L}\u00b5\u00b0\u03a9%/\u00b7\u22c5.^\u207b\u2070\u00b9\u00b2\u00b3\u2074-\u2079\ufdd2-]{0,14}(?:(?<=\p{L})[23])?(?![\p{L}\d])/u;

/** Se o que sobra da célula acompanha o número, em vez de fazer dele outra coisa (uma data, um intervalo, uma frase). */
function acompanha(resto: string): boolean {
  let s = resto;
  let unidade = false;
  while (s.trim()) {
    const m = DEPOIS.map((r) => r.exec(s)).find(Boolean) ?? (unidade ? null : UNIDADE.exec(s));
    if (!m || !m[0]) return /^\s*[.,;]\s*$/.test(s);
    if (UNIDADE.exec(s)?.[0] === m[0] && /\p{L}/u.test(m[0])) unidade = true;
    s = s.slice(m[0].length);
  }
  return true;
}

/** O número que começa em `s`, com os espaços de milhar dele. */
function numeroNoComeco(s: string): string {
  const comEspaco = MILHARES_COM_ESPACO.exec(s);
  if (comEspaco) return comEspaco[1] + (/^[.,]\d+/.exec(s.slice(comEspaco[1].length))?.[0] ?? "");
  return ALGARISMOS.exec(s)?.[0] ?? "";
}

/** Onde o número de uma célula se parte, ou nulo quando ela não é um número. `idioma`: o sinal decimal do trabalho. */
export function numeroDaCelula(trechos: readonly Trecho[], idioma: SinalDecimal): NumeroDaCelula | null {
  let tudo = "";
  const comecos: number[] = [];
  for (const t of trechos) {
    comecos.push(tudo.length);
    // O que está alto ou baixo não é algarismo do número: "5²" é um 5 com uma nota, ou com um expoente.
    if (ehTexto(t)) tudo += t.marcas?.some((m) => m === "sobrescrito" || m === "subscrito") ? MARCA.repeat(t.texto.length) : t.texto;
    else tudo += ehFormula(t) ? FORMULA : MARCA;
  }
  const antes = (ANTES.exec(tudo) as RegExpExecArray)[0].length;
  const daqui = tudo.slice(antes);
  if (daqui.startsWith(FORMULA)) {
    const trecho = comecos.lastIndexOf(antes);
    const partida = partirFormula(trechos[trecho] as TrechoDeFormula, idioma);
    return partida && acompanha(daqui.slice(1)) ? { corte: { trecho, metades: partida.metades }, ...(partida.sinal ? { sinal: partida.sinal } : {}), simples: false } : null;
  }
  const numero = numeroNoComeco(daqui);
  const inteira = numero ? parteInteira(numero, idioma) : null;
  if (!inteira) return null;
  const depois = daqui.slice(numero.length);
  if (/^\d/.test(depois) || !acompanha(depois)) return null;
  const onde = antes + inteira.fim;
  // Entre dois trechos, o lugar é o fim do primeiro: o corte não separa a vírgula do algarismo da frente dela.
  let trecho = 0;
  while (trecho + 1 < comecos.length && comecos[trecho + 1] < onde) trecho++;
  const outro = idioma === "," ? "." : ",";
  const simples =
    !tudo.includes(FORMULA) &&
    !new RegExp(`\\d${VAO}\\d`, "u").test(numero) &&
    inteira.sinal !== outro &&
    // Um inteiro com o sinal decimal do idioma nos milhares ("1,234,567" em português): a tabulação pararia no primeiro.
    (!!inteira.sinal || !numero.includes(idioma)) &&
    // Sem o sinal decimal no número, a tabulação do Word iria atrás do primeiro que aparecesse: o de "12 (34,5%)".
    (!!inteira.sinal || !/[.,]\d/.test(depois)) &&
    !tudo.slice(0, antes).includes(idioma);
  return { corte: { trecho, letra: onde - (comecos[trecho] ?? 0) }, ...(inteira.sinal ? { sinal: inteira.sinal } : {}), simples };
}

/** Os sinais que podem vir antes do número da fórmula. */
const SINAIS_ANTES = new Set(["−", "+", "±", "∓", "<", ">", "≤", "≥", "⩽", "⩾", "=", "≈", "∼", "≅", "≃", "(", "["]);

/** O "{.}" (ou o "{,}") sozinho entre as chaves, ou nada. */
const sinalEntreChaves = (n: No): string | null => (n.tipo === "grupo" && n.nos.length === 1 && n.nos[0].tipo === "letra" && /^[.,]$/.test(n.nos[0].letra) ? n.nos[0].letra : null);

/**
 * As duas metades de uma fórmula que começa por um número: a árvore é que se parte, e não o código, porque ela já traz os
 * atalhos por extenso. O `\num` e o `\qty` chegam como um `junto`, com o número dentro; o parêntese que cresce, como uma `cerca`.
 */
function partirFormula(t: TrechoDeFormula, idioma: SinalDecimal): { metades: [No[], No[]]; sinal?: SinalDecimal } | null {
  const { formula } = lerFormula(t);
  if (!formula) return null;
  const partir = (todos: readonly No[]): { metades: [No[], No[]]; sinal?: SinalDecimal } | null => {
    // "1{.}234{,}5": o ponto entre chaves parte o número em pedaços encostados. É um número só.
    const nos: No[] = [];
    for (const [k, n] of todos.entries()) {
      const ultimo = nos[nos.length - 1];
      const seguinte = todos[k + 1];
      if (n.tipo === "numero" && ultimo?.tipo === "numero") nos[nos.length - 1] = { ...ultimo, numero: ultimo.numero + n.numero };
      else if (sinalEntreChaves(n) && ultimo?.tipo === "numero" && seguinte?.tipo === "numero") nos[nos.length - 1] = { ...ultimo, numero: `${ultimo.numero}${sinalEntreChaves(n)}` };
      else nos.push(n);
    }
    let i = 0;
    while (i < nos.length) {
      const n = nos[i];
      if (n.tipo === "espaco" || (n.tipo === "sinal" && SINAIS_ANTES.has(n.sinal)) || (n.tipo === "delimitador" && n.lado === "abre")) i++;
      else break;
    }
    const antes = nos.slice(0, i);
    const n = nos[i];
    const depois = nos.slice(i + 1);
    if (!n) return null;
    if (n.tipo === "junto" || n.tipo === "grupo") {
      const p = partir(n.tipo === "junto" ? n.dentro : n.nos);
      // As metades continuam sem quebra: a caixa da célula as segura.
      return p && { ...p, metades: [[...antes, ...p.metades[0]], [...p.metades[1], ...depois]] };
    }
    if (n.tipo === "cerca" && n.partes.length === 1 && n.abre === "(" && n.fecha === ")") {
      const p = partir(n.partes[0]);
      return p && { ...p, metades: [[...antes, { tipo: "sinal", sinal: "(", papel: "abre" }, ...p.metades[0]], [...p.metades[1], { tipo: "sinal", sinal: ")", papel: "fecha" }, ...depois]] };
    }
    if (n.tipo === "indices" && n.base) {
      const p = partir([n.base]);
      if (!p) return null;
      const [ultimo, ...outros] = [...p.metades[1]].reverse();
      const comIndices: No = { ...n, base: ultimo };
      if (!ultimo) delete (comIndices as { base?: No }).base;
      return { ...p, metades: [[...antes, ...p.metades[0]], [...outros.reverse(), comIndices, ...depois]] };
    }
    if (n.tipo !== "numero") return null;
    // O espaço de milhar: "12\,345,6" são dois números com um espaço no meio.
    let escrito = n.numero;
    let quantos = 1;
    while (/^\d{1,3}(?: \d{3})*$/.test(escrito) && nos[i + quantos]?.tipo === "espaco" && nos[i + quantos + 1]?.tipo === "numero") {
      const seguinte = (nos[i + quantos + 1] as Extract<No, { tipo: "numero" }>).numero;
      if (!/^\d{3}(?!\d)/.test(seguinte)) break;
      escrito += ` ${seguinte}`;
      quantos += 2;
    }
    const inteira = parteInteira(escrito, idioma);
    if (!inteira) return null;
    const resto = nos.slice(i + quantos);
    // Uma conta ou um intervalo ("10−20", "3:4") não é um número só.
    const [a, b] = resto.filter((x) => x.tipo !== "espaco");
    if (a?.tipo === "sinal" && ["−", "/", ":", "+", "=", "–"].includes(a.sinal) && b) return null;
    const doNumero = nos.slice(i, i + quantos) as No[];
    const ultimo = doNumero[doNumero.length - 1] as Extract<No, { tipo: "numero" }>;
    const noUltimo = inteira.fim - (escrito.length - ultimo.numero.length);
    const sinal = inteira.sinal ? { sinal: inteira.sinal } : {};
    if (noUltimo >= ultimo.numero.length) return { metades: [[...antes, ...doNumero], [...resto]], ...sinal };
    return {
      metades: [
        [...antes, ...doNumero.slice(0, -1), ...(noUltimo > 0 ? [{ ...ultimo, numero: ultimo.numero.slice(0, noUltimo) }] : [])],
        [{ ...ultimo, numero: ultimo.numero.slice(noUltimo) }, ...resto],
      ],
      ...sinal,
    };
  };
  return partir(nosDaFormula(formula));
}

/** Uma metade da célula: os trechos dela, e o pedaço da fórmula quando o corte cai dentro de uma. */
export type Metade = readonly (Trecho | { pedaco: No[] })[];

/** A célula em duas metades, para quem as desenha. */
export function metadesDaCelula(trechos: readonly Trecho[], { corte }: NumeroDaCelula): readonly [Metade, Metade] {
  const antes = trechos.slice(0, corte.trecho);
  const depois = trechos.slice(corte.trecho + 1);
  if ("metades" in corte) {
    const [a, b] = corte.metades;
    return [[...antes, ...(a.length ? [{ pedaco: a }] : [])], [...(b.length ? [{ pedaco: b }] : []), ...depois]];
  }
  const t = trechos[corte.trecho];
  if (!t || !ehTexto(t)) return [antes, trechos.slice(corte.trecho)];
  const pedaco = (texto: string) => (texto ? [{ ...t, texto }] : []);
  return [[...antes, ...pedaco(t.texto.slice(0, corte.letra))], [...pedaco(t.texto.slice(corte.letra)), ...depois]];
}

/** O que cada célula "Pela vírgula" de uma tabela faz: o número dela, ou nulo quando ela fica no centro. */
export type NumerosDaTabela = ReadonlyMap<string, NumeroDaCelula | null>;

/**
 * As células "Pela vírgula" do corpo, pela chave "linha,coluna". Ficam de fora as do cabeçalho, que continuam como estavam. A
 * juntada para o lado não é de uma coluna só: vai para o centro.
 */
export function numerosDaTabela(b: Pick<Tabela, "linhas" | "cabecalho" | "juncoes" | "alinhamentos">, idioma: SinalDecimal): NumerosDaTabela {
  const saida = new Map<string, NumeroDaCelula | null>();
  if (!b.alinhamentos?.some((a) => a.alinhamento === "pela vírgula")) return saida;
  const juncoes = juncoesPorCelula(b.juncoes);
  for (const [chave, alinhamento] of alinhamentosPorCelula(b.alinhamentos)) {
    if (alinhamento !== "pela vírgula") continue;
    const [l, c] = chave.split(",").map(Number);
    if (l < b.cabecalho) continue;
    saida.set(chaveDaCelula(l, c), (juncoes.get(chave)?.colunas ?? 1) > 1 ? null : numeroDaCelula(b.linhas[l][c], idioma));
  }
  return saida;
}
