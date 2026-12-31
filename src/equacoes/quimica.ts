import type { No } from "./ler";
import { fimDaChave, FINO, type Emprestado } from "./unidades";

// A química (R27e-1): `\ce{2H2O + CO2 -> …}`, como no pacote mhchem do LaTeX. As regras são as dele; o leitor é nosso, e devolve a
// árvore de sempre, para o PDF, o Word e o texto.
//
// O mesmo sinal vale coisas diferentes conforme o que veio antes: em "2H2", o primeiro 2 é o coeficiente e o segundo, o índice; em
// "NO3-", o traço é a carga, e em "CH3-CH3", a ligação; em "Ag+ + Cl-", o primeiro "+" é carga, e o segundo, a soma. Por isso a
// leitura guarda onde está (`onde`): no começo de uma substância, depois de uma letra, de um índice, de uma carga ou de uma ligação.

/** Onde a leitura está, dentro de uma substância. */
type Lugar = "comeco" | "coeficiente" | "letra" | "indice" | "carga" | "cargaFechada" | "ligacao";

const reta = (l: string): No => ({ tipo: "letra", letra: l, alfabeto: "reto" });
const inclinada = (l: string): No => ({ tipo: "letra", letra: l, alfabeto: "italico" });
const marca = (l: string): No => ({ tipo: "letra", letra: l, alfabeto: "reto", sinal: true });
const numero = (n: string): No => ({ tipo: "numero", numero: n, alfabeto: "italico" });
const sinal = (s: string, papel: Extract<No, { tipo: "sinal" }>["papel"]): No => ({ tipo: "sinal", sinal: s, papel });
const espaco = (em: number): No => ({ tipo: "espaco", em });
const ligacao = (s: string): No => ({ tipo: "ligacao", sinal: s });

const LETRAS = /^(?:[a-zA-Zα-ωΑ-Ω?@]|\\(?:alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)(?![a-zA-Z])\s*)/;
/** A seta, da mais comprida para a mais curta, e o sinal dela. */
const SETAS: readonly (readonly [escrita: string, sinal: string])[] = [
  ["<-->", "⇄"],
  ["<=>>", "⥂"],
  ["<<=>", "⥄"],
  ["<->", "↔"],
  ["<=>", "⇌"],
  ["->", "→"],
  ["<-", "←"],
  ["→", "→"],
  ["⟶", "→"],
  ["⇌", "⇌"],
];
const LIGACOES: Readonly<Record<string, string>> = { "-": "−", "1": "−", "=": "=", "2": "=", "#": "≡", "3": "≡", "~": "┄", "...": "⋯", "....": "⋯", "->": "→", "<-": "←", "<": "<", ">": ">" };
/** Os nomes que começam com minúscula e não são um coeficiente: "pH". */
const NOMES = /^(?:pH|pOH|pC|pK|iPr|iBu)(?=$|[^a-zA-Z])/;
const ORBITAL = /^(?:[0-9]{1,2}[spdfgh]|[0-9]{0,2}sp)(?=$|[^a-zA-Z])/;
/** Quantos: "2", "0,5", "1/2", "(1/2)", "n", "2n", antes de uma substância. */
const QUANTOS = /^(?:(?:\([+-]?\d+\/\d+\)|[+-]?(?:\d+|\$[a-z]\$|[a-z])\/\d+|[+-]?\d+[.,]\d+|[+-]?\.\d+|[+-]?\d+)(?:[a-z](?=\s*[A-Z]))?|[+-]?[a-z](?=\s*[A-Z])|\+(?!\s))/;
/** O estado: "(aq)", "(s)", "(l, T)". */
const ESTADO = /^\((?:[a-z]{1,3}(?=[),])[^()]*|\$[amothc]\$)\)(?=$|[\s,;)\]}])/;
/** Um índice que é uma conta ("n+1", "2n"): as letras em itálico. Uma letra só, ou letras e números juntos. */
const CONTA = /^(?:[a-z]|(?:[0-9 +\-,.()]+[a-z])+[0-9 +\-,.()]*|(?:[a-z][0-9 +\-,.()]+)+[a-z]?)$/;

/** O que está dentro de `\ce{…}`, em peças. */
export function lerQuimica(escrito: string, base: number, e: Emprestado): No[] {
  // Os traços do teclado e os de um texto colado são o mesmo.
  const s = escrito.replace(/[\u2212\u2013\u2014\u2010]/g, "-");
  const saida: No[] = [];
  let i = 0;
  let onde: Lugar = "comeco";
  /** Um espaço entre duas substâncias, que só sai se vier outra. */
  let separada = false;
  /** A carga em andamento, e se ela veio antes do índice (aí os dois ficam na mesma peça). */
  let carga: { no: Extract<No, { tipo: "indices" }>; so: string } | null = null;
  /** Os números à esquerda, à espera da letra deles. */
  let esquerda: { sobe?: No[]; desce?: No[] } | null = null;
  let parenteses = 0;

  const resto = () => s.slice(i);
  const falhar = (motivo: string, em = i): never => e.falhar(motivo, base + em);
  /** Uma peça nova da substância: leva os números que esperavam à esquerda. */
  const por = (no: No) => {
    if (separada && onde === "comeco") saida.push(espaco(0.25));
    separada = false;
    if (esquerda) {
      saida.push({ tipo: "esquerda", ...esquerda, base: no });
      esquerda = null;
    } else saida.push(no);
    carga = null;
  };
  const porNaEsquerda = (n: { sobe?: No[]; desce?: No[] }) => {
    const { sobe = [], desce = [] } = esquerda ?? {};
    const junto = { sobe: [...sobe, ...(n.sobe ?? [])], desce: [...desce, ...(n.desce ?? [])] };
    esquerda = { ...(junto.sobe.length ? { sobe: junto.sobe } : {}), ...(junto.desce.length ? { desce: junto.desce } : {}) };
  };
  /** Os números da esquerda que ficaram sem letra. */
  const soltarAEsquerda = () => {
    if (esquerda) saida.push({ tipo: "indices", ...esquerda });
    esquerda = null;
  };
  const acabarASubstancia = () => {
    soltarAEsquerda();
    carga = null;
    onde = "comeco";
  };
  /** A soma, a seta: o espaço entre as substâncias é o deles. */
  const porEntre = (...nos: No[]) => {
    acabarASubstancia();
    separada = false;
    saida.push(...nos);
  };
  const chaves = (): { texto: string; onde: number } => {
    const fim = fimDaChave(s, i);
    if (fim < 0) falhar("uma chave { não fecha");
    const r = { texto: s.slice(i + 1, fim), onde: base + i + 1 };
    i = fim + 1;
    return r;
  };
  const cifroes = (): No[] => {
    const abre = i;
    let fim = i + 1;
    while (fim < s.length && s[fim] !== "$") fim += s[fim] === "\\" ? 2 : 1;
    if (fim >= s.length) falhar("um cifrão $ não fecha");
    i = fim + 1;
    return e.formula(s.slice(abre + 1, fim), base + abre + 1);
  };
  const quimica = (a: { texto: string; onde: number }): No[] => e.descer(() => lerQuimica(a.texto, a.onde, e));
  const texto = (a: { texto: string; onde: number }): No => {
    const nos = e.formula(`\\text{${a.texto}}`, a.onde - 6);
    return nos.length === 1 ? nos[0] : { tipo: "grupo", nos };
  };
  /** Um comando qualquer com os argumentos dele, que o leitor de sempre lê. */
  const comando = (): No[] => {
    const abre = i;
    i += (/^\\(?:[a-zA-Z]+|[^])/.exec(resto())?.[0] ?? falhar("há uma barra invertida no fim da reação")).length;
    while (s[i] === "{") chaves();
    const codigo = s.slice(abre, i);
    while (/\s/.test(s[i] ?? "") && /^\\[a-zA-Z]+$/.test(codigo)) i++;
    return e.formula(codigo, base + abre, true);
  };
  /** Um colchete depois de uma seta: o texto dela. */
  const daSeta = (): No[] => {
    const tipo = /^[CMT](?=\[)/.exec(resto())?.[0] ?? "";
    i += tipo.length;
    if (s[i] !== "[") return [];
    const abre = i;
    let fundo = 0;
    for (i++; i < s.length && !(s[i] === "]" && fundo === 0); i++) {
      if (s[i] === "\\") i++;
      else if (s[i] === "{") fundo++;
      else if (s[i] === "}") fundo--;
    }
    if (i >= s.length) falhar("um colchete [ não fecha", abre);
    const dentro = { texto: s.slice(abre + 1, i++), onde: base + abre + 1 };
    if (!dentro.texto.trim()) return [];
    return tipo === "T" ? [texto(dentro)] : tipo === "M" ? e.formula(dentro.texto, dentro.onde) : quimica(dentro);
  };
  /** O que vem depois de "^" ou de "_". */
  const doIndice = (cima: boolean): { nos: No[]; escrito: string; fechado: boolean } => {
    if (s[i] === "{") {
      const a = chaves();
      return { nos: indice(a.texto, a.onde, e, cima), escrito: a.texto, fechado: true };
    }
    if (s[i] === "$") return { nos: cifroes(), escrito: "$", fechado: true };
    if (s[i] === "\\") return { nos: comando(), escrito: "\\", fechado: false };
    // "SO4^-2" quer dizer "2−"; fica como se escreveu, tudo em cima.
    const m = (cima ? /^(?:[+-]\d+(?=$|[\s,;)\]}])|\d+|[^\\_\s])/u : /^(?:[+-]?\d+|[^\\\s])/u).exec(resto()) ?? falhar(`falta uma parte depois de ${cima ? "^" : "_"}`);
    i += m[0].length;
    return { nos: indice(m[0], base + i - m[0].length, e, cima), escrito: m[0], fechado: false };
  };
  const porCarga = (nos: No[], so: string) => {
    if (carga) {
      carga.no.sobe = [...(carga.no.sobe ?? []), ...nos];
      carga.so += so;
      return;
    }
    soltarAEsquerda();
    // Depois do índice, a carga fica mais à direita que ele, numa peça só dela.
    const ultimo = saida[saida.length - 1];
    let no: Extract<No, { tipo: "indices" }>;
    if (onde === "letra" && ultimo && ultimo.tipo !== "indices" && ultimo.tipo !== "espaco") saida[saida.length - 1] = no = { tipo: "indices", base: ultimo, sobe: nos };
    else saida.push((no = { tipo: "indices", sobe: nos }));
    carga = { no, so };
  };
  const porIndice = (nos: No[]) => {
    soltarAEsquerda();
    const ultimo = saida[saida.length - 1];
    if (carga && !carga.no.desce && carga.no.base) carga.no.desce = nos;
    else if (onde === "letra" && ultimo && ultimo.tipo !== "indices" && ultimo.tipo !== "espaco") saida[saida.length - 1] = { tipo: "indices", base: ultimo, desce: nos };
    else saida.push({ tipo: "indices", desce: nos });
    carga = null;
  };
  /** A carga em andamento só tem o número: falta o sinal dela ("SO4^2-"). */
  const soNumero = () => !!carga && /^\d+$/.test(carga.so);
  const porLigacao = (l: string) => {
    if (onde === "comeco") por(ligacao(l));
    else {
      soltarAEsquerda();
      saida.push(ligacao(l));
    }
    carga = null;
    onde = "ligacao";
  };

  while (i < s.length) {
    const c = s[i];
    const r = resto();
    const noComeco = onde === "comeco" || onde === "coeficiente";
    if (/\s/.test(c)) {
      while (/\s/.test(s[i] ?? "")) i++;
      if (onde === "coeficiente") continue;
      if (esquerda) continue;
      if (onde !== "comeco") {
        acabarASubstancia();
        separada = true;
      } else if (saida.length && !["sinal", "seta", "espaco"].includes(saida[saida.length - 1].tipo)) separada = true;
      continue;
    }
    const seta = SETAS.find(([escrita]) => r.startsWith(escrita));
    if (seta) {
      i += seta[0].length;
      const cima = daSeta();
      const baixo = daSeta();
      porEntre({ tipo: "seta", sinal: seta[1], cima, baixo, daQuimica: true });
      continue;
    }
    if (onde === "comeco" && !esquerda) {
      const queda = /^(?:v|\(v\)|\^|\(\^\))(?=$|[\s,;)\]}])/.exec(r);
      if (queda) {
        i += queda[0].length;
        saida.push(espaco(5 / 18), marca(queda[0].includes("v") ? "↓" : "↑"));
        separada = false;
        continue;
      }
    }
    if (noComeco && !esquerda) {
      const mais = /^(?:\+-|\+\/-|±|\\pm(?![a-zA-Z])\s*)/.exec(r);
      if (mais) {
        i += mais[0].length;
        porEntre(sinal("±", "conta"));
        continue;
      }
    }
    const estado = ESTADO.exec(r);
    if (estado) {
      const abre = i;
      i += estado[0].length;
      soltarAEsquerda();
      carga = null;
      separada = false;
      const dentro = estado[0].slice(1, -1);
      saida.push(espaco(2 / 18), sinal("(", "abre"), ...(dentro.startsWith("$") ? e.formula(dentro.slice(1, -1), base + abre + 2) : [...dentro.replace(/\s+/g, "")].flatMap((l): No[] => (l === "," ? [sinal(",", "pontuacao")] : /\p{L}/u.test(l) ? [reta(l)] : e.formula(l, base + abre)))), sinal(")", "fecha"));
      onde = "comeco";
      // Depois do estado, o que vier é outra substância.
      separada = i < s.length && !/^\s*(?:$|[,;)\]}])/.test(resto());
      continue;
    }
    if (noComeco && !esquerda) {
      const nome = (NOMES.exec(r) ?? ORBITAL.exec(r))?.[0];
      if (nome) {
        for (const l of nome) {
          por(/\d/.test(l) ? numero(l) : reta(l));
          onde = "letra";
        }
        i += nome.length;
        continue;
      }
      // "n-C4H10": a letra que diz qual isômero é.
      if (/^[a-z]-[A-Z([]/.test(r)) {
        por({ tipo: "letra", letra: c, alfabeto: "italico" });
        saida.push(marca("-"));
        i += 2;
        onde = "comeco";
        continue;
      }
      const conta = /^(?:\+(?=\s|$)|(?:<<|>>|\\approx(?![a-zA-Z])\s*|[-=<>≈])(?=\s|$|-?\d))/.exec(r);
      if (conta) {
        i += conta[0].length;
        const q = conta[0].trim();
        porEntre(q === "+" ? sinal("+", "conta") : q === "-" ? sinal("−", "conta") : sinal(({ "<<": "≪", ">>": "≫", "\\approx": "≈" } as Record<string, string>)[q] ?? q, "relacao"));
        continue;
      }
    }
    if ((onde === "comeco" || onde === "ligacao") && !esquerda) {
      const quantos = QUANTOS.exec(r)?.[0];
      if (quantos) {
        i += quantos.length;
        const depois = /^\s*(?:$|[+\-=<>,;)\]}&*.v^]|\([a-z]{1,3}\)|\\[,;: ])/.test(resto()) && !/^\s*\^\s*[{$\d\\]/.test(resto());
        const colada = /^[\^_]/.test(resto());
        const [primeiro, ...outros] = coeficiente(quantos);
        if (quantos === "+") porEntre(sinal("+", "conta"));
        else {
          por(primeiro);
          saida.push(...outros);
          // Só, ou com um expoente colado ("10^3"), o número é a própria substância.
          if (depois || colada) onde = "letra";
          else {
            saida.push(FINO);
            onde = "coeficiente";
          }
        }
        continue;
      }
    }
    if (noComeco && /^\$/.test(r) && /^\$\(?[+-]?(?:\d*[a-z]?[+-])?\d*[a-z](?:[+-]\d*[a-z]?)?\)?\$\s*[A-Z([]/.test(r)) {
      // "$n$ H2O": o coeficiente entre cifrões.
      const nos = cifroes();
      por(nos.length === 1 ? nos[0] : { tipo: "grupo", nos });
      saida.push(FINO);
      onde = "coeficiente";
      continue;
    }
    if (c === "^" && !/^\^(?=_|$)/.test(r)) {
      // "SO4 ^2-": a carga depois de um espaço é da substância de antes.
      const deAntes = onde === "comeco" && separada && /^\^(?:\d*[+-]|\{\d*[+-]\})(?=$|[\s,;)\]}])/.test(r);
      if (deAntes) separada = false;
      i++;
      const { nos, escrito: so, fechado } = doIndice(true);
      if (noComeco && !deAntes) porNaEsquerda({ sobe: nos });
      else {
        porCarga(nos, so);
        onde = fechado ? "cargaFechada" : "carga";
      }
      continue;
    }
    if (c === "_" && !/^_(?=\^|$)/.test(r)) {
      i++;
      const { nos } = doIndice(false);
      if (noComeco) porNaEsquerda({ desce: nos });
      else {
        porIndice(nos);
        onde = "indice";
      }
      continue;
    }
    if (c === "^" || c === "_") {
      // Um sozinho no fim, ou os dois seguidos: a pessoa ainda está escrevendo.
      i++;
      continue;
    }
    if (c === "'" && !noComeco) {
      i++;
      porCarga([marca("′")], "'");
      onde = "carga";
      continue;
    }
    const letra = LETRAS.exec(r)?.[0];
    if (letra) {
      i += letra.length;
      const nos = letra.startsWith("\\") ? e.formula(letra.trim(), base + i - letra.length, true) : [/[?@]/.test(letra) ? marca(letra) : reta(letra)];
      nos.forEach(por);
      onde = "letra";
      continue;
    }
    if (/\d/.test(c)) {
      // Depois de uma letra, o índice; depois de um coeficiente ou de um índice, outra peça.
      const n = /^\d+/.exec(r)![0];
      i += n.length;
      if (onde === "letra" || onde === "carga" || onde === "cargaFechada") {
        porIndice([numero(n)]);
        onde = "indice";
      } else {
        por(numero(n));
        onde = "letra";
      }
      continue;
    }
    if (c === "+") {
      i++;
      if (onde === "ligacao" || noComeco) porEntre(sinal("+", "conta"));
      else {
        porCarga([sinal("+", "conta")], "+");
        onde = "carga";
      }
      continue;
    }
    if (c === "-") {
      i++;
      const acaba = /^(?:$|[\s_},;\]/)]|\([a-z]+\))/.test(resto());
      const ultimo = saida[saida.length - 1];
      if (noComeco || onde === "ligacao") {
        if (onde === "coeficiente") {
          // "2-metil": um hífen.
          if (saida[saida.length - 1] === FINO) saida.pop();
          saida.push(marca("-"));
          onde = "comeco";
        } else if (onde === "ligacao" && /^\d/.test(resto())) saida.push(marca("-"));
        else porLigacao("−");
      } else if (onde === "carga" && (soNumero() || acaba)) porCarga([sinal("−", "conta")], "-");
      else if (acaba && onde !== "cargaFechada" && saida[0]?.tipo !== "ligacao") {
        porCarga([sinal("−", "conta")], "-");
        onde = "carga";
      } else if (onde === "letra" && (/^\d/.test(resto()) || (ultimo?.tipo === "letra" && (ultimo.alfabeto === "italico" || /^[a-zα-ω]$/.test(ultimo.letra)) && !ehLetra(saida[saida.length - 2])))) {
        // "$n$-butano", "α-glicose": também um hífen.
        saida.push(marca("-"));
        onde = "comeco";
      } else porLigacao("−");
      continue;
    }
    if (c === "=" || c === "<" || c === ">" || c === "#" || c === "≡") {
      i++;
      porLigacao(LIGACOES[c] ?? "≡");
      continue;
    }
    if (c === "(" || c === "[" || r.startsWith("\\{")) {
      i += c === "\\" ? 2 : 1;
      parenteses++;
      por(sinal(c === "\\" ? "{" : c, "abre"));
      onde = "comeco";
      continue;
    }
    if (c === ")" || c === "]" || r.startsWith("\\}")) {
      i += c === "\\" ? 2 : 1;
      parenteses = Math.max(0, parenteses - 1);
      soltarAEsquerda();
      separada = false;
      onde = "letra";
      por(sinal(c === "\\" ? "}" : c, "fecha"));
      continue;
    }
    if (/^\.\.\.(?=$|[^.])/.test(r) || c === "…") {
      i += c === "…" ? 1 : 3;
      if (noComeco) {
        por(marca("…"));
        onde = "comeco";
      } else porLigacao("⋯");
      continue;
    }
    if (/^[.*·⋅•]/.test(r)) {
      // A água de cristalização: "CuSO4*5H2O".
      i += /^[.*·⋅•]\s*/.exec(r)![0].length;
      if (saida[saida.length - 1] === FINO) saida.pop();
      porEntre(FINO, marca("⋅"), FINO);
      continue;
    }
    if (c === "," || c === ";") {
      i++;
      const comEspaco = /^\s/.test(resto());
      while (/\s/.test(s[i] ?? "")) i++;
      acabarASubstancia();
      separada = false;
      saida.push({ tipo: "grupo", nos: [sinal(c, "pontuacao")] }, espaco((comEspaco && !parenteses ? 6 : 3) / 18));
      continue;
    }
    if (c === "{") {
      const a = chaves();
      if (!a.texto) {
        // `{}` só separa.
        acabarASubstancia();
        separada = false;
        continue;
      }
      por(texto(a));
      onde = "letra";
      continue;
    }
    if (c === "$") {
      const nos = cifroes();
      if (!nos.length) continue;
      por(nos.length === 1 ? nos[0] : { tipo: "grupo", nos });
      onde = "letra";
      continue;
    }
    if (c === "\\") {
      if (/^\\[,;: ]/.test(r)) {
        soltarAEsquerda();
        saida.push(...comando());
        carga = null;
        onde = "comeco";
        continue;
      }
      const nome = /^\\([a-zA-Z]+)\s*/.exec(r);
      if (nome && ["ce", "bond", "frac", "overset", "underset", "underbrace"].includes(nome[1])) {
        i += nome[0].length;
        const argumento = () => {
          while (/\s/.test(s[i] ?? "")) i++;
          return s[i] === "{" ? chaves() : falhar(`falta a chave depois de \\${nome[1]}`);
        };
        const a = argumento();
        if (nome[1] === "ce") {
          const nos = quimica(a);
          if (nos.length) por(nos.length === 1 ? nos[0] : { tipo: "grupo", nos });
        } else if (nome[1] === "bond") {
          porLigacao(LIGACOES[a.texto.trim()] ?? falhar(`ligação desconhecida: ${a.texto.trim() || "vazia"}`, a.onde - base));
          continue;
        } else if (nome[1] === "underbrace") {
          const dentro = quimica(a);
          if (s[i] !== "_") falhar("falta o _{…} depois da chave");
          i++;
          por({ tipo: "indices", base: { tipo: "chave", onde: "baixo", sinal: "⏟", dentro }, desce: quimica(argumento()) });
        } else {
          const b = argumento();
          por(nome[1] === "frac" ? { tipo: "fracao", cima: quimica(a), baixo: quimica(b) } : { tipo: "empilhar", onde: nome[1] === "overset" ? "cima" : "baixo", nota: quimica(a), base: quimica(b) });
        }
        onde = "ligacao";
        continue;
      }
      comando().forEach(por);
      onde = "ligacao";
      continue;
    }
    if (c === "&") falhar("há um & dentro de um pedaço da reação");
    if (c === "}") falhar("há uma chave } a mais");
    // O que sobra ("/", "!", ":") sai como numa fórmula.
    const outro = String.fromCodePoint(s.codePointAt(i) as number);
    const nos = e.formula(outro, base + i, true);
    i += outro.length;
    soltarAEsquerda();
    nos.forEach(por);
    onde = "ligacao";
  }
  soltarAEsquerda();
  while (saida[saida.length - 1] === FINO) saida.pop();
  return saida;
}

const ehLetra = (n: No | undefined): boolean => n?.tipo === "letra" && !n.sinal;

/** "2", "0,5", "1/2", "(1/2)", "2n", "n": a fração sai pequena, e a letra, em itálico. */
function coeficiente(escrito: string): No[] {
  const nos: No[] = [];
  let r = escrito;
  const s = /^[+-]/.exec(r)?.[0];
  if (s) {
    nos.push(sinal(s === "-" ? "−" : "+", "conta"));
    r = r.slice(1);
  }
  const peca = (t: string): No => (/^\d/.test(t) ? numero(t) : inclinada(t.replace(/\$/g, "")));
  const fracao = /^(\()?(\d+|\$[a-z]\$|[a-z])\/(\d+)(\))?/.exec(r);
  if (fracao) {
    const f: No = { tipo: "fracao", cima: [peca(fracao[2])], baixo: [numero(fracao[3])], tamanho: "pequeno" };
    nos.push(...(fracao[1] ? [sinal("(", "abre"), f, sinal(")", "fecha")] : [f]));
    r = r.slice(fracao[0].length);
  }
  const n = /^[\d.,]+/.exec(r)?.[0];
  if (n) {
    nos.push(numero(n));
    r = r.slice(n.length);
  }
  nos.push(...[...r].map(inclinada));
  return nos;
}

/** O índice ou a carga: "2+", "III", "n+1" (as letras de uma conta em itálico), "(aq)". */
function indice(escrito: string, onde: number, e: Emprestado, cima: boolean): No[] {
  const s = escrito;
  // "Li,x" (a notação de Kröger e Vink): cada parte se lê sozinha.
  const virgula = /^(?:[A-Z][a-z]{0,2}|i),/.exec(s);
  if (virgula) {
    const k = virgula[0].length;
    return [...[...virgula[0].slice(0, -1)].map(reta), { tipo: "grupo", nos: [sinal(",", "pontuacao")] }, ...indice(s.slice(k), onde + k, e, cima)];
  }
  const conta = !/^\([a-z]{1,3}\)$/.test(s) && CONTA.test(s) && s !== "i" && !(cima && s === "x");
  const metade = /^(\d+|[a-z])\/(\d+)$/.exec(s);
  if (metade) return [/\d/.test(metade[1]) ? numero(metade[1]) : inclinada(metade[1]), marca("/"), numero(metade[2])];
  const nos: No[] = [];
  for (let i = 0; i < s.length; ) {
    const r = s.slice(i);
    const n = /^\d+(?:[.,]\d+)?/.exec(r)?.[0];
    if (n) {
      nos.push(numero(n));
      i += n.length;
      continue;
    }
    const letra = LETRAS.exec(r)?.[0];
    if (letra) {
      nos.push(...(letra.startsWith("\\") ? e.formula(letra.trim(), onde + i, true) : [conta ? inclinada(letra) : cima && letra === "x" ? marca("×") : reta(letra)]));
      i += letra.length;
      continue;
    }
    const c = String.fromCodePoint(s.codePointAt(i) as number);
    if (c === "$" || c === "{" || c === "\\") {
      // O pedaço todo até o fim dele, na leitura de sempre.
      let fim = i;
      if (c === "$") {
        fim = s.indexOf("$", i + 1);
        if (fim < 0) e.falhar("um cifrão $ não fecha", onde + i);
        nos.push(...e.formula(s.slice(i + 1, fim), onde + i + 1));
        i = fim + 1;
        continue;
      }
      if (c === "\\") {
        fim = i + (/^\\(?:[a-zA-Z]+|[^])/.exec(r)?.[0].length ?? 1);
        const ce = r.startsWith("\\ce{");
        while (s[fim] === "{") {
          const f = fimDaChave(s, fim);
          if (f < 0) e.falhar("uma chave { não fecha", onde + fim);
          fim = f + 1;
        }
        nos.push(...(ce ? e.descer(() => lerQuimica(s.slice(i + 4, fim - 1), onde + i + 4, e)) : e.formula(s.slice(i, fim), onde + i, true)));
        i = fim;
        continue;
      }
      fim = fimDaChave(s, i);
      if (fim < 0) e.falhar("uma chave { não fecha", onde + i);
      nos.push(...e.formula(`\\text{${s.slice(i + 1, fim)}}`, onde + i - 5));
      i = fim + 1;
      continue;
    }
    i += c.length;
    if (/\s/.test(c)) continue;
    if (c === "+") nos.push(sinal("+", "conta"));
    else if (c === "-" || c === "−") nos.push(sinal("−", "conta"));
    else if (c === "." || c === "•") nos.push(cima ? marca("•") : marca("."));
    else if (c === "*") nos.push(marca("∗"));
    else if (c === "'") nos.push(marca("′"));
    else if (c === ",") nos.push({ tipo: "grupo", nos: [sinal(",", "pontuacao")] });
    else nos.push(...e.formula(c, onde + i - c.length, true));
  }
  return nos;
}

/** Onde está o que se escreveu em cada `\\ce{…}`, sem as chaves. */
export function reacoes(codigo: string): { de: number; ate: number }[] {
  const saida: { de: number; ate: number }[] = [];
  for (let i = 0; i < codigo.length; ) {
    const m = codigo[i] === "\\" ? /^\\(?:ce\s*(?=\{)|[a-zA-Z]+|[^])?/.exec(codigo.slice(i, i + 80)) : null;
    if (!m || !/^\\ce\s*$/.test(m[0]) || codigo[i + m[0].length] !== "{") {
      i += m?.[0].length || 1;
      continue;
    }
    const abre = i + m[0].length;
    const fim = fimDaChave(codigo, abre);
    if (fim < 0) break;
    saida.push({ de: abre + 1, ate: fim });
    i = fim + 1;
  }
  return saida;
}

/**
 * O que se digitou na linha da reação, com as chaves em ordem para se guardar: a que não fecha se fecha no fim, e a que sobra fica
 * escrita. Assim ela não engole o resto da fórmula. `falta`: há uma aberta, e a pessoa ainda está no meio dela.
 */
export function comAsChavesEmOrdem(escrito: string): { codigo: string; falta: boolean } {
  let fundo = 0;
  let codigo = "";
  for (let i = 0; i < escrito.length; i++) {
    const c = escrito[i];
    if (c === "\\") {
      codigo += c + (escrito[++i] ?? " ");
      continue;
    }
    if (c === "{") fundo++;
    codigo += c === "}" && --fundo < 0 ? ((fundo = 0), "\\}") : c;
  }
  return { codigo: codigo + "}".repeat(fundo), falta: fundo > 0 };
}

/** O código sem as reações: o que elas têm dentro ("=" de uma ligação, "^" de uma carga) não é sinal da matemática. */
export function semAQuimica(codigo: string): string {
  let saida = codigo;
  for (let m = /\\ce\s*(?=\{)/.exec(saida); m; m = /\\ce\s*(?=\{)/.exec(saida)) {
    const fim = fimDaChave(saida, m.index + m[0].length);
    saida = `${saida.slice(0, m.index)} ${fim < 0 ? "" : saida.slice(fim + 1)}`;
  }
  return saida;
}

/**
 * O "&" de uma conta alinhada, escrito dentro da reação (`\ce{A &-> B}`), separa as colunas: a reação vira uma em cada célula
 * (`\ce{A}&\ce{-> B}`). O mesmo com o `\\`. Devolve também onde cada corte entrou, para o lugar de um erro não sair do lugar.
 */
export function partirAsReacoes(codigo: string): { codigo: string; cortes: number[] } {
  if (!/\\ce(?![a-zA-Z])/.test(codigo)) return { codigo, cortes: [] };
  let saida = "";
  const cortes: number[] = [];
  for (let i = 0; i < codigo.length; ) {
    const m = /^\\ce\s*(?=\{)/.exec(codigo.slice(i));
    if (!m) {
      const passo = codigo[i] === "\\" ? (/^\\(?:[a-zA-Z]+|[^])?/.exec(codigo.slice(i))?.[0].length ?? 1) : 1;
      saida += codigo.slice(i, i + passo);
      i += passo;
      continue;
    }
    const abre = i + m[0].length;
    const fim = fimDaChave(codigo, abre);
    if (fim < 0) return { codigo: saida + codigo.slice(i), cortes };
    saida += codigo.slice(i, abre + 1);
    let fundo = 0;
    let cifrao = false;
    for (let k = abre + 1; k < fim; k++) {
      const c = codigo[k];
      if (c === "\\" && codigo[k + 1] === "\\" && !fundo && !cifrao) {
        saida += "}\\\\\\ce{";
        k++;
        cortes.push(saida.length);
        continue;
      }
      if (c === "\\") {
        saida += c + (codigo[++k] ?? "");
        continue;
      }
      if (c === "{") fundo++;
      else if (c === "}") fundo--;
      else if (c === "$") cifrao = !cifrao;
      if (c === "&" && !fundo && !cifrao) {
        saida += "}&\\ce{";
        cortes.push(saida.length);
      } else saida += c;
    }
    saida += "}";
    i = fim + 1;
  }
  return { codigo: saida, cortes };
}
