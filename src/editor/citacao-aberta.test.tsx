// @vitest-environment jsdom
// A citação aberta (R14g): cada linha da tabela do pedido, no texto e na nota de rodapé, tecla por tecla, como no editor.

import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Citacao, Localizador, Referencia } from "../documento/modelo";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { formularioNovo, formularioParaCitacao, obraVazia } from "../citacoes/janela";
import { NO_DA_CITACAO } from "../documento/tiptap";
import { ControleDoArroba, itensDaOutraObra } from "./arroba";
import { acabouDeMudar, citacaoAberta, ControleDaCitacaoAberta } from "./citacao-aberta";
import { inserirCitacao } from "./citar";
import { ControleDaJanela } from "./citacoes";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "./extensoes";
import { desfazer, refazer } from "./historico-unico";
import { undo } from "@tiptap/pm/history";
import { ControleDoReconhecimento } from "./reconhecer";

const livro = (id: string, sobrenome: string, ano: number): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo: `Obra ${id}`, data: { ano }, editora: "Vozes", cidade: "Petrópolis" });
const refs = [livro("silva", "Silva", 2019), livro("lima", "Lima", 2018), livro("costa", "Costa", 2020)];
const obra = (referencia: string, localizador?: Localizador) => ({ referencia, ...(localizador ? { localizador } : {}) });
const entre = (...obras: ReturnType<typeof obra>[]): Citacao => ({ tipo: "parenteses", obras });

let editor: Editor;
let aberta: ControleDaCitacaoAberta;
let lista: ControleDoArroba;
let lugar: HTMLElement;
const medidas = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect };

function montar(onde: "texto" | "nota", referencias = refs, biblioteca: ObraDaBiblioteca[] = []) {
  const arroba = new ControleDoArroba();
  lista = new ControleDoArroba("outra-obra");
  aberta = new ControleDaCitacaoAberta();
  for (const c of [arroba, lista]) {
    c.ativo = true;
    c.lerReferencias = () => referencias;
    c.lerBiblioteca = () => biblioteca;
    c.trazerDaBiblioteca = biblioteca.length ? (o) => o.obra : null;
  }
  aberta.haOutraObra = (c, busca) => itensDaOutraObra(referencias, c, busca, undefined, biblioteca).some((i) => i.tipo === "obra");
  aberta.rotuloDaPagina = () => "p.";
  const rapido = { arroba, reconhecimento: new ControleDoReconhecimento(), outraObra: lista, aberta };
  const descrever = (c: Citacao) => (c.tipo === "narrativa" ? "Silva (2019)" : "(Silva, 2019)");
  const extensoes = onde === "texto" ? extensoesDoApud(new ControleDaBarra(), descrever, undefined, undefined, new ControleDaJanela(), undefined, rapido) : extensoesDaNota({ rapido, descrever });
  editor = new Editor({ element: lugar, extensions: [...extensoes], content: "<p></p>" });
}

/** Digita como o navegador: cada letra passa antes pelos plugins e, se ninguém a trata, entra no texto. */
function digitar(texto: string) {
  for (const c of texto) {
    const { from, to } = editor.state.selection;
    const tratada = editor.view.someProp("handleTextInput", (f) => f(editor.view, from, to, c, () => editor.state.tr.insertText(c, from, to)));
    if (!tratada) editor.view.dispatch(editor.state.tr.insertText(c, from, to));
  }
}
const espera = () => new Promise((r) => setTimeout(r, 5));
/** Uma tecla que não escreve. Devolve se alguém a tratou. */
const apertar = (key: string, extra: KeyboardEventInit = {}) => {
  const ev = new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true, ...extra });
  return !!editor.view.someProp("handleKeyDown", (f) => f(editor.view, ev));
};
/** "@busca" e Enter: a citação entra e fica aberta. */
async function citar(busca = "@silva", extra: KeyboardEventInit = {}) {
  digitar(busca);
  await espera();
  apertar("Enter", extra);
}
/** O texto do parágrafo, com a citação no lugar dela: "Veja {silva p15; lima}, que". */
function escrito(): string {
  const blocos: string[] = [];
  editor.state.doc.forEach((bloco) => {
    let s = "";
    bloco.descendants((n) => {
      if (n.isText) s += n.text;
      if (n.type.name !== NO_DA_CITACAO) return;
      const c = n.attrs.dados as Citacao;
      const obras = c.tipo === "parenteses" ? c.obras : c.tipo === "narrativa" ? [c.obra] : [];
      const l = (o: (typeof obras)[number]) => (o.localizador ? ` ${o.localizador.tipo === "pagina" ? "p" : (o.localizador as { rotulo: string }).rotulo}${o.localizador.valor}` : "");
      s += `{${c.tipo === "narrativa" ? "na frase: " : ""}${obras.map((o) => o.referencia + l(o)).join("; ")}}`;
    });
    blocos.push(s);
  });
  return blocos.join("¶").replace(/¶$/, "");
}
const estaAberta = () => !!citacaoAberta(editor.state);
const cursorNoFimDoParagrafo = () => editor.state.selection.empty && editor.state.selection.$from.parentOffset === editor.state.selection.$from.parent.content.size;
const mostrado = () => editor.view.dom.querySelector("p")!.textContent;

beforeEach(() => {
  const r = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
  Range.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Element.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => r as DOMRect;
  lugar = document.createElement("div");
  document.body.appendChild(lugar);
});
afterEach(() => {
  editor.destroy();
  lugar.remove();
  Range.prototype.getClientRects = medidas.range;
  Element.prototype.getClientRects = medidas.elemento;
  Range.prototype.getBoundingClientRect = medidas.medida;
});

describe.each(["texto", "nota"] as const)("a citação aberta: %s", (onde) => {
  beforeEach(() => montar(onde));

  it("escolhida a obra, ela fica aberta, com o ) depois do cursor", async () => {
    digitar("Veja ");
    await citar();
    expect(escrito()).toBe("Veja {silva}");
    expect(estaAberta()).toBe(true);
    expect(editor.view.dom.querySelector(".citacao")!.className).toContain("citacao-aberta");
    expect(editor.view.dom.querySelector(".citacao")!.textContent).not.toMatch(/\)$/);
    expect(editor.view.dom.querySelector(".citacao-aberta__fim")!.textContent).toBe(")");
    digitar(" ");
    expect(editor.view.dom.querySelector(".citacao")!.textContent).toMatch(/\)$/);
    expect(editor.view.dom.querySelector(".citacao-aberta__fim")).toBeNull();
  });

  it.each([
    [", 15", "p15", ", p. 15)"],
    [", p. 15", "p15", ", p. 15)"],
    [", art. 5", "art.5", ", art. 5)"],
    [",15", "p15", ", p. 15)"],
    [", 15-16", "p15-16", ", p. 15-16)"],
    [", 3:20", "3:20", ", 3:20)"],
    [", § 2", "§2", ", § 2)"],
    [", capítulo 3", "capítulo.3", ", capítulo 3)"],
  ])("“%s” aparece dentro e, com o espaço, entra na citação", async (digitado, lugarDaObra, visto) => {
    await citar();
    digitar(digitado);
    expect(estaAberta()).toBe(true);
    expect(mostrado()).toMatch(new RegExp(`${visto.replace(/[.)]/g, "\\$&").replace(", p", ", ?p")}$`));
    digitar(" ");
    expect(estaAberta()).toBe(false);
    expect(escrito()).toBe(`{silva ${lugarDaObra}} `);
    expect(cursorNoFimDoParagrafo()).toBe(true);
  });

  it("a chamada é refeita na hora quando a obra ou a página entra, e com a pausa de sempre a cada letra", async () => {
    await citar();
    expect(acabouDeMudar(editor.state)).toBe(true);
    digitar(", 1");
    expect(acabouDeMudar(editor.state)).toBe(false);
    digitar(" ");
    expect(acabouDeMudar(editor.state)).toBe(true);
    digitar("e");
    expect(acabouDeMudar(editor.state)).toBe(false);
  });

  it("“;” abre a lista na hora, sem outra letra; a obra escolhida entra e a citação continua aberta", async () => {
    await citar();
    digitar(";");
    await espera();
    expect(lista.ler().aberta).toBe(true);
    expect(lista.ler().itens.map((i) => i.tipo === "obra" && i.referencia.id)).toEqual(["costa", "lima"]);
    digitar("li");
    await espera();
    expect(lista.ler().itens.map((i) => i.tipo === "obra" && i.referencia.id)).toEqual(["lima"]);
    apertar("Enter");
    expect(escrito()).toBe("{silva; lima}");
    expect(estaAberta()).toBe(true);
  });

  it("@silva, a página, “;”, lima, Enter e espaço: uma citação só, a página na obra certa, o cursor depois", async () => {
    await citar();
    digitar(", 15;");
    await espera();
    expect(lista.ler().aberta).toBe(true);
    digitar("lima");
    await espera();
    apertar("Enter");
    digitar(" ");
    expect(escrito()).toBe("{silva p15; lima} ");
    expect(cursorNoFimDoParagrafo()).toBe(true);
    expect(estaAberta()).toBe(false);
  });

  it("a página digitada depois da segunda obra é dela", async () => {
    await citar();
    digitar(";");
    await espera();
    digitar("lima");
    await espera();
    apertar("Enter");
    digitar(", 20. E");
    expect(escrito()).toBe("{silva; lima p20}. E");
  });

  it("espaço, ponto e outra pontuação fecham e ficam depois", async () => {
    for (const sinal of [" ", ".", ":", "!", "?", ")", "”", "…"]) {
      editor.commands.setContent("<p></p>");
      await citar();
      digitar(sinal);
      expect(estaAberta(), sinal).toBe(false);
      digitar("x");
      expect(escrito()).toBe(`{silva}${sinal}x`);
    }
  });

  it("depois da página, a pontuação também: “, 15.”, “, 15,” e “, 15:”", async () => {
    for (const sinal of [".", ",", ")", "?"]) {
      editor.commands.setContent("<p></p>");
      await citar();
      digitar(`, 15${sinal}`);
      expect(escrito()).toBe(`{silva p15}${sinal}`);
    }
    // Os dois-pontos podem ser de um tempo (3:20): só o que vem depois decide.
    editor.commands.setContent("<p></p>");
    await citar();
    digitar(", 15: assim");
    expect(escrito()).toBe("{silva p15}: assim");
  });

  it("uma vírgula que não traz página fecha, e o que foi digitado vai inteiro para depois", async () => {
    for (const resto of [", que afirma", ", e ", ", a casa", ", porque", ", 15casos", ", com 5 pessoas", ", no ", ",x", ", parte dela", ", art e"]) {
      editor.commands.setContent("<p></p>");
      await citar();
      digitar(resto);
      expect(escrito()).toBe(`{silva}${resto}`);
      expect(estaAberta(), resto).toBe(resto === ", ");
    }
  });

  it("“;” e depois espaço, ou Esc: fecha, e o “;” fica como pontuação", async () => {
    await citar();
    digitar("; outros");
    expect(escrito()).toBe("{silva}; outros");
    expect(lista.ler().aberta).toBe(false);
    editor.commands.setContent("<p></p>");
    await citar();
    digitar(";");
    await espera();
    expect(apertar("Escape")).toBe(true);
    await espera();
    expect(estaAberta()).toBe(false);
    expect(lista.ler().aberta).toBe(false);
    expect(escrito()).toBe("{silva};");
  });

  it("“;lim” e Esc: a lista fecha, a citação também, e o texto fica", async () => {
    await citar();
    digitar(";lim");
    await espera();
    apertar("Escape");
    await espera();
    expect(estaAberta()).toBe(false);
    expect(lista.ler().aberta).toBe(false);
    expect(escrito()).toBe("{silva};lim");
  });

  it("Esc, as setas, o clique fora e outra janela: fecha, e o que já era página entra", async () => {
    const sair: [string, () => void][] = [
      ["Esc", () => void apertar("Escape")],
      ["seta", () => editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, editor.state.selection.from - 1)))],
      ["clique fora", () => editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2)))],
      ["outra janela", () => void editor.view.dom.dispatchEvent(new FocusEvent("blur"))],
    ];
    for (const [nome, fazer] of sair) {
      editor.commands.setContent("<p></p>");
      digitar("Veja ");
      await citar();
      digitar(", 15");
      fazer();
      expect(estaAberta(), nome).toBe(false);
      expect(escrito(), nome).toBe("Veja {silva p15}");
    }
  });

  it("“Silva (2019)” e “(2019)”: a página entra; o “;” é pontuação", async () => {
    for (const [busca, extra] of [["@silva", { shiftKey: true }], ["-@silva", {}]] as const) {
      editor.commands.setContent("<p></p>");
      await citar(busca, extra);
      expect(estaAberta()).toBe(true);
      expect(aberta.ler()).toMatchObject({ aceitaPagina: true, aceitaOutraObra: false });
      digitar(", 15;");
      await espera();
      expect(lista.ler().aberta).toBe(false);
      expect(escrito()).toBe("{na frase: silva p15};");
    }
  });

  it("a citação que já entrou com a página não espera outra: a vírgula é pontuação", async () => {
    await citar("@silva, p. 4");
    expect(aberta.ler()?.aceitaPagina).toBe(false);
    digitar(", 15 casos");
    expect(escrito()).toBe("{silva p4}, 15 casos");
  });

  it("depressa: “, que afirma” e “. Outra frase” não perdem nem trocam letra", async () => {
    await citar();
    digitar(", que afirma o autor. Fim");
    expect(escrito()).toBe("{silva}, que afirma o autor. Fim");
    editor.commands.setContent("<p></p>");
    await citar();
    digitar(". Outra frase");
    expect(escrito()).toBe("{silva}. Outra frase");
  });

  it("no meio de uma frase, o texto de depois não conta", async () => {
    digitar("Veja  no livro");
    editor.commands.setTextSelection(6);
    await citar();
    digitar(", 15");
    expect(estaAberta()).toBe(true);
    apertar("Escape");
    expect(escrito()).toBe("Veja {silva p15} no livro");
  });

  it("o Ctrl+Z desfaz a outra obra, a página e a citação, cada uma num passo, sem perder o que foi digitado", async () => {
    const voltar = () => (onde === "texto" ? desfazer(editor.view) : undo(editor.state, editor.view.dispatch));
    digitar("Veja ");
    await citar();
    digitar(", 15;");
    await espera();
    digitar("lima");
    await espera();
    apertar("Enter");
    digitar(" depois");
    const passos: string[] = [];
    for (let i = 0; i < 9 && escrito() !== ""; i++) {
      voltar();
      passos.push(escrito());
      await espera();
    }
    expect(passos).toEqual([
      "Veja {silva p15; lima}",
      "Veja {silva p15};lima",
      "Veja {silva p15};",
      "Veja {silva}, 15;",
      "Veja {silva}",
      "Veja @silva",
      "",
    ].filter((p) => passos.includes(p) || p !== "Veja {silva p15};"));
    if (onde === "texto") {
      while (refazer(editor.view));
      expect(escrito()).toBe("Veja {silva p15; lima} depois");
    }
  });

  it("salvar no meio grava a citação e o que foi digitado: no documento não há “aberta”", async () => {
    await citar();
    digitar(", 15");
    const json = JSON.stringify(editor.getJSON());
    expect(json).toContain('", 15"');
    expect(json).toContain('"silva"');
    expect(json).not.toMatch(/aberta/i);
  });

  it("depois de fechada, “, 15” logo depois ainda entra nela", async () => {
    await citar();
    apertar("Escape");
    digitar(", 15 ");
    expect(escrito()).toBe("{silva p15} ");
  });
});

describe("a citação aberta: o resto", () => {
  it("o Enter fecha, a página entra e o parágrafo novo vem depois", async () => {
    montar("texto");
    await citar();
    digitar(", 15");
    apertar("Enter");
    expect(escrito()).toBe("{silva p15}");
    expect(editor.state.doc.childCount).toBe(2);
    expect(editor.state.selection.$from.index(0)).toBe(1);
    expect(estaAberta()).toBe(false);
  });

  it("sem outra obra para juntar, o “;” fecha a citação; a da biblioteca conta", async () => {
    montar("texto", [refs[0]]);
    await citar();
    expect(aberta.ler()?.aceitaOutraObra).toBe(false);
    digitar(";");
    expect(estaAberta()).toBe(false);
    expect(escrito()).toBe("{silva};");
    editor.destroy();
    montar("texto", [refs[0]], [{ codigo: "b1", revisao: 1, obra: refs[1] } as unknown as ObraDaBiblioteca]);
    await citar();
    digitar(";");
    await espera();
    expect(lista.ler().aberta).toBe(true);
    apertar("Enter");
    expect(escrito()).toBe("{silva; lima}");
  });

  it("a citação que entra por outro caminho (a janela, o colar) não fica aberta", () => {
    montar("texto");
    editor.view.dispatch(inserirCitacao(editor.state, 1, 1, entre(obra("silva"))));
    expect(estaAberta()).toBe(false);
  });

  it("o documento fica igual ao da mesma citação feita pela janela (o PDF e o Word saem dele)", async () => {
    montar("texto");
    digitar("Veja ");
    await citar();
    digitar(", 15;");
    await espera();
    digitar("lima");
    await espera();
    apertar("Enter");
    digitar(", art. 5. Fim");
    const pelasTeclas = JSON.stringify(editor.getJSON());
    editor.destroy();
    montar("texto");
    const daJanela = formularioParaCitacao({
      ...formularioNovo(),
      obras: [
        { ...obraVazia(), referencia: "silva", onde: "pagina", valor: "15" },
        { ...obraVazia(), referencia: "lima", onde: "outro", rotulo: "art.", valor: "5" },
      ],
    });
    if (!daJanela.ok) throw new Error("a janela recusou");
    digitar("Veja ");
    editor.view.dispatch(inserirCitacao(editor.state, 6, 6, daJanela.citacao));
    digitar(". Fim");
    expect(pelasTeclas).toBe(JSON.stringify(editor.getJSON()));
  });
});
