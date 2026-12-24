// @vitest-environment jsdom
// A peça do .odt da porta de entrada (16e), com os exemplos de testes/odt/ (o guia está em testes/odt/LEIA-ME.md):
// os .odt gravados pelo LibreOffice (a estrutura, as revisões e os comentários) e os casos que o LibreOffice
// não grava daqui (o Zotero, o arquivo com senha, a legenda pela numeração, o quadro com a legenda dentro),
// escritos à mão, no formato do OpenDocument.

import { strToU8, zipSync } from "fflate";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dadosVazios, ehCitacao, ehNota, textoSimples, type Bloco, type Citacao, type Trecho } from "../../documento/modelo";
import { carregarPerfil } from "../../../scripts/prova-lib";
import { escreverArquivo, lerArquivo } from "../../arquivos/formato";
import { trabalhoNovo } from "../../telas/trabalho";
import { abrirArquivo, EXTENSOES_PARA_ABRIR, formatoParaAbrir } from "./abrir";
import { lerOdt } from "./odt";
import { traduzir, type Conferencia } from "./tradutor";

const exemplo = (nome: string) => new Uint8Array(readFileSync(`${process.cwd()}/testes/odt/${nome}`));
const tipos = (blocos: Bloco[]) => blocos.map((b) => b.tipo);
const texto = (b: Bloco) => ("trechos" in b ? textoSimples(b.trechos) : "");
const rotulos = (linhas: Conferencia["naoVeio"]) => linhas.map((l) => l.rotulo);
const linha = (linhas: Conferencia["naoVeio"], rotulo: string) => linhas.find((l) => l.rotulo === rotulo)?.ocorrencias;
const citacoes = (trechos: Trecho[]): Citacao[] => trechos.flatMap((t) => (ehCitacao(t) ? [t.citacao] : ehNota(t) ? citacoes(t.nota.trechos) : []));

const trazerBytes = async (bytes: Uint8Array) => {
  const lido = lerOdt(bytes);
  return { ...(await traduzir(lido.documento)), titulo: lido.titulo };
};
const trazer = (nome: string) => trazerBytes(exemplo(nome));

// ---------------------------------------------------------------------------
// Um .odt mínimo, escrito à mão

const NS = [
  'office:version="1.3"',
  'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"',
  'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"',
  'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"',
  'xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0"',
  'xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"',
  'xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"',
  'xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"',
  'xmlns:xlink="http://www.w3.org/1999/xlink"',
  'xmlns:dc="http://purl.org/dc/elements/1.1/"',
  'xmlns:math="http://www.w3.org/1998/Math/MathML"',
  'xmlns:chart="urn:oasis:names:tc:opendocument:xmlns:chart:1.0"',
].join(" ");

interface Opcoes {
  /** Os estilos de dentro do pacote (styles.xml: os nomeados e os de lista). */
  estilos?: string;
  /** Os estilos automáticos do texto (content.xml). */
  automaticos?: string;
  extras?: Record<string, Uint8Array>;
  mimetype?: string;
  manifesto?: string;
  titulo?: string;
  mestre?: string;
}

function odt(corpo: string, o: Opcoes = {}): Uint8Array {
  const arquivos: Record<string, Uint8Array> = {
    mimetype: strToU8(o.mimetype ?? "application/vnd.oasis.opendocument.text"),
    "content.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><office:document-content ${NS}><office:automatic-styles>${o.automaticos ?? ""}</office:automatic-styles><office:body><office:text>${corpo}</office:text></office:body></office:document-content>`),
    "styles.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${NS}><office:styles>${o.estilos ?? ""}</office:styles><office:master-styles>${o.mestre ?? ""}</office:master-styles></office:document-styles>`),
    ...(o.titulo ? { "meta.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><office:document-meta ${NS}><office:meta><dc:title>${o.titulo}</dc:title></office:meta></office:document-meta>`) } : {}),
    ...(o.manifesto ? { "META-INF/manifest.xml": strToU8(o.manifesto) } : {}),
    ...(o.extras ?? {}),
  };
  return zipSync(arquivos);
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const estiloDeParagrafo = (nome: string, extra = "") => `<style:style style:name="${nome}" style:family="paragraph"${extra}/>`;
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4o6QERwzEcQDE4xEBYJBBnwAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

// ---------------------------------------------------------------------------

describe("a estrutura do LibreOffice (os estilos, as listas, a tabela, a figura)", () => {
  it("estrutura.odt: os blocos, na ordem (os mesmos do .docx que o LibreOffice abriu)", async () => {
    const t = await trazer("estrutura.odt");
    expect(tipos(t.blocos)).toEqual(["paragrafo", "titulo", "paragrafo", "titulo", "titulo", "lista", "lista", "citacaoLonga", "paragrafo", "tabela", "figura", "paragrafo", "paragrafo", "titulo", "titulo", "paragrafo"]);
  });

  it("os títulos: o “Heading 1” (o LibreOffice guarda o nome em inglês), o estilo da pessoa baseado no Heading 2, o estilo com o nível de estrutura e o nível escrito no parágrafo", async () => {
    const t = await trazer("estrutura.odt");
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

  it("o estilo “Title”: o texto entra como parágrafo e vira o título sugerido (antes do título das propriedades)", async () => {
    const t = await trazer("estrutura.odt");
    expect(texto(t.blocos[0])).toBe("Um trabalho de teste");
    expect(t.titulo).toBe("Um trabalho de teste");
    // 16f: a conferência sugere tirá-lo do texto (ele já é o título do trabalho).
    const aberto = await abrirArquivo("estrutura.odt", exemplo("estrutura.odt"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(aberto.trazido.conferencia.sugestoes.filter((s) => s.tipo === "tituloDoTrabalho")).toMatchObject([{ bloco: 0, texto: "Um trabalho de teste" }]);
  });

  it("sem o estilo “Title”, o título sugerido vem das propriedades do arquivo", async () => {
    const t = await trazerBytes(odt(`<text:p text:style-name="Standard">Texto.</text:p>`, { titulo: "Título nas propriedades" }));
    expect(t.titulo).toBe("Título nas propriedades");
    expect((await trazerBytes(odt(`<text:p>Texto.</text:p>`))).titulo).toBeUndefined();
  });

  it("o itálico, o negrito, o estilo de caractere “Strong Emphasis”, o sobrescrito e o subscrito (que vira texto comum), e a nota de rodapé no lugar dela", async () => {
    const t = await trazer("estrutura.odt");
    const p = t.blocos[2];
    if (p.tipo !== "paragrafo") throw new Error("esperava um parágrafo");
    expect(p.trechos.slice(0, 7)).toEqual([
      { texto: "Texto com " },
      { texto: "itálico", marcas: ["italico"] },
      { texto: ", " },
      { texto: "negrito", marcas: ["negrito"] },
      { texto: ", " },
      { texto: "forte", marcas: ["negrito"] },
      { texto: ", H2O e x" },
    ]);
    expect(p.trechos[7]).toEqual({ texto: "2", marcas: ["sobrescrito"] });
    expect(p.trechos[9]).toEqual({ nota: { trechos: [{ texto: "Uma nota de rodapé com " }, { texto: "itálico", marcas: ["italico"] }, { texto: "." }] } });
    expect(linha(t.conferencia.simples, "Subscrito (ficou como texto comum)")).toEqual([{ detalhe: "2", perto: "Texto com itálico, negrito, forte, H2O e x2." }]);
  });

  it("a lista numerada com a lista de dentro (a. e b.) e a lista com marcadores, separadas", async () => {
    const t = await trazer("estrutura.odt");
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
    const t = await trazer("estrutura.odt");
    const c = t.blocos.find((b) => b.tipo === "citacaoLonga");
    expect(c?.tipo === "citacaoLonga" && c.paragrafos.map(textoSimples)).toEqual(["O primeiro parágrafo da citação longa.", "A linha depois da quebra.", "O segundo parágrafo da citação longa."]);
  });

  it("a nota de fim também vira nota do Apud", async () => {
    const t = await trazer("estrutura.odt");
    const p = t.blocos.find((b) => texto(b).startsWith("Um parágrafo com nota de fim"));
    expect(p && "trechos" in p && p.trechos[1]).toEqual({ nota: { trechos: [{ texto: "Uma nota de fim." }] } });
    expect(t.conferencia.reconhecido.notas).toBe(2);
  });

  it("a tabela: a junção para o lado e para baixo (as células cobertas ficam de fora), as duas linhas de cabeçalho e a legenda de antes (sem o “Tabela 1 –”)", async () => {
    const t = await trazer("estrutura.odt");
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

  it("a figura: a imagem de dentro do pacote (Pictures/) e a legenda de depois (sem o “Figura 1:”)", async () => {
    const t = await trazer("estrutura.odt");
    const figura = t.blocos.find((b) => b.tipo === "figura");
    if (figura?.tipo !== "figura") throw new Error("esperava a figura");
    expect(figura.titulo).toEqual([{ texto: "Uma imagem de teste" }]);
    expect(t.imagens).toHaveLength(1);
    expect(t.imagens[0]).toMatchObject({ formato: "png", nome: "Gráfico de barras" });
  });

  it("o endereço do link não entra (o texto entra; o link que é o próprio endereço não avisa); os espaços seguidos (o <text:s/>) viram um, como em qualquer texto do Apud", async () => {
    const t = await trazer("estrutura.odt");
    expect(texto(t.blocos.find((b) => texto(b).startsWith("Veja"))!)).toBe("Veja o site do projeto e https://exemplo.org/outro.");
    expect(linha(t.conferencia.naoVeio, "Endereço de um link (o texto entrou, o endereço não)")).toEqual([{ detalhe: "o site do projeto: https://exemplo.org/projeto", perto: "Veja o site do projeto e https://exemplo.org/outro." }]);
    expect(texto(t.blocos.find((b) => texto(b).startsWith("A conta"))!)).toBe("A conta fecha.");
  });
});

describe("um .odt de outro programa (o Pandoc)", () => {
  it("pandoc.odt: os blocos e as marcas são os mesmos; a legenda da tabela, que o Pandoc escreve com um estilo que ele não define (TableCaption), fica ligada à tabela", async () => {
    const t = await trazer("pandoc.odt");
    expect(t.titulo).toBe("Um trabalho do Pandoc");
    expect(tipos(t.blocos)).toEqual(["paragrafo", "titulo", "paragrafo", "citacaoLonga", "lista", "tabela", "figura"]);
    const tabela = t.blocos[5];
    expect(tabela.tipo === "tabela" && [tabela.cabecalho, tabela.titulo]).toEqual([1, [{ texto: "Os números" }]]);
    const figura = t.blocos[6];
    expect(figura.tipo === "figura" && figura.titulo).toEqual([{ texto: "Uma figura" }]);
    expect(t.conferencia.reconhecido).toMatchObject({ titulos: 1, notas: 1, listas: 1, tabelas: 1, figuras: 1 });
  });
});

describe("o controle de alterações, os comentários, a caixa de texto e o cabeçalho", () => {
  it("as alterações entram aceitas: o inserido fica, o apagado sai (e a conferência diz os dois)", async () => {
    const t = await trazer("revisoes-e-comentarios.odt");
    expect(t.blocos.map(texto)).toEqual([
      "Discussão",
      "A equipe de saúde acompanha de perto as pessoas com hipertensão.",
      "Esta frase precisa de uma fonte. O texto continua depois do comentário.",
      "O cuidado continua em casa.",
      "Destaque: o vínculo vem antes do remédio.",
      "Esta frase foi movida para cá.",
      "E o parágrafo termina aqui.",
    ]);
    expect(linha(t.conferencia.simples, "Texto inserido com o controle de alterações (entrou aceito)")).toEqual([
      { detalhe: "de saúde", perto: "A equipe de saúde acompanha de perto as…" },
      { detalhe: "Esta frase foi movida para cá.", perto: "Esta frase foi movida para cá." },
    ]);
    expect(linha(t.conferencia.naoVeio, "Texto apagado com o controle de alterações")).toEqual([
      { detalhe: "muito", perto: "A equipe de saúde acompanha de perto as…" },
      // O LibreOffice guarda o texto movido como um apagado e um inserido: aparecem os dois.
      { detalhe: "Esta frase foi movida para cá.", perto: "E o parágrafo termina aqui." },
    ]);
  });

  it("o comentário não entra: a conferência mostra o texto dele e onde estava", async () => {
    const t = await trazer("revisoes-e-comentarios.odt");
    expect(linha(t.conferencia.naoVeio, "Comentário")).toEqual([{ detalhe: "Qual é a fonte desse dado?", perto: "Esta frase precisa de uma fonte. O texto…" }]);
  });

  it("a forma com texto (a caixa de texto do Word) vira parágrafo logo depois do dela, uma vez só", async () => {
    const t = await trazer("revisoes-e-comentarios.odt");
    expect(t.blocos.filter((b) => texto(b).startsWith("Destaque"))).toHaveLength(1);
    expect(linha(t.conferencia.simples, "Caixa de texto (o texto entrou como parágrafo)")).toEqual([{ detalhe: "Destaque: o vínculo vem antes do remédio.", perto: "O cuidado continua em casa." }]);
  });

  it("o cabeçalho com texto vai para a conferência; o rodapé só com o número da página, não", async () => {
    const t = await trazer("revisoes-e-comentarios.odt");
    expect(linha(t.conferencia.naoVeio, "Cabeçalho ou rodapé (o modelo cuida deles)")).toEqual([{ detalhe: "Universidade de Teste — Curso de Enfermagem" }]);
  });

  it("a inserção que atravessa parágrafos entra inteira na conferência", async () => {
    const corpo = `<text:tracked-changes><text:changed-region text:id="a"><text:insertion/></text:changed-region></text:tracked-changes>
      <text:p>Antes <text:change-start text:change-id="a"/>primeiro pedaço</text:p><text:p>segundo pedaço<text:change-end text:change-id="a"/> depois.</text:p>`;
    const t = await trazerBytes(odt(corpo));
    expect(t.blocos.map(texto)).toEqual(["Antes primeiro pedaço", "segundo pedaço depois."]);
    expect(linha(t.conferencia.simples, "Texto inserido com o controle de alterações (entrou aceito)")).toEqual([{ detalhe: "primeiro pedaço segundo pedaço", perto: "segundo pedaço depois." }]);
  });
});

describe("o arquivo que não abre", () => {
  const frase = "não é um documento do LibreOffice (.odt): o arquivo está estragado, tem senha ou é de outro tipo";

  it("um arquivo que não é um pacote, uma planilha (.ods), um pacote com senha e um sem o texto dentro dão a frase de sempre", () => {
    expect(() => lerOdt(strToU8("isto não é um .zip"))).toThrow(frase);
    expect(() => lerOdt(odt("<text:p>a</text:p>", { mimetype: "application/vnd.oasis.opendocument.spreadsheet" }))).toThrow(frase);
    const cifrado = '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0"><manifest:file-entry manifest:full-path="content.xml"><manifest:encryption-data manifest:checksum-type="SHA1"/></manifest:file-entry></manifest:manifest>';
    expect(() => lerOdt(odt("<text:p>a</text:p>", { manifesto: cifrado }))).toThrow(frase);
    expect(() => lerOdt(zipSync({ mimetype: strToU8("application/vnd.oasis.opendocument.text") }))).toThrow(frase);
  });

  it("pelo “A partir de um arquivo…”, a frase leva o nome do arquivo", async () => {
    const r = await abrirArquivo("tcc.odt", strToU8("isto não é um .zip"));
    expect(r).toEqual({ erro: `“tcc.odt” ${frase}.` });
  });
});

describe("o texto, os espaços e as marcas", () => {
  it("os espaços seguidos viram um (o ODF junta), o <text:s/> e o <text:tab/> também (o texto do Apud não guarda espaços seguidos), e o começo e o fim do parágrafo saem", async () => {
    const t = await trazerBytes(odt(`<text:p>   Um   texto\n  com <text:span>espaços </text:span> <text:span>juntos</text:span>,<text:s text:c="3"/>três<text:tab/>e uma tabulação.<text:s/></text:p>`));
    expect(t.blocos.map(texto)).toEqual(["Um texto com espaços juntos, três e uma tabulação."]);
  });

  it("o destaque dentro do destaque soma, e o estilo de dentro que desliga (font-style normal) vale mais; a posição vem do estilo", async () => {
    const automaticos = `
      <style:style style:name="I" style:family="text"><style:text-properties fo:font-style="italic"/></style:style>
      <style:style style:name="B" style:family="text"><style:text-properties fo:font-weight="700"/></style:style>
      <style:style style:name="N" style:family="text"><style:text-properties fo:font-style="normal"/></style:style>
      <style:style style:name="S" style:family="text"><style:text-properties style:text-position="33% 58%"/></style:style>
      <style:style style:name="D" style:family="text"><style:text-properties style:text-position="-33% 58%"/></style:style>`;
    const t = await trazerBytes(odt(`<text:p><text:span text:style-name="I">a <text:span text:style-name="B">b</text:span> <text:span text:style-name="N">c</text:span></text:span> d<text:span text:style-name="S">e</text:span><text:span text:style-name="D">f</text:span></text:p>`, { automaticos }));
    const p = t.blocos[0];
    expect("trechos" in p && p.trechos).toEqual([
      { texto: "a ", marcas: ["italico"] },
      { texto: "b", marcas: ["negrito", "italico"] },
      { texto: " ", marcas: ["italico"] },
      { texto: "c d" },
      { texto: "e", marcas: ["sobrescrito"] },
      { texto: "f" },
    ]);
  });

  it("o estilo com o nível de estrutura num parágrafo comum (text:p) é título; o nível 10 vira 5", async () => {
    const automaticos = `<style:style style:name="Capitulo" style:family="paragraph" style:default-outline-level="2"/><style:style style:name="Filho" style:family="paragraph" style:parent-style-name="Capitulo"/>`;
    const t = await trazerBytes(odt(`<text:p text:style-name="Capitulo">Um</text:p><text:p text:style-name="Filho">Dois</text:p><text:h text:outline-level="10">Dez</text:h><text:h>Sem nível</text:h>`, { automaticos }));
    expect(t.blocos.map((b) => (b.tipo === "titulo" ? b.nivel : b.tipo))).toEqual([2, 2, 5, 1]);
  });

  it("os nomes dos estilos em português e o nome codificado (Título_20_1, Citação) valem", async () => {
    const estilos = `<style:style style:name="Título_20_1" style:display-name="Título 1" style:family="paragraph"/><style:style style:name="Citação_20_longa" style:display-name="Citação longa" style:family="paragraph"/>`;
    const t = await trazerBytes(odt(`<text:p text:style-name="Título_20_1">Um título</text:p><text:p text:style-name="Citação_20_longa">Uma citação.</text:p>`, { estilos }));
    expect(tipos(t.blocos)).toEqual(["titulo", "citacaoLonga"]);
  });
});

describe("as listas", () => {
  const estilos = `
    <text:list-style style:name="Numerada"><text:list-level-style-number text:level="1" style:num-format="1"/><text:list-level-style-bullet text:level="2" text:bullet-char="•"/></text:list-style>
    <text:list-style style:name="Marcas"><text:list-level-style-bullet text:level="1" text:bullet-char="•"/></text:list-style>
    <text:list-style style:name="SemNumero"><text:list-level-style-number text:level="1" style:num-format=""/></text:list-style>`;

  it("o tipo vem do estilo da lista, nível a nível; o item com dois parágrafos é um item só; a lista sem estilo é de marcadores", async () => {
    const t = await trazerBytes(
      odt(
        `<text:list text:style-name="Numerada">
           <text:list-item><text:p>Primeiro</text:p><text:p>continua o primeiro</text:p><text:list><text:list-item><text:p>Com marcador</text:p></text:list-item></text:list></text:list-item>
           <text:list-item><text:p>Segundo</text:p></text:list-item>
         </text:list>
         <text:list><text:list-item><text:p>Sem estilo</text:p></text:list-item></text:list>`,
        { estilos },
      ),
    );
    const [numerada, semEstilo] = t.blocos;
    expect(numerada).toMatchObject({ tipo: "lista", sequencia: true });
    expect(numerada.tipo === "lista" && numerada.itens).toEqual([
      { trechos: [{ texto: "Primeiro" }], maisParagrafos: [[{ texto: "continua o primeiro" }]], subitens: [{ trechos: [{ texto: "Com marcador" }] }] },
      { trechos: [{ texto: "Segundo" }] },
    ]);
    expect(semEstilo).toMatchObject({ tipo: "lista", sequencia: false });
  });

  it("a lista de um estilo sem número (nível “nenhum”) entra como parágrafos", async () => {
    const t = await trazerBytes(odt(`<text:list text:style-name="SemNumero"><text:list-item><text:p>Um</text:p></text:list-item><text:list-item><text:p>Dois</text:p></text:list-item></text:list>`, { estilos }));
    expect(tipos(t.blocos)).toEqual(["paragrafo", "paragrafo"]);
  });

  it("o título numerado (a numeração de capítulos usa uma lista) continua título", async () => {
    const t = await trazerBytes(odt(`<text:list text:style-name="Numerada"><text:list-item><text:h text:outline-level="1">Capítulo</text:h></text:list-item></text:list><text:p>Texto</text:p>`, { estilos }));
    expect(tipos(t.blocos)).toEqual(["titulo", "paragrafo"]);
  });

  it("a lista dentro de uma tabela entra como texto, e a conferência diz", async () => {
    const t = await trazerBytes(odt(`<table:table><table:table-row><table:table-cell><text:list><text:list-item><text:p>Item</text:p></text:list-item></text:list></table:table-cell></table:table-row></table:table>`));
    const tabela = t.blocos[0];
    expect(tabela.tipo === "tabela" && tabela.linhas[0][0]).toEqual([{ texto: "Item" }]);
    expect(rotulos(t.conferencia.simples)).toContain("Lista dentro de uma tabela (entrou como texto)");
  });
});

describe("a legenda, a fonte e a figura", () => {
  const imagem = (nome: string, extra = "") => `<draw:frame draw:name="x" text:anchor-type="as-char"><draw:image xlink:href="${nome}"/>${extra}</draw:frame>`;
  const extras = { "Pictures/a.png": PNG, "Pictures/com espaço.png": PNG };
  const estilos = estiloDeParagrafo("Fonte_20_da_20_ilustração", ' style:display-name="Fonte da ilustração"') + estiloDeParagrafo("Illustration");

  it("a legenda pela numeração do LibreOffice (<text:sequence>), mesmo no estilo comum, e a fonte pelo estilo do Apud, ligadas à figura", async () => {
    const t = await trazerBytes(
      odt(
        `<text:p>${imagem("Pictures/a.png", "<svg:desc>Um gráfico</svg:desc>")}</text:p>
         <text:p>Figura <text:sequence text:name="Figure">1</text:sequence>: Um gráfico simples</text:p>
         <text:p text:style-name="Fonte_20_da_20_ilustração">Fonte: Os autores (2026)</text:p>
         <text:p>O texto continua.</text:p>`,
        { extras, estilos },
      ),
    );
    expect(t.blocos.map((b) => b.tipo)).toEqual(["figura", "paragrafo"]);
    const f = t.blocos[0];
    expect(f.tipo === "figura" && [f.titulo, f.fonte]).toEqual([[{ texto: "Um gráfico simples" }], [{ texto: "Os autores (2026)" }]]);
    expect(t.imagens[0]).toMatchObject({ formato: "png", nome: "Um gráfico" });
  });

  it("a legenda de cima da tabela, pela numeração, com o rótulo que a pessoa escolheu (“Gráfico”, “Quadro”)", async () => {
    const t = await trazerBytes(odt(`<text:p>Quadro <text:sequence text:name="Quadro">3</text:sequence> – As etapas</text:p><table:table><table:table-row><table:table-cell><text:p>a</text:p></table:table-cell></table:table-row></table:table>`));
    const tabela = t.blocos[0];
    expect(tabela.tipo === "tabela" && tabela.titulo).toEqual([{ texto: "As etapas" }]);
    expect(t.blocos).toHaveLength(1);
  });

  it("o LibreOffice põe a figura e a legenda dela no mesmo quadro (draw:text-box): a legenda continua ligada à figura", async () => {
    const t = await trazerBytes(
      odt(
        `<text:p><draw:frame draw:name="Quadro1" text:anchor-type="paragraph"><draw:text-box>
           <text:p text:style-name="Illustration">${imagem("Pictures/a.png")}Figura <text:sequence text:name="Illustration">1</text:sequence>: Dentro do quadro</text:p>
         </draw:text-box></draw:frame></text:p><text:p>Depois.</text:p>`,
        { extras, estilos },
      ),
    );
    expect(t.blocos.map((b) => b.tipo)).toEqual(["figura", "paragrafo"]);
    const f = t.blocos[0];
    expect(f.tipo === "figura" && f.titulo).toEqual([{ texto: "Dentro do quadro" }]);
    expect(rotulos(t.conferencia.simples)).not.toContain("Caixa de texto (o texto entrou como parágrafo)");
  });

  it("o estilo que o arquivo usa e não define vale pelo nome (a legenda “TableCaption”, o título “Heading_20_2”)", async () => {
    const t = await trazerBytes(odt(`<text:p text:style-name="Heading_20_2">Um título</text:p><text:p text:style-name="TableCaption">Os dados</text:p><table:table><table:table-row><table:table-cell><text:p>a</text:p></table:table-cell></table:table-row></table:table>`));
    expect(tipos(t.blocos)).toEqual(["titulo", "tabela"]);
    expect(t.blocos[0]).toMatchObject({ nivel: 2 });
    expect(t.blocos[1].tipo === "tabela" && t.blocos[1].titulo).toEqual([{ texto: "Os dados" }]);
  });

  it("a imagem com o nome codificado (%20) se acha; a de fora (http), a que falta e a de um formato que o Apud não abre vão para “não veio”, com o nome", async () => {
    const corpo = `<text:p>${imagem("Pictures/com%20espaço.png")}</text:p><text:p>${imagem("https://exemplo.org/foto.png")}</text:p><text:p>${imagem("Pictures/falta.png")}</text:p><text:p>${imagem("Pictures/a.emf")}</text:p>`;
    const t = await trazerBytes(odt(corpo, { extras: { ...extras, "Pictures/a.emf": new Uint8Array([1, 0, 0, 0, 0x20, 0x45, 0x4d, 0x46]) } }));
    expect(t.imagens).toHaveLength(1);
    expect(linha(t.conferencia.naoVeio, "Imagem (insira pela Figura)")?.map((o) => o.detalhe)).toEqual(["https://exemplo.org/foto.png", "falta.png", "a.emf"]);
  });

  it("a imagem dentro do arquivo em base64 (o .fodt e alguns programas fazem assim) entra", async () => {
    const base64 = btoa(String.fromCharCode(...PNG));
    const t = await trazerBytes(odt(`<text:p><draw:frame><draw:image><office:binary-data>${base64}</office:binary-data></draw:image></draw:frame></text:p>`));
    expect(t.imagens).toHaveLength(1);
    expect(t.blocos[0].tipo).toBe("figura");
  });

  it("a imagem dentro de uma tabela ou de uma nota não entra (a conferência avisa)", async () => {
    const t = await trazerBytes(odt(`<table:table><table:table-row><table:table-cell><text:p>${imagem("Pictures/a.png")}</text:p></table:table-cell></table:table-row></table:table>`, { extras }));
    expect(rotulos(t.conferencia.naoVeio)).toContain("Imagem dentro de uma tabela");
    expect(t.imagens).toHaveLength(0);
  });

  it("a equação e o gráfico embutidos, a forma sem texto e o objeto de outro programa vão para “não veio”", async () => {
    const formula = strToU8(`<?xml version="1.0"?><math:math xmlns:math="http://www.w3.org/1998/Math/MathML"><math:semantics><math:mrow/><math:annotation encoding="StarMath 5.0">a = b + c</math:annotation></math:semantics></math:math>`);
    const grafico = strToU8(`<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:chart="urn:oasis:names:tc:opendocument:xmlns:chart:1.0"><office:body><office:chart><chart:chart/></office:chart></office:body></office:document-content>`);
    const corpo = `<text:p>A <draw:frame><draw:object xlink:href="./Object 1"/></draw:frame> e <draw:frame><draw:object xlink:href="./Object 2"/><svg:desc>Barras</svg:desc></draw:frame><draw:rect/><draw:frame><draw:plugin/></draw:frame></text:p>`;
    const t = await trazerBytes(odt(corpo, { extras: { "Object 1/content.xml": formula, "Object 2/content.xml": grafico } }));
    expect(linha(t.conferencia.naoVeio, "Equação")).toEqual([{ detalhe: "a = b + c", perto: "A e" }]);
    expect(rotulos(t.conferencia.naoVeio)).toEqual(expect.arrayContaining(["Gráfico do LibreOffice (insira como figura)", "Forma ou desenho do LibreOffice", "Objeto de outro programa (insira como figura)"]));
  });
});

describe("as tabelas", () => {
  it("a legenda e a fonte dentro da tabela (uma linha só delas, como o Apud escreve na ABNT) saem das linhas e ficam no bloco", async () => {
    const estilos = estiloDeParagrafo("Legenda", ' style:display-name="Legenda"') + estiloDeParagrafo("Fonte", ' style:display-name="Fonte da ilustração"');
    const celula = (tx: string, estilo = "", extra = "") => `<table:table-cell${extra}><text:p${estilo ? ` text:style-name="${estilo}"` : ""}>${tx}</text:p></table:table-cell>`;
    const corpo = `<table:table>
      <table:table-header-rows><table:table-row>${celula("Tabela 1 – Os números", "Legenda", ' table:number-columns-spanned="2"')}<table:covered-table-cell/></table:table-row><table:table-row>${celula("A")}${celula("B")}</table:table-row></table:table-header-rows>
      <table:table-row>${celula("1")}${celula("2")}</table:table-row>
      <table:table-row>${celula("Fonte: Os autores", "Fonte", ' table:number-columns-spanned="2"')}<table:covered-table-cell/></table:table-row>
    </table:table>`;
    const t = await trazerBytes(odt(corpo, { estilos }));
    const tabela = t.blocos[0];
    if (tabela.tipo !== "tabela") throw new Error("esperava a tabela");
    expect(tabela.linhas.map((l) => l.map(textoSimples))).toEqual([["A", "B"], ["1", "2"]]);
    expect(tabela.titulo).toEqual([{ texto: "Os números" }]);
    expect(tabela.fonte).toEqual([{ texto: "Os autores" }]);
    expect(tabela.cabecalho).toBe(1);
  });

  it("uma linha toda coberta por junções conta: as linhas de baixo não sobem (R17c)", async () => {
    const alta = (tx: string) => `<table:table-cell table:number-rows-spanned="2"><text:p>${tx}</text:p></table:table-cell>`;
    const comum = (tx: string) => `<table:table-cell><text:p>${tx}</text:p></table:table-cell>`;
    const t = await trazerBytes(
      odt(`<table:table><table:table-row>${alta("A")}${alta("B")}</table:table-row><table:table-row><table:covered-table-cell/><table:covered-table-cell/></table:table-row><table:table-row>${comum("C")}${comum("D")}</table:table-row></table:table>`),
    );
    const tabela = t.blocos[0];
    if (tabela.tipo !== "tabela") throw new Error("esperava a tabela");
    expect(tabela.linhas.map((l) => l.map(textoSimples))).toEqual([["A", "B"], ["", ""], ["C", "D"]]);
    expect(tabela.juncoes).toEqual([{ linha: 0, coluna: 0, linhas: 2, colunas: 1 }, { linha: 0, coluna: 1, linhas: 2, colunas: 1 }]);
  });

  it("a legenda e a fonte dentro da tabela, juntadas por duas linhas, saem com as linhas que cobriam (R17c)", async () => {
    const estilos = estiloDeParagrafo("Legenda", ' style:display-name="Legenda"') + estiloDeParagrafo("Fonte", ' style:display-name="Fonte da ilustração"');
    const alta = (tx: string, estilo: string) => `<table:table-row><table:table-cell table:number-rows-spanned="2"><text:p text:style-name="${estilo}">${tx}</text:p></table:table-cell></table:table-row><table:table-row><table:covered-table-cell/></table:table-row>`;
    const t = await trazerBytes(odt(`<table:table>${alta("Tabela 1 – Os números", "Legenda")}<table:table-row><table:table-cell><text:p>A</text:p></table:table-cell></table:table-row>${alta("Fonte: Os autores", "Fonte")}</table:table>`, { estilos }));
    const tabela = t.blocos[0];
    if (tabela.tipo !== "tabela") throw new Error("esperava a tabela");
    expect(tabela.linhas.map((l) => l.map(textoSimples))).toEqual([["A"]]);
    expect([tabela.titulo, tabela.fonte]).toEqual([[{ texto: "Os números" }], [{ texto: "Os autores" }]]);
  });

  it("as células repetidas (number-columns-repeated) e as linhas repetidas valem; a tabela dentro de uma célula entra como texto", async () => {
    const t = await trazerBytes(
      odt(`<table:table><table:table-row table:number-rows-repeated="2"><table:table-cell table:number-columns-repeated="2"><text:p>x</text:p></table:table-cell><table:table-cell><table:table><table:table-row><table:table-cell><text:p>dentro</text:p></table:table-cell></table:table-row></table:table></table:table-cell></table:table-row></table:table>`),
    );
    const tabela = t.blocos[0];
    expect(tabela.tipo === "tabela" && tabela.linhas.map((l) => l.map(textoSimples))).toEqual([["x", "x", "dentro"], ["x", "x", "dentro"]]);
    expect(rotulos(t.conferencia.simples)).toContain("Tabela dentro de uma tabela (entrou como texto)");
  });
});

describe("o sumário, os índices, as seções e a bibliografia do LibreOffice", () => {
  it("o sumário, a lista de ilustrações e o índice remissivo não entram (o Apud monta os dele), e a conferência avisa", async () => {
    const corpo = `<text:table-of-content><text:index-body><text:p text:style-name="Contents_20_1">1 Introdução</text:p></text:index-body></text:table-of-content>
      <text:illustration-index><text:index-body><text:p>Figura 1</text:p></text:index-body></text:illustration-index>
      <text:alphabetical-index><text:index-body><text:p>acolhimento</text:p></text:index-body></text:alphabetical-index>
      <text:p>O texto.</text:p><text:p text:style-name="Contents_20_2">1.1 Um sumário escrito à mão</text:p>`;
    const t = await trazerBytes(odt(corpo, { estilos: estiloDeParagrafo("Contents_20_2", ' style:display-name="Contents 2"') }));
    expect(t.blocos.map(texto)).toEqual(["O texto."]);
    expect(rotulos(t.conferencia.naoVeio)).toEqual(["Sumário ou lista de ilustrações (o programa monta os dele)", "Índice remissivo (o programa monta o dele)"]);
  });

  it("a seção oculta não entra (a conferência avisa); a seção comum, sim", async () => {
    const t = await trazerBytes(odt(`<text:section text:name="A"><text:p>Visível.</text:p></text:section><text:section text:name="B" text:display="none"><text:p>Escondida.</text:p></text:section>`));
    expect(t.blocos.map(texto)).toEqual(["Visível."]);
    expect(rotulos(t.conferencia.naoVeio)).toContain("Seção oculta do LibreOffice");
  });

  it("a lista de referências e as citações do LibreOffice ficam como texto (os dados da bibliografia dele não são os do Apud), e a conferência avisa", async () => {
    const corpo = `<text:p>Um dado <text:bibliography-mark text:identifier="S20" text:bibliography-type="book">[S20]</text:bibliography-mark>.</text:p>
      <text:bibliography><text:index-body><text:p>[S20] Silva, 2020. Um livro.</text:p></text:index-body></text:bibliography>`;
    const t = await trazerBytes(odt(corpo));
    expect(t.blocos.map(texto)).toEqual(["Um dado [S20].", "[S20] Silva, 2020. Um livro."]);
    expect(rotulos(t.conferencia.simples)).toEqual(["Citação da bibliografia do LibreOffice (ficou como texto)", "Lista de referências do LibreOffice (ficou como texto)"]);
  });
});

describe("as citações do plugin do Zotero no LibreOffice", () => {
  const dados = (id: string, titulo: string, autor: string, ano: number, extra: Record<string, unknown> = {}) => ({
    id,
    uris: [`http://zotero.org/users/1/items/${id}`],
    itemData: { id, type: "book", title: titulo, author: [{ family: autor, given: "Ana" }], issued: { "date-parts": [[ano]] } },
    ...extra,
  });
  const marca = (itens: unknown[], resultado: string, codigo = "RND1") => {
    const nome = `ZOTERO_ITEM CSL_CITATION ${JSON.stringify({ citationID: codigo, properties: { plainCitation: resultado }, citationItems: itens, schema: "https://github.com/citation-style-language/schema/raw/master/csl-citation.json" })} ${codigo}`;
    return `<text:reference-mark-start text:name="${esc(nome)}"/>${esc(resultado)}<text:reference-mark-end text:name="${esc(nome)}"/>`;
  };

  it("entram ligadas às obras: o lugar (página), o “cf.” antes e o “Suprimir autor” (só o ano); cada obra uma vez só", async () => {
    const silva = dados("AAA", "Atenção primária", "Silva", 2020);
    const souza = dados("BBB", "Cuidado em casa", "Souza", 2019);
    const corpo = `<text:p>Um dado ${marca([{ ...silva, locator: "15", label: "page" }], "(Silva, 2020, p. 15)", "R1")}.</text:p>
      <text:p>Outro ${marca([{ ...souza, prefix: "cf." }, { ...silva, locator: "3", label: "chapter" }], "(cf. Souza, 2019; Silva, 2020, cap. 3)", "R2")}.</text:p>
      <text:p>Como ${marca([{ ...souza, "suppress-author": true }], "(2019)", "R3")} mostra.</text:p>`;
    const t = await trazerBytes(odt(corpo));
    const todas = t.blocos.flatMap((b) => ("trechos" in b ? citacoes(b.trechos) : []));
    const [silvaId, souzaId] = t.referencias.map((r) => r.id);
    expect(t.referencias.map((r) => r.titulo)).toEqual(["Atenção primária", "Cuidado em casa"]);
    expect(todas).toEqual([
      { tipo: "parenteses", obras: [{ referencia: silvaId, localizador: { tipo: "pagina", valor: "15" } }] },
      { tipo: "parenteses", obras: [{ referencia: souzaId, antes: "cf." }, { referencia: silvaId, localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } }] },
      { tipo: "narrativa", obra: { referencia: souzaId }, autor: "só o ano" },
    ]);
    // O texto que o plugin escreveu não fica solto no parágrafo.
    expect(t.blocos.map(texto)).toEqual(["Um dado .", "Outro .", "Como  mostra."]);
    expect(t.conferencia.reconhecido).toMatchObject({ citacoes: 3 });
  });

  it("a lista do plugin (a seção ZOTERO_BIBL) não entra: no lugar dela (e do título “Referências” de antes) entra a do Apud", async () => {
    const corpo = `<text:p>Um dado ${marca([dados("AAA", "Atenção primária", "Silva", 2020)], "(Silva, 2020)")}.</text:p>
      <text:h text:outline-level="1">Referências</text:h>
      <text:section text:name="ZOTERO_BIBL {&quot;uncited&quot;:[]} CSL_BIBLIOGRAPHY RND2"><text:p>SILVA, A. Atenção primária. 2020.</text:p></text:section>`;
    const t = await trazerBytes(odt(corpo));
    expect(t.blocos.map((b) => b.tipo)).toEqual(["paragrafo", "referencias"]);
    expect(rotulos(t.conferencia.naoVeio)).toContain("Lista de referências do Zotero (no lugar dela entrou uma montada pelas citações)");
  });

  it("a citação sem os dados que se leiam fica como o texto que o plugin escreveu, e a conferência avisa", async () => {
    const nome = "ZOTERO_ITEM CSL_CITATION {estragado RND3";
    const t = await trazerBytes(odt(`<text:p>Uma citação estragada <text:reference-mark-start text:name="${nome}"/>(Pereira, 2017)<text:reference-mark-end text:name="${nome}"/>.</text:p>`));
    expect(t.blocos.map(texto)).toEqual(["Uma citação estragada (Pereira, 2017)."]);
    expect(linha(t.conferencia.simples, "Citação do Zotero sem os dados da obra (ficou como texto)")).toEqual([{ detalhe: "(Pereira, 2017)", perto: "Uma citação estragada (Pereira, 2017)." }]);
  });

  it("uma marca de referência que não é do Zotero (a referência cruzada do LibreOffice) deixa o texto como está", async () => {
    const t = await trazerBytes(odt(`<text:p>Veja <text:reference-mark-start text:name="meuAlvo"/>aqui<text:reference-mark-end text:name="meuAlvo"/>.</text:p>`));
    expect(t.blocos.map(texto)).toEqual(["Veja aqui."]);
    expect(t.conferencia.simples).toEqual([]);
  });
});

describe("pelo “A partir de um arquivo…”", () => {
  it("a janela de escolher arquivo aceita o .odt, e o formato se reconhece pelo nome", () => {
    expect(EXTENSOES_PARA_ABRIR.split(",")).toContain(".odt");
    expect(formatoParaAbrir("TCC final.ODT")?.nome).toBe("Documento do LibreOffice");
  });

  it("o .odt abre como trabalho novo, com o título das propriedades ou, sem ele, o do nome do arquivo", async () => {
    const r = await abrirArquivo("estrutura.odt", exemplo("estrutura.odt"));
    if ("erro" in r) throw new Error(r.erro);
    expect(r.titulo).toBe("Um trabalho de teste");
    const sem = await abrirArquivo("meu_trabalho.odt", odt("<text:p>Texto.</text:p>"));
    if ("erro" in sem) throw new Error(sem.erro);
    expect(sem.titulo).toBe("meu trabalho");
  });

  it("o .odt sem texto diz que não achou texto", async () => {
    expect(await abrirArquivo("vazio.odt", odt(""))).toEqual({ erro: "Não achei texto em “vazio.odt”." });
  });

  it("o trabalho novo, gravado e lido de volta, fica igual", async () => {
    const aberto = await abrirArquivo("estrutura.odt", exemplo("estrutura.odt"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    const t = trabalhoNovo({ dados: { ...dadosVazios(), titulo: "Um título" }, resumo: null, texto: { blocos: aberto.trazido.blocos, imagens: aberto.trazido.imagens, referencias: aberto.trazido.referencias } }, carregarPerfil("abnt.txt").modelo);
    expect(t.documento.blocos.length).toBeGreaterThan(10);
    const lido = lerArquivo(escreverArquivo(t));
    expect(lido.ok && lido.trabalho.documento).toEqual(t.documento);
  });
});
