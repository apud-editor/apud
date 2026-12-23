// O CSS do modo foco (R6d), conferido contra o que o Francisco aprovou (reforma-decisoes-visual.md, seção 7, "Escrever").
// Nenhum teste desenha a tela de verdade: isto confere as regras que valem, e o Chrome confere o resto (registro da parte).

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COM_MOVIMENTO, comMovimentoReduzido } from "../tema/movimento-css";
import { lerOEstilo, nomesDoIndice } from "./ler-o-estilo";

const css = readFileSync("src/estilo/modo-foco.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
/** O corpo da regra cujo seletor é exatamente este (espaços do seletor ignorados). */
const regra = (seletor: string, de = css): string | undefined => {
  const alvo = seletor.replace(/\s+/g, " ").trim();
  for (const m of de.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1].replace(/\s+/g, " ").trim() === alvo) return m[2];
  return undefined;
};

describe("o CSS do modo foco", () => {
  it("vem depois das peças, no fim do índice, e o estilo de antes (17c) saiu com a barra de status de antes da reforma", () => {
    // As telas refeitas depois (o Editor de modelo, R6l…) vêm no fim, depois do Localizar: o modo foco e o Localizar ficam juntos.
    const indice = nomesDoIndice();
    const primeiro = indice.indexOf("modo-foco.css");
    expect(primeiro).toBeGreaterThan(indice.findIndex((n) => n.startsWith("pecas-")));
    expect(indice.slice(primeiro, primeiro + 2)).toEqual(["modo-foco.css", "localizar.css"]);
    expect(existsSync("src/estilo/barra-de-status.css")).toBe(false);
    // Só o modo foco novo mexe nele: nenhuma outra regra de modo-foco no estilo todo.
    const arquivos = nomesDoIndice().filter((n) => readFileSync(`src/estilo/${n}`, "utf-8").includes(".modo-foco"));
    expect(arquivos).toEqual(["modo-foco.css"]);
    expect(lerOEstilo()).toContain(".tela.em-foco");
  });

  it("os três tons: a frase em `texto`, o resto do parágrafo em `texto-2`, os outros parágrafos em `foco-outros`", () => {
    expect(regra(".texto.modo-foco")).toContain("color: var(--foco-outros)");
    expect(regra(".texto.modo-foco .foco-paragrafo")).toContain("color: var(--texto-2)");
    expect(regra(".texto.modo-foco .foco-frase")).toContain("color: var(--texto)");
  });

  it("as citações perdem o fundo: `mudou` (mel escuro, etapa 10) na frase do cursor e `foco-citacao-fora` no resto", () => {
    const fora = css.match(/\.texto\.modo-foco :is\(\.citacao, \.referencia-cruzada, \.nota-de-rodape\),[^{]*\{([^}]*)\}/)?.[1] ?? "";
    expect(fora).toContain("background: none");
    expect(fora).toContain("box-shadow: none");
    expect(fora).toContain("color: var(--foco-citacao-fora)");
    const dentro = css.match(/\.texto\.modo-foco \.foco-frase:is\(\.citacao, \.referencia-cruzada, \.nota-de-rodape\),[^{]*\{([^}]*)\}/)?.[1] ?? "";
    expect(dentro).toContain("color: var(--mudou)");
    // A citação com aviso (lavanda) e a apagada (vermelha) também ficam sem fundo.
    expect(css).toContain(".texto.modo-foco :is(.citacao, .referencia-cruzada).aviso-grave");
  });

  it("o cabeçalho e a barra encolhem até sumir em 0,36 s; com “reduzir movimento”, só trocam", () => {
    const some = regra(".tela.em-foco .md-cabecalho, .tela.em-foco .md-barra") ?? "";
    expect(some).toContain("height: 0");
    expect(some).toContain("visibility: hidden");
    const animacao = regra(`${COM_MOVIMENTO} .md-cabecalho, ${COM_MOVIMENTO} .md-barra`) ?? "";
    expect(animacao).toContain("height var(--tempo-foco) var(--curva)");
    // Nenhuma transição fora das regras de quem anima (as que levam o atributo do <html> no seletor).
    expect(comMovimentoReduzido(css)).not.toContain("transition");
  });

  it("o texto some aos poucos no alto e embaixo (o degradê para o fundo) e a folha ganha o espaço para a linha do cursor", () => {
    expect(regra(".md-colunas::before")).toContain("linear-gradient(to bottom, var(--fundo), transparent)");
    expect(regra(".md-colunas::after")).toContain("linear-gradient(to top, var(--fundo), transparent)");
    expect(regra(".md-colunas > .folha.modo-foco")).toContain("padding-top: 42vh");
    expect(regra(".folha.modo-foco .texto")).toContain("padding-bottom: 58vh");
  });

  it("digitando, nada na tela: a alça, o ⚙, o contorno do bloco, as etiquetas e o mouse somem", () => {
    expect(regra('.tela.em-foco[data-foco-mouse="0"], .tela.em-foco[data-foco-mouse="0"] *')).toContain("cursor: none");
    expect(regra(".tela.em-foco :is(.alca, .engrenagem)")).toContain("visibility: hidden");
    expect(regra(".tela.em-foco .mais-entre-blocos")).toContain("visibility: hidden");
    expect(regra(".tela.em-foco .texto.ProseMirror-focused > .bloco-selecionado:not(.quebra)")).toContain("box-shadow: none");
    expect(css).toContain(".tela.em-foco .texto > *::after");
  });

  it("ao mexer o mouse aparecem “Sair do foco”, as palavras e o “Salvo”; um erro ao salvar fica sempre à vista", () => {
    expect(regra(".tela.em-foco .md-estado")).toContain("opacity: 0");
    expect(regra(".foco-sair")).toContain("opacity: 0");
    const visivel = css.match(/\.tela\.em-foco\[data-foco-mouse="1"\] \.md-estado,[^{]*\{([^}]*)\}/)?.[1] ?? "";
    expect(visivel).toContain("opacity: 1");
    expect(css).toContain(".tela.em-foco .md-estado:has(.aviso-erro)");
    expect(regra('.tela.em-foco[data-foco-mouse="1"] .foco-sair, .foco-sair:focus-within')).toContain("opacity: 1");
    // O teclado também chega a eles: o foco dentro mostra.
    expect(css).toContain(".tela.em-foco .md-estado:focus-within");
  });

  it("a Abertura fica apagada, a menos que o cursor esteja nela", () => {
    expect(regra(".folha.modo-foco .ab:not(:focus-within), .folha.modo-foco .ab-titulo-repetido-lugar:not(:focus-within)")).toContain("opacity:");
  });
});
