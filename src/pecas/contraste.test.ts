import { describe, expect, it } from "vitest";
import { CORES, contraste, misturar, type Tema } from "./contraste";

// O contraste dos pares de cor que as peças usam, nos dois temas: o texto fica em 4,5:1 ou mais, e a borda de controle
// (e o ícone, e o contorno de foco) em 3:1 ou mais. Cada par vem de um arquivo de src/estilo/pecas-*.css.
// Fica de fora, por ser da ficha (R5e-2): no tema escuro, a linha marcada do menu com o mouse em cima (fundo hover-marcado)
// tem a letra em destaque a 4,38:1 e o atalho em texto-2 a 4,45:1, um pouco abaixo de 4,5:1; no claro passam. É a cor da
// ficha; o registro da R5e-2 leva o caso ao Francisco.
// Ficam de fora, de propósito: a peça sem poder mexer (apagado), que o WCAG isenta; e as linhas que só separam
// (linha, linha-leve), que a ficha deixa abaixo de 3:1.

const TEMAS: Tema[] = ["claro", "escuro"];
const PASTAS = ["azul", "verde", "ambar", "rosa", "violeta", "petroleo"];

/** Um lado do par: o nome de uma cor do tema, ou uma mistura (color-mix) das que o estilo faz. */
type Lado = string | { mistura: [string, number, string] };
const valor = (tema: Tema, lado: Lado): string => (typeof lado === "string" ? CORES[tema].get(lado)! : misturar(CORES[tema].get(lado.mistura[0])!, lado.mistura[1], CORES[tema].get(lado.mistura[2])!));
const nome = (lado: Lado) => (typeof lado === "string" ? lado : `${lado.mistura[0]} ${lado.mistura[1]}% + ${lado.mistura[2]}`);

/** [letra, fundo] */
const TEXTO: [Lado, Lado][] = [
  ["texto", "superficie"],
  ["texto", "fundo"],
  ["texto", "campo"],
  ["texto", "hover"], // o botão comum e o quieto com o mouse; a opção da faixa com o mouse
  ["texto", "hover-marcado"], // apertado
  ["texto-2", "superficie"],
  ["texto-2", "fundo"],
  ["texto-2", "campo"],
  ["texto-2", "hover"], // as opções da faixa, a descrição na linha com o mouse
  ["texto-2", "etiqueta"], // a etiqueta cinza e a marca de estado
  ["destaque", "marcado"], // a marca aberta, o ícone ligado
  ["destaque", "superficie"],
  ["sobre-destaque", "destaque"], // o botão principal e o ✓
  ["sobre-destaque", "interruptor-hover"], // com o mouse
  ["sobre-destaque", { mistura: ["interruptor-hover", 88, "texto"] }], // apertado
  ["sobre-perigo", "perigo"],
  ["sobre-perigo", { mistura: ["perigo", 88, "texto"] }], // com o mouse
  ["sobre-perigo", { mistura: ["perigo", 76, "texto"] }], // apertado
  ["falta-letra", "falta-fundo"], // a etiqueta amarela
  // As peças que flutuam (R5e-2): o menu, a janelinha, a janela, o aviso, a dica e o "?"
  ["perigo", "superficie"], // a linha perigosa do menu
  ["perigo", "hover-perigo"], // com o mouse
  ["destaque", "hover"], // o "ir até", a ação do aviso e o botão aceso, com o mouse em cima
  ["texto-2", "marcado"], // o atalho na linha marcada
  ["texto", "marcado"],
  ["texto", { mistura: ["superficie", 88, "texto"] }], // a opção escolhida na faixa, no escuro (no claro vale texto sobre superficie)
  ...PASTAS.map((p): [Lado, Lado] => [`pasta-${p}`, `pasta-${p}-fundo`]), // a etiqueta da pasta
];

/** [borda, fundo]: as bordas de controle, os ícones e o contorno de foco (3:1) */
const CONTROLE: [Lado, Lado][] = [
  ["borda", "superficie"], // o botão comum, o círculo de Selecionar
  ["borda", "campo"], // o campo, o interruptor desligado
  ["borda", "fundo"],
  ["icone", "superficie"], // o botão de ícone parado
  ["icone", "fundo"],
  ["icone", "hover"], // com o mouse
  ["icone", "hover-marcado"],
  ["destaque", "hover-marcado"], // o ícone ligado, com o mouse
  ["borda", "hover"], // o círculo de Selecionar com o mouse
  ["destaque", "superficie"], // o contorno de foco, a borda do campo com o foco, o anel do círculo
  ["destaque", "fundo"],
  ["destaque", "campo"],
  ["destaque", "hover"],
  ["perigo", "superficie"], // o ícone perigoso
  ["perigo", "hover-perigo"],
  ["texto-2", "campo"], // a borda do interruptor desligado, com o mouse
  ["destaque", "campo"], // o interruptor ligado sobre o campo em volta
];

describe("o contraste das cores das peças comuns (R5e-1)", () => {
  it("o teste leu as cores dos dois temas", () => {
    for (const t of TEMAS) expect(CORES[t].size).toBeGreaterThan(50);
  });

  for (const tema of TEMAS) {
    it(`${tema}: o texto fica em 4,5:1 ou mais`, () => {
      const abaixo = TEXTO.map(([letra, fundo]) => ({ par: `${nome(letra)} sobre ${nome(fundo)}`, razao: contraste(valor(tema, letra), valor(tema, fundo)) })).filter((p) => p.razao < 4.5);
      expect(abaixo).toEqual([]);
    });

    it(`${tema}: a borda de controle, o ícone e o foco ficam em 3:1 ou mais`, () => {
      const abaixo = CONTROLE.map(([a, b]) => ({ par: `${nome(a)} sobre ${nome(b)}`, razao: contraste(valor(tema, a), valor(tema, b)) })).filter((p) => p.razao < 3);
      expect(abaixo).toEqual([]);
    });
  }

  it("a conta está certa: preto sobre branco é 21:1, e a borda de controle da ficha confere (3,5:1 e 4,0:1)", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contraste(CORES.claro.get("borda")!, CORES.claro.get("superficie")!)).toBeGreaterThan(3.4);
    expect(contraste(CORES.escuro.get("borda")!, CORES.escuro.get("superficie")!)).toBeGreaterThan(3.9);
  });
});
