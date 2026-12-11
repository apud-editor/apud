// @vitest-environment jsdom
// A porta do arquivo (R0c-1): o que entra no editor pelo colar passa pela mesma conferência do arquivo
// (A-D1), o que sai pelo copiar leva o texto na norma (A-D4 = B-D7), e o texto que entra perde os
// caracteres de controle (B-M5, a entrada do A-D10).

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { montarTodas } from "../citacoes/todas";
import { documentoVazio, type Bloco, type Citacao, type Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { modeloEmbutido } from "../modelos/embutidos";
import { lerTxt } from "../trazer/texto/txt";
import { traduzir } from "../trazer/texto/tradutor";
import { lerHtml } from "../trazer/texto/html";
import { CitacoesNoTexto } from "./citacoes";
import { colarNoEditor, paragrafosColados } from "./colar";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ListasNoTexto } from "./listas-no-texto";

const silva: Referencia = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Alfa", data: { ano: 2019 }, editora: "Vozes", cidade: "Petrópolis" };
const norma = carregarNorma("abnt.txt");
const par = (id: string, pagina?: string): Citacao => ({ tipo: "parenteses", obras: [{ referencia: id, ...(pagina ? { localizador: { tipo: "pagina" as const, valor: pagina } } : {}) }] });

/** Um trabalho com estes blocos, como o salvamento o monta. */
function trabalho(blocos: Bloco[], referencias: Referencia[]): Trabalho {
  return { nome: "Teste", modelo: modeloEmbutido("ABNT"), ajustes: {}, criadoEm: "", modificadoEm: "", documento: { ...documentoVazio(), blocos, referencias } };
}

let editor: Editor;
afterEach(() => editor?.destroy());

/** O editor de um trabalho com estas obras, com as citações e a lista já montadas na norma. */
async function novo(blocos: Bloco[], referencias: Referencia[]) {
  const montar = (bs: Bloco[]) => montarTodas({ ...documentoVazio(), blocos: bs, referencias }, norma.perfil);
  const citacoes = new CitacoesNoTexto(montar, () => ({}), () => referencias);
  const listas = new ListasNoTexto(async () => ({
    porCapitulo: false,
    blocos: [{ estilo: [{ id: "silva", pedacos: [{ texto: "SILVA, Ana. " }, { texto: "Alfa", negrito: true }, { texto: ". Petrópolis: Vozes, 2019." }] }] }],
    tituloDasConsultadas: "Obras consultadas",
    daObra: {},
    dasNotas: {},
  }));
  editor = new Editor({
    element: document.createElement("div"),
    extensions: extensoesDoApud(new ControleDaBarra(), undefined, new AparenciaDaNorma(), citacoes, undefined, undefined, undefined, undefined, undefined, undefined, listas),
    content: editorDosBlocos(blocos),
  });
  citacoes.ligar(editor);
  citacoes.recalcular();
  listas.ligar(editor);
  listas.recalcular();
  await new Promise((r) => setTimeout(r, 0));
  return { editor, referencias };
}

/** O HTML e o texto que o Ctrl+A, Ctrl+C põem na área de transferência (o mesmo caminho do ProseMirror). */
function copiado(): { html: string; texto: string } {
  editor.commands.selectAll();
  const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
  return { html: dom.innerHTML, texto: text };
}

/** O colar do menu (e o Ctrl+V do que veio do Apud): o próprio editor lê o HTML. */
function colarDoApud(html: string) {
  if (!colarNoEditor(editor, { html, texto: "", soTexto: false }).tratado) editor.view.pasteHTML(html, { clipboardData: null } as unknown as ClipboardEvent);
}

/** O texto do editor vai para o arquivo e volta: o trabalho abre. */
function abre(referencias: Referencia[]) {
  const lido = lerArquivo(escreverArquivo(trabalho(blocosDoEditor(editor.getJSON()), referencias)));
  return lido.ok ? "abre" : lido.erro;
}

const html = (dados: unknown, texto = "(Silva, 2019)") => `<p>veja <span data-citacao="${JSON.stringify(dados).replace(/"/g, "&quot;")}" class="citacao">${texto}</span> fim</p>`;

describe("colar só o que o arquivo aceita (A-D1)", () => {
  it("uma citação com dados que o arquivo recusa entra como o texto que mostrava, e o trabalho continua abrindo", async () => {
    const { referencias } = await novo([{ tipo: "paragrafo", trechos: [] }], [silva]);
    colarDoApud(html({ tipo: "parenteses", obras: [] }));
    colarDoApud(html({ tipo: "narrativa", obra: { referencia: "silva", localizador: { tipo: "pagina", valor: 5 } } }, "Silva (2019, p. 5)"));
    const blocos = blocosDoEditor(editor.getJSON());
    expect(JSON.stringify(blocos)).not.toContain("citacao");
    expect(JSON.stringify(blocos)).toContain("(Silva, 2019)");
    expect(JSON.stringify(blocos)).toContain("Silva (2019, p. 5)");
    expect(abre(referencias)).toBe("abre");
  });

  it("uma nota com dados que o arquivo recusa não entra, e o trabalho continua abrindo", async () => {
    const { referencias } = await novo([{ tipo: "paragrafo", trechos: [] }], [silva]);
    const nota = `<sup data-nota="${JSON.stringify({ trechos: [{ texto: 7 }] }).replace(/"/g, "&quot;")}" class="nota-de-rodape"></sup>`;
    const dentro = `<sup data-nota="${JSON.stringify({ trechos: [{ texto: "a" }, { nota: { trechos: [] } }] }).replace(/"/g, "&quot;")}" class="nota-de-rodape"></sup>`;
    colarDoApud(html(par("silva")).replace(" fim", ` fim${nota}${dentro}`));
    expect(JSON.stringify(blocosDoEditor(editor.getJSON()))).not.toContain('"nota"');
    expect(abre(referencias)).toBe("abre");
  });

  it("um trecho num idioma que o Apud não tem entra como texto comum", async () => {
    const { referencias } = await novo([{ tipo: "paragrafo", trechos: [] }], [silva]);
    colarDoApud(html(par("silva")).replace(" fim", ' <span data-idioma="xx-YY">palavra</span>'));
    expect(JSON.stringify(blocosDoEditor(editor.getJSON()))).not.toContain("xx-YY");
    expect(abre(referencias)).toBe("abre");
  });

  it("a citação e a nota boas continuam entrando como citação e nota", async () => {
    const { referencias } = await novo([{ tipo: "paragrafo", trechos: [] }], [silva]);
    const nota = `<sup data-nota="${JSON.stringify({ trechos: [{ texto: "Ver " }, { citacao: par("silva", "3") }] }).replace(/"/g, "&quot;")}" class="nota-de-rodape"></sup>`;
    colarDoApud(html(par("silva", "9")).replace(" fim", ` fim${nota}`));
    const trechos = (blocosDoEditor(editor.getJSON())[0] as Extract<Bloco, { tipo: "paragrafo" }>).trechos;
    expect(trechos).toContainEqual({ citacao: par("silva", "9") });
    expect(trechos).toContainEqual({ nota: { trechos: [{ texto: "Ver " }, { citacao: par("silva", "3") }] } });
    expect(abre(referencias)).toBe("abre");
  });
});

describe("o copiar leva o texto na norma (A-D4 = B-D7)", () => {
  const texto: Bloco[] = [
    { tipo: "paragrafo", trechos: [{ texto: "Como diz " }, { citacao: par("silva", "5") }, { texto: " no livro." }, { nota: { trechos: [{ texto: "Ver " }, { citacao: par("silva", "7") }] } }] },
    { tipo: "referencias" },
  ];

  it("a citação vai escrita na norma, e não “[citação]”; a dica da nota também", async () => {
    await novo(texto, [silva]);
    const { html: h, texto: t } = copiado();
    expect(h).not.toContain("[citação]");
    expect(h).toContain("(Silva, 2019, p. 5)");
    expect(h).toContain("Ver (Silva, 2019, p. 7)");
    expect(t).toContain("(Silva, 2019, p. 5)");
  });

  it("a lista de referências copiada leva as referências", async () => {
    await novo(texto, [silva]);
    const { html: h } = copiado();
    expect(h).toContain("SILVA, Ana.");
    expect(h).toMatch(/<(b|strong)>Alfa<\/(b|strong)>/);
  });

  it("no mesmo trabalho, colar devolve a citação de verdade", async () => {
    await novo(texto, [silva]);
    const { html: h } = copiado();
    editor.commands.setContent(editorDosBlocos([{ tipo: "paragrafo", trechos: [] }]));
    colarDoApud(h);
    const trechos = blocosDoEditor(editor.getJSON()).flatMap((b) => ("trechos" in b ? b.trechos : []));
    expect(trechos).toContainEqual({ citacao: par("silva", "5") });
    expect(trechos.some((t) => "nota" in t && t.nota.trechos.some((x) => "citacao" in x))).toBe(true);
  });

  it("em outro trabalho, onde a obra não está, a citação entra como o texto que mostrava", async () => {
    await novo(texto, [silva]);
    const { html: h } = copiado();
    editor.destroy();
    await novo([{ tipo: "paragrafo", trechos: [] }], []);
    colarDoApud(h);
    const blocos = blocosDoEditor(editor.getJSON());
    expect(JSON.stringify(blocos)).not.toContain('"citacao"');
    expect(JSON.stringify(blocos)).toContain("(Silva, 2019, p. 5)");
    // A citação de dentro da nota também vira o texto que mostrava.
    const nota = blocos.flatMap((b) => ("trechos" in b ? b.trechos : [])).find((t) => "nota" in t);
    expect(nota).toEqual({ nota: { trechos: [{ texto: "Ver (Silva, 2019, p. 7)" }] } });
    expect(abre([])).toBe("abre");
  });
});

describe("o texto que entra perde os caracteres de controle (B-M5; a entrada do A-D10)", () => {
  it("no colar só o texto, a quebra manual do Word vira parágrafo e os outros somem", () => {
    expect(paragrafosColados("um\u000bdois\u0007\u0000 três￾")).toEqual(["um", "dois três"]);
  });

  it("onde só cabe uma linha, a quebra manual vira espaço", async () => {
    await novo([{ tipo: "paragrafo", trechos: [{ texto: "x" }] }, { tipo: "tabela", titulo: [{ texto: "T" }], cabecalho: 0, linhas: [[[{ texto: "c" }]]], fonte: [] }], []);
    let celula = -1;
    editor.state.doc.descendants((no, pos) => {
      if (celula < 0 && no.isText && no.text === "c") celula = pos + 1;
    });
    editor.commands.setTextSelection(celula);
    colarNoEditor(editor, { html: "", texto: "a\u000bb\u0001c", soTexto: true });
    expect(JSON.stringify(blocosDoEditor(editor.getJSON()))).toContain('"ca bc"');
  });

  it("o .txt: a quebra manual separa, e os outros caracteres somem", async () => {
    const t = await traduzir(lerTxt("Primeiro\u000bSegundo\u0003 fim\n"));
    expect(JSON.stringify(t.blocos)).not.toMatch(/\\u000[0-9a-f]/i);
    expect(t.blocos.map((b) => ("trechos" in b ? b.trechos.map((x) => ("texto" in x ? x.texto : "")).join("") : ""))).toEqual(["Primeiro", "Segundo fim"]);
  });

  it("o HTML colado (do Word, de uma página) também chega sem eles", async () => {
    const t = await traduzir(lerHtml("<p>um&#11;dois&#1;tr\u0008ês</p>"));
    expect(JSON.stringify(t.blocos)).toContain('"um doistrês"');
  });
});
