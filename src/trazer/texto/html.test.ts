// @vitest-environment jsdom
// A peça do HTML da porta de entrada (16a), com os exemplos de testes/colar/: o que o Word, o Google
// Docs, o LibreOffice e uma página da web põem na área de transferência, e o .html aberto como arquivo.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Bloco, Tabela } from "../../documento/modelo";
import { caminhoDoArquivo, ehDePlanilha, lerHtml } from "./html";
import { traduzir, type Conferencia } from "./tradutor";

const exemplo = (nome: string) => readFileSync(`${process.cwd()}/testes/colar/${nome}`, "utf8");
const trazer = async (html: string, arquivo = false) => traduzir(lerHtml(html, { arquivo }));
const tipos = (blocos: Bloco[]) => blocos.map((b) => b.tipo);
const rotulos = (linhas: Conferencia["naoVeio"]) => linhas.map((l) => l.rotulo);
const texto = (b: Bloco) => ("trechos" in b ? b.trechos.map((t) => ("texto" in t ? t.texto : "[nota]")).join("") : "");

describe("o que o Word põe na área de transferência", () => {
  it("os títulos (o <h1> e o estilo com nível de tópico), o itálico, o negrito, a nota, a lista dentro da lista, a citação e a tabela com junções", async () => {
    const t = await trazer(exemplo("word.html"));
    expect(tipos(t.blocos)).toEqual(["titulo", "paragrafo", "titulo", "lista", "citacaoLonga", "paragrafo", "tabela", "paragrafo", "paragrafo"]);
    // O número que o Word põe sozinho no título fica escrito: o Apud o tira quando o modelo numera.
    expect(t.blocos[0]).toEqual({ tipo: "titulo", nivel: 1, trechos: [{ texto: "1 INTRODUÇÃO" }] });
    expect(t.blocos[2]).toEqual({ tipo: "titulo", nivel: 2, trechos: [{ texto: "1.1 Os objetivos" }] });
    const p = t.blocos[1];
    expect(p.tipo === "paragrafo" && p.trechos.slice(0, 5)).toEqual([
      { texto: "O acolhimento na " },
      { texto: "atenção básica", marcas: ["italico"] },
      { texto: " é discutido por " },
      { texto: "Merhy", marcas: ["negrito"] },
      { texto: " como uma tecnologia leve" },
    ]);
    // A nota do Word vira nota do Apud, sem o "[1]".
    expect(p.tipo === "paragrafo" && p.trechos[5]).toEqual({
      nota: { trechos: [{ texto: "Ver MERHY, E. E. " }, { texto: "Saúde", marcas: ["italico"] }, { texto: ": a cartografia do trabalho vivo. São Paulo: Hucitec, 2002." }] },
    });
    // Sem o [FD1] do comentário; os espaços do Word viram um; o espaço que não quebra sozinho ("p. 15") fica.
    expect(texto(p)).toContain("centrada no vínculo. A fórmula da água é H2O, e o termo aparece na p.\u00a015.");
    expect(t.blocos[3]).toEqual({
      tipo: "lista",
      sequencia: false,
      itens: [{ trechos: [{ texto: "compreender o acolhimento:" }], subitens: [{ trechos: [{ texto: "na recepção;" }] }, { trechos: [{ texto: "na escuta;" }] }] }, { trechos: [{ texto: "descrever as práticas." }] }],
    });
    expect(t.blocos[4]).toMatchObject({ tipo: "citacaoLonga", paragrafos: [[{ texto: expect.stringMatching(/^A clínica ampliada.*p\. 52\)\.$/) }]] });
    const tabela = t.blocos[6] as Tabela;
    expect(tabela.linhas.map((l) => l.map((c) => c.map((x) => ("texto" in x ? x.texto : "")).join("")))).toEqual([
      ["Grupo", "Sexo", ""],
      ["", "Masculino", "Feminino"],
      ["Adultos (18 a 59 anos)", "12", "15"],
    ]);
    expect(tabela.juncoes).toEqual([
      { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
      { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
    ]);
    expect(tabela.cabecalho).toBe(1);
  });

  it("a conferência: o comentário com o texto dele, o endereço do link, a imagem do computador de quem copiou, o subscrito e a célula com dois parágrafos", async () => {
    const { conferencia: c } = await trazer(exemplo("word.html"));
    expect(c.reconhecido).toEqual({ titulos: 2, paragrafos: 4, citacoesLongas: 1, listas: 1, notas: 1, tabelas: 1, figuras: 0, citacoes: 0, obras: 0 });
    expect(c.naoVeio).toEqual([
      { rotulo: "Comentário", ocorrencias: [{ detalhe: "Conferir a página da citação.", perto: "O acolhimento na atenção básica é discutido por…" }] },
      { rotulo: "Endereço de um link (o texto entrou, o endereço não)", ocorrencias: [{ detalhe: "portal do Ministério: https://www.gov.br/saude", perto: "Mais informações em portal do Ministério." }] },
      { rotulo: "Imagem (insira pela Figura)", ocorrencias: [{ detalhe: "clip_image002.png", perto: "depois de “Fonte: Elaborado pelo autor (2026).”" }] },
    ]);
    expect(c.simples.map((l) => l.rotulo)).toEqual(["Subscrito (ficou como texto comum)", "Célula com mais de um parágrafo (ficaram numa linha só)"]);
    expect(c.sugestoes).toEqual([]);
  });
});

describe("o que o Google Docs põe na área de transferência", () => {
  it("o <b> de fora não é negrito; o negrito e o itálico vêm do estilo; a lista com aria-level; a nota pelo par de links", async () => {
    const t = await trazer(exemplo("google-docs.html"));
    expect(tipos(t.blocos)).toEqual(["titulo", "paragrafo", "titulo", "lista", "tabela"]);
    const p = t.blocos[1];
    expect(p.tipo === "paragrafo" && p.trechos.map((x) => ("texto" in x ? [x.texto, x.marcas ?? []] : "nota"))).toEqual([
      ["O acolhimento na ", []],
      ["atenção básica", ["italico"]],
      [" é discutido por ", []],
      ["Merhy", ["negrito"]],
      [" como tecnologia leve.", []],
      "nota",
      ["2", ["sobrescrito"]],
    ]);
    expect(t.blocos[3]).toMatchObject({ tipo: "lista", sequencia: true, itens: [{ subitens: [{}, {}] }, {}] });
    expect((t.blocos[4] as Tabela).juncoes).toHaveLength(2);
    expect(rotulos(t.conferencia.naoVeio)).toEqual(["Imagem (insira pela Figura)"]);
  });
});

describe("o que o LibreOffice põe na área de transferência (gerado pelo próprio LibreOffice 24.2)", () => {
  it("a nota sdfootnote, as listas vizinhas numa lista só, a tabela com junções e a imagem que vem dentro do HTML", async () => {
    const t = await trazer(exemplo("libreoffice.html"));
    expect(tipos(t.blocos)).toEqual(["titulo", "paragrafo", "titulo", "lista", "paragrafo", "tabela", "figura", "paragrafo"]);
    expect(t.blocos[3]).toMatchObject({ tipo: "lista", itens: [{ trechos: [{ texto: "Compreender o acolhimento:" }], subitens: [{}, {}] }, { trechos: [{ texto: "Descrever as práticas." }] }] });
    expect(t.conferencia.reconhecido.notas).toBe(1);
    expect((t.blocos[5] as Tabela).linhas).toHaveLength(4);
    expect(t.imagens).toHaveLength(1);
    expect(t.imagens[0]).toMatchObject({ formato: "png", largura: 53, altura: 32 });
    expect(t.blocos[6]).toEqual({ tipo: "figura", imagem: t.imagens[0].id, titulo: [], fonte: [] });
  });
});

describe("uma página da web aberta como arquivo", () => {
  it("só o texto principal; a figura com a legenda; a tabela com o caption e o thead; a nota da Wikipédia; o vídeo e o link na conferência", async () => {
    const t = await trazer(exemplo("pagina-da-web.html"), true);
    expect(tipos(t.blocos)).toEqual(["titulo", "paragrafo", "titulo", "citacaoLonga", "lista", "figura", "tabela", "paragrafo", "titulo"]);
    expect(t.blocos.some((b) => texto(b).includes("Início") || texto(b).includes("©"))).toBe(false);
    expect(t.blocos[5]).toMatchObject({ tipo: "figura", titulo: [{ texto: "Atendimentos por mês em 2025" }] });
    expect(t.blocos[6]).toMatchObject({ tipo: "tabela", cabecalho: 1, titulo: [{ texto: "Equipes por região" }] });
    expect(texto(t.blocos[1])).toBe("O acolhimento é uma tecnologia leve do cuidado[nota], segundo Merhy. Leia o relatório completo ou visite https://example.org.");
    expect(rotulos(t.conferencia.naoVeio)).toEqual(["O resto da página, fora do texto principal (menus, rodapé)", "Endereço de um link (o texto entrou, o endereço não)", "Conteúdo de outra página (vídeo, mapa…)"]);
    expect(t.conferencia.naoVeio[2].ocorrencias[0].perto).toBe("depois de “Veja o vídeo:”");
  });

  it("colado (e não aberto), a página entra inteira", async () => {
    const t = await trazer(exemplo("pagina-da-web.html"));
    expect(t.blocos.some((b) => texto(b).includes("©"))).toBe(true);
  });
});

describe("os casos pequenos", () => {
  it("o título de nível 6 vira 5; o vazio sai; o <br> começa outro parágrafo; o espaço entre blocos não conta", async () => {
    const t = await trazer("<h6>Seis</h6>\n<p>&nbsp;</p>\n<p>um<br>dois</p>\n<h2> </h2>");
    expect(t.blocos).toEqual([
      { tipo: "titulo", nivel: 5, trechos: [{ texto: "Seis" }] },
      { tipo: "paragrafo", trechos: [{ texto: "um" }] },
      { tipo: "paragrafo", trechos: [{ texto: "dois" }] },
    ]);
    expect(t.conferencia.simples[0].rotulo).toBe("Título de nível 6 (entrou como nível 5)");
  });

  it("o texto apagado no controle de alterações não entra (e é avisado); o inserido entra", async () => {
    const t = await trazer("<p>O texto <del>velho</del><ins>novo</ins> ficou.</p>");
    expect(texto(t.blocos[0])).toBe("O texto novo ficou.");
    expect(t.conferencia.naoVeio).toEqual([{ rotulo: "Texto apagado com o controle de alterações", ocorrencias: [{ detalhe: "velho", perto: "O texto novo ficou." }] }]);
  });

  it("a equação do Word e a caixa de texto", async () => {
    const t = await trazer(
      `<p class=MsoNormal>Seja <![if !msEquation]><img src="file:///C:/x/clip_image003.png"><![endif]> a média.</p>` +
        `<div v:shape="Caixa_1" class=shape><p class=MsoNormal>Texto da caixa</p></div>`,
    );
    expect(tipos(t.blocos)).toEqual(["paragrafo", "paragrafo"]);
    expect(texto(t.blocos[1])).toBe("Texto da caixa");
    expect(rotulos(t.conferencia.naoVeio)).toEqual(["Equação"]);
    expect(rotulos(t.conferencia.simples)).toEqual(["Caixa de texto (o texto entrou como parágrafo)"]);
  });

  it("o link cujo texto é o próprio endereço não perde nada", async () => {
    const t = await trazer(`<p>Veja <a href="https://www.scielo.br/">www.scielo.br</a>.</p>`);
    expect(t.conferencia.naoVeio).toEqual([]);
  });

  it("a imagem dentro de uma célula não cabe; a lista dentro de uma célula vira texto", async () => {
    const t = await trazer(`<table><tr><td>a</td><td><img src="x.png" alt="logo"></td></tr><tr><td><ul><li>um</li><li>dois</li></ul></td><td>b</td></tr></table>`);
    expect((t.blocos[0] as Tabela).linhas[1][0]).toEqual([{ texto: "um dois" }]);
    expect(rotulos(t.conferencia.naoVeio)).toEqual(["Imagem dentro de uma tabela"]);
    expect(rotulos(t.conferencia.simples)).toEqual(["Lista dentro de uma tabela (entrou como texto)", "Célula com mais de um parágrafo (ficaram numa linha só)"]);
  });

  it("a tabela de uma célula só é uma caixa: o texto entra como parágrafos", async () => {
    const t = await trazer(`<table><tr><td><p>Só</p><p>caixa</p></td></tr></table>`);
    expect(tipos(t.blocos)).toEqual(["paragrafo", "paragrafo"]);
  });

  it("a imagem no meio do parágrafo vira figura depois dele", async () => {
    const png = "iVBORw0KGgoAAAANSUhEUgAAACgAAAAYCAIAAAAH5iiXAAAAK0lEQVRIiWOUs+lhGAjANCC2jlo8avGoxaMWj1o8avGoxaMWj1o8ajFNAABLEwEWuMGa8QAAAABJRU5ErkJggg==";
    const t = await trazer(`<p>Antes <img src="data:image/png;base64,${png}"> depois</p><p>Fim</p>`);
    expect(tipos(t.blocos)).toEqual(["paragrafo", "figura", "paragrafo"]);
    expect(texto(t.blocos[0])).toBe("Antes depois");
  });

  it("o estilo Título do Word entra como parágrafo, e a conferência diz onde vai o título do trabalho", async () => {
    const t = await trazer(`<p class=MsoTitle>Acolhimento</p><p>Texto</p>`);
    expect(tipos(t.blocos)).toEqual(["paragrafo", "paragrafo"]);
    expect(t.conferencia.simples[0]).toMatchObject({ ocorrencias: [{ detalhe: "Acolhimento" }] });
  });

  it("a planilha (Excel, Calc, Google Planilhas) é reconhecida, e a tabela do Word não", () => {
    expect(ehDePlanilha(`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><table><tr><td>1</td></tr></table>`)).toBe(true);
    expect(ehDePlanilha(`<meta name=ProgId content=Excel.Sheet><table></table>`)).toBe(true);
    expect(ehDePlanilha(`<google-sheets-html-origin><table><tr><td data-sheets-value="{}">1</td></tr></table>`)).toBe(true);
    expect(ehDePlanilha(`<table><tr><td sdval="1" sdnum="1046;">1</td></tr></table>`)).toBe(true);
    expect(ehDePlanilha(exemplo("word.html"))).toBe(false);
    expect(ehDePlanilha(exemplo("google-docs.html"))).toBe(false);
    expect(ehDePlanilha(exemplo("libreoffice.html"))).toBe(false);
  });
});

describe("o endereço da imagem colada do Word (16b)", () => {
  it("o arquivo do computador vira o caminho dele; os outros endereços, nulo", () => {
    expect(caminhoDoArquivo("file:///C:/Users/FRANCI~1/AppData/Local/Temp/msohtmlclip1/01/clip_image002.png")).toBe("C:/Users/FRANCI~1/AppData/Local/Temp/msohtmlclip1/01/clip_image002.png");
    expect(caminhoDoArquivo("file:///C:/Users/Jos%C3%A9/Temp/clip_image001.jpg")).toBe("C:/Users/José/Temp/clip_image001.jpg");
    expect(caminhoDoArquivo("file:///tmp/msohtmlclip/clip_image001.png")).toBe("/tmp/msohtmlclip/clip_image001.png");
    expect(caminhoDoArquivo("https://lh3.googleusercontent.com/abc")).toBeNull();
    expect(caminhoDoArquivo("data:image/png;base64,iVBO")).toBeNull();
  });
});
