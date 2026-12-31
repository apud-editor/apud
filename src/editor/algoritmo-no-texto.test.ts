// @vitest-environment jsdom
// O algoritmo no editor (R27d-2): as teclas, o negrito das palavras, o "senão" que volta, colar, arrastar, as linhas citadas e o desenho.

import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { ehFormula, ehTexto, type Algoritmo, type Bloco, type Trecho } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { buscarBlocos } from "./blocos";
import { algoritmoDoCursor, DICA_DO_ALGORITMO_VAZIO, inserirAlgoritmo, irAoAlgoritmo, linhasDoBloco } from "./algoritmo-no-texto";
import { desenhoDoAlgoritmo } from "./algoritmo-desenho";
import { colarNoEditor } from "./colar";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { despacharComoPasso, desfazer, refazer } from "./historico-unico";
import { deitarOuPorEmPe } from "./pagina-deitada";
import { porEquacao } from "./por-equacao";
import { alvosDaReferencia, filtrarAlvos, grupoDoAlvo, inserirReferenciaCruzada, semOQueSeDigita } from "./referencia-cruzada";
import { TitulosDoTrabalho } from "./titulos";
import { modeloNoIdioma } from "../modelos/idiomas";
import { marcasDoFoco } from "./modo-foco";
import { normaDaProvaDeCodigo } from "../../scripts/prova-de-codigo";
import { linhasDe, METODO_DE_EULER } from "../../scripts/prova-de-algoritmo";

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

const modelo = normaDaProvaDeCodigo("Times New Roman").modelo;
const comFim = normaDaProvaDeCodigo("Times New Roman", [["ilustracoes.algoritmo", "fim dos blocos", "escrito"]]).modelo;

let editor: Editor;
let titulos: TitulosDoTrabalho;
afterEach(() => {
  editor?.destroy();
  document.body.innerHTML = "";
});

const par = (texto = "", resto: object = {}): Bloco => ({ tipo: "paragrafo", trechos: texto ? [{ texto }] : [], ...resto }) as Bloco;
/** Um algoritmo escrito com dois espaços por nível e as palavras já em negrito. */
const alg = (escrito: string, resto: Partial<Algoritmo> = {}, idioma?: string): Algoritmo => ({ tipo: "algoritmo", id: "il-1", linhas: linhasDe(escrito, idioma), titulo: [], fonte: [], ...resto });
const abrir = (blocos: Bloco[] = [par()], comoModelo = modelo) => {
  titulos = new TitulosDoTrabalho();
  titulos.mudar(comoModelo, "tcc");
  editor = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, undefined, titulos),
    content: editorDosBlocos(blocos),
  });
  editor.commands.focus("end");
};
/** Um trabalho com um algoritmo novo, e o cursor na primeira linha dele. */
const novo = (comoModelo = modelo) => {
  abrir([par()], comoModelo);
  despacharComoPasso(editor.view, inserirAlgoritmo(editor.state));
};
const digitar = (texto: string) => {
  for (const letra of texto) {
    const { from, to } = editor.state.selection;
    if (!editor.view.someProp("handleTextInput", (f) => f(editor.view, from, to, letra, () => editor.state.tr.insertText(letra, from, to)))) editor.view.dispatch(editor.state.tr.insertText(letra, from, to));
  }
};
const tecla = (key: string, extra: KeyboardEventInit = {}) => !!editor.view.someProp("handleKeyDown", (f) => f(editor.view, new KeyboardEvent("keydown", { key, ...extra })));
/** Escreve linhas inteiras: um Enter entre uma e outra. */
const escrever = (...linhas: string[]) => linhas.forEach((l, i) => void (i && tecla("Enter"), digitar(l)));
const blocos = () => blocosDoEditor(editor.getJSON() as never);
const tipos = () => blocos().map((b) => b.tipo);
const oAlgoritmo = () => blocos().find((b): b is Algoritmo => b.tipo === "algoritmo")!;
const escrito = (trechos: readonly Trecho[]) =>
  trechos.map((t) => (ehTexto(t) ? (t.marcas?.includes("negrito") ? `*${t.texto}*` : t.texto) : ehFormula(t) ? `$${t.formula}$` : "[]")).join("");
/** As linhas como se veem: dois espaços por nível, e o negrito entre asteriscos. */
const linhas = () => oAlgoritmo().linhas.map((l) => "  ".repeat(l.nivel) + escrito(l.trechos));
const asLinhas = () => {
  let saida: ReturnType<typeof linhasDoBloco> = [];
  editor.state.doc.forEach((no, pos) => void (no.type.name === "algoritmo" && !saida.length && (saida = linhasDoBloco(no, pos))));
  return saida;
};
/** O cursor na linha `i`, na letra `em` (sem ela, no fim); com `ate`, a seleção até outra linha. */
const irPara = (i: number, em?: number, ate?: [number, number]) => {
  const l = asLinhas();
  const lugar = (k: number, letra?: number) => l[k].pos + 1 + (letra ?? l[k].no.content.size);
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, lugar(i, em), ate ? lugar(...ate) : lugar(i, em))));
};
const cursor = () => {
  const a = algoritmoDoCursor(editor.state)!;
  return [a.i, a.de];
};
const transferencia = (dados: Record<string, string>) => ({ getData: (t: string) => dados[t] ?? "", setData() {}, clearData() {}, types: Object.keys(dados), files: [] });
const colarDeVerdade = (dados: Record<string, string>) => {
  const ev = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "clipboardData", { value: transferencia(dados) });
  editor.view.dom.dispatchEvent(ev);
};
const copiar = () => {
  const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
  return { "text/html": dom.innerHTML, "text/plain": text };
};
const desenho = () => {
  let saida: string[] = [];
  editor.state.doc.forEach((no, pos) => {
    if (no.type.name !== "algoritmo") return;
    const m = titulos.modelo!;
    const d = desenhoDoAlgoritmo(no, pos, { idioma: "pt-BR", fim: m === comFim ? "fim" : undefined });
    const l = linhasDoBloco(no, pos);
    saida = d.flatMap((x) => {
      const attrs = (x as unknown as { type: { attrs?: Record<string, string>; toDOM?: () => HTMLElement } }).type;
      if (attrs.toDOM) {
        const e = attrs.toDOM();
        return [`${e.dataset.numero ?? "-"} ${e.textContent}`];
      }
      const i = l.findIndex((y) => y.pos === x.from && x.to === y.pos + y.no.nodeSize);
      return i < 0 ? [] : [`${attrs.attrs!["data-numero"] ?? "-"} ${l[i].no.textContent}`];
    });
  });
  return saida;
};

const soltar = (dados: Record<string, string>, pos: number, daqui: boolean) => {
  const la = editor.view.posAtCoords;
  editor.view.posAtCoords = () => ({ pos, inside: -1 });
  const solto = daqui ? editor.state.selection.content() : (editor.view.someProp("clipboardTextParser") as never);
  const ev = new Event("drop", { cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: transferencia(dados) });
  const tratou = !!editor.view.someProp("handleDrop", (f) => f(editor.view, ev as DragEvent, solto, daqui));
  editor.view.posAtCoords = la;
  return tratou;
};

describe("pôr um algoritmo", () => {
  it("entra no lugar do parágrafo vazio, com o cursor no primeiro passo e o convite nele; um Ctrl+Z tira", () => {
    novo();
    expect(tipos()).toEqual(["algoritmo", "paragrafo"]);
    expect(cursor()).toEqual([0, 0]);
    expect(editor.view.dom.querySelector(".algoritmo-linha")!.getAttribute("data-placeholder")).toBe(DICA_DO_ALGORITMO_VAZIO);
    digitar("x");
    expect(linhas()).toEqual(["x"]);
    desfazer(editor.view);
    desfazer(editor.view);
    expect(tipos()).toEqual(["paragrafo"]);
  });

  it("o convite só aparece na única linha de um algoritmo vazio", () => {
    abrir([alg("a\n")]);
    irPara(0);
    tecla("Enter");
    expect(editor.view.dom.querySelectorAll(".algoritmo-linha.is-empty")).toHaveLength(0);
  });

  it("a “/” acha o algoritmo, e “programa” continua sendo o código", () => {
    expect(buscarBlocos("algoritmo", [])[0].id).toBe("algoritmo");
    expect(buscarBlocos("pseudo", [])[0].id).toBe("algoritmo");
    expect(buscarBlocos("programa", [])[0].id).toBe("codigo");
  });

  it("numa linha, a barra é texto: “//” começa um comentário", () => {
    novo();
    digitar("// nada");
    expect(linhas()).toEqual(["// nada"]);
    expect(editor.view.dom.querySelector(".algoritmo-comentario")!.textContent).toBe("// nada");
  });
});

describe("escrever", () => {
  it("o “Método de Euler” inteiro, só com letras e Enter: os níveis, o negrito e o “senão” vêm sozinhos", () => {
    novo();
    escrever("Entrada: f e h", "Saída: y", "t = 0", "para i = 1 até N faça", "y = y + h", "se y < 0 então", "retorne 0", "senão", "continua // ainda há reagente", "");
    tecla("Enter");
    tecla("Enter");
    digitar("retorne y");
    expect(linhas()).toEqual([
      "*Entrada:* f e h",
      "*Saída:* y",
      "t = 0",
      "*para* i = 1 *até* N *faça*",
      "  y = y + h",
      "  *se* y < 0 *então*",
      "    *retorne* 0",
      "  *senão*",
      "    continua // ainda há reagente",
      "*retorne* y",
    ]);
    expect(desenho()).toEqual(["- Entrada: f e h", "- Saída: y", "1 t = 0", "2 para i = 1 até N faça", "3 y = y + h", "4 se y < 0 então", "5 retorne 0", "6 senão", "7 continua // ainda há reagente", "8 retorne y"]);
  });

  it("num passo vazio, o Enter sai um nível; no de fora, sai do algoritmo e não deixa o passo vazio para trás", () => {
    novo();
    escrever("repita", "");
    expect(linhas()).toEqual(["*repita*", "  "]);
    tecla("Enter");
    expect(linhas()).toEqual(["*repita*", ""]);
    tecla("Enter");
    expect(linhas()).toEqual(["*repita*"]);
    expect(algoritmoDoCursor(editor.state)).toBeNull();
    digitar("depois");
    expect(blocos()[1]).toMatchObject({ tipo: "paragrafo", trechos: [{ texto: "depois" }] });
  });

  it("também num passo vazio do meio, no nível de fora, o Enter sai do algoritmo", () => {
    abrir([alg("a\nb"), par("depois")]);
    irPara(0);
    tecla("Enter");
    tecla("Enter");
    expect(linhas()).toEqual(["a", "b"]);
    expect(algoritmoDoCursor(editor.state)).toBeNull();
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
  });

  it("com uma fórmula da linha selecionada, as teclas continuam as do algoritmo", () => {
    abrir([par("antes"), alg("a\nsome $x$\nb"), par("depois")]);
    const formula = asLinhas()[1].pos + 1 + 5;
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, formula)));
    tecla("ArrowUp", { altKey: true });
    expect(tipos()).toEqual(["paragrafo", "algoritmo", "paragrafo"]);
    expect(linhas()).toEqual(["some $x$", "a", "b"]);
    expect(editor.state.selection).toBeInstanceOf(NodeSelection);
    tecla("ArrowDown", { altKey: true });
    expect(tecla("Tab")).toBe(true);
    expect(linhas()).toEqual(["a", "  some $x$", "b"]);
    tecla("Enter", { ctrlKey: true });
    expect(algoritmoDoCursor(editor.state)).toBeNull();
  });

  it("só abre um bloco a linha que é isso mesmo", () => {
    novo();
    escrever("repita o passo 2", "se chover", "some 1");
    expect(oAlgoritmo().linhas.map((l) => l.nivel)).toEqual([0, 0, 0]);
  });

  it("o Enter no fim de uma linha que já tem outras dentro põe a nova dentro; no começo, a nova fica em cima", () => {
    abrir([alg("se a então\n  b\nc")]);
    irPara(0);
    escrever("", "a1");
    expect(linhas()).toEqual(["*se* a *então*", "  a1", "  b", "c"]);
    irPara(3, 0);
    tecla("Enter");
    expect(linhas()).toEqual(["*se* a *então*", "  a1", "  b", "", "c"]);
    expect(cursor()).toEqual([4, 0]);
  });

  it("o Enter no meio parte a linha, e o Shift+Enter faz o mesmo", () => {
    abrir([alg("  um dois".trimStart())]);
    irPara(0, 3);
    tecla("Enter", { shiftKey: true });
    expect(linhas()).toEqual(["um ", "dois"]);
  });

  it("Ctrl+Enter e Alt+Enter saem do algoritmo de qualquer linha", () => {
    for (const mod of [{ ctrlKey: true }, { altKey: true }]) {
      abrir([alg("a\nb"), par("texto")]);
      irPara(0);
      expect(tecla("Enter", mod)).toBe(true);
      expect(algoritmoDoCursor(editor.state)).toBeNull();
      expect(linhas()).toEqual(["a", "b"]);
      editor.destroy();
    }
  });
});

describe("os níveis", () => {
  it("Tab e Shift+Tab levam junto o que está dentro, e nenhum nível pula", () => {
    abrir([alg("a\nb\n  c\nd")]);
    irPara(1);
    tecla("Tab");
    expect(linhas()).toEqual(["a", "  b", "    c", "d"]);
    tecla("Tab");
    expect(linhas()).toEqual(["a", "  b", "    c", "d"]);
    tecla("Tab", { shiftKey: true });
    expect(linhas()).toEqual(["a", "b", "  c", "d"]);
    irPara(0);
    expect(tecla("Tab")).toBe(true);
    expect(linhas()).toEqual(["a", "b", "  c", "d"]);
  });

  it("com várias linhas selecionadas, vão todas; a que só tem a ponta da seleção fica", () => {
    abrir([alg("a\nb\nc\nd")]);
    irPara(1, 0, [3, 0]);
    tecla("Tab");
    expect(linhas()).toEqual(["a", "  b", "  c", "d"]);
  });

  it("o Backspace no começo sai um nível e, no de fora, junta com a de cima", () => {
    abrir([alg("a\n  b")]);
    irPara(1, 0);
    tecla("Backspace");
    expect(linhas()).toEqual(["a", "b"]);
    tecla("Backspace");
    expect(linhas()).toEqual(["ab"]);
    expect(cursor()).toEqual([0, 1]);
  });

  it("no começo da primeira, o Backspace não sai do lugar; no algoritmo todo vazio, vira uma linha do texto", () => {
    abrir([par("antes"), alg("a")]);
    irPara(0, 0);
    expect(tecla("Backspace")).toBe(true);
    expect(tipos()).toEqual(["paragrafo", "algoritmo", "paragrafo"]);
    editor.destroy();
    novo();
    tecla("Backspace");
    expect(tipos()).toEqual(["paragrafo", "paragrafo"]);
  });

  it("o Delete no fim junta a de baixo, e no fim da última não puxa a fonte", () => {
    abrir([alg("a\nb", { fonte: [{ texto: "Autor" }] })]);
    irPara(0);
    tecla("Delete");
    expect(linhas()).toEqual(["ab"]);
    irPara(0);
    expect(tecla("Delete")).toBe(true);
    expect(oAlgoritmo().fonte).toEqual([{ texto: "Autor" }]);
  });

  it("Alt+↑ e Alt+↓ levam a linha com o que há dentro dela, e nas pontas ela fica", () => {
    abrir([alg("a\nse b então\n  c\nd")]);
    irPara(1);
    tecla("ArrowUp", { altKey: true });
    expect(linhas()).toEqual(["*se* b *então*", "  c", "a", "d"]);
    expect(cursor()[0]).toBe(0);
    expect(tecla("ArrowUp", { altKey: true })).toBe(true);
    expect(tipos()[0]).toBe("algoritmo");
    tecla("ArrowDown", { altKey: true });
    tecla("ArrowDown", { altKey: true });
    expect(linhas()).toEqual(["a", "d", "*se* b *então*", "  c"]);
    tecla("ArrowDown", { altKey: true });
    expect(linhas()).toEqual(["a", "d", "*se* b *então*", "  c"]);
  });

  it("apagar uma seleção que junta linhas não deixa um nível que pula", () => {
    abrir([alg("a\nse b então\n  se c então\n    d")]);
    irPara(0, 1, [2, 0]);
    editor.commands.deleteSelection();
    expect(oAlgoritmo().linhas.map((l) => l.nivel)).toEqual([0, 1]);
  });
});

describe("as palavras em negrito", () => {
  it("esperam a palavra acabar: “se” que vira “sentido” não fica em negrito", () => {
    novo();
    digitar("se");
    expect(linhas()).toEqual(["se"]);
    digitar("ntido ");
    expect(linhas()).toEqual(["sentido "]);
  });

  it("o que se escreve depois de uma palavra é texto comum", () => {
    novo();
    digitar("se x");
    expect(linhas()).toEqual(["*se* x"]);
    digitar(" então");
    tecla("Enter");
    expect(linhas()).toEqual(["*se* x *então*", "  "]);
  });

  it("o Ctrl+Z tira só o negrito, e a palavra fica em paz enquanto se escreve", () => {
    novo();
    digitar("se x");
    // O "x" e o negrito são dois passos.
    desfazer(editor.view);
    expect(linhas()).toEqual(["*se* "]);
    desfazer(editor.view);
    expect(linhas()).toEqual(["se "]);
    digitar("a maré subir");
    expect(linhas()).toEqual(["se a maré subir"]);
    tecla("Enter");
    expect(linhas()).toEqual(["se a maré subir", ""]);
  });

  it("um “se” no meio da frase, “para isso” e “Entrada de dados” não mudam; “Entrada:” sim", () => {
    novo();
    escrever("veja se dá", "para isso, some", "Entrada de dados do usuário", "Entrada: n");
    expect(linhas()).toEqual(["veja se dá", "para isso, some", "Entrada de dados do usuário", "*Entrada:* n"]);
  });

  it("numa linha só, o “então” e o “retorne” depois dele também", () => {
    novo();
    escrever("se y < 0 então retorne 0", "");
    expect(linhas()).toEqual(["*se* y < 0 *então* *retorne* 0", ""]);
  });

  it("o “para” fica em negrito quando a fórmula ao lado dele ganha a atribuição", () => {
    novo();
    digitar("para ");
    porEquacao(editor.view);
    expect(linhas()).toEqual(["para "]);
    const { pos } = asLinhas()[0];
    const daFormula = pos + 1 + 5;
    editor.view.dispatch(editor.state.tr.setNodeAttribute(daFormula, "formula", "i=1"));
    expect(linhas()).toEqual(["*para* $i=1$"]);
  });

  it("a palavra que deixa de ser palavra-chave perde o negrito", () => {
    abrir([alg("se x então")]);
    irPara(0, 2);
    digitar("m");
    expect(linhas()[0]).toMatch(/^sem x/);
  });

  it("e também quando a linha se junta com outra, se parte no meio da palavra ou perde um pedaço dela", () => {
    const depoisDe = (escrito: string, faz: () => void) => {
      abrir([alg(escrito)]);
      faz();
      const fica = linhas();
      editor.destroy();
      return fica;
    };
    expect(depoisDe("aa\nretorne x", () => (irPara(0), tecla("Delete")))).toEqual(["aaretorne x"]);
    expect(depoisDe("aa\nse x então", () => (irPara(1, 0), tecla("Backspace")))).toEqual(["aase x então"]);
    expect(depoisDe("se x então\n  mais", () => (irPara(0, 7, [1, 0]), editor.commands.deleteSelection(), digitar("zz")))).toEqual(["*se* x enzzmais"]);
    expect(depoisDe("se x então", () => (irPara(0, 1), tecla("Enter")))).toEqual(["s", "e x então"]);
    // A palavra que continua no lugar dela fica como está.
    expect(depoisDe("retorne x\naa", () => (irPara(0), tecla("Delete")))).toEqual(["*retorne* xaa"]);
    expect(depoisDe("aa\nretorne x", () => (irPara(0, 0, [0, 2]), colarDeVerdade({ "text/plain": "um\ndois" }), irPara(1), tecla("Delete")))).toEqual(["um", "doisretorne x"]);
    expect(depoisDe("retorne x", () => (irPara(0, 0), colarDeVerdade({ "text/plain": "um\ndois" })))).toEqual(["um", "doisretorne x"]);
    expect(depoisDe("retorne x", () => (irPara(0, 3), colarDeVerdade({ "text/plain": "um\ndois" })))).toEqual(["retum", "doisorne x"]);
  });

  it("no idioma do trabalho; mudar o idioma não mexe no que está escrito", () => {
    novo(modeloNoIdioma(modelo, "en-US"));
    escrever("if x then", "return 0", "else", "se x");
    expect(linhas()).toEqual(["*if* x *then*", "  *return* 0", "*else*", "  se x"]);
    titulos.mudar(modelo, "tcc");
    irPara(3);
    escrever("", "retorne 1");
    expect(linhas()).toEqual(["*if* x *then*", "  *return* 0", "*else*", "  se x", "  *retorne* 1"]);
  });

  it("o negrito que a pessoa põe ou tira à mão fica", () => {
    abrir([alg("se x então")]);
    irPara(0, 0, [0, 2]);
    editor.commands.toggleBold();
    expect(linhas()).toEqual(["se x *então*"]);
    irPara(0);
    digitar(" ");
    expect(linhas()).toEqual(["se x *então* "]);
  });
});

describe("“senão” e “até” voltam ao nível certo", () => {
  it("“senão” vai para a altura do “se”, e o Ctrl+Z devolve", () => {
    abrir([alg("para cada i faça\n  se a então\n    retorne 0")]);
    irPara(2);
    escrever("", "senão");
    expect(oAlgoritmo().linhas[3].nivel).toBe(2);
    digitar(" ");
    expect(linhas()[3]).toBe("  *senão* ");
    desfazer(editor.view);
    expect(linhas()[3]).toBe("    senão ");
    refazer(editor.view);
    expect(linhas()[3]).toBe("  *senão* ");
  });

  it("“até” fecha o “repita”; sem nenhum aberto, nada muda", () => {
    novo();
    escrever("repita", "some 1", "até x > 3", "");
    expect(linhas()).toEqual(["*repita*", "  some 1", "*até* x > 3", ""]);
    editor.destroy();
    abrir([alg("a\n  b")]);
    irPara(1);
    escrever("", "senão ");
    expect(oAlgoritmo().linhas[2].nivel).toBe(1);
  });
});

describe("o “fim” escrito", () => {
  it("aparece na tela com o número dele, no lugar certo, e não entra no texto nem na cópia", () => {
    abrir([alg(METODO_DE_EULER)], comFim);
    expect(desenho()).toEqual(expect.arrayContaining(["9 continua // ainda há reagente", "10 fim", "11 fim", "12 retorne "]));
    expect(editor.view.dom.querySelectorAll(".algoritmo-fim")).toHaveLength(2);
    expect(linhas().join("\n")).not.toContain("fim");
    irPara(0, 0, [asLinhas().length - 1, 2]);
    expect(copiar()["text/plain"]).not.toContain("fim");
  });

  it("quem digita “fim” por hábito escreve uma linha comum", () => {
    novo(comFim);
    escrever("repita", "a", "fim");
    expect(linhas()).toEqual(["*repita*", "  a", "  fim"]);
  });

  it("a opção que muda no modelo redesenha a tela", () => {
    abrir([alg("se a então\n  b")]);
    expect(editor.view.dom.querySelectorAll(".algoritmo-fim")).toHaveLength(0);
    titulos.mudar(comFim, "tcc");
    expect(editor.view.dom.querySelectorAll(".algoritmo-fim")).toHaveLength(1);
  });
});

describe("colar e arrastar", () => {
  it("várias linhas viram passos, com o nível dos espaços do começo e as palavras em negrito", () => {
    abrir([alg("se x então\n  a")]);
    irPara(1);
    escrever("", "");
    colarDeVerdade({ "text/plain": "enquanto y faça\n    some 1\n\n    mostre y\nretorne y\n" });
    expect(linhas()).toEqual(["*se* x *então*", "  a", "  *enquanto* y *faça*", "    some 1", "    mostre y", "  *retorne* y"]);
    expect(cursor()[0]).toBe(5);
    desfazer(editor.view);
    expect(linhas()).toEqual(["*se* x *então*", "  a", "  "]);
  });

  it("no meio de uma linha, a primeira continua a do cursor, e a última leva o resto", () => {
    abrir([alg("antes depois")]);
    irPara(0, 6);
    colarDeVerdade({ "text/plain": "um\ndois " });
    expect(linhas()).toEqual(["antes um", "doisdepois"]);
  });

  it("uma linha só entra na linha", () => {
    abrir([alg("x")]);
    irPara(0);
    colarDeVerdade({ "text/plain": " mais y" });
    expect(linhas()).toEqual(["x mais y"]);
  });

  it("os parágrafos com fórmulas de uma página viram passos com as fórmulas", async () => {
    novo();
    const m = "<math><mi>x</mi><mo>=</mo><mn>1</mn></math>";
    await colarNoEditor(editor, { html: `<p>faz ${m}</p><p>faz ${m} de novo</p>`, texto: "faz x=1\nfaz x=1 de novo", soTexto: false }).pronto;
    expect(linhas()).toEqual(["faz $x=1$", "faz $x=1$ de novo"]);
  });

  it("as linhas copiadas de um algoritmo entram em outro com os níveis delas e, no texto, viram um algoritmo", () => {
    abrir([alg("a\nse b então\n  c // nota\nd"), alg("x", { id: "il-2" }), par()]);
    irPara(1, 0, [2, 9]);
    const dados = copiar();
    editor.commands.focus("end");
    colarDeVerdade(dados);
    expect(tipos()).toEqual(["algoritmo", "algoritmo", "algoritmo", "paragrafo"]);
    const terceiro = blocos()[2] as Algoritmo;
    expect(terceiro.linhas.map((l) => "  ".repeat(l.nivel) + escrito(l.trechos))).toEqual(["*se* b *então*", "  c // nota"]);
    editor.view.dispatch(irAoAlgoritmo(editor.state, editor.state.doc.firstChild!.nodeSize)!);
    tecla("Enter");
    colarDeVerdade(dados);
    expect((blocos()[1] as Algoritmo).linhas.map((l) => "  ".repeat(l.nivel) + escrito(l.trechos))).toEqual(["x", "*se* b *então*", "  c // nota"]);
  });

  it("um algoritmo com título, fonte ou nota não se desfaz dentro de outro: entra depois dele, e nada se perde", () => {
    const comTudo = alg("a\nb", { titulo: [{ texto: "TÍTULO" }], fonte: [{ texto: "FONTE" }], nota: [{ texto: "NOTA" }] });
    abrir([comTudo, alg("x\ny", { id: "il-2" }), par("fim")]);
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 0)));
    const dados = copiar();
    editor.commands.deleteSelection();
    irPara(0);
    colarDeVerdade(dados);
    expect(tipos()).toEqual(["algoritmo", "algoritmo", "paragrafo"]);
    expect(linhas()).toEqual(["x", "y"]);
    expect(blocos()[1]).toMatchObject({ titulo: [{ texto: "TÍTULO" }], fonte: [{ texto: "FONTE" }], nota: [{ texto: "NOTA" }] });
    // Arrastado com o texto em volta, nada sai do lugar.
    abrir([par("um"), comTudo, par("dois"), alg("x", { id: "il-2" })]);
    const onde = (texto: string) => {
      let achado = -1;
      editor.state.doc.descendants((no, pos) => void (no.text === texto && (achado = pos)));
      return achado;
    };
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, onde("dois") + 4)));
    const antes = editor.getJSON();
    expect(soltar({ "text/plain": "um\ndois" }, onde("x") + 1, true)).toBe(true);
    expect(editor.getJSON()).toEqual(antes);
  });

  it("uma tabela copiada do trabalho entra depois do algoritmo, e nada se perde", () => {
    const tabela: Bloco = { tipo: "tabela", linhas: [[[{ texto: "a" }]], [[{ texto: "b" }]]], cabecalho: 1, titulo: [], fonte: [] };
    abrir([alg("um\ndois"), tabela, par()]);
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, editor.state.doc.firstChild!.nodeSize)));
    const dados = copiar();
    irPara(0, 1);
    colarDeVerdade(dados);
    expect(tipos()).toEqual(["algoritmo", "tabela", "tabela", "paragrafo"]);
    expect(linhas()).toEqual(["um", "dois"]);
  });

  it("arrastar parágrafos do texto põe um passo para cada um; com uma tabela no meio, nada sai de onde está", () => {
    abrir([alg("a"), par("um"), par("dois"), { tipo: "tabela", linhas: [[[{ texto: "a" }]]], cabecalho: 0, titulo: [], fonte: [] }, par("três")]);
    const doTexto = (de: number, ate: number) => editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, de, ate)));
    const inicio = editor.state.doc.firstChild!.nodeSize;
    const fimDaA = asLinhas()[0].pos + 2;
    doTexto(inicio + 1, editor.state.doc.content.size - 1);
    const antes = editor.getJSON();
    expect(soltar({ "text/plain": "um\ndois" }, fimDaA, true)).toBe(true);
    expect(editor.getJSON()).toEqual(antes);
    doTexto(inicio + 1, inicio + 5 + 4);
    expect(soltar({ "text/plain": "um\ndois" }, fimDaA, true)).toBe(true);
    expect(linhas()).toEqual(["aum", "dois"]);
  });

  it("um texto de fora com várias linhas cai no passo em que se solta", () => {
    abrir([alg("a")]);
    expect(soltar({ "text/plain": "se x então\n  y" }, asLinhas()[0].pos + 1, false)).toBe(true);
    expect(linhas()).toEqual(["*se* x *então*", "  ya"]);
  });
});

describe("as referências", () => {
  const TRABALHO: Bloco[] = [par("ver "), alg("Entrada: n\nx\nse x então\n  y")];
  const alvos = () => alvosDaReferencia(editor.state.doc, titulos);
  const citar = (busca: string) => {
    const alvo = filtrarAlvos(alvos(), busca)[0];
    editor.view.dispatch(inserirReferenciaCruzada(editor.state, 5, 5, alvo)!);
    return alvo;
  };

  it("o “#” acha o algoritmo e, pelo número, as linhas numeradas dele", () => {
    abrir(TRABALHO);
    expect(filtrarAlvos(alvos(), "").map((a) => [a.texto, grupoDoAlvo(a)])).toEqual([["Algoritmo 1", "Códigos e algoritmos"]]);
    expect(filtrarAlvos(alvos(), "2").map((a) => a.texto)).toEqual(["linha 2 do Algoritmo 1"]);
  });

  it("a referência acompanha a linha quando outra entra antes e quando ela se move; apagada, some o alvo", () => {
    abrir(TRABALHO);
    citar("2");
    const id = oAlgoritmo().linhas[2].id;
    expect(id).toMatch(/^lin-/);
    const texto = () => alvos().find((a) => a.id === id)?.texto;
    irPara(1, 0);
    tecla("Enter");
    expect(texto()).toBe("linha 2 do Algoritmo 1");
    irPara(1);
    digitar("nova");
    expect(texto()).toBe("linha 3 do Algoritmo 1");
    irPara(3, 0);
    tecla("Enter");
    irPara(3);
    digitar("outra");
    expect(texto()).toBe("linha 4 do Algoritmo 1");
    irPara(4);
    tecla("ArrowUp", { altKey: true });
    expect(texto()).toBe("linha 3 do Algoritmo 1");
    tecla("Enter");
    expect(oAlgoritmo().linhas.filter((l) => l.id)).toHaveLength(1);
  });

  it("a cópia das linhas não repete o código; juntar linhas o guarda", () => {
    abrir(TRABALHO);
    citar("2");
    irPara(1, 0, [3, 1]);
    const dados = copiar();
    irPara(3);
    tecla("Enter");
    colarDeVerdade(dados);
    expect(oAlgoritmo().linhas.filter((l) => l.id).map((l) => escrito(l.trechos))).toEqual(["*se* x *então*"]);
    expect(oAlgoritmo().linhas[2].id).toBeTruthy();
    irPara(2, 0);
    tecla("Backspace");
    expect(oAlgoritmo().linhas[1].id).toBeTruthy();
  });

  it("as linhas citadas que se recortam e colam mais abaixo, ou se arrastam, continuam citadas", () => {
    const citado = () => oAlgoritmo().linhas.filter((l) => l.id === "lin-b").map((l) => escrito(l.trechos));
    const TEXTO = "aa\nbb{lin-b}\ncc\ndd";
    const ver: Bloco = { tipo: "paragrafo", trechos: [{ referenciaCruzada: { alvo: "lin-b" } }] };
    // Do começo de uma linha ao começo da outra; e do começo ao fim, que deixa para trás uma linha vazia com o código.
    for (const ate of [[2, 0], [2, 2]] as [number, number][]) {
      abrir([ver, alg(TEXTO)]);
      irPara(1, 0, ate);
      const dados = copiar();
      editor.commands.deleteSelection();
      irPara(asLinhas().length - 1);
      tecla("Enter");
      colarDeVerdade(dados);
      expect(citado(), `até ${ate}`).toEqual(["bb"]);
      editor.destroy();
    }
    abrir([ver, alg(TEXTO)]);
    irPara(1, 0, [2, 2]);
    expect(soltar({ "text/plain": "bb\ncc" }, asLinhas()[3].pos + 3, true)).toBe(true);
    expect(citado()).toHaveLength(1);
    expect(linhas().filter(Boolean)).toEqual(["aa", "ddbb", "cc"]);
    expect(citado()).toEqual(["ddbb"]);
  });

  it("num passo, o “#” não acha a própria linha", () => {
    abrir([alg("xis\nver #xis")]);
    irPara(1);
    const { from } = editor.state.selection;
    expect(filtrarAlvos(semOQueSeDigita(editor.state.doc, alvos(), from, "#xis"), "xis").map((a) => a.texto)).toEqual(["linha 1 do Algoritmo 1"]);
  });
});

describe("o que é da frase e o que é do bloco", () => {
  it("a equação entra na linha, como fórmula, mesmo numa linha vazia", () => {
    novo();
    porEquacao(editor.view);
    expect(tipos()).toEqual(["algoritmo", "paragrafo"]);
    expect(asLinhas()[0].no.firstChild!.type.name).toBe("formula");
  });

  it("dentro de um enunciado e na folha deitada, escrever não trava, e o algoritmo continua no lugar", () => {
    abrir([{ tipo: "enunciado", especie: "teorema", trechos: [] } as Bloco, par("Seja", { noEnunciado: true }), par("", { noEnunciado: true })]);
    despacharComoPasso(editor.view, inserirAlgoritmo(editor.state));
    escrever("se a então", "b", "senão", "c");
    expect(oAlgoritmo()).toMatchObject({ noEnunciado: true });
    expect(linhas()).toEqual(["*se* a *então*", "  b", "*senão*", "  c"]);
    editor.destroy();
    novo();
    const tr = deitarOuPorEmPe(editor.state);
    editor.view.dispatch(tr!);
    escrever("repita", "b");
    expect(linhas()).toEqual(["*repita*", "  b"]);
    expect(JSON.stringify(blocos())).toContain("deitada");
  });

  it("no modo foco, a frase é a linha inteira", () => {
    abrir([alg("um. dois. três")]);
    irPara(0, 2);
    const frase = marcasDoFoco(editor.state).at(-1)!;
    expect(editor.state.doc.textBetween(frase.from, frase.to)).toBe("um. dois. três");
  });
});
