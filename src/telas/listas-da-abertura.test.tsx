// Etapa 3g-2: as listas de ilustrações e de tabelas na Abertura mostram as
// linhas como vão sair no PDF ("Figura 1 – Título"), sem a página.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import { linhasDaLista as linhasComTrechos, listaSemNada } from "./abertura";
import { LinhasDaLista } from "./AberturaEmBlocos";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const linhasDaLista = (...p: Parameters<typeof linhasComTrechos>) => linhasComTrechos(...p).map(({ prefixo, titulo }) => ({ prefixo, titulo }));
const t = (texto: string) => [{ texto }];

const BLOCOS: Bloco[] = [
  { tipo: "paragrafo", trechos: t("texto") },
  { tipo: "figura", id: "a", imagem: "x", titulo: t("Fluxo do atendimento"), fonte: [] },
  { tipo: "tabela", id: "b", linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t("Dados da amostra"), fonte: [] },
  { tipo: "figura", id: "c", especie: "quadro", imagem: "y", titulo: [], fonte: [] },
  { tipo: "figura", id: "d", especie: "grafico", imagem: "z", titulo: [{ texto: "Evolução " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "x" }] } }], fonte: [] },
  { tipo: "tabela", id: "e", linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t("Outra"), fonte: [] },
];

describe("as linhas das listas", () => {
  it("a lista de ilustrações junta figuras, quadros e gráficos, cada espécie com a contagem dela", () => {
    expect(linhasDaLista(BLOCOS, abnt, "ilustracoes")).toEqual([
      { prefixo: "Figura 1 –", titulo: "Fluxo do atendimento" },
      { prefixo: "Quadro 1 –", titulo: "" },
      { prefixo: "Gráfico 1 –", titulo: "Evolução" },
    ]);
  });

  it("a lista de tabelas tem só as tabelas, na ordem do texto (só o texto do título, como o PDF)", () => {
    expect(linhasDaLista(BLOCOS, abnt, "tabelas")).toEqual([
      { prefixo: "Tabela 1 –", titulo: "Dados da amostra" },
      { prefixo: "Tabela 2 –", titulo: "Outra" },
    ]);
  });

  it("é o mesmo número da referência cruzada: na APA, tudo é Figura", () => {
    expect(linhasDaLista(BLOCOS, apa, "ilustracoes").map((l) => l.prefixo.split(" ").slice(0, 2).join(" "))).toEqual(["Figura 1", "Figura 2", "Figura 3"]);
  });

  it("sem nada no texto, a lista diz que não sai no PDF", () => {
    expect(linhasDaLista([{ tipo: "paragrafo", trechos: t("a") }], abnt, "tabelas")).toEqual([]);
    expect(listaSemNada("ilustracoes")).toBe("Nenhuma figura no texto ainda: a lista não sai no PDF.");
    expect(listaSemNada("tabelas")).toContain("Nenhuma tabela");
  });
});

describe("o bloco da lista na tela", () => {
  const html = (qual: "ilustracoes" | "tabelas", blocos: Bloco[]) => renderToStaticMarkup(<LinhasDaLista qual={qual} modelo={abnt} lerBlocos={() => blocos} mudancas={new EventTarget()} />);

  it("mostra as linhas, avisa do título que falta e deixa a página para a Prévia", () => {
    const h = html("ilustracoes", BLOCOS);
    expect(h).toContain("Figura 1 –");
    expect(h).toContain("Fluxo do atendimento");
    expect(h).toContain("Quadro 1 –");
    expect(h).toContain("(sem título ainda)");
    expect(h).toContain("A página de cada uma aparece na Prévia e no PDF");
    expect(h).not.toContain("Tabela 1");
  });

  it("sem figuras, mostra o aviso", () => {
    expect(html("ilustracoes", [BLOCOS[2]])).toContain("Nenhuma figura no texto ainda: a lista não sai no PDF");
  });
});
