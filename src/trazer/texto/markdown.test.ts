// @vitest-environment jsdom
// O leitor do Markdown (16c): a estrutura, as notas, as tabelas, as imagens, o que não tem lugar, os dados do alto,
// a Abertura, as citações do Pandoc e o que o Obsidian acrescenta.

import { describe, expect, it } from "vitest";
import { textoSimples, type Bloco, type Imagem, type Referencia, type Trecho } from "../../documento/modelo";
import type { ArquivoDeApoio } from "./apoio";
import { abrirArquivo, type ArquivoAberto } from "./abrir";

const bytes = (t: string) => new TextEncoder().encode(t);
const apoioDe = (caminho: string, dados: Uint8Array | string): ArquivoDeApoio => ({ caminho, ler: async () => (typeof dados === "string" ? bytes(dados) : dados) });

/** Um PNG de 1×1 pixel (o menor que existe). */
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

async function ler(md: string, apoio: ArquivoDeApoio[] = [], nome = "trabalho.md"): Promise<ArquivoAberto> {
  const r = await abrirArquivo(nome, bytes(md), { apoio });
  if ("erro" in r) throw new Error(r.erro);
  return r;
}

const texto = (trechos: Trecho[]) => textoSimples(trechos);
const resumoDosBlocos = (blocos: Bloco[]) =>
  blocos.map((b) => {
    switch (b.tipo) {
      case "titulo":
        return `h${b.nivel}: ${texto(b.trechos)}`;
      case "paragrafo":
        return `p: ${texto(b.trechos)}`;
      case "citacaoLonga":
        return `citação: ${b.paragrafos.map(texto).join(" | ")}`;
      case "lista":
        return `lista${b.sequencia ? " numerada" : ""}: ${b.itens.map((i) => texto(i.trechos)).join(" | ")}`;
      case "tabela":
        return `tabela ${b.linhas.length}x${b.linhas[0]?.length} cab=${b.cabecalho}`;
      case "figura":
        return `figura: ${texto(b.titulo)}`;
      default:
        return b.tipo;
    }
  });

describe("a estrutura do Markdown", () => {
  it("títulos de # a ######, parágrafos, itálico e negrito", async () => {
    const r = await ler("# Um\n\n## Dois\n\n##### Cinco\n\n###### Seis\n\nTexto com *itálico*, **negrito** e ***os dois***.\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["h1: Um", "h2: Dois", "h5: Cinco", "h5: Seis", "p: Texto com itálico, negrito e os dois."]);
    expect(r.trazido.conferencia.simples).toEqual([{ rotulo: "Título de nível 6 (entrou como nível 5)", ocorrencias: [{ perto: "Seis" }] }]);
    const p = r.trazido.blocos[4];
    expect(p.tipo === "paragrafo" && p.trechos.filter((t) => "marcas" in t).map((t) => ("marcas" in t ? t.marcas : []))).toEqual([["italico"], ["negrito"], ["negrito", "italico"]]);
  });

  it("o sobrescrito, o subscrito e a quebra de linha vindos do HTML", async () => {
    const r = await ler("H<sub>2</sub>O e x<sup>2</sup> e<br>nova linha e <u>sublinhado</u>.\n");
    const p = r.trazido.blocos;
    expect(resumoDosBlocos(p)).toEqual(["p: H2O e x2 e", "p: nova linha e sublinhado."]);
    const primeiro = p[0];
    expect(primeiro.tipo === "paragrafo" && primeiro.trechos.some((t) => "marcas" in t && t.marcas?.includes("sobrescrito"))).toBe(true);
    expect(r.trazido.conferencia.simples.map((l) => l.rotulo)).toEqual(["Subscrito (ficou como texto comum)"]);
  });

  it("listas, com sub-itens, numeradas e os parágrafos seguintes de um item", async () => {
    const r = await ler("- um\n- dois\n    - sub a\n    - sub b\n- três\n\n1. primeiro\n2. segundo\n\n    mais um parágrafo do segundo\n");
    const [a, b] = r.trazido.blocos;
    expect(a.tipo === "lista" && a.sequencia).toBe(false);
    expect(a.tipo === "lista" && a.itens.map((i) => texto(i.trechos))).toEqual(["um", "dois", "três"]);
    expect(a.tipo === "lista" && a.itens[1].subitens?.map((i) => texto(i.trechos))).toEqual(["sub a", "sub b"]);
    expect(b.tipo === "lista" && b.sequencia).toBe(true);
    expect(b.tipo === "lista" && b.itens[1].maisParagrafos?.map(texto)).toEqual(["mais um parágrafo do segundo"]);
    expect(r.trazido.conferencia.reconhecido.listas).toBe(2);
  });

  it("a citação longa com mais de um parágrafo", async () => {
    const r = await ler("> Primeiro parágrafo da citação.\n>\n> Segundo parágrafo.\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["citação: Primeiro parágrafo da citação. | Segundo parágrafo."]);
  });

  it("a tabela do GitHub: o cabeçalho, as marcas, o <br> e a barra protegida", async () => {
    const r = await ler("| Nome | Valor |\n| --- | --- |\n| *a* | x<br>y |\n| b \\| c | 3 |\n");
    const t = r.trazido.blocos[0];
    expect(t.tipo).toBe("tabela");
    if (t.tipo !== "tabela") return;
    expect(t.cabecalho).toBe(1);
    expect(t.linhas.map((l) => l.map(texto))).toEqual([["Nome", "Valor"], ["a", "x y"], ["b | c", "3"]]);
  });

  it("a tabela sem cabeçalho que o Apud escreve (a primeira linha vazia) volta sem cabeçalho", async () => {
    const r = await ler("|   |   |\n| --- | --- |\n| a | b |\n| c | d |\n");
    const t = r.trazido.blocos[0];
    expect(t.tipo === "tabela" && [t.cabecalho, t.linhas.length]).toEqual([0, 2]);
  });

  it("as notas [^1], com mais de um parágrafo; a chamada sem nota fica como texto e a nota sem chamada vai para 'não veio'", async () => {
    const r = await ler("Texto[^1] e mais[^2] e solta[^3].\n\n[^1]: A primeira nota.\n[^2]: A segunda, com *itálico*.\n\n    E um segundo parágrafo.\n[^9]: Ninguém a chama.\n");
    const p = r.trazido.blocos[0];
    expect(p.tipo).toBe("paragrafo");
    if (p.tipo !== "paragrafo") return;
    const notas = p.trechos.flatMap((t) => ("nota" in t ? [texto(t.nota.trechos)] : []));
    expect(notas).toEqual(["A primeira nota.", "A segunda, com itálico. E um segundo parágrafo."]);
    expect(r.trazido.conferencia.reconhecido.notas).toBe(2);
    expect(r.trazido.conferencia.naoVeio).toEqual([{ rotulo: "Nota sem chamada no texto", ocorrencias: [{ detalhe: "Ninguém a chama." }] }]);
    expect(texto(p.trechos.filter((t) => "texto" in t))).toContain("[^3]");
  });

  it("o endereço de um link não entra (o texto entra), a menos que o texto seja o próprio endereço", async () => {
    const r = await ler("Veja [o site](https://exemplo.org/a) e <https://exemplo.org> e [mailto](mailto:a@b.com).\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["p: Veja o site e https://exemplo.org e mailto."]);
    expect(r.trazido.conferencia.naoVeio).toEqual([
      {
        rotulo: "Endereço de um link (o texto entrou, o endereço não)",
        ocorrencias: [{ detalhe: "o site: https://exemplo.org/a" }, { detalhe: "mailto: a@b.com" }],
      },
    ]);
  });

  it("o bloco de código vira parágrafos; a equação em bloco e o comentário HTML não entram; a linha horizontal some", async () => {
    const r = await ler("```\nlinha 1\nlinha 2\n```\n\n$$\nx = y\n$$\n\n<!-- lembrar de rever -->\n\n---\n\nFim.\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["p: linha 1", "p: linha 2", "p: Fim."]);
    expect(r.trazido.conferencia.naoVeio.map((l) => l.rotulo).sort()).toEqual(["Comentário", "Equação"]);
    expect(r.trazido.conferencia.simples.map((l) => l.rotulo)).toEqual(["Bloco de código (entrou como parágrafos)"]);
  });

  it("o HTML solto entre os blocos passa pelo leitor do HTML", async () => {
    const r = await ler("Antes.\n\n<details><summary>Detalhe</summary>\n\nconteúdo escondido\n\n</details>\n\nDepois.\n");
    expect(resumoDosBlocos(r.trazido.blocos).filter((b) => b.startsWith("p:")).join("|")).toContain("Antes.");
    expect(resumoDosBlocos(r.trazido.blocos).join("|")).toContain("conteúdo escondido");
  });

  it("um arquivo que só tem espaços não serve, e o texto com BOM e fim de linha do Windows lê igual", async () => {
    expect(await abrirArquivo("v.md", bytes("   \n\n"))).toEqual({ erro: "Não achei texto em “v.md”." });
    const r = await ler("﻿# Título\r\n\r\nParágrafo.\r\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["h1: Título", "p: Parágrafo."]);
  });
});

describe("as imagens do Markdown", () => {
  it("a imagem do caminho escrito (com %20 e ./) vem dos arquivos de apoio, e o texto alternativo é o título", async () => {
    const r = await ler("![Gráfico das vendas](./imagens/meu%20gráfico.png)\n", [apoioDe("imagens/meu gráfico.png", PNG)]);
    const imagens: Imagem[] = r.trazido.imagens;
    expect(imagens).toHaveLength(1);
    expect(imagens[0].formato).toBe("png");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["figura: Gráfico das vendas"]);
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
  });

  it("o texto alternativo que é o nome do arquivo não vira título", async () => {
    const r = await ler("![figura-1.png](figura-1.png)\n\n![imagem](a.png)\n", [apoioDe("figura-1.png", PNG), apoioDe("a.png", PNG)]);
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["figura: ", "figura: "]);
  });

  it("a imagem que não está na pasta fica em 'não veio', com o caminho; a da internet também", async () => {
    const r = await ler("![](imagens/falta.png)\n\n![](https://exemplo.org/foto.jpg)\n\nFim.\n");
    expect(r.trazido.conferencia.naoVeio).toEqual([
      {
        rotulo: "Imagem (insira pela Figura)",
        ocorrencias: [{ detalhe: "imagens/falta.png (não está na pasta)" }, { detalhe: "foto.jpg (está na internet)" }],
      },
    ]);
  });

  it("a imagem numa pasta escolhida acima do .md é achada pelo fim do caminho, e a de mesmo nome só uma vez", async () => {
    const r = await ler("![](imagens/a.png)\n", [apoioDe("Trabalho/imagens/a.png", PNG), apoioDe("Trabalho/trabalho.md", "x")], "trabalho.md");
    expect(r.trazido.imagens).toHaveLength(1);
  });

  it("a imagem do Google Docs, guardada no fim do arquivo como `data:`", async () => {
    const base64 = btoa(String.fromCharCode(...PNG));
    const r = await ler(`Texto.\n\n![][image1]\n\n[image1]: <data:image/png;base64,${base64}>\n`);
    expect(r.trazido.imagens).toHaveLength(1);
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
  });

  it("o formato que o Apud não abre fica em 'não veio'", async () => {
    const r = await ler("Texto.\n\n![](a.bmp)\n", [apoioDe("a.bmp", Uint8Array.from([0x42, 0x4d, 0, 0]))]);
    expect(r.trazido.imagens).toHaveLength(0);
    expect(r.trazido.conferencia.naoVeio[0].ocorrencias[0].detalhe).toBe("a.bmp (formato que o Apud não abre)");
  });

  it("a imagem no meio do texto sai do parágrafo para ser uma figura; dentro de uma tabela, não vem", async () => {
    const r = await ler("Antes ![](a.png) depois.\n\n| x |\n| --- |\n| ![](a.png) |\n", [apoioDe("a.png", PNG)]);
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["p: Antes", "figura: ", "p: depois.", "tabela 2x1 cab=1"]);
    expect(r.trazido.conferencia.naoVeio.map((l) => l.rotulo)).toEqual(["Imagem dentro de uma tabela"]);
  });
});
