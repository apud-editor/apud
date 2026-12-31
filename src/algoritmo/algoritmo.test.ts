// As regras do algoritmo (R27d-2), sem o editor: as palavras-chave no lugar delas, os níveis, os números e o "fim".

import { describe, expect, it } from "vitest";
import { palavrasDaLinha, papelDaLinha, abreBloco, comecoDoComentario, type Peca } from "./palavras";
import { andarComALinha, comALinhaNoNivel, comOTab, linhaQueElaContinua, niveisQueValem } from "./linhas";
import { comOComentario, linhasProntas, pecasDaLinha } from "./trechos";
import type { LinhaDoAlgoritmo, Trecho } from "../documento/modelo";

/** "$…$" é uma fórmula e "`…`", um trecho em código. */
const pecas = (s: string): Peca[] =>
  s.split(/(\$[^$]*\$|`[^`]*`)/).filter(Boolean).map((p) => (/^\$/.test(p) ? { tamanho: 1, formula: p.slice(1, -1) } : /^`/.test(p) ? { texto: p.slice(1, -1), tamanho: p.length - 2, codigo: true } : { texto: p, tamanho: p.length }));
/** As palavras reconhecidas, entre asteriscos. */
function marcada(s: string, idioma = "pt-BR", cursor?: number): string {
  const ps = pecas(s);
  let saida = ps.map((p) => p.texto ?? "￼").join("");
  for (const { de, ate } of palavrasDaLinha(ps, idioma, cursor).reverse()) saida = `${saida.slice(0, de)}*${saida.slice(de, ate)}*${saida.slice(ate)}`;
  return saida;
}
const abre = (s: string, idioma = "pt-BR") => abreBloco(pecas(s), palavrasDaLinha(pecas(s), idioma));

describe("as palavras-chave, só no lugar delas", () => {
  it("no começo da linha", () => {
    expect(marcada("se $y < 0$ então")).toBe("*se* ￼ *então*");
    expect(marcada("Senão se y > 0 então")).toBe("*Senão se* y > 0 *então*");
    expect(marcada("senão")).toBe("*senão*");
    expect(marcada("enquanto há itens faça")).toBe("*enquanto* há itens *faça*");
    expect(marcada("repita")).toBe("*repita*");
    expect(marcada("até x = 0")).toBe("*até* x = 0");
    expect(marcada("retorne y")).toBe("*retorne* y");
    expect(marcada("pare")).toBe("*pare*");
    expect(marcada("continue")).toBe("*continue*");
  });
  it("um 'se' no meio de uma frase não muda, nem uma palavra que só começa igual", () => {
    for (const s of ["verifique se x é par", "sem mudar x", "sentido", "some até o fim", "o passo então acaba", "pares", "faça a soma", "então some", "￼ se", "selecione"]) expect(marcada(s)).toBe(s);
  });
  it("'Entrada' e 'Saída' só com os dois-pontos, que vão junto", () => {
    expect(marcada("Entrada: a função $f$")).toBe("*Entrada:* a função ￼");
    expect(marcada("Saída : y")).toBe("*Saída :* y");
    expect(marcada("Entrada de dados do usuário")).toBe("Entrada de dados do usuário");
    expect(marcada("Entrada de dados: nenhuma")).toBe("Entrada de dados: nenhuma");
  });
  it("'para' só numa repetição: com 'cada', uma atribuição ou 'faça' no fim", () => {
    expect(marcada("para isso, some os dois")).toBe("para isso, some os dois");
    expect(marcada("para isso, some até o fim")).toBe("para isso, some até o fim");
    expect(marcada("para isso faça o seguinte")).toBe("para isso faça o seguinte");
    expect(marcada("para i ← 1 até 10 faça")).toBe("*para* i ← 1 *até* 10 *faça*");
    expect(marcada("para i = 1 até n passo 2 faça")).toBe("*para* i = 1 *até* n *passo* 2 *faça*");
    expect(marcada("para $i \\gets 1$ até $n$ faça")).toBe("*para* ￼ *até* ￼ *faça*");
    expect(marcada("para `i = 1` até n")).toBe("*para* i = 1 *até* n");
    expect(marcada("para $x \\leq 2$, some")).toBe("para ￼, some");
    expect(marcada("para cada vértice v")).toBe("*para cada* vértice v");
    expect(marcada("para todo v em V faça")).toBe("*para* todo v em V *faça*");
    expect(marcada("para i de 1 até n faça")).toBe("*para* i de 1 *até* n *faça*");
    expect(marcada("para-raios ← 1")).toBe("para-raios ← 1");
  });
  it("a atribuição de um atalho da pessoa conta, e o '=' de uma ligação química, não (R27e-1)", () => {
    const linha = (f: { formula: string; vale?: string }) => palavrasDaLinha(pecasDaLinha([{ texto: "para " }, f, { texto: " some" }]), "pt-BR").length;
    expect(linha({ formula: "i \\recebe 1", vale: "i \\leftarrow 1" })).toBe(1);
    expect(linha({ formula: "i \\recebe 1" })).toBe(0);
    expect(linha({ formula: "\\ce{CH2=CH2}" })).toBe(0);
    expect(linha({ formula: "\\ce{CH2=CH2} = 1" })).toBe(1);
  });
  it("numa linha só, o 'retorne' depois do 'então' e o 'senão' do meio", () => {
    expect(marcada("se y < 0 então retorne 0")).toBe("*se* y < 0 *então* *retorne* 0");
    expect(marcada("se a então pare senão continue")).toBe("*se* a *então* *pare* *senão* *continue*");
    expect(marcada("senão retorne 1")).toBe("*senão* *retorne* 1");
  });
  it("enquanto se escreve, a palavra que encosta no cursor ainda não acabou", () => {
    expect(marcada("se", "pt-BR", 2)).toBe("se");
    expect(marcada("se ", "pt-BR", 3)).toBe("*se* ");
    expect(marcada("senão se", "pt-BR", 8)).toBe("*senão* se");
    expect(marcada("Entrada:", "pt-BR", 8)).toBe("*Entrada:*");
    expect(marcada("se x então", "pt-BR", 10)).toBe("*se* x então");
  });
  it("não vê o que está no comentário, na fórmula e no código", () => {
    expect(marcada("x ← 1 // se y então")).toBe("x ← 1 // se y então");
    expect(marcada("`se` x então")).toBe("se x então");
    expect(marcada("// se x")).toBe("// se x");
  });
  it("nos outros cinco idiomas", () => {
    expect(marcada("for i = 1 to n do", "en")).toBe("*for* i = 1 *to* n *do*");
    expect(marcada("else if x then return 0", "en")).toBe("*else if* x *then* *return* 0");
    expect(marcada("Input: x", "en")).toBe("*Input:* x");
    expect(marcada("si no hay datos entonces", "es")).toBe("*si* no hay datos *entonces*");
    expect(marcada("si no", "es")).toBe("*si no*");
    expect(marcada("si no ", "es", 6)).toBe("*si* no ");
    expect(marcada("si no si x entonces", "es")).toBe("*si no si* x *entonces*");
    expect(marcada("hasta que x", "es")).toBe("*hasta que* x");
    expect(marcada("jusqu’à x", "fr")).toBe("*jusqu’à* x");
    expect(marcada("pour i ← 1 à n faire", "fr")).toBe("*pour* i ← 1 *à* n *faire*");
    expect(marcada("finché x fai", "it")).toBe("*finché* x *fai*");
    expect(papelDaLinha([{ texto: "finché", tamanho: 6, negrito: true }, { texto: " x", tamanho: 2 }], "it").papel).toBe("ate");
    expect(marcada("für i = 1 bis n tue", "de")).toBe("*für* i = 1 *bis* n *tue*");
    expect(marcada("if x then", "pt-BR")).toBe("if x then");
  });
});

describe("a linha que abre um bloco", () => {
  it("só a que é isso mesmo", () => {
    for (const s of ["se x então", "para i = 1 até n faça", "enquanto x faça", "repita", "senão", "senão se x então", "se x então:", "senão // o outro caso"]) expect([s, abre(s)]).toEqual([s, true]);
    for (const s of ["Repita o passo 2", "senão retorne 0", "se x então retorne 0", "se x", "faça", "então", "enquanto x faça y", "pare"]) expect([s, abre(s)]).toEqual([s, false]);
  });
});

describe("o comentário", () => {
  it("começa no '//' do começo ou depois de um espaço", () => {
    expect(comecoDoComentario("x ← 1 // o começo")).toBe(6);
    expect(comecoDoComentario("// tudo")).toBe(0);
    expect(comecoDoComentario("veja https://exemplo.org")).toBeUndefined();
    expect(comecoDoComentario("a//b")).toBeUndefined();
  });
  it("vai em itálico até o fim, e não conta o '//' de um código", () => {
    const linha: Trecho[] = [{ texto: "x ", marcas: ["negrito"] }, { texto: "a // b ", marcas: ["codigo"] }, { texto: "y // é " }, { formula: "x^2" }, { texto: " fim", marcas: ["negrito"] }];
    expect(comOComentario(linha)).toEqual([linha[0], linha[1], { texto: "y " }, { texto: "// é ", marcas: ["italico"] }, { formula: "x^2" }, { texto: " fim", marcas: ["negrito", "italico"] }]);
  });
});

describe("os níveis", () => {
  it("um nível que pula não existe, e as irmãs continuam irmãs", () => {
    expect(niveisQueValem([0, 1, 3, 3, 1])).toEqual([0, 1, 2, 2, 1]);
    expect(niveisQueValem([1, 2, 2, 1])).toEqual([0, 1, 1, 0]);
    expect(niveisQueValem([0, 4, 8, 4, 0])).toEqual([0, 1, 2, 1, 0]);
  });
  it("não muda uma lista que já vale (senão, duas regras se responderiam)", () => {
    let n = 7;
    for (let vez = 0; vez < 300; vez++) {
      const lista = Array.from({ length: 12 }, () => (n = (n * 1103515245 + 12345) % 2147483648) % 5);
      const certa = niveisQueValem(lista);
      expect(niveisQueValem(certa)).toEqual(certa);
      certa.forEach((x, i) => expect(x).toBeLessThanOrEqual(i ? certa[i - 1] + 1 : 0));
    }
    expect(Math.max(...niveisQueValem(Array.from({ length: 40 }, (_, i) => i)))).toBe(12);
  });
  it("tirar o nível de uma linha leva as de dentro", () => {
    expect(comOTab([0, 1, 2, 2, 1], 1, 1, -1)).toEqual([0, 0, 1, 1, 1]);
    expect(comOTab([0, 0, 1, 0], 1, 1, 1)).toEqual([0, 1, 2, 0]);
    expect(comOTab([0, 1], 1, 1, 1)).toBeNull();
    expect(comOTab([0, 1], 0, 0, 1)).toBeNull();
    expect(comOTab([0, 0, 0, 0], 1, 2, 1)).toEqual([0, 1, 1, 0]);
  });
});

/** Linhas escritas com dois espaços por nível; as palavras-chave ficam em negrito, como o editor as deixa. */
function linhas(texto: string, idioma = "pt-BR"): LinhaDoAlgoritmo[] {
  return texto.split("\n").filter((l) => l.trim()).map((l) => {
    const escrita = l.trim() === "." ? "" : l.trim();
    const trechos: Trecho[] = [];
    let pos = 0;
    for (const { de, ate } of palavrasDaLinha(pecas(escrita), idioma)) {
      if (de > pos) trechos.push({ texto: escrita.slice(pos, de) });
      trechos.push({ texto: escrita.slice(de, ate), marcas: ["negrito"] });
      pos = ate;
    }
    if (pos < escrita.length) trechos.push({ texto: escrita.slice(pos) });
    return { nivel: (l.length - l.trimStart().length) / 2, trechos };
  });
}
const saem = (texto: string, fim?: string) => linhasProntas({ linhas: linhas(texto) }, fim, "pt-BR").map((l) => `${l.numero ?? "-"} ${"  ".repeat(l.nivel)}${l.trechos.map((t) => ("texto" in t ? t.texto : "")).join("")}`);

const EULER = `
Entrada: f, x0, y0, h, n
Saída: y
x ← x0
y ← y0
para i ← 1 até n faça
  k ← f(x, y)
  y ← y + h k
  x ← x + h
  se |y| > 1000 então
    pare
  senão
    continue
retorne y`;

describe("os números das linhas", () => {
  it("Entrada e Saída não têm número, e o 'fim' escrito conta como no LaTeX", () => {
    const so = saem(EULER);
    expect(so.slice(0, 3)).toEqual(["- Entrada: f, x0, y0, h, n", "- Saída: y", "1 x ← x0"]);
    expect(so[so.length - 1]).toBe("11 retorne y");
    const com = saem(EULER, "fim");
    expect(com.slice(-5)).toEqual(["9   senão", "10     continue", "11   fim", "12 fim", "13 retorne y"]);
  });
  it("'repita … até' não tem 'fim', e um 'senão' só não fecha duas vezes", () => {
    expect(saem("repita\n  x\naté y\nz", "fim")).toEqual(["1 repita", "2   x", "3 até y", "4 z"]);
    expect(saem("se a então\n  x\nsenão se b então\n  y\nsenão\n  z", "fim").slice(-2)).toEqual(["6   z", "7 fim"]);
    expect(saem("se a então\n  x\nse b então\n  y", "fim")).toEqual(["1 se a então", "2   x", "3 fim", "4 se b então", "5   y", "6 fim"]);
    expect(saem("função f\n  x", "fim").slice(-1)).toEqual(["3 fim"]);
    expect(saem("se a então retorne 0\ny", "fim")).toHaveLength(2);
  });
  it("um bloco que acaba numa 'Saída:' tem o 'fim' dele, e o que está dentro da Entrada não tem", () => {
    expect(saem("enquanto a faça\n  x\n  Saída: z\ny", "fim")).toEqual(["1 enquanto a faça", "2   x", "-   Saída: z", "3 fim", "4 y"]);
    expect(saem("Entrada: x\n  enquanto a faça\n    b\ny", "fim")).toEqual(["- Entrada: x", "-   enquanto a faça", "-     b", "1 y"]);
  });
  it("a linha vazia não sai nem conta, e quem digita 'fim' tem uma linha comum", () => {
    expect(saem("a\n.\nb")).toEqual(["1 a", "2 b"]);
    expect(saem("se a então\n  x\nfim se", "fim")).toEqual(["1 se a então", "2   x", "3 fim", "4 fim se"]);
    expect(saem("Entrada: x\n  o vetor v\ny", "fim")).toEqual(["- Entrada: x", "-   o vetor v", "1 y"]);
  });
  it("as palavras de um idioma continuam valendo depois de o trabalho mudar", () => {
    expect(linhasProntas({ linhas: linhas("Entrada: x\npara i ← 1 até n faça\n  y") }, "end", "en").map((l) => l.numero)).toEqual([undefined, 1, 2, 3]);
    expect(papelDaLinha(pecasDaLinha(linhas("para i ← 1 até n faça")[0].trechos), "es").abre).toBe(true);
  });
});

describe("o 'senão' e o 'até' acham o bloco deles", () => {
  const onde = (texto: string) => {
    const ls = linhas(texto);
    const papeis = ls.map((l) => papelDaLinha(pecasDaLinha(l.trechos)));
    return linhaQueElaContinua(ls.map((l) => l.nivel), papeis, ls.length - 1, papeis[ls.length - 1].papel!);
  };
  it("o aberto mais próximo", () => {
    expect(onde("se a então\n  retorne 0\n  senão")).toBe(0);
    expect(onde("se a então\n  se b então\n    x\n    senão")).toBe(1);
    expect(onde("se a então\n  se b então\n    x\n  senão\n    y\n    senão")).toBe(0);
    expect(onde("repita\n  se a então\n    x\n    até y")).toBe(0);
    expect(onde("se a então retorne 0\nsenão")).toBe(0);
  });
  it("nenhum aberto: nada muda", () => {
    expect(onde("x\nsenão")).toBeUndefined();
    expect(onde("se a então\n  x\ny\nsenão")).toBeUndefined();
    expect(onde("Repita o passo\naté y")).toBeUndefined();
    expect(onde("se a então x senão y\nsenão")).toBeUndefined();
  });
  it("leva o que está dentro dele", () => expect(comALinhaNoNivel([0, 1, 1, 2, 1], 2, 0)).toEqual([0, 1, 0, 1, 1]));
});

describe("Alt+↑ e Alt+↓", () => {
  /** Move a linha `i` e devolve o algoritmo escrito de novo. */
  const mover = (texto: string, i: number, paraCima: boolean): string | null => {
    const ls = linhas(texto);
    const m = andarComALinha(ls.map((l) => l.nivel), ls.map((l) => papelDaLinha(pecasDaLinha(l.trechos))), i, paraCima);
    if (!m) return null;
    const bloco = ls.slice(m.de, m.ate).map((l) => ({ ...l, nivel: l.nivel + m.nivel - ls[i].nivel }));
    const resto = [...ls.slice(0, m.de), ...ls.slice(m.ate)];
    const para = m.para > m.de ? m.para - (m.ate - m.de) : m.para;
    resto.splice(para, 0, ...bloco);
    return resto.map((l) => "  ".repeat(l.nivel) + l.trechos.map((t) => ("texto" in t ? t.texto : "")).join("")).join("\n");
  };
  it("troca com a vizinha, com o que há dentro", () => {
    expect(mover("a\nb\nc", 0, false)).toBe("b\na\nc");
    expect(mover("a\nse x então\n  b\nsenão\n  c\nd", 1, true)).toBe("se x então\n  b\nsenão\n  c\na\nd");
    expect(mover("a", 0, false)).toBeNull();
    expect(mover("a", 0, true)).toBeNull();
  });
  it("entra no bloco ao lado e sai dele, sem separar o 'se' do 'senão'", () => {
    const passos = ["a\nse x então\n  b\nsenão\n  c", "se x então\n  a\n  b\nsenão\n  c", "se x então\n  b\n  a\nsenão\n  c", "se x então\n  b\nsenão\n  a\n  c", "se x então\n  b\nsenão\n  c\n  a", "se x então\n  b\nsenão\n  c\na"];
    for (let k = 0; k + 1 < passos.length; k++) {
      expect(mover(passos[k], passos[k].split("\n").findIndex((l) => l.trim() === "a"), false)).toBe(passos[k + 1]);
      expect(mover(passos[k + 1], passos[k + 1].split("\n").findIndex((l) => l.trim() === "a"), true)).toBe(passos[k]);
    }
    expect(mover("repita\n  b\n  a\naté x", 2, false)).toBe("repita\n  b\naté x\na");
    expect(mover("repita\n  b\naté x\na", 3, true)).toBe("repita\n  b\n  a\naté x");
  });
});
