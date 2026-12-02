// Os casos em aberto da fase 2, resolvidos na 5c: a lei publicada dentro de
// outra obra (o Diário Oficial) e o repositório da tese na APA. E a lei, que
// vai sempre como "legislation" para o estilo (antes, sem editora nem cidade,
// ia como "bill"; nos estilos do Apud, as duas saem iguais).

import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { listaDoTrabalho } from "../conversor/com-lista";
import { documentoVazio, type Documento, type Referencia } from "../documento/modelo";
import { textoDaReferencia, type ReferenciaPronta } from "./lista";
import { prepararReferencias } from "./preparar";

function naLista(norma: string, ref: Referencia): ReferenciaPronta {
  const n = carregarNorma(norma);
  const doc: Documento = { ...documentoVazio(), referencias: [ref], blocos: [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: ref.id }] } }] }, { tipo: "referencias" }] };
  return listaDoTrabalho(doc, n.modelo, n.csl)!.referencias[0];
}

describe("o repositório da tese (5c)", () => {
  const tese: Referencia = {
    id: "t",
    tipo: "tese",
    autores: [{ sobrenome: "Freitas", prenomes: "Lucas Moreira de" }],
    titulo: "A proteção social à população em situação de rua",
    tipoDoTrabalho: "Tese",
    grau: "Doutorado em Serviço Social",
    editora: "Universidade Federal do Rio Grande do Norte",
    cidade: "Natal",
    data: { ano: 2017 },
    repositorio: "Repositório Institucional da UFRN",
    url: "https://repositorio.ufrn.br/handle/1",
  };

  it("a APA escreve o nome do repositório antes do endereço (APA 7, 10.6)", () => {
    expect(textoDaReferencia(naLista("apa.txt", tese))).toBe(
      "Freitas, L. M. de. (2017). A proteção social à população em situação de rua [Tese de doutorado, Universidade Federal do Rio Grande do Norte]. Repositório Institucional da UFRN. https://repositorio.ufrn.br/handle/1",
    );
  });

  it("a ABNT não o pede: a tese sai como antes", () => {
    const { repositorio: _r, ...sem } = tese;
    expect(textoDaReferencia(naLista("abnt.txt", tese))).toBe(textoDaReferencia(naLista("abnt.txt", sem)));
  });
});

describe("a lei", () => {
  const codigoCivil: Referencia = {
    id: "l",
    tipo: "lei",
    autores: [{ instituicao: "Brasil" }],
    titulo: "Lei nº 10.406, de 10 de janeiro de 2002",
    ementa: "Institui o Código Civil.",
    data: { ano: 2002, mes: 1, dia: 11 },
    publicacao: { titulo: "Diário Oficial da União", subtitulo: "seção 1", cidade: "Brasília, DF", volume: "ano 139", numero: "8" },
    paginas: "1-74",
  };

  it("publicada dentro de outra obra, na ABNT (NBR 6023:2025, 7.11): o destaque na obra, e não na epígrafe", () => {
    const r = naLista("abnt.txt", codigoCivil);
    expect(textoDaReferencia(r)).toBe("BRASIL. Lei nº 10.406, de 10 de janeiro de 2002. Institui o Código Civil. Diário Oficial da União: seção 1, Brasília, DF, ano 139, n. 8, p. 1-74, 11 jan. 2002.");
    expect(r.pedacos.filter((p) => p.negrito).map((p) => p.texto)).toEqual(["Diário Oficial da União"]);
  });

  it("na APA, a lei sai pelo título e o ano, sem a obra (a APA não trata da lei brasileira)", () => {
    expect(textoDaReferencia(naLista("apa.txt", codigoCivil))).toBe("Lei nº 10.406, de 10 de janeiro de 2002 (2002).");
  });

  it("vai sempre como “legislation”, também sem editora nem cidade", () => {
    const semEditora: Referencia = { id: "s", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Lei nº 10.216, de 6 de abril de 2001", data: { ano: 2001 } };
    for (const norma of ["abnt.txt", "apa.txt"]) expect(prepararReferencias([semEditora], carregarNorma(norma).perfil).s.type).toBe("legislation");
  });
});
