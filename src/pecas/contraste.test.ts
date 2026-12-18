import { describe, expect, it } from "vitest";
import { CORES, contraste, misturar, type Tema } from "./contraste";

// O contraste dos pares de cor que as peças usam, nos dois temas: o texto fica em 4,5:1 ou mais, e a borda de controle
// (e o ícone, e o contorno de foco) em 3:1 ou mais. Cada par vem de um arquivo de src/estilo/pecas-*.css ou de uma tela
// refeita na etapa 6 (moldura.css, R6a; na R6m-1: janelas-da-escrita, janelinhas-do-texto, configuracoes-dados,
// notas-e-fora-da-norma e abertura-adicionar, que só usam pares de texto, texto-2, superficie, campo, destaque e perigo).
// O amarelo do campo que falta (falta-faixa; desde a R6j, o ponto depois do nome do campo) fica abaixo de 3:1 no claro de
// propósito, decisão do Francisco (16/12/2026): ele não é borda de controle, e o "[revista]" e a linha "Faltam: …" dizem o
// que falta.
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
  ["texto", "escolhida"], // a opção escolhida na faixa
  ["destaque", "hover-marcado"], // a linha marcada do menu com o mouse em cima (R6a: o hover-marcado do escuro mudou para passar)
  ["texto-2", "hover-marcado"], // o atalho nela
  ...PASTAS.map((p): [Lado, Lado] => [`pasta-${p}`, `pasta-${p}-fundo`]), // a etiqueta da pasta
  // A moldura da tela de escrita (R6a, moldura.css): o selo do modelo e o título marcado da Estrutura (destaque sobre
  // marcado e hover-marcado, já acima), o nome do trabalho e os menus (texto sobre superficie, hover e marcado), a barra de
  // estado (texto-2 sobre superficie, perigo no "Não salvo") e o que fica sobre a moldura da Prévia.
  ["texto", "moldura-previa"],
  ["texto-2", "moldura-previa"],
  // A Prévia (R6e, previa.css): o "Página 3 de 12" e o "atualizando" (texto-2 sobre superficie), a frase do carregando
  // (texto-2 sobre moldura-previa, acima), o aviso (falta-letra sobre falta-fundo, acima) e o erro de montagem.
  ["perigo", "hover-perigo"],
  // O texto e os blocos (R6b, texto-do-editor.css): a citação no texto (letra destaque no fundo citacao), o rótulo do bloco
  // na margem e a contagem de palavras (texto-2 sobre fundo, já acima), a nota que falta dado (falta-letra sobre
  // falta-fundo, já acima) e a citação com aviso grave (perigo sobre hover-perigo, já acima).
  ["destaque", "citacao"],
  ["texto", "citacao"],
  // A tela Trabalhos (R6f, trabalhos.css): o nome na folha em branco; a linha da lista com o mouse e a escolhida (texto e
  // texto-2 sobre hover-linha e marcado); a aba aberta e "Selecionar" aceso (destaque sobre marcado, acima).
  ["folha-letra", "folha"],
  ["texto", "hover-linha"],
  ["texto-2", "hover-linha"],
  // Novo trabalho, Importar e Exportar (R6g, comecar.css e exportar.css): o quadro do arquivo e as linhas do "O que veio"
  // (texto e texto-2 sobre hover-linha e superficie, já acima), o título e as seções da folha (folha-letra sobre folha, acima).
  // A tabela e a figura (R6c, tabela-e-figura.css): a letra da célula do cabeçalho; a das outras células, a legenda e a
  // fonte (texto e texto-2 sobre superficie), a célula selecionada (texto sobre marcado), a figura sem imagem (falta-letra
  // sobre falta-fundo) e o número errado da janelinha das larguras (perigo sobre superficie) já estão acima.
  ["texto", "tabela-cabecalho"],
  // A Abertura (R6c, abertura.css): os cartões em superficie (texto, texto-2 e o nome selecionado em destaque, acima), o
  // "+" (sobre-destaque sobre destaque, acima), a etiqueta do cartão (texto-2 sobre etiqueta, acima) e o aviso da logo
  // que falta e do título curto que passou do limite, em falta-letra direto no cartão.
  ["falta-letra", "superficie"],
  // O modo foco (R6d, modo-foco.css): a frase do cursor (texto sobre fundo), o resto do parágrafo (texto-2 sobre fundo) e a
  // citação na frase do cursor (destaque sobre fundo, o único novo) passam em 4,5:1. Os outros parágrafos (foco-outros) e a
  // citação fora da frase (foco-citacao-fora) ficam abaixo de 4,5:1 de propósito (como no iA Writer): têm teste à parte, abaixo.
  ["destaque", "fundo"],
  // O Localizar (R6d, localizar.css): a letra do texto sobre as palavras achadas. (Sobre a atual, `achado-atual`: teste à parte.)
  ["texto", "achado"],
  // As Preferências e a tela Modelos (R6h, preferencias.css e modelos.css): as linhas em superficie (texto e texto-2,
  // acima), o quadro De/Para da troca e o do arquivo importado (texto e texto-2 sobre hover-linha, acima), o erro (perigo
  // sobre superficie, acima), a área de soltar o arquivo (destaque sobre marcado, acima) e o "Usado em", que é uma
  // ligação em destaque na linha com o mouse em cima.
  ["destaque", "hover-linha"],
  // Citar (R6i, citar.css): o "Na norma" da janelinha e da lista do "@" (texto-2, texto e destaque sobre citacao); o aviso de
  // apagar a obra na gaveta (texto sobre hover-perigo). O resto (texto e texto-2 sobre superficie, hover, marcado e
  // hover-marcado; destaque sobre marcado e hover-marcado) já está acima.
  ["texto-2", "citacao"],
  ["texto", "hover-perigo"],
  // As obras (R6j, obras.css): a obra aberta no lugar, na Biblioteca (texto e texto-2 sobre hover, acima; "Usada em" em
  // destaque sobre hover, acima); a referência pronta e "Como fica" (texto e texto-2 sobre tabela-cabecalho); o que falta
  // entre colchetes (falta-letra sobre falta-fundo, acima); a busca da obra com a resposta (texto sobre marcado, acima) e
  // o campo parado enquanto busca (texto-2 sobre apagado-fundo); o erro da busca (perigo sobre hover-perigo, acima).
  ["texto-2", "tabela-cabecalho"],
  ["texto-2", "apagado-fundo"],
  // O Editor de modelo (R6l, editor-de-modelo.css): nenhum par novo. O índice e as regras usam texto e texto-2 sobre superficie
  // e hover; o elemento que o modelo muda e o aberto, destaque sobre superficie, hover, marcado e hover-marcado; o "Alterado",
  // destaque sobre marcado; as notas, texto-2 sobre superficie e fundo; o erro, perigo sobre superficie; o nome do arquivo no
  // quadro da imagem de fundo, folha-letra sobre folha. Todos já estão acima.
  // As obras que sobraram, as conferências e o Sobre (R6m-2, importar-obras.css, conferencia.css, sobre.css e
  // controles-da-janela.css): nenhum par novo. A janela Importar, as listas da conferência e o Sobre usam texto e texto-2
  // sobre superficie; o "já está" é a Etiqueta; o alerta da obra e o aviso do cartão da citação, falta-letra sobre
  // falta-fundo; a licença inteira do Sobre, texto sobre fundo; o endereço, destaque sobre superficie; os controles da
  // janela, texto sobre hover e sobre-perigo sobre perigo (o Fechar com o mouse). Todos já estão acima.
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
  ["destaque", "escolhida"], // o ícone da opção escolhida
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
  ["icone", "moldura-previa"], // os botões de ícone sobre a moldura da Prévia (R6a)
  // A tela Trabalhos (R6f): o quadrado da pasta (no claro, o desenho forte sobre o fundo suave; no escuro, o desenho na
  // cor do fundo sobre a cor cheia); o círculo de Selecionar sobre a prévia; a lupa da busca.
  ...PASTAS.map((p): [Lado, Lado] => [`pasta-${p}`, `pasta-${p}-fundo`]),
  ...PASTAS.map((p): [Lado, Lado] => ["fundo", `pasta-${p}`]),
  // O círculo sobre a prévia (a folha branca, nos dois temas) leva um anel de 2 px em superficie: o par que conta é o
  // destaque sobre superficie (acima), e não sobre a folha, que no escuro ficaria abaixo de 3:1.
  ["icone", "campo"],
  ["icone", "hover-linha"], // o ícone do arquivo, em Importar (R6g)
  // A célula do cursor (R6c): o contorno de 2 px em destaque, na célula comum (destaque sobre superficie, acima) e na do
  // cabeçalho.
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

  it("o Localizar: a letra sobre a palavra atual fica em 4,5:1 ou mais, como as outras letras (no escuro, #846512; R6e, pendência 32)", () => {
    for (const tema of ["claro", "escuro"] as const) {
      expect(contraste(valor(tema, "texto"), valor(tema, "achado-atual")), tema).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("o modo foco (R6d): os tons descem em ordem, e os dois apagados ficam acima de 2:1 (abaixo de 4,5:1 de propósito, como no iA Writer)", () => {
    for (const tema of TEMAS) {
      const sobre = (cor: string) => contraste(CORES[tema].get(cor)!, CORES[tema].get("fundo")!);
      expect(sobre("texto"), `${tema}: a frase`).toBeGreaterThan(sobre("texto-2"));
      expect(sobre("texto-2"), `${tema}: o resto do parágrafo`).toBeGreaterThan(sobre("foco-outros"));
      expect(sobre("foco-outros"), `${tema}: os outros parágrafos`).toBeGreaterThan(2);
      expect(sobre("foco-outros"), `${tema}: de propósito`).toBeLessThan(4.5);
      expect(sobre("foco-citacao-fora"), `${tema}: a citação fora da frase`).toBeGreaterThan(2);
      expect(sobre("foco-citacao-fora"), `${tema}: de propósito`).toBeLessThan(4.5);
      // A citação fora da frase continua se distinguindo do texto apagado ao lado dela.
      expect(CORES[tema].get("foco-citacao-fora")).not.toBe(CORES[tema].get("foco-outros"));
    }
  });

  it("a conta está certa: preto sobre branco é 21:1, e a borda de controle da ficha confere (3,5:1 e 4,0:1)", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contraste(CORES.claro.get("borda")!, CORES.claro.get("superficie")!)).toBeGreaterThan(3.4);
    expect(contraste(CORES.escuro.get("borda")!, CORES.escuro.get("superficie")!)).toBeGreaterThan(3.9);
  });
});
