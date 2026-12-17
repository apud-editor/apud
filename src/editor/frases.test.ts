import { describe, expect, it } from "vitest";
import { ABREVIATURAS, fraseDoCursor, frasesDoTexto } from "./frases";

/** As frases como texto, para o teste ler fácil. */
const dividir = (texto: string) => frasesDoTexto(texto).map((f) => texto.slice(f.de, f.ate));

describe("onde a frase acaba (modo foco; pendência 8)", () => {
  it("acaba em ponto, interrogação, exclamação e reticências, seguidos de espaço", () => {
    expect(dividir("Chove. Venta? Faz frio! Ninguém sai… Todos ficam.")).toEqual(["Chove.", "Venta?", "Faz frio!", "Ninguém sai…", "Todos ficam."]);
  });

  it("acaba no fim do parágrafo, com ou sem pontuação", () => {
    expect(dividir("Uma frase só.")).toEqual(["Uma frase só."]);
    expect(dividir("Sem ponto final")).toEqual(["Sem ponto final"]);
  });

  it("um ponto sem espaço depois não acaba a frase (1.2, www.apud.com, 3,5)", () => {
    expect(dividir("Na seção 1.2 vem o método. Depois, o site www.apud.com.br traz tudo.")).toEqual(["Na seção 1.2 vem o método.", "Depois, o site www.apud.com.br traz tudo."]);
  });

  it("reticências com três pontos e pontuação dupla acabam uma vez só", () => {
    expect(dividir("Será mesmo... Talvez?! Sim.")).toEqual(["Será mesmo...", "Talvez?!", "Sim."]);
  });

  it("a aspa, o parêntese ou o colchete que fecha vão com a frase", () => {
    expect(dividir("Disse: “Chega.” Saiu (sem dizer mais.) Voltou.")).toEqual(["Disse: “Chega.”", "Saiu (sem dizer mais.)", "Voltou."]);
  });

  it("não acaba depois das abreviaturas comuns do texto acadêmico", () => {
    for (const abreviatura of ABREVIATURAS.filter((a) => !a.includes(" "))) {
      const texto = `Ver ${abreviatura}. 15 do livro. Outra frase.`;
      expect(dividir(texto), abreviatura).toEqual([`Ver ${abreviatura}. 15 do livro.`, "Outra frase."]);
    }
  });

  it("não acaba depois de “et al.” nem de “etc.”", () => {
    expect(dividir("Segundo Silva et al. a prova é clara. Fim.")).toEqual(["Segundo Silva et al. a prova é clara.", "Fim."]);
    expect(dividir("Livros, revistas etc. entram na lista. Fim.")).toEqual(["Livros, revistas etc. entram na lista.", "Fim."]);
  });

  it("a abreviatura vale com maiúscula e com minúscula", () => {
    expect(dividir("Ver P. 10 e Pp. 12-14 do livro. Fim.")).toEqual(["Ver P. 10 e Pp. 12-14 do livro.", "Fim."]);
    expect(dividir("A Profa. Maria e o Prof. João vieram. Fim.")).toEqual(["A Profa. Maria e o Prof. João vieram.", "Fim."]);
    expect(dividir("Dr. Silva e Dra. Souza falaram. Fim.")).toEqual(["Dr. Silva e Dra. Souza falaram.", "Fim."]);
  });

  it("a abreviatura só vale como palavra inteira: “mapa.” e “capitulo.” acabam a frase", () => {
    // “pa” termina em “a”, e “n” de “bom.” não é a abreviatura “n.”: só a palavra inteira conta.
    expect(dividir("Olhe o mapa. Leia o capítulo. Esse é bom. Fim.")).toEqual(["Olhe o mapa.", "Leia o capítulo.", "Esse é bom.", "Fim."]);
    expect(dividir("Isso é um sinal. Aquilo é o final.")).toEqual(["Isso é um sinal.", "Aquilo é o final."]);
  });

  it("não acaba depois de um número de ordem com ponto (3., 1.2.)", () => {
    expect(dividir("Ver a 3. edição do livro. Fim.")).toEqual(["Ver a 3. edição do livro.", "Fim."]);
    expect(dividir("Seção 1.2. Método. Fim.")).toEqual(["Seção 1.2. Método.", "Fim."]);
  });

  it("um ano de quatro números no fim da frase acaba a frase", () => {
    expect(dividir("O livro saiu em 2019. A tese veio depois.")).toEqual(["O livro saiu em 2019.", "A tese veio depois."]);
  });

  it("a marca da citação não acaba a frase, nem o que vem logo depois dela", () => {
    const m = "￼";
    // “Silva (2019, p. 15) afirma.” — a citação é uma peça só no texto; o ponto de dentro dela nem aparece aqui.
    expect(dividir(`Como ${m} afirma. Outra ${m}. Fim.`)).toEqual([`Como ${m} afirma.`, `Outra ${m}.`, "Fim."]);
    expect(dividir(`A obra ${m} diz que sim, e ${m} também.`)).toEqual([`A obra ${m} diz que sim, e ${m} também.`]);
  });

  it("espaços sobrando no começo, no meio e no fim não entram nas frases", () => {
    expect(frasesDoTexto("  Um.   Dois.  ")).toEqual([
      { de: 2, ate: 5 },
      { de: 8, ate: 13 },
    ]);
  });

  it("texto vazio ou só de espaços não tem frase", () => {
    expect(frasesDoTexto("")).toEqual([]);
    expect(frasesDoTexto("   ")).toEqual([]);
  });

  it("o espaço sem quebra e a quebra de linha separam como o espaço comum", () => {
    expect(dividir("Um.\u00a0Dois.\nTrês.")).toEqual(["Um.", "Dois.", "Três."]);
  });
});

describe("a frase do cursor", () => {
  const texto = "Primeira frase. Segunda frase aqui? Terceira.";
  const frases = frasesDoTexto(texto);

  it("o cursor dentro de uma frase é daquela frase", () => {
    expect(fraseDoCursor(texto, 3)).toEqual(frases[0]);
    expect(fraseDoCursor(texto, 20)).toEqual(frases[1]);
    expect(fraseDoCursor(texto, 40)).toEqual(frases[2]);
  });

  it("o cursor colado no começo e no fim da frase é dela", () => {
    expect(fraseDoCursor(texto, 0)).toEqual(frases[0]);
    expect(fraseDoCursor(texto, frases[0].ate)).toEqual(frases[0]);
    expect(fraseDoCursor(texto, frases[1].de)).toEqual(frases[1]);
    expect(fraseDoCursor(texto, texto.length)).toEqual(frases[2]);
  });

  it("o cursor no espaço entre duas frases fica com a de antes, até a pessoa começar a próxima", () => {
    // “Primeira frase. |Segunda”: a posição 15 é o espaço; a 16 é o começo da segunda.
    expect(fraseDoCursor(texto, 15)).toEqual(frases[0]);
    expect(fraseDoCursor(texto, 16)).toEqual(frases[1]);
    // Depois de escrever “Primeira frase. ” sem mais nada, o cursor ainda está na primeira.
    expect(fraseDoCursor("Primeira frase. ", 16)).toEqual({ de: 0, ate: 15 });
  });

  it("o cursor antes do primeiro texto fica com a primeira frase", () => {
    expect(fraseDoCursor("   Olá.", 1)).toEqual({ de: 3, ate: 7 });
  });

  it("sem frase, sem resultado", () => {
    expect(fraseDoCursor("", 0)).toBeNull();
    expect(fraseDoCursor("  ", 1)).toBeNull();
  });
});
