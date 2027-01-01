import { porExtenso, type Atalho } from "./atalhos";
import { EFEITOS } from "./catalogo";
import { ehEspaco, ehSinal, partir, sinal, type Pedaco } from "./pedacos";

// Os parênteses, os colchetes, as chaves e as barras que se abrem pela tecla (R27o-1). Enquanto se escreve, são um par que cresce
// com o que está dentro; no trabalho, o par que não cresceu se guarda como "f(q)", e não como "f\left(q\right)", porque no LaTeX o
// `\left` abre um vão entre o nome e o parêntese.
//
// Na peça e no LaTeX digitado, esse par se escreve com `\mleft…\mright`: o nosso leitor não conhece esses dois comandos, e por isso
// eles nunca vêm da pessoa. Um `\left(` que ela escreveu não leva a marca, e fica como está.

/** Os sinais que abrem e fecham, pelo sinal do teclado. */
export const SINAL_DO_LADO: Readonly<Record<string, string>> = { "(": "(", ")": ")", "[": "[", "]": "]", "\\lbrack": "[", "\\rbrack": "]", "\\{": "{", "\\}": "}", "\\lbrace": "{", "\\rbrace": "}", "|": "|", "\\vert": "|", "\\lvert": "|", "\\rvert": "|" };
/** O que fecha cada um. */
const FECHA: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}", "|": "|" };
const ABREM = new Set(["(", "[", "\\{", "\\lbrace", "\\lbrack", "\\lvert"]);
const FECHAM = new Set([")", "]", "\\}", "\\rbrace", "\\rbrack", "\\rvert"]);

/** O par se fecha com este sinal? "[0,1)" e "(0,1]" também são pares. */
export const fechaOPar = (abre: string, fecha: string): boolean => FECHA[abre] === fecha || ((abre === "(" || abre === "[") && (fecha === ")" || fecha === "]"));

/** O sinal do lado de um `\left`, com o espaço antes dele. */
export const UM_LADO = /^\s*(?:\\[a-zA-Z]+ ?|\\[^]|[^])/;

/** O comando leva um argumento: o `{}` depois dele é uma caixa por preencher, e um parêntese solto seria o argumento. */
export const levaArgumento = (comando: string): boolean => {
  const faz = EFEITOS.get(comando)?.faz;
  return !!faz && !["sinal", "funcao", "espaco", "tamanho", "alfabetoAteOFim", "limites", "semNumero", "filete"].includes(faz);
};

const ALTOS = new Set(["fracao", "chave", "seta", "empilhar", "linhasDoLimite", "tamanhoDoSinal", "caixa"]);

/** O conteúdo passa da altura de uma linha: uma fração, um somatório, uma matriz, uma potência de outra. Um expoente só, não. */
export function alta(l: readonly Pedaco[], daFechada?: (comando: string) => string | undefined): boolean {
  let base: Pedaco | undefined;
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (ehEspaco(p) || p.tipo === "cru") continue;
    if (p.tipo === "ambiente") return true;
    if (p.tipo === "grupo") {
      if (alta(p.dentro, daFechada)) return true;
      base = p;
      continue;
    }
    if (p.s === "^" || p.s === "_") {
      const dentro = seguinte(l, i);
      if (temIndice(dentro)) return true;
      const efeito = ehSinal(base) ? EFEITOS.get(base.s) : undefined;
      if (efeito?.faz === "funcao" && efeito.limites) return true;
      continue;
    }
    base = p;
    const efeito = EFEITOS.get(p.s);
    if (!efeito) {
      const codigo = daFechada?.(p.s);
      if (codigo !== undefined && alta(partir(codigo), daFechada)) return true;
      continue;
    }
    if (ALTOS.has(efeito.faz) || (efeito.faz === "sinal" && efeito.papel === "grande")) return true;
    if (efeito.faz === "raiz") {
      let j = i + 1;
      if (ehSinal(l[j], "[")) while (j < l.length && !ehSinal(l[j++], "]"));
      if (temIndice(seguinte(l, j - 1))) return true;
    }
  }
  return false;
}
/** O que vem logo depois de `i`: um grupo, ou uma peça só. */
function seguinte(l: readonly Pedaco[], i: number): readonly Pedaco[] {
  let j = i + 1;
  while (ehEspaco(l[j])) j++;
  const p = l[j];
  return p?.tipo === "grupo" ? p.dentro : p ? [p] : [];
}
const temIndice = (l: readonly Pedaco[]): boolean => l.some((p) => ehSinal(p, "^") || ehSinal(p, "_") || (p.tipo === "grupo" && temIndice(p.dentro)));

const extenso = (codigo: string, atalhos: readonly Atalho[]): string => {
  const r = porExtenso(codigo, atalhos);
  return "codigo" in r ? r.codigo : codigo;
};

/**
 * Os pares comuns de uma lista ("f(q)") com a marca, para que na peça cresçam se entrar uma fração. O que já é alto ("(\frac12)")
 * está assim porque a pessoa quis, e não se marca; nem o intervalo ao contrário ("]0,1["), que não é um par.
 */
export function marcarPares(l: readonly Pedaco[], daFechada?: (comando: string) => string | undefined): Pedaco[] {
  const abertos: { i: number; sinal: string }[] = [];
  const marcas = new Set<number>();
  const barreiras: number[] = [];
  let aoContrario = false;
  let antes: Pedaco | undefined;
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (ehEspaco(p)) continue;
    const de = antes;
    antes = p;
    if (!ehSinal(p)) continue;
    if (p.s === "\\left" || p.s === "\\mleft") barreiras.push(abertos.length);
    else if (p.s === "\\right" || p.s === "\\mright") abertos.length = Math.min(abertos.length, barreiras.pop() ?? 0);
    else if (p.s === "\\middle" || p.s === "\\\\" || p.s === "&") abertos.length = Math.min(abertos.length, barreiras[barreiras.length - 1] ?? 0);
    if (!ABREM.has(p.s) && !FECHAM.has(p.s)) continue;
    // O sinal de um `\left` ou de um `\big`, e o que é o argumento de um comando.
    if (ehSinal(de) && (/^(?:[\^_]|\\m?(?:left|right)|\\middle|\\not)$/.test(de.s) || levaArgumento(de.s))) {
      if (p.s === "[" && !/^\\m?left$|^\\middle$/.test(de.s)) {
        const fim = l.findIndex((x, n) => n > i && ehSinal(x, "]"));
        if (fim > 0 && /^(?:raiz|seta)$/.test(EFEITOS.get(de.s)?.faz ?? "")) i = fim;
      }
      continue;
    }
    const s = SINAL_DO_LADO[p.s];
    if (ABREM.has(p.s)) {
      if (s === "[" && aoContrario) aoContrario = false;
      else abertos.push({ i, sinal: s });
      continue;
    }
    const abriu = abertos.length > (barreiras[barreiras.length - 1] ?? 0) ? abertos[abertos.length - 1] : undefined;
    if (!abriu || !fechaOPar(abriu.sinal, s)) {
      if (s === "]") aoContrario = true;
      continue;
    }
    abertos.pop();
    const dentro = l.slice(abriu.i + 1, i);
    // `\displaystyle` e `\bf` valem até o fim da lista, e o par os cortaria.
    if (dentro.some((x) => ehSinal(x) && /^(?:tamanho|alfabetoAteOFim)$/.test(EFEITOS.get(x.s)?.faz ?? "")) || alta(dentro, daFechada)) continue;
    marcas.add(abriu.i).add(i);
  }
  return marcas.size ? l.flatMap((p, i) => (marcas.has(i) ? [sinal(ABREM.has((p as { s: string }).s) ? "\\mleft" : "\\mright"), p] : [p])) : [...l];
}

const TOKEN = /\\(?:[a-zA-Z]+|[^])/g;
/** Um comando de letras e a letra seguinte se juntariam. */
const juntar = (a: string, b: string): string => (/\\[a-zA-Z]+$/.test(a) && /^[a-zA-Z]/.test(b) ? `${a} ${b}` : a + b);

/** O código sem as marcas, como ele se guarda: o par que cresceu é `\left…\right`; o que não, os sinais comuns. */
export function semMarcas(codigo: string, atalhos: readonly Atalho[] = []): string {
  const de = codigo.indexOf("\\mleft");
  if (de < 0) return codigo;
  let fundo = 0;
  let direita = -1;
  TOKEN.lastIndex = de;
  for (let t = TOKEN.exec(codigo); t; t = TOKEN.exec(codigo)) {
    if (t[0] === "\\mleft") fundo++;
    else if (t[0] === "\\mright" && --fundo === 0) {
      direita = t.index;
      break;
    }
  }
  if (direita < 0) return codigo;
  const inicio = de + "\\mleft".length;
  const abre = UM_LADO.exec(codigo.slice(inicio))?.[0] ?? "";
  const depois = direita + "\\mright".length;
  const fecha = UM_LADO.exec(codigo.slice(depois))?.[0] ?? "";
  const dentro = semMarcas(codigo.slice(inicio + abre.length, direita), atalhos);
  const antes = codigo.slice(0, de);
  const [a, f] = [abre.trim(), fecha.trim()];
  const barra = (s: string) => (SINAL_DO_LADO[s] === "|" ? "|" : s);
  const comum = (s: string) => (s === "." ? "" : s === "\\lbrack" ? "[" : s === "\\rbrack" ? "]" : a === "." || f === "." ? barra(s) : s);
  const par = alta(partir(extenso(dentro, atalhos)))
    ? juntar(`\\left${barra(a)}`, `${dentro}\\right${barra(f)}`)
    : // Depois do `\\`, o "[" seria a distância entre as linhas.
      juntar(juntar(comum(a) === "[" && /\\\\\s*$/.test(antes) ? "\\lbrack" : comum(a), dentro), comum(f));
  return juntar(juntar(antes, par), semMarcas(codigo.slice(depois + fecha.length), atalhos));
}

/**
 * A vírgula que se acabou de escrever é a de uma lista: está entre parênteses, colchetes ou chaves ("f(1,2)", "{1,2}", "]0,1[").
 * `antes`: o que vem antes dela, um sinal por letra.
 */
export function dentroDeUmaLista(antes: string): boolean {
  const abertos: string[] = [];
  let de = "";
  for (const c of antes) {
    if (/\s/.test(c)) continue;
    const topo = abertos[abertos.length - 1];
    // "]0,1[" e "[0,1[": depois de um número ou de uma letra, com um colchete aberto, o "[" fecha.
    if (c === "[" && (topo === "]" || topo === "[") && /[\p{L}\d)}]/u.test(de)) abertos.pop();
    else if (c === "(" || c === "[" || c === "{") abertos.push(c);
    else if ((c === ")" || c === "]" || c === "}") && topo !== undefined) abertos.pop();
    else if (c === "]") abertos.push(c);
    de = c;
  }
  return abertos.length > 0;
}
