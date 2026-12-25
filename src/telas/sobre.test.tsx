// Parte 5a: o crédito do citeproc-js na tela de início (licença CPAL) e a janela "Sobre o Apud".

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Painel from "./Painel";
import { CODIGO_DO_CITEPROC, CREDITO_DO_CITEPROC, JanelaSobre, textoDaVersao, VERSAO_NA_JANELA } from "./Sobre";

const nada = () => {};

describe("o crédito do citeproc-js (CPAL, decisão 9)", () => {
  it("é o texto que a licença pede, sem tradução (Exhibit B do citeproc-js)", () => {
    expect(CREDITO_DO_CITEPROC).toBe("(c) Frank Bennett · citeproc-js implements the Citation Style Language · citationstyles.org");
  });

  it("a tela de início não tem mais a barra de baixo (25/12/2026): o crédito está na tela de abertura", () => {
    const html = renderToStaticMarkup(<Painel aoAbrir={nada} temaEscolhido="claro" aoEscolherTema={nada} />);
    expect(html).not.toContain("<footer");
    expect(html).not.toContain("Frank Bennett");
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
    expect(textoDaVersao("0.1.123", "teste-123")).toBe("Versão 0.1.123");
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
    expect(fluxo).toContain("format('pr-{0}-{1}', github.event.pull_request.number, github.run_number) || format('teste-{0}', github.run_number)");
  });
});
