// As mudanças por cima de um estilo CSL (4a-3, decisão 10), conferidas com os
// estilos reais do Zotero (testes/estilos) e com os do Apud: sem pedido, nada
// muda; com pedido, a lista muda e a citação no texto fica como o estilo faz
// (escolha do Francisco, 01/12/2026), menos o et al. da citação.

import { describe, expect, it, vi } from "vitest";

// Ler um estilo grande do Zotero (o Chicago tem 168 KB, a APA 86 KB) leva até meio segundo no
// citeproc-js, e mais numa máquina lenta do GitHub: estes testes leem vários.
vi.setConfig({ testTimeout: 60_000 });
import CSL from "citeproc";
import { estiloDoZotero, estilosDoApud } from "../../scripts/prova-lib";
import { montarLista, textoDaReferencia, type ItemCsl } from "./lista";
import { aplicarMudancasPorCima, PREFIXO_DA_LISTA, type MudancasPorCima } from "./por-cima";
import { TERMOS_DO_CSL } from "./termos-do-csl";

const ESTILOS = [
  "apa.csl",
  "nlm-citation-sequence.csl",
  "ieee.csl",
  "modern-language-association.csl",
  "chicago-author-date.csl",
  "associacao-brasileira-de-normas-tecnicas-ufrgs.csl",
  "elsevier-vancouver-author-date.csl",
];

const OBRAS: ItemCsl[] = [
  { id: "livro", type: "book", title: "Psicologia clínica", author: [{ family: "Silva", given: "João Pedro" }, { family: "Souza", given: "Maria" }], issued: { "date-parts": [[2019]] }, publisher: "Vozes", "publisher-place": "Petrópolis" },
  {
    id: "artigo",
    type: "article-journal",
    title: "O acolhimento",
    author: [{ family: "Lima", given: "Ana" }, { family: "Costa", given: "Beatriz" }, { family: "Reis", given: "Carla" }, { family: "Dias", given: "Davi" }],
    issued: { "date-parts": [[2018]] },
    "container-title": "Revista X",
    volume: "3",
    page: "1-10",
    URL: "https://x.org/a",
    accessed: { "date-parts": [[2025, 5, 15]] },
  },
  { id: "capitulo", type: "chapter", title: "Um capítulo", author: [{ family: "Melo", given: "Rui" }], editor: [{ family: "Nunes", given: "Lia" }], "container-title": "O livro", issued: { "date-parts": [[2020]] }, publisher: "Ed", "publisher-place": "SP", page: "3-9" },
];

const lista = (csl: string) => montarLista(csl, OBRAS).referencias.map(textoDaReferencia);
const daObra = (csl: string, id: string) => textoDaReferencia(montarLista(csl, OBRAS).referencias.find((r) => r.id === id)!);

/** As citações no texto, montadas direto pelo citeproc-js (a 4a-3b põe isso no motor do Apud). */
function citacoes(csl: string): string[] {
  const porId = new Map(OBRAS.map((o) => [o.id, o]));
  const motor = new CSL.Engine({ retrieveLocale: (l) => TERMOS_DO_CSL[l] ?? TERMOS_DO_CSL["en-US"], retrieveItem: (id) => porId.get(id) }, csl, "pt-BR", true);
  motor.setOutputFormat("text");
  motor.updateItems(OBRAS.map((o) => o.id));
  return OBRAS.map((o) => (motor as unknown as { makeCitationCluster(i: unknown[]): string }).makeCitationCluster([{ id: o.id }]));
}

describe("sem pedido, o estilo volta como veio", () => {
  it("letra por letra, nos estilos do Zotero e nos do Apud", () => {
    for (const nome of ESTILOS) expect(aplicarMudancasPorCima(estiloDoZotero(nome), {})).toBe(estiloDoZotero(nome));
    for (const e of estilosDoApud()) expect(aplicarMudancasPorCima(e.conteudo, {})).toBe(e.conteudo);
  });
});

describe("as mudanças valem em qualquer estilo (decisão 10)", () => {
  it("o et al. na lista: a partir de 3 autores, ou todos os autores", () => {
    const apa = estiloDoZotero("apa.csl");
    expect(daObra(apa, "artigo")).toMatch(/^Lima, A., Costa, B., Reis, C., & Dias, D. \(2018\)/);
    expect(daObra(aplicarMudancasPorCima(apa, { etAlNaLista: { aPartirDe: 3, primeiros: 1 } }), "artigo")).toMatch(/^Lima, A\.,? et al\. \(2018\)/);
    const vancouver = estiloDoZotero("nlm-citation-sequence.csl");
    expect(daObra(aplicarMudancasPorCima(vancouver, { etAlNaLista: { aPartirDe: 4, primeiros: 3 } }), "artigo")).toContain("Lima A, Costa B, Reis C, et al.");
    const ufrgs = estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    expect(daObra(ufrgs, "artigo")).toMatch(/^LIMA, Ana et al\./);
    expect(daObra(aplicarMudancasPorCima(ufrgs, { etAlNaLista: "todos" }), "artigo")).toMatch(/^LIMA, Ana; COSTA, Beatriz; REIS, Carla; DIAS, Davi\./);
  });

  it("os prenomes: só as iniciais, ou por extenso", () => {
    const ufrgs = estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    expect(daObra(aplicarMudancasPorCima(ufrgs, { prenomes: "iniciais" }), "livro")).toMatch(/^SILVA, J\. P\.; SOUZA, M\./);
    const apa = estiloDoZotero("apa.csl");
    expect(daObra(aplicarMudancasPorCima(apa, { prenomes: "por extenso" }), "livro")).toMatch(/^Silva, João Pedro, & Souza, Maria\./);
    const mla = estiloDoZotero("modern-language-association.csl");
    expect(daObra(aplicarMudancasPorCima(mla, { prenomes: "iniciais" }), "livro")).toMatch(/^Silva, J\. P\., e M\. Souza\./);
  });

  it("entre os dois últimos autores: “e”, “&” ou nada", () => {
    const apa = estiloDoZotero("apa.csl");
    expect(daObra(aplicarMudancasPorCima(apa, { antesDoUltimo: "e" }), "livro")).toMatch(/^Silva, J\. P\., e Souza, M\./);
    const chicago = estiloDoZotero("chicago-author-date.csl");
    expect(daObra(aplicarMudancasPorCima(chicago, { antesDoUltimo: "&" }), "livro")).toMatch(/^Silva, João Pedro, & Maria Souza\./);
    const ieee = estiloDoZotero("ieee.csl");
    expect(daObra(ieee, "livro")).toMatch(/J\. P\. Silva e M\. Souza/);
    expect(daObra(aplicarMudancasPorCima(ieee, { antesDoUltimo: "nenhum" }), "livro")).toMatch(/J\. P\. Silva, M\. Souza/);
  });

  it("o sobrenome em maiúsculas, ou como escrito", () => {
    const apa = estiloDoZotero("apa.csl");
    expect(daObra(aplicarMudancasPorCima(apa, { sobrenome: "maiúsculas" }), "capitulo")).toMatch(/^MELO, R\. \(2020\)\. Um capítulo\. Em L\. NUNES/);
    const vancouver = estiloDoZotero("nlm-citation-sequence.csl");
    expect(daObra(aplicarMudancasPorCima(vancouver, { sobrenome: "maiúsculas" }), "livro")).toContain("SILVA JP, SOUZA M.");
    const ufrgs = estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    expect(daObra(aplicarMudancasPorCima(ufrgs, { sobrenome: "como escrito" }), "livro")).toMatch(/^Silva, João Pedro; Souza, Maria\./);
  });

  it("as palavras: “Disponível em”, “Acesso em”, “In” e os meses", () => {
    const ieee = estiloDoZotero("ieee.csl");
    const mudado = aplicarMudancasPorCima(ieee, { palavras: { "available at": "Acesso via", accessed: "Consultado em", in: "Em" } });
    expect(daObra(ieee, "artigo")).toContain("Acesso em: 15 de maio de 2025. [Online]. Disponível em: https://x.org/a");
    expect(daObra(mudado, "artigo")).toContain("Consultado em: 15 de maio de 2025. [Online]. Acesso via: https://x.org/a");
    expect(daObra(mudado, "capitulo")).toContain("“Um capítulo”, Em O livro");
    // A UFRGS já tem um bloco de termos do pt-BR: o termo dela sai, e o nosso entra no mesmo bloco.
    const ufrgs = estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    const meses = ["jan.", "fev.", "mar.", "abr.", "MAIO", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
    const comMeses = aplicarMudancasPorCima(ufrgs, { meses, palavras: { "available at": "Acesso via" } });
    expect(daObra(ufrgs, "artigo")).toContain("Disponível em: https://x.org/a. Acesso em: 15 maio 2025.");
    expect(daObra(comMeses, "artigo")).toContain("Acesso via: https://x.org/a. Acesso em: 15 MAIO 2025.");
    expect(comMeses.match(/<locale xml:lang="pt-BR">/g)).toHaveLength(1);
  });

  it("o nome da revista (5c, decisão 30): a forma curta do campo da referência, ou o nome inteiro num estilo que abrevia", () => {
    const obras: ItemCsl[] = [{ ...OBRAS[1], "container-title-short": "Rev. X" }];
    const daRevista = (csl: string) => textoDaReferencia(montarLista(csl, obras).referencias[0]);
    const apa = estiloDoZotero("apa.csl");
    expect(daRevista(apa)).toContain("Revista X, 3");
    expect(daRevista(aplicarMudancasPorCima(apa, { nomeDaRevista: "abreviado" }))).toContain("Rev. X, 3");
    const nlm = estiloDoZotero("nlm-citation-sequence.csl");
    expect(daRevista(nlm)).toContain("Rev X [Internet]");
    expect(daRevista(aplicarMudancasPorCima(nlm, { nomeDaRevista: "por extenso" }))).toContain("Revista X [Internet]");
    // Sem a forma curta no cadastro, o nome inteiro.
    expect(textoDaReferencia(montarLista(aplicarMudancasPorCima(apa, { nomeDaRevista: "abreviado" }), [OBRAS[1]]).referencias[0])).toContain("Revista X, 3");
  });

  it("as palavras acertadas ao jeito do estilo (5c): sem os dois-pontos dobrados e sem o “em” dobrado da UFRGS", () => {
    // A IEEE põe os dois-pontos depois do termo: “Acessado em:” não sai “Acessado em::”.
    const ieee = aplicarMudancasPorCima(estiloDoZotero("ieee.csl"), { palavras: { "available at": "Disponível online em:", accessed: "Acessado em:" } });
    expect(daObra(ieee, "artigo")).toContain("Acessado em: 15 de maio de 2025. [Online]. Disponível online em: https://x.org/a");
    // A UFRGS escreve o acesso em dois termos, “acesso” e “em”: o segundo sai, e a palavra pedida vale inteira.
    const ufrgs = aplicarMudancasPorCima(estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl"), { palavras: { "available at": "Disponível em:", accessed: "Consultado em:" } });
    expect(daObra(ufrgs, "artigo")).toContain("Disponível em: https://x.org/a. Consultado em: 15 maio 2025.");
  });

  it("todas juntas, em todos os estilos: a lista muda e continua inteira", () => {
    const todas: MudancasPorCima = { etAlNaLista: { aPartirDe: 3, primeiros: 1 }, prenomes: "iniciais", antesDoUltimo: "e", sobrenome: "maiúsculas", palavras: { "available at": "Acesso via" } };
    for (const nome of ESTILOS) {
      const antes = lista(estiloDoZotero(nome));
      const depois = lista(aplicarMudancasPorCima(estiloDoZotero(nome), todas));
      expect(depois, nome).toHaveLength(antes.length);
      expect(depois, nome).not.toEqual(antes);
      expect(depois.join("\n"), nome).toMatch(/SILVA/);
    }
  });
});

describe("só na lista; o et al. também na citação (escolha do Francisco, 01/12/2026)", () => {
  it("as mudanças da lista não mexem na citação no texto", () => {
    const naLista: MudancasPorCima = { etAlNaLista: { aPartirDe: 3, primeiros: 1 }, prenomes: "por extenso", antesDoUltimo: "&", sobrenome: "maiúsculas" };
    for (const nome of ESTILOS) {
      const csl = estiloDoZotero(nome);
      const mudado = aplicarMudancasPorCima(csl, naLista);
      expect(citacoes(mudado), nome).toEqual(citacoes(csl));
      expect(mudado, nome).toContain(`<macro name="${PREFIXO_DA_LISTA}`);
    }
    expect(citacoes(estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl"))).toEqual(["(Silva; Souza, 2019)", "(Lima et al., 2018)", "(Melo, 2020)"]);
  });

  it("o et al. da citação muda a citação, e não a lista", () => {
    const apa = estiloDoZotero("apa.csl");
    expect(citacoes(apa)[0]).toBe("(Silva & Souza, 2019)");
    expect(citacoes(apa)[1]).toBe("(Lima et al., 2018)");
    const todos = aplicarMudancasPorCima(apa, { etAlNaCitacao: "todos" });
    expect(citacoes(todos)[1]).toBe("(Lima, Costa, Reis, & Dias, 2018)");
    expect(lista(todos)).toEqual(lista(apa));
    const ufrgs = estiloDoZotero("associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    expect(citacoes(aplicarMudancasPorCima(ufrgs, { etAlNaCitacao: { aPartirDe: 2, primeiros: 1 } }))[0]).toBe("(Silva et al., 2019)");
  });
});
