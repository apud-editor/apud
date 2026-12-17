// A janelinha do ⚙ e o quadro de valores da barra (etapa 2c da v2): a conta, sem navegador.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { carregarModelo } from "../../scripts/prova-lib";
import { editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import {
  FONTES_DO_TRABALHO,
  alternarDestaque,
  blocoAjustavel,
  blocoDaNota,
  desteBloco,
  escreverSoEste,
  escreverTodos,
  escritaDoPersonalizar,
  completarComUnidade,
  excecoesDoBloco,
  linhasDaFonte,
  linhasDaJanelinha,
  nomeDoBloco,
  origemDaJanelinha,
  quadroDosValores,
  valoresDaBarra,
  type BlocoAjustavel,
} from "./janelinha";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");

const paragrafo = (excecoes?: BlocoAjustavel["excecoes"]): BlocoAjustavel => ({ elemento: "paragrafo", tipo: "parágrafo", excecoes });
const citacao = (excecoes?: BlocoAjustavel["excecoes"]): BlocoAjustavel => ({ elemento: "citacaoLonga", tipo: "citação longa", excecoes });
const titulo = (nivel: 1 | 2 | 3, excecoes?: BlocoAjustavel["excecoes"]): BlocoAjustavel => ({ elemento: `titulos.nivel${nivel}`, tipo: "título", nivel, excecoes });

const linha = (linhas: ReturnType<typeof linhasDaJanelinha>, rotulo: string) => linhas.find((l) => l.rotulo === rotulo)!;
const ativas = (l: { opcoes: Array<{ rotulo: string; ativa: boolean }> }) => l.opcoes.filter((o) => o.ativa).map((o) => o.rotulo);

describe("o bloco do cursor", () => {
  const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
  const doc = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));

  it("parágrafo e título têm janelinha, com a exceção que o bloco leva", () => {
    const d = doc([
      { tipo: "paragrafo", trechos: [{ texto: "a" }], excecoes: { alinhamento: "centralizado" } },
      { tipo: "titulo", nivel: 2, trechos: [{ texto: "b" }] },
      { tipo: "quebra" },
    ]);
    expect(blocoAjustavel(d.child(0))).toEqual({ elemento: "paragrafo", tipo: "parágrafo", excecoes: { alinhamento: "centralizado" } });
    expect(blocoAjustavel(d.child(1))).toEqual({ elemento: "titulos.nivel2", tipo: "título", nivel: 2, excecoes: undefined });
    expect(nomeDoBloco(blocoAjustavel(d.child(0))!)).toBe("Parágrafo");
    expect(nomeDoBloco(blocoAjustavel(d.child(1))!)).toBe("Título 2");
  });

  it("a citação longa também tem, com as exceções dela; os outros blocos ainda não", () => {
    const d = doc([{ tipo: "quebra" }, { tipo: "citacaoLonga", paragrafos: [[{ texto: "x" }]], excecoes: { tamanho: "11 pt" } }]);
    expect(blocoAjustavel(d.child(0))).toBeNull();
    expect(blocoAjustavel(d.child(1))).toEqual({ elemento: "citacaoLonga", tipo: "citação longa", excecoes: { tamanho: "11 pt" }, paragrafos: 1 });
    expect(nomeDoBloco(blocoAjustavel(d.child(1))!)).toBe("Citação longa");
    expect(blocoAjustavel(undefined)).toBeNull();
  });
});

describe("o destaque como interruptores", () => {
  it("liga e desliga cada parte, sempre na mesma ordem", () => {
    expect(alternarDestaque("negrito", "itálico", true)).toBe("negrito, itálico");
    expect(alternarDestaque("itálico, negrito", "sublinhado", true)).toBe("negrito, itálico, sublinhado");
    expect(alternarDestaque("maiúsculas, negrito", "negrito", false)).toBe("maiúsculas");
    expect(alternarDestaque("negrito", "negrito", false)).toBe("normal");
    expect(alternarDestaque("normal", "maiúsculas", true)).toBe("maiúsculas");
  });
});

describe("as linhas do parágrafo", () => {
  it("mostram o que a ABNT pede: 1,5, justificado, com recuo", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", paragrafo(), "todos");
    expect(linhas.map((l) => l.rotulo)).toEqual(["Entrelinha", "Alinhamento", "Recuo da primeira linha", "Espaço antes e depois", "Fonte", "Tamanho"]);
    expect(ativas(linhas[0])).toEqual(["1,5"]);
    expect(ativas(linhas[1])).toEqual(["Justificado"]);
    expect(ativas(linhas[2])).toEqual(["Sim"]);
  });

  it("na APA: espaço duplo, à esquerda", () => {
    const linhas = linhasDaJanelinha(apa, "disciplina", paragrafo(), "todos");
    expect(ativas(linhas[0])).toEqual(["2"]);
    expect(ativas(linhas[1])).toEqual(["À esquerda"]);
  });

  it("cada botão diz o que escreve", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", paragrafo(), "todos");
    expect(linhas[0].opcoes.map((o) => o.escrita)).toEqual([[["entrelinha", "simples"]], [["entrelinha", "1,5"]], [["entrelinha", "duplo"]]]);
    expect(linhas[2].opcoes.map((o) => o.escrita)).toEqual([[["recuo da primeira linha", "como no texto"]], [["recuo da primeira linha", "nenhum"]]]);
  });

  it("em “só este” mostra a exceção do bloco; em “todos”, o valor do elemento", () => {
    const bloco = paragrafo({ alinhamento: "centralizado" });
    const este = linhasDaJanelinha(abnt, "disciplina", bloco, "este");
    const todos = linhasDaJanelinha(abnt, "disciplina", bloco, "todos");
    expect(ativas(linha(este, "Alinhamento"))).toEqual(["Centralizado"]);
    expect(linha(este, "Alinhamento").deExcecao).toBe(true);
    expect(linha(este, "Entrelinha").deExcecao).toBe(false);
    expect(ativas(linha(todos, "Alinhamento"))).toEqual(["Justificado"]);
  });
});

describe("as linhas da citação longa", () => {
  it("na ABNT: 10 pt, simples, recuo de 4 cm, justificada, uma linha antes e depois", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", citacao(), "todos");
    expect(linhas.map((l) => l.rotulo)).toEqual(["Tamanho", "Entrelinha", "Recuo à esquerda", "Alinhamento", "Espaço antes e depois"]);
    expect(linhas.map((l) => ativas(l))).toEqual([["10"], ["1"], ["4 cm"], ["Justificado"], ["1 linha"]]);
    // Com os valores do modelo, o "Personalizar…" fica apagado.
    expect(linhas.filter((l) => l.personalizar?.ativo).map((l) => l.rotulo)).toEqual([]);
  });

  it("na APA: o tamanho do texto, espaço duplo, recuo de 1,27 cm", () => {
    const linhas = linhasDaJanelinha(apa, "disciplina", citacao(), "todos");
    expect(ativas(linha(linhas, "Tamanho"))).toEqual(["12"]);
    expect(ativas(linha(linhas, "Entrelinha"))).toEqual(["2"]);
    expect(ativas(linha(linhas, "Recuo à esquerda"))).toEqual(["1,27 cm"]);
  });

  it("“espaço antes e depois” escreve as duas propriedades de uma vez", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", citacao(), "todos");
    expect(linha(linhas, "Espaço antes e depois").opcoes.map((o) => o.rotulo)).toEqual(["Nenhum", "Meia linha", "1 linha"]);
    expect(linha(linhas, "Espaço antes e depois").opcoes[2].escrita).toEqual([
      ["espaço antes", "1 linha"],
      ["espaço depois", "1 linha"],
    ]);
    expect(linha(linhas, "Espaço antes e depois").opcoes[1].escrita).toEqual([
      ["espaço antes", "meia linha"],
      ["espaço depois", "meia linha"],
    ]);
  });

  it("“meia linha” e pontos acendem o que é deles; o resto acende o Personalizar…", () => {
    const meia = linhasDaJanelinha(abnt, "disciplina", citacao({ "espaço antes": "meia linha", "espaço depois": "meia linha" }), "este");
    expect(ativas(linha(meia, "Espaço antes e depois"))).toEqual(["Meia linha"]);
    expect(linha(meia, "Espaço antes e depois").personalizar?.ativo).toBe(false);
    const pontos = linhasDaJanelinha(abnt, "disciplina", citacao({ "espaço antes": "6 pt", "espaço depois": "1 linha" }), "este");
    const l = linha(pontos, "Espaço antes e depois");
    expect(ativas(l)).toEqual([]);
    expect(l.personalizar?.ativo).toBe(true);
    expect(l.personalizar?.resumo).toBe("antes 6 pt, depois 1 linha");
    expect(l.personalizar?.campos.map((c) => [c.propriedade, c.valor])).toEqual([
      ["espaço antes", "6 pt"],
      ["espaço depois", "1 linha"],
    ]);
  });

  it("um recuo fora da lista acende o Personalizar… com o valor da pessoa", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", citacao({ "recuo à esquerda": "3,5 cm" }), "este");
    const r = linha(linhas, "Recuo à esquerda");
    expect(ativas(r)).toEqual([]);
    expect(r.personalizar).toMatchObject({ ativo: true, resumo: "3,5 cm" });
    expect(r.personalizar?.campos[0]).toMatchObject({ propriedade: "recuo à esquerda", unidade: "cm" });
  });

  it("o Personalizar… completa o número com a unidade e escreve cada campo", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", citacao(), "todos");
    const p = linha(linhas, "Espaço antes e depois").personalizar!;
    expect(escritaDoPersonalizar(p, ["6 pt", "1,5 linha"])).toEqual({
      ok: true,
      escrita: [
        ["espaço antes", "6 pt"],
        ["espaço depois", "1,5 linha"],
      ],
    });
    // Campo vazio fica de fora; tudo vazio devolve o motivo.
    expect(escritaDoPersonalizar(p, ["", "2 linhas"])).toEqual({ ok: true, escrita: [["espaço depois", "2 linhas"]] });
    expect(escritaDoPersonalizar(p, ["", " "])).toEqual({ ok: false, erro: "Escreva o valor, como meia linha, 1,5 linha, 6 pt." });
    const recuo = linha(linhas, "Recuo à esquerda").personalizar!;
    expect(escritaDoPersonalizar(recuo, ["3,5"])).toEqual({ ok: true, escrita: [["recuo à esquerda", "3,5 cm"]] });
    expect(completarComUnidade("10,5", "pt")).toBe("10,5 pt");
    expect(completarComUnidade("meia linha")).toBe("meia linha");
    expect(completarComUnidade("2 cm", "cm")).toBe("2 cm");
    // Correção de 02/12/2026 (Francisco): o número sozinho no espaço vale como linhas, como no "Outro…" do Espaço.
    expect(escritaDoPersonalizar(p, ["2", "1"])).toEqual({ ok: true, escrita: [["espaço antes", "2 linhas"], ["espaço depois", "1 linha"]] });
    expect(completarComUnidade("0,5", "linha")).toBe("0,5 linha");
  });

  it("o espaçamento entre linhas tem o Personalizar…, para os múltiplos sem botão (1,15, 1,25), como o Word", () => {
    const paragrafo = linha(linhasDaJanelinha(abnt, "disciplina", { elemento: "paragrafo", tipo: "parágrafo" }, "todos"), "Entrelinha");
    expect(paragrafo.personalizar?.ativo).toBe(false);
    expect(escritaDoPersonalizar(paragrafo.personalizar!, ["1,15"])).toEqual({ ok: true, escrita: [["entrelinha", "1,15"]] });
    const proprio = linha(linhasDaJanelinha(abnt, "disciplina", { elemento: "paragrafo", tipo: "parágrafo", excecoes: { entrelinha: "1,15" } }, "este"), "Entrelinha");
    expect(proprio.personalizar).toMatchObject({ ativo: true, resumo: "1,15" });
  });

  it("o tamanho do trabalho também tem o Personalizar…: na ABNT escreve o tamanho; na APA, o par com a fonte", () => {
    const na = (modelo: typeof abnt) => linhasDaFonte(modelo).find((l) => l.rotulo === "Tamanho")!;
    const abntPersonalizar = na(abnt).personalizar!;
    expect(abntPersonalizar.ativo).toBe(false);
    expect(escritaDoPersonalizar(abntPersonalizar, ["10,5"])).toEqual({ ok: true, escrita: [["tamanho", "10,5 pt"]] });
    const apaPersonalizar = na(apa).personalizar!;
    const fonteDaApa = linhasDaFonte(apa)[0].opcoes.find((o) => o.ativa)!.rotulo;
    expect(escritaDoPersonalizar(apaPersonalizar, ["13"])).toEqual({ ok: true, escrita: [["fonte e tamanho", `${fonteDaApa} 13 pt`]] });
  });

  it("um valor da pessoa passa pelo modelo: aceita 1,5 linha e 6 pt, recusa lixo com mensagem", () => {
    const bom = escreverSoEste(abnt, citacao(), [["espaço antes", "6 pt"], ["espaço depois", "1,5 linha"]]);
    expect(bom).toMatchObject({ ok: true, excecoes: { "espaço antes": "6 pt", "espaço depois": "1,5 linha" } });
    const ruim = escreverSoEste(abnt, citacao(), [["recuo à esquerda", "bastante"]]);
    expect(ruim.ok).toBe(false);
  });

  it("a exceção de uma citação vale só nela, e o alto da janelinha diz isso", () => {
    const bloco = citacao({ tamanho: "11 pt", "recuo à esquerda": "2 cm" });
    const linhas = linhasDaJanelinha(abnt, "disciplina", bloco, "este");
    expect(ativas(linha(linhas, "Tamanho"))).toEqual(["11"]);
    expect(linha(linhas, "Tamanho").deExcecao).toBe(true);
    expect(linha(linhas, "Alinhamento").deExcecao).toBe(false);
    expect(origemDaJanelinha(abnt, bloco, "este")).toBe("Só nesta citação longa: tamanho, recuo à esquerda. O resto vem do modelo.");
    const r = escreverSoEste(abnt, citacao(), [["alinhamento", "à esquerda"]]);
    expect(r).toEqual({ ok: true, excecoes: { alinhamento: "à esquerda" }, avisos: [] });
  });

  it("a fonte e o tamanho do trabalho aparecem só no parágrafo", () => {
    expect(linhasDaJanelinha(abnt, "disciplina", citacao(), "todos").some((l) => l.doTrabalho)).toBe(false);
    expect(linhasDaJanelinha(abnt, "disciplina", paragrafo(), "todos").filter((l) => l.doTrabalho).map((l) => l.rotulo)).toEqual(["Fonte", "Tamanho"]);
  });
});

describe("a fonte e o tamanho do trabalho", () => {
  it("as quatro fontes mais usadas, e o tamanho de 10 a 14", () => {
    const [fonte, tamanho] = linhasDaFonte(abnt);
    expect(fonte.opcoes.map((o) => o.rotulo)).toEqual([...FONTES_DO_TRABALHO]);
    expect(tamanho.opcoes.map((o) => o.rotulo)).toEqual(["10", "11", "12", "13", "14"]);
    expect(ativas(fonte)).toEqual(["Times New Roman"]);
    expect(ativas(tamanho)).toEqual(["12"]);
    expect([...fonte.opcoes, ...tamanho.opcoes].every((o) => o.todosEm === "texto")).toBe(true);
  });

  it("na ABNT, a fonte e o tamanho são escritos cada um sozinho", () => {
    const [fonte, tamanho] = linhasDaFonte(abnt);
    expect(fonte.opcoes[2].escrita).toEqual([["fonte", "Calibri"]]);
    expect(tamanho.opcoes[0].escrita).toEqual([["tamanho", "10 pt"]]);
  });

  it("na APA, trocar a fonte leva o tamanho que a APA pede para ela; trocar o tamanho mantém a fonte", () => {
    const [fonte, tamanho] = linhasDaFonte(apa);
    expect(fonte.opcoes.map((o) => o.escrita)).toEqual([
      [["fonte e tamanho", "Times New Roman 12 pt"]],
      [["fonte e tamanho", "Arial 11 pt"]],
      [["fonte e tamanho", "Calibri 11 pt"]],
      [["fonte e tamanho", "Georgia 11 pt"]],
    ]);
    expect(tamanho.opcoes[1].escrita).toEqual([["fonte e tamanho", "Times New Roman 11 pt"]]);
  });

  it("escrever “todos” muda o trabalho todo, com aviso quando sai da norma", () => {
    const calibri = escreverTodos(abnt, {}, "texto", [["fonte", "Calibri"]]);
    expect(calibri.ok && calibri.ajustes).toEqual({ "Texto › fonte": "Calibri" });
    // A ABNT não fixa a fonte: sem aviso. O tamanho 12 ela fixa: trocar avisa.
    expect(calibri.ok && calibri.avisos).toEqual([]);
    const onze = escreverTodos(abnt, {}, "texto", [["tamanho", "11 pt"]]);
    expect(onze.ok && onze.ajustes).toEqual({ "Texto › tamanho": "11 pt" });
    expect(onze.ok && onze.avisos.length).toBe(1);
    const par = escreverTodos(apa, {}, "texto", [["fonte e tamanho", "Georgia 11 pt"]]);
    expect(par.ok && par.ajustes).toEqual({ "Texto › fonte e tamanho": "Georgia 11 pt" });
    expect(par.ok && par.avisos).toEqual([]);
    const fora = escreverTodos(apa, {}, "texto", [["fonte e tamanho", "Georgia 14 pt"]]);
    expect(fora.ok && fora.avisos).toEqual(["A APA oferece “Times New Roman 12 pt”, “Arial 11 pt”, “Calibri 11 pt”, “Georgia 11 pt” e “Aptos 12 pt”. Com “Georgia 14 pt”, o trabalho sai da norma neste ponto."]);
  });
});

describe("as linhas do título", () => {
  it("o Título 1 da ABNT: negrito, maiúsculas, numerado, página nova", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", titulo(1), "todos");
    expect(linhas.map((l) => l.rotulo)).toEqual(["Negrito", "Itálico", "Sublinhado", "Posição", "Tamanho", "Numerar sozinho", "Maiúsculas sozinho", "Começar em página nova"]);
    expect(linhas.filter((l) => l.forma === "chave" && ativas(l).length).map((l) => l.rotulo)).toEqual(["Negrito", "Numerar sozinho", "Maiúsculas sozinho", "Começar em página nova"]);
    expect(ativas(linha(linhas, "Posição"))).toEqual(["À esquerda"]);
  });

  it("num artigo, o Título 1 da ABNT não começa em página nova", () => {
    const linhas = linhasDaJanelinha(abnt, "artigo", titulo(1), "todos");
    expect(ativas(linha(linhas, "Começar em página nova"))).toEqual([]);
  });

  it("uma chave escreve o contrário do que vale", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", titulo(1), "todos");
    expect(linha(linhas, "Negrito").opcoes[0].escrita).toEqual([["destaque", "maiúsculas"]]);
    expect(linha(linhas, "Itálico").opcoes[0].escrita).toEqual([["destaque", "maiúsculas, negrito, itálico"]]);
    expect(linha(linhas, "Numerar sozinho").opcoes[0].escrita).toEqual([["numerar sozinho", "não"]]);
    expect(linha(linhas, "Começar em página nova").opcoes[0].escrita).toEqual([["página nova", "não"]]);
  });

  it("ligar as maiúsculas onde o destaque não as tem também as põe no destaque", () => {
    const linhas = linhasDaJanelinha(apa, "disciplina", titulo(1), "todos");
    expect(linha(linhas, "Maiúsculas sozinho").opcoes[0].ativa).toBe(false);
    expect(linha(linhas, "Maiúsculas sozinho").opcoes[0].escrita).toEqual([
      ["maiúsculas sozinho", "sim"],
      ["destaque", "maiúsculas, negrito"],
    ]);
  });

  it("desligar as maiúsculas só desliga a opção", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", titulo(1), "todos");
    expect(linha(linhas, "Maiúsculas sozinho").opcoes[0].escrita).toEqual([["maiúsculas sozinho", "não"]]);
  });

  it("a exceção de um título marca só a linha dela", () => {
    const bloco = titulo(2, { "numerar sozinho": "não" });
    const linhas = linhasDaJanelinha(abnt, "disciplina", bloco, "este");
    expect(linha(linhas, "Numerar sozinho").deExcecao).toBe(true);
    expect(ativas(linha(linhas, "Numerar sozinho"))).toEqual([]);
    expect(linha(linhas, "Negrito").deExcecao).toBe(false);
    expect(excecoesDoBloco(bloco)).toEqual(["numerar sozinho"]);
  });
});

describe("escrever “só este”", () => {
  it("põe a exceção no bloco", () => {
    const r = escreverSoEste(abnt, paragrafo(), [["alinhamento", "centralizado"]]);
    expect(r).toEqual({ ok: true, excecoes: { alinhamento: "centralizado" }, avisos: [] });
  });

  it("avisa quando o valor sai do que a norma fixa", () => {
    const r = escreverSoEste(abnt, paragrafo(), [["entrelinha", "duplo"]]);
    expect(r).toEqual({ ok: true, excecoes: { entrelinha: "duplo" }, avisos: [expect.stringContaining("A ABNT pede “1,5”")] });
  });

  it("um valor igual ao do modelo tira a exceção que havia", () => {
    const r = escreverSoEste(abnt, paragrafo({ alinhamento: "centralizado" }), [["alinhamento", "justificado"]]);
    expect(r).toEqual({ ok: true, excecoes: undefined, avisos: [] });
  });

  it("ligar as maiúsculas na APA escreve as duas exceções", () => {
    const linhas = linhasDaJanelinha(apa, "disciplina", titulo(1), "este");
    const r = escreverSoEste(apa, titulo(1), linha(linhas, "Maiúsculas sozinho").opcoes[0].escrita);
    expect(r).toMatchObject({ ok: true, excecoes: { "maiúsculas sozinho": "sim", destaque: "maiúsculas, negrito" } });
  });

  it("um valor que o elemento não aceita volta com a explicação", () => {
    const r = escreverSoEste(abnt, paragrafo(), [["fonte", "Arial"]]);
    expect(r.ok).toBe(false);
  });
});

describe("escrever “todos os iguais”", () => {
  it("vai para as escolhas do trabalho, com o nome do elemento", () => {
    const r = escreverTodos(abnt, {}, "titulos.nivel2", [["posição", "centralizado"]]);
    expect(r).toEqual({ ok: true, ajustes: { "Títulos › Nível 2 › posição": "centralizado" }, avisos: [] });
  });

  it("um valor igual ao do modelo apaga a escolha", () => {
    const r = escreverTodos(abnt, { "Parágrafo › alinhamento": "centralizado" }, "paragrafo", [["alinhamento", "justificado"]]);
    expect(r).toEqual({ ok: true, ajustes: {}, avisos: [] });
  });

  it("avisa quando sai do que a norma fixa", () => {
    const r = escreverTodos(abnt, {}, "paragrafo", [["entrelinha", "duplo"]]);
    expect(r).toMatchObject({ ok: true, ajustes: { "Parágrafo › entrelinha": "duplo" } });
    expect(r.ok && r.avisos[0]).toContain("A ABNT pede “1,5”");
  });

  it("escreve mais de uma propriedade de uma vez (as maiúsculas)", () => {
    const r = escreverTodos(apa, {}, "titulos.nivel1", [
      ["maiúsculas sozinho", "sim"],
      ["destaque", "maiúsculas, negrito"],
    ]);
    expect(r).toMatchObject({ ok: true, ajustes: { "Títulos › Nível 1 › maiúsculas sozinho": "sim", "Títulos › Nível 1 › destaque": "maiúsculas, negrito" } });
  });

  it("uma propriedade que o elemento não tem volta com erro", () => {
    expect(escreverTodos(abnt, {}, "paragrafo", [["posição", "centralizado"]]).ok).toBe(false);
  });
});

describe("de onde vem o que vale", () => {
  it("sem exceção, diz o modelo", () => {
    expect(origemDaJanelinha(abnt, paragrafo(), "todos")).toMatch(/^Do modelo ABNT/);
  });

  it("com exceção, em “só este”, diz o que é só deste bloco", () => {
    expect(origemDaJanelinha(abnt, titulo(1, { posição: "centralizado" }), "este")).toBe("Só neste título: posição. O resto vem do modelo.");
    expect(origemDaJanelinha(abnt, titulo(1, { posição: "centralizado" }), "todos")).toMatch(/^Do modelo ABNT/);
  });
});

describe("o quadro de valores da barra", () => {
  it("parágrafo", () => {
    expect(quadroDosValores(abnt, "disciplina", paragrafo())).toBe("No PDF: Times New Roman · 12 · esp. 1,5 · Justificado");
    expect(quadroDosValores(apa, "disciplina", paragrafo())).toBe("No PDF: Times New Roman · 12 · esp. duplo · À esquerda");
  });

  it("título: destaque, número e página nova do jeito que saem no PDF", () => {
    expect(quadroDosValores(abnt, "disciplina", titulo(1))).toBe("No PDF: Título 1 · negrito, maiúsculas · numerado · página nova");
    expect(quadroDosValores(abnt, "artigo", titulo(1))).toBe("No PDF: Título 1 · negrito, maiúsculas · numerado");
    expect(quadroDosValores(apa, "disciplina", titulo(2))).toBe("No PDF: Título 2 · negrito · sem número");
  });

  it("segue a exceção do bloco", () => {
    expect(quadroDosValores(abnt, "disciplina", paragrafo({ alinhamento: "centralizado", entrelinha: "duplo" }))).toBe(
      "No PDF: Times New Roman · 12 · esp. duplo · Centralizado",
    );
    expect(quadroDosValores(abnt, "disciplina", titulo(1, { "numerar sozinho": "não", "página nova": "não" }))).toBe(
      "No PDF: Título 1 · negrito, maiúsculas · sem número",
    );
  });

  it("citação longa: tamanho, espaçamento e recuo", () => {
    expect(quadroDosValores(abnt, "disciplina", citacao())).toBe("No PDF: Citação longa · 10 pt · esp. simples · recuo 4 cm");
    expect(quadroDosValores(abnt, "disciplina", citacao({ "recuo à esquerda": "0 cm", tamanho: "12 pt" }))).toBe("No PDF: Citação longa · 12 pt · esp. simples · sem recuo");
  });

  it("outros blocos não têm quadro", () => {
    expect(quadroDosValores(abnt, "disciplina", null)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Etapa 3e: lista, figura, tabela e nota também têm janelinha essencial

describe("a janelinha de lista, figura, tabela e nota", () => {
  const lista = (sequencia: boolean, excecoes?: BlocoAjustavel["excecoes"]): BlocoAjustavel => ({ elemento: "listas", tipo: "lista", sequencia, excecoes });
  const figura: BlocoAjustavel = { elemento: "ilustracoes.figura", tipo: "figura" };
  const tabela: BlocoAjustavel = { elemento: "ilustracoes.tabela", tipo: "tabela" };
  const nota: BlocoAjustavel = { elemento: "nota", tipo: "nota" };
  const rotulos = (b: BlocoAjustavel, a: "todos" | "este" = "todos") => linhasDaJanelinha(abnt, "monografia" as never, b, a).map((l) => l.rotulo);

  it("cada uma tem as suas linhas essenciais", () => {
    expect(rotulos(lista(true)).length).toBeGreaterThan(1);
    expect(rotulos(figura).length).toBeGreaterThan(0);
    expect(rotulos(tabela).length).toBeGreaterThan(0);
    expect(rotulos(nota).length).toBeGreaterThan(0);
  });

  it("a lista de marcadores e a numerada têm marcadores diferentes", () => {
    const marcador = (sequencia: boolean) => linhasDaJanelinha(abnt, "monografia" as never, lista(sequencia), "todos").find((l) => /marcador/i.test(l.rotulo));
    expect(marcador(true)).toBeDefined();
    expect(marcador(false)).toBeDefined();
    expect(marcador(true)!.opcoes.map((o) => o.rotulo)).not.toEqual(marcador(false)!.opcoes.map((o) => o.rotulo));
  });

  it("os nomes saem no feminino", () => {
    expect(nomeDoBloco(lista(false))).toBe("Lista");
    expect(desteBloco(lista(false))).toMatch(/desta lista/);
    expect(desteBloco(tabela)).toMatch(/desta tabela/);
    expect(nomeDoBloco(nota)).toBe("Nota de rodapé");
  });

  it("escrever só nesta lista grava no bloco; o quadro da barra mostra o que vale", () => {
    const r = escreverSoEste(abnt, lista(true), [["recuo à esquerda", "2 cm"]]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.excecoes).toEqual({ "recuo à esquerda": "2 cm" });
    expect(quadroDosValores(abnt, "monografia" as never, lista(true, r.excecoes))).toMatch(/recuo 2 cm/);
    expect(quadroDosValores(abnt, "monografia" as never, nota)).toMatch(/^No PDF: Nota de rodapé/);
  });

  it("a nota selecionada vira um bloco ajustável com o só esta dela", () => {
    expect(blocoDaNota({ trechos: [{ texto: "x" }], excecoes: { tamanho: "10 pt" } })).toEqual({ elemento: "nota", tipo: "nota", excecoes: { tamanho: "10 pt" } });
    expect(blocoDaNota(null).excecoes).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// 3n-4c: as linhas que a 3n-2 deixou só no Painel

describe("3n-4c: o espaço antes e depois, o tamanho do título e o recuo da sub-lista no ⚙", () => {
  it("o parágrafo tem “Espaço antes e depois”, que escreve as duas propriedades (só este e todos)", () => {
    const l = linha(linhasDaJanelinha(abnt, "disciplina", paragrafo(), "este"), "Espaço antes e depois");
    expect(l.personalizar?.campos.map((c) => c.propriedade)).toEqual(["espaço antes", "espaço depois"]);
    const uma = l.opcoes.find((o) => o.rotulo === "1 linha")!;
    expect(uma.escrita).toEqual([["espaço antes", "1 linha"], ["espaço depois", "1 linha"]]);
    expect(escreverSoEste(abnt, paragrafo(), uma.escrita)).toMatchObject({ ok: true, excecoes: { "espaço antes": "1 linha", "espaço depois": "1 linha" } });
    expect(escreverTodos(abnt, {}, "paragrafo", uma.escrita)).toMatchObject({ ok: true, ajustes: { "Parágrafo › espaço antes": "1 linha", "Parágrafo › espaço depois": "1 linha" } });
    // O botão acende com o que o bloco tem: só este com “1 linha”.
    const comExcecao = linha(linhasDaJanelinha(abnt, "disciplina", paragrafo({ "espaço antes": "1 linha", "espaço depois": "1 linha" }), "este"), "Espaço antes e depois");
    expect(ativas(comExcecao)).toEqual(["1 linha"]);
    expect(comExcecao.deExcecao).toBe(true);
  });

  it("o título tem “Tamanho”, com o tamanho de cada nível (só este e todos)", () => {
    const l = linha(linhasDaJanelinha(abnt, "disciplina", titulo(2), "este"), "Tamanho");
    expect(l.opcoes.map((o) => o.rotulo)).toEqual(["12", "14", "16", "18"]);
    expect(l.personalizar?.campos[0].propriedade).toBe("tamanho");
    const dezesseis = l.opcoes.find((o) => o.rotulo === "16")!;
    expect(dezesseis.escrita).toEqual([["tamanho", "16 pt"]]);
    expect(escreverSoEste(abnt, titulo(2), dezesseis.escrita)).toMatchObject({ ok: true, excecoes: { tamanho: "16 pt" } });
    expect(escreverTodos(abnt, {}, "titulos.nivel2", dezesseis.escrita)).toMatchObject({ ok: true, ajustes: { "Títulos › Nível 2 › tamanho": "16 pt" } });
    const comExcecao = linha(linhasDaJanelinha(abnt, "disciplina", titulo(2, { tamanho: "16 pt" }), "este"), "Tamanho");
    expect(ativas(comExcecao)).toEqual(["16"]);
  });

  const lista = (temSubLista: boolean, excecoes?: BlocoAjustavel["excecoes"]): BlocoAjustavel => ({ elemento: "listas", tipo: "lista", sequencia: false, temSubLista, excecoes });

  it("o recuo da sub-lista só aparece quando a lista tem uma sub-lista", () => {
    expect(linhasDaJanelinha(abnt, "disciplina", lista(false), "todos").map((l) => l.rotulo)).not.toContain("Recuo da sub-lista");
    expect(linhasDaJanelinha(abnt, "disciplina", lista(true), "todos").map((l) => l.rotulo)).toContain("Recuo da sub-lista");
  });

  it("“Sob o texto” escreve a palavra e acende pelo texto, não pelo número", () => {
    const de = (b: BlocoAjustavel) => linha(linhasDaJanelinha(abnt, "disciplina", b, "este"), "Recuo da sub-lista");
    const sob = de(lista(true)).opcoes.find((o) => o.rotulo === "Sob o texto")!;
    expect(sob.escrita).toEqual([["recuo a mais da sub-lista", "sob o texto da alínea"]]);
    expect(escreverSoEste(abnt, lista(true), sob.escrita)).toMatchObject({ ok: true, excecoes: { "recuo a mais da sub-lista": "sob o texto da alínea" } });
    expect(ativas(de(lista(true, { "recuo a mais da sub-lista": "sob o texto da alínea" })))).toEqual(["Sob o texto"]);
    // Com uma medida do modelo (ABNT, 1,25 cm), acende a medida, e a palavra não.
    expect(ativas(de(lista(true)))).toEqual(["1,25 cm"]);
    expect(de(lista(true, { "recuo a mais da sub-lista": "3 cm" })).personalizar?.ativo).toBe(true);
  });

  it("blocoAjustavel conta a sub-lista de verdade, pelo esquema do editor", () => {
    const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
    const doc = NoPM.fromJSON(
      esquema,
      editorDosBlocos([
        { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }] }] },
        { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }], subitens: [{ trechos: [{ texto: "b" }] }] }] },
      ]),
    );
    expect(blocoAjustavel(doc.child(0))?.temSubLista).toBe(false);
    expect(blocoAjustavel(doc.child(1))?.temSubLista).toBe(true);
  });
});

describe("3n-4c: a legenda da figura e da tabela no ⚙", () => {
  const figura: BlocoAjustavel = { elemento: "ilustracoes.figura", tipo: "figura" };
  const tabela: BlocoAjustavel = { elemento: "ilustracoes.tabela", tipo: "tabela" };

  it("a figura e a tabela têm as três linhas, no grupo “Legenda”, depois do espaço", () => {
    for (const b of [figura, tabela]) {
      const linhas = linhasDaJanelinha(abnt, "disciplina", b, "este");
      const daLegenda = linhas.filter((l) => l.grupo === "Legenda");
      expect(daLegenda.map((l) => l.rotulo)).toEqual(["Identificação", "Alinhar a identificação", "Alinhar a fonte"]);
      // O grupo vem junto, no fim, e não mistura com as outras linhas.
      expect(linhas.slice(-3)).toEqual(daLegenda);
      expect(linhas.filter((l) => !l.grupo).every((l) => !l.rotulo.startsWith("Alinhar"))).toBe(true);
    }
  });

  it("escreve o lugar e os alinhamentos, e acende o valor que vale", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", figura, "este");
    const lugar = linha(linhas, "Identificação");
    expect(lugar.opcoes.map((o) => [o.rotulo, o.escrita])).toEqual([
      ["Em cima", [["lugar da identificação", "em cima"]]],
      ["Embaixo", [["lugar da identificação", "embaixo"]]],
    ]);
    // Na ABNT a identificação vai em cima.
    expect(ativas(lugar)).toEqual(["Em cima"]);
    const identificacao = linha(linhas, "Alinhar a identificação");
    expect(identificacao.opcoes.map((o) => o.rotulo)).toEqual(["À esquerda", "Centralizado", "À direita"]);
    expect(identificacao.opcoes[1].escrita).toEqual([["alinhamento da identificação", "centralizado"]]);
    expect(linha(linhas, "Alinhar a fonte").opcoes[2].escrita).toEqual([["alinhamento da fonte", "à direita"]]);
    // “Só esta” e “todos” já existem por dentro (3n-2a).
    expect(escreverSoEste(abnt, figura, linha(linhas, "Alinhar a fonte").opcoes[2].escrita)).toMatchObject({ ok: true, excecoes: { "alinhamento da fonte": "à direita" } });
    expect(escreverTodos(abnt, {}, "ilustracoes.figura", identificacao.opcoes[1].escrita)).toMatchObject({ ok: true, ajustes: expect.any(Object) });
    const comExcecao = linhasDaJanelinha(abnt, "disciplina", { ...figura, excecoes: { "alinhamento da fonte": "à direita" } }, "este");
    expect(ativas(linha(comExcecao, "Alinhar a fonte"))).toEqual(["À direita"]);
    expect(linha(comExcecao, "Alinhar a fonte").deExcecao).toBe(true);
  });
});

describe("os campos de valor da barra (R6a)", () => {
  it("parágrafo: a letra, o tamanho, a entrelinha e o alinhamento, cada um no seu campo", () => {
    expect(valoresDaBarra(abnt, paragrafo())).toEqual({ letra: "Times New Roman", tamanho: "12", entrelinha: "1,5", alinhamento: "justificado", textoDoAlinhamento: "justificado" });
    expect(valoresDaBarra(apa, paragrafo())).toMatchObject({ entrelinha: "duplo", alinhamento: "esquerda" });
  });

  it("segue a exceção do bloco", () => {
    expect(valoresDaBarra(abnt, paragrafo({ alinhamento: "centralizado" })).alinhamento).toBe("centro");
  });

  it("sem bloco, nada", () => {
    expect(valoresDaBarra(abnt, null)).toEqual({});
  });
});
