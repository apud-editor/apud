import { LATIN_MODERN_DE_12, LATIN_MODERN_SANS } from "../forma/letras";
import type { Papel } from "./catalogo";
import { letraMatematica } from "./letras-matematicas";
import type { FormulaLida, Indices, No, PedacoDoTexto } from "./ler";

// Da árvore da fórmula para o código do Typst (R27a-1).
//
// Nada do que a pessoa escreve chega ao Typst sem proteção: cada sinal sai pelo número dele no Unicode (`\u{1d465}`), e cada
// palavra, dentro de aspas, com as aspas e as barras dela protegidas. O resto do código é todo nosso.
//
// O espaço entre os sinais é o do LaTeX. O Typst tem a mesma ideia (cada sinal tem um papel, e o espaço vem do encontro de
// dois), mas difere em alguns encontros: a fração ao lado do parêntese que cresce, a barra do módulo, o menos no começo.
// Onde os dois discordam, o espaço sai escrito.

/** O papel na conta, com os nomes do TeX. "inteiro" é o que está entre `\left` e `\right`, e as reticências. */
type Classe = "ord" | "op" | "bin" | "rel" | "abre" | "fecha" | "pontua" | "inteiro";
/** Os papéis do Typst. */
type ClasseDoTypst = "normal" | "large" | "binary" | "relation" | "opening" | "closing" | "punctuation";

/** O tamanho em que a parte sai: linha própria, frase, índice e índice do índice. */
type Tamanho = 0 | 1 | 2 | 3;
const FUNCAO_DO_TAMANHO = ["display", "inline", "script", "sscript"] as const;
const menor = (t: Tamanho): Tamanho => (t < 2 ? 2 : 3);
const daFracao = (t: Tamanho): Tamanho => (t === 0 ? 1 : menor(t));

interface Jeito {
  tamanho: Tamanho;
  /** O título pode sair em maiúsculas: aqui cada letra vai sozinha, porque as palavras o Typst mudaria. */
  titulo: boolean;
}

/** Uma peça pronta: o código, os papéis das duas pontas no TeX, e o que o Typst acha das duas. */
interface Atomo {
  codigo: string;
  esq: Classe;
  dir: Classe;
  typst: ClasseDoTypst;
}
/** Um espaço pedido pela pessoa, em `em` e em pontos. */
interface Vao {
  em: number;
  pt: number;
}

const DO_PAPEL: Record<Papel, [Classe, ClasseDoTypst]> = {
  letra: ["ord", "normal"],
  grande: ["op", "large"],
  conta: ["bin", "binary"],
  relacao: ["rel", "relation"],
  abre: ["abre", "opening"],
  fecha: ["fecha", "closing"],
  pontuacao: ["pontua", "punctuation"],
  reticencias: ["inteiro", "normal"],
};

/** O espaço entre dois papéis no TeX (tabela do capítulo 18 do TeXbook), em dezoito avos de `em`. O negativo some nos índices. */
const ESPACO: Record<Classe, Partial<Record<Classe, number>>> = {
  ord: { op: 3, bin: -4, rel: -5, inteiro: -3 },
  op: { ord: 3, op: 3, rel: -5, inteiro: -3 },
  bin: { ord: -4, op: -4, abre: -4, inteiro: -4 },
  rel: { ord: -5, op: -5, abre: -5, inteiro: -5 },
  abre: {},
  fecha: { op: 3, bin: -4, rel: -5, inteiro: -3 },
  pontua: { ord: -3, op: -3, rel: -3, abre: -3, fecha: -3, pontua: -3, inteiro: -3 },
  inteiro: { ord: -3, op: 3, bin: -4, rel: -5, abre: -3, pontua: -3, inteiro: -3 },
};
function espacoDoTex(a: Classe, b: Classe, indice: boolean): number {
  const e = ESPACO[a][b] ?? 0;
  return e < 0 ? (indice ? 0 : -e) : e;
}

/** O que o Typst põe sozinho entre os dois, na mesma medida. */
function espacoDoTypst(a: ClasseDoTypst, b: ClasseDoTypst, indice: boolean): number {
  if (b === "punctuation") return 0;
  if (a === "punctuation") return indice ? 0 : 3;
  if (a === "opening" || b === "closing") return 0;
  if (a === "relation" && b === "relation") return 0;
  if (a === "relation" || b === "relation") return indice ? 0 : 5;
  if (a === "binary" || b === "binary") return indice ? 0 : 4;
  if (a === "large") return b === "opening" ? 0 : 3;
  return b === "large" ? 3 : 0;
}

/** Um sinal, pelo número dele. O pedaço de um sinal partido ao meio, que não é letra nenhuma, vira o sinal de "não se lê". */
const sinal = (s: string): string => [...s].map((c) => `\\u{${(/\p{Cs}/u.test(c) ? 0xfffd : (c.codePointAt(0) as number)).toString(16)}}`).join("");
/** Uma palavra entre aspas: só as aspas, a barra e os sinais de controle precisam de proteção. */
const aspas = (s: string): string => `"${s.replace(/["\\]/g, "\\$&").replace(/\p{Cc}/gu, " ")}"`;
const numeroDe = (n: number): string => String(Math.round(n * 1e4) / 1e4);
const espaco = (em: number, pt = 0): string => `#h(${pt ? `${numeroDe(em)}em + ${numeroDe(pt)}pt` : `${numeroDe(em)}em`})`;
const comClasse = (classe: ClasseDoTypst, codigo: string): string => `class("${classe}", ${codigo})`;

const atomo = (codigo: string, classe: Classe, typst: ClasseDoTypst): Atomo => ({ codigo, esq: classe, dir: classe, typst });
/** Uma peça feita de várias: o Typst a vê como uma letra só. */
const composto = (codigo: string, classe: Classe = "ord"): Atomo => atomo(comClasse("normal", codigo), classe, "normal");

/** Uma palavra em letra reta. No título, letra por letra. */
function palavra(texto: string, jeito: Jeito): string {
  if (!jeito.titulo) return aspas(texto);
  return [...texto].map((c) => (/\s/.test(c) ? espaco(0.25) : `upright(${sinal(c)})`)).join("");
}

/** A barra que abre, a que fecha e a que fica no meio: pela vizinhança e pelas que já abriram no mesmo parêntese. */
export function papeisDasBarras(nos: readonly No[]): Map<No, "abre" | "fecha"> {
  const papeis = new Map<No, "abre" | "fecha">();
  const ehBarra = (n: No | undefined): n is Extract<No, { tipo: "sinal" }> => n?.tipo === "sinal" && n.papel === "letra";
  const base = (n: No): No | undefined => (n.tipo === "indices" ? n.base : n);
  const ehExclamacao = (n: No | undefined): boolean => n?.tipo === "sinal" && n.sinal === "!";
  /** Uma lista por parêntese aberto: as barras abertas ali. */
  const niveis: { abertas: string[] }[] = [{ abertas: [] }];
  // Quantas barras ainda vêm no mesmo nível: a que está só, entre duas letras, não é módulo ("P(A|B)").
  const faltam = new Map<No, number>();
  const pilha: No[][] = [[]];
  const papelDe = (n: No | undefined): string | undefined => (n?.tipo === "sinal" ? n.papel : n?.tipo === "delimitador" ? n.lado : undefined);
  for (const no of nos) {
    const b = base(no);
    if (ehBarra(b)) pilha[pilha.length - 1].push(b);
    else if (papelDe(b) === "abre") pilha.push([]);
    else if (papelDe(b) === "fecha" && !ehExclamacao(b) && pilha.length > 1) (pilha.pop() as No[]).forEach((n, i, l) => faltam.set(n, l.length - 1 - i));
  }
  for (const nivel of pilha) nivel.forEach((n, i, l) => faltam.set(n, l.length - 1 - i));
  let antes: No | undefined;
  for (const [k, no] of nos.entries()) {
    const b = base(no);
    const nivel = niveis[niveis.length - 1];
    if (ehBarra(b)) {
      const papelAntes = antes && (papeis.get(antes) ?? papelDe(antes));
      const depoisDeLetra = !!antes && !(papelAntes === "abre" || papelAntes === "conta" || papelAntes === "relacao" || papelAntes === "pontuacao" || papelAntes === "grande");
      const aberta = nivel.abertas.lastIndexOf(b.sinal);
      if (!depoisDeLetra) {
        papeis.set(b, "abre");
        nivel.abertas.push(b.sinal);
      } else if (aberta >= 0) {
        papeis.set(b, "fecha");
        nivel.abertas.splice(aberta, 1);
      } else if ((faltam.get(b) ?? 0) > 0 && no === b) {
        // Depois de uma letra, a barra abre outro módulo ("2|x|"), a não ser que venha uma conta em seguida ("|a|b|+").
        const papelDepois = papelDe(base(nos.slice(k + 1).find((n) => n.tipo !== "espaco" && n.tipo !== "espacoMedido") ?? { tipo: "sinal", sinal: ")", papel: "fecha" }));
        if (papelDepois && papelDepois !== "abre" && papelDepois !== "letra" && papelDepois !== "grande") papeis.set(b, "fecha");
        else {
          papeis.set(b, "abre");
          nivel.abertas.push(b.sinal);
        }
      }
    } else if (papelDe(b) === "abre") niveis.push({ abertas: [] });
    else if (papelDe(b) === "fecha" && !ehExclamacao(b) && niveis.length > 1) niveis.pop();
    if (no.tipo !== "espaco" && no.tipo !== "espacoMedido" && no.tipo !== "tamanho") antes = b ?? no;
  }
  return papeis;
}

/** Uma lista de peças. `antes` e `depois`: o que há fora dela, para o "=" que começa ou acaba uma célula. */
function lista(nos: readonly No[], jeito: Jeito, vizinhos: { antes?: Classe; depois?: Classe } = {}): Atomo & { vazia: boolean } {
  const barras = papeisDasBarras(nos);
  const pecas: (Atomo | Vao)[] = [];
  let i = 0;
  for (; i < nos.length; i++) {
    const no = nos[i];
    if (no.tipo === "espaco") pecas.push({ em: no.em, pt: 0 });
    else if (no.tipo === "espacoMedido") pecas.push({ em: 0, pt: no.pt });
    else if (no.tipo === "tamanho") {
      // Vale até o fim do grupo: o resto vai para dentro do tamanho novo.
      const tamanho: Tamanho = no.como === "grande" ? 0 : no.como === "linha" ? 1 : no.como === "indice" ? 2 : 3;
      const resto = lista(nos.slice(i + 1), { ...jeito, tamanho });
      if (!resto.vazia) pecas.push({ codigo: comClasse("normal", `${FUNCAO_DO_TAMANHO[tamanho]}(${resto.codigo})`), esq: resto.esq, dir: resto.dir, typst: "normal" });
      break;
    } else if (retaSolta(no)) {
      // As letras retas seguidas (`\mathrm{eV}`) formam uma palavra.
      let j = i;
      let texto = "";
      while (j < nos.length && retaSolta(nos[j])) texto += conteudoReto(nos[j++]);
      i = j - 1;
      pecas.push(atomo(palavra(texto, jeito), "ord", "normal"));
    } else pecas.push(peca(no, jeito, barras));
  }
  // O "+" sem nada para somar de um dos lados não é conta: "-x", "(+1)".
  const ehVao = (p: Atomo | Vao): p is Vao => "pt" in p;
  const atomos = pecas.filter((p): p is Atomo => !ehVao(p));
  atomos.forEach((a, k) => {
    if (a.esq !== "bin") return;
    const antes = k ? atomos[k - 1].dir : (vizinhos.antes ?? "abre");
    const depois = k + 1 < atomos.length ? atomos[k + 1].esq : (vizinhos.depois ?? "fecha");
    if (["bin", "op", "rel", "abre", "pontua"].includes(antes) || ["rel", "fecha", "pontua"].includes(depois)) {
      a.codigo = comClasse("normal", a.codigo);
      a.esq = a.dir = "ord";
      a.typst = "normal";
    }
  });
  const indice = jeito.tamanho >= 2;
  let codigo = "";
  let ultimo: Atomo | null = null;
  let vao: Vao | null = null;
  /** O espaço até a peça seguinte. O escrito desliga o do Typst, e por isso leva os dois. */
  const separar = (a: Classe | undefined, b: Classe | undefined, doTypst: number) => {
    const certo = a && b ? espacoDoTex(a, b, indice) : 0;
    if (vao) codigo += espaco(vao.em + certo / 18, vao.pt);
    else if (certo !== doTypst) codigo += espaco(certo / 18);
    vao = null;
  };
  for (const p of pecas) {
    if (ehVao(p)) {
      vao = vao ? { em: (vao as Vao).em + p.em, pt: (vao as Vao).pt + p.pt } : { ...p };
      continue;
    }
    if (ultimo) separar(ultimo.dir, p.esq, espacoDoTypst(ultimo.typst, p.typst, indice));
    else separar(vizinhos.antes, p.esq, 0);
    codigo += p.codigo;
    ultimo = p;
  }
  if (ultimo) separar((ultimo as Atomo).dir, vizinhos.depois, 0);
  else if (vao) codigo += espaco((vao as Vao).em, (vao as Vao).pt);
  return {
    codigo: codigo || '""',
    vazia: !codigo,
    esq: atomos[0]?.esq ?? "ord",
    dir: atomos[atomos.length - 1]?.dir ?? "ord",
    typst: atomos.length === 1 && pecas.length === 1 ? atomos[0].typst : "normal",
  };
}

const retaSolta = (no: No): boolean => (no.tipo === "letra" || no.tipo === "numero") && no.alfabeto === "reto" && !(no.tipo === "letra" && no.sinal && no.letra !== "-") && !(no.tipo === "letra" && /[^\p{L}-]/u.test(no.letra));
const conteudoReto = (no: No): string => (no.tipo === "letra" ? no.letra : no.tipo === "numero" ? no.numero : "");

/** A linha pode acabar depois de um sinal de conta ou de igualdade. */
export const temOndeQuebrar = (nos: readonly No[]): boolean => nos.some((n) => n.tipo === "sinal" && (n.papel === "conta" || n.papel === "relacao"));

/** O código de uma lista, para ficar dentro de outra peça. */
const dentro = (nos: readonly No[], jeito: Jeito): string => lista(nos, jeito).codigo;
const noTamanho = (tamanho: Tamanho, codigo: string): string => `${FUNCAO_DO_TAMANHO[tamanho]}(${codigo})`;

function peca(no: No, jeito: Jeito, barras: Map<No, "abre" | "fecha">): Atomo {
  switch (no.tipo) {
    case "letra": {
      const s = sinal(letraMatematica(no.letra, no.alfabeto));
      if (no.sinal) return atomo(comClasse("normal", s), "ord", "normal");
      return atomo(no.alfabeto === "reto" ? `upright(${s})` : s, "ord", "normal");
    }
    case "numero":
      return atomo(aspas([...no.numero].map((c) => letraMatematica(c, no.alfabeto)).join("")), "ord", "normal");
    case "sinal": {
      const papel = barras.get(no) ?? no.papel;
      const [classe, typst] = DO_PAPEL[papel];
      if (no.sinal.length > 2) return atomo(comClasse(typst, palavra(no.sinal, jeito)), classe, typst);
      let codigo = papel === "grande" ? sinal(no.sinal) : comClasse(typst, sinal(no.sinal));
      if (no.forcado) codigo = `limits(${codigo})`;
      else if (no.semLimites) codigo = `scripts(${codigo})`;
      // Para quem vem antes, a barra que abre é uma letra, como no LaTeX: "∫ |x|" tem o espaço que "∫(" não tem.
      return { ...atomo(codigo, classe, typst), ...(barras.get(no) === "abre" ? { esq: "ord" as const } : {}) };
    }
    case "funcao": {
      const so = no.nome.every((n) => (n.tipo === "letra" && (!n.sinal || n.letra === "-") && n.alfabeto === "reto") || (n.tipo === "numero" && n.alfabeto === "reto"));
      const nome = so ? palavra(no.nome.map(conteudoReto).join(""), jeito) : dentro(no.nome, jeito);
      const op = `op(${nome}, limits: #${no.limites})`;
      return atomo(no.forcado ? `limits(${op})` : op, "op", "large");
    }
    case "grupo": {
      const l = lista(no.nos, jeito);
      if (l.typst === "normal" && no.nos.length === 1 && no.nos[0].tipo !== "tamanho") return { ...l, esq: "ord", dir: "ord" };
      return composto(l.codigo);
    }
    case "texto":
      return composto(no.pedacos.map((p) => pedaco(p, jeito)).join("") || '""');
    case "indices":
      return comIndices(no, jeito, barras);
    case "fracao": {
      const tamanho: Tamanho = no.tamanho === "grande" ? 0 : no.tamanho === "pequeno" ? 1 : jeito.tamanho;
      const j = { ...jeito, tamanho: daFracao(tamanho) };
      const codigo = `${no.combinacao ? "binom" : "frac"}(${dentro(no.cima, j)}, ${dentro(no.baixo, j)})`;
      return composto(no.tamanho ? noTamanho(tamanho, codigo) : codigo);
    }
    case "raiz":
      return composto(no.grau ? `root(${dentro(no.grau, { ...jeito, tamanho: 3 })}, ${dentro(no.dentro, jeito)})` : `sqrt(${dentro(no.dentro, jeito)})`);
    case "acento":
      // O pingo do "i" fica, como no LaTeX: quem não o quer escreve \imath.
      return composto(`accent(${dentro(no.dentro, jeito)}, ${sinal(no.sinal)}, dotless: #false${no.largo ? tamanhoDoLargo(no) : ", size: #0pt"})`);
    case "traco":
      return composto(`${no.onde === "cima" ? "overline" : "underline"}(${dentro(no.dentro, jeito)})`);
    case "chave":
      return composto(chave(no, [], jeito), "op");
    case "seta": {
      const j = { ...jeito, tamanho: menor(jeito.tamanho) };
      const partes = [no.cima.length ? `, t: ${dentro(no.cima, j)}` : "", no.baixo.length ? `, b: ${dentro(no.baixo, j)}` : ""].join("");
      return atomo(comClasse("relation", `attach(limits(stretch(${sinal(no.sinal)}, size: #(100% + 1.2em)))${partes})`), "rel", "relation");
    }
    case "esquerda": {
      const j = { ...jeito, tamanho: menor(jeito.tamanho) };
      const base = peca(no.base, jeito, barras);
      return { ...base, codigo: `attach(${base.codigo}${no.sobe ? `, tl: ${dentro(no.sobe, j)}` : ""}${no.desce ? `, bl: ${dentro(no.desce, j)}` : ""})` };
    }
    case "ligacao":
      return atomo(comClasse("normal", sinal(no.sinal)), "ord", "normal");
    case "junto": {
      const l = lista(no.dentro, jeito);
      // Na frase, a linha se quebra depois do "×": a medida com ele vai numa caixa. A outra não tem onde quebrar.
      if (jeito.tamanho === 1 && temOndeQuebrar(no.dentro)) return composto(`#box($${noTamanho(1, l.codigo)}$)`);
      return composto(l.codigo);
    }
    case "empilhar": {
      const base = lista(no.base, jeito);
      const [classe, typst] = no.base.length === 1 ? [base.esq, base.typst] : (["ord", "normal"] as const);
      const nota = dentro(no.nota, { ...jeito, tamanho: menor(jeito.tamanho) });
      return atomo(comClasse(typst, `attach(limits(${base.codigo}), ${no.onde === "cima" ? "t" : "b"}: ${nota})`), classe, typst);
    }
    case "linhasDoLimite":
      return composto(`mat(delim: #none, row-gap: #0.2em, ${no.linhas.map((l) => noTamanho(jeito.tamanho, dentro(l, jeito))).join("; ")})`);
    case "riscar":
      return composto(`cancel(${dentro(no.dentro, jeito)}${no.como === "desce" ? ", inverted: #true" : no.como === "xis" ? ", cross: #true" : ""})`);
    case "caixa":
      return composto(`#apud-formula-caixa($${noTamanho(jeito.tamanho, dentro(no.dentro, jeito))}$)`);
    case "esconder": {
      const conteudo = noTamanho(jeito.tamanho, dentro(no.dentro, jeito));
      if (no.largura && no.altura) return composto(`#hide($${conteudo}$)`);
      return composto(`#box(${no.largura ? "height" : "width"}: 0pt, hide($${conteudo}$))`);
    }
    case "papel": {
      const [classe, typst] = DO_PAPEL[no.papel];
      const codigo = dentro(no.dentro, jeito);
      if (no.papel === "grande") return atomo(`op(${codigo}, limits: #${!no.semLimites})`, classe, typst);
      return atomo(comClasse(typst, codigo), classe, typst);
    }
    case "negar": {
      const base = lista([no.dentro], jeito);
      return atomo(comClasse(base.typst, `cancel(${base.codigo})`), base.esq, base.typst);
    }
    case "cerca": {
      const ponta = (s: string, classe: ClasseDoTypst) => (s ? comClasse(classe, sinal(s)) : "#h(0pt)");
      const miolo = no.partes.map((p, k) => (k ? `mid(${comClasse("normal", sinal(no.meios[k - 1]))})` : "") + dentro(p, jeito)).join("");
      return composto(`lr(${ponta(no.abre, "opening")}${miolo}${ponta(no.fecha, "closing")})`, "inteiro");
    }
    case "delimitador": {
      const [classe, typst] = DO_PAPEL[no.lado];
      return atomo(comClasse(typst, `stretch(${sinal(no.sinal)}, size: #${no.em}em)`), classe, typst);
    }
    case "matriz":
      return matriz(no, jeito);
    case "casos": {
      const tamanho: Tamanho = no.grande ? 0 : 1;
      const linhas = tabela(no.linhas, { ...jeito, tamanho }, { altura: 0.91, fundo: 0.33 });
      return composto(`mat(delim: #${no.lado === "abre" ? '("{", none)' : '(none, "}")'}, align: #left, column-gap: #1em, row-gap: #0.25em, ${linhas})`, "inteiro");
    }
    case "contas":
      return composto(`mat(delim: #none, column-gap: #0pt, row-gap: #0.3em, ${contas(no.linhas, no.alinhada, jeito)})`);
    case "modulo": {
      const antes = espaco(jeito.tamanho === 0 ? 1 : 8 / 18);
      const mod = `${palavra("mod", jeito)}${espaco(6 / 18)}${dentro(no.dentro, jeito)}`;
      return composto(antes + (no.comParenteses ? `${sinal("(")}${mod}${sinal(")")}` : mod));
    }
    case "espaco":
      return composto(espaco(no.em));
    case "espacoMedido":
      return composto(espaco(0, no.pt));
    case "tamanho":
      return composto('""');
  }
}

/** Um pedaço de `\text{…}`, na letra do trabalho; no título, na letra da matemática (ver `Jeito`). */
function pedaco(p: PedacoDoTexto, jeito: Jeito): string {
  if ("espaco" in p) return espaco(p.espaco);
  if ("formula" in p) return noTamanho(jeito.tamanho === 0 ? 1 : jeito.tamanho, dentro(p.formula, { ...jeito, tamanho: jeito.tamanho === 0 ? 1 : jeito.tamanho }));
  if (jeito.titulo) {
    const alfabeto = p.letra ? p.letra : p.negrito && p.italico ? "negritoItalico" : p.negrito ? "negrito" : p.italico ? "italico" : "reto";
    return [...p.texto].map((c) => (/\s/.test(c) ? espaco(0.25) : alfabeto === "reto" ? `upright(${sinal(c)})` : sinal(letraMatematica(c, alfabeto)))).join("");
  }
  const jeitos = [p.negrito ? ", negrito: true" : "", p.italico ? ", italico: true" : "", p.letra ? `, letra: "${p.letra}"` : ""].join("");
  return `#apud-formula-texto(${aspas(p.texto)}${jeitos})`;
}

/** `\underbrace{…}_{…}`: o que está do lado da chave é a nota dela. */
function chave(no: Extract<No, { tipo: "chave" }>, nota: readonly No[], jeito: Jeito): string {
  const funcao = { "⏞": "overbrace", "⏟": "underbrace", "⎴": "overbracket", "⎵": "underbracket" }[no.sinal] as string;
  return `${funcao}(${dentro(no.dentro, jeito)}${nota.length ? `, ${dentro(nota, { ...jeito, tamanho: menor(jeito.tamanho) })}` : ""})`;
}

function comIndices(no: Indices, jeito: Jeito, barras: Map<No, "abre" | "fecha">): Atomo {
  const j = { ...jeito, tamanho: menor(jeito.tamanho) };
  let { sobe, desce } = no;
  let base: Atomo;
  if (no.base?.tipo === "chave") {
    const nota = no.base.onde === "cima" ? sobe : desce;
    base = composto(chave(no.base, nota ?? [], jeito), "op");
    if (no.base.onde === "cima") sobe = undefined;
    else desce = undefined;
  } else base = no.base ? peca(no.base, jeito, barras) : atomo('""', "ord", "normal");
  const cima = (no.linhas ? `primes(#${no.linhas})` : "") + (sobe ? dentro(sobe, j) : "");
  const partes = [cima ? `, t: ${cima}` : "", desce ? `, b: ${dentro(desce, j)}` : ""].join("");
  if (!partes) return base;
  // O que sobra do outro lado da chave também fica em cima ou embaixo dela, e não ao lado.
  return { ...base, codigo: `attach(${no.base?.tipo === "chave" ? `limits(${base.codigo})` : base.codigo}${partes})` };
}

/** A altura de uma linha, para as de letras baixas não ficarem coladas (o `\strut` do LaTeX). */
interface Escora {
  altura: number;
  fundo: number;
}
const escora = (e: Escora): string => `#box(width: 0pt, height: ${numeroDe(e.altura + e.fundo)}em, baseline: ${e.fundo}em)`;

function tabela(linhas: readonly No[][][], jeito: Jeito, e: Escora, lados?: readonly ("l" | "c" | "r")[], beirada = { esq: false, dir: false }): string {
  const colunas = Math.max(...linhas.map((l) => l.length), 1);
  return linhas
    .map((l) =>
      Array.from({ length: colunas }, (_, k) => {
        const folga = (sim: boolean) => (sim ? espaco(0.4) : "");
        const celula = folga(beirada.esq && !k) + noTamanho(jeito.tamanho, dentro(l[k] ?? [], jeito) + (k ? "" : escora(e))) + folga(beirada.dir && k === colunas - 1);
        const lado = lados?.[k] ?? "c";
        return lado === "l" ? `&${celula}` : lado === "r" ? `${celula}&` : celula;
      }).join(", "),
    )
    // Com um espaço antes: encostado num `#h(…)`, o ponto e vírgula só acabaria o comando, e a linha não quebraria.
    .join(" ; ");
}

function matriz(no: Extract<No, { tipo: "matriz" }>, jeito: Jeito): Atomo {
  const tamanho: Tamanho = no.pequena ? 2 : jeito.tamanho >= 2 ? jeito.tamanho : 1;
  const total = no.linhas.length;
  const colunas = Math.max(...no.linhas.map((l) => l.length), 1);
  const tracos = no.tracos ?? [];
  const filetes = no.filetes ?? [];
  // O traço da beirada é a borda; o do meio, o da matriz aumentada.
  let [abre, fecha] = no.borda;
  if (tracos.includes(0)) abre ||= "|";
  if (tracos.some((t) => t >= colunas)) fecha ||= "|";
  const meio = [...new Set(tracos.filter((t) => t > 0 && t < colunas))];
  const entre = [...new Set(filetes.filter((f) => f > 0 && f < total))];
  const aumento = [entre.length ? `hline: (${entre.join(", ")},)` : "", meio.length ? `vline: (${meio.join(", ")},)` : ""].filter(Boolean).join(", ");
  const ponta = (s: string) => (s ? aspas(s) : "none");
  const delim = abre || fecha ? `(${ponta(abre)}, ${ponta(fecha)})` : "none";
  const corpo = tabela(no.linhas, { ...jeito, tamanho }, no.pequena ? { altura: 0.7, fundo: 0.2 } : { altura: 0.76, fundo: 0.3 }, no.colunas, { esq: tracos.includes(0), dir: tracos.some((t) => t >= colunas) });
  let codigo = `mat(delim: #${delim}, column-gap: #${no.pequena ? "0.5em" : "1em"}, row-gap: #0.2em${aumento ? `, augment: #(${aumento}, stroke: 0.4pt)` : ""}, ${corpo})`;
  if (filetes.includes(0)) codigo = `overline(${codigo})`;
  if (filetes.includes(total)) codigo = `underline(${codigo})`;
  return composto(codigo, no.borda[0] ? "inteiro" : "ord");
}

/** As linhas de `aligned` dentro de outra coisa: a coluna à direita encosta na seguinte, e o "=" fica alinhado. */
function contas(linhas: readonly No[][][], alinhada: boolean, jeito: Jeito): string {
  const j: Jeito = { ...jeito, tamanho: jeito.tamanho === 1 ? 0 : jeito.tamanho };
  const colunas = Math.max(...linhas.map((l) => l.length), 1);
  return linhas
    .map((l) =>
      Array.from({ length: colunas }, (_, k) => {
        const celula = noTamanho(j.tamanho, codigoDaCelula(l[k] ?? [], k, alinhada, j) + (k ? "" : escora({ altura: 0.84, fundo: 0.36 })));
        return !alinhada ? celula : k % 2 ? `&${celula}` : `${k ? espaco(2) : ""}${celula}&`;
      }).join(", "),
    )
    .join("; ");
}

/** Uma célula de uma conta alinhada: o "=" da ponta leva o espaço de quem tem vizinho. */
function codigoDaCelula(nos: readonly No[], coluna: number, alinhada: boolean, jeito: Jeito): string {
  if (!alinhada || !nos.length) return dentro(nos, jeito);
  return lista(nos, jeito, coluna % 2 ? { antes: "ord" } : { depois: "ord" }).codigo;
}

/** Os nós da fórmula inteira: as várias linhas, dentro da frase, viram um bloco delas. */
export function nosDaFormula(formula: FormulaLida): No[] {
  const { linhas } = formula;
  return linhas.length === 1 && linhas[0].celulas.length === 1 ? linhas[0].celulas[0] : [{ tipo: "contas", alinhada: formula.alinhada, linhas: linhas.map((l) => l.celulas) }];
}

/** A fórmula na frase, sem os cifrões. */
export function formulaNaFrase(formula: FormulaLida, titulo = false): string {
  return dentro(nosDaFormula(formula), { tamanho: 1, titulo });
}

/** Se a fórmula pode ser mais alta que a linha de texto. As de letras, sinais e índices nunca são, e não precisam ser medidas. */
function alta(no: No): boolean {
  switch (no.tipo) {
    case "letra":
    case "numero":
    case "espaco":
    case "espacoMedido":
      return false;
    case "texto":
      return no.pedacos.some((p) => "formula" in p && p.formula.some(alta));
    case "sinal":
      return no.papel === "grande";
    case "funcao":
      return !!no.forcado || no.nome.some(alta);
    case "grupo":
      return no.nos.some(alta);
    case "acento":
      return no.dentro.some(alta);
    case "ligacao":
      return false;
    case "junto":
      return no.dentro.some(alta);
    case "esquerda":
      return alta(no.base) || [...(no.sobe ?? []), ...(no.desce ?? [])].some((n) => n.tipo === "indices" || alta(n));
    case "indices":
      return (!!no.base && alta(no.base)) || [...(no.sobe ?? []), ...(no.desce ?? [])].some((n) => n.tipo === "indices" || alta(n));
    default:
      return true;
  }
}
export const formulaAlta = (formula: FormulaLida): boolean => nosDaFormula(formula).some(alta);
/**
 * O til e o chapéu largos em cima de uma letra só (R27o-3). O Typst procura o maior desenho que não passa da letra, e numa letra de
 * largura comum não há nenhum: saía o til comum. O LaTeX põe sempre, ao menos, o primeiro dos largos. Aqui o desenho se pede pela
 * medida que leva a ele nas duas letras de matemática (0,95 do tamanho da letra, que num índice já vem menor). O "m", o "M" e o "W" já chegam nele ou passam.
 */
function tamanhoDoLargo({ sinal: acento, dentro: nos }: Extract<No, { tipo: "acento" }>): string {
  const [no] = nos;
  if (nos.length !== 1 || (acento !== "\u0302" && acento !== "\u0303") || (no.tipo !== "letra" && no.tipo !== "numero")) return "";
  const letra = no.tipo === "letra" ? no.letra : no.numero;
  if ([...letra].length !== 1 || /[mMW]/.test(letra)) return "";
  return ", size: #0.95em";
}
/** A ajuda do Typst que desenha a fórmula na frase. */
export const ajudaDaFormulaNaFrase = (formula: FormulaLida): string => (formulaAlta(formula) ? "apud-formula-alta" : "apud-formula");

/** Uma célula de uma linha da equação em linha própria, sem os cifrões. */
export function celulaDaEquacao(nos: readonly No[], coluna: number, alinhada: boolean): string {
  return `display(${codigoDaCelula(nos, coluna, alinhada, { tamanho: 0, titulo: false })})`;
}

/** O código da fórmula que não se entende, para sair como está: em letra de largura fixa, podendo quebrar a linha entre os pedaços. */
export const codigoComoTexto = (codigo: string): string => {
  const pedacos = codigo.replace(/\s+/g, " ").trim().match(/[^\\{}&=+,\s]*[\\{}&=+,\s]?/gu) ?? [];
  return `#apud-formula-codigo(${pedacos.filter(Boolean).map(aspas).join(" + sym.zws + ")})`;
};

/** O mesmo num título, que pode sair todo em maiúsculas: sinal por sinal, para as letras do código não mudarem. */
export const codigoNoTitulo = (codigo: string): string =>
  `$${[...codigo.replace(/\s+/g, " ").trim()].map((c) => (c === " " ? espaco(0.5) : `upright(${sinal(letraMatematica(c, "maquina"))})`)).join("")}$`;

/** A letra de largura fixa: a do código que não se entende e a do `\texttt`. Vem com as de matemática, e só com elas. */
export const LETRA_DE_CODIGO = "Latin Modern Mono";
/** As duas letras de matemática. A outra entra atrás: a Latin Modern Math não tem todas as letras (a caligráfica minúscula, a estrela). */
export const LETRAS_DE_MATEMATICA = ["STIX Two Math", "Latin Modern Math"] as const;

/** O que o código das equações precisa saber do trabalho. */
export interface AjudasDasEquacoes {
  /** A letra do texto, já como código do Typst. */
  fonte: string;
  /** R27o-3: com a Latin Modern, o desenho do texto pequeno (uma fórmula numa nota); o negrito com itálico só existe nele. */
  fontePequena?: string;
  /** A letra de matemática que combina com ela. */
  matematica: (typeof LETRAS_DE_MATEMATICA)[number];
  /** O espaço antes e depois da equação em linha própria. */
  fora: string;
  numeroNaEsquerda: boolean;
  aEsquerda: boolean;
  /** R27o-3: o espaço como no LaTeX. `entre` é o que há entre as caixas de duas linhas do texto. */
  latex?: { entre: string };
}

/** As ajudas da fórmula na frase, que a equação em linha própria também usa. Só entram no trabalho que tem fórmula. */
export function ajudasDaFormula({ fonte, fontePequena, matematica }: Pick<AjudasDasEquacoes, "fonte" | "fontePequena" | "matematica">): string[] {
  const letras = [matematica, ...LETRAS_DE_MATEMATICA.filter((l) => l !== matematica)].map((l) => `"${l}"`).join(", ");
  // A Latin Modern traz a sem serifa dela (R27o-3); com as outras letras, a parecida com a Arial.
  const semSerifa = fontePequena ? LATIN_MODERN_SANS.noTypst : "Liberation Sans";
  const doTexto = fontePequena ? `if text.size < ${LATIN_MODERN_DE_12.aPartirDe}pt or (negrito and italico) { ${fontePequena} } else { ${fonte} }` : `{ ${fonte} }`;
  return [
    // O negrito do título e o itálico da legenda não chegam à fórmula: mudariam o sentido dela.
    `#show math.equation: set text(font: (${letras}), weight: "regular", style: "normal")`,
    `#let apud-formula-texto(corpo, negrito: false, italico: false, letra: none) = ${fontePequena ? "context " : ""}text(font: if letra == "maquina" { "${LETRA_DE_CODIGO}" } else if letra == "semSerifa" { "${semSerifa}" } else ${doTexto}, weight: if negrito { "bold" } else { "regular" }, style: if italico { "italic" } else { "normal" }, corpo)`,
    `#let apud-formula-caixa(corpo) = box(stroke: 0.4pt, inset: 0.3em, text(top-edge: "bounds", bottom-edge: "bounds", corpo))`,
    `#let apud-formula(codigo, corpo) = math.equation(block: false, alt: codigo, corpo.body)`,
    // A alta (uma fração dentro da outra, uma matriz) pode passar da linha sem afastar as vizinhas, como no LaTeX. O Typst deixa
    // que ela tome 70% do vão entre as linhas, e duas, uma embaixo da outra, se encostariam. Aqui ela toma 36%, e as duas juntas
    // cabem nele: uma haste invisível ao lado dela, com a altura e o fundo que ela pode ter a mais, segura a linha.
    `#let apud-formula-alta(codigo, corpo) = context {
  let vao = par.leading.to-absolute() * 0.36
  let poste = 20em.to-absolute()
  let altura(antes) = measure({ set par(leading: 0pt); antes; math.equation(block: false, corpo.body) }).height
  let fundo = altura(box(width: 0pt, height: poste)) - poste
  let cima = calc.max(0pt, altura(none) - fundo - vao)
  let baixo = calc.max(0pt, fundo - vao)
  box(width: 0pt, height: cima + baixo, baseline: baixo)
  sym.wj
  apud-formula(codigo, corpo)
}`,
    `#let apud-formula-codigo(codigo) = text(font: "${LETRA_DE_CODIGO}", weight: "regular", style: "normal", hyphenate: false, codigo)`,
  ];
}

/** A fórmula que a linha poderia partir: a que tem um sinal de conta ou de igualdade, ou um espaço pedido. */
export const parteNaLinha = (formula: FormulaLida): boolean => {
  const nos = nosDaFormula(formula);
  return temOndeQuebrar(nos) || nos.some((n) => n.tipo === "espaco" || n.tipo === "espacoMedido");
};

export const AJUDA_DA_FORMULA_INTEIRA = "apud-formula-inteira";
/** A fórmula que não se parte (R27o-1): a que não cabe numa linha, de `largura` cm, continua se partindo onde pode. */
export const ajudaDaFormulaInteira = (largura: number): string =>
  `#let ${AJUDA_DA_FORMULA_INTEIRA}(formula) = context if measure(formula).width <= ${largura}cm { box(formula) } else { formula }`;

/** Até quantas linhas a equação não se divide entre duas páginas. */
export const LINHAS_INTEIRAS = 4;

/**
 * A equação em linha própria. Cada linha dela é uma linha de texto que não se parte, com as células no lugar que o alinhamento
 * pede; entre duas linhas, a página pode acabar.
 *
 * - Até quatro linhas, a equação vai inteira para a página seguinte. Nas maiores, ficam pelo menos duas linhas de cada lado
 *   (R27a-2). É a linha que segura a seguinte (`sticky`), e não o bloco inteiro: a mais alta que a página continua se dividindo.
 * - A equação fica no centro da largura toda, como no LaTeX. Se o número encostaria nela, ela anda para o lado; se nem assim os
 *   dois cabem, o número desce para baixo dela; e se nem sozinha ela cabe, encolhe até caber e deixa a marca do aviso.
 * - O número só do conjunto fica no meio da altura. Quando a equação passa de uma página (ou coluna) para a outra, na última linha:
 *   ele é escrito a partir dela e sobe até o meio só quando a primeira está na mesma coluna.
 *
 * O espaço como no LaTeX (R27o-3; \\abovedisplayskip e \\belowdisplayskip numa letra de 12 pt): 12 pt antes e depois, além da distância
 * entre duas linhas do texto; com a linha de cima curta (ela acaba pelo menos 2 em antes do começo da equação), nada antes e 6,5 pt
 * depois; e 3 pt a mais entre as linhas de um conjunto. A distância é a das linhas de base: a fórmula alta só afasta o que precisa para
 * não encostar. O bloco escreve o que mediu numa marca, e o `context` de fora lê: nada do que ele mede depende do espaço.
 */
export function ajudaDaEquacao({ fora, numeroNaEsquerda, aEsquerda, comFim, latex }: AjudasDasEquacoes & { comFim?: boolean }): string {
  const lado = numeroNaEsquerda ? "left" : "right";
  // R27c: o sinal do fim da demonstração (`fim`) entra na última linha, encostado na margem direita. Com os números à direita, eles
  // recuam a largura dele, e os dois ficam na mesma linha ("(2.1) □"); o do conjunto continua no meio da altura. O que muda na ajuda
  // só entra no trabalho que tem uma demonstração.
  const so = (codigo: string) => (comFim ? codigo : "");
  const ladoDireito = !numeroNaEsquerda;
  const doLatex = (codigo: string) => (latex ? codigo : "");
  const abre = latex
    ? `) = context {
  let medido = query(label(marca + "-espaco"))
  let resto = query(label(marca + "-resto"))
  let (acima, abaixo) = if medido.len() == 0 { (${latex.entre} + 1em, ${latex.entre} + 1em) } else {
    let m = medido.first().value
    // A linha de cima é curta, e a equação começa pelo menos 2 em depois do fim dela.
    let curta = numero-proprio and resto.len() > 0 and m.largura - resto.first().value + 2em.to-absolute() <= m.recuo
    (
      (if curta { 0pt } else { 1em.to-absolute() }) + calc.max(-0.07em.to-absolute(), (${latex.entre} + 0.8em).to-absolute() - m.sobe),
      (if curta { 0.54em } else { 1em }).to-absolute() + calc.max(0pt, (${latex.entre} + 0.35em).to-absolute() - m.desce),
    )
  }
  block(width: 100%, above: acima, below: abaixo, breakable: true, {`
    : `) = block(width: 100%, above: ${fora}, below: ${fora}, breakable: true, {`;
  return String.raw`#let apud-equacao(marca, linhas, numero: none, alinhada: true, ${so("fim: none, ")}${doLatex("numero-proprio: true, ")}bloco: 0${abre}
  set par(first-line-indent: 0pt, hanging-indent: 0pt, justify: false, leading: 0pt, spacing: 0pt)
  set align(left)
  set text(hyphenate: false)
  layout(tamanho => {
    let cabe = tamanho.width
    // Numa linha só, o número do conjunto é o dela.
    let (linhas, numero) = if linhas.len() == 1 and numero != none { (((..linhas.first(), numero: numero),), none) } else { (linhas, numero) }
${so(`    let fim-largura = if fim == none { 0pt } else { measure(fim).width + 0.5em.to-absolute() }
`)}${so(ladoDireito ? `    let com-o-fim(n) = { n; h(0.5em); fim }
    // Os números das linhas abrem lugar para o sinal; sem número na última linha, ele é o dela.
    if fim != none and numero == none {
      linhas = linhas.enumerate().map(((k, l)) => (..l, numero: if k == linhas.len() - 1 { if l.numero == none { fim } else { com-o-fim(l.numero) } } else if l.numero == none { none } else { l.numero + h(fim-largura) }))
    }
    let conjunto-no-fim = if numero == none or fim == none { numero } else { com-o-fim(numero) }
    if fim != none and numero != none { numero = numero + h(fim-largura) }
` : "")}    let folga = 1em.to-absolute()
    let entre = 0.4em.to-absolute()
    // A largura de cada célula, a de cada coluna e onde cada linha começa e acaba.
    let medidas = linhas.map(l => l.celulas.map(c => measure(c).width))
    let colunas = ()
    for m in medidas { for (i, x) in m.enumerate() { if i < colunas.len() { colunas.at(i) = calc.max(colunas.at(i), x) } else { colunas.push(x) } } }
    let total = colunas.sum(default: 0pt)
    let vaos = medidas.map(m => m.enumerate().map(((i, x)) => {
      let antes = if i > 0 and calc.even(i - 1) { 0pt } else if i > 0 { colunas.at(i - 1) - m.at(i - 1) } else { 0pt }
      let meu = if not alinhada { if ${aEsquerda} { 0pt } else { (total - x) / 2 } } else if calc.even(i) { colunas.at(i) - x } else { 0pt }
      antes + meu
    }))
    let larguras = medidas.zip(vaos).map(((m, v)) => m.sum(default: 0pt) + v.sum(default: 0pt))
    let escala = if total > cabe { cabe / total } else { 1 }
    let dos-numeros = linhas.map(l => if l.numero == none { 0pt } else { measure(l.numero).width })
    let do-conjunto = if numero == none { 0pt } else { measure(numero).width }
    let coluna-do-numero = calc.max(do-conjunto, ..dos-numeros)
    // A que nem sozinha cabe numa página se divide onde der: presa inteira, ela deixaria o título de antes para trás.
    let cabe-inteira = linhas.map(l => calc.max(..l.celulas.map(c => measure(c).height)) + entre).sum() <= tamanho.height
    // Até onde vai o que tem número ao lado: a equação toda, ou só as linhas numeradas.
    let com-numero = if numero != none { total } else { calc.max(0pt, ..larguras.zip(dos-numeros).map(((w, n)) => if n > 0pt { w } else { 0pt })) }
    let recuo = ${aEsquerda ? "0pt" : "(cabe - total * escala) / 2"}
    if coluna-do-numero > 0pt and escala == 1 {
${
  numeroNaEsquerda
    ? `      if total + coluna-do-numero + folga <= cabe and recuo < coluna-do-numero + folga { recuo = ${aEsquerda ? "coluna-do-numero + folga" : "coluna-do-numero + (cabe - coluna-do-numero - total) / 2"} }`
    : `      if com-numero + coluna-do-numero + folga <= cabe and recuo + com-numero + coluna-do-numero + folga > cabe { recuo = calc.max(0pt, calc.min(cabe - total, (cabe - coluna-do-numero - com-numero) / 2)) }`
}
    }
    let ao-lado(w, n) = ${numeroNaEsquerda ? "recuo >= n + folga" : "recuo + w * escala + folga + n <= cabe + 0.01pt"}
    let conjunto-ao-lado = numero != none and ao-lado(total, do-conjunto)
    if escala < 1 [#metadata(bloco) <apud-equacao-larga>]
    // O número não é uma linha do texto: a numeração das linhas não o conta.
    let sozinho(n) = { set par.line(numbering: none); n }
    let embaixo(n, presa) = block(width: 100%, above: entre, below: 0pt, breakable: false, sticky: presa, align(${lado}, sozinho(n)))
${doLatex(`    // O que cada linha sobe e desce, e a distância que falta até a de baixo.
    let poste = box(width: 0pt, height: 1000pt, baseline: 1000pt)
    let medida(k) = {
      let c = { box(width: 0pt, height: 1.06em, baseline: 0.32em); for x in linhas.at(k).celulas { x } }
      let inteira = measure(c).height
      let sobe = measure({ poste; c }).height - 1000pt
      (sobe * escala, (inteira - sobe) * escala)
    }
    let subidas = range(linhas.len()).map(medida)
    let entre-as(k) = if k == 0 { 0pt } else {
      let falta = (${latex?.entre} + 1.4em).to-absolute() - subidas.at(k - 1).at(1) - subidas.at(k).at(0)
      if falta >= 0.25em.to-absolute() - 0.01pt { falta } else { 0.33em.to-absolute() }
    }
    let ultimo-desce = linhas.last().numero != none and not ao-lado(larguras.last(), dos-numeros.last()) or numero != none and not conjunto-ao-lado
    place(top + left)[#metadata((sobe: subidas.first().at(0), desce: if ultimo-desce { 0.35em.to-absolute() } else { subidas.last().at(1) }, recuo: recuo + calc.min(..vaos.map(v => v.first(default: 0pt))) * escala, largura: cabe))#label(marca + "-espaco")]
`)}    for (k, l) in linhas.enumerate() {
      let ultima = k == linhas.len() - 1
      // A linha que fica na mesma página que a seguinte.
      let presa = not ultima and if linhas.len() <= ${LINHAS_INTEIRAS} { cabe-inteira } else { k == 0 or k == linhas.len() - 2 }
      let formula = box(width: larguras.at(k) + 0.01pt, math.equation(block: false, alt: l.codigo, {
        for (i, c) in l.celulas.enumerate() { h(vaos.at(k).at(i)); c.body }
      }))
      if escala < 1 { formula = box(scale(x: escala * 100%, y: escala * 100%, origin: bottom + left, reflow: true, formula)) }
      let n = l.numero
      let junto = n != none and ao-lado(larguras.at(k), dos-numeros.at(k))
      let desce = (n != none and not junto) or (ultima and numero != none and not conjunto-ao-lado)${so(ladoDireito ? "" : `
      // Com os números à esquerda, o sinal fica na outra margem, ou na linha de baixo, se não couber ou se o número desceu.
      let com-fim = fim != none and ultima
      let fim-embaixo = com-fim and (desce or recuo + larguras.at(k) * escala + folga + fim-largura > cabe + 0.01pt)
      if fim-embaixo { desce = true }`)}
      let no-conjunto = ultima and conjunto-ao-lado
      // A haste dá a cada linha a altura de uma linha de texto, como o LaTeX faz.
      let conteudo = { box(width: 0pt, height: 1.06em, baseline: 0.32em); formula }
      let altura = measure(conteudo).height
      // Se a equação toda está na mesma coluna: a primeira linha dela e esta.
      let juntas(resultado) = context {
        let primeira = query(label(marca + "-0")).first().location().position()
        let aqui = query(label(marca + "-" + str(k))).first().location().position()
        resultado(primeira.page == aqui.page and calc.abs(primeira.x - aqui.x) < 1pt, aqui.y - primeira.y)
      }
      // O número que a linha leva: o dela ou, se a equação se partiu, o do conjunto.
      let da-linha = if junto { n } else if no-conjunto { juntas((sim, _) => if not sim { sozinho(${comFim && ladoDireito ? "conjunto-no-fim" : "numero"}) }${so(ladoDireito ? " else if fim != none { sozinho(box(width: do-conjunto, align(right, fim))) }" : "")}) }
      let espaco-dele = if junto { dos-numeros.at(k) } else if no-conjunto { do-conjunto } else { 0pt }
      block(width: 100%, above: ${latex ? "entre-as(k)" : "if k == 0 { 0pt } else { entre }"}, below: 0pt, breakable: false, sticky: desce or presa, {
        place(top + left)[#metadata(k)#label(marca + "-" + str(k))]
        if no-conjunto {
          juntas((sim, caminho) => if sim { sozinho(place(top + ${lado}, dy: (altura - caminho) / 2 - 0.55em, numero)) })
        }
        ${numeroNaEsquerda ? "if da-linha != none { box(width: espaco-dele, da-linha); h(recuo - espaco-dele) } else { h(recuo) }" : "h(recuo)"}
        conteudo
        ${numeroNaEsquerda ? "" : "if da-linha != none { h(1fr); box(width: espaco-dele, da-linha) }"}${so(ladoDireito ? "" : `
        if com-fim and not fim-embaixo { h(1fr); sozinho(fim) }`)}
      })
      ${so(ladoDireito ? "" : `if fim-embaixo { embaixo({ if n != none and not junto { n } else if numero != none and not conjunto-ao-lado { numero }; h(1fr); fim }, false) } else {`)}if n != none and not junto { embaixo(n, presa) }
      if ultima and numero != none and not conjunto-ao-lado { embaixo(${comFim && ladoDireito ? "conjunto-no-fim" : "numero"}, false) }${so(ladoDireito ? "" : " }")}
    }
  })
})${doLatex(`
}`)}`;
}
