import { letraMatematica } from "./letras-matematicas";
import { grupoSemEfeito, type FormulaLida, type Indices, type No, type PedacoDoTexto } from "./ler";
import { nosDaFormula, papeisDasBarras, temOndeQuebrar } from "./typst";

// Da árvore da fórmula para a equação do Word (R27b), que o arquivo guarda numa língua chamada OMML.
//
// - A letra é a Cambria Math, a única de matemática que todo Word tem. O que está em `\text{…}` sai na letra do trabalho.
// - O espaço entre os sinais é o do Word, que segue a mesma regra do LaTeX. Só o que a pessoa pediu (`\,`, `\quad`) vai escrito.
// - A ordem dos elementos é a da norma do formato: o Word recusa o arquivo com um deles fora do lugar.
// - Um lugar vazio aparece no Word como um quadradinho pontilhado. O que a pessoa deixou vazio leva um espaço de largura zero.
// - O que não muda o que se lê sai do jeito do Word, sem aviso: o tamanho à mão de um parêntese e de um índice, o espaço
//   negativo. O que muda vai em `mudou`, e a janela Exportar conta.

/** O tamanho em que a parte sai no LaTeX: linha própria, frase, índice e índice do índice. */
type Tamanho = 0 | 1 | 2 | 3;
const menor = (t: Tamanho): Tamanho => (t < 2 ? 2 : 3);

interface Jeito {
  /** O que o LaTeX daria. */
  tamanho: Tamanho;
  /** O que o Word dá sozinho neste lugar. */
  doWord: Tamanho;
  /** Direto na linha de uma conta alinhada, onde um "&" é o alinhamento. */
  naConta?: boolean;
  /** O tamanho da letra, em meios pontos, quando não é o do parágrafo. */
  letra?: number;
  mudou: Set<string>;
}

/** O estilo de um pedaço: o alfabeto da matemática, ou texto comum. */
type Estilo = "i" | "p" | "b" | "bi" | "script" | "double-struck" | "fraktur" | "sans-serif" | "monospace" | "texto" | "texto-b" | "texto-i" | "texto-bi" | "texto-sem" | "texto-maq";
type Item = { r: Estilo; t: string } | { x: string };

/** O espaço de largura zero: ocupa o lugar vazio sem se ver. */
export const NADA = "\u200b";
/** O espaço que a pessoa pediu, em sinais do Unicode que o Word respeita. */
export const ESPACOS_DO_WORD: readonly (readonly [em: number, sinal: string])[] = [
  [1, "\u2003"],
  [0.5, "\u2002"],
  [5 / 18, "\u2005"],
  [0.25, "\u00a0"],
  [4 / 18, "\u205f"],
  [3 / 18, "\u2006"],
];
/** O vão entre dois pares de colunas de uma conta (`a &= b & c &= d`). */
export const VAO_DA_CONTA = "\u2003\u2003";

const xml = (s: string): string => s.replace(/[\p{Cc}\p{Cs}\ufffe\uffff]/gu, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const val = (nome: string, v: string | number): string => `<m:${nome} m:val="${typeof v === "string" ? xml(v) : v}"/>`;

const CAMBRIA = '<w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:cs="Cambria Math"/>';
const SEM_SERIFA = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';
const DE_MAQUINA = '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>';

/** A formatação do Word de um pedaço. O destaque do título e da legenda não chega à fórmula: mudaria o sentido dela. */
function formatacao(estilo: Estilo, j: Jeito): string {
  const negrito = estilo === "b" || estilo === "bi" || estilo === "texto-b" || estilo === "texto-bi";
  const italico = estilo === "i" || estilo === "bi" || estilo === "texto-i" || estilo === "texto-bi";
  const fonte = !estilo.startsWith("texto") ? CAMBRIA : estilo === "texto-sem" ? SEM_SERIFA : estilo === "texto-maq" ? DE_MAQUINA : "";
  return `<w:rPr>${fonte}<w:b${negrito ? "" : ' w:val="0"'}/><w:i${italico ? "" : ' w:val="0"'}/><w:caps w:val="0"/><w:smallCaps w:val="0"/>${j.letra ? `<w:sz w:val="${j.letra}"/><w:szCs w:val="${j.letra}"/>` : ""}</w:rPr>`;
}

const DA_MATEMATICA: Record<Exclude<Estilo, `texto${string}`>, string> = {
  i: "",
  p: val("sty", "p"),
  b: val("sty", "b"),
  bi: val("sty", "bi"),
  script: val("scr", "script") + val("sty", "p"),
  "double-struck": val("scr", "double-struck") + val("sty", "p"),
  fraktur: val("scr", "fraktur") + val("sty", "p"),
  "sans-serif": val("scr", "sans-serif") + val("sty", "p"),
  monospace: val("scr", "monospace") + val("sty", "p"),
};

function run(estilo: Estilo, texto: string, j: Jeito, literal = false): string {
  const m = estilo.startsWith("texto") ? "<m:nor/>" : DA_MATEMATICA[estilo as keyof typeof DA_MATEMATICA];
  const mPr = (literal ? "<m:lit/>" : "") + m;
  return `<m:r>${mPr ? `<m:rPr>${mPr}</m:rPr>` : ""}${formatacao(estilo, j)}<m:t xml:space="preserve">${xml(texto)}</m:t></m:r>`;
}

/** As propriedades de uma peça, com a letra dela (é a dos parênteses, do traço da fração). */
const pr = (nome: string, dentro: string, j: Jeito): string => `<m:${nome}Pr>${dentro}<m:ctrlPr>${formatacao("i", j)}</m:ctrlPr></m:${nome}Pr>`;

/** Os itens em XML; os pedaços seguidos no mesmo estilo saem juntos. */
function escrito(itens: readonly Item[], j: Jeito): string {
  let saida = "";
  for (let i = 0; i < itens.length; i++) {
    const a = itens[i];
    if ("x" in a) {
      saida += a.x;
      continue;
    }
    let t = a.t;
    for (let b = itens[i + 1]; b && "r" in b && b.r === a.r; b = itens[i + 1]) {
      t += b.t;
      i++;
    }
    saida += run(a.r, t, j);
  }
  return saida;
}

/** O conteúdo de um lugar (`m:e`, `m:num`…). Vazio, ele leva o espaço que não se vê. */
const lugar = (nome: string, itens: readonly Item[], j: Jeito, argSz = 0): string =>
  `<m:${nome}>${argSz ? `<m:argPr>${val("argSz", argSz)}</m:argPr>` : ""}${escrito(itens.length ? itens : [{ r: "i", t: NADA }], j)}</m:${nome}>`;

const caixa = (dentro: readonly Item[], j: Jeito, opera = false): Item => ({ x: `<m:box>${pr("box", opera ? val("opEmu", 1) : "", j)}${lugar("e", dentro, j)}</m:box>` });

/** O que está dentro de outra peça já não é a linha da conta. */
const dentroDe = (j: Jeito, mais: Partial<Jeito> = {}): Jeito => ({ ...j, naConta: false, ...mais });
const doIndice = (j: Jeito): Jeito => dentroDe(j, { tamanho: menor(j.tamanho), doWord: menor(j.doWord) });

const ABRE = "([{⟨⌊⌈⟮";
const FECHA = ")]}⟩⌋⌉⟯";
type Sinal = Extract<No, { tipo: "sinal" }>;
type Delimitador = Extract<No, { tipo: "delimitador" }>;

const semIndices = (n: No | undefined): No | undefined => (n?.tipo === "indices" ? n.base : n);
const ehEspaco = (n: No | undefined): boolean => n?.tipo === "espaco" || n?.tipo === "espacoMedido";
/** Uma soma, uma integral, uma função: a peça que o Word guarda junto com o que vem depois dela. */
const ehOperador = (n: No | undefined): boolean => {
  const b = semIndices(n);
  return b?.tipo === "funcao" || ((b?.tipo === "sinal" || b?.tipo === "papel") && b.papel === "grande");
};
const abreGrupo = (n: No | undefined): n is Sinal | Delimitador => (n?.tipo === "sinal" && n.papel === "abre") || (n?.tipo === "delimitador" && (n.lado === "abre" || (n.lado === "letra" && ABRE.includes(n.sinal))));
const fechaGrupo = (n: No | undefined): n is Sinal | Delimitador => (n?.tipo === "sinal" && n.papel === "fecha" && n.sinal !== "!" && n.sinal !== "?") || (n?.tipo === "delimitador" && (n.lado === "fecha" || (n.lado === "letra" && FECHA.includes(n.sinal))));

/** Onde fecha o parêntese que abre em `k`, contando os de dentro; -1 se não fecha na mesma lista. */
function ondeFecha(nos: readonly No[], k: number): number {
  let fundo = 0;
  for (let i = k; i < nos.length; i++) {
    const n = semIndices(nos[i]);
    if (n && nos[i].tipo !== "indices" && abreGrupo(n)) fundo++;
    else if (fechaGrupo(n) && --fundo === 0) return i;
  }
  return -1;
}

/** Até onde vai o que uma soma ou uma função leva com ela: a peça seguinte, ou o parêntese inteiro. `k` se não há nada. */
function fimDoOperando(nos: readonly No[], k: number, barras: ReadonlyMap<No, "abre" | "fecha">): number {
  const n = nos[k];
  const b = semIndices(n);
  if (!n || !b || ehEspaco(n) || n.tipo === "tamanho") return k;
  if (ehOperador(n)) return Math.max(k + 1, fimDoOperando(nos, k + 1, barras));
  if (n.tipo !== "indices" && abreGrupo(n)) {
    const f = ondeFecha(nos, k);
    return f < 0 ? k : f + 1;
  }
  const papel = barras.get(b);
  if (papel === "abre") {
    let f = k + 1;
    while (f < nos.length && !(barras.get(semIndices(nos[f]) as No) === "fecha" && (semIndices(nos[f]) as Sinal).sinal === (b as Sinal).sinal)) f++;
    return f < nos.length ? f + 1 : k;
  }
  if (papel === "fecha" || fechaGrupo(b)) return k;
  const { tipo, papel: doSinal } = b as { tipo: No["tipo"]; papel?: string };
  if (tipo === "delimitador" || tipo === "seta" || (tipo === "sinal" && ["conta", "relacao", "pontuacao", "fecha"].includes(doSinal ?? ""))) return k;
  return k + 1;
}

/**
 * Os nós de uma lista, com os que o Word guarda numa peça só juntos: a soma, a integral ou a função com o que vem depois dela, e o
 * que está entre dois `\big`. O Word não quebra a linha dentro de uma peça.
 */
export function pecasDoWord(nos: readonly No[]): No[][] {
  const barras = papeisDasBarras(nos);
  const saida: No[][] = [];
  for (let i = 0; i < nos.length; ) {
    const no = nos[i];
    const fim = ehOperador(no) ? fimDoOperando(nos, i + 1, barras) : no.tipo === "delimitador" && abreGrupo(no) ? ondeFecha(nos, i) + 1 : 0;
    saida.push(nos.slice(i, Math.max(fim, i + 1)));
    i = Math.max(fim, i + 1);
  }
  return saida;
}

/** Os parênteses do Word em volta de um conteúdo. `cresce` falso: do tamanho da letra, como os que se escrevem sem `\left`. */
const cerca = (abre: string, fecha: string, partes: readonly (readonly Item[])[], j: Jeito, { meio = "", cresce = true } = {}): Item => ({
  x: `<m:d>${pr("d", val("begChr", abre) + val("sepChr", meio) + val("endChr", fecha) + (cresce ? "" : val("grow", 0)), j)}${partes.map((p) => lugar("e", p, j)).join("")}</m:d>`,
});

/** A potência e o índice em volta de uma base já pronta. */
function comScripts(base: readonly Item[], no: Pick<Indices, "sobe" | "desce" | "linhas">, j: Jeito): Item {
  const i = doIndice(j);
  const linhas: Item[] = no.linhas ? [{ r: "i", t: "′".repeat(no.linhas) }] : [];
  const sobe = no.sobe || linhas.length ? lugar("sup", [...linhas, ...lista(no.sobe ?? [], i)], i) : "";
  const desce = no.desce ? lugar("sub", lista(no.desce, i), i) : "";
  const nome = sobe && desce ? "sSubSup" : sobe ? "sSup" : "sSub";
  return { x: `<m:${nome}>${pr(nome, "", j)}${lugar("e", base, dentroDe(j))}${desce}${sobe}</m:${nome}>` };
}

/** Em cima e embaixo de uma base já pronta. */
function comLimites(base: readonly Item[], no: Pick<Indices, "sobe" | "desce">, j: Jeito): Item[] {
  let saida = base;
  for (const [nome, nos] of [["limLow", no.desce], ["limUpp", no.sobe]] as const)
    if (nos) saida = [{ x: `<m:${nome}>${pr(nome, "", j)}${lugar("e", saida, dentroDe(j))}${lugar("lim", lista(nos, doIndice(j)), doIndice(j))}</m:${nome}>` }];
  return [...saida];
}

/** A soma, a integral ou a função, com os limites e o que vem depois dela. */
function operador(no: No, operando: readonly No[], j: Jeito): Item[] {
  const base = semIndices(no) as No;
  const indices: Partial<Indices> = no.tipo === "indices" ? no : {};
  const d = dentroDe(j);
  const emCimaEEmbaixo = (limites: boolean, forcado: boolean, semLimites: boolean) => !semLimites && (forcado || (limites && j.tamanho === 0));
  if (base.tipo === "sinal") {
    const linhas = indices.linhas ? [{ tipo: "letra", letra: "′".repeat(indices.linhas), alfabeto: "italico", sinal: true } as No] : [];
    const sobe = indices.sobe || linhas.length ? [...linhas, ...(indices.sobe ?? [])] : undefined;
    const i = doIndice(j);
    const props =
      val("chr", base.sinal) + val("limLoc", emCimaEEmbaixo(!!base.limites, !!base.forcado, !!base.semLimites) ? "undOvr" : "subSup") + (indices.desce ? "" : val("subHide", 1)) + (sobe ? "" : val("supHide", 1));
    return [{ x: `<m:nary>${pr("nary", props, j)}${lugar("sub", indices.desce ? lista(indices.desce, i) : [], i)}${lugar("sup", sobe ? lista(sobe, i) : [], i)}${lugar("e", lista(operando, d), d)}</m:nary>` }];
  }
  const nome = base.tipo === "funcao" ? lista(base.nome, d) : base.tipo === "papel" ? lista(base.dentro, d) : [];
  const limites = base.tipo === "funcao" ? emCimaEEmbaixo(base.limites, !!base.forcado, false) : base.tipo === "papel" && emCimaEEmbaixo(true, false, !!base.semLimites);
  const comTudo = !indices.sobe && !indices.desce && !indices.linhas ? nome : limites && !indices.linhas ? comLimites(nome, indices, j) : [comScripts(nome, indices, j)];
  return [{ x: `<m:func>${pr("func", "", j)}${lugar("fName", comTudo, d)}${lugar("e", argumentoDaFuncao(operando, d), d)}</m:func>` }];
}

/**
 * O que vem depois do nome da função. O Word põe um espaço entre os dois, menos quando o argumento é um parêntese dele: "sen(x)"
 * escrito sem `\left` vira um parêntese que não cresce.
 */
function argumentoDaFuncao(nos: readonly No[], j: Jeito): Item[] {
  const [primeiro] = nos;
  const ultimo = nos[nos.length - 1];
  const fim = semIndices(ultimo);
  if (primeiro?.tipo !== "sinal" || primeiro.papel !== "abre" || fim?.tipo !== "sinal" || !fechaGrupo(fim) || ondeFecha(nos, 0) !== nos.length - 1) return lista(nos, j);
  const grupo = cerca(primeiro.sinal, fim.sinal, [lista(nos.slice(1, -1), dentroDe(j))], j, { cresce: false });
  return ultimo.tipo === "indices" ? [comScripts([grupo], ultimo, j)] : [grupo];
}

/** Uma lista de peças. */
function lista(nos: readonly No[], jeito: Jeito): Item[] {
  let j = jeito;
  const barras = papeisDasBarras(nos);
  const saida: Item[] = [];
  for (let i = 0; i < nos.length; i++) {
    const no = nos[i];
    if (no.tipo === "tamanho") {
      j = { ...j, tamanho: no.como === "grande" ? 0 : no.como === "linha" ? 1 : no.como === "indice" ? 2 : 3 };
      continue;
    }
    if (ehOperador(no)) {
      const fim = fimDoOperando(nos, i + 1, barras);
      saida.push(...operador(no, nos.slice(i + 1, fim), j));
      i = fim - 1;
      continue;
    }
    const base = semIndices(no);
    if (no.tipo === "delimitador" && abreGrupo(no)) {
      // `\big( … \big)`: o parêntese do Word, que cresce sozinho.
      const f = ondeFecha(nos, i);
      const fim = semIndices(nos[f]);
      if (fim?.tipo === "delimitador") {
        const grupo = cerca(no.sinal, fim.sinal, [lista(nos.slice(i + 1, f), dentroDe(j))], j);
        const ultimo = nos[f];
        saida.push(ultimo.tipo === "indices" ? comScripts([grupo], ultimo, j) : grupo);
        i = f;
        continue;
      }
    }
    if (base?.tipo === "delimitador" && base.lado !== "relacao" && /[|‖]/.test(base.sinal) && saida.length && "x" in saida[saida.length - 1]) {
      // A barra depois de uma fração ("no ponto (1, 2)") fica da altura dela.
      const grupo = cerca("", base.sinal, [[saida.pop() as Item]], j);
      saida.push(no.tipo === "indices" ? comScripts([grupo], no, j) : grupo);
      continue;
    }
    if (no.tipo === "indices" && (!base || (base.tipo === "grupo" && !base.nos.length))) {
      // Sem base: antes de uma letra, os índices da esquerda dela ("¹⁴C"); depois de outra peça, índices dela.
      const antes = nos[i - 1];
      const fim = antes && !ehEspaco(antes) && !(antes.tipo === "sinal" && antes.papel !== "fecha" && antes.papel !== "letra") ? i + 1 : fimDoOperando(nos, i + 1, barras);
      if (fim > i + 1 && !no.linhas) {
        const d = doIndice(j);
        saida.push({ x: `<m:sPre>${pr("sPre", "", j)}${lugar("sub", lista(no.desce ?? [], d), d)}${lugar("sup", lista(no.sobe ?? [], d), d)}${lugar("e", lista(nos.slice(i + 1, fim), dentroDe(j)), dentroDe(j))}</m:sPre>` });
        i = fim - 1;
      } else saida.push(comScripts([], no, j));
      continue;
    }
    // A vírgula de uma lista de números, para não se ler "1,2".
    if (no.tipo === "sinal" && no.sinal === "," && semIndices(nos[i - 1])?.tipo === "numero" && semIndices(nos[i + 1])?.tipo === "numero") {
      saida.push({ r: "i", t: ",\u2009" });
      continue;
    }
    // `{} + b`: o sinal com nada antes é uma conta, e não o sinal do número.
    if (no.tipo === "grupo" && !no.nos.length && !i && nos[1]?.tipo === "sinal" && nos[1].papel === "conta") {
      saida.push({ r: "i", t: NADA });
      continue;
    }
    saida.push(...peca(no, j));
  }
  return saida;
}

/** A seta de uma reação sem texto: a comprida, que o Word tem pronta. */
const SETA_COMPRIDA: Readonly<Record<string, string>> = { "→": "⟶", "←": "⟵", "↔": "⟷" };

const DO_ALFABETO = { italico: "i", reto: "p", negrito: "b", negritoItalico: "bi", caligrafica: "script", dupla: "double-struck", gotica: "fraktur", semSerifa: "sans-serif", maquina: "monospace" } as const;

function peca(no: No, j: Jeito): Item[] {
  const d = dentroDe(j);
  switch (no.tipo) {
    case "letra": {
      if (no.letra === "&" && j.naConta) return [{ x: `<m:box>${pr("box", "", j)}<m:e>${run("p", "&", j, true)}</m:e></m:box>` }];
      // A grega maiúscula é reta, como no LaTeX; o "i" e o "j" sem pingo têm um sinal inclinado só deles.
      if (no.alfabeto === "italico" && /[Α-Ω]/.test(no.letra)) return [{ r: "p", t: no.letra }];
      if (no.alfabeto === "italico" && /[ıȷ]/.test(no.letra)) return [{ r: "i", t: letraMatematica(no.letra, "italico") }];
      return [{ r: no.sinal ? "i" : DO_ALFABETO[no.alfabeto], t: no.letra }];
    }
    case "numero":
      return [{ r: DO_ALFABETO[no.alfabeto], t: no.numero }];
    case "sinal":
      if (no.sinal === "mod") return [{ r: "p", t: "\u205fmod\u205f" }];
      if (no.sinal === "|" && no.papel === "relacao") return [{ r: "i", t: "∣" }];
      if (no.sinal === ":" && no.papel === "pontuacao") return [caixa([{ r: "i", t: ":" }], j), { r: "i", t: "\u2006" }];
      return [{ r: "i", t: no.sinal }];
    case "funcao":
      return operador(no, [], j);
    case "grupo":
      return grupoSemEfeito(no.nos) || no.nos[0]?.tipo === "tamanho" || (no.nos.length === 1 && ehOperador(no.nos[0])) || !no.nos.length ? lista(no.nos, d) : [caixa(lista(no.nos, d), j)];
    case "texto":
      return no.pedacos.flatMap((p) => pedaco(p, d));
    case "indices":
      return comIndices(no, j);
    case "fracao": {
      const pedido: Tamanho = no.tamanho === "grande" ? 0 : no.tamanho === "pequeno" ? 1 : j.tamanho;
      // A fração grande dentro da frase, e a pequena em linha própria: o Word aumenta ou diminui a letra de cada parte.
      const argSz = j.doWord < 2 && pedido < 2 && pedido !== j.doWord ? (pedido < j.doWord ? 1 : -1) : 0;
      const dentro: Tamanho = pedido === 0 ? 1 : menor(pedido);
      const f = dentroDe(j, { tamanho: dentro, doWord: dentro });
      const fracao: Item = { x: `<m:f>${pr("f", val("type", no.combinacao ? "noBar" : "bar"), j)}${lugar("num", lista(no.cima, f), f, argSz)}${lugar("den", lista(no.baixo, f), f, argSz)}</m:f>` };
      return [no.combinacao ? cerca("(", ")", [[fracao]], j) : fracao];
    }
    case "raiz": {
      const g = dentroDe(j, { tamanho: 3, doWord: 3 });
      return [{ x: `<m:rad>${pr("rad", no.grau ? "" : val("degHide", 1), j)}${lugar("deg", no.grau ? lista(no.grau, g) : [], g)}${lugar("e", lista(no.dentro, d), d)}</m:rad>` }];
    }
    case "acento": {
      const marca = { "→": "\u20d7", "←": "\u20d6", "↔": "\u20e1" }[no.sinal] ?? no.sinal;
      return [{ x: `<m:acc>${pr("acc", val("chr", marca), j)}${lugar("e", lista(no.dentro, d), d)}</m:acc>` }];
    }
    case "traco":
      return [{ x: `<m:bar>${pr("bar", val("pos", no.onde === "cima" ? "top" : "bot"), j)}${lugar("e", lista(no.dentro, d), d)}</m:bar>` }];
    case "chave":
      return [chave(no, j)];
    case "seta": {
      // A seta se estica até o texto mais comprido, que fica preso a ela; o outro vai do outro lado.
      const [cima, baixo] = [no.cima, no.baixo];
      if (no.daQuimica && !cima.length && !baixo.length) return [caixa([{ r: "i", t: SETA_COMPRIDA[no.sinal] ?? no.sinal }], j, true)];
      const i = doIndice(j);
      const comprimento = (nos: readonly No[]) => escrito(lista(nos, i), i).replace(/<[^>]*>/g, "").length;
      const presoEmCima = !baixo.length || comprimento(cima) >= comprimento(baixo);
      const seta: Item = { x: `<m:groupChr>${pr("groupChr", val("chr", no.sinal) + (presoEmCima ? val("vertJc", "bot") : val("pos", "top")), j)}${lugar("e", lista(presoEmCima ? cima : baixo, i), i)}</m:groupChr>` };
      return [caixa(presoEmCima ? comLimites([seta], baixo.length ? { desce: baixo } : {}, j) : comLimites([seta], cima.length ? { sobe: cima } : {}, j), j, true)];
    }
    case "esquerda": {
      const i = doIndice(j);
      return [{ x: `<m:sPre>${pr("sPre", "", j)}${lugar("sub", lista(no.desce ?? [], i), i)}${lugar("sup", lista(no.sobe ?? [], i), i)}${lugar("e", peca(no.base, d), d)}</m:sPre>` }];
    }
    case "ligacao":
      // Numa caixa, o Word não lhe dá o espaço de uma conta.
      return [caixa([{ r: "i", t: no.sinal }], j)];
    case "junto":
      return temOndeQuebrar(no.dentro) ? [{ x: `<m:box>${pr("box", val("noBreak", 1), j)}${lugar("e", lista(no.dentro, d), d)}</m:box>` }] : lista(no.dentro, d);
    case "empilhar": {
      const itens = comLimites(lista(no.base, d), no.onde === "cima" ? { sobe: no.nota } : { desce: no.nota }, j);
      const base = no.base.length === 1 ? no.base[0] : undefined;
      return base?.tipo === "sinal" && (base.papel === "relacao" || base.papel === "conta") ? [caixa(itens, j, true)] : itens;
    }
    case "linhasDoLimite":
      return [conta(no.linhas.map((l) => [l]), false, j)];
    case "riscar":
      return [borda(no.dentro, j, `${["hideTop", "hideBot", "hideLeft", "hideRight"].map((h) => val(h, 1)).join("")}${no.como !== "desce" ? val("strikeBLTR", 1) : ""}${no.como !== "sobe" ? val("strikeTLBR", 1) : ""}`)];
    case "caixa":
      return [borda(no.dentro, j, "")];
    case "esconder":
      return [{ x: `<m:phant>${pr("phant", val("show", 0) + (no.largura ? "" : val("zeroWid", 1)) + (no.altura ? "" : val("zeroAsc", 1) + val("zeroDesc", 1)), j)}${lugar("e", lista(no.dentro, d), d)}</m:phant>` }];
    case "papel":
      if (no.papel === "grande") return operador(no, [], j);
      if (no.papel === "conta" || no.papel === "relacao") return [caixa(lista(no.dentro, d), j, true)];
      return [caixa(lista(no.dentro, d), j), ...(no.papel === "pontuacao" ? [{ r: "i", t: "\u2006" } as const] : [])];
    case "negar": {
      const base = lista([no.dentro], d);
      // O traço que se põe por cima do sinal; numa peça maior, o risco.
      if (base.length === 1 && "r" in base[0] && [...base[0].t].length === 1) return [{ r: base[0].r, t: `${base[0].t}\u0338` }];
      return [borda([no.dentro], j, `${["hideTop", "hideBot", "hideLeft", "hideRight"].map((h) => val(h, 1)).join("")}${val("strikeBLTR", 1)}`)];
    }
    case "cerca": {
      const partes = no.partes.map((p) => lista(p, d));
      const [meio = ""] = no.meios;
      if (no.meios.every((m) => m === meio)) return [cerca(no.abre, no.fecha, partes, j, { meio })];
      // O Word só guarda um sinal do meio para o parêntese todo: com dois diferentes, eles saem do tamanho da letra.
      return [cerca(no.abre, no.fecha, [partes.flatMap((p, k): Item[] => (k ? [{ r: "i", t: no.meios[k - 1] }, ...p] : p))], j)];
    }
    case "delimitador":
      return [{ r: "i", t: no.lado === "relacao" && no.sinal === "|" ? "∣" : no.sinal }];
    case "matriz":
      return matriz(no, j);
    case "casos":
      return [cerca(no.lado === "abre" ? "{" : "", no.lado === "abre" ? "" : "}", [[tabela(no.linhas, dentroDe(j, { tamanho: no.grande ? 0 : 1, doWord: 1 }), (_) => "left")]], j)];
    case "contas":
      return [conta(no.linhas, no.alinhada, j)];
    case "espaco":
      return espaco(no.em);
    case "espacoMedido":
      return espaco(no.pt / 12);
    case "tamanho":
      return [];
    case "modulo":
      return [...espaco(j.tamanho === 0 ? 1 : 8 / 18), { r: "p", t: no.comParenteses ? "(mod" : "mod" }, ...espaco(6 / 18), ...lista(no.dentro, d), ...(no.comParenteses ? [{ r: "p", t: ")" } as const] : [])];
  }
}

/** O espaço pedido, do maior sinal para o menor. O negativo não existe no Word. */
function espaco(em: number): Item[] {
  let falta = em;
  let t = "";
  for (const [largura, sinal] of ESPACOS_DO_WORD)
    while (falta >= largura - 0.01 && t.length < 40) {
      t += sinal;
      falta -= largura;
    }
  return t ? [{ r: "i", t }] : [];
}

const borda = (nos: readonly No[], j: Jeito, props: string): Item => ({ x: `<m:borderBox>${pr("borderBox", props, j)}${lugar("e", lista(nos, dentroDe(j)), j)}</m:borderBox>` });

const chave = (no: Extract<No, { tipo: "chave" }>, j: Jeito): Item => ({
  x: `<m:groupChr>${pr("groupChr", val("chr", no.sinal) + (no.onde === "cima" ? val("pos", "top") + val("vertJc", "bot") : ""), j)}${lugar("e", lista(no.dentro, dentroDe(j)), j)}</m:groupChr>`,
});

/** `\underbrace{…}_{…}`: a nota fica do lado da chave; o que sobra do outro lado, também em cima ou embaixo. */
function comIndices(no: Indices, j: Jeito): Item[] {
  const base = no.base as No;
  if (base.tipo === "chave") return comLimites([chave(base, j)], no, j);
  return [comScripts(base.tipo === "grupo" ? lista(base.nos, dentroDe(j)) : peca(base, dentroDe(j)), no, j)];
}

/** Um pedaço de `\text{…}`. */
function pedaco(p: PedacoDoTexto, j: Jeito): Item[] {
  if ("espaco" in p) return espaco(p.espaco);
  if ("formula" in p) return lista(p.formula, j);
  const estilo: Estilo = p.letra === "maquina" ? "texto-maq" : p.letra === "semSerifa" ? "texto-sem" : p.negrito && p.italico ? "texto-bi" : p.negrito ? "texto-b" : p.italico ? "texto-i" : "texto";
  return p.texto ? [{ r: estilo, t: p.texto }] : [];
}

/** As linhas de uma conta, alinhadas no "&". O primeiro "&" de cada par alinha; o segundo separa os pares. */
function conta(linhas: readonly No[][][], alinhada: boolean, j: Jeito): Item {
  const l: Jeito = { ...j, naConta: true, tamanho: j.tamanho === 1 ? 0 : j.tamanho };
  const e = (celulas: readonly No[][]): string => {
    if (!alinhada) return lugar("e", celulas.flatMap((c) => lista(c, l)), l);
    let fim = celulas.length;
    while (fim > 1 && !celulas[fim - 1].length) fim--;
    // A linha sem "&" fica com o alinhamento no fim dela, como no LaTeX.
    const itens = celulas.slice(0, Math.max(fim, 2)).flatMap((c, k): Item[] => [...(k ? [{ r: "i", t: k % 2 ? "&" : `&${VAO_DA_CONTA}` } as const] : []), ...lista(c, l)]);
    return `<m:e>${escrito(fim < 2 ? [...lista(celulas[0] ?? [], l), { r: "i", t: "&" }] : itens, l)}</m:e>`;
  };
  return { x: `<m:eqArr>${pr("eqArr", "", j)}${linhas.map(e).join("")}</m:eqArr>` };
}

type Lado = "left" | "center" | "right";

function tabela(linhas: readonly No[][][], j: Jeito, lado: (coluna: number) => Lado, antes?: (linha: number) => Item[]): Item {
  const colunas = Math.max(...linhas.map((l) => l.length), 1);
  const mcs: string[] = [];
  for (let k = 0; k < colunas; ) {
    let quantas = 1;
    while (k + quantas < colunas && lado(k + quantas) === lado(k)) quantas++;
    mcs.push(`<m:mc><m:mcPr>${val("count", quantas)}${val("mcJc", lado(k))}</m:mcPr></m:mc>`);
    k += quantas;
  }
  const mr = linhas.map((l, i) => `<m:mr>${Array.from({ length: colunas }, (_, k) => lugar("e", [...(k ? [] : (antes?.(i) ?? [])), ...lista(l[k] ?? [], j)], j)).join("")}</m:mr>`);
  return { x: `<m:m>${pr("m", `${val("plcHide", 1)}<m:mcs>${mcs.join("")}</m:mcs>`, j)}${mr.join("")}</m:m>` };
}

function matriz(no: Extract<No, { tipo: "matriz" }>, jeito: Jeito): Item[] {
  const j = dentroDe(jeito, { tamanho: jeito.tamanho >= 2 ? jeito.tamanho : 1, doWord: jeito.doWord >= 2 ? jeito.doWord : 1 });
  const colunas = Math.max(...no.linhas.map((l) => l.length), 1);
  const tracos = no.tracos ?? [];
  const filetes = no.filetes ?? [];
  let [abre, fecha] = no.borda;
  if (tracos.includes(0)) abre ||= "|";
  if (tracos.some((t) => t >= colunas)) fecha ||= "|";
  const lado = (k: number): Lado => ({ l: "left", r: "right", c: "center" })[no.colunas?.[k] ?? "c"] as Lado;
  if (filetes.some((f) => f > 0 && f < no.linhas.length)) jeito.mudou.add("sem a linha horizontal da matriz, que o Word não tem");
  // O traço no meio (a matriz aumentada): duas matrizes, com o traço do parêntese entre elas. A altura de cada linha é a mesma nas duas.
  const cortes = [0, ...[...new Set(tracos.filter((t) => t > 0 && t < colunas))].sort((a, b) => a - b), colunas];
  const partes = cortes.slice(1).map((ate, k) => {
    const de = cortes[k];
    const haste = (i: number): Item[] => {
      if (cortes.length < 3) return [];
      const fora = no.linhas[i].filter((c, n) => (n < de || n >= ate) && c.some((x) => x.tipo !== "letra" && x.tipo !== "numero" && x.tipo !== "sinal"));
      return fora.length ? [{ x: `<m:phant>${pr("phant", val("show", 0) + val("zeroWid", 1), j)}${lugar("e", fora.flatMap((c) => lista(c, j)), j)}</m:phant>` }] : [];
    };
    return [tabela(no.linhas.map((l) => l.slice(de, ate)), j, (n) => lado(n + de), haste)];
  });
  let itens = abre || fecha || partes.length > 1 ? [cerca(abre, fecha, partes, jeito, { meio: partes.length > 1 ? "|" : "" })] : partes[0];
  for (const [onde, pos] of [[0, "top"], [no.linhas.length, "bot"]] as const)
    if (filetes.includes(onde)) itens = [{ x: `<m:bar>${pr("bar", val("pos", pos), jeito)}${lugar("e", itens, jeito)}</m:bar>` }];
  return itens;
}

export interface OpcoesDaEquacao {
  /** Em linha própria: as frações e as somas saem grandes. */
  propria?: boolean;
  /** O tamanho da letra, em meios pontos, quando não é o do parágrafo. */
  letra?: number;
  /** A linha não se parte dentro dela (R27o-1). */
  inteira?: boolean;
}

export interface EquacaoDoWord {
  /** O XML, sem os nomes de espaço: o documento já os declara. */
  xml: string;
  /** O que saiu diferente do que a fórmula diz ("sem a linha horizontal…"). Quase sempre vazio. */
  mudou: string[];
}

const inicio = (o: OpcoesDaEquacao): Jeito => ({ tamanho: o.propria ? 0 : 1, doWord: o.propria ? 0 : 1, ...(o.letra ? { letra: o.letra } : {}), mudou: new Set() });

/** A fórmula inteira: `<m:oMath>…</m:oMath>`. */
export function equacaoDoWord(formula: FormulaLida, opcoes: OpcoesDaEquacao = {}): EquacaoDoWord {
  const j = inicio(opcoes);
  const nos = nosDaFormula(formula);
  const itens = lista(opcoes.inteira ? [{ tipo: "junto", dentro: nos }] : nos, j);
  return { xml: `<m:oMath>${escrito(itens.length ? itens : [{ r: "i", t: NADA }], j)}</m:oMath>`, mudou: [...j.mudou] };
}

/**
 * Uma célula de uma linha da conta que sai numa tabela, com um número em cada linha. O "=" que começa a célula leva um espaço de
 * largura zero antes: sem nada do lado, o Word não o afastaria.
 */
export function celulaDoWord(nos: readonly No[], coluna: number, alinhada: boolean, opcoes: OpcoesDaEquacao = {}): EquacaoDoWord {
  const j = inicio({ ...opcoes, propria: true });
  const itens = lista(nos, j);
  const ponta: Item = { r: "i", t: NADA };
  const todos = !itens.length ? [ponta] : !alinhada ? itens : coluna % 2 ? [ponta, ...itens] : [...itens, ponta];
  return { xml: `<m:oMath>${escrito(todos, j)}</m:oMath>`, mudou: [...j.mudou] };
}
