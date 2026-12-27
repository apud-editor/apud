// @vitest-environment jsdom
// R15c: o que o editor entrega às anotações. O editor de verdade, com o teclado e a área de transferência, e a loja de verdade.
// Cada caso olha as duas páginas: é na outra que um engano daqui aparece.

import { Extension } from "@tiptap/core";
import { Plugin, TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import type { LojaDasAnotacoes } from "../guardada";
import type { AnotacaoQueAparece, BlocoDaAnotacao, DonoDaPagina } from "../modelo";
import { blocoQueAparece } from "../mudancas";
import { comentar, duplicar, moverUmLugar, porCitacaoDaObra, tirarOsBlocos, transformar } from "./comandos";
import { citacao, daObra, disco, diz, dizem, doTrabalho, Mesa, obraDe, paginaDe, texto } from "./para-testes";

let abertas: Mesa[] = [];
afterEach(() => {
  for (const m of abertas) m.fechar();
  abertas = [];
});
const mesa = (loja: LojaDasAnotacoes, dono: DonoDaPagina, pagina?: string) => {
  const m = new Mesa(loja, dono, pagina);
  abertas.push(m);
  return m;
};
const semRepetir = (loja: LojaDasAnotacoes) => {
  const codigos = [...loja.atual()!.values()].flatMap((p) => p.blocos.map((b) => b.codigo));
  expect(new Set(codigos).size).toBe(codigos.length);
};

/** A obra "cndh" com estes blocos, e o trabalho "artigo" em que aparecem os pedidos. */
async function duasPaginas(blocos: BlocoDaAnotacao[], aparecem: string[] = [], outros: BlocoDaAnotacao[] = []) {
  const d = disco();
  const loja = await d.abrir();
  const obra = loja.criarPagina(daObra("cndh"), blocos)!.codigo;
  const trabalho = loja.criarPagina(doTrabalho("artigo"), [...aparecem.map((c) => blocoQueAparece(loja.atual()!, c)!), ...outros])!.codigo;
  return { ...d, loja, obra, trabalho };
}
const abrirAsDuas = (x: Awaited<ReturnType<typeof duasPaginas>>) => ({ daObra: mesa(x.loja, daObra("cndh"), x.obra), doTrabalho: mesa(x.loja, doTrabalho("artigo"), x.trabalho) });

describe("a tabela do que o editor entrega", () => {
  describe("1. nunca há dois blocos com o mesmo código, e a página nunca para de ser gravada", () => {
    it.each<[string, (m: Mesa) => void, string[]]>([
      ["Enter no meio", (m) => m.cursor(0, 5).tecla("Enter"), ["Uma f", "rase só"]],
      ["Enter no fim", (m) => m.cursor(0).tecla("Enter").escrever("outra"), ["Uma frase só", "outra"]],
      ["duplicar", (m) => m.view.dispatch(duplicar(m.editor.state, 0)!), ["Uma frase só", "Uma frase só"]],
      ["copiar e colar embaixo", (m) => { const c = m.selecionar(0).copiar(); m.cursor(1).colar(c); }, ["Uma frase só", "Uma frase só"]],
      ["colar duas vezes o recortado", (m) => { const c = m.selecionar(0).recortar(); m.colar(c).tecla("Enter").colar(c); }, ["Uma frase só", "Uma frase só"]],
      ["colar parágrafos no meio", (m) => m.cursor(0, 3).colar("um\ndois"), ["Uma", "um", "dois", " frase só"]],
    ])("%s", async (_, fazer, certo) => {
      const x = await duasPaginas([texto("a1", "Uma frase só")], ["a1"]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      fazer(m);
      expect(m.diz).toEqual(certo);
      expect(m.naLoja).toEqual(certo);
      semRepetir(x.loja);
      await x.loja.gravando();
      expect(x.loja.erroAoGravar()).toBeNull();
      expect(dizem(await x.abrir(), x.obra)).toEqual(certo);
      // No trabalho, continua uma só, e diz o mesmo que o bloco dela.
      const dela = x.loja.atual()!.get(x.obra)!.blocos.find((b) => b.codigo === "a1")!;
      expect(t.diz).toEqual([`→ ${diz(dela)}`]);
      expect(t.naLoja).toEqual(t.diz);
    });
  });

  describe("2. o código fica com o texto", () => {
    it("Enter no começo: a linha vazia entra em cima, e a anotação continua inteira no trabalho", async () => {
      const x = await duasPaginas([texto("a1", "A conclusão")], ["a1"]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      m.cursor(0, 0).tecla("Enter");
      expect(m.naLoja).toEqual(["", "A conclusão"]);
      expect(m.codigos[1]).toBe("a1");
      expect(t.diz).toEqual(["→ A conclusão"]);
      // O cursor desce com o texto.
      m.escrever("X");
      expect(t.diz).toEqual(["→ XA conclusão"]);
    });
    it("Backspace no começo, com uma linha vazia em cima: some a vazia", async () => {
      const x = await duasPaginas([texto("a0", ""), texto("a1", "A conclusão")], ["a1"]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      m.cursor(1, 0).tecla("Backspace");
      expect(m.codigos[0]).toBe("a1");
      expect(t.diz).toEqual(["→ A conclusão"]);
    });
    it("colar no começo empurra o texto, com o código dele", async () => {
      const x = await duasPaginas([texto("a1", "A conclusão")], ["a1"]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      m.cursor(0, 0).colar({ "text/html": "<p>um</p><p>dois</p>", "text/plain": "um\ndois" });
      expect(m.naLoja).toEqual(["um", "dois", "A conclusão"]);
      expect(t.diz).toEqual(["→ A conclusão"]);
    });
    it("trocar o tipo, ir e voltar de citação: é sempre a mesma anotação", async () => {
      const x = await duasPaginas([texto("a1", "A conclusão")], ["a1"]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      m.view.dispatch(transformar(m.editor.state, 0, "citacao")!);
      expect(t.diz).toEqual(["→ “A conclusão”"]);
      m.view.dispatch(transformar(m.editor.state, 0, "tarefa")!);
      expect(t.diz).toEqual(["→ [ ] A conclusão"]);
      expect(m.codigos[0]).toBe("a1");
    });
  });

  describe("3. a citação nova de uma obra, na página do trabalho", () => {
    it("entra na obra uma vez só, por mais que se escreva, com o cursor no lugar", async () => {
      const x = await duasPaginas([texto("a1", "já havia")]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("cndh"))!);
      t.escrever("O trecho novo");
      expect(t.diz).toEqual(["→ “O trecho novo”"]);
      expect(m.diz).toEqual(["já havia", "“O trecho novo”"]);
      const { $from } = t.editor.state.selection;
      expect([$from.parent.type.name, $from.parentOffset]).toEqual(["trecho", 13]);
    });
    it("numa obra sem página, a página nasce", async () => {
      const x = await duasPaginas([texto("a1", "x")]);
      const { doTrabalho: t } = abrirAsDuas(x);
      t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("outra"))!);
      expect(paginaDe(x.loja, "outra")).toBeUndefined();
      t.escrever("abc");
      expect(dizem(x.loja, paginaDe(x.loja, "outra")?.codigo)).toEqual(["“abc”"]);
    });
    it("o Ctrl+Z tira daqui e de lá, e o que a loja devolveu não é um passo dele", async () => {
      const x = await duasPaginas([texto("a1", "já havia")], [], [texto("t1", "Plano")]);
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      t.cursor(1);
      t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("cndh"))!);
      t.escrever("abc");
      t.desfazer();
      expect(t.diz).toEqual(["Plano", "→ “”"]);
      expect(m.diz).toEqual(["já havia", "“”"]);
      t.desfazer();
      expect(t.diz).toEqual(["Plano"]);
      expect(m.diz).toEqual(["já havia"]);
      t.refazer().refazer();
      expect(t.diz).toEqual(["Plano", "→ “abc”"]);
      expect(m.diz).toEqual(["já havia", "“abc”"]);
      semRepetir(x.loja);
    });
    it("uma colada inteira se desfaz de uma vez, também na obra", async () => {
      const x = await duasPaginas([texto("a1", "já havia")]);
      const outra = mesa(x.loja, doTrabalho("tese"));
      outra.view.dispatch(transformar(outra.editor.state, 0, "citacao")!);
      outra.escrever("sem obra");
      const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
      t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("cndh"))!);
      t.colar("o trecho");
      expect(m.diz).toEqual(["já havia", "“o trecho”"]);
      t.desfazer().desfazer();
      expect(m.diz).toEqual(["já havia"]);
      expect(outra.diz).toEqual(["“sem obra”"]);
    });
  });

  describe("4. escolher a obra e desistir", () => {
    it("sem texto, nada vai para a obra, e nenhuma página nasce", async () => {
      const x = await duasPaginas([texto("a1", "x")]);
      const { doTrabalho: t } = abrirAsDuas(x);
      t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("outra"))!);
      t.tecla("Backspace");
      expect(t.diz).toEqual([]);
      expect(paginaDe(x.loja, "outra")).toBeUndefined();
    });
    it("escrita, apagada e tirada: sai da obra também, e a página criada só para ela", async () => {
      const x = await duasPaginas([texto("a1", "x")]);
      const { doTrabalho: t } = abrirAsDuas(x);
      t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("outra"))!);
      t.escrever("ab");
      t.view.dispatch(t.editor.state.tr.delete(2, 4));
      expect(dizem(x.loja, paginaDe(x.loja, "outra")?.codigo)).toEqual(["“”"]);
      t.tecla("Backspace");
      expect(t.diz).toEqual([]);
      expect(paginaDe(x.loja, "outra")).toBeUndefined();
      await x.loja.gravando();
      expect(x.arquivos.size).toBe(2);
    });
  });

  describe("5. um bloco ligado, posto na página de uma obra", () => {
    it("vira uma anotação própria dela, e a citação continua dizendo de onde veio", async () => {
      const x = await duasPaginas([texto("a1", "uma ideia"), citacao("a2", "um trecho")], ["a1", "a2"]);
      const { doTrabalho: t } = abrirAsDuas(x);
      const copiado = t.selecionar(0, 1).copiar();
      const outra = mesa(x.loja, daObra("outra")).colar(copiado);
      expect(outra.naLoja).toEqual(["uma ideia", "“um trecho”"]);
      const blocos = x.loja.atual()!.get(outra.pagina!)!.blocos;
      expect(blocos.every((b) => b.tipo !== "aparece")).toBe(true);
      expect((blocos[1] as AnotacaoQueAparece).obra.codigo).toBe("cndh");
      semRepetir(x.loja);
    });
  });
});

describe("as duas páginas abertas", () => {
  it("mudar o comentário numa muda na outra, sem entrar no Ctrl+Z dela", async () => {
    const x = await duasPaginas([citacao("a1", "trecho", "bom")], ["a1"], [texto("t1", "Plano")]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    t.cursor(1).escrever("!");
    m.cursor(0, -1, "comentario").escrever(" mesmo");
    expect(t.diz).toEqual(["→ “trecho” (bom mesmo)", "Plano!"]);
    t.desfazer();
    expect(t.diz).toEqual(["→ “trecho” (bom mesmo)", "Plano"]);
    t.cursor(0, 0).escrever("O ");
    expect(m.diz).toEqual(["“O trecho” (bom mesmo)"]);
  });
  it("com a outra fechada, ela diz o mesmo ao abrir, também do disco", async () => {
    const x = await duasPaginas([citacao("a1", "trecho")], ["a1"]);
    const m = mesa(x.loja, daObra("cndh"), x.obra);
    m.view.dispatch(comentar(m.editor.state, 0)!);
    m.escrever("importante");
    expect(mesa(x.loja, doTrabalho("artigo"), x.trabalho).diz).toEqual(["→ “trecho” (importante)"]);
    await x.loja.gravando();
    expect(dizem(await x.abrir(), x.trabalho)).toEqual(["→ “trecho” (importante)"]);
  });
  it("apagada na obra, fica só no trabalho; o Ctrl+Z na obra liga de novo", async () => {
    const x = await duasPaginas([texto("a1", "fica"), citacao("a2", "trecho")], ["a2"]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    m.view.dispatch(tirarOsBlocos(m.editor.state, 1, 1));
    expect(t.diz).toEqual(["“trecho”"]);
    expect(t.editor.state.doc.child(0).attrs).toMatchObject({ anotacao: null, soltaDe: "a2" });
    m.desfazer();
    expect(m.diz).toEqual(["fica", "“trecho”"]);
    expect(t.diz).toEqual(["→ “trecho”"]);
  });
  it("tirada do trabalho, continua na obra; o Ctrl+Z a traz de volta ligada", async () => {
    const x = await duasPaginas([citacao("a1", "trecho")], ["a1"]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    t.view.dispatch(tirarOsBlocos(t.editor.state, 0, 0));
    expect([t.diz, m.diz]).toEqual([[], ["“trecho”"]]);
    t.desfazer();
    expect(t.diz).toEqual(["→ “trecho”"]);
    expect(m.diz).toEqual(["“trecho”"]);
  });
});

describe("a página nasce com a primeira letra", () => {
  it("abrir e mexer sem escrever não grava nada", async () => {
    const d = disco();
    const loja = await d.abrir();
    const m = mesa(loja, daObra("cndh")).tecla("Enter").tecla("Enter");
    expect(loja.atual()!.size).toBe(0);
    m.escrever("a");
    expect(loja.atual()!.size).toBe(1);
    m.escrever("bc");
    expect(m.naLoja).toEqual(["", "", "abc"]);
    await loja.gravando();
    expect(d.arquivos.size).toBe(1);
  });
  it("escrever, apagar tudo e sair também não deixa uma página vazia", async () => {
    const d = disco();
    const loja = await d.abrir();
    const m = mesa(loja, daObra("cndh")).escrever("- ");
    expect(m.naLoja).toEqual(["- "]);
    m.fechar();
    expect(loja.atual()!.size).toBe(0);
    await loja.gravando();
    expect(d.arquivos.size).toBe(0);
  });
});

describe("escrever", () => {
  it.each([
    ["# Um", ["# Um"]],
    ["## Um", ["## Um"]],
    ["- Um", ["- Um"]],
    ["1. Um", ["1. Um"]],
    ["[ ] Um", ["[ ] Um"]],
    ["> Um", ["“Um”"]],
    ["---Um", ["---", "Um"]],
    ["Um # dois", ["Um # dois"]],
  ])("o sinal no começo da linha: %j", async (letras, certo) => {
    const m = mesa(await disco().abrir(), daObra("cndh")).escrever(letras);
    expect(m.diz).toEqual(certo);
    expect(m.naLoja).toEqual(certo);
  });
  it("Enter numa lista cria outro item; vazio, volta a texto", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh")).escrever("- um").tecla("Enter").escrever("dois").tecla("Enter").tecla("Enter").escrever("fora");
    expect(m.diz).toEqual(["- um", "- dois", "fora"]);
  });
  it("um texto inteiro só pelo teclado", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh"))
      .escrever("# Leitura").tecla("Enter")
      .escrever("Uma conclusão.").tecla("Enter")
      .escrever("> O trecho").tecla("Enter")
      .escrever("[ ] Rever").tecla("Enter").tecla("Enter")
      .escrever("Fim").tecla("ArrowUp", { altKey: true });
    expect(m.naLoja).toEqual(["# Leitura", "Uma conclusão.", "“O trecho”", "Fim", "[ ] Rever"]);
    m.escrever("!");
    expect(m.naLoja?.[3]).toBe("Fim!");
  });
  it("Ctrl+N também é o negrito, como no Word em português (R24)", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh")).escrever("a").tecla("n", { ctrlKey: true }).escrever("n");
    expect(m.loja.atual()!.get(m.pagina!)!.blocos[0]).toMatchObject({ texto: [{ texto: "a" }, { texto: "n", marcas: ["negrito"] }] });
  });
  it("Ctrl+B, Ctrl+I e Ctrl+U", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh")).escrever("a");
    for (const [t, letra] of [["b", "n"], ["i", "i"], ["u", "s"]]) m.tecla(t, { ctrlKey: true }).escrever(letra).tecla(t, { ctrlKey: true });
    expect(m.loja.atual()!.get(m.pagina!)!.blocos[0]).toMatchObject({ texto: [{ texto: "a" }, { texto: "n", marcas: ["negrito"] }, { texto: "i", marcas: ["italico"] }, { texto: "s", marcas: ["sublinhado"] }] });
  });
  it("escrever por cima de vários blocos: a anotação das pontas continua a mesma", async () => {
    const x = await duasPaginas([texto("a1", "primeira"), citacao("a2", "meio"), texto("a3", "última")], ["a1", "a2", "a3"]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    const doc = m.editor.state.doc;
    m.view.dispatch(m.editor.state.tr.setSelection((m.editor.state.selection.constructor as typeof import("@tiptap/pm/state").TextSelection).create(doc, 4, doc.content.size - 2 - 4)));
    m.escrever("X");
    expect(m.diz).toEqual(["priXima"]);
    expect(t.diz).toEqual(["→ priXima", "“meio”", "última"]);
    m.desfazer();
    expect(m.diz).toEqual(["primeira", "“meio”", "última"]);
    expect(t.diz).toEqual(["→ primeira", "→ “meio”", "→ última"]);
  });
  it("mover e desfazer volta com o cursor no lugar", async () => {
    const x = await duasPaginas([texto("a1", "um"), texto("a2", "dois")]);
    const { daObra: m } = abrirAsDuas(x);
    m.cursor(1, 2);
    m.view.dispatch(moverUmLugar(m.editor.state, 1, 1, "cima")!);
    expect(m.naLoja).toEqual(["dois", "um"]);
    expect(m.editor.state.selection.$from.parent.textContent).toBe("dois");
    m.desfazer();
    expect(m.naLoja).toEqual(["um", "dois"]);
    expect([m.editor.state.selection.$from.parent.textContent, m.editor.state.selection.$from.parentOffset]).toEqual(["dois", 2]);
  });
});

describe("copiar, recortar e colar blocos", () => {
  const recortarNaObra = async () => {
    const x = await duasPaginas([texto("a1", "ideia"), citacao("a2", "trecho", "nota")], ["a2"]);
    const abertas = abrirAsDuas(x);
    return { x, ...abertas };
  };
  it("na página do trabalho, a que está na obra vem ligada", async () => {
    const x = await duasPaginas([texto("a1", "ideia"), citacao("a2", "trecho")]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    t.colar(m.selecionar(0, 1).copiar());
    expect(t.naLoja).toEqual(["→ ideia", "→ “trecho”"]);
    expect(m.naLoja).toEqual(["ideia", "“trecho”"]);
    t.cursor(0).escrever("!");
    expect(m.diz[0]).toBe("ideia!");
  });
  it("a citação recortada da obra e colada no trabalho volta ao fim da página da obra e aparece aqui", async () => {
    const x = await duasPaginas([citacao("a1", "trecho"), texto("a2", "ideia")]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    const c = m.selecionar(0).recortar();
    expect(m.naLoja).toEqual(["", "ideia"]);
    t.colar(c);
    expect(t.naLoja).toEqual(["→ “trecho”"]);
    expect(m.diz).toEqual(["", "ideia", "“trecho”"]);
    expect(m.codigos[2]).toBe("a1");
  });
  it("recortada e colada noutro ponto da obra: os trabalhos se ligam de novo", async () => {
    const { daObra: m, doTrabalho: t, x } = await recortarNaObra();
    const c = m.selecionar(1).recortar();
    expect(t.diz).toEqual(["“trecho” (nota)"]);
    m.cursor(0, 0).tecla("Enter").cursor(0).colar(c);
    expect(m.naLoja?.slice(0, 2)).toEqual(["“trecho” (nota)", "ideia"]);
    expect(t.diz).toEqual(["→ “trecho” (nota)"]);
    semRepetir(x.loja);
  });
  it("recortada para outra obra: continua dizendo de onde veio, lá e no trabalho", async () => {
    const { daObra: m, doTrabalho: t, x } = await recortarNaObra();
    const outra = mesa(x.loja, daObra("outra")).colar(m.selecionar(1).recortar());
    expect((outra.blocos[0] as AnotacaoQueAparece).obra?.codigo).toBe("cndh");
    expect((t.blocos[0] as AnotacaoQueAparece).obra?.codigo).toBe("cndh");
  });
  it("de um trabalho para outro: ligada se ainda está na obra, e só daqui se foi apagada lá", async () => {
    const x = await duasPaginas([citacao("a1", "fica"), citacao("a2", "sai")], ["a1", "a2"]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    m.view.dispatch(tirarOsBlocos(m.editor.state, 1, 1));
    const tese = mesa(x.loja, doTrabalho("tese")).colar(t.selecionar(0, 1).copiar());
    expect(tese.naLoja).toEqual(["→ “fica”", "“sai”"]);
    expect((tese.blocos[1] as AnotacaoQueAparece).obra?.codigo).toBe("cndh");
    expect(m.naLoja).toEqual(["“fica”"]);
  });
  it("fora do programa, sai como texto comum", async () => {
    const x = await duasPaginas([texto("a1", "Título", "titulo"), texto("a2", "um", "item"), citacao("a3", "trecho", "nota")]);
    const { daObra: m } = abrirAsDuas(x);
    const c = m.selecionar(0, 2).copiar();
    expect(c["text/plain"]).toBe("Título\num\ntrecho\nnota");
    expect(c["text/html"].replace(/^<div [^>]*>/, "")).toBe("<h1>Título</h1><ul><li>um</li></ul><p>trecho</p><p>nota</p></div>");
  });
  it("blocos estragados na área de transferência colam como texto", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh")).colar({ "text/html": `<div data-anotacoes="%7B%22blocos%22%3A3%7D"><p>oi</p></div>`, "text/plain": "oi" });
    expect(m.naLoja).toEqual(["oi"]);
  });
  it("num bloco de citação, sem formatação e remendado", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh")).escrever("> ").colar({ "text/html": "<p><b>a popula-</b><br>ção</p>", "text/plain": "a popula-\r\nção em\r\nsituação\r\n\r\nde rua" });
    expect(m.loja.atual()!.get(m.pagina!)!.blocos[0]).toMatchObject({ tipo: "citacao", trecho: [{ texto: "a população em situação\nde rua" }] });
  });
  it("numa linha, cola com a formatação, as listas e os títulos", async () => {
    const m = mesa(await disco().abrir(), daObra("cndh")).colar({ "text/html": "<h1>T</h1><p>um <b>dois</b></p><ol><li>a</li><li>b</li></ol>", "text/plain": "x" });
    expect(m.naLoja).toEqual(["# T", "um dois", "1. a", "1. b"]);
    expect(m.loja.atual()!.get(m.pagina!)!.blocos[1]).toMatchObject({ texto: [{ texto: "um " }, { texto: "dois", marcas: ["negrito"] }] });
  });
  it("colar por cima do que está selecionado se desfaz de uma vez", async () => {
    const x = await duasPaginas([texto("a1", "um"), texto("a2", "dois")], ["a2"]);
    const { daObra: m, doTrabalho: t } = abrirAsDuas(x);
    m.selecionar(0, 1).colar("três");
    expect(m.diz).toEqual(["três"]);
    m.desfazer();
    expect(m.diz).toEqual(["um", "dois"]);
    expect(t.diz).toEqual(["→ dois"]);
  });
});

// Achado no Chrome (R15c): o acento do teclado chega em duas partes ("´" e depois "É"), e a volta da loja no meio delas
// escrevia "´É".
describe("a letra que ainda se monta (os acentos do teclado)", () => {
  const comUmaCitacaoNova = async () => {
    const x = await duasPaginas([texto("a1", "já havia")]);
    const { doTrabalho: t } = abrirAsDuas(x);
    t.view.dispatch(porCitacaoDaObra(t.editor.state, obraDe("cndh"))!);
    return { ...x, t };
  };
  const compor = (m: Mesa, sim: boolean) => {
    (m.view as unknown as { input: { composing: boolean } }).input.composing = sim;
    if (!sim) m.view.dom.dispatchEvent(new Event("compositionend", { bubbles: true }));
  };
  const trocar = (m: Mesa, letra: string) => {
    const { from } = m.editor.state.selection;
    m.view.dispatch(m.editor.state.tr.insertText(letra, from - 1, from));
  };

  it("nada vai nem volta até ela ficar pronta; pronta, vai uma vez só", async () => {
    const { loja, t: mesa } = await comUmaCitacaoNova();
    const antes = loja.atual()!;
    compor(mesa, true);
    mesa.view.dispatch(mesa.editor.state.tr.insertText("´"));
    expect(loja.atual()).toBe(antes);
    trocar(mesa, "É");
    compor(mesa, false);
    await new Promise((f) => setTimeout(f, 60));
    expect(mesa.diz[0]).toBe("→ “É”");
    expect(mesa.naLoja![0]).toBe("→ “É”");
    mesa.escrever(" a");
    expect(mesa.naLoja![0]).toBe("→ “É a”");
    expect([...loja.atual()!.values()].filter((p) => p.dono.tipo === "obra").flatMap((p) => p.blocos)).toHaveLength(2);
  });

  it("quem troca de página no meio dela não perde o que escreveu", async () => {
    const { loja, obra, t: mesa } = await comUmaCitacaoNova();
    compor(mesa, true);
    mesa.view.dispatch(mesa.editor.state.tr.insertText("´"));
    trocar(mesa, "É");
    mesa.fechar();
    expect(dizem(loja, obra)![1]).toBe("“É”");
  });
});

// Achado pelo Projeto no PR 280, com muitos sorteios (`ao-acaso.test.ts`); aqui, passo a passo.
describe("a página da obra que volta dizendo outra coisa", () => {
  const abrirVazia = async () => {
    const x = await duasPaginas([citacao("a1", "O trecho de antes")], ["a1"]);
    return { x, ...abrirAsDuas(x) };
  };

  it("cada um fica com o seu texto, e o do trabalho passa a ser só dele", async () => {
    const { x, doTrabalho: t } = await abrirVazia();
    const copia = x.loja.atual()!.get(x.trabalho)!.blocos;
    // A página da obra some, com o trabalho ainda ligado; e volta com outro texto no mesmo bloco.
    x.loja.mudar((a) => ({ anotacoes: new Map([...a].filter(([c]) => c !== x.obra)), valor: null }));
    x.loja.criarPagina(daObra("cndh"), [citacao("a1", "O trecho mudado")]);
    expect(t.diz).toEqual(["“O trecho de antes”"]);
    expect(x.loja.atual()!.get(x.trabalho)!.blocos[0]).toMatchObject({ codigo: copia[0].codigo, tipo: "citacao", soltaDe: "a1" });
    expect(dizem(x.loja, paginaDe(x.loja, "cndh")!.codigo)).toEqual(["“O trecho mudado”"]);
  });

  it("dizendo o mesmo, continua ligada", async () => {
    const { x, doTrabalho: t } = await abrirVazia();
    x.loja.mudar((a) => ({ anotacoes: new Map([...a].filter(([c]) => c !== x.obra)), valor: null }));
    x.loja.criarPagina(daObra("cndh"), [citacao("a1", "O trecho de antes")]);
    expect(t.diz).toEqual(["→ “O trecho de antes”"]);
  });

  it("a que volta no trabalho por um Ctrl+Z, com a página da obra já apagada, não fica ligada ao nada", async () => {
    const { x, doTrabalho: t } = await abrirVazia();
    t.view.dispatch(tirarOsBlocos(t.editor.state, 0, 0));
    x.loja.mudar((a) => ({ anotacoes: new Map([...a].filter(([c]) => c !== x.obra)), valor: null }));
    t.desfazer();
    expect(t.diz).toContain("“O trecho de antes”");
    // A obra ganha uma página nova, sem ela: a do trabalho continua só dele.
    const nova = x.loja.criarPagina(daObra("cndh"), [citacao("b1", "Outro trecho")])!.codigo;
    expect(t.diz).toContain("“O trecho de antes”");
    // E, se ela voltar à obra dizendo o mesmo, as duas se ligam de novo.
    x.loja.mudarBlocos(nova, [citacao("b1", "Outro trecho"), citacao("a1", "O trecho de antes")]);
    expect(t.diz).toContain("→ “O trecho de antes”");
  });

  it("também quando quem a traz é o “Desfazer” de apagar a página", async () => {
    const { x, doTrabalho: t } = await abrirVazia();
    const apagada = x.loja.apagarPagina(x.obra)!;
    // Um Ctrl+Z no trabalho, nesse meio-tempo, trouxe a versão de antes.
    x.loja.mudar((a) => {
      const p = a.get(x.trabalho)!;
      return { anotacoes: new Map(a).set(x.trabalho, { ...p, blocos: p.blocos.map((b) => (b.tipo === "aparece" ? { ...b, copia: { tipo: "citacao" as const, trecho: [{ texto: "Uma versão antiga" }] } } : b)) }), valor: null };
    });
    expect(apagada.desfazer()).toBe(true);
    expect(t.diz).toEqual(["“Uma versão antiga”"]);
    expect(dizem(x.loja, x.obra)).toEqual(["“O trecho de antes”"]);
  });
});

describe("com a página toda selecionada e nada escrito nela", () => {
  // Sem este limite, um erro aqui não falharia: ficaria rodando até acabar a memória.
  const comLimite = () => {
    let voltas = 0;
    const appendTransaction = () => {
      if (++voltas > 200) throw new Error("uma volta sem fim");
      return null;
    };
    return Extension.create({ name: "limite", addProseMirrorPlugins: () => [new Plugin({ appendTransaction })] });
  };
  // Do começo da primeira linha ao fim da última, como com o mouse.
  const selecionarTudo = (m: Mesa) => {
    const { doc, tr } = m.editor.state;
    m.view.dispatch(tr.setSelection(TextSelection.create(doc, 1, doc.content.size - 1)));
  };
  const vazia = async () => {
    const loja = await disco().abrir();
    const pagina = loja.criarPagina(daObra("cndh"), [texto("a1", "Uma ideia"), texto("a2", "")])!.codigo;
    const m = new Mesa(loja, daObra("cndh"), pagina, { mais: [comLimite()] });
    m.view.dispatch(m.editor.state.tr.delete(1, 1 + "Uma ideia".length));
    selecionarTudo(m);
    return m;
  };

  it("mudar o tipo de uma linha não congela, e os códigos ficam", async () => {
    const m = await vazia();
    m.view.dispatch(transformar(m.editor.state, 0, "titulo")!);
    expect(m.editor.state.doc.firstChild!.attrs.tipo).toBe("titulo");
    expect(m.codigos).toEqual(["a1", "a2"]);
  });

  it("um Ctrl+Z que deixa a página sem texto também não", async () => {
    const loja = await disco().abrir();
    const pagina = loja.criarPagina(daObra("cndh"), [texto("a1", ""), texto("a2", "")])!.codigo;
    const m = new Mesa(loja, daObra("cndh"), pagina, { mais: [comLimite()] });
    m.view.dispatch(m.editor.state.tr.insertText("abc", 1));
    selecionarTudo(m);
    m.desfazer();
    expect(m.editor.state.doc.textContent).toBe("");
    expect(m.codigos).toEqual(["a1", "a2"]);
  });
});
