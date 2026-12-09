// @vitest-environment jsdom
// Abrir um .txt ou um .html como trabalho novo (16a): a lista dos formatos, a codificação e o .txt com e sem linhas em branco.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { abrirArquivo, EXTENSOES_PARA_ABRIR, formatoParaAbrir, tituloDoNome } from "./abrir";
import { lerTxt, textoDosBytes } from "./txt";
import { textoSimples, type Bloco } from "../../documento/modelo";

const bytes = (nome: string) => new Uint8Array(readFileSync(`${process.cwd()}/testes/colar/${nome}`));
const textos = (blocos: Bloco[]) => blocos.map((b) => ("trechos" in b ? textoSimples(b.trechos) : ""));

describe("os formatos que o Apud abre", () => {
  it("a janela de escolher o arquivo mostra só os que existem (o .docx, o .odt, o .html, o .txt, o Markdown e o .zip)", () => {
    expect(EXTENSOES_PARA_ABRIR).toBe(".docx,.odt,.html,.htm,.txt,.md,.markdown,.mdown,.mkd,.zip");
    expect(formatoParaAbrir("TCC.DOCX")?.nome).toBe("Documento do Word");
    expect(formatoParaAbrir("TCC.ODT")?.nome).toBe("Documento do LibreOffice");
    expect(formatoParaAbrir("nota.MD")?.nome).toBe("Markdown");
    expect(formatoParaAbrir("Export-1a2b.zip")?.nome).toBe("Pacote com Markdown");
    expect(formatoParaAbrir("Trabalho.TXT")?.nome).toBe("Texto simples");
    expect(formatoParaAbrir("pagina.htm")?.nome).toBe("Página da web");
    expect(formatoParaAbrir("tcc.doc")).toBeNull();
  });

  it("um formato que ainda não entrou, um arquivo vazio, um sem texto, um .docx e um .odt estragados: o motivo em português", async () => {
    expect(await abrirArquivo("tcc.doc", new Uint8Array([1]))).toEqual({ erro: "O Apud ainda não abre “tcc.doc”. Escolha um arquivo .docx, .odt, .html, .txt, .md ou .zip." });
    expect(await abrirArquivo("tcc.docx", new Uint8Array([1, 2, 3]))).toEqual({ erro: "“tcc.docx” não é um documento do Word (.docx): o arquivo está estragado, tem senha ou é de outro tipo." });
    expect(await abrirArquivo("tcc.odt", new Uint8Array([1, 2, 3]))).toEqual({ erro: "“tcc.odt” não é um documento do LibreOffice (.odt): o arquivo está estragado, tem senha ou é de outro tipo." });
    expect(await abrirArquivo("vazio.txt", new Uint8Array())).toEqual({ erro: "“vazio.txt” está vazio." });
    expect(await abrirArquivo("branco.txt", new TextEncoder().encode(" \n\n "))).toEqual({ erro: "Não achei texto em “branco.txt”." });
  });
});

describe("o .txt", () => {
  it("com linhas em branco: cada bloco é um parágrafo, e a linha cortada no meio volta a ser uma só", async () => {
    const r = await abrirArquivo("com-linhas-em-branco.txt", bytes("com-linhas-em-branco.txt"));
    if ("erro" in r) throw new Error(r.erro);
    expect(r.trazido.blocos.every((b) => b.tipo === "paragrafo")).toBe(true);
    expect(textos(r.trazido.blocos)).toEqual(["Introdução", "O acolhimento na atenção básica é discutido por Merhy como uma tecnologia leve, centrada no vínculo.", "Os objetivos", "Compreender o acolhimento."]);
    expect(r.titulo).toBe("com linhas em branco");
  });

  it("sem linhas em branco (e com a quebra do Windows): cada linha é um parágrafo", async () => {
    const r = await abrirArquivo("sem-linhas-em-branco.txt", bytes("sem-linhas-em-branco.txt"));
    if ("erro" in r) throw new Error(r.erro);
    expect(textos(r.trazido.blocos)).toEqual(["Introdução", "O acolhimento na atenção básica é discutido por Merhy.", "Os objetivos", "Compreender o acolhimento."]);
    expect(r.trazido.conferencia.reconhecido.paragrafos).toBe(4);
  });

  it("o .txt do Bloco de Notas antigo (Windows-1252) não vira “aÃ§Ã£o”; o UTF-8 com a marca do começo também serve", () => {
    expect(textoDosBytes(new Uint8Array([0x61, 0xe7, 0xe3, 0x6f]))).toBe("ação");
    expect(lerTxt(textoDosBytes(new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode("ação")])))).toEqual({ blocos: [{ tipo: "paragrafo", conteudo: [{ tipo: "texto", texto: "ação" }] }], avisos: [] });
  });
});

describe("o .html", () => {
  it("o título da página vira o título proposto; o texto principal entra", async () => {
    const r = await abrirArquivo("pagina-da-web.html", bytes("pagina-da-web.html"));
    if ("erro" in r) throw new Error(r.erro);
    expect(r.titulo).toBe("Acolhimento na atenção básica – Revista Saúde em Rede");
    expect(r.trazido.blocos[0]).toEqual({ tipo: "titulo", nivel: 1, trechos: [{ texto: "Acolhimento na atenção básica" }] });
  });

  it("o nome do arquivo vira o título quando a página não tem", () => {
    expect(tituloDoNome("C:\\Users\\Ana\\TCC_final-v2.html")).toBe("TCC final v2");
  });
});
