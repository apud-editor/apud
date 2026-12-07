// A citação dentro da nota de rodapé (14c): ela conta no ponto do texto onde
// está o número da nota, para tudo que conta as citações (a numeração do
// numérico, as letras 2020a, a "primeira vez" da APA, a lista na ordem do
// texto, a gaveta), e sai dentro da nota no PDF.

import { describe, expect, it, vi } from "vitest";
import { carregarNorma, estilosDoApud, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { documentoParaTypstComLista, doProcessador } from "../conversor/com-lista";
import { documentoVazio, trechosNaOrdemDeLeitura, type Bloco, type Citacao, type Documento, type Referencia, type Trecho, type TrechoDaNota } from "../documento/modelo";
import { normaDoTrabalho } from "../modelos/norma";
import { contarCitacoes } from "../referencias/lista";
import { textoDaReferencia, type ListasProntas } from "./lista";
import { citacoesDoTexto, obrasNaOrdemDoTexto, type Pedaco } from "./motor";
import { avisosDoTexto, montarTodas, textoDaCitacao } from "./todas";

// O processador lê o estilo uma vez por teste novo: na máquina do GitHub, pode passar de 5 s.
vi.setConfig({ testTimeout: 60_000 });

const livro = (id: string, sobrenome: string, ano: number, titulo = `Obra ${id}`): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo,
  data: { ano },
  editora: "Vozes",
  cidade: "Petrópolis",
});
const REFS = [livro("silva", "Silva", 2019), livro("souza", "Souza", 2020), livro("lima", "Lima", 2018), livro("souzaB", "Souza", 2020, "Beta")];
const par = (id: string, pagina?: string): Citacao => ({ tipo: "parenteses", obras: [{ referencia: id, ...(pagina ? { localizador: { tipo: "pagina" as const, valor: pagina } } : {}) }] });
const nota = (...trechos: TrechoDaNota[]): Trecho => ({ nota: { trechos } });
const documento = (blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias: REFS, blocos, ...extra });
const comoTexto = (pedacos: Pedaco[]) => pedacos.map((p) => (p.sobrescrito ? `^{${p.texto}}` : p.texto)).join("");

/** "A (Silva) B¹ C (Lima)", com "(Souza)" na nota 1: o exemplo do prompt da 14c. */
const EXEMPLO: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "A " }, { citacao: par("silva") }, { texto: " B" }, nota({ texto: "Ver " }, { citacao: par("souza") }, { texto: "." }), { texto: " C " }, { citacao: par("lima") }] },
  { tipo: "referencias" },
];

describe("a ordem de leitura (trechosNaOrdemDeLeitura)", () => {
  it("o que está dentro da nota vem logo depois do número dela, com o índice da nota e a própria nota", () => {
    const trechos = (EXEMPLO[0] as Extract<Bloco, { tipo: "paragrafo" }>).trechos;
    const lidos = trechosNaOrdemDeLeitura(trechos);
    expect(lidos.map((l) => ("citacao" in l.trecho ? `@${(l.trecho.citacao as { obras: { referencia: string }[] }).obras[0].referencia}` : "nota" in l.trecho ? "¹" : "texto" in l.trecho ? l.trecho.texto : "?"))).toEqual([
      "A ",
      "@silva",
      " B",
      "¹",
      "Ver ",
      "@souza",
      ".",
      " C ",
      "@lima",
    ]);
    expect(lidos.filter((l) => l.naNota).map((l) => l.indice)).toEqual([3, 3, 3]);
    expect(lidos.find((l) => l.naNota)?.naNota).toBe((trechos[3] as { nota: unknown }).nota);
  });
});

describe("a citação da nota conta no ponto do número da nota", () => {
  it("citacoesDoTexto e a lista das obras seguem a ordem Silva, Souza, Lima", () => {
    expect(citacoesDoTexto(EXEMPLO).map((c) => (c as { obras: { referencia: string }[] }).obras[0].referencia)).toEqual(["silva", "souza", "lima"]);
    expect(obrasNaOrdemDoTexto(EXEMPLO, () => false).map((o) => o.obra)).toEqual(["silva", "souza", "lima"]);
  });

  it("na ABNT numérica: Silva 1, Souza 2, Lima 3, e a lista na mesma ordem", () => {
    const n = carregarNorma("abnt.txt", { "sistema de chamada": "numérico" });
    expect(montarTodas(documento(EXEMPLO), n.perfil).map(textoDaCitacao)).toEqual(["(1)", "(2)", "(3)"]);
    const sobrescrito = carregarNorma("abnt.txt", { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" });
    expect(montarTodas(documento(EXEMPLO), sobrescrito.perfil).map((m) => comoTexto(m.pedacos))).toEqual(["^{1}", "^{2}", "^{3}"]);
    const listas = doProcessador(documento(EXEMPLO), n.modelo, n.csl).listas!;
    expect(listas.porBloco[0].lista.referencias.map(textoDaReferencia).map((t) => t.slice(0, 8))).toEqual(["1 SILVA,", "2 SOUZA,", "3 LIMA, "]);
  });

  it("no autor e data, a obra citada só na nota entra na lista e na contagem da gaveta", () => {
    const n = carregarNorma("abnt.txt");
    expect(montarTodas(documento(EXEMPLO), n.perfil).map(textoDaCitacao)).toEqual(["(Silva, 2019)", "(Souza, 2020)", "(Lima, 2018)"]);
    const listas = doProcessador(documento(EXEMPLO), n.modelo, n.csl).listas!;
    expect(listas.porBloco[0].lista.referencias.map(textoDaReferencia).map((t) => t.slice(0, 5))).toEqual(["LIMA,", "SILVA", "SOUZA"]);
    expect(contarCitacoes(EXEMPLO).get("souza")).toBe(1);
  });

  it("as letras 2020a e 2020b contam a obra citada só na nota", () => {
    // Sem a citação da nota, a obra "Beta" seria a única Souza de 2020: sairia sem letra.
    const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ citacao: par("souzaB") }, nota({ citacao: par("souza") })] }];
    const n = carregarNorma("abnt.txt");
    expect(montarTodas(documento(blocos), n.perfil).map(textoDaCitacao)).toEqual(["(Souza, 2020a)", "(Souza, 2020b)"]);
  });

  it("na APA, a “primeira vez” é a da nota quando a nota vem antes", () => {
    const tres: Referencia = { ...livro("tres", "Lima", 2018), autores: [{ sobrenome: "Lima", prenomes: "Ana" }, { sobrenome: "Costa", prenomes: "Bruno" }, { sobrenome: "Reis", prenomes: "Carla" }] };
    const narr: Citacao = { tipo: "narrativa", obra: { referencia: "tres" } };
    const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "A" }, nota({ citacao: narr }), { texto: " B " }, { citacao: narr }] }];
    const n = carregarNorma("apa.txt", { "citação, primeira vez com três a cinco autores": "todos os autores" });
    expect(montarTodas({ ...documento(blocos), referencias: [tres] }, n.perfil).map(textoDaCitacao)).toEqual(["Lima, Costa e Reis (2018)", "Lima et al. (2018)"]);
  });

  it("uma citação só na nota pede a lista de referências (o aviso do texto)", () => {
    const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Texto" }, nota({ citacao: par("silva") })] }];
    expect(avisosDoTexto(blocos).map((a) => a.tipo)).toEqual(["sem-lista"]);
  });

  it("o aviso do limite da citação direta não vale dentro da nota (a norma o define para o texto)", () => {
    const longo = `“${Array.from({ length: 60 }, (_, i) => `palavra${i}`).join(" ")}” `;
    const direta = { ...par("silva", "7"), direta: true } as Citacao;
    const n = carregarNorma("apa.txt");
    const noTexto = montarTodas(documento([{ tipo: "paragrafo", trechos: [{ texto: longo }, { citacao: direta }] }]), n.perfil);
    expect(noTexto[0].avisos.map((a) => a.tipo)).toContain("citacao-curta-longa");
    const naNota = montarTodas(documento([{ tipo: "paragrafo", trechos: [{ texto: "Texto" }, nota({ texto: longo }, { citacao: direta })] }]), n.perfil);
    expect(naNota[0].avisos.map((a) => a.tipo)).not.toContain("citacao-curta-longa");
  });

  it("o aviso da obra apagada vale dentro da nota", () => {
    const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Texto" }, nota({ citacao: par("apagada") })] }];
    const m = montarTodas(documento(blocos), carregarNorma("abnt.txt").perfil);
    expect(m[0].avisos.map((a) => a.tipo)).toContain("referencia-apagada");
  });
});

describe("no PDF, a citação e a referência cruzada saem dentro da nota", () => {
  const tabela: Bloco = { tipo: "tabela", id: "tab1", titulo: [{ texto: "Dados" }], fonte: [{ texto: "Autor." }], linhas: [[[{ texto: "a" }], [{ texto: "b" }]]] } as Bloco;
  const comTabela: Bloco[] = [
    tabela,
    { tipo: "paragrafo", trechos: [{ texto: "A " }, { citacao: par("silva") }, { texto: " B" }, nota({ texto: "Ver " }, { citacao: par("souza") }, { texto: " e " }, { referenciaCruzada: { alvo: "tab1" } }, { texto: "." }), { texto: " C " }, { citacao: par("lima") }] },
    { tipo: "referencias" },
  ];

  it("na ABNT: a citação na forma da norma e a referência à tabela, com a etiqueta da tabela", () => {
    const n = carregarNorma("abnt.txt");
    const codigo = documentoParaTypstComLista(documento(comTabela), n.modelo, { csl: n.csl });
    expect(codigo).toContain(String.raw`#footnote[Ver #metadata("apud-obra")\(Souza\, 2020\) e #context link(query(<apud-ilustracao-1>).first().location())[Tabela 1]\.]`);
    // A tabela só é apontada de dentro da nota: mesmo assim ganha a etiqueta (sem ela, o Typst não acha o alvo).
    expect(codigo).toContain("<apud-ilustracao-1>");
  });

  it("na ABNT numérica sobrescrita, o número da nota e o da citação de dentro dela", () => {
    const n = carregarNorma("abnt.txt", { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" });
    const codigo = documentoParaTypstComLista(documento(comTabela), n.modelo, { csl: n.csl });
    expect(codigo).toContain(String.raw`#footnote[Ver #metadata("apud-obra")#h(0pt, weak: true)#super[2] e `);
    expect(codigo).toContain(String.raw`] C #metadata("apud-obra")#h(0pt, weak: true)#super[3]`);
  });

  it("com o Vancouver (o processador), a numeração segue o ponto da nota", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl", "ABNT com o Vancouver");
    const n = normaDoTrabalho(modelo, estilosDoApud(), {});
    const feitas = doProcessador(documento(EXEMPLO), n.modelo, n.csl).citacoes!;
    expect(feitas.map((c) => comoTexto(c.pedacos))).toEqual(["(1)", "(2)", "(3)"]);
    const listas = doProcessador(documento(EXEMPLO), n.modelo, n.csl).listas as ListasProntas;
    expect(listas.porBloco[0].lista.referencias.map(textoDaReferencia).map((t) => t.slice(0, 8))).toEqual(["1. Silva", "2. Souza", "3. Lima "]);
  });
});
