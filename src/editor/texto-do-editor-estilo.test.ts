// R6b: o que o estilo do texto e dos blocos promete (texto-do-editor.css).
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

const css = lerOEstilo();
const regra = (seletor: string) => {
  const i = css.indexOf(`${seletor} {`);
  return i < 0 ? "" : css.slice(i, css.indexOf("}", i));
};

describe("o texto e os blocos (R6b)", () => {
  it("o texto do trabalho usa a letra da interface (IBM Plex) e as medidas dos passos texto-*; nada disso muda com o modelo", () => {
    const texto = regra(".texto");
    expect(texto).toMatch(/font-family: var\(--fonte-interface\)/);
    expect(texto).toMatch(/var\(--texto-paragrafo\)/);
    expect(texto).not.toMatch(/--modelo|entrelinha/);
  });
  it("o bloco selecionado usa a moldura do bloco (1 px em `moldura-do-bloco`, sem halo; etapa 10) e a alça não tem mais o contorno tracejado do mouse", () => {
    expect(css).toMatch(/\.texto\.ProseMirror-focused > \.bloco-selecionado[^{]*\{[^}]*box-shadow: var\(--contorno-bloco\)/);
    expect(css).not.toMatch(/\.bloco-sobre[^{]*\{[^}]*dashed/);
  });
  it("a citação no texto (R10e): só a letra em citacao (âmbar no claro), peso 500, sem fundo, canto de 4 px, sem ocupar espaço (R20a: 2 px de cada lado)", () => {
    const r = regra(":is(.texto, .campo-da-nota) :is(.citacao, .referencia-cruzada)");
    expect(r).toMatch(/background: none/);
    expect(r).toMatch(/color: var\(--citacao\)/);
    expect(r).toMatch(/font-weight: 500/);
    expect(r).toMatch(/border-radius: var\(--canto-4\)/);
    expect(r).toMatch(/margin-inline: calc\(var\(--esp-2\) \* -1\)/);
    expect(r).toMatch(/padding: 0 var\(--esp-2\)/);
  });
  it("a citação com o mouse em cima ganha o fundo citacao-marcada; selecionada, também, sem contorno (R20a)", () => {
    expect(regra(":is(.texto, .campo-da-nota) .citacao:hover")).toMatch(/background: var\(--citacao-marcada\)/);
    const s = regra(":is(.texto, .campo-da-nota) .citacao.ProseMirror-selectednode");
    expect(s).toMatch(/background: var\(--citacao-marcada\)/);
    expect(s).toMatch(/outline: none/);
  });
  it("R10f: a citação dentro do texto selecionado fica com a letra em texto, no texto e na nota", () => {
    const r = regra(":is(.texto, .campo-da-nota) .citacao::selection,\n:is(.texto, .campo-da-nota) .citacao ::selection");
    expect(r).toMatch(/color: var\(--texto\)/);
  });
  it("R10f: a citação dentro de toda palavra achada pelo Localizar, não só da atual, fica com a letra em texto", () => {
    const r = regra(".texto .achado :is(.citacao, .referencia-cruzada),\n.texto :is(.citacao, .referencia-cruzada) .achado,\n.texto :is(.citacao, .referencia-cruzada).achado");
    expect(r).toMatch(/color: var\(--texto\)/);
  });
  it("a citação com aviso e a de obra apagada mantêm o fundo, sem o traço embaixo", () => {
    expect(regra(":is(.texto, .campo-da-nota) .citacao.aviso")).toMatch(/background: var\(--falta-fundo\)/);
    expect(regra(":is(.texto, .campo-da-nota) :is(.citacao, .referencia-cruzada).aviso-grave")).toMatch(/background: var\(--hover-perigo\)/);
    expect(regra(":is(.texto, .campo-da-nota) .citacao.aviso")).not.toMatch(/box-shadow/);
    expect(regra(":is(.texto, .campo-da-nota) :is(.citacao, .referencia-cruzada).aviso-grave")).not.toMatch(/box-shadow/);
  });
  it("a referência cruzada fica no fundo neutro etiqueta, com a letra em tinta", () => {
    const r = regra(":is(.texto, .campo-da-nota) .referencia-cruzada");
    expect(r).toMatch(/background: var\(--etiqueta\)/);
    expect(r).toMatch(/color: var\(--texto\)/);
  });
  it("a quebra de página é uma linha tracejada fina na cor quebra", () => {
    expect(css).toMatch(/\.quebra[^{]*\{[^}]*dashed var\(--quebra\)/);
  });
});
