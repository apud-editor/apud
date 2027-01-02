// O valor de "como no estilo" (R14f): lido do que o motor de citações monta com o arquivo do estilo, sem tabela por norma.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { normaEmbutida } from "../modelos/embutidos";
import { montarCitacoes, montarLista } from "./lista";
import { valoresDoEstilo, valoresNoEstiloDoApud, type MotorDoEstilo } from "./valor-do-estilo";

const direto: MotorDoEstilo = {
  montar: async (csl, itens) => montarLista(csl, itens),
  citar: async (csl, itens, chamadas, notas) => montarCitacoes(csl, itens, chamadas, false, notas),
};
const campos = async (caminho: string) => Object.fromEntries([...(await valoresDoEstilo(readFileSync(new URL(`../../${caminho}`, import.meta.url), "utf8"), direto))].map(([k, v]) => [k.replace("estilo, ", ""), v.campo]));

describe("o valor de cada regra no estilo", () => {
  it("a APA", async () => {
    expect(await campos("modelos/estilos/apa.csl")).toEqual({
      "et al. na lista": "Abreviar com 21 autores ou mais",
      "et al. na citação": "Abreviar com 3 autores ou mais",
      prenomes: "iniciais",
      sobrenome: "como escrito",
      "antes do último autor": "&",
      "rótulo do endereço": "nenhum",
      "rótulo do acesso": "Ex.: Recuperado 10 de março de 2003",
      in: "Em",
      "nome da revista": "por extenso",
      meses: "por extenso",
      "recuo das linhas seguintes": "1,27 cm",
      ordem: "alfabética",
      // R27o-5: um pedaço de referência em cada opção da forma.
      "título do artigo": "Equidade na saúde",
      "título do livro": "Ecodesenvolvimento",
      "nome da revista, destaque": "Dados",
      ano: "Sachs, I. (1986)",
      "volume e páginas": "25(3), 275-296",
      páginas: "275-296",
      "data do artigo": "2016",
      "endereço entre < >": "https://exemplo.org",
      "partículas nas iniciais": "Pelegrini, M. de L.",
    });
  });

  it("um estilo importado que numera (Vancouver)", async () => {
    expect(await campos("testes/estilos/nlm-citation-sequence.csl")).toEqual({
      "et al. na lista": "Abreviar com 7 autores ou mais",
      "et al. na citação": "a citação não mostra os autores",
      prenomes: "iniciais",
      sobrenome: "como escrito",
      "antes do último autor": "nenhum",
      "rótulo do endereço": "Disponível em",
      "rótulo do acesso": "Ex.: citado 10 de março de 2003",
      in: "Em",
      "nome da revista": "abreviado",
      meses: "por extenso",
      "recuo das linhas seguintes": "nenhum",
      ordem: "pela ordem em que aparecem no texto",
      "título do artigo": "Equidade na saúde",
      "título do livro": "Ecodesenvolvimento",
      "nome da revista, destaque": "Dados",
      ano: "São Paulo: Vértice; 1986",
      "volume e páginas": "25(3):275-96",
      páginas: "275-96",
      "data do artigo": "23 de março de 2016",
      "entre a cidade e a editora": "São Paulo: Vértice",
      "data do acesso": "14 de fevereiro de 2020",
      "endereço entre < >": "https://exemplo.org",
      "partículas nas iniciais": "Pelegrini M de L",
    });
  });

  it("o Vancouver do Apud em português: a tela mostra a data na ordem do estilo (R27o-5)", async () => {
    const v = await valoresDoEstilo(normaEmbutida("ABNT", { "estilo csl": "vancouver-nlm.csl" }).cslDoEstilo, direto);
    expect(v.get("estilo, rótulo do acesso")?.campo).toBe("Ex.: citado 2003 mar 10");
    expect(v.get("estilo, data do artigo")?.campo).toBe("2016 mar 23");
    expect(v.get("estilo, data do acesso")?.campo).toBe("2020 fev 14");
  });

  it("um estilo importado em português, com sobrenome em maiúsculas e meses abreviados (UFRGS)", async () => {
    const v = await campos("testes/estilos/associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    expect(v).toMatchObject({ "et al. na lista": "Abreviar com 4 autores ou mais", prenomes: "por extenso", sobrenome: "maiúsculas", "rótulo do acesso": "Acesso em:", in: "In" });
    expect(v.meses).toMatch(/^jan\., fev\., .*dez\.$/);
  });

  it("muda junto com o arquivo do estilo: outro número no et al. muda o valor", async () => {
    const apa = readFileSync(new URL("../../modelos/estilos/apa.csl", import.meta.url), "utf8");
    const v = await valoresDoEstilo(apa.replace(/(<bibliography[^>]*et-al-min=")21(" et-al-use-first=")19/, "$18$26"), direto);
    expect(v.get("estilo, et al. na lista")).toEqual({ campo: "Abreviar com 8 autores ou mais", naLista: "com 8 autores ou mais", detalhe: "Saem os 6 primeiros autores." });
  });
});

describe("nos estilos do Apud, a citação no texto vem das regras do modelo", () => {
  it("a APA abrevia com 3; a ABNT cita todos os autores", () => {
    const de = (arquivo: string) => valoresNoEstiloDoApud(new Map(), carregarNorma(arquivo).perfil).get("estilo, et al. na citação")?.campo;
    expect(de("apa.txt")).toBe("Abreviar com 3 autores ou mais");
    expect(de("abnt.txt")).toBe("todos os autores");
  });
});
