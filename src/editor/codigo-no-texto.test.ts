// @vitest-environment jsdom
// O bloco de código e o trecho de código na frase, no editor (R27d-1): as teclas, as crases, colar, as linhas citadas e o desfazer.

import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { carregarOsDestaques } from "../codigo/destaque";
import type { Bloco, Codigo } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { codigoDoCursor, inicioDoPrograma, inserirCodigo, blocoDeCodigoNovo, irAoPrograma } from "./codigo-no-texto";
import { codigoColado, colarNoEditor, DADOS_DO_VS_CODE } from "./colar";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { despacharComoPasso, desfazer, refazer } from "./historico-unico";
import { mudarIlustracao } from "./ilustracoes";
import { acharNoTexto, fraseDosNoCodigo, substituirTodos } from "./localizar";
import { deitarOuPorEmPe } from "./pagina-deitada";
import { porEquacao } from "./por-equacao";

const medidas = { caixas: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, caixa: Range.prototype.getBoundingClientRect };
beforeAll(() => {
  const r = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 } as DOMRect;
  Range.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Element.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => r;
  return () => {
    Range.prototype.getClientRects = medidas.caixas;
    Element.prototype.getClientRects = medidas.elemento;
    Range.prototype.getBoundingClientRect = medidas.caixa;
  };
});

let editor: Editor;
afterEach(() => {
  editor?.destroy();
  document.body.innerHTML = "";
});

const par = (texto = "", resto: object = {}): Bloco => ({ tipo: "paragrafo", trechos: texto ? [{ texto }] : [], ...resto }) as Bloco;
const cod = (codigo: string, resto: Partial<Codigo> = {}): Codigo => ({ tipo: "codigo", id: "il-1", codigo, titulo: [], fonte: [], ...resto });
const abrir = (blocos: Bloco[] = [par()]) => {
  editor = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  editor.commands.focus("end");
};
const digitar = (texto: string) => {
  for (const letra of texto) {
    const { from, to } = editor.state.selection;
    if (!editor.view.someProp("handleTextInput", (f) => f(editor.view, from, to, letra, () => editor.state.tr.insertText(letra, from, to)))) editor.view.dispatch(editor.state.tr.insertText(letra, from, to));
  }
};
const tecla = (key: string, extra: KeyboardEventInit = {}) => !!editor.view.someProp("handleKeyDown", (f) => f(editor.view, new KeyboardEvent("keydown", { key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, bubbles: true, cancelable: true, ...extra })));
const blocos = () => blocosDoEditor(editor.getJSON() as never);
const oCodigo = () => blocos().find((b): b is Codigo => b.tipo === "codigo")!;
const tipos = () => blocos().map((b) => b.tipo);
/** Põe a seleção dentro do primeiro programa. */
const irPara = (de: number, ate = de) => {
  let inicio = -1;
  editor.state.doc.forEach((no, pos) => void (no.type.name === "blocoDeCodigo" && inicio < 0 && (inicio = inicioDoPrograma(no, pos))));
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, inicio + de, inicio + ate)));
};
const colar = (texto: string, o: { html?: string; mode?: string; soTexto?: boolean } = {}) =>
  colarNoEditor(editor, { html: o.html ?? "", texto, soTexto: !!o.soTexto, ...(o.mode ? { doVsCode: JSON.stringify({ version: 1, mode: o.mode }) } : {}) });
const colarDeVerdade = (dados: Record<string, string>) => {
  const ev = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "clipboardData", { value: { getData: (t: string) => dados[t] ?? "", types: Object.keys(dados), files: [] } });
  editor.view.dom.dispatchEvent(ev);
};
/** O que a cópia da seleção de agora leva. */
const copiar = () => {
  const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
  return { "text/html": dom.innerHTML, "text/plain": text };
};

const PROGRAMA = "def f(x):\n    if x:\n        return 1\n\n    return 0";

describe("pôr um código", () => {
  it.each(["```", "````"])("%s num parágrafo vazio vira um código, com o cursor no programa", (crases) => {
    abrir();
    digitar(crases);
    expect(tipos()).toEqual(["codigo", "paragrafo"]);
    digitar("x = 1");
    expect(oCodigo()).toMatchObject({ codigo: "x = 1" });
  });

  it("no teclado brasileiro, a quarta crase, que vem na mesma tecla da terceira, não cai no programa; as de outra tecla, sim", () => {
    abrir();
    tecla("Dead");
    digitar("``");
    tecla("Dead");
    digitar("``");
    expect(oCodigo().codigo).toBe("");
    tecla("Dead");
    digitar("``");
    expect(oCodigo().codigo).toBe("``");
    editor.destroy();
    abrir();
    for (let k = 0; k < 4; k++) (tecla("`"), digitar("`"));
    expect(oCodigo().codigo).toBe("`");
  });

  it("no meio de um texto, as três crases são só texto", () => {
    abrir([par("Assim: ")]);
    digitar("```");
    expect(tipos()).toEqual(["paragrafo"]);
  });

  it("pelo menu, entra depois do bloco do cursor ou no lugar do parágrafo vazio, e um Ctrl+Z tira tudo", () => {
    abrir([par("Antes"), par("Depois")]);
    editor.commands.setTextSelection(3);
    despacharComoPasso(editor.view, inserirCodigo(editor.state, blocoDeCodigoNovo()));
    expect(tipos()).toEqual(["paragrafo", "codigo", "paragrafo"]);
    expect(codigoDoCursor(editor.state)?.codigo).toBe("");
    desfazer(editor.view);
    expect(tipos()).toEqual(["paragrafo", "paragrafo"]);
  });
});

describe("as teclas dentro do programa", () => {
  it("o Enter guarda o recuo, e o Shift+Enter é igual", () => {
    abrir([cod("def f():\n    x = 1")]);
    irPara(18);
    tecla("Enter");
    digitar("y");
    tecla("Enter", { shiftKey: true });
    digitar("z");
    expect(oCodigo().codigo).toBe("def f():\n    x = 1\n    y\n    z");
    expect(tipos()[1]).not.toBe("codigo");
  });

  it("o Tab vai até a parada seguinte, com o recuo que o programa já usa", () => {
    abrir([cod("ab")]);
    irPara(2);
    tecla("Tab");
    expect(oCodigo().codigo).toBe("ab  ");
    editor.destroy();
    abrir([cod("if x\n  y\n")]);
    irPara(9);
    tecla("Tab");
    expect(oCodigo().codigo).toBe("if x\n  y\n  ");
    editor.destroy();
    abrir([cod("if x\n\ty\n")]);
    irPara(8);
    tecla("Tab");
    expect(oCodigo().codigo).toBe("if x\n\ty\n\t");
  });

  it("com várias linhas selecionadas, o Tab as recua e o Shift+Tab as volta, sem trocar o texto", () => {
    abrir([cod(PROGRAMA)]);
    irPara(3, 25);
    tecla("Tab");
    expect(oCodigo().codigo).toBe("    def f(x):\n        if x:\n            return 1\n\n    return 0");
    tecla("Tab", { shiftKey: true });
    expect(oCodigo().codigo).toBe(PROGRAMA);
    tecla("Tab", { shiftKey: true });
    expect(oCodigo().codigo).toBe("def f(x):\nif x:\n    return 1\n\n    return 0");
  });

  it.each([{ ctrlKey: true }, { altKey: true }])("Ctrl+Enter e Alt+Enter saem para o parágrafo seguinte (%o)", (mais) => {
    abrir([cod("x")]);
    irPara(1);
    tecla("Enter", mais);
    digitar("Fora");
    expect(blocos()).toMatchObject([{ codigo: "x" }, { tipo: "paragrafo", trechos: [{ texto: "Fora" }] }]);
  });

  it("“@”, “#”, “/”, aspas, hífens e crases são só texto", () => {
    abrir([cod("")]);
    irPara(0);
    const escrito = "@a #b /c \"d\" -- ... `e` - f 1. g (Silva, 2019)";
    digitar(escrito);
    expect(oCodigo().codigo).toBe(escrito);
  });

  it("Ctrl+B, Ctrl+E e a equação não mexem no programa", () => {
    abrir([cod("abc", { linguagem: "c" })]);
    irPara(0, 3);
    tecla("b", { ctrlKey: true });
    tecla("e", { ctrlKey: true });
    expect(oCodigo().codigo).toBe("abc");
    porEquacao(editor.view);
    expect(tipos().slice(0, 2)).toEqual(["codigo", "equacao"]);
    expect(oCodigo().codigo).toBe("abc");
  });

  it("o Backspace no começo não junta com o título; num código sem nada, volta a ser uma linha", () => {
    abrir([cod("abc", { titulo: [{ texto: "T" }] })]);
    irPara(0);
    expect(tecla("Backspace")).toBe(true);
    expect(oCodigo()).toMatchObject({ codigo: "abc", titulo: [{ texto: "T" }] });
    irPara(3);
    expect(tecla("Delete")).toBe(true);
    expect(oCodigo().codigo).toBe("abc");
    editor.destroy();
    abrir([cod(""), par("x")]);
    irPara(0);
    tecla("Backspace");
    expect(tipos()).toEqual(["paragrafo", "paragrafo"]);
  });

  it("o Tab no título vai para o programa", () => {
    abrir([cod("abc")]);
    editor.commands.setTextSelection(2);
    expect(editor.state.selection.$from.parent.type.name).toBe("tituloDaIlustracao");
    tecla("Tab");
    expect(codigoDoCursor(editor.state)?.de).toBe(0);
  });
});

describe("colar", () => {
  it("do VS Code num parágrafo vazio: um código com a linguagem", () => {
    abrir();
    colarDeVerdade({ "text/html": "<div>def f(x):</div>", "text/plain": `${PROGRAMA}\n`.replace(/\n/g, "\r\n"), [DADOS_DO_VS_CODE]: JSON.stringify({ version: 1, isFromEmptySelection: false, mode: "python" }) });
    expect(oCodigo()).toMatchObject({ codigo: PROGRAMA, linguagem: "python" });
    desfazer(editor.view);
    expect(tipos()).toEqual(["paragrafo"]);
  });

  it("no meio de um parágrafo: várias linhas o dividem, e uma linha entra na frase com a letra de código", () => {
    abrir([par("Antes depois")]);
    editor.commands.setTextSelection(7);
    colar(PROGRAMA, { mode: "python" });
    expect(tipos()).toEqual(["paragrafo", "codigo", "paragrafo"]);
    editor.destroy();
    abrir([par("Use  sempre")]);
    editor.commands.setTextSelection(5);
    colar("SELECT *", { mode: "sql" });
    expect(blocos()).toEqual([par("", { trechos: [{ texto: "Use " }, { texto: "SELECT *", marcas: ["codigo"] }, { texto: " sempre" }] })]);
  });

  it("um texto corrido copiado do VS Code entra como texto", () => {
    expect(codigoColado({ html: "", texto: "Olá\nmundo", doVsCode: '{"mode":"plaintext"}' })).toBeNull();
    expect(codigoColado({ html: "", texto: "Olá\nmundo", doVsCode: '{"mode":"markdown"}' })).toBeNull();
    expect(codigoColado({ html: "", texto: "x", doVsCode: "{estragado" })).toBeNull();
  });

  it("pelo menu, sem o dado do VS Code, o jeito do HTML dele diz que é código", () => {
    const html = `<meta charset='utf-8'><div style="color: #d4d4d4;background-color: #1e1e1e;font-family: Consolas, 'Courier New', monospace;font-weight: normal;font-size: 14px;line-height: 19px;white-space: pre;"><div><span>a</span></div></div>`;
    expect(codigoColado({ html, texto: "a\n  b" })).toEqual({ codigo: "a\n  b" });
    expect(codigoColado({ html: "<p>a</p>", texto: "a" })).toBeNull();
  });

  it("dentro de um programa entra só o texto, com as linhas em branco, venha de onde vier", () => {
    abrir([cod("ab", { linguagem: "python" })]);
    irPara(1);
    colar("x\r\n\r\n\ty  z\n", { html: "<p><b>x</b></p><p>y</p>" });
    expect(oCodigo().codigo).toBe("ax\n\n\ty  z\nb");
    irPara(0, 1);
    colar("1\n2", { mode: "c" });
    expect(oCodigo()).toMatchObject({ codigo: "1\n2x\n\n\ty  z\nb", linguagem: "python" });
    expect(tipos().filter((t) => t === "codigo")).toHaveLength(1);
  });

  it("numa lista, o código entra depois dela", () => {
    abrir([{ tipo: "lista", numerada: false, sequencia: false, itens: [{ trechos: [{ texto: "um" }] }] } as unknown as Bloco]);
    colar(PROGRAMA, { mode: "python" });
    expect(tipos().slice(0, 2)).toEqual(["lista", "codigo"]);
  });

  it("um pedaço copiado do programa: várias linhas viram outro código, e uma linha entra na frase", () => {
    abrir([cod(PROGRAMA, { linguagem: "python", titulo: [{ texto: "T" }] }), par("aqui: ")]);
    irPara(10, 30);
    const linhas = copiar();
    irPara(17, 18);
    const letra = copiar();
    editor.commands.focus("end");
    colarDeVerdade(letra);
    expect(blocos()[1]).toEqual(par("", { trechos: [{ texto: "aqui: " }, { texto: PROGRAMA.slice(17, 18), marcas: ["codigo"] }] }));
    editor.commands.focus("end");
    colarDeVerdade(linhas);
    expect(blocos()[2]).toMatchObject({ tipo: "codigo", codigo: PROGRAMA.slice(10, 30), linguagem: "python", titulo: [] });
    expect(linhas["text/plain"]).toBe(PROGRAMA.slice(10, 30));
  });

  it("o código inteiro, copiado e colado, vai com o título, os espaços e as linhas em branco", () => {
    const inteiro = cod("\ta  b\n\n<b>&amp;</b>\n", { linguagem: "c", numerarLinhas: true, titulo: [{ texto: "T" }] });
    abrir([inteiro, par()]);
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 0)));
    const dados = copiar();
    editor.commands.focus("end");
    colarDeVerdade(dados);
    const codigos = blocos().filter((b): b is Codigo => b.tipo === "codigo");
    expect(codigos).toHaveLength(2);
    expect({ ...codigos[1], id: "" }).toEqual({ ...codigos[0], id: "" });
    expect(codigos[1].id).not.toBe(codigos[0].id);
  });

  it("o programa que começa ou acaba em linhas em branco vai inteiro na cópia, com a linha citada no lugar", () => {
    for (const programa of ["\nabc\n  d", "\n\n  a\n\n", "a\n\nb\n"]) {
      const linhasCitadas = [{ id: "lin-1", linha: 1 }, { id: "lin-2", linha: 2 }];
      abrir([par("A"), cod(programa, { linguagem: "python", numerarLinhas: true, linhasCitadas }), par("B")]);
      editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 3)));
      const copia = copiar();
      editor.destroy();
      abrir([{ tipo: "paragrafo", trechos: linhasCitadas.map((l) => ({ referenciaCruzada: { alvo: l.id } })) }, par()]);
      colarDeVerdade(copia);
      expect(oCodigo()).toMatchObject({ codigo: programa, linhasCitadas });
      editor.destroy();
    }
    abrir();
  });

  it("em cima de um texto selecionado, num item de lista ou numa citação longa, o código toma o lugar dele", () => {
    for (const bloco of [{ tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "Um texto velho" }] }] }, { tipo: "citacaoLonga", paragrafos: [[{ texto: "Um texto velho" }]] }] as Bloco[]) {
      abrir([bloco, par("Fim")]);
      let onde = 0;
      editor.state.doc.descendants((no, pos) => void (no.isText && no.text!.includes("velho") && (onde = pos)));
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, onde + 8, onde + 14)));
      colar("a = 1\nb = 2", { mode: "python" });
      expect(oCodigo().codigo).toBe("a = 1\nb = 2");
      expect(JSON.stringify(blocos()[0])).toContain("Um texto");
      expect(JSON.stringify(blocos())).not.toContain("velho");
      expect(blocos()[blocos().length - 1]).toMatchObject(par("Fim"));
      editor.destroy();
    }
    abrir();
  });

  it("arrastar um texto para dentro do programa leva as letras; com uma citação, uma nota ou uma fórmula no meio, nada se mexe", () => {
    const soltar = (de: number, ate: number) => {
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, de, ate)));
      let inicio = 0;
      editor.state.doc.forEach((no, pos) => void (no.type.name === "blocoDeCodigo" && (inicio = inicioDoPrograma(no, pos))));
      editor.view.posAtCoords = () => ({ pos: inicio + 1, inside: -1 });
      const evento = Object.assign(new Event("drop"), { clientX: 0, clientY: 0, dataTransfer: { files: [], getData: () => copiar()["text/plain"] } });
      return editor.view.someProp("handleDrop", (f) => f(editor.view, evento as unknown as DragEvent, editor.state.selection.content(), true));
    };
    abrir([par("Leva isto"), cod("ab"), par()]);
    expect(soltar(6, 10)).toBe(true);
    expect([blocos()[0], oCodigo().codigo]).toEqual([par("Leva "), "aistob"]);
    editor.destroy();
    for (const dentro of [{ formula: "x^2" }, { nota: { trechos: [{ texto: "N" }] } }, { citacao: { itens: [{ referencia: "r1" }] } }]) {
      abrir([{ tipo: "paragrafo", trechos: [{ texto: "Antes " }, dentro, { texto: " depois" }] } as Bloco, cod("ab"), par()]);
      const antes = blocos();
      expect(soltar(2, editor.state.doc.firstChild!.nodeSize - 3)).toBe(true);
      expect(blocos()).toEqual(antes);
      editor.destroy();
    }
    abrir();
  });

  it("apagar do meio de um parágrafo até o meio do programa: as linhas que sobram viram as do parágrafo", () => {
    abrir([par("Texto"), cod("x = 1\ny = 2\nz"), par("Fim")]);
    let inicio = 0;
    editor.state.doc.forEach((no, pos) => void (no.type.name === "blocoDeCodigo" && (inicio = inicioDoPrograma(no, pos))));
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4, inicio + 3)));
    if (!tecla("Backspace")) editor.commands.deleteSelection();
    const [primeiro] = blocos();
    editor.state.doc.descendants((no, _pos, pai) => void (no.isText && !pai!.type.spec.code && expect(no.text).not.toContain("\n")));
    expect(JSON.stringify(primeiro)).toContain("Tex");
    expect(JSON.stringify(blocos())).toContain("y = 2");
  });

  it("um programa colado num título de figura vira uma linha", () => {
    abrir([cod("x"), par("a")]);
    editor.commands.setTextSelection(2);
    colar("a\n  b", { mode: "python" });
    expect(oCodigo().titulo).toEqual([{ texto: "a b" }]);
  });
});

describe("as linhas citadas", () => {
  // A linha se guarda contada do zero: esta é a terceira.
  const citado = () => oCodigo().linhasCitadas;
  const inicial = [{ id: "lin-a", linha: 2 }];
  it("acompanham o texto: uma linha a mais antes, o Enter no começo dela, e o apagar", () => {
    abrir([cod("a\nb\nc\nd", { numerarLinhas: true, linhasCitadas: inicial })]);
    irPara(0);
    tecla("Enter");
    expect(citado()).toEqual([{ id: "lin-a", linha: 3 }]);
    desfazer(editor.view);
    expect(citado()).toEqual(inicial);
    refazer(editor.view);
    expect(citado()).toEqual([{ id: "lin-a", linha: 3 }]);
  });

  it("a linha apagada deixa de ser citada, e o Ctrl+Z a traz de volta", () => {
    abrir([cod("a\nb\nc\nd", { numerarLinhas: true, linhasCitadas: inicial })]);
    irPara(3, 5);
    editor.view.dispatch(editor.state.tr.deleteSelection());
    expect(oCodigo().codigo).toBe("a\nb\nd");
    expect(citado()).toBeUndefined();
    desfazer(editor.view);
    expect(oCodigo().codigo).toBe("a\nb\nc\nd");
    expect(citado()).toEqual(inicial);
  });

  it("mudar o título ou a linguagem não as tira", () => {
    abrir([par("x"), cod("a\nb\nc", { numerarLinhas: true, linhasCitadas: inicial })]);
    editor.commands.setTextSelection(1);
    digitar("yy");
    let pos = 0;
    editor.state.doc.forEach((n, p) => void (n.type.name === "blocoDeCodigo" && (pos = p)));
    editor.view.dispatch(mudarIlustracao(editor.state, pos, { linguagem: "python" })!);
    expect(oCodigo()).toMatchObject({ linguagem: "python", linhasCitadas: inicial });
  });
});

describe("o desfazer", () => {
  it("escrever no programa não faz um passo por letra; a linguagem é um passo", () => {
    abrir([cod("")]);
    irPara(0);
    digitar("print(1)");
    despacharComoPasso(editor.view, mudarIlustracao(editor.state, 0, { linguagem: "python" })!);
    desfazer(editor.view);
    expect(oCodigo()).toMatchObject({ codigo: "print(1)" });
    expect(oCodigo().linguagem).toBeUndefined();
    desfazer(editor.view);
    expect(oCodigo().codigo).toBe("");
  });
});

describe("o destaque e os números", () => {
  it("só desenham: as palavras com a classe, um número por linha, e nada disso no texto", async () => {
    await carregarOsDestaques();
    abrir([cod(PROGRAMA, { linguagem: "python", numerarLinhas: true })]);
    const pre = editor.view.dom.querySelector("pre")!;
    expect([...pre.querySelectorAll(".cod-palavra")].map((e) => e.textContent)).toEqual(expect.arrayContaining(["def", "if", "return"]));
    expect(pre.querySelectorAll(".codigo-numero")).toHaveLength(5);
    expect(pre.textContent).toBe(PROGRAMA);
    expect(pre.getAttribute("spellcheck")).toBe("false");
    irPara(PROGRAMA.length);
    tecla("Enter");
    digitar("while");
    expect(pre.querySelectorAll(".codigo-numero")).toHaveLength(6);
    expect([...pre.querySelectorAll(".cod-palavra")].at(-1)?.textContent).toBe("while");
  });
});

describe("um código de milhares de linhas, com as linhas numeradas", () => {
  it("escrever numa linha não refaz o desenho de todas; uma linha nova ganha o número na hora", async () => {
    await carregarOsDestaques();
    abrir([cod(Array.from({ length: 1500 }, (_, i) => `    x${i} = [${i}, "a"]  # nota`).join("\n"), { linguagem: "python", numerarLinhas: true })]);
    const numeros = () => editor.view.dom.querySelectorAll(".codigo-numero").length;
    irPara(10);
    const criar = vi.spyOn(DecorationSet, "create");
    for (const letra of "abc") digitar(letra);
    // O plugin do código não montou nada de novo: os desenhos só andaram com o texto.
    expect(criar.mock.calls.filter(([, d]) => d.length > 1000)).toHaveLength(0);
    expect(numeros()).toBe(1500);
    tecla("Enter");
    expect(numeros()).toBe(1501);
    criar.mockRestore();
  });
});

describe("com um enunciado e com a página deitada", () => {
  it("o código dentro de um teorema continua dele, e a folha se vira com ele, sem travar", () => {
    abrir([{ tipo: "enunciado", id: "en-1", especie: "teorema", trechos: [] } as unknown as Bloco, par("Seja", { noEnunciado: true }), par("", { noEnunciado: true }), par("Fim")]);
    const pos = editor.state.doc.child(0).nodeSize + editor.state.doc.child(1).nodeSize + 1;
    editor.commands.setTextSelection(pos);
    digitar("```");
    digitar("x");
    expect(oCodigo()).toMatchObject({ codigo: "x", noEnunciado: true });
    tecla("Enter", { ctrlKey: true });
    irPara(1);
    editor.view.dispatch(deitarOuPorEmPe(editor.state)!);
    tecla("Enter");
    digitar("y");
    expect(oCodigo()).toMatchObject({ codigo: "x\ny", noEnunciado: true });
    expect(irAoPrograma(editor.state, 0)).toBeNull();
  });
});

describe("o código na frase", () => {
  it("fechar a crase liga a marca; “@”, “#” e as aspas ficam como foram escritas dentro dela", () => {
    abrir([par("Use ")]);
    digitar("`a \"b\"` e `c`");
    expect(blocos()).toEqual([par("", { trechos: [{ texto: "Use " }, { texto: 'a "b"', marcas: ["codigo"] }, { texto: " e " }, { texto: "c", marcas: ["codigo"] }] })]);
    digitar(" fora");
    expect(editor.getText()).toContain("c fora");
    expect(blocos()[0]).toMatchObject({ trechos: [{}, {}, {}, {}, { texto: " fora" }] });
  });

  it("no teclado brasileiro a crase chega junto com a letra seguinte, ou duas de uma vez; o que está em volta fica (R27d-1)", () => {
    const deUmaVez = (...pedacos: string[]) => {
      abrir([par("")]);
      for (const texto of pedacos) {
        const { from, to } = editor.state.selection;
        if (!editor.view.someProp("handleTextInput", (f) => f(editor.view, from, to, texto, () => editor.state.tr.insertText(texto, from, to)))) editor.view.dispatch(editor.state.tr.insertText(texto, from, to));
      }
      const [b] = blocos();
      return b.tipo === "paragrafo" ? b.trechos.map((t) => ("texto" in t ? (t.marcas?.includes("codigo") ? `[${t.texto}]` : t.texto) : "?")).join("|") : b.tipo;
    };
    expect(deUmaVez("(", "`x", "y", "`.", "a")).toBe("(|[xy]|.a");
    expect(deUmaVez("(", "`", "x", "`", ")")).toBe("(|[x]|)");
    expect(deUmaVez("``", "x", "``", " fim")).toBe("[x]| fim");
    expect(deUmaVez("`x", "``", " fim")).toBe("[x]| fim");
    expect(deUmaVez("`", "`", "x", "`", "`", "!")).toBe("[x]|!");
    expect(deUmaVez("`` ", "x", "`")).toBe("`` x`");
    // O que se desfez continua como a pessoa quis.
    abrir([par("`x`")]);
    digitar(".");
    expect(blocos()[0]).toEqual(par("`x`."));
    expect(deUmaVez("``", "``")).toBe("codigo");
  });

  it("Ctrl+E liga e desliga, e junta com o negrito", () => {
    abrir([par("palavra")]);
    editor.commands.setTextSelection({ from: 1, to: 8 });
    editor.commands.toggleBold();
    tecla("e", { ctrlKey: true });
    expect(blocos()[0]).toMatchObject({ trechos: [{ texto: "palavra", marcas: ["negrito", "codigo"] }] });
    tecla("e", { ctrlKey: true });
    expect(blocos()[0]).toMatchObject({ trechos: [{ texto: "palavra", marcas: ["negrito"] }] });
  });
});

describe("Localizar e substituir", () => {
  const opcoes = { diferenciar: false, ignorarAcentos: false };
  it("acha no programa e no trecho, e diz quantas trocas são em código", () => {
    abrir([par("casa"), cod("casa = 1\ncasa"), par("", { trechos: [{ texto: "casa", marcas: ["codigo"] }] })]);
    const achados = acharNoTexto(editor.state.doc, "casa", opcoes);
    expect(achados.map((a) => !!a.noCodigo)).toEqual([false, true, true, true]);
    expect(fraseDosNoCodigo(achados)).toBe("3 em código também mudam");
    expect(fraseDosNoCodigo(achados.slice(0, 2))).toBe("1 em código também muda");
    expect(fraseDosNoCodigo(achados.slice(0, 1))).toBe("");
    editor.view.dispatch(substituirTodos(editor.state, "casa", opcoes, "lar")!.tr!);
    expect(oCodigo().codigo).toBe("lar = 1\nlar");
  });
});
