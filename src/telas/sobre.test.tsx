// Parte 5a: o crédito do citeproc-js na tela de início (licença CPAL) e a janela "Sobre o Apud".

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Painel from "./Painel";
import { CODIGO_DO_CITEPROC, CREDITO_DO_CITEPROC, CreditoDoCiteproc, JanelaSobre, textoDaVersao, VERSAO_NA_JANELA } from "./Sobre";

const nada = () => {};

describe("o crédito do citeproc-js (CPAL, decisão 9)", () => {
  it("é o texto que a licença pede, sem tradução (Exhibit B do citeproc-js)", () => {
    expect(CREDITO_DO_CITEPROC).toBe("(c) Frank Bennett · citeproc-js implements the Citation Style Language · citationstyles.org");
  });

  it("aparece na tela de início, a primeira que o Apud mostra ao abrir, com a entrada para o Sobre", () => {
    const html = renderToStaticMarkup(<Painel aoAbrir={nada} temaEscolhido="claro" aoEscolherTema={nada} />);
    expect(html).toContain(CREDITO_DO_CITEPROC);
    expect(html).toContain(">Sobre o Apud Editor</span></button>");
    // Preso ao pé da tela, fora do que rola, nas três abas (R8f, linha 45): a CPAL pede o crédito em lugar visível,
    // nunca menos que outros créditos, e ele não pode sair nem sumir.
    expect(html).toContain('class="sb-credito"');
    expect(html).toMatch(/<\/main><footer class="tt-pe"><p class="sb-credito">/);
  });

  it("o pé não rola e o crédito é cinza (R8f, linha 45)", () => {
    const css = readFileSync("src/estilo/sobre.css", "utf8");
    const regra = (seletor: string) => css.slice(css.indexOf(`${seletor} {`), css.indexOf("}", css.indexOf(`${seletor} {`)));
    expect(regra(".tt-pe")).toMatch(/flex: none;/);
    expect(regra(".tt-pe > .sb-credito")).toMatch(/color: var\(--texto-2\);/);
    // A tela de início é uma coluna que não rola: só a área do meio (.tt-conteudo) rola, e o pé fica embaixo dela.
    expect(readFileSync("src/estilo/trabalhos.css", "utf8")).toMatch(/\.tt-conteudo \{\s*flex: 1;\s*min-height: 0;\s*overflow-y: auto;/);
  });

  it("a linha sozinha", () => {
    const html = renderToStaticMarkup(<CreditoDoCiteproc aoAbrirSobre={nada} />);
    // Polimento da R6m-2: o "·" no fim saiu; o espaço entre o crédito e o botão separa os dois.
    expect(html).toContain(`Referências: ${CREDITO_DO_CITEPROC.replace(/&/g, "&amp;")}</span>`);
    expect(html).toContain(">Sobre o Apud Editor</span></button>");
    expect(html.startsWith('<p class="sb-credito">')).toBe(true);
  });
});

describe("a janela Sobre o Apud", () => {
  const html = renderToStaticMarkup(<JanelaSobre aoFechar={nada} />);

  it("é uma janela de verdade para o leitor de tela, com o título", () => {
    expect(html).toMatch(/role="dialog" aria-modal="true" aria-labelledby="([^"]+)"/);
    expect(html).toMatch(/<h2 id="[^"]+" class="ap-janela__titulo">Sobre o Apud Editor<\/h2>/);
  });

  it("diz onde está o código do citeproc-js e traz a licença inteira (CPAL-1.0)", () => {
    expect(html).toContain(CODIGO_DO_CITEPROC);
    expect(html).toContain("Common Public Attribution License Version 1.0");
    expect(html).toContain("Copyright (c) 2009-2019 Frank Bennett");
  });

  it("lista as outras peças com a licença de cada uma", () => {
    for (const t of ["citeproc-js", "Catálogo de estilos do Zotero", "citation-style-language/styles", "brotli-dec-wasm", "CC BY-SA 3.0", "Typst", "Apache-2.0", "OFL-1.1", "Ícones Tabler", "MIT", "citation-js", "moo", "BSD-3-Clause", "pdf.js", "Ler a licença do pdf.js", "ureq e rustls", "encoding_rs", "docx, fflate e nanoid", "micromark, mdast e js-yaml", "Plugin single-instance do Tauri", "trash"]) expect(html).toContain(t);
  });

  it("traz as licenças da letra e dos ícones novos (R6a, pendência 23)", () => {
    for (const t of ["IBM Plex Sans", "Ícones Iconoir", "Ícones Lucide", "ISC", "Ler as licenças dos ícones Iconoir (MIT) e Lucide (ISC)", "Copyright (c) 2021 Luca Burgio", "Lucide Icons and Contributors"]) expect(html).toContain(t);
  });

  it("os endereços são links que abrem o navegador: aba nova na prévia, plugin opener no programa (17b)", () => {
    expect(html).toContain(`<a class="sb-endereco" href="${CODIGO_DO_CITEPROC}" target="_blank" rel="noopener noreferrer">${CODIGO_DO_CITEPROC}</a>`);
    expect(html).toContain("Plugin opener do Tauri");
    // Nenhum endereço ficou como texto solto.
    expect(html).not.toMatch(/<span class="sb-endereco">/);
  });

  it("fecha pelo botão Fechar", () => {
    expect(html).toContain(">Fechar</span></button>");
    expect(html).toContain("data-foco-inicial");
  });
});

describe("a versão e o instalador na janela Sobre (R9d, W27)", () => {
  it("diz a versão e o número do instalador, dos três jeitos", () => {
    expect(textoDaVersao("0.0.1", "teste-123")).toBe("Versão 0.0.1 · instalador teste-123");
    expect(textoDaVersao("0.0.1", "pr-251-120")).toBe("Versão 0.0.1 · instalador de teste do PR 251 (montagem 120)");
    expect(textoDaVersao("0.0.1", "")).toBe("Versão 0.0.1 · sem número de instalador (montado fora do GitHub)");
  });

  it("aparece na janela, com o Copiar", () => {
    const html = renderToStaticMarkup(<JanelaSobre aoFechar={nada} />);
    expect(html).toContain(`<span class="sb-versao__texto">${VERSAO_NA_JANELA}</span>`);
    expect(html).toContain(">Copiar</span></button>");
  });

  it("a versão do package.json é a do tauri.conf.json e a do Cargo.toml (a que o Windows mostra)", () => {
    const pacote = JSON.parse(readFileSync("package.json", "utf8")).version;
    const tauri = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")).version;
    const cargo = /^version = "([^"]+)"/m.exec(readFileSync("src-tauri/Cargo.toml", "utf8"))![1];
    expect(VERSAO_NA_JANELA).toContain(`Versão ${pacote} `);
    expect(tauri).toBe(pacote);
    expect(cargo).toBe(pacote);
  });

  it("o instalador do GitHub leva o número: teste-NNN no main e pr-N-NNN no PR", () => {
    const fluxo = readFileSync(".github/workflows/instalador-windows.yml", "utf8");
    expect(fluxo).toContain("APUD_INSTALADOR: pr-${{ github.event.pull_request.number }}-${{ github.run_number }}");
    expect(fluxo).toContain("APUD_INSTALADOR: teste-${{ github.run_number }}");
    expect(fluxo).toContain("tagName: teste-${{ github.run_number }}");
  });
});
