// R9a: a janela encaixada em meia tela no Windows (uns 695 px; o encaixe passa por cima do `minWidth` de 800) e a tela que
// anda de lado. O jsdom não mede: o teste lê o estilo, e a conferência de verdade é no Chrome (fotos do PR).
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "./ler-o-estilo";

const css = lerOEstilo();
const regra = (seletor: string, de = css) => {
  const i = de.indexOf(seletor + " {");
  expect(i, seletor).toBeGreaterThanOrEqual(0);
  return de.slice(i, de.indexOf("}", i));
};
/** O que está dentro de um `@container (max-width: Npx)` (só o primeiro de cada largura). */
const noContainer = (largura: number) => {
  const i = css.indexOf(`@container (max-width: ${largura}px) {`);
  expect(i, `@container ${largura}px`).toBeGreaterThanOrEqual(0);
  let nivel = 0;
  for (let j = css.indexOf("{", i); j < css.length; j++) {
    if (css[j] === "{") nivel++;
    if (css[j] === "}" && --nivel === 0) return css.slice(i, j + 1);
  }
  return "";
};
const colunas = (texto: string) => texto.match(/grid-template-columns:\s*([^;]+);/)![1].trim().split(/\s+(?![^(]*\))/);

describe("a lista da tela Trabalhos na janela estreita (R9a, W2)", () => {
  it("a lista mede a própria largura", () => {
    expect(regra(".tt-lista")).toMatch(/container-type:\s*inline-size/);
  });

  it("a coluna das marcas (a pasta) nunca passa de 40% da linha, e o nome sempre fica com o resto", () => {
    const c = colunas(regra(".tt-lista__cabeca,\n.tt-linha"));
    expect(c[1]).toBe("minmax(0, max-content)");
    expect(c[2]).toBe("fit-content(40%)");
    expect(c[3]).toBe("minmax(0, 1fr)");
    expect(regra(".tt-linha__marcas > .tt-etiqueta-da-pasta > .ap-etiqueta")).toMatch(/text-overflow:\s*ellipsis/);
  });

  it("abaixo de 900 px sai o Modelo, e abaixo de 700 px sai também o Tipo; a data e o ⋯ ficam", () => {
    const sem900 = noContainer(899);
    expect(colunas(sem900)[5]).toBe("0");
    expect(sem900).toMatch(/\.tt-lista__col-modelo \{\s*display: none;/);
    const sem700 = noContainer(699);
    expect(colunas(sem700).slice(4, 8)).toEqual(["0", "0", "110px", "36px"]);
    expect(sem700).toMatch(/\.tt-lista__col-tipo \{\s*display: none;/);
  });

  it("cada coluna tem o seu lugar marcado, para a que sai não empurrar as outras para a coluna do nome", () => {
    expect(regra(".tt-lista__cabeca > .tt-lista__col-tipo")).toMatch(/grid-column:\s*5/);
    expect(regra(".tt-lista__cabeca > .tt-lista__col-modelo")).toMatch(/grid-column:\s*6/);
    expect(regra(".tt-lista__cabeca > .tt-lista__col-data")).toMatch(/grid-column:\s*7/);
    expect(regra(".tt-linha > .tt-item > .tt-lista__col-tipo")).toMatch(/grid-column:\s*5/);
    expect(regra(".tt-linha > .tt-item > .tt-lista__col-modelo")).toMatch(/grid-column:\s*6/);
    expect(regra(".tt-linha > .tt-item > .tt-lista__col-data")).toMatch(/grid-column:\s*7/);
  });
});

describe("o alto da Biblioteca na janela estreita (R9a, W2; R15g)", () => {
  it("nada quebra: o título não vira “Bibli…”, a busca encolhe até 180 px e o filtro escolhido corta com “…”", () => {
    expect(regra(".ob-cabeca .tt-cabeca__titulo")).toMatch(/flex:\s*none/);
    expect(regra(".ob-busca")).toMatch(/flex:\s*0 1 280px[^}]*min-width:\s*180px/);
    expect(regra(".ob-filtro > span")).toMatch(/text-overflow:\s*ellipsis/);
    expect(css).not.toMatch(/\.ob-cabeca \{[^}]*flex-wrap:\s*wrap/);
  });
});

describe("a tela Trabalhos não anda de lado quando a barra de rolagem aparece ou some (R9a, W12)", () => {
  it("o lugar da barra fica reservado", () => {
    expect(regra(".tt-conteudo", css.slice(css.indexOf(".tt-conteudo {\n  flex: 1;")))).toMatch(/scrollbar-gutter:\s*stable/);
  });
});

describe("o cabeçalho do trabalho na janela estreita (R9a, W3)", () => {
  const i = css.indexOf("@media (max-width: 899px) {\n  .md-cabecalho__nome {");
  const bloco = css.slice(i, css.indexOf("\n}\n", i));

  it("abaixo de 900 px a linha de cima encolhe: as marcas com “…”, o nome com 96 px", () => {
    expect(i).toBeGreaterThanOrEqual(0);
    expect(bloco).toMatch(/\.md-cabecalho__marcas > \.ap-marca-de-estado \{[^}]*text-overflow: ellipsis/);
    expect(bloco).toMatch(/\.md-cabecalho__nome \{\s*min-width: 96px;/);
  });

  it("abaixo de 700 px o Exportar fica só com o ícone (R10c: ele mora na linha dos menus e o texto cabe até 700 px)", () => {
    const k = css.indexOf("@media (max-width: 699px) {\n  .md-cabecalho .ap-botao[data-exportar] {");
    expect(k).toBeGreaterThanOrEqual(0);
    const b = css.slice(k, css.indexOf("\n}\n", k));
    expect(b).toMatch(/\.md-cabecalho \.ap-botao\[data-exportar\] > \.ap-botao__texto \{[^}]*clip-path: inset\(50%\)/);
    // Só o Exportar, que tem ícone: o "Salvar" do Editor de modelo (o mesmo cabeçalho) não tem, e ficaria um quadrado vazio.
    expect(b).not.toMatch(/data-variante="principal"/);
  });

  it("o Exportar só com o ícone continua com o nome para o leitor de tela", async () => {
    const { readFileSync } = await import("node:fs");
    expect(readFileSync("src/telas/TelaDoTrabalho.tsx", "utf8")).toMatch(/<Botao variante="principal" icone="exportar"[^>]*aria-label="Exportar…" data-exportar=""/);
  });
});

describe("o botão com texto numa linha apertada (R18a)", () => {
  it("o botão não encolhe abaixo do texto dele: quem cede é o que está ao lado", () => {
    expect(regra("\n.ap-botao")).toMatch(/flex-shrink:\s*0/);
    // Os dois lugares em que ele saía da caixa: o texto ao lado pode encolher.
    expect(regra(".bib-gaveta__textos")).toMatch(/min-width:\s*0/);
    expect(regra(".cfg-abertura-texto")).toMatch(/min-width:\s*0/);
  });
});
