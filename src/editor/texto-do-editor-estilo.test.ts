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
  it("a citação no texto: fundo citacao (o marca-texto de mel), letra em tinta e peso 600, canto de 4 px, sem ocupar espaço", () => {
    const r = regra(":is(.texto, .campo-da-nota) :is(.citacao, .referencia-cruzada)");
    expect(r).toMatch(/background: var\(--citacao\)/);
    expect(r).toMatch(/color: var\(--texto\)/);
    expect(r).toMatch(/font-weight: 600/);
    expect(r).toMatch(/border-radius: var\(--canto-4\)/);
  });
  it("a quebra de página é uma linha tracejada fina na cor quebra", () => {
    expect(css).toMatch(/\.quebra[^{]*\{[^}]*dashed var\(--quebra\)/);
  });
});
