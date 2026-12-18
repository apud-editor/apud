// R6k-3 (item 3): as funções do alcance (modelos/alcance.ts). Os testes dos princípios estão no fim: o modelo que faz a
// citação longa seguir o texto se comporta como a APA, seja qual for o nome dele; nenhuma função lê o nome ou o código
// do modelo; e todas rodam em todos os modelos do Apud e num modelo inventado.

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { carregarModelo, comoNaNorma, documentoDeProva, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { fimDaAbertura } from "../documento/lista";
import type { Bloco, Documento } from "../documento/modelo";
import { aplicarAjustes } from "./ajustes";
import {
  citacaoAcompanha,
  desligarCitacaoAcompanha,
  igualar,
  iguaisAPartirDoSoEste,
  ligarCitacaoAcompanha,
  mudarOTrabalhoTodo,
  NOME_DOS_BLOCOS_COM_SO_ESTE,
  oQueIgualar,
  oQueMuda,
  type Escolhas,
  type PropriedadeDoAlcance,
} from "./alcance";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido } from "./tipos";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");

/** O resultado de uma mudança que tem de dar certo. */
function ok<T>(r: { ok: true; resultado: T } | { ok: false; erro: string }): T {
  if (!r.ok) throw new Error(r.erro);
  return r.resultado;
}

/** O valor que vale no elemento, com as escolhas. */
const vale = (base: ModeloResolvido, escolhas: Escolhas, elemento: string, propriedade: string) => valorEfetivo(aplicarAjustes(base, escolhas).modelo!, elemento, propriedade)?.texto;

/** O documento de prova no modelo, com o texto trocado pelos blocos dados. */
function comOTexto(base: ModeloResolvido, blocos: Bloco[]): Documento {
  const prova = comoNaNorma(documentoDeProva().documento, base);
  const inicio = fimDaAbertura(prova.blocos);
  return { ...prova, blocos: [...prova.blocos.slice(0, inicio), ...blocos] };
}

const par = (texto: string, excecoes?: Record<string, string>): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }], ...(excecoes ? { excecoes } : {}) });
const TEXTO: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] },
  par("A"),
  par("B", { tamanho: "10 pt", entrelinha: "simples" }),
  { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "Item" }] }], excecoes: { tamanho: "14 pt" } },
  { tipo: "citacaoLonga", paragrafos: [[{ texto: "Uma citação longa." }]], excecoes: { tamanho: "11 pt" } },
  { tipo: "titulo", nivel: 2, trechos: [{ texto: "Meio" }] },
  par("C"),
  { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "Item" }] }] },
  { tipo: "citacaoLonga", paragrafos: [[{ texto: "Outra citação longa." }]] },
  { tipo: "referencias" },
];

// ---------------------------------------------------------------------------

describe("a) o trabalho todo", () => {
  it("ABNT: o texto vai a 14 pt, o Parágrafo mudado em “Iguais” sai; a citação longa, as notas e o número da página ficam", () => {
    const novas = ok(mudarOTrabalhoTodo(abnt, { "Parágrafo › tamanho": "11 pt" }, "tamanho", "14 pt"));
    expect(novas).toEqual({ "Texto › tamanho": "14 pt" });
    expect(vale(abnt, novas, "paragrafo", "tamanho")).toBe("14 pt");
    expect(vale(abnt, novas, "citacaoLonga", "tamanho")).toBe("10 pt");
    expect(vale(abnt, novas, "nota", "tamanho")).toBe("10 pt");
    expect(vale(abnt, novas, "pagina.numero", "tamanho")).toBe("10 pt");
    expect(vale(abnt, novas, "ilustracoes.fonte", "tamanho")).toBe("10 pt");
  });

  it("ABNT: 12 → 10 → 12 não prende a citação longa em 12 (a comparação é com o modelo)", () => {
    const em10 = ok(mudarOTrabalhoTodo(abnt, {}, "tamanho", "10 pt"));
    expect(em10).toEqual({ "Texto › tamanho": "10 pt" });
    const em12 = ok(mudarOTrabalhoTodo(abnt, em10, "tamanho", "12 pt"));
    expect(em12).toEqual({});
    expect(vale(abnt, em12, "citacaoLonga", "tamanho")).toBe("10 pt");
  });

  it("APA: a entrelinha 1,5 leva junto o que o modelo põe em duplo à parte (página de título, tabela, identificação, fonte); as notas ficam", () => {
    const novas = ok(mudarOTrabalhoTodo(apa, {}, "entrelinha", "1,5"));
    expect(novas).toEqual({
      "Texto › entrelinha": "1,5",
      "Ilustrações › Tabela › entrelinha": "como no texto",
      "Ilustrações › Identificação › entrelinha": "como no texto",
      "Ilustrações › Fonte e nota › entrelinha": "como no texto",
      "Abertura › Página de título › entrelinha": "como no texto",
    });
    expect(vale(apa, novas, "abertura.paginaDeTitulo", "entrelinha")).toBe("1,5");
    expect(vale(apa, novas, "nota", "entrelinha")).toBe("simples");
    // Voltar ao valor do modelo apaga tudo o que a função escreveu.
    expect(ok(mudarOTrabalhoTodo(apa, novas, "entrelinha", "duplo"))).toEqual({});
  });

  it("APA: o tamanho vai no par “fonte e tamanho”, e a fonte fica", () => {
    const comArial = { "Texto › fonte e tamanho": "Arial 11 pt" };
    const novas = ok(mudarOTrabalhoTodo(apa, comArial, "tamanho", "14 pt"));
    expect(novas).toEqual({ "Texto › fonte e tamanho": "Arial 14 pt" });
    expect(vale(apa, novas, "texto", "fonte")).toBe("Arial");
    expect(ok(mudarOTrabalhoTodo(apa, {}, "tamanho", "14 pt"))).toEqual({ "Texto › fonte e tamanho": "Times New Roman 14 pt" });
    expect(ok(mudarOTrabalhoTodo(apa, { "Texto › fonte e tamanho": "Times New Roman 14 pt" }, "tamanho", "12 pt"))).toEqual({});
  });

  it("o que a pessoa mudou em “Iguais” fica", () => {
    const novas = ok(mudarOTrabalhoTodo(abnt, { "Títulos › tamanho": "14 pt", "Citação longa › entrelinha": "1,5" }, "tamanho", "13 pt"));
    expect(novas).toEqual({ "Títulos › tamanho": "14 pt", "Citação longa › entrelinha": "1,5", "Texto › tamanho": "13 pt" });
  });

  it("o alinhamento: a mesma regra, escrevendo o valor (o alinhamento não tem “como no texto”)", () => {
    expect(ok(mudarOTrabalhoTodo(abnt, { "Parágrafo › alinhamento": "à direita" }, "alinhamento", "à esquerda"))).toEqual({ "Texto › alinhamento": "à esquerda" });
    // Um modelo que escreve as referências justificadas, como o texto: elas acompanham, e voltam com ele.
    const base = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [["referencias", "alinhamento", "justificado"]])).modelo;
    const esquerda = ok(mudarOTrabalhoTodo(base, {}, "alinhamento", "à esquerda"));
    expect(esquerda).toEqual({ "Texto › alinhamento": "à esquerda", "Lista de referências › alinhamento": "à esquerda" });
    expect(ok(mudarOTrabalhoTodo(base, esquerda, "alinhamento", "justificado"))).toEqual({});
    // O título sem número (centralizado no modelo) fica.
    expect(vale(base, esquerda, "titulos.semNumero", "alinhamento")).toBe("centralizado");
  });

  it("R6k-4: “ao centro” e “à direita” não valem no trabalho todo (o PDF põe o texto à esquerda); voltar ao do modelo vale", () => {
    expect(mudarOTrabalhoTodo(abnt, {}, "alinhamento", "centralizado")).toEqual({ ok: false, erro: "Só para um bloco ou para um tipo." });
    expect(mudarOTrabalhoTodo(abnt, {}, "alinhamento", "à direita")).toMatchObject({ ok: false });
    // Um modelo da pessoa com o texto ao centro: voltar a ele vale (é o valor do modelo).
    const centro = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo ao centro", [["texto", "alinhamento", "centralizado"]])).modelo;
    const esquerda = ok(mudarOTrabalhoTodo(centro, {}, "alinhamento", "à esquerda"));
    expect(ok(mudarOTrabalhoTodo(centro, esquerda, "alinhamento", "centralizado"))).toEqual({});
  });

  it("um valor que não vale volta com o erro", () => {
    expect(mudarOTrabalhoTodo(abnt, {}, "tamanho", "grande")).toMatchObject({ ok: false });
  });
});

describe("b) citação longa acompanha o texto", () => {
  it("ABNT, tamanho: o grupo é só a citação longa; ligar escreve “como no texto”; desligar volta ao modelo ou ao que a pessoa tinha", () => {
    expect(citacaoAcompanha(abnt, {}, "tamanho")).toEqual({ grupo: [{ elemento: "citacaoLonga", nome: "Citação longa", segue: false }], todos: false });
    const ligado = ligarCitacaoAcompanha(abnt, {}, "tamanho");
    expect(ligado).toEqual({ "Citação longa › tamanho": "como no texto" });
    expect(citacaoAcompanha(abnt, ligado, "tamanho").todos).toBe(true);
    expect(vale(abnt, { ...ligado, "Texto › tamanho": "14 pt" }, "citacaoLonga", "tamanho")).toBe("14 pt");
    expect(desligarCitacaoAcompanha(abnt, ligado, "tamanho")).toEqual({});
    expect(desligarCitacaoAcompanha(abnt, ligado, "tamanho", { citacaoLonga: "11 pt" })).toEqual({ "Citação longa › tamanho": "11 pt" });
  });

  it("ABNT, entrelinha: entram as referências e as folhas da Abertura que o modelo faz em simples", () => {
    const { grupo, todos } = citacaoAcompanha(abnt, {}, "entrelinha");
    expect(grupo.map((g) => g.elemento)).toEqual(["citacaoLonga", "referencias", "abertura.resumo", "abertura.pecas.natureza", "abertura.pecas.orientador"]);
    expect(todos).toBe(false);
    const ligado = ligarCitacaoAcompanha(abnt, {}, "entrelinha");
    expect(Object.values(ligado)).toEqual(Array(5).fill("como no texto"));
    expect(vale(abnt, ligado, "referencias", "entrelinha")).toBe("1,5");
    // Fora do grupo: as notas e a tabela ficam em simples.
    expect(vale(abnt, ligado, "nota", "entrelinha")).toBe("simples");
    expect(vale(abnt, ligado, "ilustracoes.tabela", "entrelinha")).toBe("simples");
    expect(desligarCitacaoAcompanha(abnt, ligado, "entrelinha")).toEqual({});
  });

  it("APA: a citação longa já acompanha; ligar não muda nada; desligar guarda o número de agora", () => {
    expect(citacaoAcompanha(apa, {}, "tamanho")).toEqual({ grupo: [{ elemento: "citacaoLonga", nome: "Citação longa", segue: true }], todos: true });
    expect(ligarCitacaoAcompanha(apa, {}, "tamanho")).toEqual({});
    expect(desligarCitacaoAcompanha(apa, { "Texto › fonte e tamanho": "Times New Roman 13 pt" }, "tamanho")).toEqual({ "Texto › fonte e tamanho": "Times New Roman 13 pt", "Citação longa › tamanho": "13 pt" });
  });
});

describe("c) igualar", () => {
  it("tira o “só este” da propriedade nos blocos do texto e o “Iguais” dos parágrafos, títulos, listas e tabelas; a citação longa e o Texto ficam", () => {
    const doc = comOTexto(abnt, TEXTO);
    const escolhas = { "Texto › tamanho": "13 pt", "Parágrafo › tamanho": "11 pt", "Títulos › Nível 2 › tamanho": "14 pt", "Listas › tamanho": "13 pt", "Ilustrações › Tabela › tamanho": "11 pt", "Citação longa › tamanho": "11 pt", "Parágrafo › alinhamento": "à esquerda" };
    const r = igualar(abnt, escolhas, doc, "tamanho");
    expect(r.escolhas).toEqual({ "Texto › tamanho": "13 pt", "Citação longa › tamanho": "11 pt", "Parágrafo › alinhamento": "à esquerda" });
    const inicio = fimDaAbertura(doc.blocos);
    const texto = r.documento.blocos.slice(inicio) as Bloco[];
    expect(texto[2]).toEqual(par("B", { entrelinha: "simples" }));
    expect("excecoes" in texto[3]).toBe(false);
    expect(texto[4]).toMatchObject({ excecoes: { tamanho: "11 pt" } });
    // Nada mudou no documento recebido.
    expect((doc.blocos[inicio + 2] as { excecoes?: object }).excecoes).toEqual({ tamanho: "10 pt", entrelinha: "simples" });
  });
});

describe("d) “Iguais” a partir de um bloco com “só este”", () => {
  it("o elemento muda para todos e o bloco perde a exceção daquela propriedade; as outras ficam", () => {
    const r = ok(iguaisAPartirDoSoEste(abnt, {}, { tamanho: "10 pt", alinhamento: "centralizado" }, "paragrafo", "tamanho", "11 pt"));
    expect(r).toEqual({ escolhas: { "Parágrafo › tamanho": "11 pt" }, excecoes: { alinhamento: "centralizado" } });
    expect(ok(iguaisAPartirDoSoEste(abnt, {}, { tamanho: "10 pt" }, "paragrafo", "tamanho", "11 pt")).excecoes).toBeUndefined();
  });
});

describe("e) o que muda e o que fica", () => {
  const doc = comOTexto(abnt, TEXTO);
  const inicio = fimDaAbertura(doc.blocos);
  const i = (k: number) => inicio + k;

  it("o trabalho todo: mudam os blocos que seguem o texto; ficam a citação longa, as notas, o número da página, a fonte e os blocos com “só este”", () => {
    const r = oQueMuda(abnt, {}, doc, { tipo: "trabalho todo" }, "tamanho");
    expect(r.mudam).toEqual([i(0), i(1), i(5), i(6), i(7), i(9)]);
    expect(r.ficam).toEqual(
      expect.arrayContaining([
        { elemento: "só este", nome: NOME_DOS_BLOCOS_COM_SO_ESTE, blocos: [i(2), i(3), i(4)] },
        { elemento: "citacaoLonga", nome: "Citação longa", blocos: [i(8)] },
        { elemento: "nota", nome: "Nota de rodapé", blocos: [] },
        { elemento: "pagina.numero", nome: "Número da página", blocos: [] },
        { elemento: "ilustracoes.fonte", nome: "Fonte e nota", blocos: [] },
      ]),
    );
  });

  it("o que a pessoa mudou em “Iguais” fica, com os blocos dele", () => {
    const r = oQueMuda(abnt, { "Listas › tamanho": "11 pt" }, doc, { tipo: "trabalho todo" }, "tamanho");
    expect(r.mudam).not.toContain(i(7));
    expect(r.ficam).toContainEqual({ elemento: "listas", nome: "Listas", blocos: [i(7)] });
  });

  it("a citação acompanha: mudam as citações longas (e, na entrelinha, a lista de referências); ficam as notas, o número da página, o cabeçalho, as tabelas, as ilustrações e os títulos", () => {
    const tamanho = oQueMuda(abnt, {}, doc, { tipo: "citação acompanha" }, "tamanho");
    expect(tamanho.mudam).toEqual([i(4), i(8)]);
    expect(tamanho.ficam.map((f) => f.elemento)).toEqual(["titulos", "nota", "pagina.numero", "pagina.cabecalho", "ilustracoes.tabela", "ilustracoes"]);
    expect(tamanho.ficam.find((f) => f.elemento === "titulos")!.blocos).toEqual([i(0), i(5)]);
    expect(oQueMuda(abnt, {}, doc, { tipo: "citação acompanha" }, "entrelinha").mudam).toEqual([i(4), i(8), i(9)]);
  });

  it("igualar: mudam os blocos com “só este” e os do que a pessoa mudou; fica o grupo da citação longa", () => {
    const r = oQueMuda(abnt, { "Títulos › tamanho": "14 pt" }, doc, { tipo: "igualar" }, "tamanho");
    // A lista de referências (i(9)) muda porque o título dela é um título de nível 1 sem número (conferido no PDF).
    expect(r.mudam).toEqual([i(0), i(2), i(3), i(5), i(9)]);
    expect(r.ficam).toEqual([{ elemento: "citacaoLonga", nome: "Citação longa", blocos: [i(4), i(8)] }]);
  });

  it("“Iguais” num elemento: mudam os blocos dele sem “só este”; “só este”: só os escolhidos", () => {
    expect(oQueMuda(abnt, {}, doc, { tipo: "iguais", elemento: "paragrafo" }, "tamanho")).toEqual({ mudam: [i(1), i(6)], ficam: [{ elemento: "só este", nome: NOME_DOS_BLOCOS_COM_SO_ESTE, blocos: [i(2)] }] });
    expect(oQueMuda(abnt, {}, doc, { tipo: "iguais", elemento: "titulos" }, "tamanho").mudam).toEqual([i(0), i(5), i(9)]);
    expect(oQueMuda(abnt, {}, doc, { tipo: "iguais", elemento: "titulos" }, "entrelinha").mudam).toEqual([i(0), i(5)]);
    expect(oQueMuda(abnt, {}, doc, { tipo: "só este", blocos: [i(6)] }, "tamanho")).toEqual({ mudam: [i(6)], ficam: [] });
  });
});

describe("f) R6k-4: o que o “Igualar” desfaz, o Quadro e o que está em volta do texto", () => {
  const doc = comOTexto(abnt, TEXTO);
  const inicio = fimDaAbertura(doc.blocos);

  it("diz os elementos pelo nome do menu (“Título 1”, não “Nível 1”) e conta os blocos com “só este” fora do grupo da citação", () => {
    const r = oQueIgualar(abnt, { "Títulos › Nível 1 › tamanho": "14 pt", "Parágrafo › entrelinha": "simples" }, doc, "tamanho");
    // O parágrafo B e a lista têm "só este" no tamanho; a citação longa também tem, mas é do grupo dela.
    expect(r).toEqual({ elementos: [{ elemento: "titulos.nivel1", nome: "Título 1" }], blocosSoEste: 2, ha: true });
  });

  it("um Título 3 mudado num texto sem título 3: zero blocos, mas o botão aparece", () => {
    const semSoEste = comOTexto(abnt, [par("A")]);
    expect(oQueIgualar(abnt, { "Títulos › Nível 3 › tamanho": "14 pt" }, semSoEste, "tamanho")).toEqual({ elementos: [{ elemento: "titulos.nivel3", nome: "Título 3" }], blocosSoEste: 0, ha: true });
    expect(oQueIgualar(abnt, {}, semSoEste, "tamanho").ha).toBe(false);
  });

  it("“Iguais” na Tabela: o Quadro com valor próprio fica de fora, com o nome dele", () => {
    const tabela = (especie?: "quadro"): Bloco => ({ tipo: "tabela", linhas: [[{ trechos: [{ texto: "x" }] }]], ...(especie ? { especie } : {}) }) as unknown as Bloco;
    const d = comOTexto(abnt, [tabela(), tabela("quadro")]);
    const i0 = fimDaAbertura(d.blocos);
    const r = oQueMuda(abnt, { "Ilustrações › Tabela › Quadro › tamanho": "11 pt" }, d, { tipo: "iguais", elemento: "ilustracoes.tabela" }, "tamanho");
    expect(r.mudam).toEqual([i0]);
    expect(r.ficam).toEqual([{ elemento: "ilustracoes.tabela.quadro", nome: expect.any(String), blocos: [i0 + 1] }]);
    // Sem o valor próprio, o Quadro acompanha a Tabela.
    expect(oQueMuda(abnt, {}, d, { tipo: "iguais", elemento: "ilustracoes.tabela" }, "tamanho").mudam).toEqual([i0, i0 + 1]);
  });

  it("o trabalho todo devolve as notas, o número da página e a linha da fonte em “ficam”, sem blocos (a frase olha só quem tem)", () => {
    const r = oQueMuda(abnt, {}, doc, { tipo: "trabalho todo" }, "tamanho");
    const semBlocos = r.ficam.filter((f) => f.blocos.length === 0).map((f) => f.elemento);
    expect(semBlocos).toEqual(expect.arrayContaining(["nota", "pagina.numero", "ilustracoes.fonte"]));
    expect(inicio).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Os princípios

/** Um modelo da pessoa sobre o de base, com as regras dadas. */
const daPessoa = (base: string, regras: [string, string, string][]) => normaDoModeloDaPessoa(modeloDaPessoaCom(base, "Modelo da revista", regras)).modelo;

describe("os princípios: nenhum modelo tem regra só dele", () => {
  it("a ABNT com a citação longa “como no texto” se comporta como a APA; a APA com a citação em 10 pt, como a ABNT", () => {
    const abntQueSegue = daPessoa("abnt.txt", [["citacaoLonga", "tamanho", "como no texto"]]);
    const apaEm10 = daPessoa("apa.txt", [["citacaoLonga", "tamanho", "10 pt"]]);
    const doc = (base: ModeloResolvido) => comOTexto(base, TEXTO);
    const daCitacao = (base: ModeloResolvido) => {
      const d = doc(base);
      const r = oQueMuda(base, {}, d, { tipo: "trabalho todo" }, "tamanho");
      const citacao = fimDaAbertura(d.blocos) + 8;
      return { segue: citacaoAcompanha(base, {}, "tamanho").todos, muda: r.mudam.includes(citacao), ligar: ligarCitacaoAcompanha(base, {}, "tamanho") };
    };
    expect(daCitacao(abntQueSegue)).toEqual(daCitacao(apa));
    expect(daCitacao(abntQueSegue)).toEqual({ segue: true, muda: true, ligar: {} });
    expect(daCitacao(apaEm10)).toEqual({ segue: false, muda: false, ligar: { "Citação longa › tamanho": "como no texto" } });
    expect(daCitacao(abnt)).toEqual(daCitacao(apaEm10));
    // E o trabalho todo deixa a citação em 10 pt nos dois.
    expect(vale(apaEm10, ok(mudarOTrabalhoTodo(apaEm10, {}, "tamanho", "14 pt")), "citacaoLonga", "tamanho")).toBe("10 pt");
  });

  it("nenhuma função lê o nome ou o código do modelo", () => {
    // No código: sem comentários, o arquivo não fala de ABNT, APA, nome nem código do modelo.
    const codigo = readFileSync(new URL("./alcance.ts", import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(codigo).not.toMatch(/\babnt\b|\bapa\b|identificacao|\.codigo\b|cadeia/i);
    // Na prática: o mesmo modelo com outro nome dá o mesmo resultado.
    const renomeado: ModeloResolvido = { ...apa, identificacao: { ...apa.identificacao, nome: "Outro nome" } };
    for (const p of ["tamanho", "entrelinha", "alinhamento"] as const) {
      const valor = p === "tamanho" ? "14 pt" : p === "entrelinha" ? "1,5" : "justificado";
      expect(mudarOTrabalhoTodo(renomeado, {}, p, valor)).toEqual(mudarOTrabalhoTodo(apa, {}, p, valor));
    }
  });

  const modelos: Array<[string, () => ModeloResolvido]> = [
    ...readdirSync(new URL("../../modelos", import.meta.url))
      .filter((a) => a.endsWith(".txt"))
      .map((a): [string, () => ModeloResolvido] => [a, () => carregarModelo(a)]),
    ["inventado (referências em 10 pt, títulos em 14 pt)", () => daPessoa("abnt.txt", [["referencias", "tamanho", "10 pt"], ["titulos", "tamanho", "14 pt"]])],
  ];

  it.each(modelos)("%s: as funções rodam, e o trabalho todo segue a regra pelos valores", (_nome, carregar) => {
    const base = carregar();
    const doc = comOTexto(base, TEXTO);
    const valores: Record<PropriedadeDoAlcance, [string, string]> = { tamanho: ["14 pt", "11 pt"], entrelinha: ["duplo", "simples"], alinhamento: ["à esquerda", "justificado"] };
    for (const p of ["tamanho", "entrelinha", "alinhamento"] as const) {
      const doTexto = valorEfetivo(base, "texto", p)!.texto;
      for (const valor of valores[p]) {
        if (valor === doTexto) continue;
        const novas = ok(mudarOTrabalhoTodo(base, {}, p, valor));
        expect(vale(base, novas, "texto", p), p).toBe(valor);
        expect(vale(base, novas, "paragrafo", p), p).toBe(valor);
        // Cada elemento com valor próprio no modelo: se o modelo o põe com o Texto, vai junto; senão, fica.
        for (const [elemento, props] of base.valores) {
          const v = props.get(p);
          if (!v || elemento === "texto") continue;
          const junto = v.texto === doTexto || v.texto === "como no texto";
          expect(vale(base, novas, elemento, p), `${elemento} › ${p}`).toBe(junto ? valor : v.texto);
        }
        // Voltar ao valor do modelo limpa tudo.
        expect(ok(mudarOTrabalhoTodo(base, novas, p, doTexto)), p).toEqual({});
        // As outras funções rodam sem erro.
        for (const alcance of [{ tipo: "trabalho todo" }, { tipo: "citação acompanha" }, { tipo: "igualar" }, { tipo: "iguais", elemento: "listas" }] as const) oQueMuda(base, novas, doc, alcance, p);
        igualar(base, novas, doc, p);
      }
      if (p !== "alinhamento") {
        const ligado = ligarCitacaoAcompanha(base, {}, p);
        expect(citacaoAcompanha(base, ligado, p).todos).toBe(true);
        expect(desligarCitacaoAcompanha(base, ligado, p)).toEqual(citacaoAcompanha(base, {}, p).todos ? { [`Citação longa › ${p}`]: vale(base, {}, "citacaoLonga", p) } : {});
      }
    }
  });

  it("no modelo inventado, as referências em 10 pt ficam no trabalho todo e entram no grupo da citação; os títulos em 14 pt ficam", () => {
    const base = daPessoa("abnt.txt", [["referencias", "tamanho", "10 pt"], ["titulos", "tamanho", "14 pt"]]);
    const novas = ok(mudarOTrabalhoTodo(base, {}, "tamanho", "13 pt"));
    expect(vale(base, novas, "referencias", "tamanho")).toBe("10 pt");
    expect(vale(base, novas, "titulos.nivel2", "tamanho")).toBe("14 pt");
    expect(citacaoAcompanha(base, {}, "tamanho").grupo.map((g) => g.elemento)).toEqual(["citacaoLonga", "referencias"]);
  });
});
