// Editar à mão as citações, por dentro (parte 5d-1a, decisão 6 e ideias 24 e
// 31 da decisão 37): o texto livre antes e depois de cada obra ("cf.",
// "grifos no original"), a obra original de um apud como obra cadastrada (e,
// se o modelo pede, na lista) e a citação escrita à mão, que vale por cima do
// montado e avisa quando o montado muda. Nos estilos do Apud (o motor do Apud)
// e num estilo importado (o processador).

import { describe, expect, it, vi } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador, listaDoTrabalho } from "../conversor/com-lista";
import { conferirCitacao, escreverArquivo, lerArquivo } from "../arquivos/formato";
import { documentoVazio, type Citacao, type Documento, type ObraCitada, type Referencia } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { citacaoParaFormulario, formularioParaCitacao } from "./janela";
import { acrescentarObra, comFormaNoTexto } from "./leve";
import { textoDaReferencia } from "./lista";
import { criarMotor, pedacosComoTexto, type CitacaoMontada } from "./motor";
import { montarTodas } from "./todas";
import { contarCitacoes } from "../referencias/lista";

vi.setConfig({ testTimeout: 60_000 });

const livro = (id: string, sobrenome: string, prenomes: string, ano: number, titulo: string): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes }],
  titulo,
  cidade: "São Paulo",
  editora: "Editora",
  data: { ano },
});

const REFERENCIAS: Referencia[] = [
  livro("silva", "Silva", "João", 2019, "Obra de Silva"),
  livro("silva2", "Silva", "João", 2020, "Outra obra de Silva"),
  livro("costa", "Costa", "Ana", 2021, "Obra de Costa"),
  livro("freud", "Freud", "Sigmund", 1915, "Obra de Freud"),
];

const documento = (...citacoes: Citacao[]): Documento => ({
  ...documentoVazio(),
  referencias: REFERENCIAS,
  blocos: [{ tipo: "paragrafo", trechos: citacoes.map((citacao) => ({ citacao })) }, { tipo: "referencias" }],
});

const obra = (referencia: string, extra: Partial<ObraCitada> = {}): ObraCitada => ({ referencia, ...extra });
const pagina = (valor: string) => ({ localizador: { tipo: "pagina" as const, valor } });

const textos = (montadas: CitacaoMontada[]) => montadas.map((m) => pedacosComoTexto(m.pedacos));
const abnt = carregarNorma("abnt.txt");
const apa = carregarNorma("apa.txt");
const noApud = (n = abnt, ...citacoes: Citacao[]) => textos(montarTodas(documento(...citacoes), n.perfil));

describe("o texto livre antes e depois da obra (ideia 31)", () => {
  it("entre parênteses: dentro dos parênteses, antes do autor e depois da página", () => {
    expect(
      noApud(
        abnt,
        { tipo: "parenteses", obras: [obra("silva", { antes: "cf.", depois: "grifos no original", ...pagina("15") })] },
        { tipo: "parenteses", obras: [obra("costa", { antes: "ver também" })] },
        { tipo: "parenteses", obras: [obra("silva", { depois: "grifos no original" })] },
      ),
    ).toEqual(["(cf. Silva, 2019, p. 15, grifos no original)", "(ver também Costa, 2021)", "(Silva, 2019, grifos no original)"]);
  });

  it("o depois que começa por pontuação entra colado; espaços sobrando saem", () => {
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("silva", { depois: "; ver também o cap. 2", ...pagina("4") })] })).toEqual(["(Silva, 2019, p. 4; ver também o cap. 2)"]);
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("silva", { antes: "  cf.  ", depois: "  " })] })).toEqual(["(cf. Silva, 2019)"]);
  });

  it("com várias obras, cada texto fica com a sua obra; uma obra com texto antes não se junta à de antes do mesmo autor", () => {
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("silva"), obra("silva2")] })).toEqual(["(Silva, 2019, 2020)"]);
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("silva"), obra("silva2", { antes: "ver também" })] })).toEqual(["(Silva, 2019; ver também Silva, 2020)"]);
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("costa", { antes: "e.g." }), obra("silva", { depois: "grifos no original" })] })).toEqual([
      "(e.g. Costa, 2021; Silva, 2019, grifos no original)",
    ]);
  });

  it("com o autor no texto: o antes na frente do nome, o depois dentro dos parênteses; só o ano, os dois dentro", () => {
    expect(
      noApud(
        abnt,
        { tipo: "narrativa", obra: obra("silva", { antes: "cf.", depois: "grifos no original", ...pagina("15") }) },
        { tipo: "narrativa", autor: "só o ano", obra: obra("costa", { antes: "cf." }) },
        { tipo: "narrativa", autor: "nome completo", obra: obra("freud", { depois: "tradução livre" }) },
      ),
    ).toEqual(["cf. Silva (2019, p. 15, grifos no original)", "(cf. 2021)", "Sigmund Freud (1915, tradução livre)"]);
  });

  it("no apud: o antes no começo dos parênteses, o depois no fim; na APA, igual", () => {
    const apud: Citacao = { tipo: "apud", original: "Freud, 1915", obra: obra("costa", { antes: "cf.", depois: "grifos no original", ...pagina("12") }) };
    expect(noApud(abnt, apud)).toEqual(["(cf. Freud, 1915 *apud* Costa, 2021, p. 12, grifos no original)"]);
    expect(noApud(apa, apud)).toEqual(["(cf. Freud, 1915, como citado em Costa, 2021, p. 12, grifos no original)"]);
  });

  it("nenhum texto livre: a citação sai como sempre", () => {
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("silva", pagina("15"))] })).toEqual(["(Silva, 2019, p. 15)"]);
  });
});

describe("a obra original de um apud como obra cadastrada (ideia 24)", () => {
  const apud = (extra: Partial<Extract<Citacao, { tipo: "apud" }>> = {}): Citacao => ({ tipo: "apud", original: "Freud, 1915", referenciaOriginal: "freud", obra: obra("costa", pagina("12")), ...extra });

  it("a chamada da original sai na forma do modelo, e não no texto escrito", () => {
    expect(noApud(abnt, apud({ original: "Freud 1915 (escrito à mão)" }))).toEqual(["(Freud, 1915 *apud* Costa, 2021, p. 12)"]);
    expect(noApud(apa, apud({ original: "x" }))).toEqual(["(Freud, 1915, como citado em Costa, 2021, p. 12)"]);
  });

  it("na ABNT e na APA, só a obra consultada vai para a lista (NBR 10520:2023; APA 7, 8.6)", () => {
    for (const n of [abnt, apa]) {
      const motor = criarMotor(documento(apud()), n.perfil);
      expect(motor.citadas).toEqual(["costa"]);
      expect(listaDoTrabalho(documento(apud()), n.modelo, n.csl)!.referencias.map((r) => r.id)).toEqual(["costa"]);
    }
  });

  it("com “também a obra original”, ela entra na lista, antes da lida (a ordem do texto), e a citação a conta", () => {
    const n = carregarNorma("abnt.txt", { "citação de citação, nas referências": "também a obra original" });
    const doc = documento(apud());
    const motor = criarMotor(doc, n.perfil);
    expect(motor.citadas).toEqual(["freud", "costa"]);
    expect(montarTodas(doc, n.perfil)[0].obras).toEqual(["freud", "costa"]);
    expect(listaDoTrabalho(doc, n.modelo, n.csl)!.referencias.map(textoDaReferencia)).toEqual([
      "COSTA, Ana. Obra de Costa. São Paulo: Editora, 2021.",
      "FREUD, Sigmund. Obra de Freud. São Paulo: Editora, 1915.",
    ]);
  });

  it("a original apagada: fica o texto escrito, com o aviso", () => {
    const [m] = montarTodas(documento(apud({ referenciaOriginal: "apagada" })), abnt.perfil);
    expect(pedacosComoTexto(m.pedacos)).toBe("(Freud, 1915 *apud* Costa, 2021, p. 12)");
    expect(m.avisos.map((a) => a.tipo)).toEqual(["referencia-apagada"]);
  });

  it("a gaveta conta a original como uma citação (apagá-la pede confirmação)", () => {
    expect(Object.fromEntries(contarCitacoes(textoDe(documento(apud()))))).toEqual({ freud: 1, costa: 1 });
  });

  it("sem a obra cadastrada, como antes", () => {
    expect(noApud(abnt, apud({ referenciaOriginal: undefined, original: "Freud, 1915" }))).toEqual(["(Freud, 1915 *apud* Costa, 2021, p. 12)"]);
  });
});

describe("a citação escrita à mão (decisão 6)", () => {
  const aMao = (texto: string, automatica: string) => ({ texto: [{ texto }], automatica });

  it("o texto da pessoa vale por cima; a obra continua na lista; sem aviso enquanto o automático é o mesmo", () => {
    const doc = documento({ tipo: "parenteses", obras: [obra("silva")], aMao: aMao("(Silva, 2019, passim)", "(Silva, 2019)") });
    const [m] = montarTodas(doc, abnt.perfil);
    expect(pedacosComoTexto(m.pedacos)).toBe("(Silva, 2019, passim)");
    expect(pedacosComoTexto(m.automatica!)).toBe("(Silva, 2019)");
    expect(m.obras).toEqual(["silva"]);
    expect(m.avisos).toEqual([]);
  });

  it("quando o automático muda (a obra mudou), o texto à mão fica, com o aviso", () => {
    const doc = documento({ tipo: "parenteses", obras: [obra("silva")], aMao: aMao("(Silva, 2019, passim)", "(Silva, 2018)") });
    const [m] = montarTodas(doc, abnt.perfil);
    expect(pedacosComoTexto(m.pedacos)).toBe("(Silva, 2019, passim)");
    expect(m.avisos.map((a) => [a.tipo, a.mensagem])).toEqual([["a-mao-mudou", expect.stringContaining("“(Silva, 2019)”")]]);
  });

  it("o itálico do texto à mão; um texto à mão vazio não vale", () => {
    const italico = documento({ tipo: "narrativa", obra: obra("silva"), aMao: { texto: [{ texto: "Silva " }, { texto: "et al.", italico: true }, { texto: " (2019)" }], automatica: "Silva (2019)" } });
    expect(textos(montarTodas(italico, abnt.perfil))).toEqual(["Silva *et al.* (2019)"]);
    expect(noApud(abnt, { tipo: "parenteses", obras: [obra("silva")], aMao: aMao("   ", "x") })).toEqual(["(Silva, 2019)"]);
  });
});

describe("num estilo importado (o processador)", () => {
  const n = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
  const noEstilo = (doc: Documento, norma = n) => textos(doProcessador(doc, norma.modelo, norma.csl).citacoes!);

  it("o texto livre vai como o prefixo e o sufixo do CSL; na narrativa, o antes vai na frente do autor", () => {
    expect(
      noEstilo(
        documento(
          { tipo: "parenteses", obras: [obra("silva", { antes: "cf.", depois: "grifos no original", ...pagina("15") })] },
          { tipo: "parenteses", obras: [obra("costa", { depois: "; ver também", ...pagina("3") })] },
          { tipo: "narrativa", obra: obra("silva", { antes: "cf.", depois: "grifos no original" }) },
          { tipo: "narrativa", autor: "só o ano", obra: obra("costa", { antes: "cf." }) },
          { tipo: "apud", original: "Freud, 1915", obra: obra("costa", { antes: "cf.", ...pagina("12") }) },
        ),
      ),
    ).toEqual([
      "(cf. Silva, 2019, p. 15, grifos no original)",
      "(Costa, 2021, p. 3; ver também)",
      "cf. Silva (2019, grifos no original)",
      "(cf. 2021)",
      "(cf. Freud, 1915 *apud* Costa, 2021, p. 12)",
    ]);
  });

  it("a obra original cadastrada: a chamada do Apud; com “também a obra original”, ela entra na lista do processador", () => {
    const apud: Citacao = { tipo: "apud", original: "x", referenciaOriginal: "freud", obra: obra("costa") };
    expect(noEstilo(documento(apud))).toEqual(["(Freud, 1915 *apud* Costa, 2021)"]);
    expect(doProcessador(documento(apud), n.modelo, n.csl).listas!.porBloco[0].lista.referencias.map((r) => r.id)).toEqual(["costa"]);
    const comOriginal = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl", {
      "citação de citação, nas referências": "também a obra original",
    });
    expect(doProcessador(documento(apud), comOriginal.modelo, comOriginal.csl).listas!.porBloco[0].lista.referencias.map((r) => r.id).sort()).toEqual(["costa", "freud"]);
  });

  it("a citação à mão: o automático é o do processador, e o aviso compara com ele", () => {
    const igual = documento({ tipo: "parenteses", obras: [obra("silva")], aMao: { texto: [{ texto: "(Silva, à mão)" }], automatica: "(Silva, 2019)" } });
    const [m] = doProcessador(igual, n.modelo, n.csl).citacoes!;
    expect(pedacosComoTexto(m.pedacos)).toBe("(Silva, à mão)");
    expect(pedacosComoTexto(m.automatica!)).toBe("(Silva, 2019)");
    expect(m.avisos).toEqual([]);
    const outra = documento({ tipo: "parenteses", obras: [obra("silva")], aMao: { texto: [{ texto: "(Silva, à mão)" }], automatica: "(Silva 2019)" } });
    expect(doProcessador(outra, n.modelo, n.csl).citacoes![0].avisos.map((a) => a.tipo)).toEqual(["a-mao-mudou"]);
  });
});

describe("no arquivo e nas janelas: nada se perde", () => {
  const completa: Citacao = {
    tipo: "apud",
    direta: true,
    original: "Freud, 1915",
    referenciaOriginal: "freud",
    obra: obra("costa", { antes: "cf.", depois: "grifos no original", ...pagina("12") }),
    aMao: { texto: [{ texto: "(Freud " }, { texto: "apud", italico: true }, { texto: " Costa)" }], automatica: "(Freud, 1915 *apud* Costa, 2021, p. 12)" },
  };

  it("o arquivo guarda e lê de volta; recusa o que está estragado", () => {
    expect(conferirCitacao(structuredClone(completa))).toEqual(completa);
    expect(conferirCitacao({ ...completa, referenciaOriginal: 3 })).toBeNull();
    expect(conferirCitacao({ ...completa, obra: { ...completa.obra, antes: 1 } })).toBeNull();
    expect(conferirCitacao({ ...completa, aMao: { texto: "x", automatica: "" } })).toBeNull();
    expect(conferirCitacao({ ...completa, aMao: { texto: [{ texto: "x", italico: "sim" }], automatica: "" } })).toBeNull();
  });

  it("um trabalho com tudo isso é gravado na versão 26 e abre igual", () => {
    const lido = lerArquivo(escreverArquivo({ nome: "t", modelo: abnt.modelo, ajustes: {}, criadoEm: "", modificadoEm: "", documento: documento(completa) }));
    if (!lido.ok) throw new Error(lido.erro);
    const [c] = (lido.trabalho.documento.blocos[0] as { trechos: Array<{ citacao: Citacao }> }).trechos;
    expect(c.citacao).toEqual(completa);
  });

  it("a janela de citar devolve o que recebeu (o texto livre, a original cadastrada, o texto à mão)", () => {
    const r = formularioParaCitacao(citacaoParaFormulario(completa));
    expect(r).toEqual({ ok: true, citacao: completa });
    const parenteses: Citacao = { tipo: "parenteses", obras: [obra("silva", { antes: "cf." }), obra("costa", { depois: "passim" })], aMao: completa.aMao };
    expect(formularioParaCitacao(citacaoParaFormulario(parenteses))).toEqual({ ok: true, citacao: parenteses });
  });

  it("trocar a forma ou acrescentar uma obra não tira o texto à mão (só a pessoa o tira)", () => {
    const c: Citacao = { tipo: "parenteses", obras: [obra("silva", { antes: "cf." })], aMao: completa.aMao };
    expect(comFormaNoTexto(c, "sobrenome")).toEqual({ tipo: "narrativa", obra: obra("silva", { antes: "cf." }), aMao: completa.aMao });
    expect(acrescentarObra(c, "costa")).toEqual({ ok: true, citacao: { tipo: "parenteses", obras: [obra("silva", { antes: "cf." }), obra("costa")], aMao: completa.aMao } });
  });
});
