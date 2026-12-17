// Parte 5a: o crédito do citeproc-js na tela de início (licença CPAL) e a janela "Sobre o Apud".

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Painel from "./Painel";
import { CODIGO_DO_CITEPROC, CREDITO_DO_CITEPROC, CreditoDoCiteproc, JanelaSobre } from "./Sobre";

const nada = () => {};

describe("o crédito do citeproc-js (CPAL, decisão 9)", () => {
  it("é o texto que a licença pede, sem tradução (Exhibit B do citeproc-js)", () => {
    expect(CREDITO_DO_CITEPROC).toBe("(c) Frank Bennett · citeproc-js implements the Citation Style Language · citationstyles.org");
  });

  it("aparece na tela de início, a primeira que o Apud mostra ao abrir, com a entrada para o Sobre", () => {
    const html = renderToStaticMarkup(<Painel aoAbrir={nada} temaEscolhido="claro" aoEscolherTema={nada} />);
    expect(html).toContain(CREDITO_DO_CITEPROC);
    expect(html).toMatch(/<button type="button" class="botao-texto">Sobre o Apud<\/button>/);
    // No pé, depois da frase sobre a pasta, e no mesmo tamanho dela (a CPAL não pede menos visível que os outros créditos).
    expect(html.indexOf("funcionam sem internet")).toBeLessThan(html.indexOf(CREDITO_DO_CITEPROC));
    expect(html).toContain('class="dica-grande rodape-painel credito-citeproc"');
  });

  it("a linha sozinha", () => {
    expect(renderToStaticMarkup(<CreditoDoCiteproc aoAbrirSobre={nada} />)).toBe(
      `<p class="dica-grande rodape-painel credito-citeproc">Referências: ${CREDITO_DO_CITEPROC.replace(/&/g, "&amp;")} · <button type="button" class="botao-texto">Sobre o Apud</button></p>`,
    );
  });
});

describe("a janela Sobre o Apud", () => {
  const html = renderToStaticMarkup(<JanelaSobre aoFechar={nada} />);

  it("é uma janela de verdade para o leitor de tela, com o título", () => {
    expect(html).toContain('role="dialog" aria-modal="true" aria-labelledby="titulo-do-sobre"');
    expect(html).toContain('<h2 id="titulo-do-sobre">Sobre o Apud</h2>');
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
    expect(html).toContain(`<a class="sobre-endereco" href="${CODIGO_DO_CITEPROC}" target="_blank" rel="noopener noreferrer">${CODIGO_DO_CITEPROC}</a>`);
    expect(html).toContain("Plugin opener do Tauri");
    // Nenhum endereço ficou como texto solto.
    expect(html).not.toMatch(/<span class="sobre-endereco">/);
  });

  it("fecha pelo botão Fechar", () => {
    expect(html).toContain('<button type="button" class="btn primario">Fechar</button>');
  });
});
