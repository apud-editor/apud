// O título de uma obra com fórmula e com índice (R27e-3) pelo processador: na lista, na citação que mostra o título e na nota. Os
// estilos mudam as letras, cortam o título e põem pontos; nada disso pode mudar a fórmula.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { t } from "../../scripts/prova-dos-titulos";
import { doProcessador } from "../conversor/com-lista";
import { documentoVazio, type Documento, type Referencia } from "../documento/modelo";
import { comOTitulo, MARCAS_DO_TITULO_DA_OBRA, obraSemForma, type ComTitulo } from "../documento/titulo-com-forma";
import { perfilDeCitacoes } from "../modelos/ponte";
import { montarLista, type PedacoDaLista } from "./lista";
import type { Pedaco } from "./motor";
import { pedacosDaNota } from "./notas";
import { prepararReferencias, primeirasPalavras } from "./preparar";
import { comTitulosMarcados, pedacosDoMarcado, semMarcados, semSinais, tituloMarcado } from "./titulo-marcado";
import { montarTodas } from "./todas";

const com = <T extends ComTitulo>(d: T, titulo: string, campo: "titulo" | "subtitulo" = "titulo"): T => comOTitulo(d, campo, t(titulo), MARCAS_DO_TITULO_DA_OBRA);
const obra = (id: string, autor: string, ano: number, titulo: string, dados: Partial<Referencia> = {}): Referencia =>
  com({ id, tipo: "artigo", autores: autor ? [{ sobrenome: autor, prenomes: "Bia" }] : [], titulo: "", data: { ano }, publicacao: { titulo: "Revista", volume: "3" }, ...dados } as Referencia, titulo);

/** A fórmula entre ⟦ ⟧, o índice como `t` o escreve. */
const lido = (pedacos: readonly (PedacoDaLista | Pedaco)[]) =>
  pedacos.map((p) => (p.formula !== undefined ? `⟦${p.formula}⟧` : p.sobrescrito ? `^${p.texto}^` : p.subscrito ? `~${p.texto}~` : p.texto)).join("");

function noTrabalho(referencias: Referencia[], n = carregarNorma("abnt.txt")) {
  const doc = {
    ...documentoVazio(),
    referencias,
    blocos: [...referencias.map((r) => ({ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: r.id }] } }] })), { tipo: "referencias" }],
  } as unknown as Documento;
  const { citacoes, listas } = doProcessador(doc, n.modelo, n.csl);
  const montadas = citacoes ?? montarTodas(doc, perfilDeCitacoes(n.modelo));
  return { citacoes: montadas.map((c) => lido(c.pedacos)), notas: montadas.map((c) => (c.nota ? lido(pedacosDaNota(c.nota)) : "")), lista: listas!.porBloco[0].lista.referencias.map((r) => lido(r.pedacos)), pedacos: listas!.porBloco[0].lista.referencias.map((r) => r.pedacos) };
}

const JATOS = obra("jatos", "Prado", 2024, "Jatos a $\\sqrt{s_{NN}}=5{,}02$ TeV?");
const B0 = com(obra("b0", "", 2023, "$B^0\\to\\mu^+\\mu^-$ em colisões"), "um limite de x~s~ novo", "subtitulo");
const CO2 = obra("co2", "Alves", 2020, "O ciclo do CO~2~ e de $f(x)$", { tipo: "livro", editora: "Exemplo", cidade: "Recife", publicacao: undefined });

describe("a lista de referências", () => {
  it("na ABNT: a fórmula inteira, o índice, o negrito da norma e o ponto depois do “?”", () => {
    const { lista, pedacos } = noTrabalho([JATOS, CO2]);
    expect(lista).toEqual(["ALVES, Bia. O ciclo do CO~2~ e de ⟦f(x)⟧. Recife: Exemplo, 2020.", "PRADO, Bia. Jatos a ⟦\\sqrt{s_{NN}}=5{,}02⟧ TeV? Revista, [S. l.], v. 3, 2024."]);
    expect(pedacos[0].filter((p) => p.negrito).map((p) => p.texto)).toEqual(["O ciclo do CO", "2", " e de ", "f(x)"]);
  });

  it("a obra sem autor que começa por uma fórmula entra na ordem das letras dela, e as maiúsculas da norma não a mudam", () => {
    const outras = ["Aço", "Casa"].map((nome) => obra(nome, "", 2022, nome));
    const curta = obra("hw", "", 2022, "$\\hbar\\omega$ em gases");
    expect(noTrabalho([curta, B0, ...outras].reverse()).lista.map((x) => x.split(". ")[0])).toEqual(["AÇO", "⟦B^0\\to\\mu^+\\mu^-⟧ em colisões: um limite de x~s~ novo", "CASA", "⟦\\hbar\\omega⟧ em gases"]);
    expect(noTrabalho([curta, B0, ...outras].reverse(), carregarNorma("apa.txt")).lista.map((x) => x.split(". ")[0])).toEqual(["Aço", "⟦B^0\\to\\mu^+\\mu^-⟧ em colisões: Um limite de x~s~ novo", "Casa", "⟦\\hbar\\omega⟧ em gases"]);
  });

  it("com índice na primeira palavra: “CO₂” em maiúsculas guarda o índice", () => {
    expect(noTrabalho([obra("x", "", 2020, "Tio~x~ no solo")]).lista[0]).toMatch(/^TIO~x~ no solo\. /);
  });

  it("a revista com fórmula, e o título com aspas e com “<” dentro da fórmula", () => {
    const r = obra("r", "Melo", 2022, "O $f'(x)<g'(x)$ e as “aspas”", { publicacao: com({ titulo: "", volume: "3" }, "Anais do $\\pi$") });
    expect(noTrabalho([r]).lista[0]).toBe("MELO, Bia. O ⟦f'(x)<g'(x)⟧ e as “aspas”. Anais do ⟦\\pi⟧, [S. l.], v. 3, 2022.");
  });

  it("as letras do ano seguem o que se lê: “α” e “Beta”", () => {
    const duas = [obra("1", "Alves", 2021, "Zeta de $x^2$"), obra("2", "Alves", 2021, "$A_1$ de x")];
    expect(noTrabalho(duas).lista).toEqual([expect.stringMatching(/^ALVES, Bia\. ⟦A_1⟧ de x\. .*2021a\.$/), expect.stringMatching(/^ALVES, Bia\. Zeta de ⟦x\^2⟧\. .*2021b\.$/)]);
  });

  it("um estilo que põe o título em maiúsculas ou em Title Case não muda a fórmula nem o índice", () => {
    const csl = readFileSync("testes/estilos/nlm-citation-sequence.csl", "utf8");
    const r = obra("j", "Prado", 2024, "study of the sigma at $p_\\mathrm{lab}=5$ GeV in TiO~x~", { idioma: "en" });
    const itens = Object.values(prepararReferencias([r], perfilDeCitacoes(normaComEstiloDoZotero("abnt.txt", "nlm-citation-sequence.csl").modelo)));
    const titulo = (caixa: string) => lido(montarLista(csl.replaceAll('<text variable="title"', `<text variable="title" text-case="${caixa}"`), itens).referencias[0].pedacos);
    expect(titulo("uppercase")).toContain("STUDY OF THE SIGMA AT ⟦p_\\mathrm{lab}=5⟧ GEV IN TIO~x~.");
    expect(titulo("title")).toContain("at ⟦p_\\mathrm{lab}=5⟧ GeV in TiO~x~.");
    expect(titulo("title")).toContain("Study of the");
  });

  it.each(["apa.csl", "chicago-author-date.csl", "ieee.csl", "modern-language-association.csl", "elsevier-vancouver-author-date.csl"])("num estilo do Zotero (%s)", (estilo) => {
    const { lista } = noTrabalho([JATOS, B0, CO2], normaComEstiloDoZotero("abnt.txt", estilo));
    const juntas = lista.join("\n");
    expect(juntas).toMatch(/Jatos a ⟦\\sqrt\{s_\{NN\}\}=5\{,\}02⟧ TeV\?[^.]/);
    expect(juntas).toContain("⟦B^0\\to\\mu^+\\mu^-⟧ em colisões: um limite de x~s~ novo");
    expect(juntas).toContain("O ciclo do CO~2~ e de ⟦f(x)⟧");
    expect(juntas).not.toMatch(/[\u{E0020}-\u{E007F}\ufdd0]|nocase/u);
  });
});

describe("a citação que mostra o título", () => {
  it("o corte da obra sem autor não parte a fórmula", () => {
    const inteira = obra("so", "", 2022, "$\\hbar\\omega = 0{,}50\\ \\mathrm{eV}$");
    expect(noTrabalho([B0, inteira]).citacoes).toEqual(["(⟦B^0\\to\\mu^+\\mu^-⟧ [...], 2023)", "(⟦\\hbar\\omega = 0{,}50\\ \\mathrm{eV}⟧, 2022)"]);
    expect(noTrabalho([B0], carregarNorma("apa.txt")).citacoes).toEqual(["(“⟦B^0\\to\\mu^+\\mu^-⟧ em colisões”, 2023)"]);
  });

  it("e nas notas, com a fórmula no fim", () => {
    const { notas } = noTrabalho([B0, CO2], normaComEstiloDoZotero("abnt.txt", "chicago-notes-bibliography.csl"));
    expect(notas[0]).toContain("“⟦B^0\\to\\mu^+\\mu^-⟧ em colisões");
    expect(notas[1]).toContain("O ciclo do CO~2~ e de ⟦f(x)⟧ (");
  });
});

describe("os sinais", () => {
  it("vão e voltam, e o texto que se lê é o do título", () => {
    const marcado = tituloMarcado(B0);
    expect(semMarcados(marcado)).toBe(B0.titulo);
    expect(lido(pedacosDoMarcado(marcado, {}))).toBe("⟦B^0\\to\\mu^+\\mu^-⟧ em colisões");
    const { inicio, resto } = primeirasPalavras(tituloMarcado(obra("x", "", 2020, "O $E = mc^2$ de x~s~ hoje")));
    expect([semMarcados(inicio), semMarcados(resto)]).toEqual(["O E = mc²", "de xs hoje"]);
  });

  it("uma obra sem aparência é a mesma, e os sinais que vêm de fora saem", () => {
    const simples = obraSemForma(obra("s", "Alves", 2020, "Um título"));
    expect(comTitulosMarcados(simples)).toBe(simples);
    expect(semSinais("a\u{E007B}b\u{E007D}c")).toBe("abc");
    const escocia = "🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}";
    expect(noTrabalho([obra("e", "Alves", 2020, `O caso \u{E007B}da ${escocia}`)]).lista[0]).toContain(`O caso da ${escocia}.`);
  });

  it("os acentos dentro da fórmula voltam", () => {
    expect(noTrabalho([obra("a", "Alves", 2020, "O $v_{\\text{máx}}$")]).lista[0]).toContain("O ⟦v_{\\text{máx}}⟧.");
  });
});
