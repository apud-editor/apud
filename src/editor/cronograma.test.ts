// O cronograma (3n-4a, ideia 26): a função que monta o Quadro pronto, as contas
// que conferem os dados, a inserção no editor e o PDF (ABNT e APA).

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { describe, expect, it } from "vitest";
import { carregarNorma, documentoDeProva, mapearImagens } from "../../scripts/prova-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "../conversor/com-lista";
import type { Bloco, Documento, Tabela } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { conferirGrade, larguraDaTabela } from "../documento/tabela";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { conferirCronograma, cronogramaNovo, inserirCronograma, largurasDoCronograma, MAXIMO_DE_MESES_DO_CRONOGRAMA, TITULO_DO_CRONOGRAMA, type EtapaDoCronograma } from "./ilustracoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const compilador = criarCompiladorDeTeste();
const textoDe = (c: Tabela["linhas"][number][number]) => c.map((x) => ("texto" in x ? x.texto : "")).join("");
const grade = (t: Tabela) => t.linhas.map((l) => l.map(textoDe));

const etapas: EtapaDoCronograma[] = [
  { nome: "Revisão da literatura", de: 1, ate: 3 },
  { nome: "Coleta de dados", de: 3, ate: 5 },
  { nome: "Escrita", de: 6, ate: 6 },
];

describe("o que o cronograma monta", () => {
  it("o cabeçalho tem a etapa e os meses, e cada etapa leva um X nos meses dela", () => {
    const q = cronogramaNovo(etapas, 6) as Tabela;
    expect(grade(q)).toEqual([
      ["Etapa", "1", "2", "3", "4", "5", "6"],
      ["Revisão da literatura", "X", "X", "X", "", "", ""],
      ["Coleta de dados", "", "", "X", "X", "X", ""],
      ["Escrita", "", "", "", "", "", "X"],
    ]);
    expect(q).toMatchObject({ tipo: "tabela", especie: "quadro", cabecalho: 1, fontePropria: true, fonte: [] });
    expect(q.titulo).toEqual([{ texto: TITULO_DO_CRONOGRAMA }]);
    expect(q.id).toMatch(/^il-[a-z0-9]{8}$/);
  });

  it("a etapa sem nome fica de fora, e o nome perde os espaços das pontas", () => {
    const q = cronogramaNovo([{ nome: "  ", de: 1, ate: 2 }, { nome: " Análise ", de: 2, ate: 2 }], 3) as Tabela;
    expect(grade(q)).toEqual([
      ["Etapa", "1", "2", "3"],
      ["Análise", "", "X", ""],
    ]);
  });

  it("as colunas dos meses são centralizadas (cabeçalho e corpo), a da etapa não, na ordem da grade", () => {
    const q = cronogramaNovo(etapas, 4) as Tabela;
    const esperado = [];
    for (let linha = 0; linha < 4; linha++) for (let coluna = 1; coluna <= 4; coluna++) esperado.push({ linha, coluna, alinhamento: "centralizado" });
    expect(q.alinhamentos).toEqual(esperado);
  });

  it("as larguras somam 100, a da etapa é a maior, e há uma por coluna", () => {
    for (let meses = 1; meses <= MAXIMO_DE_MESES_DO_CRONOGRAMA; meses++) {
      const l = largurasDoCronograma(meses);
      expect(l, `${meses} meses`).toHaveLength(meses + 1);
      expect(larguraDaTabela(l)).toBeCloseTo(100, 6);
      if (meses >= 2) expect(Math.max(...l)).toBe(l[0]);
      expect(Math.min(...l)).toBeGreaterThanOrEqual(1);
    }
    expect(largurasDoCronograma(6)).toEqual([40, 10, 10, 10, 10, 10, 10]);
    expect(largurasDoCronograma(12)).toEqual([30.4, ...Array(12).fill(5.8)]);
  });

  it("com o mês inicial (R27o-3), os anos em cima dos meses deles, “Etapa” nas duas linhas e a marca escolhida", () => {
    const q = cronogramaNovo(etapas, 6, { inicio: { mes: 11, ano: 2027 }, marca: "•" }) as Tabela;
    expect(grade(q)).toEqual([
      ["Etapa", "2027", "", "2028", "", "", ""],
      ["", "Nov", "Dez", "Jan", "Fev", "Mar", "Abr"],
      ["Revisão da literatura", "•", "•", "•", "", "", ""],
      ["Coleta de dados", "", "", "•", "•", "•", ""],
      ["Escrita", "", "", "", "", "", "•"],
    ]);
    expect(q.cabecalho).toBe(2);
    expect(q.juncoes).toEqual([
      { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
      { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
      { linha: 0, coluna: 3, linhas: 1, colunas: 4 },
    ]);
    // Com mais de 9 meses, só a primeira letra cabe na coluna; o ano de um mês só ganha largura.
    const longo = cronogramaNovo(etapas, 24, { inicio: { mes: 12, ano: 2027 } }) as Tabela;
    expect(grade(longo)[1].slice(1, 5)).toEqual(["D", "J", "F", "M"]);
    expect(longo.larguras![1]).toBe(8);
    expect(conferirCronograma(etapas, 6, { mes: 3, ano: 27 })).toBe("Escreva o ano com quatro números.");
  });

  it("com o mês inicial, a grade passa na conferência do arquivo e volta do editor igual, de 1 a 24 meses e em todo mês", () => {
    for (let meses = 1; meses <= MAXIMO_DE_MESES_DO_CRONOGRAMA; meses++)
      for (let mes = 1; mes <= 12; mes++) {
        const q = cronogramaNovo([{ nome: "Tudo", de: 1, ate: meses }], meses, { inicio: { mes, ano: 2027 } }) as Tabela;
        expect(conferirGrade(q), `${meses} meses, do ${mes}`).toBeNull();
        expect(larguraDaTabela(q.larguras!)).toBeCloseTo(100, 6);
        if (meses >= 2) expect(Math.max(...q.larguras!)).toBe(q.larguras![0]);
      }
    const q = cronogramaNovo(etapas, 6, { inicio: { mes: 11, ano: 2027 } }) as Tabela;
    expect(blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos([q])).toJSON())[0]).toEqual(q);
  });

  it("a grade que sai passa na conferência do arquivo, de 1 a 24 meses", () => {
    for (let meses = 1; meses <= MAXIMO_DE_MESES_DO_CRONOGRAMA; meses++) {
      const q = cronogramaNovo([{ nome: "Tudo", de: 1, ate: meses }], meses) as Tabela;
      expect(conferirGrade(q), `${meses} meses`).toBeNull();
    }
  });
});

describe("a conferência dos dados", () => {
  it("aceita etapas certas e ignora as sem nome", () => {
    expect(conferirCronograma(etapas, 6)).toBeNull();
    expect(conferirCronograma([...etapas, { nome: "", de: 9, ate: 1 }], 6)).toBeNull();
  });

  it("recusa, dizendo o motivo, os meses fora da faixa, as etapas fora dos meses e o fim antes do começo", () => {
    expect(conferirCronograma(etapas, 0)).toBe("Os meses vão de 1 a 24.");
    expect(conferirCronograma(etapas, 25)).toBe("Os meses vão de 1 a 24.");
    expect(conferirCronograma(etapas, 2.5)).toBe("Os meses vão de 1 a 24.");
    expect(conferirCronograma([{ nome: " ", de: 1, ate: 1 }], 6)).toBe("Escreva ao menos uma etapa.");
    expect(conferirCronograma([], 6)).toBe("Escreva ao menos uma etapa.");
    expect(conferirCronograma([{ nome: "Escrita", de: 5, ate: 7 }], 6)).toBe("A etapa “Escrita” precisa ficar entre o mês 1 e o mês 6.");
    expect(conferirCronograma([{ nome: "Escrita", de: 0, ate: 2 }], 6)).toBe("A etapa “Escrita” precisa ficar entre o mês 1 e o mês 6.");
    expect(conferirCronograma([{ nome: "Escrita", de: 4, ate: 2 }], 6)).toBe("Na etapa “Escrita”, o mês do começo vem depois do mês do fim.");
  });
});

describe("no editor", () => {
  const estado = (blocos: Bloco[]) => {
    const e = EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
    return e.apply(e.tr.setSelection(TextSelection.create(e.doc, 1)));
  };

  it("entra como um quadro depois do bloco do cursor, e volta do editor igual", () => {
    const e = estado([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }]);
    const depois = e.apply(inserirCronograma(e, etapas, 6));
    const blocos = blocosDoEditor(depois.doc.toJSON());
    const q = blocos.find((b): b is Tabela => b.tipo === "tabela")!;
    expect(grade(q)[1]).toEqual(["Revisão da literatura", "X", "X", "X", "", "", ""]);
    expect(q).toMatchObject({ especie: "quadro", fontePropria: true, cabecalho: 1, larguras: [40, 10, 10, 10, 10, 10, 10] });
    expect(q.alinhamentos).toHaveLength(4 * 6);
    expect(conferirGrade(q)).toBeNull();
    expect(blocos[0]).toMatchObject({ tipo: "paragrafo" });
  });

  it("depois de inserido, edita-se como qualquer quadro: o arquivo guarda uma Tabela comum (o formato não muda)", () => {
    const q = cronogramaNovo(etapas, 6) as Tabela;
    expect(Object.keys(q).sort()).toEqual(["alinhamentos", "cabecalho", "especie", "fonte", "fontePropria", "id", "larguras", "linhas", "titulo", "tipo"].sort());
  });
});

describe("no PDF", () => {
  function compila(arquivo: string, meses: number) {
    const doc: Documento = structuredClone(documentoDeProva().documento);
    const q = cronogramaNovo([{ nome: "Revisão da literatura e elaboração do referencial teórico", de: 1, ate: Math.ceil(meses / 2) }, { nome: "Escrita", de: meses, ate: meses }], meses);
    doc.blocos.splice(2, 0, q);
    mapearImagens(compilador, doc);
    const n = carregarNorma(arquivo);
    const typst = documentoParaTypst(doc, n.modelo, { csl: n.csl });
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      throw new Error("o Typst não compilou");
    }
    return typst;
  }

  it.each([["abnt.txt"], ["apa.txt"]])("compila, em %s, com 6 e com 12 meses (e com 24)", (arquivo) => {
    for (const meses of [6, 12, 24]) compila(arquivo, meses);
  });

  it("a ABNT conta como Quadro e leva a fonte do próprio autor; as colunas dos meses saem centralizadas", () => {
    const typst = compila("abnt.txt", 6);
    expect(typst).toContain("Cronograma de atividades");
    expect(typst).toMatch(/align: center/);
  });
});
