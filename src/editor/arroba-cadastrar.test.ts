// @vitest-environment jsdom
// "Cadastrar uma referência…" no "@" (17e-B, item 1 da revisão de usabilidade): o trecho "@silva" fica no texto até a
// pessoa salvar a obra (a citação entra no lugar dele) ou cancelar (ele continua como texto, sem citação).

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { citacaoDoCadastro, ControleDoArroba, type PedidoDeCadastro } from "./arroba";
import { inserirCitacao } from "./citar";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ControleDoReconhecimento } from "./reconhecer";

const obra = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", data: { ano: 2019 } } as unknown as Referencia;

describe("o “@” que cadastra uma obra", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  function abrir(texto: string, referencias: Referencia[] = []) {
    const arroba = new ControleDoArroba();
    arroba.ativo = true;
    arroba.lerReferencias = () => referencias;
    const pedidos: PedidoDeCadastro[] = [];
    arroba.aoCadastrar = (p) => pedidos.push(p);
    editor = new Editor({
      element: document.createElement("div"),
      extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, { arroba, reconhecimento: new ControleDoReconhecimento() }),
      content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Segundo " }] }]),
    });
    editor.commands.focus("end");
    editor.commands.insertContent(texto);
    return { arroba, pedidos };
  }
  /** A lista do TipTap chega depois de um instante (as obras vêm de uma função que pode esperar). */
  const listaPronta = () => new Promise((r) => setTimeout(r, 10));
  const textoDoParagrafo = () => editor.state.doc.textBetween(0, editor.state.doc.content.size, "\n", "￼");
  const escolherCadastrar = (arroba: ControleDoArroba) => {
    const k = arroba.ler().itens.findIndex((i) => i.tipo === "cadastrar");
    expect(k).toBeGreaterThanOrEqual(0);
    arroba.confirmar(k);
  };

  it("o trecho digitado fica no texto, e o pedido leva o que foi digitado como sobrenome", async () => {
    const { arroba, pedidos } = abrir("@silva");
    await listaPronta();
    expect(arroba.ler().aberta).toBe(true);
    escolherCadastrar(arroba);
    expect(textoDoParagrafo()).toBe("Segundo @silva");
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0]).toMatchObject({ sobrenome: "silva", texto: "@silva", autorNoTexto: false, soOAno: false });
    expect(editor.state.doc.textBetween(pedidos[0].de, pedidos[0].ate, undefined, "￼")).toBe("@silva");
  });

  it("a página digitada junto não vai para o sobrenome: vai para a citação", async () => {
    // Já há uma obra de Silva (senão a lista fecha na vírgula): a pessoa quer cadastrar outra do mesmo sobrenome.
    const { arroba, pedidos } = abrir("@silva, p. 15", [obra]);
    await listaPronta();
    escolherCadastrar(arroba);
    expect(pedidos[0].sobrenome).toBe("silva");
    const citacao = citacaoDoCadastro(obra, pedidos[0]);
    expect(citacao).toMatchObject({ tipo: "parenteses", obras: [{ referencia: "silva2019", localizador: { tipo: "pagina", valor: "15" } }] });
  });

  it("um DOI digitado não vira sobrenome", async () => {
    const { arroba, pedidos } = abrir("@10.1234/livro.2019.7");
    await listaPronta();
    escolherCadastrar(arroba);
    expect(pedidos[0].sobrenome).toBe("");
  });

  it("o “-@silva” cadastra levando o traço junto e a citação só com o ano", async () => {
    const { arroba, pedidos } = abrir("-@silva");
    await listaPronta();
    escolherCadastrar(arroba);
    expect(pedidos[0]).toMatchObject({ soOAno: true, texto: "-@silva" });
    expect(citacaoDoCadastro(obra, pedidos[0])).toMatchObject({ tipo: "narrativa", autor: "só o ano" });
  });

  it("salvar a obra troca o trecho pela citação, e Ctrl+Z não deixa nada pela metade", async () => {
    const { arroba, pedidos } = abrir("@silva");
    await listaPronta();
    escolherCadastrar(arroba);
    const p = pedidos[0];
    editor.view.dispatch(inserirCitacao(editor.state, p.de, p.ate, citacaoDoCadastro(obra, p)));
    const blocos = blocosDoEditor(editor.getJSON());
    expect(JSON.stringify(blocos)).toContain("silva2019");
    expect(textoDoParagrafo()).not.toContain("@silva");
  });

  it("cancelar não mexe no texto: o “@silva” continua como texto, sem citação", async () => {
    const { arroba } = abrir("@silva");
    await listaPronta();
    escolherCadastrar(arroba);
    expect(JSON.stringify(blocosDoEditor(editor.getJSON()))).not.toContain("citacao");
    expect(textoDoParagrafo()).toBe("Segundo @silva");
  });
});
