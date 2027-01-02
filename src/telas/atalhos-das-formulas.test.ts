// @vitest-environment jsdom
// Os atalhos da pessoa nas fórmulas (R27e-1): criar, mudar, trocar o nome e apagar, no texto inteiro e na Abertura, com um Ctrl+Z
// só para cada mudança.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Abertura, Bloco, DadosDoTrabalho, Titulo, Trecho, TrechoDoResumo } from "../documento/modelo";
import { comOTitulo, tituloPorExtensoEmTrechos, trechosDoTitulo } from "../documento/titulo-com-forma";
import { tituloPorExtenso } from "../documento/titulo-do-comeco";
import { tituloDoComecoNoEditor } from "../editor/titulo-do-comeco";
import { TitulosDoTrabalho } from "../editor/titulos";
import { formulasDoTrabalho } from "../equacoes/avisos";
import { blocoDoTituloNoComeco } from "../forma/titulo-do-comeco";
import { comAMudanca, comValeEmTudo } from "../documento/atalhos";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { avisarOsAtalhos, ligarOsAtalhosDoTrabalho } from "../editor/atalhos-no-texto";
import { extensoesDoCampo } from "../editor/CampoDeParagrafos";
import { paragrafosParaCampo } from "../editor/campo";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { desfazer, ligarAConfiguracao, mudarConfiguracao, refazer } from "../editor/historico-unico";
import type { Atalho } from "../equacoes/atalhos";
import { comMudado, comNovos, semEsse, vezesQueSeUsa } from "../equacoes/lista-de-atalhos";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao } from "./configuracao-do-trabalho";
import { HistoricoDaAbertura } from "./historico-da-abertura";

const R: Atalho = { nome: "R", valor: "\\mathbb{R}" };
const NORMA: Atalho = { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 };
const ESPACO: Atalho = { nome: "espaco", valor: "\\R^n" };
const f = (formula: string): Trecho => ({ formula });
const CABEMOS: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Em " }, f("\\R")] },
  { tipo: "paragrafo", trechos: [{ texto: "Seja " }, f("x \\in \\R"), { nota: { trechos: [{ texto: "Com " }, f("\\norma{\\R}")] } } as Trecho] },
  { tipo: "equacao", formula: "\\norma{x} \\in \\espaco" },
  { tipo: "tabela", titulo: [f("\\R")], tituloCurto: [f("\\R^3")], fonte: [], cabecalho: 0, linhas: [[[f("\\norma{a}")]]] } as Bloco,
  { tipo: "algoritmo", titulo: [], fonte: [], linhas: [{ nivel: 0, trechos: [f("y \\in \\R")] }] },
];

let desfazerTudo: (() => void)[] = [];
afterEach(() => {
  for (const d of desfazerTudo) d();
  desfazerTudo = [];
});

/** O trabalho aberto como a tela dele o liga: o texto, a Abertura com um resumo, a configuração e um campo do resumo aberto. */
function abrir(atalhos: Atalho[] = [R, NORMA, ESPACO], blocos = CABEMOS) {
  const modelo = carregarModelo("abnt.txt");
  let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo, ajustes: {}, pergunta: undefined, decisoes: {}, origem: null, atalhos };
  let abertura = comValeEmTudo({ blocos: [{ tipo: "resumo", idioma: "pt-BR", trechos: [f("\\norma{z}")], palavrasChave: [] }], guardados: [], semIdentificacao: false } as unknown as Abertura, atalhos);
  const historicoDaAbertura = new HistoricoDaAbertura();
  desfazerTudo.push(ligarOsAtalhosDoTrabalho(() => estado.atalhos));
  const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(comValeEmTudo(blocos, atalhos)) });
  const campo = new Editor({ element: document.createElement("div"), extensions: extensoesDoCampo("", { comFormulas: true }), content: paragrafosParaCampo([[f("\\norma{z}") as TrechoDoResumo]]) });
  const configuracao = new ConfiguracaoDoTrabalho({
    ler: () => estado,
    por: (e) => {
      const { reescrita, ...resto } = e;
      estado = resto;
      abertura = comAMudanca(abertura, reescrita, e.atalhos);
      historicoDaAbertura.mapear((a) => comAMudanca(a, reescrita, e.atalhos));
      avisarOsAtalhos(reescrita ?? null);
    },
    historico: () => (antes, fazer, junto) => mudarConfiguracao(editor.view, antes, fazer, { junto }),
    estilos: () => [],
  });
  desfazerTudo.push(
    ligarAConfiguracao(editor as never, (e) => configuracao.andar(e as EstadoDaConfiguracao)),
    () => (editor.destroy(), campo.destroy()),
  );
  const tudo = (raiz: unknown): { formula: string; vale?: string }[] => {
    const saida: { formula: string; vale?: string }[] = [];
    comValeEmTudoDe(raiz, (x) => saida.push(x));
    return saida;
  };
  return {
    editor,
    configuracao,
    historicoDaAbertura,
    ler: () => estado,
    texto: () => tudo(blocosDoEditor(editor.getJSON())),
    resumo: () => tudo(abertura.blocos),
    guardarNaAbertura: () => historicoDaAbertura.guardar({ abertura, dados: {} as never }),
    aberturaDeAntes: () => tudo(historicoDaAbertura.desfazer({ abertura, dados: {} as never })?.abertura),
    campo: () => (campo.getJSON().content?.[0].content?.[0] as { attrs?: unknown } | undefined)?.attrs,
  };
}
function comValeEmTudoDe(v: unknown, ver: (x: { formula: string; vale?: string }) => void) {
  if (Array.isArray(v)) return v.forEach((x) => comValeEmTudoDe(x, ver));
  if (typeof v !== "object" || v === null) return;
  const x = v as { formula?: unknown; vale?: string };
  if (typeof x.formula === "string") return ver({ formula: x.formula, ...(x.vale === undefined ? {} : { vale: x.vale }) });
  Object.values(v).forEach((y) => comValeEmTudoDe(y, ver));
}
const codigos = (l: { formula: string }[]) => l.map((x) => x.formula);
const valem = (l: { formula: string; vale?: string }[]) => l.map((x) => x.vale);

describe("os atalhos do trabalho, no texto e na Abertura", () => {
  it("mudar o que o atalho vale muda todas as fórmulas, sem mexer no código, e o Ctrl+Z as devolve", () => {
    const t = abrir();
    const [antes, codigo] = [valem(t.texto()), codigos(t.texto())];
    expect(t.configuracao.mudarOsAtalhos(comMudado(t.ler().atalhos, "norma", { ...NORMA, valor: "|#1|" })).ok).toBe(true);
    expect(codigos(t.texto())).toEqual(codigo);
    expect(t.texto().find((x) => x.formula === "\\norma{a}")?.vale).toBe("|a|");
    expect(valem(t.resumo())).toEqual(["|z|"]);
    expect(t.campo()).toMatchObject({ formula: "\\norma{z}", vale: "|z|" });
    desfazer(t.editor.view);
    expect(valem(t.texto())).toEqual(antes);
    expect(t.ler().atalhos).toEqual([R, NORMA, ESPACO]);
    expect(valem(t.resumo())).toEqual(["\\left\\lVert z\\right\\rVert"]);
    refazer(t.editor.view);
    expect(valem(t.resumo())).toEqual(["|z|"]);
  });

  it("trocar o nome muda o nome em todo lugar, também dentro de outro atalho; um Ctrl+Z desfaz", () => {
    const t = abrir();
    const antes = t.texto();
    t.guardarNaAbertura();
    t.configuracao.mudarOsAtalhos(comMudado(t.ler().atalhos, "R", { ...R, nome: "Reais" }));
    expect(codigos(t.texto())).toEqual(["\\Reais", "x \\in \\Reais", "\\norma{\\Reais}", "\\norma{x} \\in \\espaco", "\\norma{a}", "\\Reais", "\\Reais^3", "y \\in \\Reais"]);
    expect(valem(t.texto())).toEqual(valem(antes));
    expect(t.ler().atalhos.map((a) => a.valor)).toContain("\\Reais^n");
    desfazer(t.editor.view);
    expect(t.texto()).toEqual(antes);
    expect(t.ler().atalhos).toEqual([R, NORMA, ESPACO]);
    refazer(t.editor.view);
    expect(codigos(t.texto())).toContain("\\norma{\\Reais}");
  });

  it("apagar um atalho em uso troca por extenso em todo lugar, e as fórmulas continuam valendo o mesmo", () => {
    const t = abrir();
    const antes = t.texto();
    const inteiras = (l: { formula: string; vale?: string }[]) => l.map((x) => (x.vale ?? x.formula).replace(/\s/g, ""));
    t.guardarNaAbertura();
    t.configuracao.mudarOsAtalhos(semEsse(t.ler().atalhos, "norma"));
    expect(codigos(t.texto()).join()).not.toContain("\\norma");
    expect(inteiras(t.texto())).toEqual(inteiras(antes));
    expect(codigos(t.resumo())).toEqual(["\\left\\lVert z\\right\\rVert"]);
    expect(t.campo()).toMatchObject({ formula: "\\left\\lVert z\\right\\rVert", vale: null });
    // O histórico da Abertura não traz de volta um atalho que não existe mais.
    expect(codigos(t.aberturaDeAntes())).toEqual(["\\left\\lVert z\\right\\rVert"]);
    desfazer(t.editor.view);
    expect(t.texto()).toEqual(antes);
    expect(t.resumo()).toEqual([{ formula: "\\norma{z}", vale: "\\left\\lVert z\\right\\rVert" }]);
    expect(t.campo()).toMatchObject({ formula: "\\norma{z}" });
  });

  it("apagar um atalho que outro usa deixa o outro inteiro", () => {
    const t = abrir();
    t.configuracao.mudarOsAtalhos(semEsse(t.ler().atalhos, "R"));
    expect(t.ler().atalhos.find((a) => a.nome === "espaco")?.valor).toBe("\\mathbb{R}^n");
    expect(t.texto().every((x) => !/\\R(?![a-zA-Z])/.test(x.vale ?? x.formula))).toBe(true);
  });

  it("uma fórmula que já usava o nome passa a funcionar quando o atalho é criado; desfeito, volta a ser o código dela", () => {
    const t = abrir([], [{ tipo: "paragrafo", trechos: [f("\\R")] }]);
    expect(t.texto()).toEqual([{ formula: "\\R" }]);
    t.configuracao.mudarOsAtalhos(comNovos(t.ler().atalhos, [R]));
    expect(t.texto()).toEqual([{ formula: "\\R", vale: "\\mathbb{R}" }]);
    desfazer(t.editor.view);
    expect(t.texto()).toEqual([{ formula: "\\R" }]);
    expect(t.ler().atalhos).toEqual([]);
  });

  it("o atalho ganha uma caixa: cada uso ganha a dele, vazia, e o que vinha depois continua fora", () => {
    const t = abrir([NORMA], [{ tipo: "equacao", formula: "\\norma{x}y" }]);
    t.configuracao.mudarOsAtalhos(comMudado(t.ler().atalhos, "norma", { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert_{#2}", caixas: 2 }));
    expect(codigos(t.texto())).toEqual(["\\norma{x}{}y"]);
    desfazer(t.editor.view);
    expect(codigos(t.texto())).toEqual(["\\norma{x}y"]);
    expect(codigos(t.resumo())).toEqual(["\\norma{z}"]);
  });

  it("a fórmula digitada ganha o que o atalho vale no mesmo passo: um Ctrl+Z a desfaz inteira", () => {
    const t = abrir([R], [{ tipo: "paragrafo", trechos: [{ texto: "a" }] }]);
    t.editor.commands.insertContentAt(2, { type: "formula", attrs: { formula: "\\R" } });
    expect(t.texto()).toEqual([{ formula: "\\R", vale: "\\mathbb{R}" }]);
    desfazer(t.editor.view);
    expect(t.texto()).toEqual([]);
  });

  it("conta as fórmulas que usam o atalho, também por dentro de outro", () => {
    expect(vezesQueSeUsa("R", ["\\R", "x", "\\espaco", "\\Reais"], [R, ESPACO])).toBe(2);
  });
});

describe("o atalho no título do trabalho (R27e-3)", () => {
  const RAIZ: Atalho = { nome: "raiz", valor: "\\sqrt{s}" };
  const DADOS = comValeEmTudo(comOTitulo({ tipo: "artigo", idioma: "pt-BR", titulo: "", autores: ["Ana"] } as DadosDoTrabalho, "titulo", [{ texto: "A energia " }, f("\\raiz")]), [RAIZ]);

  /** Como a TelaDoTrabalho (`porOsAtalhos`): os Dados, o título do começo do texto e as outras fórmulas, nesta ordem. */
  function abrirArtigo() {
    let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo: carregarModelo("apa.txt"), ajustes: {}, pergunta: undefined, decisoes: {}, origem: null, atalhos: [RAIZ] };
    let dados = DADOS;
    const titulos = new TitulosDoTrabalho();
    const avisar = () => titulos.mudarOTitulo(tituloPorExtenso(dados), tituloPorExtensoEmTrechos(dados));
    avisar();
    titulos.mudar(estado.modelo, "artigo", estado.modelo);
    desfazerTudo.push(ligarOsAtalhosDoTrabalho(() => estado.atalhos));
    const blocos: Bloco[] = [blocoDoTituloNoComeco(dados, estado.modelo), { tipo: "paragrafo", trechos: [f("\\raiz")] }];
    const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, undefined, titulos), content: editorDosBlocos(blocos) });
    const configuracao = new ConfiguracaoDoTrabalho({
      ler: () => estado,
      por: (e) => {
        const { reescrita, ...resto } = e;
        estado = resto;
        dados = comAMudanca(dados, reescrita, e.atalhos);
        avisar();
        avisarOsAtalhos(reescrita ?? null);
      },
      historico: () => (antes, fazer, junto) => mudarConfiguracao(editor.view, antes, fazer, { junto }),
      estilos: () => [],
    });
    desfazerTudo.push(ligarAConfiguracao(editor as never, (e) => configuracao.andar(e as EstadoDaConfiguracao)), () => editor.destroy());
    return {
      editor, configuracao, ler: () => estado, dados: () => dados,
      doComeco: () => blocosDoEditor(editor.getJSON())[0] as Titulo,
      ehODoTrabalho: () => !!tituloDoComecoNoEditor(editor.state.doc, tituloPorExtenso(dados)),
      mudarDados: (d: DadosDoTrabalho) => ((dados = d), avisar()),
    };
  }

  it("mudar o que ele vale muda o título, o texto legível e o começo do artigo, que continua seguindo os Dados", () => {
    const t = abrirArtigo();
    expect(t.dados().titulo).toBe("A energia √s");
    t.configuracao.mudarOsAtalhos(comMudado([RAIZ], "raiz", { ...RAIZ, valor: "\\sqrt{t}" }));
    expect(t.dados().titulo).toBe("A energia √t");
    expect(t.doComeco().trechos).toEqual([{ texto: "A energia " }, { formula: "\\raiz", vale: "\\sqrt{t}" }]);
    expect(t.ehODoTrabalho()).toBe(true);
    t.mudarDados(comOTitulo(t.dados(), "titulo", [{ texto: "Sobre a energia " }, { formula: "\\raiz", vale: "\\sqrt{t}" }]));
    expect(t.doComeco().trechos[0]).toEqual({ texto: "Sobre a energia " });
    desfazer(t.editor.view);
    expect(t.dados().titulo).toBe("Sobre a energia √s");
    expect(t.doComeco().trechos).toEqual([{ texto: "Sobre a energia " }, { formula: "\\raiz", vale: "\\sqrt{s}" }]);
    expect(t.ehODoTrabalho()).toBe(true);
  });

  it("trocar o nome e apagar mudam o código no título, e ele continua dizendo o mesmo", () => {
    const t = abrirArtigo();
    t.configuracao.mudarOsAtalhos(comMudado([RAIZ], "raiz", { ...RAIZ, nome: "energia" }));
    expect(trechosDoTitulo(t.dados())[1]).toMatchObject({ formula: "\\energia", vale: "\\sqrt{s}", legivel: "√s" });
    expect(t.doComeco().trechos[1]).toEqual({ formula: "\\energia", vale: "\\sqrt{s}" });
    t.configuracao.mudarOsAtalhos(semEsse(t.ler().atalhos, "energia"));
    expect(trechosDoTitulo(t.dados())[1]).toEqual({ formula: "\\sqrt{s}", legivel: "√s" });
    expect(t.doComeco().trechos[1]).toEqual({ formula: "\\sqrt{s}" });
    desfazer(t.editor.view);
    desfazer(t.editor.view);
    expect(t.dados()).toEqual(DADOS);
    expect(t.doComeco().trechos[1]).toEqual({ formula: "\\raiz", vale: "\\sqrt{s}" });
  });

  it("no histórico da Abertura, o título de antes fala do atalho pelo nome de agora", () => {
    const h = new HistoricoDaAbertura();
    const abertura = { blocos: [], guardados: [], semIdentificacao: false } as unknown as Abertura;
    const depois = comOTitulo(DADOS, "titulo", [{ texto: "Outro" }]);
    h.guardar({ abertura, dados: DADOS }, "dados", depois);
    h.mapear((v) => comAMudanca(v, null, [{ ...RAIZ, valor: "\\sqrt{t}" }]));
    const volta = h.desfazer({ abertura, dados: depois })!.dados;
    expect(volta.titulo).toBe("A energia √t");
    expect(trechosDoTitulo(volta)[1]).toMatchObject({ vale: "\\sqrt{t}" });
    // Só a aparência mudou: o texto vai junto no passo, para um não ficar sem o outro.
    const semForma = { ...DADOS, formaDoTitulo: undefined };
    h.guardar({ abertura, dados: DADOS }, "outro", semForma);
    h.mapear((v) => comAMudanca(v, null, [{ ...RAIZ, valor: "\\sqrt{t}" }]));
    expect(h.desfazer({ abertura, dados: semForma })!.dados.titulo).toBe("A energia √t");
  });

  it("conta entre as fórmulas do trabalho: a lista de atalhos sabe que ele está em uso", () => {
    expect(vezesQueSeUsa("raiz", formulasDoTrabalho(DADOS, [], []), [RAIZ])).toBe(1);
  });
});
