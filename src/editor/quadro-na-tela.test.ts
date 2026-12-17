// O Quadro feito como tabela na tela (etapa 3l-2): Inserir › Quadro e o "/",
// o "Chamar de" (tabela ↔ quadro sem perder nada), os nomes no masculino na
// barra, na janelinha e no "No PDF", a nota discreta da APA e o botão "Largura".

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getSchema, type Editor as EditorTipTap } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Bloco, Tabela } from "../documento/modelo";
import { NO_DA_TABELA, blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ELEMENTO_DO_QUADRO } from "../modelos/excecoes";
import { buscarBlocos } from "./blocos";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ilustracaoDoCursor, inserirQuadro, mudarIlustracao } from "./ilustracoes";
import { blocoAjustavel, desteBloco, ehFeminino, nomeDoBloco, origemDaJanelinha, quadroDosValores, type BlocoAjustavel } from "./janelinha";
import { LargurasDaTabela, rotuloDaLargura } from "./LarguraDaTabela";
import { notasDosQuadros } from "./nota-do-quadro";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string) => [{ texto }];
const quadro = (extra: Partial<Tabela> = {}): Tabela => ({
  tipo: "tabela",
  especie: "quadro",
  titulo: t("Atividades"),
  fonte: [],
  cabecalho: 1,
  linhas: [
    [t("Atividade"), t("Como acontece")],
    [t("Escuta"), t("Conversa inicial")],
  ],
  larguras: [30, 70],
  ...extra,
});
const estado = (blocos: Bloco[]) => {
  const e = EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
  return e.apply(e.tr.setSelection(TextSelection.create(e.doc, 1)));
};
const tabelas = (e: EditorState) => blocosDoEditor(e.doc.toJSON()).filter((b): b is Tabela => b.tipo === "tabela");
const posDaTabela = (e: EditorState) => {
  let pos = -1;
  e.doc.forEach((no, p) => {
    if (pos < 0 && no.type.name === NO_DA_TABELA) pos = p;
  });
  return pos;
};

describe("criar um quadro", () => {
  it("o “/” acha o Quadro pelo nome, e ele pede à tela, como a tabela", () => {
    const achados = buscarBlocos("quadro");
    expect(achados[0]).toMatchObject({ id: "quadro", rotulo: "Quadro", pedir: "quadro" });
    expect(buscarBlocos("tabela de texto").map((b) => b.id)).toContain("quadro");
  });

  it("Inserir › Quadro põe um quadro de duas colunas, com o cabeçalho, e o cursor no título", () => {
    const e = estado([{ tipo: "paragrafo", trechos: t("Antes") }]);
    const depois = e.apply(inserirQuadro(e));
    const [q] = tabelas(depois);
    expect(q).toMatchObject({ tipo: "tabela", especie: "quadro", cabecalho: 1, titulo: [], fonte: [] });
    expect(q.linhas.length).toBe(3);
    expect(q.linhas[0].length).toBe(2);
    expect(q.larguras).toBeUndefined();
    expect(ilustracaoDoCursor(depois)).toMatchObject({ tipo: "tabela" });
    expect(blocoAjustavel(depois.doc.nodeAt(posDaTabela(depois)))).toMatchObject({ elemento: ELEMENTO_DO_QUADRO, tipo: "tabela" });
  });

  it("o “Chamar de” vira a tabela em quadro e volta, sem perder as larguras, as exceções nem o texto", () => {
    const tabela = quadro({ especie: undefined, excecoes: { "posição": "à esquerda" } });
    delete tabela.especie;
    const e = estado([tabela]);
    const virou = e.apply(mudarIlustracao(e, posDaTabela(e), { especie: "quadro" })!);
    expect(tabelas(virou)[0]).toEqual({ ...tabela, especie: "quadro" });
    const voltou = virou.apply(mudarIlustracao(virou, posDaTabela(virou), { especie: null })!);
    expect(tabelas(voltou)[0]).toEqual(tabela);
    // Salvar e reabrir o quadro: o editor abre o mesmo quadro.
    expect(tabelas(estado(tabelas(virou)))[0]).toEqual(tabelas(virou)[0]);
  });
});

describe("o quadro é “o quadro”", () => {
  const bloco: BlocoAjustavel = { elemento: ELEMENTO_DO_QUADRO, tipo: "tabela" };
  const daTabela: BlocoAjustavel = { elemento: "ilustracoes.tabela", tipo: "tabela" };

  it("na janelinha, no ⚙ e no arrasto: Quadro, no masculino", () => {
    expect(nomeDoBloco(bloco)).toBe("Quadro");
    expect(desteBloco(bloco)).toBe("deste quadro");
    expect(ehFeminino(bloco)).toBe(false);
    expect(nomeDoBloco(daTabela)).toBe("Tabela");
    expect(desteBloco(daTabela)).toBe("desta tabela");
  });

  it("o quadro de valores da barra diz “No PDF: Quadro”, na ABNT e na APA", () => {
    expect(quadroDosValores(abnt, "tcc", bloco)).toMatch(/^No PDF: Quadro · /);
    expect(quadroDosValores(apa, "artigo", bloco)).toMatch(/^No PDF: Quadro · /);
    expect(quadroDosValores(abnt, "tcc", daTabela)).toMatch(/^No PDF: Tabela · /);
  });

  it("o “só este” do quadro diz “neste quadro”", () => {
    expect(origemDaJanelinha(abnt, { ...bloco, excecoes: { "posição": "à esquerda" } }, "este")).toMatch(/^Só neste quadro: /);
  });
});

describe("a nota discreta do quadro", () => {
  const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: t("a") }, quadro(), quadro({ especie: undefined })];

  it("na APA (sem quadro), o quadro diz que sai como Tabela; a tabela não diz nada", () => {
    const notas = notasDosQuadros(estado(blocos), { modelo: apa, base: apa });
    expect(notas.map((n) => n.nota)).toEqual(["A APA não tem quadro: sai como Tabela, contado com as tabelas, com os fios do quadro."]);
  });

  it("na ABNT e no Em branco, que têm quadro, não há nota", () => {
    expect(notasDosQuadros(estado(blocos), { modelo: abnt, base: abnt })).toEqual([]);
    expect(notasDosQuadros(estado(blocos), { modelo: carregarModelo("em-branco.txt"), base: null })).toEqual([]);
  });

  it("sem modelo (antes de o trabalho abrir), nada", () => {
    expect(notasDosQuadros(estado(blocos), { modelo: null, base: null })).toEqual([]);
  });
});

describe("a janelinha “Larguras das colunas”", () => {
  it("diz a largura da tabela, ou “automática”", () => {
    expect(rotuloDaLargura([null, null])).toBe("Largura: automática");
    expect(rotuloDaLargura([30, 70])).toBe("Largura: 100%");
    expect(rotuloDaLargura([33.3, 46.7])).toBe("Largura: 80%");
    expect(rotuloDaLargura([28.4, 28.3, 28.3])).toBe("Largura: 85%");
  });

  const desenhar = (p: Partial<Parameters<typeof LargurasDaTabela>[0]>) =>
    renderToStaticMarkup(createElement(LargurasDaTabela, { editor: {} as EditorTipTap, posDoBloco: 0, larguras: [30, 70], coluna: 0, nome: "tabela", ...p }));

  it("a janelinha tem a coluna do cursor, a tabela, distribuir e automática", () => {
    const html = desenhar({});
    expect(html).toContain("Esta coluna");
    expect(html).toContain('value="30"');
    expect(html).toContain("A tabela");
    expect(html).toContain('value="100"');
    expect(html).toContain("Distribuir as colunas");
    expect(html).toContain("Largura automática");
    expect(html).toContain("arrastar a divisa");
  });

  it("num quadro, “O quadro”; sem o cursor numa célula, o campo da coluna fica apagado", () => {
    const html = desenhar({ nome: "quadro", coluna: null });
    expect(html).toContain("O quadro");
    expect(html).toMatch(/aria-label="Esta coluna[^"]*"[^>]*disabled=""|disabled=""[^>]*aria-label="Esta coluna/);
    expect(html).toContain("Ponha o cursor numa célula");
  });

  it("numa tabela automática, “Largura automática” fica apagado e os campos mostram “auto”", () => {
    expect(rotuloDaLargura([null, null])).toBe("Largura: automática");
    const html = desenhar({ larguras: [null, null] });
    expect(html).toMatch(/disabled=""[^>]*><span class="ap-botao__texto">Largura automática/);
    expect(html).toContain('placeholder="auto"');
  });
});
