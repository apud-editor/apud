// @vitest-environment jsdom
// O sublinhado no texto (R15a), de ponta a ponta: o trabalho de prova (scripts/sublinhado-de-prova.ts) tem um sublinhado em
// cada lugar em que o negrito vale, e vai e volta pelo .apud, pelo editor, pelo .docx e pelo Markdown.

import { comOsResumosDeAntes } from "../arquivos/resumos-para-os-testes";
import { Editor, getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { strToU8, zipSync } from "fflate";
import { afterEach, describe, expect, it } from "vitest";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import { semSublinhado, sublinhados, trabalhoSublinhado } from "../../scripts/sublinhado-de-prova";
import { gabaritoDo } from "../../scripts/word-lib";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { campoParaParagrafos, paragrafosParaCampo } from "../editor/campo";
import { extensoesDoCampo } from "../editor/CampoDeParagrafos";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "../editor/extensoes";
import { desfazer } from "../editor/historico-unico";
import { campoParaNota, notaParaCampo } from "../editor/notas";
import { documentoParaMarkdownComLista, pacoteDoMarkdownComLista } from "../markdown/com-lista";
import { abrirArquivo, comAsSugestoes } from "../trazer/texto/abrir";
import { lerDocx } from "../trazer/texto/docx";
import { lerHtml } from "../trazer/texto/html";
import { lerOdt } from "../trazer/texto/odt";
import { traduzir } from "../trazer/texto/tradutor";
import { documentoParaWordComLista } from "../word/com-lista";
import { textoDe } from "./lista";
import type { Bloco, Documento, NotaDeRodape, TrechoDeTexto } from "./modelo";
import { blocosDoEditor, editorDosBlocos } from "./tiptap";

const abnt = carregarNorma("abnt.txt");
const trabalho = trabalhoSublinhado(abnt.modelo);
const doc = trabalho.documento;
const opcoes = { titulo: trabalho.nome, csl: abnt.csl };
const DO_TEXTO = sublinhados(textoDe(doc));
const DA_ABERTURA = sublinhados(doc.blocos).filter((x) => !DO_TEXTO.includes(x));
const typst = (d: Documento) => documentoParaTypstComLista(d, abnt.modelo, opcoes);
const word = (d: Documento) => gabaritoDo({ doc: d, modelo: abnt.modelo, opcoes });

const limpar: Array<() => void> = [];
afterEach(() => limpar.splice(0).forEach((f) => f()));

describe("o trabalho com um sublinhado em cada lugar vai e volta", () => {
  it("tem os lugares todos: títulos, parágrafo, nota, lista, citação longa, tabela, legendas, fontes e a Abertura", () => {
    expect([DO_TEXTO.length, DA_ABERTURA.length]).toEqual([26, 10]);
  });

  it("pelo .apud, igual", () => {
    const escrito = escreverArquivo(trabalho);
    const lido = lerArquivo(escrito);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.versaoDoArquivo).toBe(VERSAO_DO_ARQUIVO);
    expect(lido.trabalho.documento).toEqual(doc);
  });

  it("um arquivo que se diz de antes e traz a marca é recusado, no texto e na Abertura: nada se perde calado", () => {
    const naVersao = (versao: number, blocos: unknown[]) => {
      const a = JSON.parse(escreverArquivo(trabalho));
      a.versao = versao;
      a.documento.versao = versao;
      a.documento.blocos = comOsResumosDeAntes(blocos);
      return lerArquivo(JSON.stringify(a)).ok;
    };
    const semNada = semSublinhado(doc.blocos);
    for (const tipo of ["paragrafo", "dedicatoria"]) {
      const blocos = semNada.map((b, i) => (b.tipo === tipo ? doc.blocos[i] : b));
      expect([tipo, naVersao(55, semNada), naVersao(55, blocos), naVersao(56, blocos)]).toEqual([tipo, true, false, true]);
    }
  });

  it("pelo editor do texto, da nota e dos textos da Abertura, igual", () => {
    const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
    expect(blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos(textoDe(doc))).toJSON())).toEqual(textoDe(doc));
    const trechos: TrechoDeTexto[] = [{ texto: "Ver " }, { texto: "isto", marcas: ["negrito", "italico", "sublinhado", "sobrescrito"] }, { texto: "." }];
    const daNota = getSchema(extensoesDaNota());
    expect(campoParaNota(NoPM.fromJSON(daNota, notaParaCampo({ trechos })).toJSON())).toEqual({ trechos });
    const daAbertura = getSchema(extensoesDoCampo(""));
    expect(campoParaParagrafos(NoPM.fromJSON(daAbertura, paragrafosParaCampo([trechos])).toJSON())).toEqual([trechos]);
  });

  it("pelo .docx: os mesmos pedaços, com as mesmas marcas", async () => {
    const volta = await traduzir(lerDocx(await documentoParaWordComLista(doc, abnt.modelo, { ...opcoes, avisar: () => {} })).documento);
    const vieram = sublinhados(volta.blocos);
    expect(vieram.sort()).toEqual([...DO_TEXTO, ...DA_ABERTURA].sort());
    expect(volta.conferencia.simples.map((l) => l.rotulo).filter((r) => /sublinhad/i.test(r))).toEqual([]);
  }, 60_000);

  it("pelo Markdown: `<u>` em cada pedaço, e os mesmos de volta", async () => {
    const { texto } = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl });
    expect(texto).toContain("<u>parágrafo liso</u>, <u>**parágrafo forte**</u>, <u>*parágrafo leve*</u>");
    const pacote = await pacoteDoMarkdownComLista(doc, abnt.modelo, { nomeBase: "trabalho", csl: abnt.csl });
    if (pacote.tipo !== "zip") throw new Error("o pacote devia ser um .zip, com a figura");
    const aberto = await abrirArquivo("trabalho.zip", pacote.bytes, { apoio: [] });
    if ("erro" in aberto) throw new Error(aberto.erro);
    expect(sublinhados([aberto.trazido.blocos, aberto.trazido.abertura]).sort()).toEqual([...DO_TEXTO, ...DA_ABERTURA].sort());
  }, 60_000);
});

describe("ao sair", () => {
  it("sem nenhum sublinhado, o código do PDF não leva nada do sublinhado", () => {
    expect(typst(semSublinhado(doc))).not.toContain("apud-sublinhado");
    expect(typst(doc).match(/#let apud-sublinhado\(/g)).toHaveLength(1);
  });

  it("no PDF, o traço é um só em cada linha, sem parar na perna do “g”, da mesma grossura no negrito, e continua na quebra de linha", () => {
    const so = (trechos: TrechoDeTexto[]) => tracos({ ...doc, blocos: [{ tipo: "paragrafo", trechos }] });
    expect(so([{ texto: "sem nada" }])).toEqual([]);
    expect(so([{ texto: "gagagagagaga pqpqpq", marcas: ["sublinhado"] }])).toHaveLength(1);
    const varios = so([{ texto: "liso ", marcas: ["sublinhado"] }, { texto: "forte", marcas: ["negrito", "sublinhado"] }, { texto: "2", marcas: ["sublinhado", "sobrescrito"] }]);
    expect(varios).toHaveLength(3);
    expect(new Set(varios).size).toBe(1);
    const longo = so([{ texto: "a pergunta que segue ".repeat(12), marcas: ["sublinhado"] }]);
    expect(longo.length).toBeGreaterThan(1);
  }, 60_000);

  it("no PDF, um título que o modelo já sublinha não ganha um segundo traço", () => {
    const comDestaque = carregarNorma("abnt.txt", { "Títulos › Nível 2 › destaque": "sublinhado" });
    const titulo = (marcas?: ["sublinhado"]): Bloco => ({ tipo: "titulo", nivel: 2, trechos: [{ texto: "O jogo", ...(marcas ? { marcas } : {}) }] });
    const quantos = (b: Bloco) => tracos({ ...doc, blocos: [b] }, comDestaque.modelo).length;
    expect(quantos(titulo())).toBeGreaterThan(0);
    expect(quantos(titulo(["sublinhado"]))).toBe(quantos(titulo()));
  }, 60_000);

  it("no Word, o sublinhado simples do próprio Word, e só onde a pessoa pôs", async () => {
    const com = await word(doc);
    const sem = await word(semSublinhado(doc));
    const quantos = (xml: string) => (xml.match(/<w:u w:val="single"\/>/g) ?? []).length;
    expect(quantos(com) - quantos(sem)).toBeGreaterThanOrEqual(DO_TEXTO.length + DA_ABERTURA.length);
    expect(com).not.toMatch(/<w:u w:val="(?!single|none)/);
  }, 60_000);
});

/** Os traços soltos que o PDF desenha (sem os das tabelas: os trabalhos daqui não têm): a grossura de cada um. */
function tracos(d: Documento, modelo = abnt.modelo): string[] {
  const compilador = criarCompiladorDeTeste();
  mapearImagens(compilador, d);
  const r = compilador.compile({ mainFileContent: documentoParaTypstComLista(d, modelo, { csl: abnt.csl }) });
  if (!r.result) throw new Error("o Typst não conseguiu gerar o PDF");
  return [...compilador.svg(r.result).matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]);
}

describe("ao entrar", () => {
  const doHtml = async (html: string) => sublinhados((await traduzir(lerHtml(html))).blocos);

  it("colar do navegador, do Word e do Google Docs: o <u> e o text-decoration", async () => {
    expect(await doHtml("<p>um <u>dois</u> <b><u>três</u></b></p>")).toEqual(["dois (sublinhado)", "três (negrito, sublinhado)"]);
    expect(await doHtml('<p><span style="text-decoration:underline">um</span> <span style="font-weight:700;text-decoration:none">dois</span> <span style="text-decoration-line: underline line-through">três</span></p>')).toEqual(["um (sublinhado)", "três (sublinhado)"]);
    expect(await doHtml('<p><u style="text-decoration:none">um</u> <ins>dois</ins></p>')).toEqual([]);
  });

  it("o sublinhado de um link não conta, por fora nem por dentro; a âncora sem endereço não é um link", async () => {
    expect(await doHtml('<p><a href="https://exemplo.org"><u>um</u></a> <u><a href="https://exemplo.org" style="text-decoration:underline">dois</a> três</u></p>')).toEqual([" três (sublinhado)"]);
    expect(await doHtml('<p><a name="_Toc1"><u>um</u></a></p>')).toEqual(["um (sublinhado)"]);
  });

  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const doDocx = async (corpo: string) => {
    const bytes = zipSync({
      "[Content_Types].xml": strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>'),
      "word/styles.xml": strToU8(
        `<?xml version="1.0"?><w:styles ${W}><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:u w:val="single"/></w:rPr></w:style><w:style w:type="character" w:styleId="Grifo"><w:name w:val="Meu grifo"/><w:rPr><w:u w:val="wave"/></w:rPr></w:style></w:styles>`,
      ),
      "word/document.xml": strToU8(`<?xml version="1.0"?><w:document ${W}><w:body><w:p>${corpo}</w:p></w:body></w:document>`),
    });
    return sublinhados((await traduzir(lerDocx(bytes).documento)).blocos);
  };
  const run = (texto: string, rPr = "") => `<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${texto}</w:t></w:r>`;

  it("no Word: qualquer tipo de traço vira o simples, o do estilo vale e o “nenhum” o tira", async () => {
    expect(await doDocx(run("um ", '<w:u w:val="single"/>') + run("dois ", '<w:b/><w:u w:val="dotted"/>') + run("três ", '<w:rStyle w:val="Grifo"/>') + run("quatro", '<w:rStyle w:val="Grifo"/><w:u w:val="none"/>') + run("cinco", '<w:u w:color="FF0000"/>'))).toEqual([
      "um  (sublinhado)",
      "dois  (negrito, sublinhado)",
      "três  (sublinhado)",
    ]);
  });

  it("no Word: o link (o do Word, o do campo e o que só tem o estilo) não conta", async () => {
    const u = '<w:u w:val="single"/>';
    const campo = (tipo: string) => `<w:r><w:fldChar w:fldCharType="${tipo}"/></w:r>`;
    expect(
      await doDocx(
        `<w:hyperlink w:anchor="x">${run("um", u)}</w:hyperlink>${run(" ")}${campo("begin")}<w:r><w:instrText xml:space="preserve"> HYPERLINK "https://exemplo.org" </w:instrText></w:r>${campo("separate")}${run("dois", u)}${campo("end")}${run(" três", '<w:rStyle w:val="Hyperlink"/>')}${run(" quatro", u)}`,
      ),
    ).toEqual([" quatro (sublinhado)"]);
  });

  it("no LibreOffice: o traço do estilo vale, o “none” o tira e o link não conta", async () => {
    const NS = 'office:version="1.3" xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink"';
    const estilo = (nome: string, traco: string, extra = "") => `<style:style style:name="${nome}" style:family="text"${extra}><style:text-properties style:text-underline-style="${traco}"/></style:style>`;
    const bytes = zipSync({
      mimetype: strToU8("application/vnd.oasis.opendocument.text"),
      "content.xml": strToU8(
        `<?xml version="1.0"?><office:document-content ${NS}><office:automatic-styles>${estilo("T1", "solid")}${estilo("T2", "none", ' style:parent-style-name="Grifo"')}</office:automatic-styles><office:body><office:text><text:p><text:span text:style-name="T1">um</text:span> <text:span text:style-name="Grifo">dois</text:span> <text:span text:style-name="T2">três</text:span> <text:a xlink:href="https://exemplo.org"><text:span text:style-name="T1">quatro</text:span></text:a> <text:span text:style-name="Internet_20_link">cinco</text:span></text:p></office:text></office:body></office:document-content>`,
      ),
      "styles.xml": strToU8(`<?xml version="1.0"?><office:document-styles ${NS}><office:styles>${estilo("Grifo", "wave")}${estilo("Internet_20_link", "solid", ' style:display-name="Internet link"')}</office:styles></office:document-styles>`),
    });
    expect(sublinhados((await traduzir(lerOdt(bytes).documento)).blocos)).toEqual(["um (sublinhado)", "dois (sublinhado)"]);
  });

  it("um título feito à mão, todo sublinhado, vira título sem o traço: o destaque dele é do modelo", async () => {
    const aberto = await abrirArquivo("t.md", strToU8("**<u>1 INTRODUÇÃO</u>**\n\nO texto do capítulo, com um parágrafo inteiro.\n"), { apoio: [] });
    if ("erro" in aberto) throw new Error(aberto.erro);
    const sugestoes = aberto.trazido.conferencia.sugestoes.filter((x) => x.tipo === "titulo");
    expect(sugestoes).toHaveLength(1);
    const [titulo] = comAsSugestoes(aberto, sugestoes).trazido.blocos;
    expect(titulo.tipo).toBe("titulo");
    expect(sublinhados(titulo)).toEqual([]);
  });
});

describe("no editor", () => {
  const abrir = (blocos: Bloco[]) => {
    const ed = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    limpar.push(() => ed.destroy());
    return ed;
  };
  const ctrlU = (ed: Editor) => ed.view.someProp("handleKeyDown", (f) => f(ed.view, new KeyboardEvent("keydown", { key: "u", ctrlKey: true })));
  const nota: NotaDeRodape = { trechos: [{ texto: "Uma nota." }] };
  const frase: Bloco = {
    tipo: "paragrafo",
    trechos: [{ texto: "Um dado " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "x" }] } }, { texto: " e outro" }, { nota }, { texto: ", ver " }, { referenciaCruzada: { alvo: "tab1" } }, { texto: "." }],
  };
  /** As peças do texto (citação, nota, referência cruzada) que ficaram com alguma marca. */
  const pecasMarcadas = (ed: Editor) => {
    const saida: string[] = [];
    ed.state.doc.descendants((no) => void (no.isInline && !no.isText && no.marks.length && saida.push(no.type.name)));
    return saida;
  };

  it("o Ctrl+U sublinha o que está selecionado e, de novo, tira", () => {
    const ed = abrir([{ tipo: "paragrafo", trechos: [{ texto: "um dois" }] }]);
    ed.commands.setTextSelection({ from: 1, to: 3 });
    expect(ctrlU(ed)).toBe(true);
    expect(sublinhados(blocosDoEditor(ed.getJSON()))).toEqual(["um (sublinhado)"]);
    expect(ed.view.dom.querySelector("u")?.textContent).toBe("um");
    ctrlU(ed);
    expect(sublinhados(blocosDoEditor(ed.getJSON()))).toEqual([]);
  });

  it("sublinhar uma frase com citação, nota e referência cruzada só sublinha as letras; o Ctrl+U de novo e o Ctrl+Z valem", () => {
    const ed = abrir([frase]);
    ed.commands.setTextSelection({ from: 1, to: ed.state.doc.child(0).nodeSize - 1 });
    ctrlU(ed);
    expect(pecasMarcadas(ed)).toEqual([]);
    expect(ed.isActive("underline")).toBe(true);
    expect(sublinhados(blocosDoEditor(ed.getJSON()))).toEqual(["Um dado  (sublinhado)", " e outro (sublinhado)", ", ver  (sublinhado)", ". (sublinhado)"]);
    desfazer(ed.view);
    expect(blocosDoEditor(ed.getJSON())).toEqual([frase]);
    ctrlU(ed);
    ctrlU(ed);
    expect(blocosDoEditor(ed.getJSON())).toEqual([frase]);
  });

  it("quem escreve sublinhado e põe uma citação continua sublinhado depois dela", () => {
    const ed = abrir([{ tipo: "paragrafo", trechos: [{ texto: "Um dado " }] }]);
    ed.commands.setTextSelection(9);
    ctrlU(ed);
    const { state } = ed;
    const citacao = state.schema.nodeFromJSON((editorDosBlocos([frase]).content![0].content as object[])[1]).mark(state.storedMarks ?? []);
    ed.view.dispatch(state.tr.insert(9, citacao).setStoredMarks(state.storedMarks));
    expect(pecasMarcadas(ed)).toEqual([]);
    ed.view.dispatch(ed.state.tr.insertText("mais"));
    expect(sublinhados(blocosDoEditor(ed.getJSON()))).toEqual(["mais (sublinhado)"]);
  });
});
