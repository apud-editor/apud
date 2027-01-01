import { corpoDoAtalho, type Atalho, porExtenso } from "./atalhos";
import { EFEITOS } from "./catalogo";
import { lerCodigo, type No } from "./ler";
import { CURSOR } from "./latex-digitado";
import { argumento, ehSinal, escrever, partir, type Pedaco } from "./pedacos";

// O que a peça de fórmula não conhece e a pessoa escreve nela (R27e-1): os atalhos dela, as medidas e as reações.
//
// - **Com caixas em que se escreve** (`\norma{x}`, `\qty{9,81}{m/s^2}`): entra como o desenho, num `\class{…}` com um número, e cada
//   caixa noutro. Na volta, o número diz o que era, e o que está nas caixas é o que se escreveu.
// - **Fechado** (`\R`, `\ce{…}`, um atalho que usa a mesma caixa duas vezes): entra como um comando novo da peça, com um nome que só
//   existe ali. Ela o devolve como veio, e ele volta a ser o código que era.

/** O alfabeto de uma caixa: as letras que se escrevem nela saem retas, ou em negrito, sem ninguém pedir. */
export type JeitoDaCaixa = { variant: string; variantStyle?: string };
const ALFABETOS: Readonly<Record<string, JeitoDaCaixa>> = {
  "\\mathrm": { variant: "normal", variantStyle: "up" },
  "\\mathbf": { variant: "normal", variantStyle: "bold" },
  "\\mathit": { variant: "normal", variantStyle: "italic" },
  "\\mathbb": { variant: "double-struck", variantStyle: "up" },
  "\\mathcal": { variant: "calligraphic", variantStyle: "up" },
  "\\mathfrak": { variant: "fraktur", variantStyle: "up" },
  "\\mathsf": { variant: "sans-serif", variantStyle: "up" },
  "\\mathtt": { variant: "monospace", variantStyle: "up" },
};
export const RETAS = ALFABETOS["\\mathrm"];
export const jeitoDoAlfabeto = (comando: string): JeitoDaCaixa | undefined => ALFABETOS[comando];

/** As caixas, dentro do código que a peça vê. A letra que marca cada uma só existe aqui. */
const MARCAS = ["\ue001", "\ue002", "\ue003", "\ue004"];
/** As mesmas, em letras que o nosso leitor aceita e ninguém digita: para comparar a moldura. */
export const LETRAS_DAS_CAIXAS = ["\ua641", "\ua643", "\ua645", "\ua647"];

/** O desenho de um atalho com um lugar para cada caixa, e o alfabeto de cada uma. */
export interface Moldura {
  id: number;
  atalho: Atalho;
  /** O que ele vale, com as marcas no lugar das caixas. */
  texto: string;
  alfabetos: (string | null)[];
}

const temCaixa = (l: readonly Pedaco[]): boolean => /(^|[^\\])#/.test(escrever(l));

/** O desenho do atalho em que dá para escrever nas caixas. Null: uma caixa usada duas vezes, nenhuma, ou num lugar que não se edita. */
function molduraDe(corpo: string, caixas: number): { texto: string; alfabetos: (string | null)[] } | null {
  const vezes = Array<number>(caixas).fill(0);
  const alfabetos = Array<string | null>(caixas).fill(null);
  let serve = true;
  const caixaEm = (l: readonly Pedaco[], i: number): number => {
    const n = l[i + 1];
    return ehSinal(l[i], "#") && ehSinal(n) && /^[1-4]$/.test(n.s) && Number(n.s) <= caixas ? Number(n.s) : 0;
  };
  const marca = (k: number): Pedaco => (vezes[k - 1]++, { tipo: "sinal", s: MARCAS[k - 1] });
  const andar = (l: readonly Pedaco[]): Pedaco[] => {
    const saida: Pedaco[] = [];
    for (let i = 0; i < l.length; i++) {
      const p = l[i];
      const k = caixaEm(l, i);
      if (k) {
        saida.push(marca(k));
        i++;
        continue;
      }
      if (p.tipo === "grupo") saida.push({ ...p, dentro: andar(p.dentro) });
      else if (p.tipo === "ambiente") saida.push({ ...p, linhas: p.linhas.map((c) => c.map(andar)) });
      else if (p.tipo === "cru") {
        if (/(^|[^\\])#/.test(p.s)) serve = false;
        saida.push(p);
      } else {
        const faz = EFEITOS.get(p.s)?.faz;
        if (faz === "alfabetoAteOFim" && temCaixa(l.slice(i))) serve = false;
        if (faz === "alfabeto" || faz === "nomeDeFuncao" || faz === "ignorar" || p.s === "\\hspace") {
          const a = argumento(l, i + 1);
          if (a && temCaixa(a.dentro)) {
            const so = caixaEm(a.dentro, 0);
            // `\mathbf{#1}`: a caixa é que tem o negrito.
            if (so && a.dentro.length === 2 && (ALFABETOS[p.s] || p.s === "\\boldsymbol" || p.s === "\\bm")) {
              if (!ALFABETOS[p.s]) saida.push(p, { tipo: "grupo", dentro: [marca(so)] });
              else {
                alfabetos[so - 1] = p.s;
                saida.push(marca(so));
              }
              i = a.fim - 1;
              continue;
            }
            serve = false;
          }
        }
        saida.push(p);
      }
    }
    return saida;
  };
  const texto = escrever(andar(partir(corpo)));
  return serve && vezes.every((v) => v === 1) ? { texto, alfabetos } : null;
}

/** O que se vê numa caixa de uma medida, e como estava escrito. Sem mexer nela, o código volta como era. */
interface Caixa {
  cru: string;
  visto: string;
}
export interface MedidaAberta {
  comando: string;
  opcoes: string;
  numero?: Caixa;
  unidade?: Caixa;
}

/** O que a fórmula aberta tem de disfarçado: um por campo, porque os nomes valem só nele. */
export class Disfarces {
  private readonly fechadas = new Map<string, { nome: string; codigo: string; def: string }>();
  private readonly porNome = new Map<string, string>();
  private readonly molduras = new Map<string, Moldura | null>();
  private readonly porId: Moldura[] = [];
  private readonly medidas: MedidaAberta[] = [];
  /** Há comandos novos que a peça ainda não conhece. */
  novas = false;
  /** Uma moldura mudou e o atalho ficou por extenso: o campo se escreve de novo, sem o disfarce. */
  desfez = false;
  /** Os atalhos com caixas também entram fechados: quando o disfarce não volta igual. */
  soFechadas = false;
  /** Os pares comuns entram sem a marca de crescer (pares.ts): quando ela não volta igual. */
  semPares = false;

  constructor(readonly lerOsAtalhos: () => readonly Atalho[]) {}

  get atalhos(): readonly Atalho[] {
    return this.lerOsAtalhos();
  }

  /** O comando da peça que se desenha como `def` e volta a ser `codigo`. */
  fechar(codigo: string, def: string): string {
    const chave = `${codigo}\n${def}`;
    let f = this.fechadas.get(chave);
    if (!f) {
      let nome = "";
      for (let n = this.fechadas.size + 1; n > 0; n = Math.floor((n - 1) / 26)) nome = String.fromCharCode(97 + ((n - 1) % 26)) + nome;
      nome = `apudpeca${nome}`;
      f = { nome, codigo, def };
      this.fechadas.set(chave, f);
      this.porNome.set(`\\${nome}`, codigo);
      this.novas = true;
    }
    return `\\${f.nome}`;
  }
  codigoDaFechada(comando: string | undefined): string | undefined {
    return comando === undefined ? undefined : this.porNome.get(comando);
  }
  /** O código de uma peça fechada, com os atalhos por extenso. */
  porExtensoDaFechada(comando: string): string | undefined {
    const codigo = this.codigoDaFechada(comando);
    if (codigo === undefined) return undefined;
    const r = porExtenso(codigo, this.atalhos);
    return "codigo" in r ? r.codigo : codigo;
  }
  comandos(): Record<string, { def: string; captureSelection: true; expand: false }> {
    return Object.fromEntries([...this.fechadas.values()].map(({ nome, def }) => [nome, { def, captureSelection: true, expand: false }]));
  }

  moldura(atalho: Atalho): Moldura | null {
    if (this.soFechadas || !atalho.caixas) return null;
    const corpo = corpoDoAtalho(atalho, this.atalhos);
    if (corpo === null) return null;
    const chave = `${atalho.nome}\n${corpo}`;
    const pronta = this.molduras.get(chave);
    if (pronta !== undefined) return pronta;
    const m = molduraDe(corpo, atalho.caixas);
    const moldura = m && { ...m, id: this.porId.length, atalho };
    if (moldura) this.porId.push(moldura);
    this.molduras.set(chave, moldura);
    return moldura;
  }
  /** O atalho com o que se escreveu em cada caixa (já como a peça entende). */
  comCaixas(m: Moldura, dentro: readonly string[]): string {
    const texto = m.texto.replace(/[\ue001-\ue004]/g, (c) => {
      const k = MARCAS.indexOf(c);
      const alfabeto = m.alfabetos[k];
      const s = dentro[k]?.trim() ?? "";
      return `\\class{apud-arg-${k + 1}}{${!s ? "\\placeholder{}" : alfabeto && s !== "\\placeholder{}" ? `${alfabeto}{${s}}` : s}}`;
    });
    return `\\class{apud-m${m.id}}{${texto}}`;
  }
  molduraDoNome(classe: string): Moldura | undefined {
    const id = /^apud-m(\d+)$/.exec(classe)?.[1];
    return id === undefined ? undefined : this.porId[Number(id)];
  }
  /** O desenho da moldura, com as letras das caixas: para saber se ela ainda é a mesma. */
  comLetras = (m: Moldura): string => m.texto.replace(/[\ue001-\ue004]/g, (c) => LETRAS_DAS_CAIXAS[MARCAS.indexOf(c)]);

  /** A medida com as caixas dela abertas. Null: não dá, e ela entra fechada. */
  abrirMedida(comando: string, opcoes: string, partes: readonly string[]): string | null {
    const e = EFEITOS.get(comando);
    if (e?.faz !== "medida") return null;
    const [a = "", b = ""] = partes.map(semCaixaVazia);
    const comNumero = e.qual !== "unidade";
    const n = comNumero ? numeroNaCaixa(a) : "";
    const u = e.qual === "medida" ? unidadeNaCaixa(b, false) : e.qual === "unidade" ? unidadeNaCaixa(a, true) : "";
    if (n === null || u === null || (e.qual === "angulo" && a.includes(";"))) return null;
    const m: MedidaAberta = { comando, opcoes };
    const caixa = (classe: string, visto: string) => `\\class{${classe}}{${visto || "\\placeholder{}"}}`;
    const saida: string[] = [];
    if (comNumero) {
      m.numero = { cru: a, visto: textoDaCaixa(partir(n), false) };
      saida.push(caixa("apud-num", n) + (e.qual === "angulo" ? "\\degree" : ""));
    }
    if (e.qual === "medida" || e.qual === "unidade") {
      m.unidade = { cru: e.qual === "medida" ? b : a, visto: textoDaCaixa(partir(u), true) };
      saida.push(caixa("apud-unit", u));
    }
    this.medidas.push(m);
    return `\\class{apud-q${this.medidas.length - 1}}{${saida.join("\\,")}}`;
  }
  medidaDoNome(classe: string): MedidaAberta | undefined {
    const id = /^apud-q(\d+)$/.exec(classe)?.[1];
    return id === undefined ? undefined : this.medidas[Number(id)];
  }
}

const semCaixaVazia = (s: string): string => s.replace(/\\placeholder\s*\{\}/g, "");

/** O número, como se vê na caixa: os algarismos e os sinais que a pessoa escreveu. */
function numeroNaCaixa(cru: string): string | null {
  const s = cru
    .replace(/\\pm(?![a-zA-Z])\s*|\+\s*(?:-|\/-)/g, "±")
    .replace(/\\,|~/g, " ")
    .trim();
  if (!new RegExp(`^[\\d.,+\\-−±()eE\\s${CURSOR}]*$`).test(s)) return null;
  return [...s].map(sinalDoNumero).join("");
}
/** Um sinal digitado na caixa do número. Entre chaves, ele não ganha os espaços de uma conta. */
export const sinalDoNumero = (c: string): string =>
  c === "±" ? "\\pm " : /\s/.test(c) ? "\\," : c === "−" ? "{-}" : /[,+\-=<>*/:;]/.test(c) ? `{${c}}` : /\p{L}/u.test(c) ? `\\mathrm{${c}}` : /[%#$&]/.test(c) ? `\\${c}` : c;

/** A unidade, como se vê na caixa: em sinais, também quando ela veio em nomes (`\kilo\joule` → kJ). */
function unidadeNaCaixa(cru: string, sozinha: boolean): string | null {
  if (!cru.trim()) return "";
  const { formula } = lerCodigo(sozinha ? `\\unit{${cru}}` : `\\qty{1}{${cru}}`);
  const [junto] = formula?.linhas[0].celulas[0] ?? [];
  if (junto?.tipo !== "junto") return null;
  let nos = junto.dentro;
  if (!sozinha) nos = nos.slice(nos[1]?.tipo === "espaco" ? 2 : 1);
  return nos.length ? emSinais(nos) : null;
}
const SINAIS_DA_UNIDADE: Readonly<Record<string, string>> = { "/": "/", "%": "\\%", "#": "\\#", "&": "\\&", "°": "\\degree ", "(": "(", ")": ")", "−": "{-}", "⋅": "{\\cdot}", "×": "{\\times}" };
function emSinais(nos: readonly No[]): string | null {
  let saida = "";
  for (const n of nos) {
    if (n.tipo === "numero") saida += n.numero;
    else if (n.tipo === "espaco") saida += "\\,";
    else if (n.tipo === "letra" && !n.sinal && n.alfabeto === "reto") saida += letraDaUnidade(n.letra);
    else if ((n.tipo === "letra" || n.tipo === "sinal") && SINAIS_DA_UNIDADE[n.tipo === "letra" ? n.letra : n.sinal]) saida += SINAIS_DA_UNIDADE[n.tipo === "letra" ? n.letra : n.sinal];
    else if (n.tipo === "indices" && n.base && n.sobe && !n.desce && !n.linhas) {
      const [base, sobe] = [emSinais([n.base]), emSinais(n.sobe)];
      if (base === null || sobe === null) return null;
      saida += `${base}^{${sobe}}`;
    } else return null;
  }
  return saida;
}
const letraDaUnidade = (l: string): string => (l === "Ω" ? "\\Omega " : `\\mathrm{${l}}`);
/** Um sinal digitado na caixa da unidade. O ponto separa duas unidades, e é o espaço fino que se vê. */
export const sinalDaUnidade = (c: string): string => (c === "." ? "\\," : c === "*" || c === "·" ? "{\\cdot}" : c === "-" || c === "−" ? "{-}" : c === "º" ? "\\degree " : /\p{L}/u.test(c) ? letraDaUnidade(c) : (SINAIS_DA_UNIDADE[c] ?? c));

const DE_VOLTA: Readonly<Record<string, string>> = { "\\degree": "°", "\\Omega": "Ω", "\\mu": "µ", "\\pm": "+-", "\\cdot": "·", "\\lbrack": "[", "\\rbrack": "]", "\\left": "", "\\right": "", "\\mleft": "", "\\mright": "", "−": "-", "\\prime": "'" };

/** O que está escrito numa caixa de uma medida, no jeito de se guardar: `\mathrm{m/s}^2` é `m/s^2`. */
export function textoDaCaixa(l: readonly Pedaco[], unidade: boolean, voltar: (l: readonly Pedaco[]) => string = escrever): string {
  let saida = "";
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (p.tipo === "grupo") saida += textoDaCaixa(p.dentro, unidade, voltar);
    else if (p.tipo !== "sinal") saida += escrever([p]);
    else if (p.s === "\\placeholder") i = (argumento(l, i + 1)?.fim ?? i + 1) - 1;
    else if (/^\s$/.test(p.s)) continue;
    else if (/^\\[,;: !]$/.test(p.s) || p.s === "~") saida += unidade ? "." : " ";
    else if (p.s === "^" || p.s === "_") {
      const a = argumento(l, i + 1);
      const dentro = a ? textoDaCaixa(a.dentro, unidade, voltar) : "";
      if (a) i = a.fim - 1;
      if (dentro) saida += p.s + ([...dentro].length === 1 ? dentro : `{${dentro}}`);
    } else if (ALFABETOS[p.s] || p.s === "\\bm" || p.s === "\\boldsymbol") {
      const a = argumento(l, i + 1);
      if (a) {
        saida += textoDaCaixa(a.dentro, unidade, voltar);
        i = a.fim - 1;
      }
    } else if (p.s === "\\class") {
      const nome = argumento(l, i + 1);
      const a = nome && argumento(l, nome.fim);
      if (a && /^apud-[mq]/.test(escrever(nome.dentro))) {
        // Um atalho ou uma medida que se pôs ali: volta a ser o código dele.
        saida += voltar(l.slice(i, a.fim));
        i = a.fim - 1;
      } else if (a) {
        saida += textoDaCaixa(a.dentro, unidade, voltar);
        i = a.fim - 1;
      }
    } else if (DE_VOLTA[p.s] !== undefined) saida += DE_VOLTA[p.s];
    else {
      // Outro comando fica como está, com o que é dele entre chaves.
      const de = i;
      while (p.s.length > 1 && l[i + 1]?.tipo === "grupo") i++;
      const escrito = voltar(l.slice(de, i + 1));
      saida += /\\[a-zA-Z]+$/.test(escrito) ? `${escrito} ` : escrito;
    }
  }
  return saida;
}
