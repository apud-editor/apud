// Os atalhos que a própria pessoa cria (R27e-1): `\R` para ℝ, `\norma{x}` para ‖x‖. Ficam no trabalho, e o código guardado na
// fórmula é o atalho. O leitor nunca os vê: antes de ler, a fórmula se escreve por extenso (`porExtenso`), e é esse texto, o que ela
// *vale*, que viaja junto dela (`comVale`). Assim a memória do leitor e a dos desenhos não confundem dois trabalhos com o mesmo nome
// para coisas diferentes.

import { CATALOGO, EFEITOS } from "./catalogo";
import { ATALHO_SEM_FIM, lerCodigo, semCifroes, TAMANHO_MAXIMO, type FormulaEscrita } from "./ler";
import { ehNomeDeUnidade, fimDaChave, temNomeDeUnidade } from "./unidades";

export interface Atalho {
  /** Sem a barra: "norma". */
  nome: string;
  /** O que ele escreve, com `#1` a `#4` no lugar das caixas. */
  valor: string;
  /** Quantas caixas ele tem. Sem isto, nenhuma. */
  caixas?: number;
}

export const CAIXAS_DEMAIS = 4;

/** Onde a leitura está: na matemática, nas letras de um `\text{…}`, num `\ce{…}` ou num `\qty{…}`, que se leem de outro jeito. */
type Contexto = "formula" | "texto" | "quimica" | "unidade";
const DE_TEXTO = /^\\(?:text(?:rm|normal|it|bf|sf|tt|md|up)?|mbox)$/;

class SemFim extends Error {}

const porNome = (atalhos: readonly Atalho[]): Map<string, Atalho> => new Map(atalhos.map((a) => [a.nome, a]));
const espacos = (s: string, i: number): number => i + (/^\s*/.exec(s.slice(i)) as RegExpExecArray)[0].length;
const comandoEm = (s: string, i: number): string => (/^\\(?:[a-zA-Z]+|[^])?/u.exec(s.slice(i, i + 80)) as RegExpExecArray)[0];

/** Quantas caixas um comando do catálogo espera entre chaves. */
const ARGUMENTOS = new Map(CATALOGO.filter((i) => i.comando !== "\\left" && !i.comando.startsWith("\\begin")).map((i) => [i.comando, i.modelo?.match(/\{#\?\}/g)?.length ?? 0]));

/** O que ocupa a caixa de um atalho a partir de `i`: um grupo, ou só a peça seguinte. `null`: não há nada para ela. */
function caixaEm(s: string, i: number, nomes: ReadonlyMap<string, Atalho>): { dentro: string; fim: number } | null {
  const de = espacos(s, i);
  const c = s[de];
  if (c === undefined || /[}&^_'\]]/.test(c)) return null;
  if (c === "{") {
    const fim = fimDaChave(s, de);
    return fim < 0 ? null : { dentro: s.slice(de + 1, fim), fim: fim + 1 };
  }
  if (c !== "\\") {
    const letra = String.fromCodePoint(s.codePointAt(de) as number);
    return { dentro: letra, fim: de + letra.length };
  }
  const comando = comandoEm(s, de);
  if (/^\\(?:\\|end|right|middle|begin|left)?$/.test(comando)) return null;
  // `\norma\vetor{x}`: a peça é o comando com as caixas dele.
  let fim = de + comando.length;
  for (let n = nomes.get(comando.slice(1))?.caixas ?? ARGUMENTOS.get(comando) ?? 0; n > 0; n--) {
    const outra = caixaEm(s, fim, nomes);
    if (!outra) break;
    fim = outra.fim;
  }
  return { dentro: s.slice(de, fim), fim };
}

/** Um atalho usado no código, com o que está em cada caixa. */
export interface UsoDeAtalho {
  atalho: Atalho;
  de: number;
  ate: number;
  caixas: string[];
}

/** O atalho que começa em `i`, se há um. */
function usoEm(s: string, i: number, nomes: ReadonlyMap<string, Atalho>): UsoDeAtalho | null {
  const comando = comandoEm(s, i);
  const atalho = comando.length > 1 ? nomes.get(comando.slice(1)) : undefined;
  if (!atalho) return null;
  let ate = i + comando.length;
  // `\norma*{…}` e `\norma[\big]{…}`: o tamanho à mão do `\DeclarePairedDelimiter`. O nosso já cresce sozinho.
  if (atalho.caixas) ate += (/^(?:\*(?=\s*\{)|\[\\[bB]igg?\](?=\s*\{))/.exec(s.slice(ate)) ?? [""])[0].length;
  const caixas: string[] = [];
  for (let n = atalho.caixas ?? 0; n > 0; n--) {
    const caixa = caixaEm(s, ate, nomes);
    caixas.push(caixa?.dentro ?? "");
    if (caixa) ate = caixa.fim;
  }
  return { atalho, de: i, ate, caixas };
}

/** O que um atalho tem em cada caixa dele, para quem anda pelo código saber como ler o que se escreveu nela. */
type CaixasDe = (nome: string) => readonly Contexto[] | undefined;

/** O que um comando ainda espera: quantas caixas, e o que cada uma tem dentro (nulo: o mesmo que em volta). */
interface Espera {
  faltam: number;
  dentro: readonly (Contexto | null)[];
  /** De um atalho: um `^` logo depois dele deixa as caixas vazias, em vez de ir para dentro delas (como em `caixaEm`). */
  atalho: boolean;
}

/** Anda pelo código e diz a `ver` cada comando e cada caixa (`#1`), com o contexto dele. O que `ver` devolve entra no lugar. */
function percorrer(s: string, contexto: Contexto, ver: (i: number, onde: Contexto, faltam: number, saida: string) => { texto: string; fim: number } | null, caixasDe?: CaixasDe): string {
  let saida = "";
  /** O que cada chave (ou cifrão) aberta interrompeu. */
  const pilha: { contexto: Contexto; espera: Espera[]; cifrao: boolean; de: "{" | "$" }[] = [];
  let agora = contexto;
  /** Os comandos que ainda esperam caixas, o de fora primeiro: em `\frac\sqrt x y`, o `x` é da raiz, e o `y`, da fração. */
  let espera: Espera[] = [];
  let cifrao = false;
  const faltam = () => espera[espera.length - 1]?.faltam ?? 0;
  /** O que veio ocupou uma caixa de quem esperava. */
  const ocupar = () => {
    const quem = espera[espera.length - 1];
    if (quem && --quem.faltam <= 0) espera.pop();
  };
  const esperar = (dentro: readonly (Contexto | null)[], atalho = false) => {
    if (dentro.length) espera.push({ faltam: dentro.length, dentro, atalho });
  };
  const voltar = (de: "{" | "$") => {
    // O cifrão que ficou aberto acaba na chave de fora.
    while (de === "{" && pilha[pilha.length - 1]?.de === "$") pilha.pop();
    const fora = pilha.pop();
    if (fora) ({ contexto: agora, espera, cifrao } = fora);
    else cifrao = false;
  };
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    const quem = espera[espera.length - 1];
    // Sem as chaves (`\\un\\N`), a peça já é a caixa.
    const troca = ver(i, quem?.dentro[quem.dentro.length - quem.faltam] ?? agora, quem?.faltam ?? 0, saida);
    if (troca) {
      saida += troca.texto;
      i = troca.fim;
      ocupar();
      continue;
    }
    if (c === "\\") {
      const comando = comandoEm(s, i);
      saida += comando;
      i += comando.length;
      const dele = caixasDe?.(comando.slice(1));
      const faz = EFEITOS.get(comando)?.faz;
      const oDele: Contexto | null = DE_TEXTO.test(comando) ? "texto" : faz === "quimica" ? "quimica" : faz === "medida" ? "unidade" : null;
      const novos = oDele === "texto" ? 1 : (ARGUMENTOS.get(comando) ?? 0);
      ocupar();
      esperar(dele ?? Array.from({ length: novos }, () => oDele), !!dele);
      continue;
    }
    saida += c;
    i++;
    while (/[&^_'\]]/.test(c) && espera[espera.length - 1]?.atalho) espera.pop();
    if (c === "{") {
      const dentro = quem?.dentro[quem.dentro.length - quem.faltam] ?? null;
      ocupar();
      pilha.push({ contexto: agora, espera, cifrao, de: "{" });
      agora = dentro ?? agora;
      espera = [];
      cifrao = false;
    } else if (c === "}") voltar("{");
    else if (c === "$" && cifrao) voltar("$");
    else if (c === "$" && agora !== "formula") {
      // `\text{se $x$}`: ali dentro é fórmula de novo.
      ocupar();
      pilha.push({ contexto: agora, espera, cifrao, de: "$" });
      agora = "formula";
      espera = [];
      cifrao = true;
    } else if (c === "^" || c === "_") {
      if (agora === "formula") esperar([null]);
    } else if (faltam() && !/[\s[]/.test(c)) ocupar();
    else if (c === "[" && faltam()) {
      // `\sqrt[3]{x}`, `\qty[opções]{…}`: as caixas continuam esperando.
      const fim = s.indexOf("]", i);
      if (fim >= 0 && !s.slice(i, fim).includes("\\")) {
        saida += s.slice(i, fim + 1);
        i = fim + 1;
      }
    }
  }
  return saida;
}

/** O que cada caixa de cada atalho tem dentro: em `\un{\N}`, com `\un` valendo `\qty{5}{#1}`, o `\N` é a unidade. */
function caixasDosAtalhos(nomes: ReadonlyMap<string, Atalho>): CaixasDe {
  const sabidas = new Map<string, Contexto[]>();
  const de: CaixasDe = (nome) => {
    const a = nomes.get(nome);
    if (!a) return undefined;
    const pronta = sabidas.get(nome);
    if (pronta) return pronta;
    const caixas: Contexto[] = Array.from({ length: a.caixas ?? 0 }, () => "formula");
    sabidas.set(nome, caixas);
    if (!caixas.length) return caixas;
    const vistas = new Set<number>();
    percorrer(
      a.valor,
      "formula",
      (i, onde) => {
        const k = a.valor[i] === "#" ? Number(a.valor[i + 1]) : 0;
        if (k && k <= caixas.length && !vistas.has(k)) {
          vistas.add(k);
          caixas[k - 1] = onde;
        }
        return null;
      },
      de,
    );
    return caixas;
  };
  return de;
}
/** `\N` numa medida é o newton, e não o atalho da pessoa. */
const ehAUnidade = (nome: string, onde: Contexto): boolean => onde === "unidade" && ehNomeDeUnidade(nome);

const pecaUnica = new Map<string, boolean>();
/** O valor é uma peça só (`\mathbb{R}`, `\sum`, um parêntese que cresce): o que vem depois se prende a ela sem precisar de chaves. */
function ehUmaPeca(valor: string): boolean {
  let sabido = pecaUnica.get(valor);
  if (sabido === undefined) {
    const { formula } = lerCodigo(valor);
    const nos = formula?.linhas.length === 1 && formula.linhas[0].celulas.length === 1 ? formula.linhas[0].celulas[0] : null;
    sabido = !!nos && nos.length === 1 && nos[0].tipo !== "indices" && nos[0].tipo !== "tamanho" && !(nos[0].tipo === "numero" && nos[0].numero.length > 1);
    if (pecaUnica.size > 1000) pecaUnica.clear();
    pecaUnica.set(valor, sabido);
  }
  return sabido;
}

/** Põe um valor no lugar do atalho (ou da caixa), sem ele se juntar com o que está em volta: `\dobro^2` é o quadrado de tudo. */
function encaixar(valor: string, onde: Contexto, faltam: number, antes: string, depois: string): string {
  if (onde !== "formula") {
    const la = onde !== "texto" ? valor : valor.trim() ? `$${valor}$` : "";
    return faltam ? `{${la}}` : la;
  }
  const seguinte = depois.trimStart()[0] ?? "";
  const preso = /[\^_']/.test(seguinte);
  if (faltam || !valor.trim()) return faltam || preso ? `{${valor}}` : valor;
  const limpo = valor.trim();
  const emChaves =
    (preso && !ehUmaPeca(limpo)) ||
    /^[\^_']/.test(limpo) ||
    /\\(?:displaystyle|textstyle|scriptstyle|scriptscriptstyle|rm|bf|it|cal)(?![a-zA-Z])/.test(limpo) ||
    (/^[\d,.]/.test(limpo) && /[\d,.}]$/.test(antes.trimEnd())) ||
    (/[\d,.]$/.test(limpo) && /^[\d,.{]/.test(seguinte));
  if (emChaves) return `{${valor}}`;
  // Um nome de comando e a letra seguinte se juntariam noutro comando.
  return (/\\[a-zA-Z]+$/.test(antes) && /^[a-zA-Z]/.test(valor) ? " " : "") + valor + (/\\[a-zA-Z]+$/.test(valor) && /^[a-zA-Z]/.test(depois) ? " " : "");
}

/** O que se escreveu numa caixa, no lugar do `#1`. Vazia, ela continua uma caixa: `{}`. Num texto, o que se escreveu já é texto. */
function naCaixa(dentro: string, onde: Contexto, faltam: number, antes: string, depois: string): string {
  if (onde === "texto") return faltam ? `{${dentro}}` : dentro;
  if (!dentro.trim() && onde === "formula") return antes.endsWith("{") && depois.startsWith("}") ? "" : "{}";
  return encaixar(dentro, onde, faltam, antes, depois);
}

/** O código com os atalhos trocados pelo que eles valem. */
class Expansao {
  private corpos = new Map<string, string>();
  private pilha: string[] = [];
  private vezes = 0;
  private fundo = 0;
  constructor(private readonly nomes: ReadonlyMap<string, Atalho>) {}

  /** Um texto que cresce demais, ou que não acaba, para aqui. */
  private medir(s: string): string {
    if (s.length > TAMANHO_MAXIMO) throw new SemFim("com os atalhos por extenso, a fórmula fica grande demais");
    return s;
  }

  /** O valor de um atalho, já com os outros atalhos de dentro dele por extenso e as caixas ainda em `#1`. */
  corpo(a: Atalho): string {
    const pronto = this.corpos.get(a.nome);
    if (pronto !== undefined) return pronto;
    if (this.pilha.includes(a.nome)) throw new SemFim(`o atalho \\${a.nome} chama a si mesmo`);
    this.pilha.push(a.nome);
    const corpo = this.codigo(a.valor, "formula");
    this.pilha.pop();
    this.corpos.set(a.nome, corpo);
    return corpo;
  }

  codigo(s: string, contexto: Contexto): string {
    if (++this.fundo > 60) throw new SemFim("há atalhos demais um dentro do outro");
    let tamanho = 0;
    const saida = percorrer(s, contexto, (i, onde, faltam, antes) => {
      if (s[i] !== "\\") return null;
      const uso = usoEm(s, i, this.nomes);
      if (!uso || ehAUnidade(uso.atalho.nome, onde)) return null;
      if (++this.vezes > 2000) throw new SemFim("há atalhos demais nesta fórmula");
      const texto = encaixar(this.comCaixas(this.corpo(uso.atalho), uso.caixas, onde), onde, faltam, antes, s.slice(uso.ate));
      tamanho += texto.length;
      if (tamanho > TAMANHO_MAXIMO) this.medir(" ".repeat(tamanho));
      return { texto, fim: uso.ate };
    });
    this.fundo--;
    return this.medir(saida);
  }

  /** O corpo com o que se escreveu em cada caixa no lugar dela. */
  private comCaixas(corpo: string, caixas: readonly string[], contexto: Contexto): string {
    if (!caixas.length) return corpo;
    const prontas = new Map<string, string>();
    let tamanho = 0;
    const saida = percorrer(corpo, contexto === "texto" ? "formula" : contexto, (i, onde, faltam, antes) => {
      const qual = corpo[i] === "#" ? Number(corpo[i + 1]) : 0;
      if (!qual || qual > caixas.length) return null;
      const chave = `${qual}${onde}`;
      if (!prontas.has(chave)) prontas.set(chave, this.codigo(caixas[qual - 1], onde));
      const dentro = prontas.get(chave) as string;
      tamanho += dentro.length;
      if (tamanho > TAMANHO_MAXIMO) this.medir(" ".repeat(tamanho));
      return { texto: naCaixa(dentro, onde, faltam, antes, corpo.slice(i + 2)), fim: i + 2 };
    });
    return this.medir(saida);
  }
}

/** O que o atalho vale, com os outros atalhos por extenso e as caixas dele em `#1`. Null: ele não tem fim. */
export function corpoDoAtalho(a: Atalho, atalhos: readonly Atalho[]): string | null {
  try {
    return new Expansao(porNome(atalhos)).corpo(a);
  } catch (e) {
    if (e instanceof SemFim || e instanceof RangeError) return null;
    throw e;
  }
}

const usaAlgum = (codigo: string, nomes: ReadonlyMap<string, Atalho>): boolean => {
  for (const m of codigo.matchAll(/\\(?:([a-zA-Z]+)|[^])/gu)) if (m[1] && nomes.has(m[1])) return true;
  return false;
};

/** O código com todos os atalhos por extenso; ou o motivo de não dar. */
export function porExtenso(codigo: string, atalhos: readonly Atalho[]): { codigo: string } | { motivo: string } {
  if (!atalhos.length) return { codigo };
  const nomes = porNome(atalhos);
  if (!usaAlgum(codigo, nomes)) return { codigo };
  try {
    return { codigo: new Expansao(nomes).codigo(semCifroes(codigo), "formula") };
  } catch (e) {
    if (e instanceof SemFim) return { motivo: e.message };
    if (e instanceof RangeError) return { motivo: "há atalhos demais um dentro do outro" };
    throw e;
  }
}

/**
 * O que a fórmula vale, para ir junto dela. Sem atalho nenhum, nada: a fórmula é ela mesma, e os trabalhos de antes não mudam. Um
 * atalho sem fim vale o motivo, com um sinal que ninguém digita na frente: o leitor o recusa com ele.
 */
export function valeDe(codigo: string, atalhos: readonly Atalho[]): string | undefined {
  if (!atalhos.length || !codigo.includes("\\")) return undefined;
  const r = porExtenso(codigo, atalhos);
  if ("motivo" in r) return ATALHO_SEM_FIM + r.motivo;
  return r.codigo === codigo ? undefined : r.codigo;
}

/** A fórmula (o trecho, a equação) com o que ela vale hoje. Se já estava certa, é o mesmo objeto. */
export function comVale<T extends FormulaEscrita>(f: T, atalhos: readonly Atalho[]): T & FormulaEscrita {
  const vale = valeDe(f.formula, atalhos);
  if (f.vale === vale) return f;
  const { vale: _, ...resto } = f;
  return (vale === undefined ? resto : { ...resto, vale }) as T;
}

/** Muda o de dentro dos cifrões de fora (`$\\R$`), que o leitor tira antes de ler. */
function dentroDosCifroes(codigo: string, mudar: (s: string) => string): string {
  const dentro = semCifroes(codigo);
  const de = codigo.indexOf(dentro);
  const novo = mudar(dentro);
  if (novo === dentro) return codigo;
  // Um cifrão novo lá dentro, num texto: os de fora já não seriam um par.
  return novo.includes("$") ? novo : codigo.slice(0, de) + novo + codigo.slice(de + dentro.length);
}

/** Troca no código cada uso dos atalhos pelo que `fazer` diz (`null` deixa como está), também dentro das caixas. */
export function trocarUsos(codigo: string, atalhos: readonly Atalho[], fazer: (uso: UsoDeAtalho, onde: Contexto, trocar: (s: string, caixa: number) => string, faltam: number) => string | null): string {
  const nomes = porNome(atalhos);
  if (!usaAlgum(codigo, nomes)) return codigo;
  const caixasDe = caixasDosAtalhos(nomes);
  let fundo = 0;
  const andar = (s: string, contexto: Contexto): string => {
    if (++fundo > 60) return s;
    const saida = percorrer(s, contexto, (i, onde, faltam) => {
      if (s[i] !== "\\") return null;
      const uso = usoEm(s, i, nomes);
      if (!uso || ehAUnidade(uso.atalho.nome, onde)) return null;
      const texto = fazer(uso, onde, (x, k) => andar(x, caixasDe(uso.atalho.nome)?.[k] ?? "formula"), faltam);
      return texto === null ? null : { texto, fim: uso.ate };
    }, caixasDe);
    fundo--;
    return saida;
  };
  try {
    return dentroDosCifroes(codigo, (s) => andar(s, "formula"));
  } catch (e) {
    // Milhares de atalhos um dentro do outro: o leitor já não a lia.
    if (e instanceof RangeError) return codigo;
    throw e;
  }
}

/** `\velho{a}` passa a `\novo{a}`. */
export function comOutroNome(codigo: string, velho: string, novo: string, atalhos: readonly Atalho[] = []): string {
  let saida = "";
  let feito = 0;
  for (const i of lugaresDoNome(codigo, new Set([velho]), atalhos)) {
    saida += `${codigo.slice(feito, i)}\\${novo}`;
    feito = i + 1 + velho.length;
  }
  return saida + codigo.slice(feito);
}

/** Onde estão no código os comandos com estes nomes, sem as unidades de mesmo nome. */
function lugaresDoNome(codigo: string, quais: ReadonlySet<string>, atalhos: readonly Atalho[]): number[] {
  const lugares: number[] = [];
  let temUnidade = false;
  for (const m of codigo.matchAll(/\\(?:([a-zA-Z]+)|[^])/gu)) {
    if (!m[1] || !quais.has(m[1])) continue;
    lugares.push(m.index);
    temUnidade ||= ehNomeDeUnidade(m[1]);
  }
  if (!temUnidade) return lugares;
  const certos: number[] = [];
  const percorrido = (i: number, onde: Contexto) => {
    const nome = codigo[i] === "\\" ? comandoEm(codigo, i).slice(1) : "";
    if (nome && quais.has(nome) && !ehAUnidade(nome, onde)) certos.push(i);
    return null;
  };
  percorrer(codigo, "formula", percorrido, caixasDosAtalhos(porNome(atalhos)));
  return certos;
}
/** O código usa algum destes atalhos? */
export const usaOsNomes = (codigo: string, quais: ReadonlySet<string>, atalhos: readonly Atalho[]): boolean => lugaresDoNome(codigo, quais, atalhos).length > 0;

/** O atalho ganhou caixas: cada uso dele ganha as que faltam, vazias, antes que elas engulam o que vem depois. */
export function comMaisCaixas(codigo: string, atalho: Atalho, atalhos: readonly Atalho[], quantas: number): string {
  const faltam = quantas - (atalho.caixas ?? 0);
  if (faltam <= 0) return codigo;
  return trocarUsos(codigo, atalhos, ({ atalho: a, caixas }, _, trocar) => {
    if (a.nome !== atalho.nome) return caixas.length ? `\\${a.nome}${caixas.map((c, k) => `{${trocar(c, k)}}`).join("")}` : null;
    return `\\${a.nome}${caixas.map((c, k) => `{${trocar(c, k)}}`).join("")}${"{}".repeat(faltam)}`;
  });
}

/** O código com um atalho só por extenso, e os outros como estão: o que fica quando ele é apagado. */
export function semOAtalho(codigo: string, atalho: Atalho, atalhos: readonly Atalho[]): string {
  // Só ele se troca; os outros precisam ser conhecidos para se saber o que é caixa de quem.
  const nomes = porNome(atalhos);
  if (!usaAlgum(codigo, new Map([[atalho.nome, atalho]]))) return codigo;
  const caixasDe = caixasDosAtalhos(nomes);
  let vezes = 0;
  const andar = (s: string, contexto: Contexto): string => {
    const saida = percorrer(s, contexto, (i, onde, faltam, antes) => {
      if (s[i] !== "\\") return null;
      const uso = usoEm(s, i, nomes);
      if (!uso || uso.atalho.nome !== atalho.nome || ehAUnidade(atalho.nome, onde)) return null;
      if (++vezes > 2000 || antes.length > TAMANHO_MAXIMO) throw new SemFim();
      const corpo = percorrer(atalho.valor, onde === "texto" ? "formula" : onde, (k, la, espera, ate) => {
        const qual = atalho.valor[k] === "#" ? Number(atalho.valor[k + 1]) : 0;
        if (!qual || qual > uso.caixas.length) return null;
        const dentro = andar(uso.caixas[qual - 1], la);
        return { texto: naCaixa(dentro, la, espera, ate, atalho.valor.slice(k + 2)), fim: k + 2 };
      }, caixasDe);
      return { texto: encaixar(corpo, onde, faltam, antes, s.slice(uso.ate)), fim: uso.ate };
    }, caixasDe);
    if (saida.length > TAMANHO_MAXIMO) throw new SemFim();
    return saida;
  };
  try {
    return dentroDosCifroes(codigo, (s) => andar(s, "formula"));
  } catch (e) {
    if (e instanceof SemFim || e instanceof RangeError) return codigo;
    throw e;
  }
}

/** Os nomes dos atalhos que o código usa. */
export function atalhosUsados(codigo: string, atalhos: readonly Atalho[]): Set<string> {
  const nomes = porNome(atalhos);
  return new Set(lugaresDoNome(codigo, new Set(nomes.keys()), atalhos).map((i) => comandoEm(codigo, i).slice(1)));
}

// ---- Criar um atalho ----

/** Os que o leitor entende sem estarem no catálogo, e os que são da peça de fórmula. */
const RESERVADOS = new Set(["begin", "end", "left", "right", "middle", "placeholder", "class", "bond", "color", "textcolor", "def", "newcommand", "renewcommand", "providecommand", "limits", "nolimits"]);
export const NOME_TOMADO = "Esse nome já é de outro sinal.";
export const NOME_REPETIDO = "Já existe um atalho com esse nome.";

/** A maior caixa que o valor usa (`#2` → 2), e a que ele pula. */
export function caixasDoValor(valor: string): { quantas: number; falta?: number } {
  const usadas = new Set<number>();
  for (const m of valor.matchAll(/\\[^]|#([1-9])/g)) if (m[1]) usadas.add(Number(m[1]));
  const quantas = Math.max(0, ...usadas);
  const falta = Array.from({ length: quantas }, (_, k) => k + 1).find((k) => !usadas.has(k));
  return { quantas, ...(falta ? { falta } : {}) };
}

/** O valor com uma letra em cada caixa, para se ver e se ler. */
export const comLetrasNasCaixas = (valor: string): string => valor.replace(/\\[^]|#([1-9])/g, (tudo, k?: string) => (k ? `{${"xyzw"[Number(k) - 1] ?? "x"}}` : tudo));

/** O que o atalho vale, com um quadrado em cada caixa: é como ele se mostra numa lista e na busca. Vazio se ele não se abre. */
export function amostraDoAtalho(a: Atalho, atalhos: readonly Atalho[]): string {
  const caixas = a.caixas ?? 0;
  for (const caixa of caixas ? ["{\\square}", "{1}"] : [""]) {
    const r = porExtenso(`\\${a.nome}${caixa.repeat(caixas)}`, atalhos);
    if ("codigo" in r && lerCodigo(r.codigo).formula) return r.codigo;
  }
  return "";
}

/** O que há de errado com o nome. */
export function problemaDoNome(nome: string, outros: readonly Atalho[]): string | null {
  if (!nome) return "Falta o nome.";
  if (!/^[a-zA-Z]+$/.test(nome)) return "Use só letras sem acento no nome.";
  if (EFEITOS.has(`\\${nome}`) || RESERVADOS.has(nome) || temNomeDeUnidade(nome)) return NOME_TOMADO;
  if (outros.some((a) => a.nome === nome)) return NOME_REPETIDO;
  return null;
}

/** O que há de errado com o valor. `outros`: os demais atalhos, que ele pode usar. */
export function problemaDoValor(a: Atalho, outros: readonly Atalho[]): string | null {
  const valor = semCifroes(a.valor);
  if (!valor) return "Falta a fórmula.";
  const { quantas, falta } = caixasDoValor(valor);
  if (quantas > CAIXAS_DEMAIS || (a.caixas ?? 0) > CAIXAS_DEMAIS) return "Um atalho tem no máximo quatro caixas, de #1 a #4.";
  if (falta && !a.caixas) return `Falta a caixa #${falta}.`;
  const errado = (comCaixas: string): string | null => {
    const r = porExtenso(comCaixas, [...outros.filter((o) => o.nome !== a.nome), { ...a, valor }]);
    const motivo = "motivo" in r ? r.motivo : lerCodigo(r.codigo).erro?.motivo;
    return motivo ? `${motivo[0].toUpperCase()}${motivo.slice(1)}.` : null;
  };
  // A caixa pode ser a de um número (`\qty{#1}{kg}`), em que uma letra não serve; ou a de uma unidade, em que o número não serve.
  const comLetras = errado(comLetrasNasCaixas(valor));
  return comLetras && quantas && [..."1m"].some((x) => !errado(valor.replace(/\\[^]|#[1-9]/g, (t) => (t[0] === "#" ? x : t)))) ? null : comLetras;
}

export const problemaDoAtalho = (a: Atalho, outros: readonly Atalho[]): string | null => problemaDoNome(a.nome, outros) ?? problemaDoValor(a, outros);

// ---- Colar as definições do LaTeX ----

const DEFINICAO = /\\(newcommand|renewcommand|providecommand|DeclareRobustCommand|DeclarePairedDelimiter|DeclareMathOperator|def)(?![a-zA-Z])\s*(\*?)\s*/g;
/** O texto colado define atalhos. */
export const temDefinicoes = (texto: string): boolean => new RegExp(DEFINICAO.source).test(texto);

/** Os atalhos que um pedaço de LaTeX define, e os que não dá para trazer, com o motivo. */
export function lerDefinicoes(texto: string, jaTem: readonly Atalho[] = []): { atalhos: Atalho[]; recusados: { nome: string; motivo: string }[] } {
  // O comentário vai até o fim da linha; `\%` é um sinal.
  const s = texto.replace(/(^|[^\\])((?:\\\\)*)%.*$/gm, "$1$2");
  const lidos: Atalho[] = [];
  const recusados: { nome: string; motivo: string }[] = [];
  const quer = new RegExp(DEFINICAO.source, "g");
  for (let m = quer.exec(s); m; m = quer.exec(s)) {
    const [, qual, estrela] = m;
    let i = m.index + m[0].length;
    const grupo = (): string | null => {
      i = espacos(s, i);
      if (s[i] !== "{") {
        const comando = s[i] === "\\" ? comandoEm(s, i) : "";
        i += comando.length;
        return comando || null;
      }
      const fim = fimDaChave(s, i);
      if (fim < 0) return null;
      const dentro = s.slice(i + 1, fim);
      i = fim + 1;
      return dentro;
    };
    const nome = /^\s*\\([^\s\\{}]+)\s*$/.exec(grupo() ?? "")?.[1];
    if (!nome) continue;
    const recusar = (motivo: string) => void recusados.push({ nome, motivo });
    let caixas = 0;
    let valor: string | null;
    if (qual === "DeclarePairedDelimiter") {
      const abre = grupo();
      const fecha = grupo();
      valor = abre && fecha ? `\\left${abre.trim()} #1\\right${fecha.trim()}` : null;
      caixas = 1;
    } else if (qual === "DeclareMathOperator") {
      const dentro = grupo();
      valor = dentro ? `\\operatorname${estrela}{${dentro.trim()}}` : null;
    } else {
      if (qual === "def") {
        const parametros = /^\s*((?:#\d\s*)*)/.exec(s.slice(i)) as RegExpExecArray;
        caixas = parametros[1].replace(/[^#]/g, "").length;
        i += parametros[0].length;
      } else {
        const quantas = /^\s*\[\s*(\d)\s*\]/.exec(s.slice(i));
        if (quantas) {
          caixas = Number(quantas[1]);
          i += quantas[0].length;
        }
        if (/^\s*\[/.test(s.slice(i))) {
          recusar("Um atalho não pode ter uma caixa opcional.");
          continue;
        }
      }
      valor = grupo();
    }
    quer.lastIndex = Math.max(quer.lastIndex, i);
    if (valor === null) {
      recusar("A definição não está inteira.");
      continue;
    }
    // O `\ensuremath` só serve para usar o comando fora de uma fórmula.
    const limpo = valor.replace(/\\(?:ensuremath|xspace)(?![a-zA-Z])/g, "").trim();
    lidos.push({ nome, valor: limpo, ...(caixas ? { caixas } : {}) });
  }
  // Cada um pode usar os outros, em qualquer ordem. O último com o mesmo nome é o que vale, como no LaTeX.
  const ultimos = [...new Map(lidos.map((a) => [a.nome, a])).values()];
  let atalhos = ultimos;
  for (;;) {
    const bons = atalhos.filter((a) => {
      const outros = [...jaTem.filter((x) => x.nome !== a.nome && !atalhos.some((y) => y.nome === x.nome)), ...atalhos.filter((x) => x !== a)];
      const motivo = problemaDoNome(a.nome, []) ?? problemaDoValor(a, outros);
      if (motivo) recusados.push({ nome: a.nome, motivo });
      return !motivo;
    });
    if (bons.length === atalhos.length) return { atalhos: bons, recusados };
    atalhos = bons;
  }
}

/** A lista que veio de um arquivo; `null` se ela está estragada. */
export function atalhosDoArquivo(v: unknown): Atalho[] | null {
  if (!Array.isArray(v)) return null;
  const vistos = new Set<string>();
  const saida: Atalho[] = [];
  for (const a of v as (Partial<Atalho> | null)[]) {
    if (!a || typeof a !== "object" || typeof a.nome !== "string" || !/^[a-zA-Z]+$/.test(a.nome) || typeof a.valor !== "string" || vistos.has(a.nome)) return null;
    if (a.caixas !== undefined && !(Number.isInteger(a.caixas) && a.caixas >= 1 && a.caixas <= CAIXAS_DEMAIS)) return null;
    vistos.add(a.nome);
    saida.push({ nome: a.nome, valor: a.valor, ...(a.caixas ? { caixas: a.caixas } : {}) });
  }
  return saida;
}
