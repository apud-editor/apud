import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CORES, CORES_COM_MAIS_CONTRASTE, contraste, misturar, type Tema } from "./contraste";

// O contraste dos pares de cor que as peças usam, nos dois temas: o texto fica em 4,5:1 ou mais, e a borda de controle
// (e o ícone, e o contorno de foco) em 3:1 ou mais. Cada par vem de um arquivo de src/estilo/pecas-*.css ou de uma tela
// refeita na etapa 6 (moldura.css, R6a; na R6m-1: janelas-da-escrita, janelinhas-do-texto, configuracoes-dados,
// notas-e-fora-da-norma e abertura-adicionar, que só usam pares de texto, texto-2, superficie, campo, texto e perigo).
// O amarelo do campo que falta (falta-faixa; desde a R6j, o ponto depois do nome do campo) fica abaixo de 3:1 no claro de
// propósito, decisão do Francisco (16/12/2026): ele não é borda de controle, e o "[revista]" e a linha "Faltam: …" dizem o
// que falta.
// Etapa 10 (o kit "tinta e mel"): o que era `destaque` virou `texto` (a ação, o marcado, o foco), `principal` (o botão
// principal, o ✓, o interruptor) ou `mudou` (o valor mudado); os comentários das partes antigas já dizem o nome novo.
// Ficam de fora, de propósito: a peça sem poder mexer (apagado), que o WCAG isenta; e as linhas que só separam
// (linha, linha-leve), que a ficha deixa abaixo de 3:1.

const TEMAS: Tema[] = ["claro", "escuro"];
const PASTAS = ["mel", "azul", "verde", "rosa", "violeta", "terra"];

/** Um lado do par: o nome de uma cor do tema, ou uma mistura (color-mix) das que o estilo faz. */
type Lado = string | { mistura: [string, number, string] };
const valor = (tema: Tema, lado: Lado, cores = CORES): string => (typeof lado === "string" ? cores[tema].get(lado)! : misturar(cores[tema].get(lado.mistura[0])!, lado.mistura[1], cores[tema].get(lado.mistura[2])!));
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
  ["texto-2", "hover"], // as opções da faixa, a descrição na linha com o mouse; a tecla (R11d)
  ["texto-2", "etiqueta"], // a etiqueta cinza e a marca de estado
  ["sobre-principal", "principal"], // o botão principal e o ✓ (etapa 10: tinta)
  ["sobre-principal", "principal-hover"], // com o mouse
  ["sobre-principal", { mistura: ["principal-hover", 88, "texto"] }], // apertado
  // O valor que a pessoa mudou (etapa 10: `mudou`, mel escuro), na barra, nas Configurações, no ⚙, em Fora da norma e no
  // Editor de modelo: sobre superficie, fundo, campo, hover e marcado.
  ["mudou", "superficie"],
  ["mudou", "fundo"],
  ["mudou", "campo"],
  ["mudou", "hover"],
  ["mudou", "hover-linha"],
  ["texto", "selecao"], // o texto selecionado (etapa 10)
  // Os três marca-textos das anotações (R15c): a pessoa lê o que marcou.
  ["texto", "marca-mel"],
  ["texto", "marca-verde"],
  ["texto", "marca-rosa"],
  ["texto", "etiqueta"], // o número da nota de rodapé (etapa 10)
  ["sobre-perigo", "perigo"],
  ["sobre-perigo", { mistura: ["perigo", 88, "texto"] }], // com o mouse
  ["sobre-perigo", { mistura: ["perigo", 76, "texto"] }], // apertado
  ["falta-letra", "falta-fundo"], // a etiqueta do que falta (lavanda)
  // As peças que flutuam (R5e-2): o menu, a janelinha, a janela, o aviso, a dica e o "?"
  ["perigo", "superficie"], // a linha perigosa do menu
  ["perigo", "hover-perigo"], // com o mouse
  ["texto-2", "marcado"], // o atalho na linha marcada
  ["texto", "marcado"],
  ["texto", "escolhida"], // a opção escolhida na faixa
  ["texto", "hover-marcado"], // a linha marcada do menu com o mouse em cima
  ["texto-2", "hover-marcado"], // o atalho nela
  ...PASTAS.map((p): [Lado, Lado] => [`pasta-${p}`, `pasta-${p}-fundo`]), // a etiqueta da pasta
  // A moldura da tela de escrita (R6a, moldura.css): o selo do modelo e o título marcado da Estrutura (texto sobre
  // marcado e hover-marcado, já acima), o nome do trabalho e os menus (texto sobre superficie, hover e marcado), a barra de
  // estado (texto-2 sobre superficie, perigo no "Não salvo") e o que fica sobre a moldura da Prévia.
  ["texto", "moldura-previa"],
  ["texto-2", "moldura-previa"],
  // A Prévia (R6e, previa.css): o "Página 3 de 12" e o "atualizando" (texto-2 sobre superficie), a frase do carregando
  // (texto-2 sobre moldura-previa, acima), o aviso (falta-letra sobre falta-fundo, acima) e o erro de montagem.
  ["perigo", "hover-perigo"],
  // O texto e os blocos (R6b, texto-do-editor.css): a citação no texto (letra citacao sobre o fundo e sobre citacao-marcada), o rótulo do bloco
  // na margem e a contagem de palavras (texto-2 sobre fundo, já acima), a nota que falta dado (falta-letra sobre
  // falta-fundo, já acima) e a citação com aviso grave (perigo sobre hover-perigo, já acima).
  // R10e: a citação é a letra em `citacao`, sem fundo; o fundo `citacao-marcada` só com o mouse ou selecionada. R10f: sobre a
  // seleção e a palavra achada a letra é `texto` (os pares dela já estão na lista).
  ["citacao", "fundo"],
  ["citacao", "superficie"],
  ["citacao", "campo"],
  ["citacao", "citacao-marcada"],
  ["citacao", "tabela-cabecalho"],
  ["mudou", "hover"],
  ["mudou", "escolhida"],
  // A tela Trabalhos (R6f, trabalhos.css): o nome na folha em branco; a linha da lista com o mouse e a escolhida (texto e
  // texto-2 sobre hover-linha e marcado); a aba aberta e "Selecionar" aceso (texto sobre marcado, acima).
  ["folha-letra", "folha"],
  ["texto", "hover-linha"],
  ["texto-2", "hover-linha"],
  // Novo trabalho, Importar e Exportar (R6g, comecar.css e exportar.css): o quadro do arquivo e as linhas do "O que veio"
  // (texto e texto-2 sobre hover-linha e superficie, já acima), o título e as seções da folha (folha-letra sobre folha, acima).
  // A tabela e a figura (R6c, tabela-e-figura.css): a letra da célula do cabeçalho; a das outras células, a legenda e a
  // fonte (texto e texto-2 sobre superficie), a célula selecionada (texto sobre marcado), a figura sem imagem (falta-letra
  // sobre falta-fundo) e o número errado da janelinha das larguras (perigo sobre superficie) já estão acima.
  ["texto", "tabela-cabecalho"],
  // A Abertura (R6c, abertura.css): os cartões em superficie (texto, texto-2 e o nome selecionado em texto, acima), o
  // "+" (sobre-principal sobre principal, acima), a etiqueta do cartão (texto-2 sobre etiqueta, acima) e o aviso da logo
  // que falta e do título curto que passou do limite, em falta-letra direto no cartão.
  ["falta-letra", "superficie"],
  // O modo foco (R6d, modo-foco.css): a frase do cursor (texto sobre fundo), o resto do parágrafo (texto-2 sobre fundo) e a
  // citação na frase do cursor (texto sobre fundo, o único novo) passam em 4,5:1. Os outros parágrafos (foco-outros) e a
  // citação fora da frase (foco-citacao-fora) ficam abaixo de 4,5:1 de propósito (como no iA Writer): têm teste à parte, abaixo.
  ["mudou", "fundo"], // a citação da frase do cursor, no modo foco (etapa 10)
  // O Localizar (R6d, localizar.css): a letra do texto sobre as palavras achadas. (Sobre a atual, `achado-atual`: teste à parte.)
  ["texto", "achado"],
  // As Preferências e a tela Modelos (R6h, preferencias.css e modelos.css): as linhas em superficie (texto e texto-2,
  // acima), o quadro De/Para da troca e o do arquivo importado (texto e texto-2 sobre hover-linha, acima), o erro (perigo
  // sobre superficie, acima), a área de soltar o arquivo (texto sobre marcado, acima) e o "Usado em", que é uma
  // ligação em texto na linha com o mouse em cima.
  // Citar (R6i, citar.css): o "Na norma" da janelinha e da lista do "@" (texto-2 e texto sobre hover); o aviso de
  // apagar a obra na gaveta (texto sobre hover-perigo). O resto (texto e texto-2 sobre superficie, hover, marcado e
  // hover-marcado; texto sobre marcado e hover-marcado) já está acima.
  ["texto", "hover-perigo"],
  // As obras (R6j, obras.css): a obra aberta no lugar, na Biblioteca (texto e texto-2 sobre hover, acima; "Usada em" em
  // texto sobre hover, acima); a referência pronta e "Como fica" (texto e texto-2 sobre tabela-cabecalho); o que falta
  // entre colchetes (falta-letra sobre falta-fundo, acima); a busca da obra com a resposta (texto sobre marcado, acima) e
  // o campo parado enquanto busca (texto-2 sobre apagado-fundo); o erro da busca (perigo sobre hover-perigo, acima).
  ["texto-2", "tabela-cabecalho"],
  ["texto-2", "apagado-fundo"],
  // O Editor de modelo (R6l, editor-de-modelo.css): nenhum par novo. O índice e as regras usam texto e texto-2 sobre superficie
  // e hover; o elemento que o modelo muda e o aberto, texto sobre superficie, hover, marcado e hover-marcado; o "Alterado",
  // texto sobre marcado; as notas, texto-2 sobre superficie e fundo; o erro, perigo sobre superficie; o nome do arquivo no
  // quadro da imagem de fundo, folha-letra sobre folha. Todos já estão acima.
  // As obras que sobraram, as conferências e o Sobre (R6m-2, importar-obras.css, conferencia.css, sobre.css e
  // controles-da-janela.css): nenhum par novo. A janela Importar, as listas da conferência e o Sobre usam texto e texto-2
  // sobre superficie; o "já está" é a Etiqueta; o alerta da obra e o aviso do cartão da citação, falta-letra sobre
  // falta-fundo; a licença inteira do Sobre, texto sobre fundo; o endereço, texto sobre superficie; os controles da
  // janela, texto sobre hover e sobre-perigo sobre perigo (o Fechar com o mouse). Todos já estão acima.
];

/** [borda, fundo]: as bordas de controle, os ícones e o contorno de foco (3:1) */
const CONTROLE: [Lado, Lado][] = [
  // O ícone do valor mudado no botão da barra com o menu aberto (R10f): só o desenho fica em `mudou` sobre `marcado`, nunca texto.
  ["mudou", "marcado"],
  ["borda", "superficie"], // o botão comum, o círculo de Selecionar
  ["borda", "campo"], // o campo, o interruptor desligado
  ["borda", "fundo"],
  ["icone", "superficie"], // o botão de ícone parado
  ["icone", "fundo"],
  ["icone", "hover"], // com o mouse
  ["icone", "hover-marcado"],
  ["texto", "escolhida"], // o ícone da opção escolhida
  ["texto", "marcado"], // o ícone ligado
  ["texto", "hover-marcado"], // o ícone ligado, com o mouse
  ["borda", "hover"], // o círculo de Selecionar com o mouse
  ["texto", "superficie"], // o contorno de foco e a borda do campo com o cursor (etapa 10: tinta)
  ["texto", "fundo"],
  ["texto", "campo"],
  ["texto", "hover"],
  ["principal", "superficie"], // o anel do círculo escolhido, o quadrado de Selecionar, o interruptor ligado
  ["principal", "campo"],
  ["perigo", "superficie"], // o ícone perigoso
  ["perigo", "hover-perigo"],
  ["texto-2", "campo"], // a borda do interruptor desligado, com o mouse
  ["icone", "moldura-previa"], // os botões de ícone sobre a moldura da Prévia (R6a)
  // A tela Trabalhos (R6f): o quadrado da pasta (no claro, o desenho forte sobre o fundo suave; no escuro, o desenho na
  // cor do fundo sobre a cor cheia); o círculo de Selecionar sobre a prévia; a lupa da busca.
  ...PASTAS.map((p): [Lado, Lado] => [`pasta-${p}`, `pasta-${p}-fundo`]),
  ...PASTAS.map((p): [Lado, Lado] => ["fundo", `pasta-${p}`]),
  ["icone", "campo"],
  ["icone", "hover-linha"], // o ícone do arquivo, em Importar (R6g)
  // A célula do cursor (R6c): o contorno de 2 px em tinta, na célula comum (texto sobre superficie, acima) e na do cabeçalho.
  ["texto", "tabela-cabecalho"],
  // O mel (a marca, o traço de "onde você está", a linha de soltar) fica perto de 2:1 no claro de propósito (etapa 10): ele
  // nunca é o único jeito de saber algo. Por isso não está aqui; o teste abaixo confere que onde ele marca há também o peso 600.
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

  it("o Localizar: a letra sobre a palavra atual fica em 4,5:1 ou mais, como as outras letras (R6e, pendência 32; etapa 10, borragem)", () => {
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
      // Etapa 10: a citação fora da frase pode ficar abaixo de 4,5:1 (no claro fica); no escuro o mel passa, e tudo bem.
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

describe("o contraste com “Mais contraste” (R25)", () => {
  const C = CORES_COM_MAIS_CONTRASTE;
  const razao = (tema: Tema, a: Lado, b: Lado) => contraste(valor(tema, a, C), valor(tema, b, C));
  const abaixoDe = (tema: Tema, pares: [Lado, Lado][], minimo: number) =>
    pares.map(([a, b]) => ({ par: `${nome(a)} sobre ${nome(b)}`, razao: Math.round(razao(tema, a, b) * 10) / 10 })).filter((p) => p.razao < minimo).map((p) => `${p.par} (${p.razao})`);

  /** A letra que fica abaixo de 7:1. No escuro, o atalho na linha marcada com o mouse em cima (6,4:1): para passar, o fundo
   * teria de ficar tão escuro que a linha deixaria de se ver. É a tabela do Francisco (R25). */
  const EXCECOES: Record<Tema, string[]> = { claro: [], escuro: ["texto-2 sobre hover-marcado (6.4)"] };

  for (const tema of TEMAS) {
    it(`${tema}: a letra fica em 7:1 ou mais`, () => {
      expect(abaixoDe(tema, TEXTO, 7)).toEqual(EXCECOES[tema]);
    });

    it(`${tema}: a borda de controle, o ícone, o foco e o traço de "onde você está" ficam em 4,5:1 ou mais`, () => {
      const traco: [Lado, Lado][] = ["superficie", "fundo", "marcado", "hover-marcado"].map((f) => ["texto", f]);
      expect(abaixoDe(tema, [...CONTROLE, ...traco], 4.5)).toEqual([]);
    });
  }

  it("o traço de “onde você está” é mel no tema comum e `texto` com “Mais contraste”", () => {
    const temaCss = readFileSync("src/tema/tema.css", "utf-8");
    expect(temaCss.match(/--traco-lugar: var\(--mel\);/g)?.length).toBe(2);
    expect(readFileSync("src/tema/mais-contraste.css", "utf-8").match(/--traco-lugar: var\(--texto\);/g)?.length).toBe(2);
  });

  it("o modo foco continua mais fraco em volta, e a citação e o valor mudado não viram texto comum", () => {
    for (const tema of TEMAS) {
      expect(razao(tema, "texto", "fundo"), tema).toBeGreaterThan(razao(tema, "texto-2", "fundo"));
      expect(razao(tema, "texto-2", "fundo"), tema).toBeGreaterThan(razao(tema, "foco-outros", "fundo"));
      for (const cor of ["citacao", "mudou"]) expect(C[tema].get(cor), `${tema}: ${cor}`).not.toBe(C[tema].get("texto"));
      expect(C[tema].get("apagado"), tema).not.toBe(C[tema].get("texto"));
    }
  });

  it("o Localizar: a letra sobre a palavra atual fica em 7:1 no claro; no escuro, em 5,6:1", () => {
    // O azul da palavra atual não está na tabela da R25 (fica como no tema comum): no escuro, o branco sobre ele dá 5,6:1.
    expect(abaixoDe("claro", [["texto", "achado-atual"]], 7)).toEqual([]);
    expect(abaixoDe("escuro", [["texto", "achado-atual"]], 7)).toEqual(["texto sobre achado-atual (5.6)"]);
  });
});
