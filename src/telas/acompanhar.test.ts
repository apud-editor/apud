import { describe, expect, it } from "vitest";
import { alturaNaPrevia, folhasNoDesenho, lugarDoBloco, paginasDasDeitadas, pontoDaRolagem, rolagemDoPonto, rolagemPara, rotuloDaPagina, type PosicaoDoBloco } from "./acompanhar";

const posicoes: PosicaoDoBloco[] = [
  [0, 1, 85],
  [1, 1, 300],
  [3, 2, 90],
  [6, 3, 120],
];

describe("prévia acompanhando o cursor", () => {
  it("acha a página e a altura do bloco do cursor", () => {
    expect(lugarDoBloco(posicoes, 0)).toEqual({ pagina: 1, y: 85 });
    expect(lugarDoBloco(posicoes, 3)).toEqual({ pagina: 2, y: 90 });
    expect(lugarDoBloco(posicoes, 6)).toEqual({ pagina: 3, y: 120 });
  });
  it("bloco sem marca (parágrafo vazio) fica onde está o último marcado antes dele", () => {
    expect(lugarDoBloco(posicoes, 2)).toEqual({ pagina: 1, y: 300 });
    expect(lugarDoBloco(posicoes, 10)).toEqual({ pagina: 3, y: 120 });
  });
  it("o parágrafo vazio depois de uma figura que sai no fim do trabalho fica com o texto de cima, e a figura é achada lá (R27o-7)", () => {
    const comNoFim: PosicaoDoBloco[] = [[0, 1, 85], [1, 1, 200], [4, 1, 400], [5, 2, 90], [2, 6, 90]];
    expect(lugarDoBloco(comNoFim, 3)).toEqual({ pagina: 1, y: 200 });
    expect(lugarDoBloco(comNoFim, 2)).toEqual({ pagina: 6, y: 90 });
    // Em duas colunas, o que vem depois pode estar mais alto na mesma página.
    expect(lugarDoBloco([[0, 1, 700], [2, 1, 90]], 1)).toEqual({ pagina: 1, y: 700 });
  });
  it("sem marcas, não acompanha", () => {
    expect(lugarDoBloco([], 3)).toBeNull();
  });
  it("antes do primeiro bloco marcado, vai para o primeiro", () => {
    expect(lugarDoBloco([[2, 4, 70]], 0)).toEqual({ pagina: 4, y: 70 });
  });
  it("soma as páginas de cima e os espaços entre elas", () => {
    expect(alturaNaPrevia([842, 842, 842], 16, 1, 85)).toBe(85);
    expect(alturaNaPrevia([842, 842, 842], 16, 3, 120)).toBe(842 + 16 + 842 + 16 + 120);
  });
  it("só rola quando o ponto não está à vista, e o põe a um terço da altura", () => {
    expect(rolagemPara(500, 300, 600)).toBeNull();
    expect(rolagemPara(1500, 300, 600)).toBe(1300);
    expect(rolagemPara(100, 900, 600)).toBe(0);
  });
});

describe("a Prévia não se perde quando muda de largura (R8d, linha 60 da lista final)", () => {
  it("o ponto guardado em pt volta ao mesmo lugar com outra escala", () => {
    // A 1×, rolagem 5000 e 600 px visíveis: o ponto a um terço fica em (5000 + 200 - 24) pt.
    const ponto = pontoDaRolagem(5000, 600, 24, 1);
    expect(ponto).toBe(5176);
    // "Ampliar" (escala 1,4): a mesma altura do desenho continua a um terço da altura visível.
    const ampliada = rolagemDoPonto(ponto, 600, 24, 1.4);
    expect(pontoDaRolagem(ampliada, 600, 24, 1.4)).toBeCloseTo(ponto, 0);
    // "Reduzir" volta à rolagem de antes.
    expect(rolagemDoPonto(ponto, 600, 24, 1)).toBe(5000);
  });

  it("o jeito antigo (multiplicar a rolagem pela razão das larguras) erra a página; o ponto não erra", () => {
    // Com o topo do desenho e o terço da altura, multiplicar a rolagem pela razão leva a outro ponto do desenho.
    const antes = 5000;
    const multiplicada = antes * 1.4;
    expect(pontoDaRolagem(multiplicada, 600, 24, 1.4)).not.toBeCloseTo(pontoDaRolagem(antes, 600, 24, 1), 0);
    expect(pontoDaRolagem(rolagemDoPonto(pontoDaRolagem(antes, 600, 24, 1), 600, 24, 1.4), 600, 24, 1.4)).toBeCloseTo(
      pontoDaRolagem(antes, 600, 24, 1),
      0,
    );
  });

  it("perto do começo a rolagem não fica negativa", () => {
    expect(rolagemDoPonto(10, 600, 24, 1)).toBe(0);
  });
});

describe("o número da página no alto da Prévia (R8d, linha 61 da lista final)", () => {
  it("o número impresso primeiro, e a conta das folhas depois", () => {
    expect(rotuloDaPagina(18, 33, [[4, "3"], [18, "17"]])).toBe("Página 17 · folha 18 de 33");
  });
  it("quando os dois são iguais, um só", () => {
    expect(rotuloDaPagina(5, 33, [[5, "5"]])).toBe("Folha 5 de 33");
  });
  it("folha sem número (a capa, a folha de rosto): um só", () => {
    expect(rotuloDaPagina(1, 33, [[4, "3"]])).toBe("Folha 1 de 33");
    expect(rotuloDaPagina(3, 33, [])).toBe("Folha 3 de 33");
  });
  it("número em romanos também vale", () => {
    expect(rotuloDaPagina(3, 33, [[3, "iii"]])).toBe("Página iii · folha 3 de 33");
  });
});

describe("a página deitada na Prévia (R26a)", () => {
  const emPe = { largura: 596, altura: 842 };
  const deitada = { largura: 842, altura: 596 };

  it("a folha deitada fica na largura das outras, e as em pé não encolhem", () => {
    const { largura, altura, folhas } = folhasNoDesenho([emPe, deitada, emPe], 16);
    expect(largura).toBe(596);
    expect(folhas.map((f) => f.escala)).toEqual([1, 596 / 842, 1]);
    expect(folhas.every((f) => f.largura === 596)).toBe(true);
    const naTela = 596 * (596 / 842);
    expect(folhas[1]).toMatchObject({ topo: 858, altura: naTela });
    expect(folhas[2].topo).toBeCloseTo(858 + naTela + 16);
    expect(altura).toBeCloseTo(858 + naTela + 16 + 842);
  });
  it("sem folha deitada, a conta é a de sempre", () => {
    expect(folhasNoDesenho([emPe, emPe], 16)).toEqual({ largura: 596, altura: 1700, folhas: [{ topo: 0, largura: 596, altura: 842, escala: 1 }, { topo: 858, largura: 596, altura: 842, escala: 1 }] });
    expect(folhasNoDesenho([], 16)).toEqual({ largura: 0, altura: 0, folhas: [] });
  });

  const b = (...desenho: string[]) => desenho.map((x) => (x === "D" ? { deitada: true as const } : {}));
  it("conta as páginas de cada folha: da primeira marca dela até a página em pé seguinte", () => {
    const papeis = [emPe, deitada, deitada, deitada, emPe, deitada];
    expect(paginasDasDeitadas(b("e", "D", "D", "e", "D"), [[0, 1, 80], [1, 2, 80], [2, 4, 80], [3, 5, 80], [4, 6, 80]], papeis)).toEqual([3, 1]);
  });
  it("duas folhas seguidas no papel (a linha vazia entre elas não sai) se separam pela marca da segunda", () => {
    expect(paginasDasDeitadas(b("D", "e", "D"), [[0, 1, 80], [2, 3, 80]], [deitada, deitada, deitada])).toEqual([2, 1]);
  });
  it("no fim do trabalho, a ordem do PDF não é a do texto: a tabela vem antes da figura (R27o-7)", () => {
    expect(paginasDasDeitadas(b("D", "e", "D"), [[1, 1, 80], [2, 2, 80], [0, 3, 80]], [emPe, deitada, deitada])).toEqual([1, 1]);
  });
  it("a folha vazia não sai (zero), e a quebra que ficou na página em pé não conta", () => {
    expect(paginasDasDeitadas(b("e", "D", "e", "D", "D"), [[0, 1, 80], [2, 1, 90], [3, 1, 95], [4, 2, 80]], [emPe, deitada])).toEqual([0, 1]);
    expect(paginasDasDeitadas(b("e"), [[0, 1, 80]], [emPe])).toEqual([]);
  });
});
