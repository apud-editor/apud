// O número das equações (R27a-1): a contagem, as linhas, as letras, o capítulo e o apêndice; e o que a referência escreve, nas
// três saídas e em cada idioma.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { gabaritoDo } from "../../scripts/word-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Equacao, type Trecho } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { alvosDasReferencias, alvoSeOferece, alvosDoTrabalho } from "./alvos";
import { equacaoNova, formaDasEquacoes, numerarEquacoes, semRecuoDepoisDaEquacao } from "./equacoes";

const eq = (formula: string, mais: Partial<Equacao> = {}): Bloco => ({ tipo: "equacao", formula, ...mais });
const h = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
const p = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
const ref = (alvo: string, soNumero?: true): Trecho => ({ referenciaCruzada: { alvo, ...(soNumero ? { soNumero } : {}) } });
const figura = (id: string): Bloco => ({ tipo: "figura", id, titulo: [{ texto: "Um gráfico" }], fonte: [] }) as unknown as Bloco;
const abnt = (ajustes: Record<string, string> = {}) => carregarNorma("abnt.txt", ajustes);
const doc = (blocos: Bloco[]): Documento => ({ ...documentoVazio(), blocos });

/** O número de cada equação, com o das linhas entre chaves. */
const numeros = (blocos: Bloco[], ajustes: Record<string, string> = {}) =>
  numerarEquacoes(blocos, abnt(ajustes).modelo).map((n) => (n.linhas ? `${n.numero ?? ""}{${n.linhas.map((l) => l.numero ?? "-").join(" ")}}` : (n.numero ?? "-")));
const textos = (blocos: Bloco[], ids: string[], ajustes: Record<string, string> = {}, soNumero?: true) => {
  const conta = alvosDoTrabalho(doc(blocos), abnt(ajustes).modelo);
  return ids.map((alvo) => conta.daReferencia({ alvo, ...(soNumero ? { soNumero } : {}) }).texto);
};

const DUAS = "a &= 1 \\\\ b &= 2";
const TRES = `${DUAS} \\\\ c &= 3`;
const POR_CAPITULO = { "Equações › numeração": "por capítulo" };

describe("a contagem", () => {
  it("em sequência, sem as que não têm número, as vazias e as figuras", () => {
    expect(numeros([eq("a"), figura("f"), eq("b", { numeracao: "nenhuma" }), eq("  "), eq("c")])).toEqual(["1", "-", "2"]);
    // As equações também não entram na conta das figuras.
    expect(textos([figura("f1"), eq("a", { id: "eq-1" }), figura("f2"), eq("b", { id: "eq-2" })], ["f1", "eq-1", "f2", "eq-2"])).toEqual(["Figura 1", "equação 1", "Figura 2", "equação 2"]);
  });

  it("um número em cada linha: a sem número (a marca ou o \\notag) é pulada", () => {
    expect(numeros([eq(TRES, { numeracao: "linhas" }), eq("x")])).toEqual(["{1 2 3}", "4"]);
    expect(numeros([eq(TRES, { numeracao: "linhas", linhas: [{}, { semNumero: true }] }), eq("x")])).toEqual(["{1 - 2}", "3"]);
    expect(numeros([eq("a &= 1 \\notag \\\\ b &= 2 \\\\ c &= 3", { numeracao: "linhas" }), eq("x")])).toEqual(["{- 1 2}", "3"]);
  });

  it("letras: um número para o conjunto; todas sem número não gastam nenhum", () => {
    expect(numeros([eq("x"), eq(TRES, { numeracao: "letras", linhas: [{}, { semNumero: true }] }), eq("y")])).toEqual(["1", "2{2a - 2b}", "3"]);
    expect(numeros([eq(DUAS, { numeracao: "letras", linhas: [{ semNumero: true }, { semNumero: true }] }), eq("y")])).toEqual(["{- -}", "1"]);
  });

  it("uma fórmula com erro conta: consertá-la não muda o número das outras", () => {
    expect(numeros([eq("\\frac{a"), eq("x")])).toEqual(["1", "2"]);
    expect(numeros([eq("\\naoexiste", { numeracao: "linhas" }), eq("x")])).toEqual(["1", "2"]);
  });

  it("por capítulo, recomeça em cada um e leva a letra do apêndice", () => {
    const blocos = [h("Um"), eq("a"), h("Dois"), eq("b"), eq(DUAS, { numeracao: "letras" }), { tipo: "apendice", trechos: [{ texto: "Contas" }] } as Bloco, eq("d")];
    expect(numeros(blocos, POR_CAPITULO)).toEqual(["1.1", "2.1", "2.2{2.2a 2.2b}", "A.1"]);
    expect(numeros(blocos)).toEqual(["1", "2", "3{3a 3b}", "4"]);
  });

  it("uma equação nova nasce como o modelo manda", () => {
    expect(equacaoNova(abnt().modelo, "x")).toEqual({ tipo: "equacao", formula: "x" });
    expect(equacaoNova(abnt({ "Equações › equação nova": "sem número" }).modelo, "x")).toEqual({ tipo: "equacao", formula: "x", numeracao: "nenhuma" });
  });

  it("as opções são as mesmas, com os mesmos valores iniciais, em toda norma", () => {
    for (const norma of ["abnt.txt", "apa.txt", "em-branco.txt"]) expect(formaDasEquacoes(carregarModelo(norma))).toEqual({ novaComNumero: true, porCapitulo: false, colchetes: false, numeroNaEsquerda: false, aEsquerda: false, parentesesNaReferencia: false, recuoDepois: "sem recuo quando começa com letra minúscula", abreviadaNaReferencia: false, comoNoLatex: false });
  });
});

describe("o parágrafo depois da equação (R27a-2)", () => {
  const onde = p({ texto: "onde " }, { formula: "x" }, { texto: " é a posição." });
  const nova = p({ texto: "A conta acabou." });
  const SEMPRE_COM = { "Equações › parágrafo depois da equação": "sempre com recuo" };
  const SEMPRE_SEM = { "Equações › parágrafo depois da equação": "sempre sem recuo" };
  /** Quais dos blocos perdem o recuo, pelo lugar. */
  const perdem = (blocos: Bloco[], ajustes = {}) => {
    const s = semRecuoDepoisDaEquacao(blocos, abnt(ajustes).modelo);
    return blocos.flatMap((b, i) => (s.has(b) ? [i] : []));
  };

  it("sem recuo quando continua a frase; ou sempre com, ou sempre sem", () => {
    const blocos = [onde, eq("x"), onde, onde, eq("y"), nova].map((b) => ({ ...b }) as Bloco);
    expect(perdem(blocos)).toEqual([2]);
    expect(perdem(blocos, SEMPRE_COM)).toEqual([]);
    expect(perdem(blocos, SEMPRE_SEM)).toEqual([2, 5]);
  });

  it("continua a frase: a minúscula, a pontuação e a que vem depois de uma fórmula; não a citação nem a referência", () => {
    const depois = (...trechos: Trecho[]) => perdem([eq("x"), p(...trechos)]).length === 1;
    expect(depois({ texto: "é" })).toBe(true);
    expect(depois({ texto: " , com a > 0" })).toBe(true);
    expect(depois({ formula: "x" }, { texto: " é a posição" })).toBe(true);
    expect(depois({ texto: "Onde" })).toBe(false);
    expect(depois({ texto: "Água" })).toBe(false);
    expect(depois({ texto: "2 é par" })).toBe(false);
    expect(depois({ formula: "x" })).toBe(false);
    expect(depois({ citacao: { tipo: "narrativa", obra: { referencia: "a" } } }, { texto: " mostrou" })).toBe(false);
    expect(depois(ref("eq-x"), { texto: " vale" })).toBe(false);
  });

  it("o vazio não conta, outro bloco no meio corta, e o “só este” da pessoa vale por cima", () => {
    expect(perdem([eq("x"), p({ texto: " " }), eq(""), onde])).toEqual([3]);
    expect(perdem([p({ texto: "Uma." }), eq(""), onde])).toEqual([]);
    expect(perdem([eq("x"), h("Título"), onde])).toEqual([]);
    expect(perdem([eq("x"), { ...onde, excecoes: { "recuo da primeira linha": "como no texto" } } as Bloco])).toEqual([]);
    expect(perdem([eq("x"), { ...onde, excecoes: { alinhamento: "à esquerda" } } as Bloco])).toEqual([1]);
  });

  it("no PDF e no Word, só esse parágrafo muda, em qualquer norma", async () => {
    for (const norma of ["abnt.txt", "apa.txt"]) {
      const n = carregarNorma(norma);
      const blocos = [eq("x"), onde, eq("y"), nova];
      const d = doc(blocos);
      const typst = documentoParaTypstComLista(d, n.modelo, { titulo: "T" });
      expect(typst, norma).toMatch(/first-line-indent: \(amount: 0pt, all: true\)\)\nonde /);
      expect(typst.split("amount: 0pt, all: true"), norma).toHaveLength(2);
      const word = await gabaritoDo({ doc: d, modelo: n.modelo, opcoes: { csl: n.csl } });
      const doOnde = /<w:p>(?:(?!<w:p>)[\s\S])*?onde /.exec(word)![0];
      const daNova = /<w:p>(?:(?!<w:p>)[\s\S])*?A conta acabou/.exec(word)![0];
      expect(doOnde, norma).toContain('w:firstLine="0"');
      expect(daNova, norma).not.toContain("w:firstLine");
    }
  });
});

describe("a referência", () => {
  const COM_LETRAS = eq(DUAS, { numeracao: "letras", id: "eq-todo", linhas: [{ id: "eq-a" }, { id: "eq-b" }] });

  it("o conjunto e cada letra; “só o número” e a forma com parênteses", () => {
    expect(textos([COM_LETRAS], ["eq-todo", "eq-a", "eq-b"])).toEqual(["equação 1", "equação 1a", "equação 1b"]);
    expect(textos([COM_LETRAS], ["eq-todo", "eq-b"], {}, true)).toEqual(["1", "1b"]);
    const parenteses = { "Equações › na referência": "equação (3)" };
    expect(textos([COM_LETRAS], ["eq-todo", "eq-b"], parenteses)).toEqual(["equação (1)", "equação (1b)"]);
    expect(textos([COM_LETRAS], ["eq-todo"], parenteses, true)).toEqual(["(1)"]);
    // A forma do número é da norma: quem a troca é um modelo da pessoa.
    const colchetes = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Colchetes", [["equacoes", "forma do número", "[1]"], ["equacoes", "na referência", "equação (3)"]])).modelo;
    expect(alvosDoTrabalho(doc([COM_LETRAS]), colchetes).daReferencia({ alvo: "eq-todo" }).texto).toBe("equação [1]");
  });

  it("a equação apagada e a que ficou sem número não dizem a mesma coisa", () => {
    expect(textos([eq("x", { id: "eq-x", numeracao: "nenhuma" })], ["eq-apagada", "eq-x"])).toEqual(["[equação apagada]", "[equação sem número]"]);
    expect(textos([eq(DUAS, { numeracao: "linhas", linhas: [{ id: "eq-a", semNumero: true }] })], ["eq-a"])).toEqual(["[equação sem número]"]);
  });

  it("mudar a numeração não solta a referência: ela vai para quem tem o número", () => {
    const linhas = [{ id: "eq-a" }, { id: "eq-b" }];
    expect(textos([eq(DUAS, { id: "eq-todo", numeracao: "linhas", linhas })], ["eq-todo", "eq-b"])).toEqual(["equação 1", "equação 2"]);
    expect(textos([eq(DUAS, { id: "eq-todo", linhas })], ["eq-todo", "eq-b"])).toEqual(["equação 1", "equação 1"]);
  });

  it("a lista do “#” traz a equação e cada linha com número, uma vez só, com a fórmula à vista", () => {
    const oferecidos = (blocos: Bloco[]) => alvosDasReferencias(blocos, abnt().modelo, { titulo: "", tipo: "tcc" } as never).filter(alvoSeOferece).map((a) => [a.texto, a.titulo]);
    expect(oferecidos([eq("E = mc^2", { id: "eq-1" }), COM_LETRAS, eq("y", { id: "eq-y", numeracao: "nenhuma" })])).toEqual([
      ["equação 1", "E = mc²"],
      ["equação 2", expect.stringContaining("b = 2")],
      ["equação 2a", "a = 1"],
      ["equação 2b", "b = 2"],
    ]);
    // Os códigos guardados de outra numeração não repetem o alvo.
    expect(oferecidos([eq(DUAS, { id: "eq-todo", numeracao: "linhas", linhas: [{ id: "eq-a" }] })])).toHaveLength(2);
  });

  it.each([
    ["pt-BR", "equação"],
    ["en", "Equation"],
    ["es", "ecuación"],
    ["fr", "équation"],
    ["it", "equazione"],
    ["de", "Gleichung"],
  ])("em %s, “%s 1”", (idioma, palavra) => {
    // O modelo no idioma do trabalho é o das três saídas (formaResolvida).
    const d = doc([eq("x", { id: "eq-x" }), p({ texto: "Ver " }, ref("eq-x"))]);
    d.dados = { ...d.dados, idioma };
    expect(documentoParaMarkdownComLista(d, abnt().modelo).texto).toContain(`Ver ${palavra} 1`);
  });

  it("diz o mesmo no PDF, no Word e no Markdown", async () => {
    const n = abnt(POR_CAPITULO);
    const d = doc([h("Um"), h("Dois"), COM_LETRAS, p({ texto: "Veja a " }, ref("eq-b"), { texto: " e a " }, ref("eq-todo"), { texto: "." })]);
    const word = await gabaritoDo({ doc: d, modelo: n.modelo, opcoes: { csl: n.csl } });
    // No Word, o número é um campo (R27b): vale o que se lê.
    const lidoNoWord = [...word.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
    for (const saida of [documentoParaTypstComLista(d, n.modelo, { titulo: "T" }).replace(/\\/g, ""), lidoNoWord, documentoParaMarkdownComLista(d, n.modelo).texto]) {
      expect(saida).toContain("equação 2.1b");
      expect(saida).toMatch(/equação 2\.1(?!b)/);
    }
  });
});
