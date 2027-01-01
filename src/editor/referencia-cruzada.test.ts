// Etapa 3g-2: a referência cruzada pela tela: a lista de figuras e tabelas, o
// que acontece ao escolher (o alvo sem identificador ganha um na mesma mudança),
// trocar o alvo, apagar, e as teclas da lista.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import { carregarModelo } from "../../scripts/prova-lib";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import {
  alvosDaReferencia,
  apagarReferenciaCruzada,
  ControleDaReferenciaCruzada,
  filtrarAlvos,
  grupoDoAlvo,
  inserirReferenciaCruzada,
  mostrarSoONumero,
  referenciaSelecionada,
  semOQueSeDigita,
  SINAL_DA_REFERENCIA,
  trocarReferenciaCruzada,
} from "./referencia-cruzada";
import { buscarBlocos } from "./blocos";
import type { ModeloResolvido } from "../modelos/tipos";
import { TitulosDoTrabalho } from "./titulos";

const comModelo = (modelo: ModeloResolvido | null) => {
  const titulos = new TitulosDoTrabalho();
  titulos.mudar(modelo, "tcc");
  return titulos;
};
const abnt = comModelo(carregarModelo("abnt.txt"));
const apa = comModelo(carregarModelo("apa.txt"));
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string) => [{ texto }];
const estado = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema });
const paragrafo = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: texto ? t(texto) : [] });

const BLOCOS: Bloco[] = [
  paragrafo("Veja: "),
  { tipo: "figura", id: "fig", imagem: "x", titulo: t("Fluxo do atendimento"), fonte: [] },
  { tipo: "figura", imagem: "y", especie: "quadro", titulo: t("Resumo"), fonte: [] }, // arquivo antigo: sem identificador
  { tipo: "tabela", id: "tab", linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: [], fonte: [] },
];

/** O estado com o cursor no fim do primeiro parágrafo. */
const comCursor = (blocos: Bloco[] = BLOCOS) => {
  const e = estado(blocos);
  return e.apply(e.tr.setSelection(TextSelection.create(e.doc, e.doc.firstChild!.content.size + 1)));
};

describe("a lista de figuras e tabelas", () => {
  it("tem o número de cada uma (o do PDF), o título e a posição, na ordem do texto", () => {
    const alvos = alvosDaReferencia(estado(BLOCOS).doc, abnt);
    expect(alvos.map((a) => [a.texto, a.titulo, a.tipo, a.id])).toEqual([
      ["Figura 1", "Fluxo do atendimento", "figura", "fig"],
      ["Quadro 1", "Resumo", "figura", null],
      ["Tabela 1", "", "tabela", "tab"],
    ]);
    // Cada alvo aponta para o próprio bloco.
    const e = estado(BLOCOS);
    expect(alvos.map((a) => e.doc.nodeAt(a.pos)!.type.name)).toEqual(["figura", "figura", "tabela"]);
  });

  it("na APA, quadro e figura são todos “Figura”; sem modelo, a lista fica vazia", () => {
    expect(alvosDaReferencia(estado(BLOCOS).doc, apa).map((a) => a.texto)).toEqual(["Figura 1", "Figura 2", "Tabela 1"]);
    expect(alvosDaReferencia(estado(BLOCOS).doc, comModelo(null))).toEqual([]);
  });

  it("filtra pelo número, pelo nome e pelo título, sem acento nem maiúscula", () => {
    const alvos = alvosDaReferencia(estado(BLOCOS).doc, abnt);
    expect(filtrarAlvos(alvos, "").length).toBe(3);
    expect(filtrarAlvos(alvos, "tabela").map((a) => a.texto)).toEqual(["Tabela 1"]);
    expect(filtrarAlvos(alvos, "atendimento").map((a) => a.texto)).toEqual(["Figura 1"]);
    expect(filtrarAlvos(alvos, "quadro 1").map((a) => a.texto)).toEqual(["Quadro 1"]);
    expect(filtrarAlvos(alvos, "nada disso")).toEqual([]);
  });
});

describe("escolher o alvo", () => {
  it("põe a peça no lugar do que foi digitado, com o cursor depois dela", () => {
    const e = comCursor();
    const alvo = alvosDaReferencia(e.doc, abnt)[2];
    const tr = inserirReferenciaCruzada(e, e.selection.from, e.selection.to, alvo)!;
    const depois = e.apply(tr);
    expect(blocosDoEditor(depois.doc.toJSON())[0]).toEqual({ tipo: "paragrafo", trechos: [{ texto: "Veja: " }, { referenciaCruzada: { alvo: "tab" } }] });
    expect(depois.selection.from).toBeGreaterThan(e.selection.from);
  });

  it("o alvo sem identificador ganha um, na MESMA mudança (um Ctrl+Z desfaz as duas coisas)", () => {
    const e = comCursor();
    const quadro = alvosDaReferencia(e.doc, abnt)[1];
    expect(quadro.id).toBeNull();
    const tr = inserirReferenciaCruzada(e, e.selection.from, e.selection.to, quadro)!;
    // Uma transação só: o identificador novo e a peça entram juntos.
    const depois = e.apply(tr);
    const blocos = blocosDoEditor(depois.doc.toJSON());
    const ref = (blocos[0] as { trechos: Array<{ referenciaCruzada?: { alvo: string } }> }).trechos[1].referenciaCruzada!.alvo;
    expect(ref).toMatch(/^il-[a-z0-9]{8}$/);
    expect(blocos[2]).toMatchObject({ tipo: "figura", id: ref, especie: "quadro" });
    // Os outros identificadores ficam como estavam.
    expect(blocos[1]).toMatchObject({ id: "fig" });
    expect(blocos[3]).toMatchObject({ id: "tab" });
  });

  it("alvo que já tem identificador não ganha outro", () => {
    const e = comCursor();
    const fig = alvosDaReferencia(e.doc, abnt)[0];
    const depois = e.apply(inserirReferenciaCruzada(e, e.selection.from, e.selection.to, fig)!);
    expect((blocosDoEditor(depois.doc.toJSON())[1] as { id: string }).id).toBe("fig");
  });

  it("o alvo que não está mais onde estava não vira referência", () => {
    const e = comCursor();
    const alvo = { ...alvosDaReferencia(e.doc, abnt)[0], pos: 0 }; // aponta para o parágrafo
    expect(inserirReferenciaCruzada(e, e.selection.from, e.selection.to, alvo)).toBeNull();
  });

  it("trocar muda o alvo da peça; apagar tira a peça; uma peça só se troca onde há peça", () => {
    const e0 = comCursor();
    const alvos = alvosDaReferencia(e0.doc, abnt);
    const e1 = e0.apply(inserirReferenciaCruzada(e0, e0.selection.from, e0.selection.to, alvos[0])!);
    const pos = e1.doc.firstChild!.child(1) && 1 + e1.doc.firstChild!.child(0).nodeSize;
    expect(e1.doc.nodeAt(pos)!.type.name).toBe("referenciaCruzada");
    const e2 = e1.apply(trocarReferenciaCruzada(e1, pos, alvosDaReferencia(e1.doc, abnt)[2])!);
    expect(e2.doc.nodeAt(pos)!.attrs.alvo).toBe("tab");
    const e3 = e2.apply(apagarReferenciaCruzada(e2, pos)!);
    expect(blocosDoEditor(e3.doc.toJSON())[0]).toEqual(paragrafo("Veja: "));
    expect(trocarReferenciaCruzada(e0, 0, alvos[0])).toBeNull();
    expect(apagarReferenciaCruzada(e0, 0)).toBeNull();
  });

  it("clicar na peça a seleciona (e a seleção diz onde ela está e para onde aponta)", () => {
    const e0 = comCursor();
    const e1 = e0.apply(inserirReferenciaCruzada(e0, e0.selection.from, e0.selection.to, alvosDaReferencia(e0.doc, abnt)[0])!);
    const pos = 1 + e1.doc.firstChild!.child(0).nodeSize;
    expect(referenciaSelecionada(e1)).toBeNull();
    const e2 = e1.apply(e1.tr.setSelection(NodeSelection.create(e1.doc, pos)));
    expect(referenciaSelecionada(e2)).toEqual({ pos, alvo: "fig" });
  });
});

describe("as teclas da lista", () => {
  const tecla = (key: string, extra: Partial<KeyboardEvent> = {}) => ({ key, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...extra }) as KeyboardEvent;
  const alvos = alvosDaReferencia(estado(BLOCOS).doc, abnt);

  it("as setas andam (dando a volta), Enter e Tab escolhem", () => {
    const c = new ControleDaReferenciaCruzada();
    const escolhidos: string[] = [];
    c.abrirManual(alvos, { x: 0, y: 0, acima: 0 }, "inserir", null, (i) => i.tipo === "alvo" && escolhidos.push(i.alvo.texto));
    expect(c.estado.selecionado).toBe(0);
    expect(c.tecla(tecla("ArrowDown"))).toBe(true);
    expect(c.tecla(tecla("ArrowDown"))).toBe(true);
    expect(c.tecla(tecla("ArrowDown"))).toBe(true); // dá a volta
    expect(c.estado.selecionado).toBe(0);
    expect(c.tecla(tecla("ArrowUp"))).toBe(true);
    expect(c.estado.selecionado).toBe(2);
    expect(c.tecla(tecla("Enter"))).toBe(true);
    expect(escolhidos).toEqual(["Tabela 1"]);
  });

  it("Esc fecha a lista aberta à mão", () => {
    const c = new ControleDaReferenciaCruzada();
    c.abrirManual(alvos, null, "inserir", null, () => {});
    expect(c.tecla(tecla("Escape"))).toBe(true);
    expect(c.estado.aberta).toBe(false);
  });

  it("sem figuras e tabelas, a lista explica e o Enter segue como Enter", () => {
    const c = new ControleDaReferenciaCruzada();
    c.abrirManual([], null, "inserir", null, () => {});
    expect(c.estado.semAlvos).toBe(true);
    expect(c.estado.selecionado).toBe(-1);
    expect(c.tecla(tecla("Enter"))).toBe(false);
  });

  it("ao trocar, o alvo de agora vem marcado e escolhido, com “só o número” e “Apagar a referência” no fim", () => {
    const c = new ControleDaReferenciaCruzada();
    c.abrirManual(alvos, null, "trocar", { alvo: "tab" }, () => {});
    expect(c.estado.selecionado).toBe(2);
    expect(c.estado.itens.map((i) => i.tipo)).toEqual(["alvo", "alvo", "alvo", "soNumero", "apagar"]);
    expect(c.estado.itens[2]).toMatchObject({ atual: true });
  });

  it("Shift+Enter não escolhe (é quebra de linha)", () => {
    const c = new ControleDaReferenciaCruzada();
    c.abrirManual(alvos, null, "inserir", null, () => {});
    expect(c.tecla(tecla("Enter", { shiftKey: true }))).toBe(false);
  });
});

describe("os jeitos de abrir", () => {
  it("a barra “/” acha “Referência cruzada” por palavras parecidas, e o sinal de digitação não é o “&” (da APA)", () => {
    expect(buscarBlocos("referencia cruzada").map((b) => b.id)).toContain("referencia-cruzada");
    expect(buscarBlocos("cruzada").find((b) => b.id === "referencia-cruzada")!.pedir).toBe("referencia");
    expect(SINAL_DA_REFERENCIA).toBe("#");
    expect(SINAL_DA_REFERENCIA).not.toBe("&");
  });
});

describe("o que se digita no “#” não é achado nele mesmo (R27d-1)", () => {
  /** A lista com o cursor logo depois do "#…" que está escrito em `blocos`. */
  const combinam = (blocos: Bloco[], titulos = abnt) => {
    const { doc } = estado(blocos);
    let onde = -1;
    let digitado = "";
    doc.descendants((no, pos) => {
      const achado = no.isText && /#\p{L}+/u.exec(no.text!);
      if (achado) [onde, digitado] = [pos + achado.index + achado[0].length, achado[0]];
      return true;
    });
    return filtrarAlvos(semOQueSeDigita(doc, alvosDaReferencia(doc, titulos), onde, digitado), digitado.slice(1)).map((a) => a.texto);
  };
  const BANACH: Bloco[] = [{ tipo: "enunciado", especie: "teorema", trechos: t("Banach, 1922") }, { ...paragrafo("Toda contração tem um ponto fixo."), noEnunciado: true } as Bloco];

  it("num lema sem nome, o “#banach” escrito no começo do texto acha o teorema, e não o próprio lema", () => {
    const lema: Bloco[] = [{ tipo: "enunciado", especie: "lema", trechos: [] }, { ...paragrafo("Pelo #banach"), noEnunciado: true } as Bloco];
    expect(combinam([...BANACH, ...lema])).toEqual(["teorema 1"]);
    expect(combinam([...lema, ...BANACH])).toEqual(["teorema 2"]);
  });

  it("nem no nome de um lema, nem no título de uma figura, de um código ou de uma seção", () => {
    const outra: Bloco = { tipo: "figura", imagem: "y", titulo: t("O gráfico de Banach"), fonte: [] };
    expect(combinam([...BANACH, { tipo: "enunciado", especie: "lema", trechos: t("Do #banach") }, { ...paragrafo("Texto."), noEnunciado: true } as Bloco])).toEqual(["teorema 1"]);
    expect(combinam([{ tipo: "figura", imagem: "x", titulo: t("Do #banach"), fonte: [] }, outra])).toEqual(["Figura 2"]);
    expect(combinam([{ tipo: "codigo", codigo: "a\nb", numerarLinhas: true, titulo: t("Do #banach"), fonte: [] }, outra])).toEqual(["Figura 1"]);
    // Na APA, a seção não tem número, e o título dela está no texto da referência.
    expect(combinam([paragrafo("Texto."), { tipo: "titulo", nivel: 1, trechos: t("Do #banach") }, outra], apa)).toEqual(["Figura 1"]);
  });
});

describe("as seções, os apêndices e os anexos (R23)", () => {
  const titulo = (texto: string, nivel: 1 | 2 | 3 = 1): Bloco => ({ tipo: "titulo", nivel, trechos: texto ? t(texto) : [] });
  const TRABALHO: Bloco[] = [
    { tipo: "titulo", nivel: 1, doTrabalho: true, trechos: t("O título do trabalho"), excecoes: { "numerar sozinho": "não" } },
    paragrafo("Veja: "),
    titulo("Introdução"),
    { tipo: "tabela", id: "tab", linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t("Dados"), fonte: [] },
    titulo("Método"),
    titulo("Área de estudo", 2),
    titulo(""),
    { tipo: "referencias" },
    { tipo: "glossario", termos: [] },
    { tipo: "apendice", trechos: t("Roteiro") },
    { tipo: "anexo", trechos: t("Parecer") },
    { tipo: "indice", lista: "todos" },
  ];
  const titulos = comModelo(carregarModelo("abnt.txt"));
  titulos.mudarOTitulo("O título do trabalho");
  const lista = (blocos = TRABALHO, com = titulos) => alvosDaReferencia(estado(blocos).doc, com);

  it("vêm depois das figuras e tabelas, cada grupo com o nome, com o número, o título e o nível", () => {
    expect(lista().map((a) => [grupoDoAlvo(a), a.texto, a.titulo, a.nivel])).toEqual([
      ["Figuras e tabelas", "Tabela 1", "Dados", undefined],
      ["Seções", "seção 1", "Introdução", 1],
      ["Seções", "seção 2", "Método", 1],
      ["Seções", "seção 2.1", "Área de estudo", 2],
      ["Apêndices e anexos", "Apêndice A", "Roteiro", undefined],
      ["Apêndices e anexos", "Anexo A", "Parecer", undefined],
    ]);
  });

  it("a busca acha pelo número e pelo título, sem acento", () => {
    expect(filtrarAlvos(lista(), "2.1").map((a) => a.texto)).toEqual(["seção 2.1"]);
    expect(filtrarAlvos(lista(), "area").map((a) => a.texto)).toEqual(["seção 2.1"]);
    expect(filtrarAlvos(lista(), "secao").map((a) => a.texto)).toEqual(["seção 1", "seção 2", "seção 2.1"]);
    expect(filtrarAlvos(lista(), "roteiro").map((a) => a.texto)).toEqual(["Apêndice A"]);
  });

  it("o número igual ao digitado vem primeiro, e depois os que começam por ele (R27o-1, item 11)", () => {
    const um = (k: number): Bloco => ({ tipo: "figura", imagem: "x", titulo: t(`Figura de ${k}`), fonte: [] });
    const muitos: Bloco[] = [...Array.from({ length: 12 }, (_, i) => um(i + 1)), titulo("Um"), titulo("Um um", 2), titulo("Um dois", 2), titulo("Um dois um", 3), titulo("Dois"), titulo("Dois um", 2), titulo("Dois um um", 3), titulo("Versão 2.1 do programa")];
    expect(filtrarAlvos(lista(muitos), "2.1").map((a) => a.texto)).toEqual(["seção 2.1", "seção 2.1.1", "seção 1.2.1", "seção 3"]);
    expect(filtrarAlvos(lista(muitos), "2").slice(0, 4).map((a) => a.texto)).toEqual(["Figura 2", "seção 2", "seção 2.1", "seção 2.1.1"]);
    // Com palavras, a ordem é a do texto.
    expect(filtrarAlvos(lista(muitos), "figura").map((a) => a.texto)[0]).toBe("Figura 1");
  });

  /** O editor de verdade, com o cursor no fim do parágrafo. */
  const inserir = (indice: number) => {
    const e = estado(TRABALHO);
    const fim = e.doc.child(0).nodeSize + e.doc.child(1).content.size + 1;
    const alvo = alvosDaReferencia(e.doc, titulos)[indice];
    return e.apply(inserirReferenciaCruzada(e, fim, fim, alvo)!);
  };

  it("a seção, o apêndice e o anexo ganham o código só ao serem apontados, na mesma mudança", () => {
    for (const [indice, bloco] of [[3, 5], [4, 9], [5, 10]]) {
      const blocos = blocosDoEditor(inserir(indice).doc.toJSON());
      const ref = (blocos[1] as { trechos: Array<{ referenciaCruzada?: { alvo: string } }> }).trechos[1].referenciaCruzada!;
      expect(ref.alvo).toMatch(/^sec-[a-z0-9]{8}$/);
      expect(blocos.flatMap((b, i) => ("id" in b && b.id && b.tipo !== "tabela" ? [[i, b.id]] : []))).toEqual([[bloco, ref.alvo]]);
    }
  });

  it("“só o número” liga e desliga na peça, fica guardado e some da peça quando desligado; trocar o alvo o mantém", () => {
    const e = inserir(3);
    const pos = e.doc.child(0).nodeSize + e.doc.child(1).child(0).nodeSize + 1;
    const peca = (x: EditorState) => (blocosDoEditor(x.doc.toJSON())[1] as { trechos: Array<{ referenciaCruzada?: object }> }).trechos[1].referenciaCruzada;
    const so = e.apply(mostrarSoONumero(e, pos, true)!);
    expect(peca(so)).toMatchObject({ soNumero: true });
    const outra = so.apply(trocarReferenciaCruzada(so, pos, alvosDaReferencia(so.doc, titulos)[1])!);
    expect(peca(outra)).toMatchObject({ soNumero: true });
    expect(peca(so.apply(mostrarSoONumero(so, pos, false)!))).toEqual(peca(e));
    expect(mostrarSoONumero(e, 1, true)).toBeNull();
  });

  it("“só o número” só é oferecido quando o alvo tem número", () => {
    const abrir = (alvos: ReturnType<typeof lista>, alvo: string) => {
      const c = new ControleDaReferenciaCruzada();
      c.abrirManual(alvos, null, "trocar", { alvo }, () => {});
      return c.estado.itens.map((i) => i.tipo).filter((x) => x !== "alvo");
    };
    const comId = lista().map((a, i) => ({ ...a, id: `x${i}` }));
    expect(abrir(comId, "x3")).toEqual(["soNumero", "apagar"]);
    const naApa = lista(TRABALHO, apa).map((a, i) => ({ ...a, id: `x${i}` }));
    expect(naApa.map((a) => a.texto)).toContain("“Método”");
    expect(abrir(naApa, `x${naApa.findIndex((a) => a.texto === "“Método”")}`)).toEqual(["apagar"]);
    expect(abrir(comId, "sumiu")).toEqual(["apagar"]);
  });
});
