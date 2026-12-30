// @vitest-environment jsdom
// A peça do .docx da porta de entrada (16b), com os exemplos de testes/docx/ (o guia está em
// testes/docx/LEIA-ME.md): os estilos do Word em português, as listas, a tabela e a figura; as citações
// do plugin do Zotero e do Mendeley; o controle de alterações, os comentários, a caixa de texto e o cabeçalho.

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dadosVazios, ehCitacao, ehNota, textoSimples, type Bloco, type Citacao, type Trecho } from "../../documento/modelo";
import { carregarPerfil } from "../../../scripts/prova-lib";
import { escreverArquivo, lerArquivo } from "../../arquivos/formato";
import { trabalhoNovo } from "../../telas/trabalho";
import { abrirArquivo } from "./abrir";
import { lerDocx, semOComecoDaFonte, semORotulo } from "./docx";
import type { PedacoDeFora } from "./forma";
import { traduzir, type Conferencia } from "./tradutor";

const exemplo = (nome: string) => new Uint8Array(readFileSync(`${process.cwd()}/testes/docx/${nome}`));
const trazer = async (nome: string) => {
  const lido = lerDocx(exemplo(nome));
  return { ...(await traduzir(lido.documento)), titulo: lido.titulo };
};
const tipos = (blocos: Bloco[]) => blocos.map((b) => b.tipo);
const texto = (b: Bloco) => ("trechos" in b ? textoSimples(b.trechos) : "");
const rotulos = (linhas: Conferencia["naoVeio"]) => linhas.map((l) => l.rotulo);
const linha = (linhas: Conferencia["naoVeio"], rotulo: string) => linhas.find((l) => l.rotulo === rotulo)?.ocorrencias;
const citacoes = (trechos: Trecho[]): Citacao[] => trechos.flatMap((t) => (ehCitacao(t) ? [t.citacao] : ehNota(t) ? citacoes(t.nota.trechos) : []));

describe("a estrutura do Word (os estilos em português, as listas, a tabela, a figura)", () => {
  for (const nome of ["estrutura.docx", "estrutura-pelo-libreoffice.docx"]) {
    it(`${nome}: os blocos, na ordem`, async () => {
      const t = await trazer(nome);
      expect(tipos(t.blocos)).toEqual(["paragrafo", "titulo", "paragrafo", "titulo", "titulo", "lista", "lista", "citacaoLonga", "paragrafo", "tabela", "figura", "paragrafo", "paragrafo", "titulo", "titulo", "paragrafo"]);
    });
  }

  it("os títulos: o Título 1 (o nome do Word é “heading 1” em qualquer idioma), o estilo da pessoa baseado no Título 2, o estilo com o nível de estrutura e o nível escrito no próprio parágrafo", async () => {
    const t = await trazer("estrutura.docx");
    const titulos = t.blocos.flatMap((b) => (b.tipo === "titulo" ? [[b.nivel, texto(b)]] : []));
    expect(titulos).toEqual([
      [1, "Introdução"],
      [2, "O método"],
      [3, "Uma seção pelo nível"],
      [2, "Nível escrito no parágrafo"],
      [5, "Um título de nível 6"],
    ]);
    expect(linha(t.conferencia.simples, "Título de nível 6 (entrou como nível 5)")).toHaveLength(1);
  });

  it("o estilo “Título” do Word: o texto entra como parágrafo e vira o título sugerido (antes do título das propriedades)", async () => {
    const t = await trazer("estrutura.docx");
    expect(texto(t.blocos[0])).toBe("Um trabalho de teste");
    expect(t.titulo).toBe("Um trabalho de teste");
    // 16f: a conferência sugere tirá-lo do texto (ele já é o título do trabalho).
    const aberto = await abrirArquivo("estrutura.docx", exemplo("estrutura.docx"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(aberto.trazido.conferencia.sugestoes.filter((s) => s.tipo === "tituloDoTrabalho")).toMatchObject([{ bloco: 0, texto: "Um trabalho de teste" }]);
  });

  it("o itálico, o negrito, o estilo de caractere “Forte”, o sobrescrito e o subscrito (R23), e a nota de rodapé no lugar dela", async () => {
    const t = await trazer("estrutura.docx");
    const p = t.blocos[2];
    if (p.tipo !== "paragrafo") throw new Error("esperava um parágrafo");
    expect(p.trechos.slice(0, 10)).toEqual([
      { texto: "Texto com " },
      { texto: "itálico", marcas: ["italico"] },
      { texto: ", " },
      { texto: "negrito", marcas: ["negrito"] },
      { texto: ", " },
      { texto: "forte", marcas: ["negrito"] },
      { texto: ", H" },
      { texto: "2", marcas: ["subscrito"] },
      { texto: "O e x" },
      { texto: "2", marcas: ["sobrescrito"] },
    ]);
    expect(p.trechos[11]).toEqual({ nota: { trechos: [{ texto: "Uma nota de rodapé com " }, { texto: "itálico", marcas: ["italico"] }, { texto: "." }] } });
    expect(t.conferencia.simples.filter((l) => l.rotulo.includes("ubscrito"))).toEqual([]);
  });

  it("a lista numerada com a lista de dentro (a. e b.) e a lista com marcadores, separadas", async () => {
    const t = await trazer("estrutura.docx");
    const [numerada, marcadores] = t.blocos.filter((b) => b.tipo === "lista");
    expect(numerada).toEqual({
      tipo: "lista",
      sequencia: true,
      itens: [
        { trechos: [{ texto: "Primeiro item" }] },
        { trechos: [{ texto: "Segundo item" }], subitens: [{ trechos: [{ texto: "Subitem a" }] }, { trechos: [{ texto: "Subitem b" }] }] },
        { trechos: [{ texto: "Terceiro item" }] },
      ],
    });
    expect(marcadores).toEqual({ tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "Um marcador" }] }, { trechos: [{ texto: "Outro marcador" }] }] });
  });

  it("a citação longa pelo estilo “Quote”: os parágrafos seguidos ficam juntos, e a quebra de linha começa outro", async () => {
    const t = await trazer("estrutura.docx");
    const c = t.blocos.find((b) => b.tipo === "citacaoLonga");
    expect(c?.tipo === "citacaoLonga" && c.paragrafos.map(textoSimples)).toEqual(["O primeiro parágrafo da citação longa.", "A linha depois da quebra.", "O segundo parágrafo da citação longa."]);
  });

  it("a nota de fim também vira nota do Apud", async () => {
    const t = await trazer("estrutura.docx");
    const p = t.blocos.find((b) => texto(b).startsWith("Um parágrafo com nota de fim"));
    expect(p && "trechos" in p && p.trechos[1]).toEqual({ nota: { trechos: [{ texto: "Uma nota de fim." }] } });
    expect(t.conferencia.reconhecido.notas).toBe(2);
  });

  it("a tabela: a junção para o lado (gridSpan) e para baixo (vMerge), as duas linhas de cabeçalho e a legenda de antes (sem o “Tabela 1 –”)", async () => {
    const t = await trazer("estrutura.docx");
    const tabela = t.blocos.find((b) => b.tipo === "tabela");
    if (tabela?.tipo !== "tabela") throw new Error("esperava a tabela");
    expect(tabela.linhas.map((l) => l.map(textoSimples))).toEqual([
      ["Grupo", "Resultado", ""],
      ["", "Antes", "Depois"],
      ["Visita", "140", "128 (média)"],
    ]);
    expect(tabela.juncoes).toEqual([
      { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
      { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
    ]);
    expect(tabela.cabecalho).toBe(2);
    expect(tabela.titulo).toEqual([{ texto: "Pressão antes e depois" }]);
    expect(tabela.linhas[2][0]).toEqual([{ texto: "Visita", marcas: ["italico"] }]);
    expect(linha(t.conferencia.simples, "Célula com mais de um parágrafo (ficaram numa linha só)")).toHaveLength(1);
  });

  it("a figura: a imagem de dentro do pacote e a legenda de depois (sem o “Figura 1:”)", async () => {
    const t = await trazer("estrutura.docx");
    const figura = t.blocos.find((b) => b.tipo === "figura");
    if (figura?.tipo !== "figura") throw new Error("esperava a figura");
    expect(figura.titulo).toEqual([{ texto: "Uma imagem de teste" }]);
    expect(t.imagens).toHaveLength(1);
    expect(t.imagens[0]).toMatchObject({ formato: "png", nome: "Gráfico de barras" });
  });

  it("o que não tem lugar: o endereço do link (o texto entra; o link que é o próprio endereço não avisa); a equação entra (R27b)", async () => {
    const t = await trazer("estrutura.docx");
    expect(texto(t.blocos.find((b) => texto(b).startsWith("Veja"))!)).toBe("Veja o site do projeto e https://exemplo.org/outro.");
    expect(linha(t.conferencia.naoVeio, "Endereço de um link (o texto entrou, o endereço não)")).toEqual([{ detalhe: "o site do projeto: https://exemplo.org/projeto", perto: "Veja o site do projeto e https://exemplo.org/outro." }]);
    expect(t.blocos).toContainEqual({ tipo: "paragrafo", trechos: [{ texto: "A conta " }, { formula: "a=b+c" }, { texto: " fecha." }] });
    expect(rotulos(t.conferencia.naoVeio)).not.toContain("Equação");
  });

  it("sem o estilo “Título”, o título sugerido vem das propriedades do arquivo", () => {
    // O mesmo arquivo, com o estilo do título trocado pelo Normal.
    const bytes = exemplo("estrutura.docx");
    const arquivos = unzipSync(bytes);
    arquivos["word/document.xml"] = strToU8(strFromU8(arquivos["word/document.xml"]).replace('<w:pStyle w:val="Ttulo"/>', ""));
    expect(lerDocx(zipSync(arquivos)).titulo).toBe("Título nas propriedades");
  });
});

describe("as citações do plugin do Zotero", () => {
  it("entram ligadas às obras: o lugar (página, capítulo), o “cf.” antes, o “Suprimir autor” (só o ano) e a citação dentro da nota", async () => {
    const t = await trazer("zotero.docx");
    const todas = t.blocos.flatMap((b) => ("trechos" in b ? citacoes(b.trechos) : []));
    const [silva, souza] = t.referencias.map((r) => r.id);
    expect(todas).toEqual([
      { tipo: "parenteses", obras: [{ referencia: silva, localizador: { tipo: "pagina", valor: "15" } }] },
      { tipo: "parenteses", obras: [{ referencia: souza }, { referencia: silva, localizador: { tipo: "outro", rotulo: "cap.", valor: "3" }, antes: "cf." }] },
      { tipo: "narrativa", obra: { referencia: souza }, autor: "só o ano" },
      { tipo: "parenteses", obras: [{ referencia: silva, localizador: { tipo: "pagina", valor: "20" } }] },
    ]);
    expect(t.conferencia.reconhecido).toMatchObject({ citacoes: 4, listasDeReferencias: 1 });
    expect(t.referencias).toHaveLength(2);
  });

  it("cada obra entra uma vez, com os dados do Zotero (o livro e o artigo, os autores, o ano, o DOI)", async () => {
    const t = await trazer("zotero.docx");
    expect(t.referencias).toHaveLength(2);
    expect(t.referencias[0]).toMatchObject({ tipo: "livro", titulo: "Atenção primária à saúde", subtitulo: "organização e cuidado", data: { ano: 2020 } });
    expect(t.referencias[1]).toMatchObject({ tipo: "artigo", titulo: "Adesão ao tratamento da hipertensão na atenção básica", doi: "10.1590/rsc.2019.0102" });
    expect(t.referencias[1].autores).toHaveLength(2);
  });

  it("a lista de referências que o plugin escreveu não entra: no lugar dela (e do título “Referências” de antes) entra a do Apud, e a conferência diz", async () => {
    const t = await trazer("zotero.docx");
    expect(t.blocos.some((b) => texto(b).startsWith("SILVA, M. A."))).toBe(false);
    expect(t.blocos.some((b) => b.tipo === "titulo" && texto(b) === "Referências")).toBe(false);
    expect(t.blocos[t.blocos.length - 1]).toEqual({ tipo: "referencias" });
    expect(rotulos(t.conferencia.naoVeio)).toContain("Lista de referências do Zotero (no lugar dela entrou uma montada pelas citações)");
  });

  it("a citação sem os dados que se leiam fica como o texto que o plugin escreveu, e a conferência avisa", async () => {
    const t = await trazer("zotero.docx");
    expect(t.blocos.some((b) => texto(b) === "Uma citação estragada fica como texto (Pereira, 2017).")).toBe(true);
    expect(linha(t.conferencia.simples, "Citação do Zotero sem os dados da obra (ficou como texto)")).toEqual([{ detalhe: "(Pereira, 2017)", perto: "Uma citação estragada fica como texto (Pereira, 2017)." }]);
  });
});

describe("as citações do Mendeley (o Desktop e o Mendeley Cite)", () => {
  it("o campo do Mendeley Desktop e o controle do Mendeley Cite entram ligados; a mesma obra (pelo DOI) é uma só", async () => {
    const t = await trazer("mendeley.docx");
    const todas = t.blocos.flatMap((b) => ("trechos" in b ? citacoes(b.trechos) : []));
    const [costa, rocha] = t.referencias.map((r) => r.id);
    expect(t.referencias.map((r) => r.titulo)).toEqual(["Grupos de educação em saúde e o controle da pressão", "O cuidado da pessoa com hipertensão"]);
    expect(todas).toEqual([
      { tipo: "parenteses", obras: [{ referencia: costa }, { referencia: rocha, localizador: { tipo: "pagina", valor: "42" } }] },
      { tipo: "parenteses", obras: [{ referencia: costa }] },
    ]);
  });

  it("as duas listas de referências (a do campo e a do controle) não entram, e a do Apud entra uma vez só", async () => {
    const t = await trazer("mendeley.docx");
    expect(t.blocos.some((b) => /^(COSTA|ROCHA), B\./.test(texto(b)))).toBe(false);
    expect(t.blocos.filter((b) => b.tipo === "referencias")).toHaveLength(1);
    expect(linha(t.conferencia.naoVeio, "Lista de referências do Mendeley (no lugar dela entrou uma montada pelas citações)")).toHaveLength(1);
  });
});

describe("as citações do EndNote", () => {
  // Um .docx mínimo, só com o corpo: o EndNote não põe os dados da obra no campo de um jeito que se leia.
  const docx = (corpo: string) =>
    zipSync({
      "[Content_Types].xml": strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
      "_rels/.rels": strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
      "word/document.xml": strToU8(`<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${corpo}</w:body></w:document>`),
    });
  const campo = (instrucao: string, resultado: string) =>
    `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve">${instrucao}</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>${resultado}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;

  it("a citação e a lista ficam como texto (nada se perde), e a conferência avisa as duas", async () => {
    const lido = lerDocx(docx(`<w:p><w:r><w:t xml:space="preserve">Um dado </w:t></w:r>${campo("ADDIN EN.CITE &lt;EndNote&gt;&lt;Cite&gt;&lt;/Cite&gt;&lt;/EndNote&gt;", "(Silva, 2020)")}<w:r><w:t>.</w:t></w:r></w:p><w:p><w:r><w:t>Referências</w:t></w:r></w:p><w:p>${campo("ADDIN EN.REFLIST", "SILVA, M. Um livro. 2020.")}</w:p>`));
    const t = await traduzir(lido.documento);
    expect(t.blocos.map(texto)).toEqual(["Um dado (Silva, 2020).", "Referências", "SILVA, M. Um livro. 2020."]);
    expect(rotulos(t.conferencia.simples)).toEqual(["Citação do EndNote (ficou como texto)", "Lista de referências do EndNote (ficou como texto)"]);
    expect(t.blocos.some((b) => b.tipo === "referencias")).toBe(false);
  });
});

describe("o controle de alterações, os comentários, a caixa de texto e o cabeçalho", () => {
  it("as alterações entram aceitas (o “Final” do Word): o inserido fica, o apagado sai, o movido aparece uma vez só", async () => {
    const t = await trazer("revisoes-e-comentarios.docx");
    expect(t.blocos.map(texto)).toEqual([
      "Discussão",
      "A equipe de saúde acompanha de perto as pessoas com hipertensão.",
      "Esta frase precisa de uma fonte. O texto continua depois do comentário.",
      "O cuidado continua em casa.",
      "Destaque: o vínculo vem antes do remédio.",
      "Esta frase foi movida para cá.",
      "E o parágrafo termina aqui.",
    ]);
    expect(linha(t.conferencia.simples, "Texto inserido com o controle de alterações (entrou aceito)")).toEqual([{ detalhe: "de saúde", perto: "A equipe de saúde acompanha de perto as…" }]);
    expect(linha(t.conferencia.naoVeio, "Texto apagado com o controle de alterações")).toEqual([{ detalhe: "muito", perto: "A equipe de saúde acompanha de perto as…" }]);
  });

  it("o comentário não entra: a conferência mostra o texto dele e onde estava", async () => {
    const t = await trazer("revisoes-e-comentarios.docx");
    expect(linha(t.conferencia.naoVeio, "Comentário")).toEqual([{ detalhe: "Qual é a fonte desse dado?", perto: "Esta frase precisa de uma fonte. O texto…" }]);
  });

  it("a caixa de texto vira parágrafo logo depois do dela (uma vez só: a reserva antiga do Word não repete)", async () => {
    const t = await trazer("revisoes-e-comentarios.docx");
    expect(t.blocos.filter((b) => texto(b).startsWith("Destaque"))).toHaveLength(1);
    expect(linha(t.conferencia.simples, "Caixa de texto (o texto entrou como parágrafo)")).toEqual([{ detalhe: "Destaque: o vínculo vem antes do remédio.", perto: "O cuidado continua em casa." }]);
  });

  it("o cabeçalho com texto vai para a conferência; o rodapé só com o número da página, não", async () => {
    const t = await trazer("revisoes-e-comentarios.docx");
    expect(linha(t.conferencia.naoVeio, "Cabeçalho ou rodapé (o modelo cuida deles)")).toEqual([{ detalhe: "Universidade de Teste — Curso de Enfermagem" }]);
  });
});

describe("pelo “A partir de um arquivo…”", () => {
  it("o .docx abre como trabalho novo, com as obras das citações junto", async () => {
    const r = await abrirArquivo("zotero.docx", exemplo("zotero.docx"));
    if ("erro" in r) throw new Error(r.erro);
    expect(r.titulo).toBe("zotero");
    expect(r.trazido.referencias).toHaveLength(2);
  });

  it("o trabalho novo: as obras entram no trabalho, com as citações ligadas a elas", async () => {
    const aberto = await abrirArquivo("zotero.docx", exemplo("zotero.docx"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    const t = trabalhoNovo({ dados: { ...dadosVazios(), titulo: "Um título" }, resumo: null, texto: { blocos: aberto.trazido.blocos, imagens: [], referencias: aberto.trazido.referencias } }, carregarPerfil("abnt.txt").modelo);
    expect(t.documento.referencias).toEqual(aberto.trazido.referencias);
    const ids = new Set(t.documento.referencias.map((r) => r.id));
    const citadas = JSON.stringify(t.documento.blocos).match(/"referencia":"[^"]+"/g)!.map((x) => x.slice(14, -1));
    expect(citadas.length).toBeGreaterThan(0);
    expect(citadas.every((c) => ids.has(c))).toBe(true);
    const lido = lerArquivo(escreverArquivo(t));
    expect(lido.ok && lido.trabalho.documento).toEqual(t.documento);
  });
});

describe("a legenda e a fonte sem o que o modelo escreve sozinho", () => {
  const t = (texto: string): PedacoDeFora => ({ tipo: "texto", texto });
  it("o rótulo e o número na mesma linha (ABNT), na linha de cima (APA), com número de capítulo; sem rótulo, fica como veio", () => {
    expect(semORotulo([t("Tabela 1 – Estratégias de apoio")])).toEqual([t("Estratégias de apoio")]);
    expect(semORotulo([t("Gráfico "), t("2"), t(" — Adesão")])).toEqual([t("Adesão")]);
    expect(semORotulo([t("Figura 3.2: Mapa")])).toEqual([t("Mapa")]);
    expect(semORotulo([t("Figura "), t("1"), { tipo: "quebra" }, t("Estimativa da população")])).toEqual([t("Estimativa da população")]);
    expect(semORotulo([t("Mapa da região")])).toEqual([t("Mapa da região")]);
  });
  it("o “Fonte:” e o “Nota.”", () => {
    expect(semOComecoDaFonte([t("Fonte: "), t("Elaborada pela autora (2026)")])).toEqual([t("Elaborada pela autora (2026)")]);
    expect(semOComecoDaFonte([t("Nota. Adaptado de Natalino (2023)")])).toEqual([t("Adaptado de Natalino (2023)")]);
  });
});
