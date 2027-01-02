// @vitest-environment jsdom
// A figura com partes no editor (R26b): acrescentar, trocar, apagar e mudar a ordem das imagens; o que não pode levar uma
// imagem embora; copiar e colar; e a referência a uma parte.

import { Editor } from "@tiptap/core";
import { redo, undo } from "@tiptap/pm/history";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Bloco, Figura, FiguraComPartes, Imagem, Trecho } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos, NO_DA_PAGINA_EM_BRANCO } from "../documento/tiptap";
import { aplicarAjustes } from "../modelos/ajustes";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { inserirCitacao } from "./citar";
import { colarPeloMenu } from "./colar";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud, inserirQuebra } from "./extensoes";
import { ilustracaoDoCursor, inserirFigurasNoPonto, mudarIlustracao } from "./ilustracoes";
import { ImagensNoEditor } from "./imagens";
import { ControleDaNota, inserirNota, notaNaTransacao } from "./notas";
import { ordemDaSoltura } from "./parte-da-figura-na-tela";
import { acrescentarImagens, apagarParte, arrumarPartes, imagensQueCabem, moverParte, parteDoCursor, partesDaFigura, parteSelecionada, trocarImagemDaParte } from "./partes-da-figura";
import { ReferenciasCruzadasNoTexto } from "./partes";
import { alvosDaReferencia, filtrarAlvos, inserirReferenciaCruzada } from "./referencia-cruzada";
import { inserirEpigrafe } from "./epigrafe";
import { TitulosDoTrabalho } from "./titulos";

const abertos: Editor[] = [];
afterEach(() => abertos.splice(0).forEach((e) => e.destroy()));

const t = (texto: string): Trecho[] => [{ texto }];
const texto = (s: string): Bloco => ({ tipo: "paragrafo", trechos: s ? t(s) : [] });
const imagem = (id: string): Imagem => ({ id, formato: "png", dados: "iVBORw0KGgo=", nome: `${id}.png` });
const comum = (dados: Partial<Figura> = {}): Bloco => ({ tipo: "figura", imagem: "a", titulo: t("O acolhimento"), fonte: t("A pesquisa"), ...dados }) as Bloco;
const comPartes = (partes: FiguraComPartes["partes"], dados: Partial<Figura> = {}): Bloco => ({ tipo: "figura", partes, porLinha: 2, titulo: t("O acolhimento"), fonte: t("A pesquisa"), ...dados }) as Bloco;
const TRES = [
  { id: "il-a", imagem: "a", legenda: t("Fluxo") },
  { id: "il-b", imagem: "b", legenda: t("Atendimentos") },
  { imagem: "c" },
];

function trabalho(blocos: Bloco[], imagens: Imagem[] = ["a", "b", "c", "d"].map(imagem), ajustes: Record<string, string> = {}) {
  const titulos = new TitulosDoTrabalho();
  titulos.mudar(aplicarAjustes(carregarModelo("abnt.txt"), ajustes).modelo!, "tcc");
  const controles = { imagens: new ImagensNoEditor(() => imagens, (i) => void imagens.push(i)), nota: new ControleDaNota() };
  const referencias = new ReferenciasCruzadasNoTexto();
  const controle = new ControleDaBarra();
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: extensoesDoApud(controle, undefined, new AparenciaDaNorma(), new CitacoesNoTexto(() => new Map() as never, () => ({}), () => []), new ControleDaJanela(), controles, undefined, titulos, referencias),
    content: editorDosBlocos(blocos),
  });
  document.body.append(editor.view.dom.parentElement ?? editor.view.dom);
  abertos.push(editor);
  const posDaFigura = () => {
    let achada = -1;
    editor.state.doc.forEach((no, pos) => void (no.type.name === "figura" && achada < 0 && (achada = pos)));
    return achada;
  };
  const partes = () => partesDaFigura(editor.state.doc.nodeAt(posDaFigura())!, posDaFigura());
  return {
    editor,
    controle,
    titulos,
    imagens,
    posDaFigura,
    partes,
    blocos: () => blocosDoEditor(editor.getJSON()).filter((b) => b.tipo !== "paragrafo" || b.trechos.length),
    figura: () => blocosDoEditor(editor.getJSON()).find((b): b is Figura => b.tipo === "figura")!,
    fazer: (tr: Parameters<typeof editor.view.dispatch>[0] | null) => {
      expect(tr).not.toBeNull();
      editor.view.dispatch(tr!);
    },
    selecionar: (i: number) => editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, partes()[i].pos))),
    /** O cursor (ou um trecho) nas legendas: a parte e a letra dela. */
    marcar: (i: number, de: number, j = i, ate = de) => editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, partes()[i].pos + 1 + de, partes()[j].pos + 1 + ate))),
    tecla: (key: string, mais: KeyboardEventInit = {}) => {
      const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...mais });
      return !!editor.view.someProp("handleKeyDown", (f) => f(editor.view, ev));
    },
    escrever: (s: string) => {
      const { from, to } = editor.state.selection;
      if (!editor.view.someProp("handleTextInput", (f) => f(editor.view, from, to, s, () => editor.state.tr.insertText(s)))) editor.view.dispatch(editor.state.tr.insertText(s, from, to));
    },
    copiar: () => {
      const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
      return { html: dom.innerHTML, texto: text };
    },
    desfazer: () => undo(editor.state, editor.view.dispatch),
    letras: () => Array.from(editor.view.dom.querySelectorAll(".letra-da-parte")).map((e) => e.textContent!.trim()),
    referencias: () => Array.from(editor.view.dom.querySelectorAll(".referencia-cruzada")).map((e) => e.textContent),
  };
}
type T = ReturnType<typeof trabalho>;
const imagensDe = (w: T) => (w.figura().partes ?? []).map((p) => p.imagem);

describe("acrescentar imagens", () => {
  it("a figura comum vira figura com partes: a imagem dela é a (a), duas por linha, em 100%, e o cursor vai para a legenda nova", () => {
    const w = trabalho([comum({ id: "il-f", largura: 50 })]);
    w.fazer(acrescentarImagens(w.editor.state, w.posDaFigura(), ["b", "c"]));
    expect(w.figura()).toEqual({ tipo: "figura", id: "il-f", partes: [{ imagem: "a" }, { imagem: "b" }, { imagem: "c" }], porLinha: 2, titulo: t("O acolhimento"), fonte: t("A pesquisa") });
    expect(parteDoCursor(w.editor.state)?.indice).toBe(1);
    expect(w.letras()).toEqual(["(a)", "(b)", "(c)"]);
    w.desfazer();
    expect(w.figura()).toMatchObject({ imagem: "a", largura: 50 });
  });

  it("as novas entram no fim; o que passa de 12 fica de fora", () => {
    const w = trabalho([comPartes(TRES)]);
    expect(imagensQueCabem(w.editor.state.doc.nodeAt(w.posDaFigura())!)).toBe(9);
    w.fazer(acrescentarImagens(w.editor.state, w.posDaFigura(), Array.from({ length: 11 }, () => "d")));
    expect(imagensDe(w)).toEqual(["a", "b", "c", ...Array.from({ length: 9 }, () => "d")]);
    expect(acrescentarImagens(w.editor.state, w.posDaFigura(), ["a"])).toBeNull();
  });

  it("a figura que ainda não tem imagem recebe a primeira, e continua comum", () => {
    const w = trabalho([comum()]);
    w.fazer(mudarIlustracao(w.editor.state, w.posDaFigura(), { imagem: "" }));
    w.fazer(acrescentarImagens(w.editor.state, w.posDaFigura(), ["b"]));
    expect(w.figura()).toMatchObject({ imagem: "b" });
  });

  it("fora de uma figura, cada arquivo solto vira uma figura nova ali", () => {
    const w = trabalho([texto("Um."), texto("Dois.")]);
    w.fazer(inserirFigurasNoPonto(w.editor.state, 2, ["a", "b"]));
    expect(w.blocos().map((b) => (b.tipo === "figura" ? b.imagem : b.tipo))).toEqual(["paragrafo", "a", "b", "paragrafo"]);
  });
});

describe("soltar arquivos de imagem", () => {
  // O jsdom não tem DataTransfer nem sabe o que há num ponto da tela.
  const soltar = (w: T, alvo: Element, arquivos: File[]) => {
    w.editor.view.posAtCoords = () => null;
    const evento = (tipo: string) => Object.assign(new Event(tipo, { bubbles: true, cancelable: true }), { clientX: 1, clientY: 1, dataTransfer: { types: ["Files"], files: arquivos, getData: () => "" } });
    alvo.dispatchEvent(evento("dragover"));
    const marcada = !!w.editor.view.dom.querySelector(".recebe-imagem");
    w.editor.view.posAtCoords = () => ({ pos: 2, inside: -1 });
    alvo.dispatchEvent(evento("drop"));
    return marcada;
  };
  const arquivo = new File(["x"], "nova.png", { type: "image/png" });

  it("em cima da imagem, da legenda ou do título de uma figura, comum ou com partes, é ela que recebe, e fica marcada enquanto o arquivo passa", () => {
    for (const bloco of [comum(), comPartes(TRES)])
      for (const onde of [".figura-imagem img", ".figura-imagem", ".titulo-da-ilustracao"]) {
        const w = trabalho([texto("Antes."), bloco]);
        const recebidos: unknown[] = [];
        w.controle.aoSoltarImagens = (arquivos, lugar) => void recebidos.push([arquivos.length, lugar]);
        const alvos = Array.from(w.editor.view.dom.querySelectorAll(onde)).filter((x) => !x.closest("[hidden]"));
        expect(soltar(w, alvos[0], [arquivo]), onde).toBe(true);
        expect(recebidos, onde).toEqual([[1, { figura: w.posDaFigura() }]]);
        expect(w.editor.view.dom.querySelector(".recebe-imagem")).toBeNull();
      }
  });

  it("fora de uma figura, entram no ponto em que caíram", () => {
    const w = trabalho([texto("Antes."), comum()]);
    const recebidos: unknown[] = [];
    w.controle.aoSoltarImagens = (arquivos, lugar) => void recebidos.push([arquivos.length, lugar]);
    expect(soltar(w, w.editor.view.dom.querySelector("p")!, [arquivo, arquivo])).toBe(false);
    expect(recebidos).toEqual([[2, { ponto: 2 }]]);
  });
});

describe("colar arquivos de imagem (R27e-2)", () => {
  const colar = (w: T, dados: { files?: File[]; html?: string; texto?: string }) => {
    const ev = Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { files: dados.files ?? [], types: [], getData: (t: string) => (t === "text/html" ? (dados.html ?? "") : t === "text/plain" ? (dados.texto ?? "") : "") } });
    w.editor.view.dom.dispatchEvent(ev);
  };
  const grafico = new File(["%PDF-"], "grafico.pdf", { type: "application/pdf" });
  const recebendo = (w: T) => {
    const recebidos: unknown[] = [];
    w.controle.aoSoltarImagens = (arquivos, lugar) => void recebidos.push([arquivos.map((a) => a.name), lugar]);
    return recebidos;
  };

  it("no texto, vira uma figura nova no cursor; com o cursor numa figura, ou com uma parte selecionada, entra nela", () => {
    const w = trabalho([texto("Antes."), comPartes(TRES)]);
    const recebidos = recebendo(w);
    w.editor.commands.setTextSelection(3);
    colar(w, { files: [grafico] });
    w.selecionar(1);
    colar(w, { files: [grafico] });
    expect(recebidos).toEqual([
      [["grafico.pdf"], { ponto: 3 }],
      [["grafico.pdf"], { figura: w.posDaFigura() }],
    ]);
  });

  it("o que traz texto junto (o Word e o Excel põem também uma foto) cola o texto", () => {
    const w = trabalho([texto("Antes.")]);
    const recebidos = recebendo(w);
    w.editor.commands.setTextSelection(1);
    colar(w, { files: [grafico], texto: "Oi. " });
    expect(recebidos).toEqual([]);
    expect(w.editor.state.doc.textContent).toBe("Oi. Antes.");
  });
});

describe("trocar, apagar e arrumar", () => {
  it("trocar a imagem de uma parte deixa a legenda, a letra e o código, e a parte continua selecionada", () => {
    const w = trabalho([comPartes(TRES)]);
    w.selecionar(1);
    w.fazer(trocarImagemDaParte(w.editor.state, w.partes()[1].pos, "d"));
    expect(w.figura().partes![1]).toEqual({ id: "il-b", imagem: "d", legenda: t("Atendimentos") });
    expect(parteSelecionada(w.editor.state)?.indice).toBe(1);
  });

  it("Delete com a imagem selecionada apaga só ela; as letras se refazem, e um Ctrl+Z traz de volta", () => {
    const w = trabalho([comPartes(TRES)]);
    w.selecionar(0);
    expect(w.tecla("Delete")).toBe(true);
    expect(imagensDe(w)).toEqual(["b", "c"]);
    expect(w.letras()).toEqual(["(a)", "(b)"]);
    expect(parteSelecionada(w.editor.state)?.indice).toBe(0);
    w.desfazer();
    expect(w.figura().partes).toEqual(TRES);
  });

  it("quando sobra uma imagem, a figura volta a ser comum e a legenda vai para o fim da nota, num passo só do Ctrl+Z", () => {
    const antes = comPartes(TRES.slice(0, 2), { nota: t("Dados de 2026.") });
    const w = trabalho([antes]);
    w.fazer(apagarParte(w.editor.state, w.partes()[1].pos));
    expect(w.figura()).toEqual({ tipo: "figura", id: "il-a", imagem: "a", titulo: t("O acolhimento"), fonte: t("A pesquisa"), nota: t("Dados de 2026. Fluxo") });
    expect(ilustracaoDoCursor(w.editor.state)?.tipo).toBe("figura");
    w.desfazer();
    expect(w.figura()).toEqual(antes);
  });

  it("a arrumação e a largura mudam o conjunto, sem perder a imagem selecionada", () => {
    const w = trabalho([comPartes(TRES)]);
    w.selecionar(2);
    w.fazer(arrumarPartes(w.editor.state, w.posDaFigura(), 3));
    w.fazer(mudarIlustracao(w.editor.state, w.posDaFigura(), { largura: 80 }));
    expect(w.figura()).toMatchObject({ porLinha: 3, largura: 80 });
    expect(parteSelecionada(w.editor.state)?.indice).toBe(2);
  });
});

describe("a ordem", () => {
  it("moverParte leva a imagem com a legenda e o código, para os dois lados", () => {
    const w = trabalho([comPartes(TRES)]);
    w.fazer(moverParte(w.editor.state, w.posDaFigura(), 0, 2));
    expect(w.figura().partes).toEqual([TRES[1], TRES[2], TRES[0]]);
    expect(parteSelecionada(w.editor.state)?.indice).toBe(2);
    w.fazer(moverParte(w.editor.state, w.posDaFigura(), 2, 0));
    expect(w.figura().partes).toEqual(TRES);
  });

  it("Alt+← e Alt+→ movem a imagem selecionada; na ponta, a tecla fica com ela (o “voltar” do navegador não acontece)", () => {
    const w = trabalho([comPartes(TRES)]);
    w.selecionar(1);
    expect(w.tecla("ArrowLeft", { altKey: true })).toBe(true);
    expect(imagensDe(w)).toEqual(["b", "a", "c"]);
    expect(w.tecla("ArrowLeft", { altKey: true })).toBe(true);
    expect(imagensDe(w)).toEqual(["b", "a", "c"]);
    // Cada vez que ela anda é um Ctrl+Z.
    w.tecla("ArrowRight", { altKey: true });
    w.tecla("ArrowRight", { altKey: true });
    expect(imagensDe(w)).toEqual(["a", "c", "b"]);
    w.desfazer();
    expect(imagensDe(w)).toEqual(["a", "b", "c"]);
  });

  it("sem uma imagem selecionada, Alt+← não é das imagens", () => {
    const w = trabalho([comPartes(TRES)]);
    w.marcar(1, 2);
    expect(w.tecla("ArrowLeft", { altKey: true })).toBe(false);
  });

  it("solta no meio do caminho, a imagem vai para o lado mais perto do mouse", () => {
    // Duas por linha: 0 e 1 em cima, 2 embaixo.
    const caixas = [
      { left: 0, right: 100, top: 0, bottom: 100 },
      { left: 100, right: 200, top: 0, bottom: 100 },
      { left: 0, right: 100, top: 100, bottom: 200 },
    ];
    expect(ordemDaSoltura(caixas, 0, 180, 50, 2)).toEqual({ para: 1, junto: 1, antes: false });
    expect(ordemDaSoltura(caixas, 0, 120, 50, 2).para).toBe(0);
    expect(ordemDaSoltura(caixas, 2, 10, 50, 2)).toEqual({ para: 0, junto: 0, antes: true });
    expect(ordemDaSoltura(caixas, 0, 400, 180, 2).para).toBe(1);
    // Uma por linha: vale em cima ou embaixo.
    expect(ordemDaSoltura(caixas, 2, 90, 10, 1).para).toBe(0);
    expect(ordemDaSoltura(caixas, 0, 10, 190, 1).para).toBe(2);
  });
});

describe("escrever não leva uma imagem embora", () => {
  it("escrever, apagar ou colar por cima de um trecho que vai de uma legenda à outra mexe só no texto", () => {
    for (const [nome, fazer, esperado] of [
      ["escrever", (w: T) => w.escrever("X"), ["FlX", "ntos", ""]],
      ["apagar", (w: T) => w.editor.view.dispatch(w.editor.state.tr.deleteSelection()), ["Fl", "ntos", ""]],
      ["recortar", (w: T) => w.editor.view.dispatch(w.editor.state.tr.deleteSelection().setMeta("uiEvent", "cut")), ["Fl", "ntos", ""]],
      ["colar", (w: T) => void colarPeloMenu(w.editor, { html: "", texto: "novo" }, false), ["Flnovo", "ntos", ""]],
    ] as [string, (w: T) => void, string[]][]) {
      const w = trabalho([comPartes(TRES)]);
      w.marcar(0, 2, 1, 8);
      fazer(w);
      expect(imagensDe(w), nome).toEqual(["a", "b", "c"]);
      expect(w.partes().map((p) => p.no.textContent), nome).toEqual(esperado);
      w.desfazer();
      expect(w.figura().partes, nome).toEqual(TRES);
    }
  });

  it("do título à fonte, passando pelas imagens, também", () => {
    const w = trabalho([comPartes(TRES)]);
    const f = w.posDaFigura();
    const { doc } = w.editor.state;
    const ate = f + doc.nodeAt(f)!.nodeSize - 4;
    w.editor.view.dispatch(w.editor.state.tr.setSelection(TextSelection.create(doc, f + 4, ate)));
    w.editor.view.dispatch(w.editor.state.tr.deleteSelection());
    expect(w.figura()).toEqual({ tipo: "figura", partes: [{ id: "il-a", imagem: "a" }, { id: "il-b", imagem: "b" }, { imagem: "c" }], porLinha: 2, titulo: t("O "), fonte: [] });
  });

  it("escrever com a imagem selecionada escreve na legenda dela, e uma peça posta pelo menu também", () => {
    const w = trabalho([comPartes(TRES)]);
    w.selecionar(1);
    w.escrever("!");
    expect(w.partes()[1].no.textContent).toBe("Atendimentos!");
    w.selecionar(2);
    const { from, to } = w.editor.state.selection;
    w.editor.view.dispatch(w.editor.state.tr.replaceWith(from, to, w.editor.schema.text("de 2026")));
    expect(imagensDe(w)).toEqual(["a", "b", "c"]);
    expect(w.partes()[2].no.textContent).toBe("de 2026");
  });

  it("Backspace no começo de uma legenda e Delete no fim não juntam duas imagens", () => {
    const w = trabalho([comPartes(TRES)]);
    w.marcar(1, 0);
    w.tecla("Backspace");
    w.marcar(0, 5);
    w.tecla("Delete");
    expect(w.figura().partes).toEqual(TRES);
  });

  it("o Enter na legenda não faz outra imagem: vai para a legenda seguinte e, da última, para o título", () => {
    const w = trabalho([comPartes(TRES)]);
    w.marcar(1, 3);
    for (const mais of [{}, { shiftKey: true }]) {
      w.marcar(1, 3);
      expect(w.tecla("Enter", mais)).toBe(true);
      expect(parteDoCursor(w.editor.state)?.indice).toBe(2);
    }
    expect(w.tecla("Enter")).toBe(true);
    expect(w.editor.state.selection.$from.parent.type.name).toBe("tituloDaIlustracao");
    expect(w.figura().partes).toEqual(TRES);
  });

  it("apagar do texto de cima até uma legenda nunca deixa uma figura sem imagem, que não abriria de novo", () => {
    for (const parte of [0, 1, 2]) {
      const w = trabalho([texto("Antes."), comPartes(TRES), texto("Depois.")]);
      const { state } = w.editor;
      w.editor.view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, 3, w.partes()[parte].pos + 1)));
      w.editor.view.dispatch(w.editor.state.tr.deleteSelection());
      for (const b of blocosDoEditor(w.editor.getJSON())) if (b.tipo === "figura") expect(b.partes ? b.partes.length > 1 && b.partes.every((p) => p.imagem) : !!b.imagem, `até a ${parte}`).toBe(true);
    }
  });
});

// Os achados da revisão de fora: tudo o que se põe ou apaga por dentro da figura, com o cursor numa legenda (vazia, no meio,
// no começo), com um trecho de uma legenda à outra, com uma imagem selecionada e com o cursor na fonte.
describe("nada que se põe ou apaga por dentro da figura leva ou repete uma imagem", () => {
  const LUGARES: [string, (w: T) => void][] = [
    ["na legenda vazia", (w) => w.marcar(2, 0)],
    ["no meio da legenda", (w) => w.marcar(0, 3)],
    ["de uma legenda à outra", (w) => w.marcar(0, 2, 1, 3)],
    ...[0, 1, 2].map((i): [string, (w: T) => void] => [`com a imagem ${i} selecionada`, (w) => w.selecionar(i)]),
    ["na fonte", (w) => w.editor.view.dispatch(w.editor.state.tr.setSelection(TextSelection.create(w.editor.state.doc, w.posDaFigura() + w.editor.state.doc.nodeAt(w.posDaFigura())!.nodeSize - 5)))],
  ];
  const SEL = (w: T): [number, number] => [w.editor.state.selection.from, w.editor.state.selection.to];
  const NOTA = { trechos: [{ texto: "Uma nota." }] };
  const novo = () => trabalho([texto("Antes."), comPartes(TRES, { nota: t("Nota dela.") }), texto("Depois.")]);
  const inteira = (w: T, nome: string) => {
    const figuras = w.blocos().filter((b): b is Figura => b.tipo === "figura");
    expect(figuras, nome).toHaveLength(1);
    expect(figuras[0].partes?.map((p) => p.imagem), nome).toEqual(["a", "b", "c"]);
    expect(figuras[0].titulo, nome).toEqual(t("O acolhimento"));
    expect(JSON.stringify(figuras[0].fonte), nome).toContain("A pesquisa".slice(0, 3));
    expect(figuras[0].nota, nome).toEqual(t("Nota dela."));
    return figuras[0];
  };

  const BLOCOS: [string, (w: T) => void, string][] = [
    ["quebra", (w) => inserirQuebra(w.editor), "quebra"],
    ["espaço", (w) => void w.editor.chain().focus().inserirEspaco().run(), "espaco"],
    ["epígrafe", (w) => void inserirEpigrafe(w.editor.chain().focus()).run(), "epigrafe"],
    ["página em branco", (w) => void w.editor.chain().focus().insertContent({ type: NO_DA_PAGINA_EM_BRANCO }).run(), "paginaEmBranco"],
  ];
  for (const [bloco, por, tipo] of BLOCOS)
    it(`${bloco}: a figura fica inteira, com os textos, e o bloco entra depois dela, uma vez só`, () => {
      for (const [lugar, ir] of LUGARES) {
        const w = novo();
        ir(w);
        por(w);
        const f = inteira(w, lugar);
        expect(f.partes, lugar).toEqual(TRES);
        const tipos = w.blocos().map((b) => b.tipo as string);
        expect(tipos.filter((x) => x === tipo).length, lugar).toBeLessThanOrEqual(1);
        if (tipos.includes(tipo)) expect(tipos.indexOf(tipo), lugar).toBe(tipos.indexOf("figura") + 1);
        expect(w.blocos().filter((b) => b.tipo === "paragrafo"), lugar).toEqual([texto("Antes."), texto("Depois.")]);
        if (tipos.includes(tipo)) {
          w.desfazer();
          expect(w.blocos(), lugar).toEqual(novo().blocos());
        }
      }
    });

  it("a nota, a citação e a referência entram na legenda (com a imagem selecionada, na dela)", () => {
    const pecas: [string, (w: T) => void, string][] = [
      ["nota", (w) => w.editor.view.dispatch(inserirNota(w.editor.state, ...SEL(w), NOTA)), "nota"],
      ["nota da janelinha", (w) => w.editor.view.dispatch((() => { const tr = w.editor.state.tr; notaNaTransacao(tr, "inserir", ...SEL(w), NOTA); return tr; })()), "nota"],
      ["citação", (w) => w.editor.view.dispatch(inserirCitacao(w.editor.state, ...SEL(w), { itens: [{ referencia: "silva" }] } as never)), "itens"],
      ["citação no fim da seleção", (w) => w.editor.view.dispatch(inserirCitacao(w.editor.state, SEL(w)[1], SEL(w)[1], { itens: [{ referencia: "silva" }] } as never)), "itens"],
      ["referência", (w) => w.editor.view.dispatch(inserirReferenciaCruzada(w.editor.state, ...SEL(w), alvosDaReferencia(w.editor.state.doc, w.titulos).find((a) => a.texto === "Figura 1c")!)!), "referenciaCruzada"],
    ];
    for (const [peca, por, marca] of pecas)
      for (const [lugar, ir] of LUGARES.slice(0, -1)) {
        const w = novo();
        ir(w);
        const onde = parteSelecionada(w.editor.state)?.indice ?? parteDoCursor(w.editor.state)!.indice;
        por(w);
        const f = inteira(w, `${peca} ${lugar}`);
        const quem = f.partes!.map((p, i) => (JSON.stringify(p.legenda ?? []).includes(`"${marca}"`) ? i : -1)).filter((i) => i >= 0);
        expect(quem, `${peca} ${lugar}`).toEqual([peca === "citação no fim da seleção" && lugar.startsWith("de uma") ? 1 : onde]);
        if (peca === "referência") expect(w.referencias(), lugar).toEqual(["Figura 1c"]);
      }
  });

  it("colar pelo menu e escrever pelo programa com uma imagem selecionada entram na legenda dela, sem repetir a figura", () => {
    for (const i of [0, 1, 2])
      for (const [nome, por] of [
        ["texto", (w: T) => void colarPeloMenu(w.editor, { html: "", texto: "novo" }, false)],
        ["só o texto", (w: T) => void colarPeloMenu(w.editor, { html: "<b>novo</b>", texto: "novo" }, true)],
        ["insertContent", (w: T) => void w.editor.commands.insertContent("novo")],
      ] as const) {
        const w = novo();
        w.selecionar(i);
        por(w);
        expect(JSON.stringify(inteira(w, `${nome} ${i}`).partes![i].legenda), `${nome} ${i}`).toContain("novo");
      }
  });

  it("o Delete e o Backspace numa legenda vazia não apagam a imagem", () => {
    for (const mais of [{}, { ctrlKey: true }])
      for (const tecla of ["Delete", "Backspace"]) {
        const w = novo();
        w.marcar(2, 0);
        w.tecla(tecla, mais);
        expect(inteira(w, tecla).partes).toEqual(TRES);
      }
  });

  it("uma lista ou um título pedidos na legenda não fazem nada, e não dão erro", () => {
    for (const [lugar, ir] of LUGARES.slice(0, -1)) {
      const w = novo();
      ir(w);
      w.editor.chain().focus().toggleBulletList().run();
      w.editor.chain().focus().toggleOrderedList().run();
      expect(inteira(w, lugar).partes, lugar).toEqual(TRES);
    }
  });

  it("um trecho de uma legenda à outra arrastado para o texto sai das legendas e não se repete", () => {
    const w = novo();
    w.marcar(0, 3, 1, 5);
    const { state } = w.editor;
    const tr = state.tr;
    const conteudo = state.schema.text("xo Atend");
    tr.deleteSelection();
    tr.insert(3, conteudo);
    w.editor.view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 3, 11)).setMeta("uiEvent", "drop"));
    expect(inteira(w, "arrastar").partes!.map((p) => p.legenda)).toEqual([t("Flu"), t("imentos"), undefined]);
    expect(w.blocos()[0]).toEqual(texto("Anxo Atendtes."));
    expect(w.editor.state.selection.from).toBe(3);
  });

  it("o que mexe na figura por fora continua valendo com o cursor numa legenda: apagar a figura, e um bloco posto antes ou depois", () => {
    const w = novo();
    w.marcar(1, 2);
    const f = w.posDaFigura();
    const tamanho = w.editor.state.doc.nodeAt(f)!.nodeSize;
    w.editor.view.dispatch(w.editor.state.tr.insert(f + tamanho, w.editor.schema.nodes.paragraph.create(null, w.editor.schema.text("Novo."))));
    expect(w.blocos().map((b) => b.tipo)).toEqual(["paragrafo", "figura", "paragrafo", "paragrafo"]);
    w.editor.view.dispatch(w.editor.state.tr.delete(f, f + tamanho));
    expect(w.blocos().map((b) => b.tipo)).toEqual(["paragrafo", "paragrafo", "paragrafo"]);
  });

  it("desfazer e refazer pelos dois caminhos do histórico não mexem nos textos", () => {
    const w = novo();
    w.fazer(apagarParte(w.editor.state, w.partes()[2].pos));
    const depois = w.blocos();
    w.desfazer();
    w.marcar(0, 2, 1, 3);
    redo(w.editor.state, w.editor.view.dispatch);
    expect(w.blocos()).toEqual(depois);
  });
});

describe("as setas (quem usa só o teclado)", () => {
  it("as setas andam entre as imagens, e a de baixo e o Enter entram na legenda", () => {
    const w = trabalho([texto("Antes."), comPartes(TRES), texto("Depois.")]);
    w.selecionar(0);
    w.tecla("ArrowRight");
    expect(parteSelecionada(w.editor.state)?.indice).toBe(1);
    w.tecla("ArrowDown");
    expect(parteDoCursor(w.editor.state)?.indice).toBe(1);
    w.selecionar(2);
    w.tecla("ArrowUp"); // a (c) está embaixo da (a)
    expect(parteSelecionada(w.editor.state)?.indice).toBe(0);
    w.tecla("ArrowUp");
    expect(w.editor.state.selection.$from.parent.textContent).toBe("Antes.");
  });
});

describe("a letra é do modelo", () => {
  it("“A” e em cima: as letras e a marca da figura", () => {
    const w = trabalho([comPartes(TRES)], undefined, { "Ilustrações › Figura › letra das partes": "A maiúscula", "Ilustrações › Figura › lugar da letra e da legenda": "em cima" });
    expect(w.letras()).toEqual(["A", "B", "C"]);
    expect(w.editor.view.dom.querySelector("figure.figura")!.hasAttribute("data-letras-em-cima")).toBe(true);
  });

  it("a legenda vazia mostra a dica depois da letra", () => {
    const w = trabalho([comPartes(TRES)]);
    const letras = w.editor.view.dom.querySelectorAll(".letra-da-parte");
    expect(letras[0].hasAttribute("data-vazia")).toBe(false);
    expect(letras[2].getAttribute("data-vazia")).toBe("Legenda (opcional)");
  });

  it("a imagem que falta no arquivo avisa só naquela parte", () => {
    const w = trabalho([comPartes(TRES)], [imagem("a"), imagem("c")]);
    const quadros = Array.from(w.editor.view.dom.querySelectorAll(".figura-parte > .figura-imagem"));
    expect(quadros.map((q) => q.classList.contains("sem-imagem"))).toEqual([false, true, false]);
  });
});

describe("copiar e colar", () => {
  it("a figura colada em outro trabalho leva todas as imagens, as legendas e a arrumação", () => {
    const de = trabalho([comPartes(TRES, { porLinha: 3 } as Partial<Figura>)]);
    de.editor.commands.setNodeSelection(de.posDaFigura());
    const dados = de.copiar();
    const para = trabalho([texto("")], []);
    para.editor.commands.focus("end");
    expect(colarPeloMenu(para.editor, dados, false)).toBe(true);
    expect(para.figura()).toMatchObject({ porLinha: 3, partes: [{ imagem: "a", legenda: t("Fluxo") }, { imagem: "b", legenda: t("Atendimentos") }, { imagem: "c" }] });
    expect(para.imagens.map((i) => i.id).sort()).toEqual(["a", "b", "c"]);
    // Ninguém deste trabalho aponta para as partes: elas não trazem o código do outro.
    expect(para.figura().partes!.some((p) => p.id)).toBe(false);
  });

  it("copiar e colar a figura no mesmo trabalho não repete o código das partes: a referência continua na de antes", () => {
    const w = trabalho([{ tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "il-b" } }] }, comPartes(TRES), texto("Fim.")]);
    w.editor.commands.setNodeSelection(w.posDaFigura());
    const dados = w.copiar();
    w.editor.commands.focus("end");
    expect(colarPeloMenu(w.editor, dados, false)).toBe(true);
    const figuras = w.blocos().filter((b): b is Figura => b.tipo === "figura");
    expect(figuras).toHaveLength(2);
    expect(figuras.map((f) => f.partes!.map((p) => p.id))).toEqual([["il-a", "il-b", undefined], [undefined, undefined, undefined]]);
    expect(w.referencias()).toEqual(["Figura 1b"]);
  });

  it("uma imagem recortada vira uma figura comum onde for colada, e volta para dentro com outra selecionada", () => {
    const w = trabalho([comPartes(TRES), texto("Fim.")]);
    w.selecionar(1);
    const dados = w.copiar();
    w.editor.view.dispatch(w.editor.state.tr.deleteSelection().setMeta("uiEvent", "cut"));
    expect(imagensDe(w)).toEqual(["a", "c"]);
    w.selecionar(0);
    expect(colarPeloMenu(w.editor, dados, false)).toBe(true);
    expect(w.figura().partes!.map((p) => [p.imagem, p.legenda])).toEqual([["a", t("Fluxo")], ["c", undefined], ["b", t("Atendimentos")]]);
    w.editor.commands.focus("end");
    colarPeloMenu(w.editor, dados, false);
    expect(w.blocos().at(-1)).toMatchObject({ tipo: "figura", imagem: "b", titulo: t("Atendimentos") });
  });

  it("a figura colada com uma fonte ou uma nota diferente não perde o texto: entra inteira depois da figura", () => {
    const de = trabalho([comum({ imagem: "d", fonte: t("Outra fonte") })]);
    de.editor.commands.setNodeSelection(de.posDaFigura());
    const dados = de.copiar();
    const w = trabalho([comPartes(TRES)]);
    w.selecionar(0);
    colarPeloMenu(w.editor, dados, false);
    expect(imagensDe(w)).toEqual(["a", "b", "c"]);
    expect(w.blocos()[1]).toMatchObject({ tipo: "figura", imagem: "d", fonte: t("Outra fonte") });
    // Com a mesma fonte, a imagem entra na figura, com o título na legenda.
    const igual = trabalho([comum({ imagem: "d" })]);
    igual.editor.commands.setNodeSelection(igual.posDaFigura());
    const x = trabalho([comPartes(TRES)]);
    x.selecionar(0);
    colarPeloMenu(x.editor, igual.copiar(), false);
    expect(x.figura().partes![3]).toMatchObject({ imagem: "d", legenda: t("O acolhimento") });
  });

  it("a figura com um título curto só dela não entra em outra, que o perderia: vai para o texto, depois (R27o-3)", () => {
    const de = trabalho([comum({ imagem: "d", titulo: t("Mapa"), fonte: [], tituloCurto: [{ texto: "Curto" }] })]);
    de.editor.view.dispatch(de.editor.state.tr.setSelection(NodeSelection.create(de.editor.state.doc, de.posDaFigura())));
    const dados = de.copiar();
    const w = trabalho([comPartes(TRES), texto("Fim.")]);
    w.selecionar(1);
    colarPeloMenu(w.editor, dados, false);
    expect(imagensDe(w)).toHaveLength(3);
    const outra = w.blocos().filter((b): b is Figura => b.tipo === "figura")[1];
    expect(outra.tituloCurto).toEqual([{ texto: "Curto" }]);
  });

  it("recortar uma imagem e colar na figura, ou como figura, conserva quem apontava para ela; copiar, não repete o código", () => {
    const VER: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "il-a" } }] };
    const recortada = () => {
      const w = trabalho([VER, comPartes(TRES), texto("Fim.")]);
      w.selecionar(0);
      const dados = w.copiar();
      w.editor.view.dispatch(w.editor.state.tr.deleteSelection().setMeta("uiEvent", "cut"));
      expect(w.referencias()).toEqual(["[ilustração apagada]"]);
      return { w, dados };
    };
    const { w, dados } = recortada();
    w.selecionar(1);
    colarPeloMenu(w.editor, dados, false);
    expect(w.referencias()).toEqual(["Figura 1c"]);
    const fora = recortada();
    fora.w.editor.commands.focus("end");
    colarPeloMenu(fora.w.editor, fora.dados, false);
    expect(fora.w.referencias()).toEqual(["Figura 2"]);
    const copiada = trabalho([VER, comPartes(TRES), texto("Fim.")]);
    copiada.selecionar(0);
    const c = copiada.copiar();
    colarPeloMenu(copiada.editor, c, false);
    copiada.editor.commands.focus("end");
    colarPeloMenu(copiada.editor, c, false);
    expect(copiada.referencias()).toEqual(["Figura 1a"]);
    const ids = JSON.stringify(copiada.blocos()).match(/"id":"il-a"/g);
    expect(ids).toHaveLength(1);
  });

  it("um trecho de uma legenda à outra vai só como texto", () => {
    const w = trabalho([comPartes(TRES), texto("Fim.")]);
    w.marcar(0, 0, 1, 12);
    const dados = w.copiar();
    const para = trabalho([texto("")], []);
    para.editor.commands.focus("end");
    colarPeloMenu(para.editor, dados, false);
    expect(para.blocos()).toEqual([texto("Fluxo"), texto("Atendimentos")]);
  });
});

describe("a referência a uma parte", () => {
  const VEJA: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "il-b" } }, { texto: " e " }, { referenciaCruzada: { alvo: "il-b", soNumero: true } }] };

  it("a lista do “#” tem a figura e, embaixo dela, as partes; a busca acha pela legenda", () => {
    const w = trabalho([comPartes(TRES), comum({ imagem: "d", titulo: t("Outra"), especie: "Gráfico" })]);
    const alvos = alvosDaReferencia(w.editor.state.doc, w.titulos);
    expect(alvos.map((a) => [a.tipo, a.texto, a.titulo])).toEqual([
      ["figura", "Figura 1", "O acolhimento"],
      ["parte", "Figura 1a", "Fluxo"],
      ["parte", "Figura 1b", "Atendimentos"],
      ["parte", "Figura 1c", ""],
      ["figura", "Gráfico 1", "Outra"],
    ]);
    expect(filtrarAlvos(alvos, "atendi").map((a) => a.texto)).toEqual(["Figura 1b"]);
  });

  it("a parte que ninguém apontou ganha o código na mesma mudança", () => {
    const w = trabalho([texto("Ver "), comPartes(TRES)]);
    const alvo = alvosDaReferencia(w.editor.state.doc, w.titulos).find((a) => a.texto === "Figura 1c")!;
    w.fazer(inserirReferenciaCruzada(w.editor.state, 5, 5, alvo));
    expect(w.figura().partes![2].id).toMatch(/^il-/);
    expect(w.figura().partes!.slice(0, 2)).toEqual(TRES.slice(0, 2));
    expect(w.referencias()).toEqual(["Figura 1c"]);
    w.desfazer();
    expect(w.figura().partes).toEqual(TRES);
  });

  it("a letra acompanha a ordem; a parte apagada avisa; com uma imagem só, a referência mostra a figura", () => {
    const w = trabalho([VEJA, comPartes(TRES)]);
    expect(w.referencias()).toEqual(["Figura 1b", "1b"]);
    w.fazer(moverParte(w.editor.state, w.posDaFigura(), 1, 0));
    expect(w.referencias()).toEqual(["Figura 1a", "1a"]);
    w.fazer(apagarParte(w.editor.state, w.partes()[0].pos));
    expect(w.referencias()).toEqual(["[ilustração apagada]", "[ilustração apagada]"]);
    w.desfazer();
    w.fazer(apagarParte(w.editor.state, w.partes()[2].pos));
    w.fazer(apagarParte(w.editor.state, w.partes()[1].pos));
    expect(w.referencias()).toEqual(["Figura 1", "1"]);
  });

  it("com o código da figura já em uso, quem apontava para a parte passa a apontar para ela, também na nota de rodapé", () => {
    const naNota: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Nota" }, { nota: { trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "il-b" } }] } }] };
    const w = trabalho([VEJA, naNota, comPartes(TRES.slice(0, 2), { id: "il-f" })]);
    w.fazer(apagarParte(w.editor.state, w.partes()[0].pos));
    expect(w.figura()).toMatchObject({ id: "il-f", imagem: "b" });
    expect(w.referencias()).toEqual(["Figura 1", "1"]);
    expect(JSON.stringify(w.blocos()[1])).toContain('"alvo":"il-f"');
    expect(JSON.stringify(w.blocos())).not.toContain('"alvo":"il-b"');
  });

  it("a espécie é da figura inteira: “Gráfico 1b”", () => {
    const w = trabalho([VEJA, comPartes(TRES, { especie: "Gráfico" })]);
    expect(w.referencias()).toEqual(["Gráfico 1b", "1b"]);
  });
});
