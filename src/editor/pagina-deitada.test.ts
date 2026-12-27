// @vitest-environment jsdom
// A página deitada no editor (R26a): deitar, pôr em pé, sair, e a folha que não se parte com nada que se faça nela.

import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { CellSelection } from "@tiptap/pm/tables";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { colarPeloMenu } from "./colar";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "./extensoes";
import { dicaDoParagrafoVazio, DICA_DA_FOLHA_VAZIA, DICA_DO_FIM_DA_FOLHA, novoParagrafoNoMesmoBloco, sairParaOProximo } from "./fluidez";
import { desfazer, despacharComoPasso, refazer } from "./historico-unico";
import { ImagensNoEditor } from "./imagens";
import { jaExistem, ITENS_DE_INSERIR, rotuloDoItem } from "./lista-de-inserir";
import { adicionarParagrafo } from "./mais-entre-blocos";
import { moverBloco, moverGrupo, moverSelecao } from "./mover";
import { ControleDaNota } from "./notas";
import { deitarOuPorEmPe, escreverNoFimDaFolha, folhasDoTexto, porEmPe, selecaoDeitada } from "./pagina-deitada";
import { transformar } from "./transformar";

const abertos: Editor[] = [];
afterEach(() => abertos.splice(0).forEach((e) => e.destroy()));

const tabela = (): Bloco => ({
  tipo: "tabela",
  id: `t${Math.random()}`,
  titulo: [{ texto: "Notas" }],
  fonte: [],
  linhas: [
    [[{ texto: "x" }], [{ texto: "y" }]],
    [[{ texto: "1" }], [{ texto: "2" }]],
  ],
  cabecalho: 1,
});

/** "a [b T] _" vira: o parágrafo "a", uma folha com o parágrafo "b" e uma tabela, e um parágrafo vazio. T, L (lista), H (título), Q (quebra). */
function blocosDe(desenho: string): Bloco[] {
  let deitada = false;
  return desenho.split(" ").map((peca) => {
    if (peca.startsWith("[")) deitada = true;
    const nome = peca.replace(/[[\]]/g, "");
    const bloco: Bloco =
      nome === "T" ? tabela()
      : nome === "L" ? { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "um" }] }, { trechos: [{ texto: "dois" }] }] }
      : nome === "Q" ? { tipo: "quebra" }
      : nome.startsWith("H") ? { tipo: "titulo", nivel: 1, trechos: [{ texto: nome }] }
      : { tipo: "paragrafo", trechos: nome === "_" ? [] : [{ texto: nome }] };
    const saida = deitada ? { ...bloco, deitada: true as const } : bloco;
    if (peca.endsWith("]")) deitada = false;
    return saida;
  });
}

/** O contrário de `blocosDe`, do que está no editor. */
function desenho(editor: Editor): string {
  const blocos = blocosDoEditor(editor.getJSON());
  return blocos
    .map((b, i) => {
      const nome =
        b.tipo === "tabela" ? "T"
        : b.tipo === "lista" ? "L"
        : b.tipo === "quebra" ? "Q"
        : "trechos" in b && b.trechos ? b.trechos.map((t) => ("texto" in t ? t.texto : "*")).join("") || "_"
        : b.tipo;
      return `${b.deitada && !blocos[i - 1]?.deitada ? "[" : ""}${nome}${b.deitada && !blocos[i + 1]?.deitada ? "]" : ""}`;
    })
    .join(" ");
}

function abrir(texto: string): Editor {
  const controles = { imagens: new ImagensNoEditor(() => [], () => {}), nota: new ControleDaNota() };
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: extensoesDoApud(new ControleDaBarra(), undefined, new AparenciaDaNorma(), new CitacoesNoTexto(() => new Map() as never, () => ({}), () => []), new ControleDaJanela(), controles),
    content: editorDosBlocos(blocosDe(texto)),
  });
  abertos.push(editor);
  expect(desenho(editor)).toBe(texto);
  return editor;
}

const inicioDe = (editor: Editor, indice: number) => {
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += editor.state.doc.child(i).nodeSize;
  return pos;
};
/** O cursor no bloco `indice`, no começo do primeiro texto dele ou no fim do último. */
function cursor(editor: Editor, indice: number, onde: "comeco" | "fim" = "fim") {
  const de = inicioDe(editor, indice);
  const ate = de + editor.state.doc.child(indice).nodeSize;
  const { doc, tr } = editor.state;
  editor.view.dispatch(tr.setSelection(onde === "fim" ? TextSelection.near(doc.resolve(ate), -1) : TextSelection.near(doc.resolve(de + 1), 1)));
}
function selecionar(editor: Editor, de: number, ate: number) {
  const { doc, tr } = editor.state;
  const fim = inicioDe(editor, ate) + doc.child(ate).nodeSize;
  editor.view.dispatch(tr.setSelection(TextSelection.between(doc.resolve(inicioDe(editor, de) + 1), doc.resolve(fim - 1))));
}
const tecla = (editor: Editor, key: string, resto: KeyboardEventInit = {}) =>
  editor.view.someProp("handleKeyDown", (f) => f(editor.view, new KeyboardEvent("keydown", { key, code: key, ...resto }))) ?? false;
const escrever = (editor: Editor, texto: string) => editor.view.dispatch(editor.state.tr.insertText(texto));
const inserirFolha = (editor: Editor) => despacharComoPasso(editor.view, deitarOuPorEmPe(editor.state)!);
const blocoDoCursor = (editor: Editor) => editor.state.selection.$from.index(0);

describe("Inserir › Página deitada", () => {
  it("com blocos selecionados, eles inteiros ficam deitados", () => {
    const e = abrir("a b T c");
    selecionar(e, 1, 2);
    inserirFolha(e);
    expect(desenho(e)).toBe("a [b T] c");
  });

  it("a seleção que acaba no começo do bloco seguinte não o leva junto", () => {
    const e = abrir("aa bb cc");
    e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, 2, inicioDe(e, 1) + 1)));
    inserirFolha(e);
    expect(desenho(e)).toBe("[aa] bb cc");
  });

  it("com o cursor numa tabela, ou com ela ou células dela selecionadas, só ela", () => {
    const e = abrir("a T b");
    cursor(e, 1);
    inserirFolha(e);
    expect(desenho(e)).toBe("a [T] b");

    const f = abrir("a T b");
    f.view.dispatch(f.state.tr.setSelection(NodeSelection.create(f.state.doc, inicioDe(f, 1))));
    inserirFolha(f);
    expect(desenho(f)).toBe("a [T] b");

    const g = abrir("a T b");
    const celulas: number[] = [];
    g.state.doc.descendants((no, pos) => void ((no.type.name === "tableCell" || no.type.name === "tableHeader") && celulas.push(pos)));
    g.view.dispatch(g.state.tr.setSelection(CellSelection.create(g.state.doc, celulas[0], celulas.at(-1)!) as never));
    inserirFolha(g);
    expect(desenho(g)).toBe("a [T] b");
  });

  it("com o cursor num texto, entra uma folha vazia depois do parágrafo, com o cursor dentro", () => {
    const e = abrir("a b");
    cursor(e, 0);
    inserirFolha(e);
    expect(desenho(e)).toBe("a [_] b");
    expect(blocoDoCursor(e)).toBe(1);
    escrever(e, "x");
    expect(desenho(e)).toBe("a [x] b");
  });

  it("num parágrafo vazio, é ele que deita, e no fim do trabalho sobra uma linha em pé", () => {
    const e = abrir("a _");
    cursor(e, 1);
    inserirFolha(e);
    expect(desenho(e)).toBe("a [_] _");
    expect(blocoDoCursor(e)).toBe(1);
  });

  it("cada ação se desfaz com um Ctrl+Z, e o Ctrl+Y a refaz", () => {
    for (const [texto, bloco] of [["a T b", 1], ["a b", 1], ["a _", 1]] as const) {
      const e = abrir(texto);
      cursor(e, bloco);
      inserirFolha(e);
      const deitado = desenho(e);
      expect(deitado).toContain("[");
      desfazer(e.view);
      expect(desenho(e)).toBe(texto);
      refazer(e.view);
      expect(desenho(e)).toBe(deitado);
    }
  });

  it("numa folha, o item vira “Pôr em pé” e devolve os blocos, sem apagar nada", () => {
    const item = ITENS_DE_INSERIR.find((i) => i.id === "pagina-deitada")!;
    const e = abrir("a [b T c] d [e] f");
    cursor(e, 0);
    expect(rotuloDoItem(item, jaExistem(e.state))).toBe("Página deitada");
    cursor(e, 2);
    expect(rotuloDoItem(item, jaExistem(e.state))).toBe("Pôr em pé");
    inserirFolha(e);
    expect(desenho(e)).toBe("a b T c d [e] f");
    desfazer(e.view);
    expect(desenho(e)).toBe("a [b T c] d [e] f");
  });

  it("uma seleção que passa de dentro para fora da folha deita o resto; só o que está todo deitado se põe em pé", () => {
    const e = abrir("a [b] c d");
    selecionar(e, 1, 2);
    expect(selecaoDeitada(e.state)).toBe(false);
    inserirFolha(e);
    expect(desenho(e)).toBe("a [b c] d");
  });

  it("duas folhas vizinhas são uma só", () => {
    const e = abrir("a [b] T c");
    cursor(e, 2);
    inserirFolha(e);
    expect(desenho(e)).toBe("a [b T] c");
    expect(folhasDoTexto(e.state.doc)).toHaveLength(1);
  });

  it("o botão da folha põe em pé a folha dele, com o cursor em qualquer lugar", () => {
    const e = abrir("a [b] c [d T] e");
    cursor(e, 0);
    e.view.dispatch(porEmPe(e.state, 3)!);
    expect(desenho(e)).toBe("a [b] c d T e");
    expect(porEmPe(e.state, 0)).toBeNull();
  });
});

describe("sair da folha", () => {
  it("o Enter num parágrafo vazio no fim dela fica em pé, embaixo", () => {
    const e = abrir("a [T b] c");
    cursor(e, 2);
    expect(tecla(e, "Enter")).toBe(true);
    expect(desenho(e)).toBe("a [T b _] c");
    expect(tecla(e, "Enter")).toBe(true);
    expect(desenho(e)).toBe("a [T b] _ c");
    expect(blocoDoCursor(e)).toBe(3);
    escrever(e, "x");
    expect(desenho(e)).toBe("a [T b] x c");
  });

  it("se já há uma linha vazia embaixo, o cursor vai para ela e a da folha some", () => {
    const e = abrir("a [b _] _");
    cursor(e, 2);
    tecla(e, "Enter");
    expect(desenho(e)).toBe("a [b] _");
    expect(blocoDoCursor(e)).toBe(2);
  });

  it("no meio da folha, ou com o cursor em pé, o Enter é o de sempre", () => {
    const e = abrir("a [_ b] c");
    cursor(e, 1);
    tecla(e, "Enter");
    expect(desenho(e)).toBe("a [_ _ b] c");
  });

  it("depois da última folha sempre há onde escrever em pé", () => {
    const e = abrir("a [b] c");
    e.view.dispatch(e.state.tr.delete(inicioDe(e, 2), e.state.doc.content.size));
    expect(desenho(e)).toBe("a [b] _");
    desfazer(e.view);
    expect(desenho(e)).toBe("a [b] c");
  });

  it("clicar embaixo da tabela, dentro da folha, cria um parágrafo deitado; embaixo de um texto, leva o cursor ao fim dele", () => {
    const e = abrir("a [T] b");
    e.view.dispatch(escreverNoFimDaFolha(e.state, folhasDoTexto(e.state.doc)[0]));
    expect(desenho(e)).toBe("a [T _] b");
    expect(blocoDoCursor(e)).toBe(2);
    escrever(e, "x");
    e.view.dispatch(escreverNoFimDaFolha(e.state, folhasDoTexto(e.state.doc)[0]));
    expect(desenho(e)).toBe("a [T x] b");
    expect(e.state.selection.from).toBe(inicioDe(e, 3) - 1);
    // O papel não segura o clique: com ele no caminho, o cursor ia para o título da tabela.
    expect(readFileSync("src/estilo/folha-deitada.css", "utf-8")).toMatch(/\.folha-deitada__papel \{[^}]*pointer-events: none;/);
  });

  it("Ctrl+Enter no fim da folha abre outra página deitada, com o cursor nela, e um Ctrl+Z desfaz tudo", () => {
    for (const [antes, bloco, depois] of [["a [T _] c", 2, "a [T Q novo] c"], ["a [bb] c", 1, "a [bb Q novo] c"], ["a [T] T z", 1, "a [T Q novo] T z"], ["a [bb] _", 1, "a [bb Q novo] _"]] as const) {
      const e = abrir(antes);
      cursor(e, bloco);
      e.commands.setHorizontalRule();
      const comAQuebra = desenho(e);
      escrever(e, "novo");
      // Na linha vazia, a quebra entra no lugar dela ou depois dela.
      expect(desenho(e).replace("_ Q", "Q"), `${antes}: ${comAQuebra}`).toBe(depois);
      desfazer(e.view);
      if (desenho(e) !== antes) desfazer(e.view);
      expect(desenho(e)).toBe(antes);
    }
    // No meio de um parágrafo, ele se parte; fora da folha, nada muda.
    const m = abrir("a [bb] c");
    m.view.dispatch(m.state.tr.setSelection(TextSelection.create(m.state.doc, inicioDe(m, 1) + 2)));
    m.commands.setHorizontalRule();
    expect(desenho(m)).toBe("a [b Q b] c");
    const f = abrir("aa [bb] c");
    cursor(f, 0);
    f.commands.setHorizontalRule();
    escrever(f, "x");
    expect(desenho(f).startsWith("aa Q")).toBe(true);
  });

  it("virar lista na beirada não junta o deitado com o que está em pé", () => {
    const lista = (antes: string, de: number, ate = de) => {
      const e = abrir(antes);
      if (de === ate) cursor(e, de);
      else selecionar(e, de, ate);
      e.commands.toggleBulletList();
      const depois = desenho(e);
      desfazer(e.view);
      expect(desenho(e), "um Ctrl+Z").toBe(antes);
      return depois;
    };
    expect(lista("a [L] bb z", 2)).toBe("a [L] L z");
    expect(lista("L [bb] cc", 1)).toBe("L [L] cc");
    expect(lista("a [b c] d z", 2, 3)).toBe("a [b L] L z");
    // Longe da beirada, as listas vizinhas continuam se juntando.
    expect(lista("a L b [c] d", 2)).toBe("a L [c] d");
    expect(lista("a [L b] c", 2)).toBe("a [L] c");
    // Trocar o tipo da lista também não a junta com a do outro lado, e tirar a lista funciona.
    const e = abrir("a [L] b z");
    cursor(e, 2);
    e.commands.toggleOrderedList();
    cursor(e, 1);
    e.commands.toggleOrderedList();
    expect(desenho(e)).toBe("a [L] L z");
    const t = abrir("a [L] L z");
    cursor(t, 1);
    t.commands.toggleBulletList();
    expect(desenho(t)).toBe("a [L dois] L z");
  });

  it("Alt+Enter numa tabela no fim da folha escreve embaixo dela, na folha, e não no texto em pé", () => {
    const e = abrir("a [T] b");
    cursor(e, 1);
    e.view.dispatch(sairParaOProximo(e.state)!);
    expect(desenho(e)).toBe("a [T _] b");
    expect(blocoDoCursor(e)).toBe(2);
  });

  it("as dicas: a da folha vazia e a da linha vazia no fim dela", () => {
    const e = abrir("a [_] b [c _] d");
    expect(dicaDoParagrafoVazio(e.state.doc, inicioDe(e, 1))).toBe(DICA_DA_FOLHA_VAZIA);
    expect(dicaDoParagrafoVazio(e.state.doc, inicioDe(e, 4))).toBe(DICA_DO_FIM_DA_FOLHA);
  });
});

describe("a folha não se parte", () => {
  it("dividir um parágrafo ou um título com o Enter", () => {
    const e = abrir("a [bcd Hx] e");
    e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, inicioDe(e, 1) + 2)));
    tecla(e, "Enter");
    expect(desenho(e)).toBe("a [b cd Hx] e");
    cursor(e, 3);
    tecla(e, "Enter");
    expect(desenho(e)).toBe("a [b cd Hx _] e");
  });

  it("colar parágrafos, no meio dela e no fim", async () => {
    for (const [texto, onde, depois] of [["a [b c] d", 1, "a [bx y z c] d"], ["a [b] d", 1, "a [bx y z] d"]] as const) {
      const e = abrir(texto);
      cursor(e, onde);
      expect(colarPeloMenu(e, { html: "<p>x</p><p>y</p><p>z</p>", texto: "x\ny\nz" }, false)).toBe(true);
      await vi.waitFor(() => expect(desenho(e)).toBe(depois));
    }
  });

  it("inserir uma tabela no parágrafo vazio da folha, uma quebra de página e um espaço", () => {
    const e = abrir("a [_] b");
    cursor(e, 1);
    e.view.dispatch(e.state.tr.replaceSelectionWith(e.schema.nodeFromJSON(editorDosBlocos([tabela()]).content![0])));
    expect(desenho(e)).toMatch(/^a \[(T|T _|_ T)\] b$/);
  });

  it("trocar o tipo do bloco, pela barra, pelo menu Transformar e pelo '- ' que vira lista", () => {
    const e = abrir("a [b c d] f");
    cursor(e, 2);
    e.commands.setHeading({ level: 2 });
    expect(desenho(e)).toBe("a [b c d] f");
    expect(e.state.doc.child(2).type.name).toBe("heading");
    for (const para of ["citacao", "lista", "listaNumerada", "titulo1", "texto"] as const) {
      cursor(e, 2);
      e.view.dispatch(transformar(e.state, para)!.tr);
      expect(folhasDoTexto(e.state.doc)).toEqual([expect.objectContaining({ primeiro: 1, ultimo: 3 })]);
      expect(e.state.doc.childCount).toBe(5);
    }
    cursor(e, 2);
    e.commands.toggleBulletList();
    expect(folhasDoTexto(e.state.doc)).toEqual([expect.objectContaining({ primeiro: 1, ultimo: 3 })]);
  });

  it("transformar uma seleção que atravessa a beirada não junta o deitado com o que está em pé", () => {
    const e = abrir("a b [c d] f");
    selecionar(e, 1, 2);
    e.view.dispatch(transformar(e.state, "lista")!.tr);
    expect(desenho(e)).toBe("a L [L d] f");
  });

  it("sair de uma lista com o Enter continua na folha", () => {
    const e = abrir("a [L] b");
    cursor(e, 1);
    tecla(e, "Enter");
    tecla(e, "Enter");
    expect(desenho(e)).toBe("a [L _] b");
  });

  it("apagar entre o texto em pé e a folha: o que sobra fica no bloco de cima", () => {
    const e = abrir("aa [bb cc] dd");
    e.view.dispatch(e.state.tr.delete(2, inicioDe(e, 1) + 2));
    expect(desenho(e)).toBe("ab [cc] dd");
  });

  it("o '+' da margem: entre dois deitados deita; na beirada fica em pé", () => {
    const e = abrir("a [b T] c");
    adicionarParagrafo(e, 2);
    expect(desenho(e)).toBe("a [b _ T] c");
    const f = abrir("a [T] T");
    adicionarParagrafo(f, 2);
    expect(desenho(f).startsWith("a [T] _ T")).toBe(true);
  });

  it("Alt+Enter dentro de um parágrafo da folha não sai dela", () => {
    const e = abrir("a [b c] d");
    cursor(e, 1);
    const tr = novoParagrafoNoMesmoBloco(e.state) ?? sairParaOProximo(e.state);
    if (tr) e.view.dispatch(tr);
    expect(folhasDoTexto(e.state.doc)).toHaveLength(1);
  });
});

describe("arrastar e mover", () => {
  const mover = (texto: string, de: number, lacuna: number) => {
    const e = abrir(texto);
    e.view.dispatch(moverBloco(e.state, de, lacuna)!);
    return desenho(e);
  };
  it("entre dois deitados, deita; entre dois em pé, fica em pé; na beirada, continua como estava", () => {
    expect(mover("a b [c d] f", 0, 3)).toBe("b [c a d] f");
    expect(mover("a [b c d] e f", 2, 5)).toBe("a [b d] e c f");
    expect(mover("a b [c d] f", 0, 2)).toBe("b a [c d] f");
    expect(mover("a b [c d] f", 0, 4)).toBe("b [c d] a f");
    expect(mover("a [b c d] e f", 2, 4)).toBe("a [b d c] e f");
    expect(mover("a [b c d] e f", 2, 1)).toBe("a [c b d] e f");
  });
  it("no fim do trabalho, um bloco deitado que desce fica em pé", () => {
    expect(mover("a [b c] d", 1, 4)).toBe("a [c] d b");
  });
  it("com a seleção (Alt+↓) e em grupo, uma folha inteira vai deitada, e um pedaço dela não", () => {
    const e = abrir("a [b c] d f");
    selecionar(e, 1, 2);
    e.view.dispatch(moverSelecao(e.state, "baixo")!);
    expect(desenho(e)).toBe("a d [b c] f");
    const f = abrir("a [b c d] e f");
    f.view.dispatch(moverGrupo(f.state, 2, 3, 5)!);
    expect(desenho(f)).toBe("a [b] e c d f");
  });
  it("mover se desfaz com um Ctrl+Z", () => {
    const e = abrir("a b [c d] f");
    despacharComoPasso(e.view, moverBloco(e.state, 0, 3)!);
    desfazer(e.view);
    expect(desenho(e)).toBe("a b [c d] f");
  });
});

describe("copiar e recortar", () => {
  const copiar = (e: Editor, de: number, ate: number) => {
    selecionar(e, de, ate);
    const { dom, text } = e.view.serializeForClipboard(e.state.selection.content());
    return { html: dom.innerHTML, texto: text };
  };
  const colar = (texto: string, bloco: number, dados: { html: string; texto: string }) => {
    const e = abrir(texto);
    cursor(e, bloco);
    colarPeloMenu(e, dados, false);
    return desenho(e);
  };
  it("a folha inteira vai deitada para outro trabalho; um pedaço dela é texto comum", () => {
    const e = abrir("a [b T c] d");
    expect(colar("x _", 1, copiar(e, 0, 4))).toMatch(/^x a \[b T c\] d/);
    expect(colar("x _", 1, copiar(e, 1, 3))).toMatch(/^x \[b T c\]/);
    expect(colar("x _", 1, copiar(e, 1, 2))).not.toContain("[");
  });
  it("um pedaço colado dentro de uma folha deita com ela", () => {
    const e = abrir("a b c d");
    expect(colar("x [y z] w", 1, copiar(e, 1, 2))).toBe("x [yb c z] w");
  });
  it("recortar parte da folha deixa o resto deitado", () => {
    const e = abrir("a [b c d] f");
    selecionar(e, 1, 2);
    e.commands.deleteSelection();
    expect(desenho(e)).toMatch(/^a \[(_ )?d\] f$/);
  });
});

it("nenhum bloco de dentro de uma lista ou de uma célula guarda a marca", () => {
  const e = abrir("a [b c] d");
  selecionar(e, 1, 2);
  e.commands.toggleBulletList();
  const dentro: unknown[] = [];
  e.state.doc.forEach((bloco) => bloco.descendants((no) => void (no.attrs.deitada && dentro.push(no.type.name))));
  expect(dentro).toEqual([]);
});
