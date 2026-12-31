import { NEGADOS, SINAIS_SOLTOS, type Alfabeto } from "./catalogo";
import { doUnicode, ehNomeDeFuncao, escreverFormula, umaLinha } from "./latex";
import { lerCodigo, type No, type PedacoDoTexto } from "./ler";
import { linhasDoCodigo } from "../documento/equacao";
import type { Equacao } from "../documento/modelo";

// O que a leitura das equações do Word (`do-word.ts`) e das páginas e do .odt (`do-mathml.ts`) tem em comum (R27b): as letras e os
// sinais de um texto corrido, os acentos, as chaves e as tabelas, já nas peças da nossa árvore.

/** O que não se consegue trazer: a equação inteira "não veio", com o texto dela para a pessoa conferir. */
export class NaoSeTraz extends Error {}

export interface EquacaoDeFora {
  codigo: string;
  /** O número que ela tinha escrito do lado ("3", "2.1"), sem os parênteses. */
  numero?: string;
  /** Com um número em cada linha da conta: o de cada uma. */
  numeros?: (string | undefined)[];
  /** Um jeito de letra que o Apud não tem: ela veio, mas a letra saiu diferente. */
  mudou?: true;
}

/** O estado de uma leitura. */
export interface Leitura {
  mudou?: true;
}

/** O espaço, na largura que ele tem em relação à letra. */
const LARGURAS: ReadonlyMap<string, number> = new Map([
  ["\u2003", 1], ["\u2001", 1], ["\u2002", 0.5], ["\u2000", 0.5], ["\u2004", 1 / 3], ["\u2005", 5 / 18], ["\u00a0", 0.25], ["\u205f", 4 / 18], ["\u2006", 3 / 18], ["\u2009", 3 / 18], ["\u202f", 3 / 18], ["\u200a", 1 / 18],
]);
/** O que não se vê: o espaço de largura zero, o "vezes" e o "aplicar a função" invisíveis. */
const INVISIVEL = /[\u200b-\u200d\u2060-\u2064\ufeff\u00ad\ufe00-\ufe0f]/;

/** Os acentos, em cada jeito de escrever, no sinal do catálogo. */
const ACENTOS: Readonly<Record<string, string>> = {
  "^": "\u0302", "ˆ": "\u0302", "\u0302": "\u0302", "~": "\u0303", "˜": "\u0303", "∼": "\u0303", "\u0303": "\u0303",
  "¯": "\u0304", "‾": "\u0304", "ˉ": "\u0304", "_": "\u0304", "―": "\u0304", "−": "\u0304", "-": "\u0304", "\u0304": "\u0304", "\u0305": "\u0304", "˙": "\u0307", ".": "\u0307", "\u0307": "\u0307",
  "¨": "\u0308", "..": "\u0308", "\u0308": "\u0308", "...": "\u20db", "\u20db": "\u20db", "ˇ": "\u030c", "\u030c": "\u030c", "˘": "\u0306", "\u0306": "\u0306", "´": "\u0301", "ˊ": "\u0301", "ˋ": "\u0300", "\u0301": "\u0301", "`": "\u0300", "\u0300": "\u0300",
  "˚": "\u030a", "°": "\u030a", "∘": "\u030a", "\u030a": "\u030a", "→": "\u20d7", "⃗": "\u20d7", "⟶": "\u20d7", "\u20d1": "\u20d7", "⇀": "\u20d7", "←": "\u20d6", "\u20d6": "\u20d6", "⟵": "\u20d6", "\u20d0": "\u20d6", "↔": "\u20e1", "\u20e1": "\u20e1",
};
const CHAVES: Readonly<Record<string, "cima" | "baixo">> = { "⏞": "cima", "⏟": "baixo", "⎴": "cima", "⎵": "baixo" };
export const ladoDaChave = (sinal: string): "cima" | "baixo" | undefined => CHAVES[sinal];

const semVazios = (nos: readonly No[]): No[] => nos.filter((n) => n.tipo !== "grupo" || n.nos.length);
/** Uma letra só: o acento cabe nela. */
const curta = (nos: readonly No[]): boolean => {
  const [n, ...resto] = semVazios(nos);
  return !resto.length && (!n || n.tipo === "letra" || n.tipo === "acento" || (n.tipo === "numero" && n.numero.length === 1) || (n.tipo === "grupo" && curta(n.nos)));
};

/** O acento em cima de uma peça. Em várias letras, o largo; a barra comprida é o traço em cima. */
export function acentuado(marca: string, dentro: No[]): No {
  const sinal = ACENTOS[marca];
  if (!sinal) throw new NaoSeTraz(`acento ${marca}`);
  if (curta(dentro)) return sinal === "\u20d6" || sinal === "\u20e1" ? { tipo: "acento", sinal: sinal === "\u20d6" ? "←" : "↔", largo: true, dentro } : { tipo: "acento", sinal, dentro };
  if (sinal === "\u0304") return { tipo: "traco", onde: "cima", dentro };
  const largo = { "\u20d7": "→", "\u20d6": "←", "\u20e1": "↔", "\u0302": "\u0302", "\u0303": "\u0303" }[sinal];
  return largo ? { tipo: "acento", sinal: largo, largo: true, dentro } : { tipo: "acento", sinal, dentro };
}
export const ehAcento = (marca: string): boolean => marca in ACENTOS;

/** Os sinais que se escrevem com outro, igual no desenho. */
const IGUAIS: Readonly<Record<string, string>> = { "-": "−", "–": "−", "‐": "−", "‑": "−", "*": "∗", "·": "⋅", "∶": ":", "ǁ": "‖", "〈": "⟨", "〉": "⟩", "⟶": "⟶", "Ω": "Ω", "µ": "μ", "~": "∼", "◻": "□", "∙": "•", "′": "'", "’": "'", "‘": "'" };
const PLICAS: Readonly<Record<string, number>> = { "'": 1, "′": 1, "’": 1, "″": 2, "\"": 2, "‴": 3, "⁗": 4 };

/** Põe a plica (′) na peça anterior. */
function comPlicas(nos: No[], quantas: number): void {
  const antes = nos.pop();
  if (antes?.tipo === "indices" && !antes.sobe && !antes.desce) nos.push({ ...antes, linhas: (antes.linhas ?? 0) + quantas });
  else if (antes?.tipo === "indices" && !antes.sobe) nos.push({ ...antes, linhas: (antes.linhas ?? 0) + quantas });
  else nos.push({ tipo: "indices", ...(antes ? { base: antes } : {}), linhas: quantas });
}

/** Um pedaço de texto corrido da fórmula, com o alfabeto das letras dele. */
export interface Corrido {
  texto: string;
  alfabeto: Alfabeto;
}

/** As letras e os sinais do texto corrido, em peças. O que veio partido em pedaços ("0" "," "05") se lê junto. */
export function pecasDoTexto(pedacos: readonly Corrido[], leitura: Leitura, antes: No[] = []): No[] {
  const nos = antes;
  const cs: string[] = [];
  const alfabetos: Alfabeto[] = [];
  for (const p of pedacos)
    for (const c of p.texto.replace(/[\r\n\t]+/g, " ")) {
      cs.push(c);
      alfabetos.push(p.alfabeto);
    }
  for (let i = 0; i < cs.length; i++) {
    let c = cs[i];
    if (INVISIVEL.test(c)) {
      // Um lugar vazio antes de um sinal de conta: "+ b" com alguma coisa, que não se vê, do lado de lá.
      if (c === "\u200b" && !nos.length && /[+−-]/.test(cs[i + 1] ?? "")) nos.push({ tipo: "grupo", nos: [] });
      continue;
    }
    if (c === " ") {
      // O espaço que se digita só conta entre duas palavras: nos sinais, a fórmula já tem o dela.
      const ultimo = nos[nos.length - 1];
      if (/[\p{L}\p{N}]/u.test(cs[i + 1] ?? "") && (ultimo?.tipo === "letra" || ultimo?.tipo === "numero")) nos.push({ tipo: "espaco", em: 0.25 });
      continue;
    }
    // O respiro que a exportação põe depois da vírgula de uma lista de números.
    const depoisDaVirgula = nos[nos.length - 1];
    if (c === "\u2009" && depoisDaVirgula?.tipo === "sinal" && depoisDaVirgula.sinal === "," && /[0-9]/.test(cs[i + 1] ?? "")) continue;
    const largura = LARGURAS.get(c);
    if (largura) {
      const ultimo = nos[nos.length - 1];
      if (ultimo?.tipo === "espaco") nos[nos.length - 1] = { tipo: "espaco", em: ultimo.em + largura };
      else nos.push({ tipo: "espaco", em: largura });
      continue;
    }
    if (PLICAS[c]) {
      comPlicas(nos, PLICAS[c]);
      continue;
    }
    if (/^\p{M}$/u.test(c)) {
      const base = nos.pop();
      if (!base) throw new NaoSeTraz("acento sem letra");
      if (c === "\u0338" || c === "\u0337") nos.push(base.tipo === "sinal" && NEGADOS[base.sinal] ? { ...base, sinal: NEGADOS[base.sinal] } : { tipo: "negar", dentro: base });
      else nos.push(acentuado(c, [base]));
      continue;
    }
    const doBloco = doUnicode(c);
    if (doBloco?.mudou) leitura.mudou = true;
    let letra = alfabetos[i];
    if (doBloco) ({ letra: c, alfabeto: letra } = doBloco);
    if (/[0-9]/.test(c)) {
      // "0,05" é um número; "1, 2" são dois.
      let numero = c;
      while (/[0-9]/.test(cs[i + 1] ?? "") || (/[.,]/.test(cs[i + 1] ?? "") && /[0-9]/.test(cs[i + 2] ?? ""))) numero += cs[++i];
      const ultimo = nos[nos.length - 1];
      const dele = letra === "reto" ? "italico" : letra;
      const [inteiro, ...resto] = numero.split(",");
      if (resto.length > 1) {
        // "1,2,3": uma lista.
        for (const [k, n] of [inteiro, ...resto].entries()) nos.push(...(k ? [{ tipo: "sinal", sinal: ",", papel: "pontuacao" } as const] : []), { tipo: "numero", numero: n, alfabeto: dele });
      } else if (ultimo?.tipo === "numero" && ultimo.alfabeto === dele) nos[nos.length - 1] = { ...ultimo, numero: ultimo.numero + numero };
      else nos.push({ tipo: "numero", numero, alfabeto: dele });
      continue;
    }
    if (c === "^" || c === "\ufffd" || /\p{Co}/u.test(c)) throw new NaoSeTraz(`sinal ${c}`);
    if (c === "∣" || c === "|" || c === "‖") {
      nos.push({ tipo: "sinal", sinal: c === "∣" ? "|" : c, papel: c === "∣" ? "relacao" : "letra" });
      continue;
    }
    c = IGUAIS[c] ?? c;
    const sinal = SINAIS_SOLTOS.get(c);
    if (sinal && !/^\p{L}$/u.test(c)) {
      nos.push(sinal.papel === "letra" ? { tipo: "letra", letra: sinal.sinal, alfabeto: "italico", sinal: true } : { tipo: "sinal", ...sinal });
      continue;
    }
    // A grega maiúscula é reta nas duas, e o ℏ e o ℓ não têm outra: não precisam de `\mathrm`.
    if (letra === "reto" && (/[Α-Ω]/.test(c) || !/[\p{Script=Latin}\p{Script=Greek}]/u.test(c) || /[ℏℎℓℜℑıȷϰ]/.test(c))) letra = "italico";
    nos.push({ tipo: "letra", letra: c, alfabeto: letra });
  }
  return nos;
}

/** Os nomes que só podem ser de função, mesmo escritos como letras retas soltas (é como o Pandoc os deixa no Word). */
const SO_FUNCAO = /^(?:sin|cos|tan|cot|csc|sinh|cosh|tanh|coth|arcsin|arccos|arctan|log|ln|sen|tg|cotg|cossec|arcsen|arctg|senh|tgh|lim|lim ?sup|lim ?inf)$/;
export const soPodeSerFuncao = (nome: string): boolean => SO_FUNCAO.test(nome);

/** A função de um nome ("sin", "posto"). */
export function funcao(nome: string, limites: boolean): No {
  const limpo = nome.replace(/[\u200b\u2061]/g, "").replace(/[\s\u2006\u2009]+/g, " ").trim();
  const junto = limpo.replace(/^lim ?(sup|inf)$/, "lim $1");
  return {
    tipo: "funcao",
    limites,
    nome: [...(ehNomeDeFuncao(junto) ? junto : limpo)].map((c): No => (c === " " ? { tipo: "espaco", em: 3 / 18 } : /[0-9]/.test(c) ? { tipo: "numero", numero: c, alfabeto: "reto" } : { tipo: "letra", letra: c, alfabeto: "reto" })),
  };
}

/** O texto de uma lista só de letras retas ("sin", "lim sup"); null se há outra coisa nela. */
export function nomeReto(nos: readonly No[]): string | null {
  let nome = "";
  for (const n of nos) {
    if (n.tipo === "letra" && n.alfabeto === "reto") nome += n.letra;
    else if (n.tipo === "espaco") nome += " ";
    else if (n.tipo === "numero" && nome) nome += n.numero;
    else if (n.tipo === "texto" && n.pedacos.every((p) => "texto" in p)) nome += n.pedacos.map((p) => ("texto" in p ? p.texto : "")).join("");
    else if (n.tipo === "funcao" || n.tipo === "grupo") {
      const dentro = nomeReto(n.tipo === "funcao" ? n.nome : n.nos);
      if (dentro === null) return null;
      nome += dentro;
    } else if (n.tipo === "sinal" && n.sinal === "-") nome += "-";
    else return null;
  }
  return /\p{L}/u.test(nome) ? nome : null;
}

/** Uma peça só. Várias viram um grupo. */
export const umaPeca = (nos: No[]): No | undefined => {
  const cheias = semVazios(nos);
  return cheias.length <= 1 ? cheias[0] : { tipo: "grupo", nos: cheias };
};

/**
 * O índice e a potência de uma base. A base entre parênteses soltos leva o índice no parêntese que fecha, como se escreve; a plica
 * (′) que começa a potência é a derivada.
 */
export function comIndices(base: No[], { sobe, desce }: { sobe?: No[]; desce?: No[] }): No[] {
  let linhas = 0;
  let resto = sobe;
  while (resto?.[0]?.tipo === "indices" && !resto[0].base && resto[0].linhas && !resto[0].desce) {
    linhas += resto[0].linhas;
    resto = [...(resto[0].sobe ?? []), ...resto.slice(1)];
  }
  if (linhas && !resto?.length) resto = undefined;
  const indices = { ...(resto?.length ? { sobe: resto } : {}), ...(desce?.length ? { desce } : {}), ...(linhas ? { linhas } : {}) };
  const cheias = semVazios(base);
  if (!resto?.length && !desce?.length && !linhas) return [...cheias, ...(sobe || desce ? [{ tipo: "indices", ...(sobe ? { sobe: [] } : {}), ...(desce ? { desce: [] } : {}) } as No] : [])];
  const [primeira] = cheias;
  const ultima = cheias[cheias.length - 1];
  const barras = primeira?.tipo === "sinal" && ultima.tipo === "sinal" && primeira.sinal === ultima.sinal && /[|‖]/.test(primeira.sinal);
  if (cheias.length > 1 && primeira.tipo === "sinal" && ultima.tipo === "sinal" && (barras || (primeira.papel === "abre" && ultima.papel === "fecha"))) return [...cheias.slice(0, -1), { tipo: "indices", base: ultima, ...indices }];
  const uma = umaPeca(cheias);
  // A plica que já estava na base ("f′" com um índice) junta com os índices de fora.
  if (uma?.tipo === "indices" && uma.linhas && !uma.sobe && !uma.desce && !linhas) return [{ ...uma, ...indices }];
  // E a derivada de uma letra que já tem índice: "f₁′".
  if (uma?.tipo === "indices" && uma.desce && !uma.sobe && !uma.linhas && linhas && !desce) return [{ ...uma, ...indices }];
  return [{ tipo: "indices", ...(uma ? { base: uma } : {}), ...indices }];
}

/** Um limite em cima ou embaixo de uma peça. Na soma e na função, é o limite dela; no resto, um sinal em cima do outro. */
export function comLimite(base: No[], onde: "cima" | "baixo", nota: No[], propria: boolean): No[] {
  const uma = umaPeca(base);
  const lado = onde === "cima" ? "sobe" : "desce";
  const deDentro = uma?.tipo === "indices" ? uma.base : uma;
  const nome = uma?.tipo === "letra" || uma?.tipo === "grupo" || uma?.tipo === "texto" ? nomeReto([uma]) : null;
  if (nome && soPodeSerFuncao(nome)) return comLimite([funcao(nome, /^lim/.test(nome))], onde, nota, propria);
  if (deDentro?.tipo === "chave" && deDentro.onde === onde) return uma?.tipo === "indices" ? [{ ...uma, [lado]: nota }] : [{ tipo: "indices", base: deDentro, [lado]: nota }];
  if (deDentro && (deDentro.tipo === "funcao" || (deDentro.tipo === "sinal" && deDentro.papel === "grande"))) {
    const forcar = propria && !deDentro.limites;
    const dela: No = forcar ? ({ ...deDentro, ...(deDentro.tipo === "funcao" ? { limites: true } : { forcado: true }) } as No) : deDentro;
    return [{ ...(uma?.tipo === "indices" ? uma : { tipo: "indices" }), base: dela, [lado]: nota } as No];
  }
  const [so] = nota;
  if (nota.length === 1 && so.tipo === "letra" && CHAVES[so.letra] === onde) return [{ tipo: "chave", onde, sinal: so.letra, dentro: base }];
  if (uma?.tipo === "seta" && !uma[onde].length) return [{ ...uma, [onde]: nota }];
  if (uma?.tipo === "sinal" && SETAS.has(uma.sinal)) return [{ tipo: "seta", sinal: uma.sinal, cima: [], baixo: [], [onde]: nota }];
  return [{ tipo: "empilhar", onde, nota, base }];
}
/** As setas que se esticam com um texto em cima. */
export const SETAS: ReadonlySet<string> = new Set(["→", "←", "↔", "⇒", "⇐", "⇔", "↦", "⇌"]);

/** As colunas "à direita, à esquerda, à direita…" de uma conta alinhada no "=". */
export const deConta = (colunas: readonly ("l" | "c" | "r")[]): boolean => colunas.length > 1 && colunas.every((c, k) => c === (k % 2 ? "l" : "r"));

/** Uma tabela com os sinais em volta: a matriz, o sistema, a conta. */
export function tabelaEntre(abre: string, fecha: string, matriz: Extract<No, { tipo: "matriz" }>): No {
  const { linhas, colunas } = matriz;
  if (!abre && !fecha) return matriz;
  if ((abre === "{" && !fecha) || (!abre && fecha === "}")) {
    if (linhas.every((l) => l.length <= 2) && !colunas?.some((c) => c === "r")) return { tipo: "casos", lado: abre ? "abre" : "fecha", linhas };
  }
  const prontas = ["()", "[]", "||", "‖‖", "{}"].includes(abre + fecha);
  if (prontas && !colunas && !matriz.tracos && !matriz.filetes) return { ...matriz, borda: [abre, fecha] };
  return { tipo: "cerca", abre, fecha, partes: [[matriz]], meios: [] };
}

export type Matriz = Extract<No, { tipo: "matriz" }>;
export type JeitoDoTexto = Omit<Extract<PedacoDoTexto, { texto: string }>, "texto">;

/** Os sinais que crescem com o que está dentro. */
export const DE_CRESCER: ReadonlyMap<string, string> = new Map([
  ...["(", ")", "[", "]", "{", "}", "|", "‖", "⟨", "⟩", "⌊", "⌋", "⌈", "⌉", "⟮", "⟯", "/", "↑", "↓", "↕", "⇑", "⇓", "⇕"].map((c) => [c, c] as const),
  ["∣", "|"], ["∥", "‖"], ["〈", "⟨"], ["〉", "⟩"], ["<", "⟨"], [">", "⟩"],
]);

export const solto = (sinal: string, papel: "abre" | "fecha" | "relacao"): No[] => (sinal ? [{ tipo: "sinal", sinal, papel: /[|‖]/.test(sinal) ? "letra" : papel }] : []);

/** As partes da fração escrita na linha ("a/b"): mais de uma peça vai entre parênteses, para não mudar a conta. */
export function soltas(nos: No[]): No[] {
  const uma = umaPeca(nos);
  return uma && (uma.tipo === "letra" || uma.tipo === "numero" || uma.tipo === "indices" || uma.tipo === "cerca" || uma.tipo === "raiz") ? [uma] : nos.every((n) => n.tipo === "letra" || n.tipo === "numero") ? nos : [...solto("(", "abre"), ...nos, ...solto(")", "fecha")];
}

export function juntarTexto(nos: No[], texto: string, jeito: JeitoDoTexto): void {
  const limpo = texto.replace(/[\u200b\ufeff]/g, "");
  if (!limpo) return;
  const ultimo = nos[nos.length - 1];
  if (ultimo?.tipo !== "texto") return void nos.push({ tipo: "texto", pedacos: [{ texto: limpo, ...jeito }] });
  const p = ultimo.pedacos[ultimo.pedacos.length - 1];
  if (p && "texto" in p && !p.negrito === !jeito.negrito && !p.italico === !jeito.italico && p.letra === jeito.letra) nos[nos.length - 1] = { tipo: "texto", pedacos: [...ultimo.pedacos.slice(0, -1), { ...p, texto: p.texto + limpo }] };
  else nos[nos.length - 1] = { tipo: "texto", pedacos: [...ultimo.pedacos, { texto: limpo, ...jeito }] };
}

/** A tabela solta que é a linha inteira: a conta alinhada e as linhas no centro, do jeito do Pandoc. */
export function daLinha(nos: No[]): No[] {
  const [so] = nos;
  if (nos.length !== 1 || so.tipo !== "matriz" || so.borda[0] || so.borda[1] || so.tracos || so.filetes) return nos;
  if (so.colunas && deConta(so.colunas)) return [{ tipo: "contas", alinhada: true, linhas: so.linhas }];
  if (!so.colunas && so.linhas.every((l) => l.length === 1) && so.linhas.length > 1) return [{ tipo: "contas", alinhada: false, linhas: so.linhas }];
  return nos;
}

/** O índice de um nome de função fica do lado dele: em linha própria, o do limite iria para baixo. */
export function indicesDoLado(base: No[], quais: { sobe?: No[]; desce?: No[] }, propria: boolean): No[] {
  const nos = comIndices(base, quais);
  const [no] = nos;
  if (nos.length !== 1 || no.tipo !== "indices" || !propria) return nos;
  if (no.base?.tipo === "funcao" && no.base.limites) return [{ ...no, base: { ...no.base, limites: false } }];
  if (no.base?.tipo === "sinal" && no.base.papel === "grande" && no.base.limites) return [{ ...no, base: { ...no.base, semLimites: true } }];
  return nos;
}

/** Várias linhas num limite são as do `\\substack`. */
export function linhasDoLimite(nos: No[]): No[] {
  const [so] = nos;
  if (nos.length !== 1) return nos;
  if (so.tipo === "contas" && !so.alinhada) return [{ tipo: "linhasDoLimite", linhas: so.linhas.map((l) => l.flat()) }];
  if (so.tipo === "matriz" && !so.borda[0] && !so.borda[1] && !so.colunas && so.linhas.length > 1 && so.linhas.every((l) => l.length === 1)) return [{ tipo: "linhasDoLimite", linhas: so.linhas.map((l) => l[0]) }];
  return nos;
}

const ehLetraReta = (n: No | undefined, letra: string): boolean => n?.tipo === "letra" && n.letra === letra && n.alfabeto === "reto";
const ehMod = (nos: readonly No[], i: number): boolean => ehLetraReta(nos[i], "m") && ehLetraReta(nos[i + 1], "o") && ehLetraReta(nos[i + 2], "d");

/**
 * As peças de uma lista, com o que só se reconhece pelo conjunto: o "mod" das congruências, o nome de função que veio em letras
 * retas soltas.
 */
export function reconhecidas(nos: readonly No[]): No[] {
  const saida: No[] = [];
  for (let i = 0; i < nos.length; i++) {
    const no = nos[i];
    if (no.tipo === "espaco" && ehMod(nos, i + 1) && nos[i + 4]?.tipo === "espaco") {
      saida.push({ tipo: "sinal", sinal: "mod", papel: "conta" });
      i += 4;
      continue;
    }
    if (no.tipo === "sinal" && no.sinal === ":" && no.papel === "pontuacao" && nos[i + 1]?.tipo === "espaco") {
      // O respiro depois do `\colon`, que o Word não põe sozinho.
      saida.push(no);
      const { em } = nos[i + 1] as Extract<No, { tipo: "espaco" }>;
      if (em > 3 / 18 + 0.01) saida.push({ tipo: "espaco", em: em - 3 / 18 });
      i++;
      continue;
    }
    const parentese = no.tipo === "sinal" && no.sinal === "(" && ehMod(nos, i + 1);
    const ultimo = nos[nos.length - 1];
    if (parentese && ultimo.tipo === "sinal" && ultimo.sinal === ")") {
      if (saida[saida.length - 1]?.tipo === "espaco") saida.pop();
      const de = i + 4 + (nos[i + 4]?.tipo === "espaco" ? 1 : 0);
      saida.push({ tipo: "modulo", comParenteses: true, dentro: nos.slice(de, -1) });
      break;
    }
    if (no.tipo === "letra" && no.alfabeto === "reto" && !no.sinal) {
      let fim = i;
      let nome = "";
      for (let n: No | undefined = no; n?.tipo === "letra" && n.alfabeto === "reto" && !n.sinal; n = nos[++fim]) nome += n.letra;
      if (soPodeSerFuncao(nome)) {
        saida.push(funcao(nome, /^lim/.test(nome)));
        i = fim - 1;
        continue;
      }
      saida.push(...nos.slice(i, fim));
      i = fim - 1;
      continue;
    }
    saida.push(no);
  }
  return saida;
}

/** O código da equação, já conferido pelo nosso leitor. */
export function emCodigo(nos: No[], leitura: Leitura, numero?: string): EquacaoDeFora | null {
  const [so] = nos;
  const formula = nos.length === 1 && so.tipo === "contas" ? { alinhada: so.alinhada, linhas: so.linhas.map((celulas) => ({ celulas, codigo: "" })) } : umaLinha(nos);
  const codigo = escreverFormula(formula);
  if (!codigo.trim() || lerCodigo(codigo).erro) return null;
  return { codigo, ...(numero ? { numero } : {}), ...(leitura.mudou ? { mudou: true } : {}) };
}

/** O número escrito do lado da equação, sem os parênteses: "(3)", "[2.1]", "A.4b". */
export const numeroEscrito = (texto: string): string | undefined => /^\s*[([]?\s*([\p{L}\d]+(?:[.\-−–][\p{L}\d]+)*)\s*[)\]]?\s*$/u.exec(texto)?.[1];

/** Sem os espaços das pontas. O `\\ ` do fim é um espaço da fórmula: sem o dele, a barra ficaria solta. */
export const semPontas = (codigo: string): string => {
  const limpo = codigo.trim();
  return /(?:^|[^\\])(?:\\\\)*\\$/.test(limpo) ? `${limpo} ` : limpo;
};

/** O número é o do Apud: o que está escrito no código sobre ele não vai junto. */
export const semONumeroDoCodigo = (codigo: string): string => semPontas(codigo.replace(/\\(?:notag|nonumber)(?![A-Za-z])\s*|\\(?:tag\*?|label)\s*\{[^{}]*\}\s*/g, ""));
const TAG = /\\tag\*?\s*\{([^{}]*)\}/;

/**
 * Um código em LaTeX que já veio pronto. Null: o nosso leitor não o entende. O tamanho que as páginas põem em volta de toda fórmula
 * não é de quem escreveu, e não entra; num Markdown, o `\\displaystyle` sem as chaves da Wikipédia é da pessoa, e fica.
 */
export function doTex(tex: string, { daPagina = false } = {}): EquacaoDeFora | null {
  let codigo = semPontas(tex);
  for (;;) {
    const sem = /^\{\s*\\(?:display|text)style(?![A-Za-z])([\s\S]*)\}$/.exec(codigo)?.[1] ?? (daPagina ? /^\\(?:display|text)style(?![A-Za-z])([\s\S]*)$/.exec(codigo)?.[1] : undefined);
    if (sem === undefined) break;
    codigo = semPontas(sem);
  }
  const { formula } = lerCodigo(codigo);
  if (!formula) return null;
  const linhas = linhasDoCodigo({ formula: codigo });
  if (linhas.length > 1 && formula.linhas.length === linhas.length) {
    const daLinhas = linhas.map((l) => numeroEscrito(TAG.exec(l)?.[1] ?? ""));
    const fora = numeroEscrito(TAG.exec(codigo.slice(codigo.lastIndexOf("\\end{") + 1))?.[1] ?? "");
    const ambiente = formula.alinhada ? "aligned" : "gathered";
    const inteira = `\\begin{${ambiente}}\n${linhas.map(semONumeroDoCodigo).join(" \\\\\n")}\n\\end{${ambiente}}`;
    if (!lerCodigo(inteira).formula) return null;
    return { codigo: inteira, ...(fora ? { numero: fora } : daLinhas.some(Boolean) ? { numeros: daLinhas } : {}) };
  }
  const numero = numeroEscrito(TAG.exec(codigo)?.[1] ?? "");
  const limpo = semONumeroDoCodigo(/^\\begin\s*\{(?:equation|align|gather|displaymath|math|eqnarray|multline)\*?\}/.test(codigo) && linhas.length === 1 && formula.linhas[0].celulas.length === 1 ? linhas[0] : codigo);
  if (!limpo || !lerCodigo(limpo).formula) return null;
  return { codigo: limpo, ...(numero ? { numero } : {}) };
}

/** O código com a vírgula ou o ponto que vinha logo depois da equação. */
export function comPontuacao(codigo: string, sinal: string): string {
  if (!sinal) return codigo;
  const fim = /\s*\\end\{(?:aligned|gathered)\}$/.exec(codigo)?.index ?? codigo.length;
  const novo = codigo.slice(0, fim) + sinal + codigo.slice(fim);
  return lerCodigo(novo).formula ? novo : codigo;
}

/** Como a equação de fora se numera no trabalho: só ganha número a que tinha um. O número em si, quem conta é o Apud. */
export function numeracaoDeFora({ numero, numeros }: EquacaoDeFora): Pick<Equacao, "numeracao" | "linhas"> {
  if (numeros?.some(Boolean)) {
    const letras = numeros.map((n) => /^(.*[^\p{L}])(\p{Ll}+)$/u.exec(n ?? ""));
    const base = letras.find((m) => m)?.[1];
    const comLetras = base !== undefined && numeros.every((n, k) => !n || letras[k]?.[1] === base);
    return { numeracao: comLetras ? "letras" : "linhas", ...(numeros.every(Boolean) ? {} : { linhas: numeros.map((n) => (n ? {} : { semNumero: true as const })) }) };
  }
  return numero ? {} : { numeracao: "nenhuma" };
}
