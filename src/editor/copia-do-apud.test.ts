// @vitest-environment jsdom
// Copiar e colar dentro do programa (R17b, nº 2 da revisão): a nota, a figura, a tabela e o resto voltam como estavam.

import { Editor } from "@tiptap/core";
import { DOMParser } from "@tiptap/pm/model";
import type { Selection } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { lerArquivo } from "../arquivos/formato";
import { textoDe } from "../documento/lista";
import type { Bloco, Imagem, Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos, normalizar } from "../documento/tiptap";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { colarPeloMenu, jeitoDeColar } from "./colar";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ImagensNoEditor } from "./imagens";
import { ControleDaNota } from "./notas";

const abertos: Editor[] = [];
afterEach(() => abertos.splice(0).forEach((e) => e.destroy()));

const VAZIO: Bloco[] = [{ tipo: "paragrafo", trechos: [] }];
const texto = (t: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }] });

/** Um trabalho aberto, com as imagens e as obras dele. */
function trabalho(blocos: Bloco[], imagens: Imagem[] = [], obras: Referencia[] = []) {
  const controles = { imagens: new ImagensNoEditor(() => imagens, (i) => void imagens.push(i)), nota: new ControleDaNota() };
  const citacoes = new CitacoesNoTexto(() => new Map() as never, () => ({}), () => obras);
  const controle = new ControleDaBarra();
  controle.levarObras = (levadas) => {
    for (const r of levadas) if (!obras.some((o) => o.id === r.id)) obras.push(r);
    return {};
  };
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: extensoesDoApud(controle, undefined, new AparenciaDaNorma(), citacoes, new ControleDaJanela(), controles),
    content: editorDosBlocos(blocos),
  });
  abertos.push(editor);
  return { editor, imagens, obras, blocos: () => blocosDoEditor(editor.getJSON()) };
}

/** O que o Ctrl+C põe na área de transferência, do bloco `de` ao bloco `ate`. */
function copiar(editor: Editor, de = 0, ate = editor.state.doc.childCount - 1) {
  let inicio = 0;
  for (let i = 0; i < de; i++) inicio += editor.state.doc.child(i).nodeSize;
  let fim = inicio;
  for (let i = de; i <= ate; i++) fim += editor.state.doc.child(i).nodeSize;
  const { dom, text } = editor.view.serializeForClipboard(editor.state.doc.slice(inicio, fim));
  return { html: dom.innerHTML, texto: text };
}

/** O Ctrl+V no fim do texto. */
function colar(editor: Editor, dados: { html: string; texto: string }) {
  editor.commands.focus("end");
  expect(colarPeloMenu(editor, dados, false)).toBe(true);
}

/** O HTML colado, como o editor o lê. */
function lerColado(editor: Editor, html: string) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return DOMParser.fromSchema(editor.schema).parseSlice(div, { preserveWhitespace: true });
}

const imagem: Imagem = { id: "0123456789abcdef", formato: "png", dados: "iVBORw0KGgo=", nome: "foto.png" };
const figura: Bloco = { tipo: "figura", id: "il-aaaaaaaa", imagem: imagem.id, especie: "Gráfico", largura: 62.5, duasColunas: true, fontePropria: true, titulo: [{ texto: "As vendas" }], fonte: [], nota: [{ texto: "Só 2019." }], excecoes: { "espaço antes": "2 linhas" } } as Bloco;

describe("copiar e colar dentro do programa (R17b)", () => {
  it("a nota de rodapé volta sem uma citação no trecho", () => {
    const nota: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Uma frase" }, { nota: { trechos: [{ texto: "Ver o anexo." }] } }, { texto: " que segue." }] };
    const { html, texto: t } = copiar(trabalho([nota]).editor);
    const b = trabalho(VAZIO);
    colar(b.editor, { html, texto: t });
    expect(b.blocos()).toEqual([nota]);
  });

  it("a figura volta inteira no mesmo trabalho, com outro identificador", () => {
    const a = trabalho([texto("Antes."), figura, ...VAZIO], [imagem]);
    colar(a.editor, copiar(a.editor, 1, 1));
    const figuras = a.blocos().filter((b) => b.tipo === "figura") as Extract<Bloco, { tipo: "figura" }>[];
    expect(figuras).toHaveLength(2);
    expect(figuras[1].id).not.toBe(figuras[0].id);
    expect({ ...figuras[1], id: figuras[0].id }).toEqual(figuras[0]);
    expect(figuras[0]).toEqual(figura);
  });

  it("recortar e colar guarda o identificador (a referência cruzada continua valendo)", () => {
    const a = trabalho([figura, ...VAZIO], [imagem]);
    const dados = copiar(a.editor, 0, 0);
    a.editor.commands.deleteRange({ from: 0, to: a.editor.state.doc.child(0).nodeSize });
    colar(a.editor, dados);
    expect(a.blocos().find((b) => b.tipo === "figura")).toEqual(figura);
  });

  it("colada em outro trabalho, a figura leva a imagem dela", () => {
    const dados = copiar(trabalho([figura], [imagem]).editor);
    expect(dados.html).not.toContain(imagem.dados);
    const b = trabalho(VAZIO);
    colar(b.editor, dados);
    expect(b.imagens).toEqual([imagem]);
    expect(b.blocos().find((x) => x.tipo === "figura")).toEqual(figura);
  });

  it("os dados colados são conferidos: o que não serve não entra na figura", () => {
    const { html } = copiar(trabalho([figura], [imagem]).editor);
    const torto = html.replace(/data-largura="[^"]*"/, 'data-largura="900"').replace(/data-so-este="[^"]*"/, 'data-so-este="{&quot;x&quot;:1"').replace(/data-id="[^"]*"/, 'data-id="a b"');
    const b = trabalho(VAZIO);
    colar(b.editor, { html: torto, texto: "" });
    const f = b.blocos().find((x) => x.tipo === "figura") as Extract<Bloco, { tipo: "figura" }>;
    expect(f.largura).toBeUndefined();
    expect(f.excecoes).toBeUndefined();
    expect(f.id).toBeUndefined();
  });

  it("o bloco “Referência da obra” leva a obra para o outro trabalho", () => {
    const obra: Referencia = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Alfa", data: { ano: 2019 }, editora: "Vozes", cidade: "Petrópolis" };
    const bloco: Bloco = { tipo: "referenciaDaObra", obra: "silva", naLista: true, aMao: { texto: [{ texto: "SILVA, A. Alfa. " }], automatica: "SILVA, Ana. Alfa." } };
    const dados = copiar(trabalho([bloco], [], [obra]).editor);
    const b = trabalho(VAZIO);
    colar(b.editor, dados);
    expect(b.obras).toEqual([obra]);
    expect(b.blocos()).toContainEqual(bloco);
  });

  it("a lista de referências leva o que foi escrito à mão só no mesmo trabalho", () => {
    const lista: Bloco = { tipo: "referencias", aMao: { silva: { texto: [{ texto: "Minha." }], automatica: "SILVA." } }, movidas: [{ referencia: "silva", depoisDe: null }] };
    const a = trabalho([lista, ...VAZIO]);
    const dados = copiar(a.editor, 0, 0);
    colar(a.editor, dados);
    expect(a.blocos().filter((b) => b.tipo === "referencias")).toEqual([lista, lista]);
    const b = trabalho(VAZIO);
    colar(b.editor, dados);
    expect(b.blocos()).toContainEqual({ tipo: "referencias" });
  });

  it("na célula da tabela e no título da figura, os parágrafos copiados entram como texto, sem quebrar a peça", () => {
    const dados = copiar(trabalho([texto("Um."), texto("Dois.")]).editor);
    const tabela: Bloco = { tipo: "tabela", linhas: [[[{ texto: "a" }], [{ texto: "b" }]]], cabecalho: 0, titulo: [{ texto: "T" }], fonte: [] } as Bloco;
    const t = trabalho([tabela]);
    t.editor.commands.setTextSelection(9); // depois do "a"
    expect(colarPeloMenu(t.editor, dados, false)).toBe(true);
    const f = trabalho([figura], [imagem]);
    f.editor.commands.setTextSelection(2);
    expect(colarPeloMenu(f.editor, dados, false)).toBe(true);
    // (O editor põe uma linha vazia depois do último bloco.)
    expect(t.blocos()).toEqual([{ ...tabela, linhas: [[[{ texto: "aUm. Dois." }], [{ texto: "b" }]]] }, ...VAZIO]);
    expect(f.blocos()).toEqual([{ ...figura, titulo: [{ texto: "Um. Dois.As vendas" }] }, ...VAZIO]);
  });

  // O que a segunda revisão achou.
  const paragrafoCom = (t: string, nota?: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }, ...(nota ? [{ nota: { trechos: [{ texto: nota }] } }] : [])] });
  const tabela2x2 = { tipo: "tabela", id: "il-tttttttt", linhas: [[[{ texto: "a1" }], [{ texto: "b1" }]], [[{ texto: "a2" }], [{ texto: "b2" }]]], cabecalho: 0, titulo: [{ texto: "T" }], fonte: [{ texto: "Fon" }] } as Bloco;
  /** Seleciona este texto (a primeira vez que aparece) e copia. */
  const copiarOTexto = (editor: Editor, t: string) => {
    let de = -1;
    editor.state.doc.descendants((no, pos) => void (de < 0 && no.isText && no.text!.includes(t) && (de = pos + no.text!.indexOf(t))));
    editor.commands.setTextSelection({ from: de, to: de + t.length });
    const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
    return { html: dom.innerHTML, texto: text };
  };
  const porOCursorDepoisDe = (editor: Editor, t: string) => {
    let em = -1;
    editor.state.doc.descendants((no, pos) => void (em < 0 && no.isText && no.text!.includes(t) && (em = pos + no.text!.indexOf(t) + t.length)));
    editor.commands.setTextSelection(em);
  };

  it("vários parágrafos com uma nota, na célula, no título da figura e na definição: uma linha com a nota, e a peça inteira", () => {
    const dados = copiar(trabalho([paragrafoCom("Um", "N."), texto("Dois"), texto("Três")]).editor);
    const linha = [{ texto: "Um" }, { nota: { trechos: [{ texto: "N." }] } }, { texto: " Dois Três" }];
    const t = trabalho([tabela2x2]);
    porOCursorDepoisDe(t.editor, "a1");
    expect(colarPeloMenu(t.editor, dados, false)).toBe(true);
    expect(t.blocos()[0]).toEqual({ ...tabela2x2, linhas: [[[{ texto: "a1Um" }, ...linha.slice(1)], [{ texto: "b1" }]], [[{ texto: "a2" }], [{ texto: "b2" }]]] });
    const f = trabalho([figura], [imagem]);
    porOCursorDepoisDe(f.editor, "As vendas");
    colarPeloMenu(f.editor, dados, false);
    expect(f.blocos()).toEqual([{ ...figura, titulo: [{ texto: "As vendasUm" }, ...linha.slice(1)] }, ...VAZIO]);
    const glossario: Bloco = { tipo: "glossario", termos: [{ termo: [{ texto: "t" }], definicao: [{ texto: "d" }] }] };
    const g = trabalho([glossario]);
    porOCursorDepoisDe(g.editor, "d");
    colarPeloMenu(g.editor, dados, false);
    expect(g.blocos()[0]).toEqual({ tipo: "glossario", termos: [{ termo: [{ texto: "t" }], definicao: [{ texto: "dUm" }, ...linha.slice(1)] }] });
  });

  it("células copiadas e coladas no texto viram uma tabela", () => {
    const a = trabalho([tabela2x2]);
    const celulas: number[] = [];
    a.editor.state.doc.descendants((no, pos) => void (no.type.spec.tableRole === "cell" && celulas.push(pos)));
    a.editor.view.dispatch(a.editor.state.tr.setSelection(CellSelection.create(a.editor.state.doc, celulas[0], celulas[3]) as unknown as Selection));
    const { dom, text } = a.editor.view.serializeForClipboard(a.editor.state.selection.content());
    const b = trabalho(VAZIO);
    colar(b.editor, { html: dom.innerHTML, texto: text });
    expect(b.blocos()[0]).toMatchObject({ tipo: "tabela", linhas: (tabela2x2 as { linhas: unknown }).linhas });
  });

  it("palavras de dentro de um bloco vão como texto, e não como outro bloco", () => {
    const lista: Bloco = { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "um item da lista" }] }] };
    const epigrafe: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "a frase toda" }]], autoria: "Fulano" };
    const casos: [Bloco, string][] = [
      [figura, "vendas"],
      [tabela2x2, "Fon"],
      [{ tipo: "glossario", termos: [{ termo: [{ texto: "habitus" }], definicao: [{ texto: "a definição dele" }] }] }, "definição"],
      [epigrafe, "frase"],
      [epigrafe, "Fulano"],
      [{ tipo: "apendice", trechos: [{ texto: "Roteiro da entrevista" }] }, "Roteiro"],
      [lista, "item"],
      [{ tipo: "citacaoLonga", paragrafos: [[{ texto: "uma citação comprida" }]] }, "citação"],
    ];
    for (const [bloco, palavra] of casos) {
      const dados = copiarOTexto(trabalho([bloco], [imagem]).editor, palavra);
      const b = trabalho(VAZIO, [imagem]);
      const slice = lerColado(b.editor, dados.html);
      expect(slice.content.childCount, palavra).toBe(1);
      expect(slice.content.child(0).type.name, palavra).toBe("paragraph");
      expect(slice.content.textBetween(0, slice.content.size), palavra).toBe(palavra);
    }
  });

  it("do título à fonte da figura, vão os textos; o parágrafo e a figura inteira vão juntos", () => {
    const a = trabalho([figura, texto("Fim.")], [imagem]);
    const tudo = a.editor.state.doc;
    const fig = tudo.child(0);
    const parcial = a.editor.view.serializeForClipboard(tudo.slice(3, 1 + fig.child(0).nodeSize + 1)).dom.innerHTML;
    expect(parcial).not.toContain("data-figura");
    const inteira = a.editor.view.serializeForClipboard(tudo.slice(3, tudo.content.size - 2)).dom.innerHTML;
    expect(inteira).toContain("data-figura");
  });

  it("arrastar outra coisa depois de copiar a figura não perde a imagem dela", () => {
    const a = trabalho([figura, texto("Uma palavra.")], [imagem]);
    const dados = copiar(a.editor, 0, 0);
    copiarOTexto(a.editor, "palavra");
    const b = trabalho(VAZIO);
    colar(b.editor, dados);
    expect(b.imagens).toEqual([imagem]);
  });

  it("uma figura sem um código de imagem não entra como figura (o arquivo não abriria)", () => {
    for (const codigo of ["", "../a b"]) {
      const b = trabalho(VAZIO);
      colar(b.editor, { html: `<figure data-apud="x" data-figura="${codigo}"><div data-titulo-da-ilustracao="">T</div></figure>`, texto: "T" });
      expect(b.blocos().every((x) => x.tipo === "paragrafo")).toBe(true);
    }
  });

  it("uma página da internet com um atributo parecido segue pela porta de entrada", () => {
    expect(jeitoDeColar({ html: '<div data-nota="8.5">x</div><table><tr><td>1</td></tr></table>', texto: "", soTexto: false, naGrade: false })).toBe("estrutura");
  });

  it("uma figura colada num item de lista entra inteira, logo depois da lista", () => {
    const lista: Bloco = { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "um" }] }, { trechos: [{ texto: "dois" }] }] };
    const dados = copiar(trabalho([figura], [imagem]).editor);
    const b = trabalho([lista, texto("Fim.")], [imagem]);
    porOCursorDepoisDe(b.editor, "um");
    expect(colarPeloMenu(b.editor, dados, false)).toBe(true);
    expect(b.blocos()).toEqual([lista, figura, texto("Fim.")]);
  });

  it("cada bloco do trabalho de teste sai e volta igual (só o “só este” dos textos fica)", () => {
    const lido = lerArquivo(readFileSync("src/arquivos/exemplos/trabalho-de-teste-versao-55.apud", "utf8"));
    if (!lido.ok) throw lido.erro;
    const doc = lido.trabalho.documento;
    const a = trabalho(textoDe(doc), [...doc.imagens], [...doc.referencias]);
    const semSoEste = (json: unknown): unknown => JSON.parse(JSON.stringify(json, (_k, v) => (v?.type === "notaDeRodape" ? { ...v, attrs: { dados: { ...v.attrs.dados, trechos: normalizar(v.attrs.dados.trechos) } } } : v && v.type && v.type !== "figura" && v.type !== "tabela" && v.attrs ? { ...v, attrs: { ...v.attrs, excecoes: null } } : v)));
    const tipos = new Set<string>();
    a.editor.state.doc.forEach((no, _pos, i) => {
      tipos.add(no.type.name);
      const { html } = copiar(a.editor, i, i);
      let lido = html;
      a.editor.view.someProp("transformPastedHTML", (f) => void (lido = f(lido, a.editor.view)));
      const volta = lerColado(a.editor, lido).content.child(0).toJSON();
      expect(semSoEste(volta)).toEqual(semSoEste(no.toJSON()));
    });
    for (const t of ["figura", "tabela", "listaDeReferencias", "glossario", "citacaoLonga"]) expect(tipos).toContain(t);
  });
});
