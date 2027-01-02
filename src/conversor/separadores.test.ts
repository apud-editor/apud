// 3n-2b (decisão A do Francisco, 08/12/2026): o nome de cada separador bate com
// o caractere que ele escreve. "travessão" escreve o travessão (—), como no
// apêndice da NBR 14724:2024 (4.2.3.3), e "meia-risca" escreve a meia-risca
// (–), como na identificação das ilustrações (5.8). Até a 3n-2a, "travessão"
// escrevia a meia-risca: os arquivos de antes passam a "meia-risca" e saem com o
// mesmo PDF; só a ABNT do Apud muda, no apêndice e no anexo.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { carregarModelo, carregarNorma, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { membrosDaBanca } from "../forma/pecas";
import { nomeDasParadas } from "../modelos/ajustes";
import { documentoVazio, type Bloco, type Documento } from "../documento/modelo";
import { SINAIS_DOS_SEPARADORES, SEPARADORES_DA_FUNCAO, SEPARADORES_DA_IDENTIFICACAO, SEPARADORES_DA_PARTE, SEPARADORES_DO_TERMO } from "../modelos/elementos";
import { ajustesDaVersao43, separadoresDaVersao43 } from "../modelos/arquivo";
import { escreverArquivoDeModelo, lerArquivoDeModelo, VERSAO_DO_ARQUIVO_DE_MODELO } from "../modelos/arquivo-de-modelo";
import { lerArquivo } from "../arquivos/formato";
import { valorEfetivo } from "../modelos/herdar";
import { textoDe } from "../documento/lista";
import { rotuloDaParte } from "../editor/partes-na-tela";
import { linhasDaLista } from "../telas/abertura";
import type { ModeloResolvido } from "../modelos/tipos";

const t = (texto: string) => [{ texto }];

/** Um trabalho com uma figura, um glossário, um apêndice e um anexo. */
function documento(): Documento {
  const blocos: Bloco[] = [
    { tipo: "titulo", nivel: 1, trechos: t("Introdução") },
    { tipo: "figura", imagem: "x", titulo: t("Fluxo do acolhimento"), fonte: t("Elaborado pelo autor.") },
    { tipo: "glossario", termos: [{ termo: t("Acolhimento"), definicao: t("A escuta na chegada.") }] },
    { tipo: "apendice", trechos: t("Roteiro da entrevista") },
    { tipo: "paragrafo", trechos: t("As perguntas.") },
    { tipo: "anexo", trechos: t("Termo de consentimento") },
    { tipo: "paragrafo", trechos: t("O termo.") },
  ];
  return { ...documentoVazio(), blocos };
}

const codigo = (modelo: ModeloResolvido, csl: string) => documentoParaTypst(documento(), modelo, { csl });

describe("o sinal de cada separador (3n-2b, decisão A)", () => {
  it("“travessão” escreve —, “meia-risca” escreve –; as duas formas estão em todas as listas de separador", () => {
    expect(SINAIS_DOS_SEPARADORES.travessão).toBe(" — ");
    expect(SINAIS_DOS_SEPARADORES["meia-risca"]).toBe(" – ");
    expect(SINAIS_DOS_SEPARADORES.travessão.trim().codePointAt(0)).toBe(0x2014);
    expect(SINAIS_DOS_SEPARADORES["meia-risca"].trim().codePointAt(0)).toBe(0x2013);
    for (const lista of [SEPARADORES_DA_PARTE, SEPARADORES_DA_IDENTIFICACAO, SEPARADORES_DO_TERMO, SEPARADORES_DA_FUNCAO]) {
      expect(lista).toContain("travessão");
      expect(lista).toContain("meia-risca");
    }
  });

  it("ABNT: o apêndice e o anexo com o travessão (NBR 14724:2024, 4.2.3.3); a identificação e a banca com a meia-risca (5.8), como antes", () => {
    const n = carregarNorma("abnt.txt");
    const typst = codigo(n.modelo, n.csl);
    expect(typst).toContain("[APÊNDICE A — Roteiro da entrevista]");
    expect(typst).toContain("[ANEXO A — Termo de consentimento]");
    expect(typst).toContain("Figura 1 – ");
    expect(typst).not.toContain("Figura 1 — ");
    // O glossário da ABNT continua com os dois-pontos.
    expect(typst).toMatch(/Acolhimento\]\\: A escuta/);
    const banca = membrosDaBanca({ ...documentoVazio().dados, orientador: "Marta Ribeiro", banca: [{ orientador: true, titulacao: "Profa. Dra." }] }, n.modelo);
    expect(banca[0].nome + banca[0].resto).toBe("Profa. Dra. Marta Ribeiro – Orientador(a)");
    // A tela mostra o mesmo sinal: o divisor do apêndice no editor e as linhas da lista de ilustrações.
    expect(rotuloDaParte(n.modelo, "apendice", "A", 1, true).texto).toBe("APÊNDICE A —");
    expect(linhasDaLista(textoDe(documento()), n.modelo, "ilustracoes")[0].prefixo).toBe("Figura 1 –");
  });

  it("APA e Em branco: a meia-risca em todos (o PDF de antes)", () => {
    for (const arquivo of ["apa.txt", "em-branco.txt"]) {
      const modelo = carregarModelo(arquivo);
      for (const [el, nome] of [["ilustracoes.identificacao", "separador"], ["depois.apendice", "separador"], ["depois.anexo", "separador"], ["abertura.pecas.banca", "separador da função"]]) {
        expect(valorEfetivo(modelo, el, nome)?.texto, `${arquivo}: ${el} › ${nome}`).toBe("meia-risca");
      }
    }
  });

  it("um modelo que pede o contrário: o travessão na identificação, na banca e no glossário, e a meia-risca no apêndice", () => {
    const m = modeloDaPessoaCom("abnt.txt", "ABNT – Separadores trocados", [
      ["ilustracoes.identificacao", "separador", "travessão"],
      ["abertura.pecas.banca", "separador da função", "travessão"],
      ["depois.glossario", "separador do termo", "travessão"],
      ["depois.apendice", "separador", "meia-risca"],
    ]);
    const n = normaDoModeloDaPessoa(m);
    const typst = codigo(n.modelo, n.csl);
    expect(typst).toContain("Figura 1 — ");
    expect(typst).toMatch(/Acolhimento\] — A escuta/);
    expect(typst).toContain("[APÊNDICE A – Roteiro da entrevista]");
    expect(typst).toContain("[ANEXO A — Termo de consentimento]");
    const banca = membrosDaBanca({ ...documentoVazio().dados, orientador: "Marta Ribeiro", banca: [{ orientador: true, titulacao: "Profa. Dra." }] }, n.modelo);
    expect(banca[0].nome + banca[0].resto).toBe("Profa. Dra. Marta Ribeiro — Orientador(a)");
  });
});

describe("os arquivos de antes da 3n-2b: “travessão” passa a “meia-risca”, e o PDF sai igual", () => {
  it("nos valores de um modelo em JSON e nos ajustes, só nas regras de separador", () => {
    const valores = {
      "depois.apendice": { separador: { valor: "travessão", de: "ABNT" } },
      "abertura.pecas.banca": { "separador da função": { valor: "travessão" } },
      "depois.glossario": { "separador do termo": { valor: "travessão" } },
      "ilustracoes.identificacao": { separador: { valor: "hífen" } },
      listas: { "marcador da sub-lista": { valor: "travessão" } },
    };
    separadoresDaVersao43(valores);
    expect(valores).toEqual({
      "depois.apendice": { separador: { valor: "meia-risca", de: "ABNT" } },
      "abertura.pecas.banca": { "separador da função": { valor: "meia-risca" } },
      "depois.glossario": { "separador do termo": { valor: "meia-risca" } },
      "ilustracoes.identificacao": { separador: { valor: "hífen" } },
      // O marcador da sub-lista sempre escreveu o travessão (—): fica.
      listas: { "marcador da sub-lista": { valor: "travessão" } },
    });
    expect(
      ajustesDaVersao43({
        "Depois do texto › Apêndice › separador": "travessão",
        "Abertura › Peças › Banca › separador da função": "travessão",
        "Listas › marcador da sub-lista": "travessão",
        "sistema de chamada": "notas",
      }),
    ).toEqual({
      "Depois do texto › Apêndice › separador": "meia-risca",
      "Abertura › Peças › Banca › separador da função": "meia-risca",
      "Listas › marcador da sub-lista": "travessão",
      "sistema de chamada": "notas",
    });
  });

  it("o trabalho de teste da versão 43 abre com a meia-risca na cópia e nos ajustes, e o código sai igual ao do Apud da 3n-2a", () => {
    const pasta = join(import.meta.dirname, "..", "arquivos", "exemplos");
    const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-43.apud"), "utf8");
    const json = JSON.parse(texto);
    expect(json.modelo.valores["depois.apendice"].separador.valor).toBe("travessão");
    // Um ajuste do trabalho com "travessão" (o "–" de antes) também passa.
    json.ajustes.ABNT["Depois do texto › Anexo › separador"] = "travessão";
    const r = lerArquivo(JSON.stringify(json));
    if (!r.ok) throw new Error(r.erro);
    const copia = r.trabalho.modelo;
    for (const [el, nome] of [["ilustracoes.identificacao", "separador"], ["depois.apendice", "separador"], ["depois.anexo", "separador"], ["abertura.pecas.banca", "separador da função"]]) {
      expect(valorEfetivo(copia, el, nome)?.texto, `${el} › ${nome}`).toBe("meia-risca");
    }
    // Até a 69 ele era recusado (o separador é da montagem), e nenhuma escolha valia: ficam à parte (R27o-4).
    expect(r.trabalho.ajustes[nomeDasParadas("ABNT")]["Depois do texto › Anexo › separador"]).toBe("meia-risca");
  });

  it("o .apudmodelo da versão 15: o “travessão” escrito pela pessoa passa a “meia-risca”; o da 16 fica", () => {
    const m = modeloDaPessoaCom("abnt.txt", "ABNT – Apêndice com travessão", [["depois.apendice", "separador", "travessão"]]);
    const escrito = JSON.parse(escreverArquivoDeModelo(m));
    expect(escrito.versao).toBe(VERSAO_DO_ARQUIVO_DE_MODELO);
    const daVersao = (versao: number) => {
      const lido = lerArquivoDeModelo(JSON.stringify({ ...escrito, versao }));
      if (!lido.ok) throw new Error(lido.erro);
      return lido.modelo.diferencas.get("depois.apendice")?.get("separador")?.texto;
    };
    expect(daVersao(15)).toBe("meia-risca");
    expect(daVersao(16)).toBe("travessão");
  });
});
