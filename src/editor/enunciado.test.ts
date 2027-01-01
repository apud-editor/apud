// @vitest-environment jsdom
// O teorema, a definição e a demonstração no editor (R27c): pôr, sair, tirar, mudar, e o enunciado que continua inteiro com o que se faça nele.

import { Editor } from "@tiptap/core";
import { AllSelection, EditorState, NodeSelection, Plugin, TextSelection } from "@tiptap/pm/state";
import type { DecorationSet } from "@tiptap/pm/view";
import { afterEach, describe, expect, it } from "vitest";
import { ESPECIES_DE_ENUNCIADO, type Bloco, type EspecieDeEnunciado } from "../documento/modelo";
import { normaDosTeoremas } from "../../scripts/prova-de-teoremas";
import { contarTrabalho } from "../documento/contagem";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { alvosDoEditor } from "./alvos-no-editor";
import { buscarBlocos } from "./blocos";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { colarPeloMenu } from "./colar";
import { comOuSemNumero, ehRotulo, enunciadosDoEditor, foraDoNome, irParaONome, mudarOTipo, porEnunciado, tirarODestaque, tirarONome } from "./enunciado";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud, inserirQuebra } from "./extensoes";
import { dicaDoParagrafoVazio } from "./fluidez";
import { desfazer, despacharComoPasso, refazer } from "./historico-unico";
import { ImagensNoEditor } from "./imagens";
import { jaExistem } from "./lista-de-inserir";
import { acharNoTexto, substituirUm } from "./localizar";
import { marcadorDaListaNoTexto } from "./marcador-da-lista";
import { cabeUmParagrafo, porParagrafo } from "./mais-entre-blocos";
import { blocosDoArrasto, moverBloco, moverGrupo, moverSelecao } from "./mover";
import { ControleDaNota } from "./notas";
import { deitarOuPorEmPe } from "./pagina-deitada";
import type { TitulosDoTrabalho } from "./titulos";
import { transformar } from "./transformar";

const abertos: Editor[] = [];
afterEach(() => abertos.splice(0).forEach((e) => e.destroy()));

let codigo = 0;
const CURTO: Record<string, EspecieDeEnunciado> = { teo: "teorema", lem: "lema", def: "definicao", dem: "demonstracao" };
const tabela = (): Bloco => ({ tipo: "tabela", id: `t${++codigo}`, titulo: [{ texto: "N" }], fonte: [], linhas: [[[{ texto: "x" }]], [[{ texto: "1" }]]], cabecalho: 1 });

/** "a teo:Nome( b L ) c": um parágrafo, um teorema com nome (um parágrafo e uma lista) e outro parágrafo. H é título; Q, quebra; T, tabela; E, equação. */
function blocosDe(desenho: string): Bloco[] {
  let dentro = false;
  const saida: Bloco[] = [];
  for (const peca of desenho.split(" ")) {
    const abre = /^(teo|lem|def|dem)(?::(.*))?\($/.exec(peca);
    if (abre) {
      saida.push({ tipo: "enunciado", id: `enu-${String(++codigo).padStart(8, "a")}`, especie: CURTO[abre[1]], trechos: abre[2] ? [{ texto: abre[2] }] : [] });
      dentro = true;
    } else if (peca === ")") dentro = false;
    else {
      const b: Bloco =
        peca === "L" ? { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "um" }] }, { trechos: [{ texto: "dois" }] }] }
        : peca === "Q" ? { tipo: "quebra" }
        : peca === "T" ? tabela()
        : peca === "E" ? { tipo: "equacao", formula: "x=1" }
        : peca.startsWith("H") ? { tipo: "titulo", nivel: 1, trechos: [{ texto: peca }] }
        : { tipo: "paragrafo", trechos: peca === "_" ? [] : [{ texto: peca }] };
      saida.push(dentro ? { ...b, noEnunciado: true } : b);
    }
  }
  return saida;
}

function desenho(editor: Editor): string {
  const pecas: string[] = [];
  let dentro = false;
  for (const b of blocosDoEditor(editor.getJSON())) {
    if (dentro && !b.noEnunciado) pecas.push(")"), (dentro = false);
    if (b.tipo === "enunciado") {
      const nome = b.trechos.map((t) => ("texto" in t ? t.texto : "*")).join("");
      pecas.push(`${Object.keys(CURTO).find((k) => CURTO[k] === b.especie) ?? b.especie}${nome ? `:${nome}` : ""}(`);
      dentro = true;
      continue;
    }
    pecas.push(
      b.tipo === "lista" ? "L"
      : b.tipo === "quebra" ? "Q"
      : b.tipo === "tabela" ? "T"
      : b.tipo === "equacao" ? "E"
      : "trechos" in b && b.trechos ? b.trechos.map((t) => ("texto" in t ? t.texto : "*")).join("") || "_"
      : b.tipo,
    );
    if (!dentro && b.noEnunciado) pecas.push("SOLTO");
  }
  if (dentro) pecas.push(")");
  return pecas.join(" ");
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

const inicioDe = (e: Editor, indice: number) => {
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += e.state.doc.child(i).nodeSize;
  return pos;
};
function cursor(e: Editor, indice: number, onde: "comeco" | "fim" = "fim") {
  const de = inicioDe(e, indice);
  const { doc, tr } = e.state;
  e.view.dispatch(tr.setSelection(onde === "fim" ? TextSelection.near(doc.resolve(de + doc.child(indice).nodeSize), -1) : TextSelection.near(doc.resolve(de + 1), 1)));
}
function selecionar(e: Editor, de: number, ate: number) {
  const { doc, tr } = e.state;
  e.view.dispatch(tr.setSelection(TextSelection.between(doc.resolve(inicioDe(e, de) + 1), doc.resolve(inicioDe(e, ate) + doc.child(ate).nodeSize - 1))));
}
const tecla = (e: Editor, key: string, resto: KeyboardEventInit = {}) => e.view.someProp("handleKeyDown", (f) => f(e.view, new KeyboardEvent("keydown", { key, code: key, ...resto }))) ?? false;
const escrever = (e: Editor, texto: string) => e.view.dispatch(e.state.tr.insertText(texto));
const noBloco = (e: Editor) => e.state.selection.$from.index(0);
const copiar = (e: Editor) => {
  const { dom, text } = e.view.serializeForClipboard(e.state.selection.content());
  return { html: dom.innerHTML, texto: text };
};
const recortar = (e: Editor) => {
  const dados = copiar(e);
  e.view.dispatch(e.state.tr.deleteSelection().setMeta("uiEvent", "cut"));
  return dados;
};
const ids = (e: Editor) => blocosDoEditor(e.getJSON()).flatMap((b) => (b.tipo === "enunciado" && b.id ? [b.id] : []));

describe("pôr um teorema", () => {
  it("numa linha vazia, ela vira o texto dele; num parágrafo com texto, ele entra embaixo", () => {
    const e = abrir("a _ b");
    cursor(e, 1);
    e.view.dispatch(porEnunciado(e.state, { especie: "teorema" })!);
    expect(desenho(e)).toBe("a teo( _ ) b");
    expect(noBloco(e)).toBe(2);
    const f = abrir("a b");
    cursor(f, 0);
    f.view.dispatch(porEnunciado(f.state, { especie: "lema" })!);
    expect(desenho(f)).toBe("a lem( _ ) b");
  });

  it("com parágrafos selecionados, destaca sem apagar nada; um título no meio não entra", () => {
    const e = abrir("a b L c");
    selecionar(e, 1, 2);
    despacharComoPasso(e.view, porEnunciado(e.state, { especie: "definicao" })!);
    expect(desenho(e)).toBe("a def( b L ) c");
    desfazer(e.view);
    expect(desenho(e)).toBe("a b L c");
  });

  it("no começo de um enunciado, ou com ele todo selecionado, muda o tipo dele; no fim do texto, põe outro depois", () => {
    const e = abrir("teo:N( a b ) c");
    cursor(e, 1, "comeco");
    e.view.dispatch(porEnunciado(e.state, { especie: "lema" })!);
    expect(desenho(e)).toBe("lem:N( a b ) c");
    selecionar(e, 1, 2);
    e.view.dispatch(porEnunciado(e.state, { especie: "definicao" })!);
    expect(desenho(e)).toBe("def:N( a b ) c");
    cursor(e, 1);
    e.view.dispatch(porEnunciado(e.state, { especie: "lema" })!);
    expect(desenho(e)).toBe("def:N( a b ) lem( _ ) c");
  });

  it("não se oferece num título nem numa célula", () => {
    const e = abrir("Ha a T b");
    cursor(e, 0);
    expect(porEnunciado(e.state, { especie: "teorema" })).toBeNull();
    expect(jaExistem(e.state).has("sem-enunciado")).toBe(true);
    let celula = 0;
    e.state.doc.descendants((no, pos) => void (no.type.name === "tableCell" && (celula = pos)));
    e.view.dispatch(e.state.tr.setSelection(TextSelection.near(e.state.doc.resolve(celula + 1))));
    expect(porEnunciado(e.state, { especie: "teorema" })).toBeNull();
    expect(jaExistem(e.state).has("sem-enunciado")).toBe(true);
    cursor(e, 1);
    expect(jaExistem(e.state).has("sem-enunciado")).toBe(false);
  });
});

describe("escrever e sair", () => {
  it("Enter continua nele; na linha vazia do fim, sai; dois seguidos não se juntam", () => {
    const e = abrir("teo( a ) lem( b ) c");
    cursor(e, 1);
    tecla(e, "Enter");
    expect(desenho(e)).toBe("teo( a _ ) lem( b ) c");
    expect(dicaDoParagrafoVazio(e.state.doc, inicioDe(e, 2))).toBe("Enter sai do teorema");
    tecla(e, "Enter");
    expect(desenho(e)).toBe("teo( a ) _ lem( b ) c");
    expect(e.state.selection.$from.parent.attrs.noEnunciado).toBeNull();
  });

  it("a linha vazia do meio dele não sai", () => {
    const e = abrir("teo( a _ b ) c");
    cursor(e, 2);
    tecla(e, "Enter");
    expect(desenho(e)).toBe("teo( a _ _ b ) c");
  });

  it("Enter no começo de um parágrafo dele e no meio partem o parágrafo dentro dele", () => {
    const e = abrir("teo( ab ) c");
    e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, inicioDe(e, 1) + 2)));
    tecla(e, "Enter");
    expect(desenho(e)).toBe("teo( a b ) c");
  });

  it("Backspace no começo do primeiro parágrafo tira o destaque e guarda o texto; Ctrl+Z devolve", () => {
    const e = abrir("x teo( a b ) c");
    cursor(e, 2, "comeco");
    tecla(e, "Backspace");
    expect(desenho(e)).toBe("x a b c");
    expect(noBloco(e)).toBe(1);
    desfazer(e.view);
    expect(desenho(e)).toBe("x teo( a b ) c");
    refazer(e.view);
    expect(desenho(e)).toBe("x a b c");
  });

  it("Backspace no começo do segundo parágrafo junta os dois, e o enunciado continua", () => {
    const e = abrir("teo( a b ) c");
    cursor(e, 2, "comeco");
    if (!tecla(e, "Backspace")) e.commands.joinBackward();
    expect(desenho(e)).toBe("teo( ab ) c");
  });

  it("Backspace no começo do texto de depois não puxa o texto para dentro sem dizer: junta no último parágrafo", () => {
    const e = abrir("teo( a ) c");
    cursor(e, 2, "comeco");
    if (!tecla(e, "Backspace")) e.commands.joinBackward();
    expect(desenho(e)).toMatch(/^teo\( ac \)/);
  });

  it("Ctrl+Delete e Ctrl+Backspace no nome apagam uma palavra dele, e nunca o texto ao lado", () => {
    const tira = (nome: string, em: number, key: string) => {
      const e = abrir(`teo( a b ) c`);
      e.view.dispatch(e.state.tr.insertText(nome, 1));
      e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, 1 + em)));
      tecla(e, key, { ctrlKey: true });
      expect(desenho(e)).toMatch(/\( a b \) c$/);
      return e.state.doc.child(0).textContent;
    };
    expect(tira("Banach, 1922", 0, "Delete")).toBe(", 1922");
    expect(tira("Banach, 1922", 7, "Delete")).toBe("Banach,");
    expect(tira("Banach, 1922", 12, "Delete")).toBe("Banach, 1922");
    expect(tira("Banach, 1922", 12, "Backspace")).toBe("Banach, ");
    expect(tira("Banach, 1922", 0, "Backspace")).toBe("Banach, 1922");
    const e = abrir("x teo( a b ) c");
    cursor(e, 2, "comeco");
    tecla(e, "Backspace", { ctrlKey: true });
    expect(desenho(e)).toBe("x a b c");
  });

  it("no fim do trabalho, sempre há uma linha comum depois dele", () => {
    const e = abrir("a _");
    cursor(e, 1);
    e.view.dispatch(porEnunciado(e.state, { especie: "teorema" })!);
    expect(desenho(e)).toBe("a teo( _ ) _");
  });

  it("apagar todo o texto deixa o enunciado vazio, com a dica do tipo", () => {
    const e = abrir("dem( a ) c");
    selecionar(e, 1, 1);
    e.view.dispatch(e.state.tr.deleteSelection());
    expect(desenho(e)).toBe("dem( _ ) c");
    expect(dicaDoParagrafoVazio(e.state.doc, inicioDe(e, 1))).toBe("Escreva a demonstração");
  });

  it("apagar uma seleção que começa antes e acaba no meio dele não deixa rótulo sem texto nem marca solta", () => {
    const e = abrir("a teo( bb dd ) c");
    e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, 2, inicioDe(e, 2) + 2)));
    e.view.dispatch(e.state.tr.deleteSelection());
    expect(desenho(e)).not.toContain("SOLTO");
    expect(desenho(e)).not.toContain("teo( _");
    expect(desenho(e)).toContain("dd");
  });
});

describe("o que fica no meio dele", () => {
  it.each(["L", "T", "Q", "E"])("%s no meio não parte o enunciado", (que) => {
    const e = abrir(`teo( a ${que} b ) c`);
    expect(enunciadosDoEditor(e.state.doc)).toHaveLength(1);
  });

  it("deitar um bloco do meio não o parte, e o rótulo acompanha o primeiro bloco", () => {
    const e = abrir("teo( a T b ) c");
    e.view.dispatch(e.state.tr.setSelection(NodeSelection.create(e.state.doc, inicioDe(e, 2))));
    e.view.dispatch(deitarOuPorEmPe(e.state)!);
    expect(desenho(e)).toBe("teo( a T b ) c");
    expect(e.state.doc.child(0).attrs.deitada).toBeFalsy();
    selecionar(e, 1, 1);
    e.view.dispatch(deitarOuPorEmPe(e.state)!);
    expect(desenho(e)).toBe("teo( a T b ) c");
    expect(e.state.doc.child(0).attrs.deitada).toBe(true);
  });

  it("um parágrafo do meio que vira título acaba o enunciado ali; Ctrl+Z restaura tudo", () => {
    const e = abrir("teo( a b d ) c");
    cursor(e, 2);
    e.commands.setHeading({ level: 1 });
    expect(desenho(e)).toBe("teo( a ) b d c");
    desfazer(e.view);
    expect(desenho(e)).toBe("teo( a b d ) c");
  });

  it("o único parágrafo que vira título leva o rótulo sem nome embora", () => {
    const e = abrir("x teo( a ) c");
    cursor(e, 2);
    e.commands.setHeading({ level: 1 });
    expect(desenho(e)).toBe("x a c");
  });

  it("um parágrafo dele que vira lista continua nele", () => {
    const e = abrir("teo( a b ) c");
    cursor(e, 2);
    e.commands.toggleBulletList();
    expect(desenho(e)).toBe("teo( a L ) c");
  });

  it("uma quebra de página posta no meio continua dentro", () => {
    const e = abrir("teo( a b ) c");
    cursor(e, 1);
    inserirQuebra(e);
    expect(desenho(e)).not.toContain("SOLTO");
    expect(enunciadosDoEditor(e.state.doc)).toHaveLength(1);
    expect(desenho(e)).toContain("b ) c");
  });

  it("transformar em citação longa continua dentro", () => {
    const e = abrir("teo( a b ) c");
    cursor(e, 2);
    e.view.dispatch(transformar(e.state, "citacao")!.tr);
    expect(desenho(e)).not.toContain("SOLTO");
    expect(enunciadosDoEditor(e.state.doc)[0].ultimo).toBe(2);
  });

  it("o + põe o parágrafo dentro dele no meio, fora na beirada, e nunca entre o rótulo e o texto", () => {
    const e = abrir("x teo( a b ) c");
    expect(cabeUmParagrafo(e.state, 2)).toBe(false);
    expect(porParagrafo(e.state, 2)).toBeNull();
    const em = (i: number) => {
      const f = abrir("x teo( a b ) c");
      f.view.dispatch(porParagrafo(f.state, i)!);
      return desenho(f);
    };
    expect(em(3)).toBe("x teo( a _ b ) c");
    expect(em(4)).toBe("x teo( a b ) _ c");
    expect(em(1)).toBe("x _ teo( a b ) c");
  });
});

describe("o menu do rótulo", () => {
  it("mudar o tipo guarda o nome, o texto e o código", () => {
    for (const especie of ESPECIES_DE_ENUNCIADO) {
      const e = abrir("teo:N( a L ) c");
      const [id] = ids(e);
      e.view.dispatch(mudarOTipo(e.state.tr, 0, especie === "outro" ? { especie, outro: "Conjectura" } : { especie }));
      const b = blocosDoEditor(e.getJSON())[0];
      expect(b).toMatchObject({ tipo: "enunciado", id, especie, trechos: [{ texto: "N" }] });
      if (especie === "outro") expect(b).toMatchObject({ outro: "Conjectura" });
      expect(desenho(e)).toContain("a L ) c");
    }
  });

  it("dar um nome, tirar o nome, e o nome vazio não prende o cursor", () => {
    const e = abrir("teo( a ) c");
    e.view.dispatch(irParaONome(e.state, 0)!);
    expect(noBloco(e)).toBe(0);
    escrever(e, "Banach");
    expect(desenho(e)).toBe("teo:Banach( a ) c");
    tecla(e, "Enter");
    expect(noBloco(e)).toBe(1);
    expect(desenho(e)).toBe("teo:Banach( a ) c");
    e.view.dispatch(tirarONome(e.state, 0)!);
    expect(desenho(e)).toBe("teo( a ) c");
    e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, 1)));
    expect(noBloco(e)).toBe(1);
  });

  it("com número e sem número", () => {
    const e = abrir("teo( a ) c");
    e.view.dispatch(comOuSemNumero(e.state, 0, false));
    expect(blocosDoEditor(e.getJSON())[0]).toMatchObject({ comNumero: false });
    e.view.dispatch(comOuSemNumero(e.state, 0, null));
    expect(blocosDoEditor(e.getJSON())[0]).not.toHaveProperty("comNumero");
  });

  it("tirar o destaque guarda o texto e o nome não se perde; um Ctrl+Z devolve o tipo, o nome e o código", () => {
    const e = abrir("teo:N( a L ) c");
    const antes = ids(e);
    despacharComoPasso(e.view, tirarODestaque(e.state, 0)!);
    expect(enunciadosDoEditor(e.state.doc)).toHaveLength(0);
    expect(desenho(e)).toContain("a L c");
    desfazer(e.view);
    expect(desenho(e)).toBe("teo:N( a L ) c");
    expect(ids(e)).toEqual(antes);
  });

  it("escrever várias linhas no nome vira uma só", () => {
    const e = abrir("teo:N( a ) c");
    cursor(e, 0);
    colarPeloMenu(e, { html: "", texto: "um\ndois" }, false);
    expect(blocosDoEditor(e.getJSON())[0].tipo).toBe("enunciado");
    expect(enunciadosDoEditor(e.state.doc)).toHaveLength(1);
    expect(desenho(e)).not.toContain("SOLTO");
    expect(e.state.doc.childCount).toBe(3);
  });
});

it("um bloco pedido com o cursor no nome não o parte: o cursor vai para o fim do primeiro bloco do texto", () => {
  const e = abrir("teo:N( a b ) c");
  cursor(e, 0);
  e.view.dispatch(foraDoNome(e.state)!);
  inserirQuebra(e);
  expect(desenho(e)).toBe("teo:N( a Q b ) c");
  expect(foraDoNome(e.state)).toBeNull();
  const f = abrir("teo:N( a b ) c");
  cursor(f, 0);
  tecla(f, "Enter", { ctrlKey: true });
  expect(desenho(f)).toBe("teo:N( a Q b ) c");
});

describe("mudar de lugar", () => {
  const mover = (texto: string, de: number, lacuna: number) => {
    const e = abrir(texto);
    const tr = moverBloco(e.state, de, lacuna);
    if (tr) e.view.dispatch(tr);
    return desenho(e);
  };

  it("o primeiro bloco leva o enunciado todo; os outros andam sozinhos", () => {
    expect(mover("x teo( a b ) c d", 2, 5)).toBe("x c teo( a b ) d");
    expect(mover("x teo( a b d ) c", 3, 5)).toBe("x teo( a d b ) c");
    expect(mover("x teo( a b d ) c", 3, 0)).toBe("b x teo( a d ) c");
    expect(mover("x teo( a b ) c d", 3, 5)).toBe("x teo( a ) c b d");
  });

  it("o que entra no meio é dele; na beirada, não; entre o rótulo e o texto, cai antes", () => {
    expect(mover("x teo( a b ) c", 0, 3)).toBe("teo( a x b ) c");
    expect(mover("x teo( a b ) c", 4, 1)).toBe("x c teo( a b )".concat(" _").replace(" _", desenhoDoFim()));
    expect(mover("x teo( a b ) c", 0, 4)).toBe("teo( a b ) x c");
    expect(mover("x teo( a b ) y c", 4, 2)).toBe("x y teo( a b ) c");
  });

  it("um bloco dele pode passar a ser o primeiro", () => {
    expect(mover("teo( a b ) c", 2, 1)).toBe("teo( b a ) c");
  });

  it("um título posto no meio acaba o enunciado ali", () => {
    expect(mover("Hx teo( a b ) c", 0, 3)).toBe("teo( a ) Hx b c");
  });

  it("um enunciado não entra no meio de outro", () => {
    expect(mover("lem( x ) teo( a b d ) c", 1, 4)).toBe("lem( x ) teo( a b d ) c");
    expect(mover("lem( x ) teo( a b d ) c", 1, 5)).toBe("teo( a b d ) lem( x ) c");
    expect(mover("teo( a b ) lem( x y ) c", 4, 0)).toBe("lem( x y ) teo( a b ) c");
  });

  it("subir e descer pelo teclado: um enunciado passa inteiro pelo outro, e o parágrafo comum entra no meio e sai", () => {
    const e = abrir("x teo( a b ) lem( y z ) c");
    cursor(e, 2);
    e.view.dispatch(moverSelecao(e.state, "baixo")!);
    expect(desenho(e)).toBe("x lem( y z ) teo( a b ) c");
    e.view.dispatch(moverSelecao(e.state, "cima")!);
    expect(desenho(e)).toBe("x teo( a b ) lem( y z ) c");
    e.view.dispatch(moverSelecao(e.state, "cima")!);
    expect(desenho(e)).toBe("teo( a b ) x lem( y z ) c");

    const f = abrir("x teo( a b ) c");
    cursor(f, 0);
    f.view.dispatch(moverSelecao(f.state, "baixo")!);
    expect(desenho(f)).toBe("teo( a x b ) c");
    f.view.dispatch(moverSelecao(f.state, "baixo")!);
    f.view.dispatch(moverSelecao(f.state, "baixo")!);
    expect(desenho(f)).toBe("teo( a b ) c x");
    f.view.dispatch(moverSelecao(f.state, "cima")!);
    f.view.dispatch(moverSelecao(f.state, "cima")!);
    f.view.dispatch(moverSelecao(f.state, "cima")!);
    expect(desenho(f)).toBe("x teo( a b ) c");
  });

  it("arrastar pela alça do primeiro bloco leva todos; o grupo volta com Ctrl+Z", () => {
    const e = abrir("teo( a L ) c d");
    expect(blocosDoArrasto(e.state, 1)).toEqual({ primeiro: 0, ultimo: 2 });
    expect(blocosDoArrasto(e.state, 2)).toEqual({ primeiro: 2, ultimo: 2 });
    const codigos = ids(e);
    despacharComoPasso(e.view, moverGrupo(e.state, 0, 2, 4)!);
    expect(desenho(e)).toBe("c teo( a L ) d");
    expect(ids(e)).toEqual(codigos);
    desfazer(e.view);
    expect(desenho(e)).toBe("teo( a L ) c d");
  });
});
/** O enunciado no fim do trabalho ganha a linha comum de depois dele. */
function desenhoDoFim() {
  return " _";
}

describe("copiar, recortar e colar", () => {
  const colarNoFim = (e: Editor, dados: { html: string; texto: string }) => {
    cursor(e, e.state.doc.childCount - 1);
    colarPeloMenu(e, dados, false);
  };

  it("com tudo selecionado, a cópia leva o rótulo, e o código fica com o de sempre", () => {
    const e = abrir("teo:N( a ) c _");
    e.view.dispatch(e.state.tr.setSelection(new AllSelection(e.state.doc)));
    colarNoFim(e, copiar(e));
    expect(desenho(e)).toMatch(/^teo:N\( a \) c teo:N\( a \) c/);
    expect(ids(e)).toHaveLength(1);
  });

  it("um enunciado de vários blocos, selecionado inteiro, leva o rótulo; um pedaço dele vai como texto", () => {
    const e = abrir("teo:N( a b ) c _");
    selecionar(e, 1, 2);
    colarNoFim(e, copiar(e));
    expect(desenho(e)).toMatch(/^teo:N\( a b \) c teo:N\( a b \)/);
    const f = abrir("teo:N( a b d ) c _");
    selecionar(f, 2, 3);
    colarNoFim(f, copiar(f));
    expect(desenho(f)).toBe("teo:N( a b d ) c b d");
    const g = abrir("teo( a ) c _");
    selecionar(g, 1, 1);
    colarNoFim(g, copiar(g));
    expect(desenho(g)).toBe("teo( a ) c a");
  });

  it("um pedaço colado dentro de outro enunciado passa a ser dele", () => {
    const e = abrir("teo( a b d ) lem( x _ y ) c");
    selecionar(e, 2, 3);
    const dados = copiar(e);
    cursor(e, 6);
    colarPeloMenu(e, dados, false);
    expect(desenho(e)).toBe("teo( a b d ) lem( x b d y ) c");
  });

  it("recortar inteiro leva o rótulo e não deixa um vazio; o código que alguém aponta continua o mesmo", () => {
    const e = abrir("x teo:N( a b ) c _");
    e.view.dispatch(e.state.tr.insert(1, e.state.schema.nodes.referenciaCruzada.create({ alvo: ids(e)[0] })));
    const codigos = ids(e);
    selecionar(e, 2, 3);
    const dados = recortar(e);
    expect(desenho(e)).toBe("*x _ c _");
    colarNoFim(e, dados);
    expect(desenho(e)).toMatch(/^\*x _ c teo:N\( a b \)/);
    expect(ids(e)).toEqual(codigos);
  });

  it("recortar um pedaço deixa o resto no enunciado", () => {
    const e = abrir("teo( a b d ) c _");
    selecionar(e, 2, 2);
    recortar(e);
    expect(desenho(e)).toMatch(/^teo\( a _ d \) c/);
  });
});

it("no texto copiado para fora, o rótulo não vai no meio das palavras da pessoa", () => {
  const e = abrir("teo:N( a b ) c");
  selecionar(e, 1, 2);
  expect(copiar(e).texto).not.toContain("Teorema");
});

it("qualquer sequência de mudanças deixa o texto certo: nenhum rótulo sem texto e nenhuma marca solta", () => {
  // Uma sequência sorteada, sempre a mesma (o sorteio é uma conta).
  let n = 7;
  const sorteio = (ate: number) => (n = (n * 1103515245 + 12345) % 2147483648) % ate;
  const e = abrir("x teo( a L b ) lem:N( y ) Hz dem( T w E ) c d");
  for (let i = 0; i < 400; i++) {
    const { doc } = e.state;
    const quantos = doc.childCount;
    const passo = sorteio(12);
    const a = sorteio(quantos);
    const b = Math.min(quantos - 1, a + sorteio(3));
    if (passo === 0) selecionar(e, a, b);
    else if (passo === 1) cursor(e, a, sorteio(2) ? "fim" : "comeco");
    else if (passo === 2) tecla(e, "Enter") || e.commands.enter();
    else if (passo === 3) tecla(e, "Backspace") || e.commands.joinBackward();
    else if (passo === 4) tecla(e, "Delete") || e.commands.joinForward();
    else if (passo === 5) escrever(e, "k");
    else if (passo === 6) {
      const tr = moverGrupo(e.state, a, b, sorteio(quantos + 1));
      if (tr) e.view.dispatch(tr);
    } else if (passo === 7) desfazer(e.view);
    else if (passo === 8) {
      const tr = porEnunciado(e.state, { especie: ESPECIES_DE_ENUNCIADO[sorteio(7)] });
      if (tr) e.view.dispatch(tr);
    } else if (passo === 9) {
      const tr = moverSelecao(e.state, sorteio(2) ? "cima" : "baixo");
      if (tr) e.view.dispatch(tr);
    } else if (passo === 10) {
      const dados = copiar(e);
      cursor(e, sorteio(e.state.doc.childCount));
      colarPeloMenu(e, dados, false);
    } else e.commands.toggleBulletList();
    const agora = e.state.doc;
    agora.check();
    const onde = `passo ${i} (${passo}): ${desenho(e)}`;
    let aberto = false;
    agora.forEach((no, _p, k) => {
      const rotulo = no.type.name === "enunciado";
      if (rotulo) expect(agora.maybeChild(k + 1)?.attrs.noEnunciado, onde).toBe(true);
      if (no.attrs.noEnunciado) expect(aberto, onde).toBe(true);
      aberto = rotulo || (aberto && no.attrs.noEnunciado === true);
    });
    expect(new Set(ids(e)).size, onde).toBe(ids(e).length);
  }
});

describe("o que o programa inteiro sabe do enunciado", () => {
  it("a “/” e a busca do Inserir acham cada tipo pelo nome, também no plural", () => {
    const achados = (consulta: string) => buscarBlocos(consulta).map((x) => x.id);
    expect(achados("defini")[0]).toBe("enunciado-definicao");
    expect(achados("lema")).toContain("enunciado-lema");
    for (const [consulta, id] of [["teoremas", "teorema"], ["definições", "definicao"], ["demonstrações", "demonstracao"], ["prova", "demonstracao"]]) expect(achados(consulta), consulta).toContain(`enunciado-${id}`);
    // Sem busca, uma linha só.
    expect(achados("").filter((x) => x.startsWith("enunciado"))).toEqual(["enunciado"]);
  });

  it("o Localizar acha no nome e no texto, e troca no nome; o rótulo do programa, não", () => {
    const e = abrir("teo:Banach( o ponto de Banach ) fim");
    const opcoes = { diferenciar: false, ignorarAcentos: true };
    const achados = acharNoTexto(e.state.doc, "banach", opcoes);
    expect(achados).toHaveLength(2);
    expect(acharNoTexto(e.state.doc, "teorema", opcoes)).toEqual([]);
    e.view.dispatch(substituirUm(e.state, achados[0], "Brouwer")!);
    expect(desenho(e)).toBe("teo:Brouwer( o ponto de Banach ) fim");
  });

  it("a contagem de palavras conta o nome e o texto, e não o rótulo, que é do programa", () => {
    const de = (blocos: Bloco[]) => contarTrabalho({ abertura: { blocos: [] }, blocos, titulo: "", citacao: () => ({ corpo: "" }), referenciaCruzada: () => "", rotuloDoResumo: () => "", referencias: null }).texto.palavras;
    // O nome (1) e os três parágrafos.
    expect(de(blocosDe("teo:Banach( um dois três )"))).toBe(4);
  });

  it("o marcador de toda lista é o da página, dentro e fora do enunciado (R27f)", () => {
    const e = abrir("teo( a L ) L");
    const modelo = normaDosTeoremas().modelo;
    const titulos = { modelo, ouvir: () => () => {} } as unknown as TitulosDoTrabalho;
    const [plugin] = marcadorDaListaNoTexto(titulos).config.addProseMirrorPlugins!.call({} as never);
    const estado = EditorState.create({ doc: e.state.doc, plugins: [plugin] });
    const marcas = (plugin.props.decorations as (s: EditorState) => DecorationSet).call(plugin, estado).find();
    expect(marcas.map((m) => (m as unknown as { type: { attrs: Record<string, string> } }).type.attrs["data-marcador"])).toEqual(["a) ", "b) ", "a) ", "b) "]);
  });
});

describe("o rótulo e a folha deitada", () => {
  /** A regra do enunciado e a da folha já se responderam para sempre, e o programa travava: acima de 60 voltas, o teste falha. */
  const comFreio = (texto: string, deitados: number[]) => {
    const e = abrir(texto);
    let voltas = 0;
    e.registerPlugin(new Plugin({ appendTransaction: () => void (++voltas > 60 && (() => { throw new Error("as duas regras se respondem para sempre"); })()) }));
    if (deitados.length) {
      selecionar(e, deitados[0], deitados[deitados.length - 1]);
      e.view.dispatch(deitarOuPorEmPe(e.state)!);
    }
    voltas = 0;
    return e;
  };
  const deitadas = (e: Editor) => e.state.doc.content.content.map((no) => (no.attrs.deitada ? "~" : "-")).join("");

  it("deitar de um parágrafo até o começo do texto do teorema deita só o parágrafo", () => {
    const e = comFreio("ab teo( cd ) de", []);
    const { doc, tr } = e.state;
    e.view.dispatch(tr.setSelection(TextSelection.create(doc, 1, inicioDe(e, 2) + 1)));
    e.view.dispatch(deitarOuPorEmPe(e.state)!);
    expect(deitadas(e)).toBe("~---");
    expect(desenho(e)).toBe("ab teo( cd ) de");
  });

  it("apagado o primeiro bloco, que estava deitado, o rótulo acompanha o que ficou, em pé", () => {
    const e = comFreio("teo( cd ef ) gh", [1]);
    expect(deitadas(e)).toBe("~~--");
    const de = inicioDe(e, 1);
    e.view.dispatch(e.state.tr.delete(de, de + e.state.doc.child(1).nodeSize));
    expect(desenho(e)).toBe("teo( ef ) gh");
    expect(deitadas(e)).toBe("---");
  });

  it("o Enter num primeiro parágrafo vazio e deitado não trava", () => {
    const e = comFreio("teo:N( _ L ) gh", [1]);
    cursor(e, 1);
    tecla(e, "Enter");
    expect(desenho(e)).toMatch(/L/);
  });

  it("um texto que já chega com o rótulo e o parágrafo em folhas diferentes não trava", () => {
    const e = comFreio("a", []);
    const [rotulo, ...resto] = blocosDe("teo( cd ) de");
    e.commands.setContent(editorDosBlocos([{ ...rotulo, deitada: true } as Bloco, ...resto]));
    expect(desenho(e)).toBe("teo( cd ) de");
    expect(deitadas(e)).toBe("---");
  });
});

it("a referência leva ao item de uma sub-lista, no lugar dele", () => {
  const e = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "lista", sequencia: true, itens: [{ trechos: [{ texto: "um" }] }, { trechos: [{ texto: "dois" }], subitens: [{ trechos: [{ texto: "dentro" }] }, { id: "item-1", trechos: [{ texto: "este" }] }] }] }]) });
  abertos.push(e);
  const alvo = alvosDoEditor(e.state.doc, { modelo: normaDosTeoremas().modelo, tipo: "disciplina", titulo: "" } as unknown as TitulosDoTrabalho).find((a) => a.id === "item-1")!;
  expect(alvo.no.textContent).toBe("este");
  expect(e.state.doc.nodeAt(alvo.pos)).toBe(alvo.no);
});

// R27l: sair do trabalho com o cursor no nome travava o programa. Ao sair, o TipTap tira os desenhos próprios dos blocos (`nodeViews`) com
// o editor ainda vivo; o que a tela escrever num bloco à mão, dali em diante, o editor lê como mudança no texto e desenha de novo.
describe("sair da tela com o cursor em qualquer bloco acaba", () => {
  /** Tira os desenhos como o TipTap e espera o editor ler o HTML. Conta os desenhos refeitos; passando de 50, é o laço, e o editor fecha. */
  async function sair(e: Editor): Promise<number> {
    let vezes = 0;
    e.registerPlugin(new Plugin({ view: () => ({ update: () => void (++vezes > 50 && e.destroy()) }) }));
    vezes = 0;
    e.view.setProps({ nodeViews: {} });
    await new Promise((pronto) => setTimeout(pronto, 20));
    return vezes;
  }

  it.each(["teo:Goldbach( b ) c", "teo( b ) c", "def:N( b ) c", "dem( b ) c", "lem( b L ) c", "H1 c", "T c", "L c"])("%s", async (texto) => {
    const e = abrir(texto);
    if (ehRotulo(e.state.doc.child(0))) e.view.dispatch(irParaONome(e.state, 0)!);
    else cursor(e, 0);
    expect(await sair(e)).toBeLessThan(5);
    expect(desenho(e)).toBe(texto);
  });

  it("e o nome vazio continua mostrando o lugar dele só com o cursor nele", () => {
    const e = abrir("teo( b ) c teo( d )");
    const marcados = () => [...e.view.dom.querySelectorAll(".enunciado")].map((el) => el.hasAttribute("data-no-nome"));
    e.view.dispatch(irParaONome(e.state, 0)!);
    expect(marcados()).toEqual([true, false]);
    e.view.dispatch(irParaONome(e.state, inicioDe(e, 3))!);
    expect(marcados()).toEqual([false, true]);
    cursor(e, 1);
    expect(marcados()).toEqual([false, false]);
  });
});
