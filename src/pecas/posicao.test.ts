import { describe, expect, it } from "vitest";
import { alturaDaPeca, naLinha, noPonto, posicionar } from "./posicao";

const janela = { largura: 1000, altura: 700 };
const botao = { left: 100, top: 100, right: 180, bottom: 132 };
const base = { janela, folga: 4, margem: 8 };

describe("onde uma peça que flutua se põe", () => {
  it("abre embaixo do botão, alinhada pela esquerda dele", () => {
    const p = posicionar({ ...base, ancora: botao, peca: { largura: 200, altura: 300 } });
    expect(p).toMatchObject({ left: 100, top: 136, paraCima: false, alinhadaADireita: false });
    expect(p.alturaMaxima).toBe(700 - 8 - 136);
  });

  it("se não couber à direita, alinha pela borda direita do botão", () => {
    const perto = { left: 900, top: 100, right: 980, bottom: 132 };
    const p = posicionar({ ...base, ancora: perto, peca: { largura: 272, altura: 200 } });
    expect(p.alinhadaADireita).toBe(true);
    expect(p.left).toBe(980 - 272);
  });

  it("nunca sai pela esquerda: numa janela mais estreita que a peça, vale a margem", () => {
    const p = posicionar({ ...base, ancora: botao, peca: { largura: 400, altura: 100 }, janela: { largura: 300, altura: 700 } });
    expect(p.left).toBe(8);
  });

  it("se não couber embaixo e couber em cima, abre para cima, com a folga", () => {
    const baixo = { left: 100, top: 600, right: 180, bottom: 632 };
    const p = posicionar({ ...base, ancora: baixo, peca: { largura: 200, altura: 300 } });
    expect(p.paraCima).toBe(true);
    expect(p.top).toBe(600 - 4 - 300);
  });

  it("se não couber em nenhum lado, fica do lado com mais espaço, com a altura limitada (a lista rola por dentro)", () => {
    const meio = { left: 100, top: 300, right: 180, bottom: 332 };
    const p = posicionar({ ...base, ancora: meio, peca: { largura: 200, altura: 900 } });
    // embaixo: 700 - 8 - 336 = 356; em cima: 300 - 4 - 8 = 288
    expect(p.paraCima).toBe(false);
    expect(p.alturaMaxima).toBe(356);
    expect(p.top).toBe(336);
  });

  it("o cursor é um âncora sem tamanho: a peça abre embaixo e à direita dele, ou à esquerda se não couber", () => {
    const a = posicionar({ ...base, ancora: noPonto(200, 200), peca: { largura: 160, altura: 120 } });
    expect(a).toMatchObject({ left: 200, top: 204 });
    const b = posicionar({ ...base, ancora: noPonto(950, 200), peca: { largura: 160, altura: 120 } });
    expect(b.left).toBe(950 - 160);
  });

  it("com a beira de cima (o cabeçalho), o espaço em cima termina nela (R8e)", () => {
    const baixo = { left: 100, top: 600, right: 180, bottom: 632 };
    const p = posicionar({ ...base, ancora: baixo, peca: { largura: 200, altura: 700 }, topo: 72 });
    // em cima: 600 − 4 − 8 − 72 = 516; embaixo: 700 − 8 − 636 = 56
    expect(p.paraCima).toBe(true);
    expect(p.alturaMaxima).toBe(516);
    expect(p.top).toBe(80);
  });
});

describe("a lista encosta na linha em que se digita (R14a)", () => {
  const linha = naLinha({ x: 300, y: 646, acima: 614 });

  it("o retângulo vai do alto ao pé da linha", () => {
    expect(linha).toEqual({ left: 300, top: 620, right: 300, bottom: 640 });
  });

  it("aberta para cima, termina 4 px acima da linha, sem a cobrir", () => {
    const p = posicionar({ ...base, ancora: linha, peca: { largura: 200, altura: 300 } });
    expect(p.paraCima).toBe(true);
    expect(p.top + 300).toBe(620 - 4);
  });

  it("a peça já cortada na altura máxima dela encosta na âncora (a conta recebe a altura cortada)", () => {
    const altura = alturaDaPeca(900, 320);
    expect(altura).toBe(320);
    const p = posicionar({ ...base, ancora: linha, peca: { largura: 200, altura } });
    expect(p.top + altura).toBe(620 - 4);
    expect(alturaDaPeca(900)).toBe(900);
  });
});

describe("a lista que se escreve no texto não troca de lado (R18b)", () => {
  // A linha no meio da tela: embaixo cabem 344 px, e em cima 310.
  const linha = { left: 100, top: 322, right: 100, bottom: 344 };
  const lista = (altura: number, lado?: "cima" | "baixo") => posicionar({ ...base, ancora: linha, peca: { largura: 280, altura }, alturaParaOLado: 420, ...(lado ? { lado } : {}) });

  it("escolhe pela maior altura que pode ter, e não pela de agora", () => {
    const perto = { ...linha, top: 402, bottom: 424 };
    expect(posicionar({ ...base, ancora: perto, peca: { largura: 280, altura: 120 }, alturaParaOLado: 420 }).paraCima).toBe(true);
    expect(lista(120).paraCima).toBe(false);
  });

  it("aberta para cima, encolhe com o pé junto da linha, mesmo que já coubesse embaixo", () => {
    for (const altura of [300, 120, 40]) {
      const p = lista(altura, "cima");
      expect(p.paraCima).toBe(true);
      expect(p.top + altura).toBe(linha.top - base.folga);
    }
  });
});
