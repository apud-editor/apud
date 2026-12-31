// @vitest-environment jsdom
// O leitor do Markdown (16c): a estrutura, as notas, as tabelas, as imagens, o que não tem lugar, os dados do alto,
// a Abertura, as citações do Pandoc e o que o Obsidian acrescenta.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { figuraDeProva, trabalhoDeTabelas } from "../../../scripts/prova-de-tabelas";
import { carregarNorma } from "../../../scripts/prova-lib";
import { textoSimples, type Bloco, type Imagem, type Trecho } from "../../documento/modelo";
import { documentoParaMarkdownComLista } from "../../markdown/com-lista";
import type { ArquivoDeApoio } from "./apoio";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "./abrir";
import { AVISO_DO_SUMARIO_ESCRITO } from "./reconhecer";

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
      case "codigo":
        return `codigo: ${b.codigo}`;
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
    expect(primeiro.tipo === "paragrafo" && primeiro.trechos[1]).toEqual({ texto: "2", marcas: ["subscrito"] });
    expect(r.trazido.conferencia.simples).toEqual([]);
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

  it("o bloco de código entra como código (R27d-1), sem aviso; a equação em bloco entra (R27b), o comentário HTML não; a linha horizontal some", async () => {
    const r = await ler("```\nlinha 1\nlinha 2\n```\n\n$$\nx = y\n$$\n\n<!-- lembrar de rever -->\n\n---\n\nFim.\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["codigo: linha 1\nlinha 2", "equacao", "p: Fim."]);
    expect(r.trazido.blocos[1]).toEqual({ tipo: "equacao", formula: "x = y", numeracao: "nenhuma" });
    expect(r.trazido.conferencia.naoVeio.map((l) => l.rotulo)).toEqual(["Comentário"]);
    expect(r.trazido.conferencia.simples.map((l) => l.rotulo)).toEqual([]);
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
    expect(r.trazido.conferencia.naoVeio[0].ocorrencias[0].detalhe).toBe("a.bmp (formato que o programa não abre)");
  });

  it("a figura em PDF entra (R27e-2), na página que o Pandoc ou o endereço dizem, ou na primeira", async () => {
    const pdf = new Uint8Array(readFileSync("testes/figuras/quatro-paginas.pdf"));
    const r = await ler("![Um](g.pdf)\n\n![Dois](g.pdf){page=2}\n\n![Três](g.pdf#page=3)\n\n![Quatro](g.pdf){width=50% page=4} e segue.\n", [apoioDe("g.pdf", pdf)]);
    const figuras = r.trazido.blocos.flatMap((b) => (b.tipo === "figura" ? [r.trazido.imagens.find((i) => i.id === b.imagem)!] : []));
    expect(figuras.map((i) => [i.formato, i.pagina])).toEqual([["pdf", undefined], ["pdf", 2], ["pdf", 3], ["pdf", 4]]);
    expect(new Set(figuras.map((i) => i.id)).size).toBe(4);
    expect(resumoDosBlocos(r.trazido.blocos).filter((b) => b.startsWith("p:"))).toEqual(["p: e segue."]);
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
  });

  it("o que o “Para o Pandoc” do programa escreve volta na mesma página; no texto pronto, o arquivo vai inteiro, sem dizer qual", async () => {
    const norma = carregarNorma("abnt.txt");
    const doc = trabalhoDeTabelas(norma, "beiradas", [{ tipo: "figura", imagem: "p2", titulo: [{ texto: "A energia" }], fonte: [], fontePropria: true }]);
    doc.imagens = [figuraDeProva("p2", "quatro-paginas.pdf", 173, 245, 2)];
    const levar = (citacoesComo: "pandoc" | "pronto") => documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl, citacoesComo });
    expect(levar("pronto").texto).not.toContain("page=");
    const levado = levar("pandoc");
    expect(levado.imagens.map((i) => i.caminho)).toEqual([expect.stringMatching(/figura-1\.pdf$/)]);
    const r = await ler(levado.texto, levado.imagens.map((i) => apoioDe(i.caminho, i.dados)));
    expect(r.trazido.imagens).toMatchObject([{ formato: "pdf", pagina: 2 }]);
  });

  it("a imagem no meio do texto sai do parágrafo para ser uma figura; dentro de uma tabela, não vem", async () => {
    const r = await ler("Antes ![](a.png) depois.\n\n| x |\n| --- |\n| ![](a.png) |\n", [apoioDe("a.png", PNG)]);
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["p: Antes", "figura: ", "p: depois.", "tabela 2x1 cab=1"]);
    expect(r.trazido.conferencia.naoVeio.map((l) => l.rotulo)).toEqual(["Imagem dentro de uma tabela"]);
  });
});

describe("o que faltava do Markdown (16f-2)", () => {
  it("a nota escrita na linha (^[assim]) vira nota do Apud, com o itálico e os colchetes de dentro", async () => {
    const r = await ler("# Introdução\n\nA escuta^[Ver o *capítulo* 2 [e o anexo].] começa cedo. Outra^[Segunda\nlinha da nota.].\n\nSem nota: 2^[ nem colchete");
    const p = r.trazido.blocos[1] as Extract<Bloco, { tipo: "paragrafo" }>;
    const notas = p.trechos.filter((t) => "nota" in t) as Array<{ nota: { trechos: Trecho[] } }>;
    expect(notas.map((n) => texto(n.nota.trechos))).toEqual(["Ver o capítulo 2 [e o anexo].", "Segunda linha da nota."]);
    expect(notas[0].nota.trechos).toContainEqual({ texto: "capítulo", marcas: ["italico"] });
    expect(texto(p.trechos)).toBe("A escuta começa cedo. Outra.");
    // O "^[" sem o colchete de fechar fica como texto.
    expect(texto((r.trazido.blocos[2] as Extract<Bloco, { tipo: "paragrafo" }>).trechos)).toBe("Sem nota: 2^[ nem colchete");
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
  });

  it("o [TOC] sai, como o sumário escrito, e a conferência diz; dentro do código, fica", async () => {
    const r = await ler("# Título\n\n[TOC]\n\nTexto.\n\n[[_TOC_]]\n\n```\n[TOC]\n```\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["h1: Título", "p: Texto.", "codigo: [TOC]"]);
    expect(r.trazido.conferencia.naoVeio).toEqual([{ rotulo: AVISO_DO_SUMARIO_ESCRITO, ocorrencias: [{ detalhe: "[TOC]" }, { detalhe: "[[_TOC_]]" }] }]);
  });

  it("a dedicatória e a epígrafe sem título no alto (o jeito do Markdown do Apud) viram sugestões da Abertura", async () => {
    const md = "---\ntitle: A escuta\n---\n\n> Aos meus pais.\n\n> A palavra é metade de quem fala.\n>\n> — Montaigne\n\n# Introdução\n\nTexto.\n\n> Uma citação longa no meio do texto fica.\n";
    const r = await ler(md);
    const s = r.trazido.conferencia.sugestoes;
    expect(s.map((x) => x.tipo === "abertura" && [x.bloco.tipo, x.texto])).toEqual([
      ["dedicatoria", "Aos meus pais."],
      ["epigrafe", "A palavra é metade de quem fala."],
    ]);
    // Não há capa a ignorar: tudo o que vem antes da Introdução é da Abertura.
    expect(s.some((x) => x.tipo === "ignorar")).toBe(false);
    const feito = comAsSugestoes(r, s).trazido;
    expect(feito.abertura).toEqual([
      { tipo: "dedicatoria", paragrafos: [[{ texto: "Aos meus pais." }]] },
      { tipo: "epigrafe", paragrafos: [[{ texto: "A palavra é metade de quem fala." }]], autoria: "Montaigne" },
    ]);
    expect(resumoDosBlocos(feito.blocos)).toEqual(["h1: Introdução", "p: Texto.", "citação: Uma citação longa no meio do texto fica."]);
  });

  it("W42: a citação longa depois de um parágrafo do texto (a introdução sem título da APA) não vira dedicatória nem epígrafe", async () => {
    const corpo = "A população em situação de rua é uma das mais expostas à violência do Estado, e os dados mostram isso há anos. ".repeat(4);
    const md = `---\ntitle: A escuta\n---\n\n${corpo}\n\n> As ações de resgate social, que em Balneário Camboriú tomaram outro nome.\n\nOutro parágrafo.\n\n> ... foi ficando mais e mais evidente que a cidade não queria vê-los.\n\n# Metodologia\n\nTexto.\n`;
    const r = await ler(md);
    expect(r.trazido.conferencia.sugestoes.filter((x) => x.tipo === "abertura")).toEqual([]);
  });

  it("a tarefa [ ] do Obsidian continua item comum, sem a caixa", async () => {
    const r = await ler("- [ ] Ler o capítulo\n- [x] Escrever o resumo\n");
    expect(resumoDosBlocos(r.trazido.blocos)).toEqual(["lista: Ler o capítulo | Escrever o resumo"]);
  });
});
