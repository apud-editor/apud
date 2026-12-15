// As folhas da Abertura na página (6b-1a): a regra que o PDF e o Word dividem.
// O gabarito do Typst confere que o PDF não mudou ao passar a usá-la; aqui, a
// regra pelo sentido.

import { describe, expect, it } from "vitest";
import {
  carregarNorma,
  comoNaNormaDeAntes,
  documentoDeProva,
} from "../../scripts/prova-lib";
import type { TipoDaAbertura } from "../documento/modelo";
import { naListaDoTrabalho, type DocumentoDeAntes } from "./abertura-na-lista";
import { formaResolvida } from "./index";
import { elementosQueSaem, paginasDaAbertura } from "./folhas-da-abertura";

function paginas(
  arquivo: string,
  ajustes: Record<string, string> = {},
  mudar: (d: DocumentoDeAntes) => DocumentoDeAntes = (d) => d,
) {
  const n = carregarNorma(arquivo, ajustes);
  const doc = naListaDoTrabalho(mudar(comoNaNormaDeAntes(documentoDeProva().documento, n.modelo)), n.modelo);
  return paginasDaAbertura(
    elementosQueSaem(doc, n.modelo),
    formaResolvida(n.modelo),
    doc.dados.tipo,
  );
}

/** O documento de prova com a Abertura nestes elementos, na ordem. */
const comAbertura =
  (tipos: TipoDaAbertura[]) =>
  (d: DocumentoDeAntes): DocumentoDeAntes => ({
    ...d,
    abertura: {
      ...d.abertura,
      blocos: tipos.map(
        (t) =>
          d.abertura.blocos.find((b) => b.tipo === t) ??
          ({ tipo: t } as DocumentoDeAntes["abertura"]["blocos"][number]),
      ),
    },
  });

describe("as folhas da Abertura", () => {
  it("ABNT só de frente: cada elemento numa página nova; a capa não conta e não mostra o número; a folha de rosto volta à 1", () => {
    const p = paginas("abnt.txt");
    expect(p.folhas[0]).toMatchObject({
      elemento: { tipo: "capa" },
      naMesmaPagina: false,
      recomecaEm1: false,
      semNumero: true,
    });
    expect(p.folhas[1]).toMatchObject({
      elemento: { tipo: "folhaDeRosto" },
      recomecaEm1: true,
      semNumero: false,
      emPaginaImpar: false,
    });
    expect(
      p.folhas
        .slice(2)
        .every((f) => !f.naMesmaPagina && !f.recomecaEm1 && !f.emPaginaImpar),
    ).toBe(true);
    expect(p.texto).toEqual({
      paginaNova: true,
      emPaginaImpar: false,
      recomecaEm1: false,
    });
  });

  it("ABNT em frente e verso: cada elemento e o texto numa página ímpar, menos a ficha, no verso da folha de rosto", () => {
    const p = paginas(
      "abnt.txt",
      { "Página › impressão": "frente e verso" },
      comAbertura([
        "capa",
        "folhaDeRosto",
        "fichaCatalografica",
        "resumo",
        "sumario",
      ]),
    );
    expect(p.folhas.map((f) => [f.elemento.tipo, f.emPaginaImpar])).toEqual([
      ["capa", false],
      ["folhaDeRosto", true],
      ["fichaCatalografica", false],
      ["resumo", true],
      ["sumario", true],
    ]);
    expect(p.texto.emPaginaImpar).toBe(true);
  });

  it("APA: a capa conta e mostra o número", () => {
    const p = paginas("apa.txt");
    expect(
      p.folhas.every(
        (f) =>
          !f.recomecaEm1 &&
          (f.elemento.tipo === "paginaEmBranco" || !f.semNumero),
      ),
    ).toBe(true);
  });

  it("a página em branco solta entre a capa e a folha de rosto não conta (a folha de rosto volta à 1) e não mostra o número", () => {
    const p = paginas("abnt.txt", {}, (d) => ({
      ...d,
      abertura: {
        ...d.abertura,
        blocos: [
          d.abertura.blocos.find((b) => b.tipo === "capa")!,
          { tipo: "paginaEmBranco" },
          d.abertura.blocos.find((b) => b.tipo === "folhaDeRosto")!,
        ],
      },
    }));
    expect(
      p.folhas.map((f) => [f.elemento.tipo, f.recomecaEm1, f.semNumero]),
    ).toEqual([
      ["capa", false, true],
      ["paginaEmBranco", true, true],
      ["folhaDeRosto", true, false],
    ]);
  });

  it("dois resumos com o segundo sem página nova (“só este”): o segundo fica na página do primeiro", () => {
    const p = paginas("abnt.txt", {}, (d) => {
      const resumo = d.abertura.blocos.find((b) => b.tipo === "resumo")!;
      return {
        ...d,
        abertura: {
          ...d.abertura,
          blocos: [
            resumo,
            { ...resumo, excecoes: { "página nova": "não" } } as typeof resumo,
          ],
        },
      };
    });
    expect(p.folhas.map((f) => f.naMesmaPagina)).toEqual([false, true]);
  });

  it("o artigo em ABNT: o texto segue o resumo na mesma página; e a página de título no alto da página (MLA), também", () => {
    const artigo = paginas("abnt.txt", {}, (d) =>
      comAbertura(["resumo"])({ ...d, dados: { ...d.dados, tipo: "artigo" } }),
    );
    expect(artigo.texto).toMatchObject({
      paginaNova: false,
      emPaginaImpar: false,
    });
    const mla = paginas(
      "abnt.txt",
      { "Abertura › Página de título › ocupa uma página própria": "não" },
      comAbertura(["paginaDeTitulo"]),
    );
    expect(mla.texto.paginaNova).toBe(false);
  });

  it("sem Abertura: o texto começa na primeira página", () => {
    expect(paginas("abnt.txt", {}, comAbertura([]))).toEqual({
      folhas: [],
      texto: { paginaNova: false, emPaginaImpar: false, recomecaEm1: false },
    });
  });

  it("a ficha que não conta (só de frente): sem número, e a folha seguinte repete o número dela; em frente e verso, ela conta", () => {
    const tipos = comAbertura([
      "capa",
      "folhaDeRosto",
      "fichaCatalografica",
      "dedicatoria",
    ]);
    const soDeFrente = paginas("abnt.txt", {}, tipos);
    // A capa não conta, a folha de rosto é a 1, a ficha não conta: a dedicatória é a 2.
    expect(
      soDeFrente.folhas.map((f) => [
        f.elemento.tipo,
        f.semNumero,
        f.seguinteEm,
      ]),
    ).toEqual([
      ["capa", true, undefined],
      ["folhaDeRosto", false, undefined],
      ["fichaCatalografica", true, 2],
      ["dedicatoria", false, undefined],
    ]);
    // Com a capa contada (APA, ou "contar a capa"), a folha de rosto é a 2, e a dedicatória, a 3.
    const comACapa = paginas(
      "abnt.txt",
      { "Página › Número da página › contar desde": "capa" },
      tipos,
    );
    expect(comACapa.folhas[2].seguinteEm).toBe(3);
    const frenteEVerso = paginas(
      "abnt.txt",
      { "Página › impressão": "frente e verso" },
      tipos,
    );
    expect(frenteEVerso.folhas[2].semNumero).toBe(false);
    expect(frenteEVerso.folhas[2]).not.toHaveProperty("seguinteEm");
  });

  it("a Abertura só com a capa que não conta: o texto volta à 1", () => {
    expect(
      paginas("abnt.txt", {}, comAbertura(["capa"])).texto.recomecaEm1,
    ).toBe(true);
  });
});
