import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { citacaoRapida, consultaRapida, criarReconhecedor, localizadorDoTexto, obrasDoArroba } from "./rapida";

const referencias = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "testes", "prova", "referencias.json"), "utf8")) as Referencia[];
const reconhecer = criarReconhecedor(referencias);

const pagina = (valor: string) => ({ tipo: "pagina" as const, valor });

describe("localizador escrito à mão", () => {
  it("página, com ou sem p.", () => {
    expect(localizadorDoTexto("p. 15")).toEqual(pagina("15"));
    expect(localizadorDoTexto("p.15")).toEqual(pagina("15"));
    expect(localizadorDoTexto("15")).toEqual(pagina("15"));
    expect(localizadorDoTexto("pp. 15 – 16")).toEqual(pagina("15-16"));
  });
  it("outros: capítulo, local e tempo de vídeo", () => {
    expect(localizadorDoTexto("cap. 3")).toEqual({ tipo: "outro", rotulo: "cap.", valor: "3" });
    expect(localizadorDoTexto("cap 3")).toEqual({ tipo: "outro", rotulo: "cap.", valor: "3" });
    expect(localizadorDoTexto("§ 2")).toEqual({ tipo: "outro", rotulo: "§", valor: "2" });
    expect(localizadorDoTexto("1:56")).toEqual({ tipo: "outro", rotulo: "", valor: "1:56" });
  });
  it("o que não parece localizador fica de fora", () => {
    expect(localizadorDoTexto("")).toBeNull();
    expect(localizadorDoTexto("vários lugares")).toBeNull();
    expect(localizadorDoTexto("p. abc")).toBeNull();
  });
});

describe("o que se digita depois do @", () => {
  it("sem vírgula, tudo é busca; com vírgula, o resto é o localizador", () => {
    expect(consultaRapida("silva 2019")).toEqual({ busca: "silva 2019" });
    expect(consultaRapida("silva, p. 15")).toEqual({ busca: "silva", localizador: pagina("15") });
    expect(consultaRapida("silva,")).toEqual({ busca: "silva" });
    // Sem vírgula: o que só pode ser localizador, no fim, é o localizador.
    expect(consultaRapida("silva 15")).toEqual({ busca: "silva", localizador: pagina("15") });
    expect(consultaRapida("silva 4-5")).toEqual({ busca: "silva", localizador: pagina("4-5") });
    expect(consultaRapida("silva p. 15")).toEqual({ busca: "silva", localizador: pagina("15") });
    expect(consultaRapida("silva art. 5")).toEqual({ busca: "silva", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } });
    expect(consultaRapida("silva art 5")).toEqual({ busca: "silva", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } });
    expect(consultaRapida("silva 3:20")).toEqual({ busca: "silva", localizador: { tipo: "outro", rotulo: "", valor: "3:20" } });
    expect(consultaRapida("silva 2019 15")).toEqual({ busca: "silva 2019", localizador: pagina("15") });
    expect(consultaRapida("silva e costa 15")).toEqual({ busca: "silva e costa", localizador: pagina("15") });
    // Ano e palavras continuam sendo busca; o nome nunca vira tipo de localizador.
    expect(consultaRapida("silva 2019a")).toEqual({ busca: "silva 2019a" });
    expect(consultaRapida("silva costa")).toEqual({ busca: "silva costa" });
    expect(consultaRapida("silva e costa")).toEqual({ busca: "silva e costa" });
    expect(consultaRapida("15")).toEqual({ busca: "15" });
    expect(consultaRapida("silva ")).toEqual({ busca: "silva" });
    // No meio da digitação ("silva art", ainda sem o número) a obra continua achada.
    expect(consultaRapida("silva art")).toEqual({ busca: "silva" });
    expect(consultaRapida("silva p.")).toEqual({ busca: "silva" });
    expect(consultaRapida("art")).toEqual({ busca: "art" });
  });
  it("o texto livre depois da obra (5d-2): o que vem depois do localizador e de uma vírgula", () => {
    expect(consultaRapida("silva 15, grifos no original")).toEqual({ busca: "silva", localizador: pagina("15"), depois: "grifos no original" });
    expect(consultaRapida("silva art. 5, vetado")).toEqual({ busca: "silva", localizador: { tipo: "outro", rotulo: "art.", valor: "5" }, depois: "vetado" });
    expect(consultaRapida("silva, p. 15, grifos no original")).toEqual({ busca: "silva", localizador: pagina("15"), depois: "grifos no original" });
    // Sem localizador antes, a vírgula continua sendo a do localizador: nada de texto livre.
    expect(consultaRapida("silva, grifos no original")).toEqual({ busca: "silva", localizadorNaoEntendido: "grifos no original" });
    expect(consultaRapida("silva 2019, grifos")).toEqual({ busca: "silva 2019", localizadorNaoEntendido: "grifos" });
    // Duas páginas escritas: o comportamento de antes (vale a última).
    expect(consultaRapida("silva 4, 9")).toEqual({ busca: "silva 4", localizador: pagina("9") });
    // A vírgula solta no fim não vira texto (continua como antes: ainda é busca).
    expect(consultaRapida("silva 15,")).toEqual({ busca: "silva 15" });
  });
  it("um localizador que não entendi não é jogado fora em silêncio", () => {
    expect(consultaRapida("silva, vários")).toEqual({ busca: "silva", localizadorNaoEntendido: "vários" });
  });
  it("a busca acha a obra por autor, ano ou título, sem acento nem maiúscula", () => {
    expect(obrasDoArroba(referencias, "SILVA 2019").map((r) => r.id)).toEqual(["silva2019"]);
    expect(obrasDoArroba(referencias, "rudio").map((r) => r.id)).toEqual(["rudio2002", "rudio2003"]);
    expect(obrasDoArroba(referencias, "zzz")).toEqual([]);
    expect(obrasDoArroba(referencias, "").length).toBe(referencias.length);
  });
});

describe("a citação rápida", () => {
  it("entre parênteses, com ou sem página; ou com o autor no texto", () => {
    expect(citacaoRapida("silva2019")).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva2019" }] });
    expect(citacaoRapida("silva2019", pagina("15"), false, undefined, "grifos no original")).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "silva2019", localizador: pagina("15"), depois: "grifos no original" }],
    });
    expect(citacaoRapida("silva2019", pagina("15"))).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "silva2019", localizador: pagina("15") }],
    });
    expect(citacaoRapida("silva2019", pagina("15"), true)).toEqual({
      tipo: "narrativa",
      obra: { referencia: "silva2019", localizador: pagina("15") },
    });
  });
});

describe("reconhecer a citação escrita à mão", () => {
  const um = (texto: string) => reconhecer(texto).map((r) => ({ recorte: texto.slice(r.de, r.ate), citacao: r.citacao }));

  it("(Silva, 2019), com página, em maiúsculas (ABNT) e em várias formas", () => {
    expect(um("Veja (Silva, 2019) aqui.")).toEqual([
      { recorte: "(Silva, 2019)", citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } },
    ]);
    expect(um("(SILVA, 2019, p. 15)")[0].citacao).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "silva2019", localizador: pagina("15") }],
    });
    expect(um("(Silva, 2019, pp. 15-16)")[0].citacao).toMatchObject({ obras: [{ localizador: pagina("15-16") }] });
  });

  it("vários autores: e, &, ponto e vírgula, et al.", () => {
    const lima = { tipo: "parenteses", obras: [{ referencia: "lima2018" }] };
    expect(um("(Lima, Costa e Reis, 2018)")[0].citacao).toEqual(lima);
    expect(um("(Lima; Costa; Reis, 2018)")[0].citacao).toEqual(lima);
    expect(um("(LIMA; COSTA; REIS, 2018)")[0].citacao).toEqual(lima);
    expect(um("(Lima, Costa, & Reis, 2018)")[0].citacao).toEqual(lima);
    expect(um("(Lima et al., 2018)")[0].citacao).toEqual(lima);
    expect(um("(Dias e Lopes, 2025)")[0].citacao).toMatchObject({ obras: [{ referencia: "dias2025" }] });
  });

  it("várias obras na mesma citação", () => {
    expect(um("(Silva, 2019; Ferraz, 2024, p. 3)")[0].citacao).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "silva2019" }, { referencia: "ferraz2024", localizador: pagina("3") }],
    });
  });

  it("grifo e tradução", () => {
    expect(um("(Silva, 2019, p. 15, grifo nosso)")[0].citacao).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "silva2019", localizador: pagina("15"), grifo: true }],
    });
  });

  it("citação de citação (apud)", () => {
    expect(um("(Freud, 1915 apud Silva, 2019, p. 10)")[0].citacao).toEqual({
      tipo: "apud",
      original: "Freud, 1915",
      obra: { referencia: "silva2019", localizador: pagina("10") },
    });
  });

  it("autor no texto: Silva (2019) e Lima, Costa e Reis (2018, p. 4)", () => {
    expect(um("Segundo Silva (2019), o cuidado")).toEqual([
      { recorte: "Silva (2019)", citacao: { tipo: "narrativa", obra: { referencia: "silva2019" } } },
    ]);
    expect(um("Para Lima, Costa e Reis (2018, p. 4) é assim")).toEqual([
      { recorte: "Lima, Costa e Reis (2018, p. 4)", citacao: { tipo: "narrativa", obra: { referencia: "lima2018", localizador: pagina("4") } } },
    ]);
    // O "E" do começo da frase fica no texto: só "Costa (2021)" vira citação.
    expect(um("Segundo isso. E Costa (2021) concorda.").map((r) => r.recorte)).toEqual(["Costa (2021)"]);
    expect(um("Silva et al. (2019)")).toEqual([]); // Silva 2019 tem um autor só
    expect(um("Lima et al. (2018) dizem")[0].recorte).toBe("Lima et al. (2018)");
  });

  it("instituição, pelo nome como foi cadastrado", () => {
    expect(um("(Associação Brasileira de Ensino de Psicologia, 2023)")[0].citacao).toMatchObject({ obras: [{ referencia: "abep2023" }] });
  });

  it("na dúvida, não sugere: obra que não existe, ano errado, duas obras iguais", () => {
    expect(um("(Silva, 2018)")).toEqual([]); // nenhum Silva em 2018
    expect(um("(Pereira, 2019)")).toEqual([]);
    expect(um("(Silva, 2021)")).toEqual([]); // dois Silva em 2021
    expect(um("(Souza, 2020)")).toEqual([]); // 2020a e 2020b
    expect(um("(Silva e Costa, 2019)")).toEqual([]); // Silva 2019 tem um autor só
    expect(um("Segundo o Silva (2018) disse")).toEqual([]);
  });

  it("parênteses comuns não viram citação", () => {
    expect(um("O grupo (n = 12) e o ano (2019) foram")).toEqual([]);
    expect(um("(ver Silva)")).toEqual([]);
    expect(um("(Silva, 2019, tudo)")).toEqual([]); // localizador que não entendi
  });

  it("acha várias no mesmo texto, na ordem", () => {
    const t = "Silva (2019) e depois (Ferraz, 2024) concordam.";
    expect(um(t).map((r) => r.recorte)).toEqual(["Silva (2019)", "(Ferraz, 2024)"]);
  });

  it("uma peça que não é texto (citação, nota) no meio do trecho impede o reconhecimento", () => {
    expect(um("(Silva, ￼2019)")).toEqual([]);
  });
});

describe("o nome completo na citação (5g-2)", () => {
  const livro = (id: string, autores: Referencia["autores"], ano: number): Referencia => ({ id, tipo: "livro", autores, titulo: `Obra ${id}`, data: { ano } });
  const pavan = livro("pavan2025", [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }], 2025);
  const semConhecido = livro("pavan2025", [{ sobrenome: "Pavan", prenomes: "Juliana Martins" }], 2025);
  const dupla = livro("dupla2024", [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }, { sobrenome: "Silva", prenomes: "Leonel" }], 2024);
  const castro = livro("castro2020", [{ sobrenome: "Castro", prenomes: "Francisco Diniz Só de", nomeConhecido: "Chico Castro" }], 2020);
  const saude = livro("saude2014", [{ instituicao: "Ministério da Saúde. Secretaria de Atenção à Saúde", jurisdicao: "Brasil" }], 2014);
  const lendo = (refs: Referencia[]) => {
    const r = criarReconhecedor(refs);
    return (texto: string) => r(texto).map((x) => ({ recorte: texto.slice(x.de, x.ate), citacao: x.citacao }));
  };

  it("na frase: o nome conhecido ou o do cadastro, inteiro, dá a forma que o reproduz", () => {
    const um = lendo([pavan, dupla, castro]);
    expect(um("Como diz Juliana Pavan (2025), a escuta")).toEqual([{ recorte: "Juliana Pavan (2025)", citacao: { tipo: "narrativa", obra: { referencia: "pavan2025" }, autor: "nome completo" } }]);
    expect(um("Como diz Juliana Martins Pavan (2025, p. 3), a escuta")).toEqual([
      { recorte: "Juliana Martins Pavan (2025, p. 3)", citacao: { tipo: "narrativa", obra: { referencia: "pavan2025", localizador: pagina("3") }, autor: "nome do cadastro" } },
    ]);
    // Sem acento, em maiúsculas, com espaço a mais: o mesmo nome.
    expect(um("Segundo JULIANA  PÁVAN (2025)")[0]).toMatchObject({ recorte: "JULIANA  PÁVAN (2025)", citacao: { autor: "nome completo" } });
    expect(um("Segundo Chico Castro (2020)")[0].citacao).toEqual({ tipo: "narrativa", obra: { referencia: "castro2020" }, autor: "nome completo" });
    // O sobrenome, como sempre.
    expect(um("Segundo Pavan (2025)")).toEqual([{ recorte: "Pavan (2025)", citacao: { tipo: "narrativa", obra: { referencia: "pavan2025" } } }]);
  });

  it("várias pessoas: todos pelo nome inteiro; a mistura fica como antes", () => {
    const um = lendo([pavan, dupla, castro]);
    expect(um("Para Juliana Pavan e Leonel Silva (2024), texto")).toEqual([
      { recorte: "Juliana Pavan e Leonel Silva (2024)", citacao: { tipo: "narrativa", obra: { referencia: "dupla2024" }, autor: "nome completo" } },
    ]);
    expect(um("Para Juliana Martins Pavan e Leonel Silva (2024), texto")[0]).toMatchObject({ recorte: "Juliana Martins Pavan e Leonel Silva (2024)", citacao: { autor: "nome do cadastro" } });
    expect(um("Para Juliana Pavan et al. (2024), texto")[0]).toMatchObject({ recorte: "Juliana Pavan et al. (2024)", citacao: { autor: "nome completo" } });
    // O nome inteiro de uma e o sobrenome da outra: só os sobrenomes, como antes da 5g-2.
    expect(um("Para Juliana Pavan e Silva (2024), texto").map((x) => x.recorte)).toEqual(["Pavan e Silva (2024)"]);
    // Nenhuma forma reproduz o nome do cadastro de quem tem o conhecido junto com o conhecido de outra pessoa.
    const duasConhecidas = livro("duas2023", [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }, { sobrenome: "Castro", prenomes: "Francisco", nomeConhecido: "Chico Castro" }], 2023);
    expect(lendo([duasConhecidas])("Para Juliana Martins Pavan e Chico Castro (2023)").map((x) => x.recorte)).toEqual([]);
    expect(lendo([duasConhecidas])("Para Juliana Pavan e Chico Castro (2023)")[0].citacao).toMatchObject({ autor: "nome completo" });
  });

  it("só vale o nome igual: sem o nome conhecido, “Juliana Pavan” não é o cadastro “Juliana Martins Pavan”", () => {
    const um = lendo([semConhecido]);
    expect(um("Como diz Juliana Pavan (2025), texto")).toEqual([{ recorte: "Pavan (2025)", citacao: { tipo: "narrativa", obra: { referencia: "pavan2025" } } }]);
    // O nome do cadastro numa obra sem nome conhecido: o "nome completo" (as duas formas dão o mesmo texto).
    expect(um("Como diz Juliana Martins Pavan (2025), texto")[0].citacao).toMatchObject({ autor: "nome completo" });
  });

  it("entre parênteses: o nome inteiro é reconhecido e vira a citação da norma, com o sobrenome", () => {
    const um = lendo([pavan, castro, ...referencias]);
    expect(um("Texto (Juliana Pavan, 2025).")).toEqual([{ recorte: "(Juliana Pavan, 2025)", citacao: { tipo: "parenteses", obras: [{ referencia: "pavan2025" }] } }]);
    expect(um("Texto (Juliana Pavan, 2025, p. 3; Silva, 2019).")[0].citacao).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "pavan2025", localizador: pagina("3") }, { referencia: "silva2019" }],
    });
    expect(um("Texto (Chico Castro, 2020, grifo nosso).")[0].citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: "castro2020", grifo: true }] });
  });

  it("duas obras possíveis: nada, como sempre", () => {
    const outra = livro("pavan2025b", [{ sobrenome: "Pavan", prenomes: "Juliana", nomeConhecido: "Juliana Pavan" }], 2025);
    expect(lendo([pavan, outra])("Como diz Juliana Pavan (2025), texto")).toEqual([]);
  });

  it("o órgão subordinado pelo nível mais específico (o que a APA escreve)", () => {
    expect(lendo([saude])("Texto (Secretaria de Atenção à Saúde, 2014).")[0].citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: "saude2014" }] });
    expect(lendo([saude])("Para a Secretaria de Atenção à Saúde (2014), texto")[0].recorte).toBe("Secretaria de Atenção à Saúde (2014)");
  });

  it("a busca do @ procura também no nome conhecido", () => {
    expect(obrasDoArroba([pavan, castro, ...referencias], "chico castro").map((r) => r.id)).toEqual(["castro2020"]);
    expect(obrasDoArroba([pavan, castro, ...referencias], "juliana pavan").map((r) => r.id)).toEqual(["pavan2025"]);
  });
});

describe("pelo nome (5g-3): a lei escrita com a chamada", () => {
  const brasil = [{ instituicao: "Brasil" }];
  const drogas: Referencia = { id: "brasil2019", tipo: "lei", autores: brasil, titulo: "Lei nº 13.840, de 5 de junho de 2019", data: { ano: 2019 } };
  const penha: Referencia = { id: "brasil2006", tipo: "lei", autores: brasil, titulo: "Lei nº 11.340, de 7 de agosto de 2006", nomeConhecido: "Lei Maria da Penha", data: { ano: 2006 } };
  const cf: Referencia = { id: "brasil1988", tipo: "lei", autores: brasil, titulo: "[Constituição (1988)]. Constituição da República Federativa do Brasil", nomeConhecido: "Constituição Federal", data: { ano: 1988 } };
  const re: Referencia = { id: "stf2003", tipo: "jurisprudencia", autores: [{ instituicao: "Supremo Tribunal Federal", jurisdicao: "Brasil" }], titulo: "Recurso Extraordinário 313060/SP", data: { ano: 2003 } };
  const sumula: Referencia = { id: "stj2010", tipo: "jurisprudencia", autores: [{ instituicao: "Superior Tribunal de Justiça", jurisdicao: "Brasil" }], titulo: "Súmula 333", data: { ano: 2010 } };
  const nbr: Referencia = { id: "abnt2018", tipo: "norma-tecnica", autores: [{ instituicao: "Associação Brasileira de Normas Técnicas", sigla: "ABNT" }], numero: "ABNT NBR 6023:2018", titulo: "Informação e documentação", data: { ano: 2018 } };
  const um = (() => {
    const r = criarReconhecedor([drogas, penha, cf, re, sumula, nbr, ...referencias]);
    return (texto: string) => r(texto).map((x) => ({ recorte: texto.slice(x.de, x.ate), citacao: x.citacao }));
  })();
  const pelo = (referencia: string, autor: string, extra = {}) => ({ tipo: "narrativa", obra: { referencia, ...extra }, autor });
  const art = (valor: string) => ({ localizador: { tipo: "outro", rotulo: "art.", valor } });

  it("todas as grafias do número, com a chamada depois: o recorte começa no nome", () => {
    for (const nome of ["Lei nº 13.840", "Lei n. 13.840", "Lei 13.840", "Lei nº 13.840/2019", "Lei 13840", "lei nº 13.840"]) {
      expect(um(`Segundo a ${nome} (Brasil, 2019), texto`), nome).toEqual([{ recorte: `${nome} (Brasil, 2019)`, citacao: pelo("brasil2019", "nome curto da obra") }]);
    }
    expect(um("Segundo a Lei nº 13.840, de 5 de junho de 2019 (Brasil, 2019), texto")).toEqual([
      { recorte: "Lei nº 13.840, de 5 de junho de 2019 (Brasil, 2019)", citacao: pelo("brasil2019", "nome da obra") },
    ]);
    expect(um("a NBR 6023 (ABNT, 2018) pede")[0]).toEqual({ recorte: "NBR 6023 (ABNT, 2018)", citacao: pelo("abnt2018", "nome curto da obra") });
    expect(um("a Súmula 333 (Brasil, 2010) diz")[0]).toEqual({ recorte: "Súmula 333 (Brasil, 2010)", citacao: pelo("stj2010", "nome da obra") });
    // O nome sem data tem só o completo.
    expect(um("o RE 313060/SP (Brasil, 2003) diz")[0]).toEqual({ recorte: "RE 313060/SP (Brasil, 2003)", citacao: pelo("stf2003", "nome da obra") });
  });

  it("o nome popular e o completo da Constituição; o artigo, em maiúsculas e só com o ano", () => {
    expect(um("a Lei Maria da Penha (Brasil, 2006) protege")[0]).toEqual({ recorte: "Lei Maria da Penha (Brasil, 2006)", citacao: pelo("brasil2006", "nome popular da obra") });
    expect(um("a Constituição Federal (Brasil, 1988, art. 196) diz")[0].citacao).toEqual(pelo("brasil1988", "nome popular da obra", art("196")));
    expect(um("a Constituição da República Federativa do Brasil (BRASIL, 1988) diz")[0].citacao).toEqual(pelo("brasil1988", "nome da obra"));
    // A forma da APA, só com o ano: o curto, que a APA escreve igual e a ABNT com a jurisdição.
    expect(um("a Lei nº 13.840 (2019) diz")[0]).toEqual({ recorte: "Lei nº 13.840 (2019)", citacao: pelo("brasil2019", "nome curto da obra") });
  });

  it("sem a chamada, o ano errado, o autor errado, outro tipo ou outro número: nada pelo nome", () => {
    expect(um("a Lei nº 13.840 diz")).toEqual([]);
    expect(um("a Lei nº 13.840 (Brasil, 2018) diz")).toEqual([]);
    expect(um("a Lei nº 13.840 (Silva, 2019) diz").filter((x) => x.citacao.tipo === "narrativa")).toEqual([]);
    expect(um("o Decreto 13.840 (Brasil, 2019) diz").map((x) => x.recorte)).toEqual(["(Brasil, 2019)"]);
    expect(um("a Lei 13.841 (Brasil, 2019) diz").map((x) => x.recorte)).toEqual(["(Brasil, 2019)"]);
  });

  it("no @, a data por extenso do nome é busca, e o número não é página", () => {
    expect(consultaRapida("lei 13840")).toEqual({ busca: "lei 13840" });
    expect(consultaRapida("lei nº 11.340, de 7 de agosto de 2006")).toEqual({ busca: "lei nº 11.340, de 7 de agosto de 2006" });
    expect(consultaRapida("lei nº 11.340, de 7 de agosto de 2006, art. 5")).toEqual({ busca: "lei nº 11.340, de 7 de agosto de 2006", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } });
    expect(consultaRapida("lei 13.840, art. 5")).toEqual({ busca: "lei 13.840", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } });
    // O resto continua como antes.
    expect(consultaRapida("silva 15")).toEqual({ busca: "silva", localizador: pagina("15") });
  });

  it("entre parênteses, a forma da APA: (Lei nº 13.840, 2019), também com outras obras", () => {
    expect(um("Texto (Lei nº 13.840, 2019).")).toEqual([{ recorte: "(Lei nº 13.840, 2019)", citacao: { tipo: "parenteses", obras: [{ referencia: "brasil2019" }] } }]);
    expect(um("Texto (Lei 13840, 2019, art. 5; Silva, 2019).")[0].citacao).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "brasil2019", ...art("5") }, { referencia: "silva2019" }],
    });
    expect(um("Texto (Lei nº 13.840, 2018).")).toEqual([]);
  });
});
