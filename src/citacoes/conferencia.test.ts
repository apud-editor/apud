// A conferência ABNT ↔ APA (5g-1): todas as formas de citação do Apud
// (scripts/conferencia-casos.ts) num trabalho começado na ABNT, trocado para a
// APA e de volta pelo mesmo caminho da tela (trocarOModelo, a lista de modelos
// da tela). Confere a ida e volta, cada norma por si (o gabarito,
// testes/conferencia/gabarito.txt), que nada vaza de uma norma para a outra e,
// desde a 6c, que o Word tem o mesmo texto do PDF em cada caso.
// Como acrescentar um caso: documentos/estado/5g-1.md.

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  CASOS,
  casosQueMudaram,
  codigoDoTrabalho,
  documentoComTodos,
  documentoDoCaso,
  gabaritoDeAgora,
  lerGabaritoGravado,
  MESMO_TEXTO,
  modeloDoEstiloPronto,
  modelosDaPasta,
  normaDaVariante,
  normaDoEstiloPronto,
  textoDoPdf,
  VARIANTES_DAS_NOTAS,
  VARIANTES_DE_ESTILO,
  VARIANTES_NUMERICAS,
  trabalhoNaAbnt,
  trocarEReabrir,
  wordConfereComOPdf,
  type ModelosDaConferencia,
} from "../../scripts/conferencia-lib";
import { escreverArquivo, type Trabalho } from "../arquivos/formato";
import { ajustesComEscolha } from "../referencias/escolhas";
import type { Bloco, Documento } from "../documento/modelo";
import { modelosDoApud } from "../modelos/embutidos";
import { opcoesDeModelo } from "../modelos/galeria";
import { trocarOModelo } from "../modelos/norma";
import { montarTodas, textoDaCitacao } from "./todas";

vi.setConfig({ testTimeout: 60_000 });

// Os modelos como a tela os oferece (TelaDoTrabalho: opcoesDeModelo com os modelos do Apud).
const daTela = opcoesDeModelo(modelosDoApud(), []);
const modeloDaTela = (nome: string) => {
  const m = daTela.find((o) => o.nome === nome)?.modelo;
  if (!m) throw new Error(`a tela não oferece o modelo ${nome}`);
  return m;
};
const modelos: ModelosDaConferencia = { ...modelosDaPasta(), abnt: modeloDaTela("ABNT"), apa: modeloDaTela("APA") };

/** O .apud sem a hora da gravação. */
const arquivo = (t: Trabalho) => escreverArquivo({ ...t, modificadoEm: "" });

/** ABNT → APA → ABNT, cada troca gravando e reabrindo o .apud: o código de cada passo e o .apud do começo e do fim. */
function idaEVolta(documento: Documento, ajustes: Trabalho["ajustes"] = {}) {
  // O trabalho começado na ABNT, gravado e aberto (a ordem dos campos no .apud fica a da gravação).
  const abertoNaAbnt = trocarEReabrir(trabalhoNaAbnt(structuredClone(documento), modelos, structuredClone(ajustes)), modelos.abnt, modelos);
  const inicio = abertoNaAbnt.trabalho;
  const antes = { codigo: codigoDoTrabalho(inicio.documento, abertoNaAbnt.norma), arquivo: arquivo(inicio) };
  const naApa = trocarEReabrir(inicio, modelos.apa, modelos);
  const apa = { codigo: codigoDoTrabalho(naApa.trabalho.documento, naApa.norma), norma: naApa.norma, trabalho: naApa.trabalho };
  const deVolta = trocarEReabrir(naApa.trabalho, modelos.abnt, modelos);
  const depois = { codigo: codigoDoTrabalho(deVolta.trabalho.documento, deVolta.norma), arquivo: arquivo(deVolta.trabalho), norma: deVolta.norma, trabalho: deVolta.trabalho };
  return { antes, apa, depois, abnt: abertoNaAbnt.norma };
}

describe("a conferência ABNT ↔ APA (5g-1)", () => {
  it("troca pelo mesmo caminho da tela: a TelaDoTrabalho usa trocarOModelo, e os modelos da tela são os da pasta", () => {
    const tela = readFileSync(new URL("../telas/TelaDoTrabalho.tsx", import.meta.url), "utf8");
    const usarModelo = tela.slice(tela.indexOf("const usarModelo"), tela.indexOf("const aplicarModeloMudou"));
    // Desde a R6k-2, a troca passa pela configuração do trabalho (que a guarda no histórico único).
    expect(usarModelo).toContain("configuracao.trocarModelo(");
    const classe = readFileSync(new URL("../telas/configuracao-do-trabalho.ts", import.meta.url), "utf8");
    const trocarModelo = classe.slice(classe.indexOf("  trocarModelo("), classe.indexOf("  decidir("));
    expect(trocarModelo).toContain("trocarOModelo(");
    // O gabarito também é gravado fora do Vite (npm run conferencia), com os modelos da pasta: têm de ser os mesmos.
    const pasta = modelosDaPasta();
    expect(modelos.abnt).toEqual(pasta.abnt);
    expect(modelos.apa).toEqual(pasta.apa);
  });

  it("cada caso sai como o gabarito, nas duas normas, no PDF e no Word (testes/conferencia/gabarito.txt; npm run conferencia)", async () => {
    const gravado = lerGabaritoGravado();
    expect(gravado, "falta testes/conferencia/gabarito.txt (npm run conferencia -- --gravar)").toBeDefined();
    expect(casosQueMudaram(gravado!, await gabaritoDeAgora(modelos))).toEqual([]);
  });

  it("no Word, cada caso tem o mesmo texto do PDF, em todas as normas e variantes (6c)", () => {
    // Do gabarito: cada seção do Word com o texto dela, e a do PDF de antes.
    const secoes = lerGabaritoGravado()!.split(/\n(?=--- |=== )/);
    let conferidas = 0;
    secoes.forEach((s, i) => {
      const [cabeca, ...corpo] = s.split("\n");
      if (!cabeca.endsWith(", no Word")) return;
      const pdf = secoes[i - 1].split("\n").slice(1).filter((l) => !l.startsWith("! ")).join("\n").trim();
      const word = corpo.join("\n").trim();
      conferidas++;
      if (word === MESMO_TEXTO) return;
      expect(wordConfereComOPdf(pdf, word), `${cabeca}:\n--- no PDF\n${pdf}\n--- no Word\n${word}`).toBe(true);
    });
    expect(conferidas).toBeGreaterThan(500);
  });

  it("o que o PDF deixa em aberto e o Word fecha: a forma da latina, o número do “ref.” e as aspas do outro idioma (6c)", () => {
    const pdf = "Logo[nota: *Ibid.*, p. 20. | em outra página: SILVA, 2019, p. 20.]. De novo[nota: SILVA, ref. {o número da nota 1}, p. 16.]. É {fr: \"le soin\"}.";
    expect(wordConfereComOPdf(pdf, "Logo[nota: *Ibid.*, p. 20.]. De novo[nota: SILVA, ref. 1, p. 16.]. É {fr: « le soin »}.")).toBe(true);
    expect(wordConfereComOPdf(pdf, "Logo[nota: SILVA, 2019, p. 20.]. De novo[nota: SILVA, ref. 12, p. 16.]. É {fr: “le soin”}.")).toBe(true);
    // Uma terceira forma, um número que não é número ou outro texto: diferença.
    expect(wordConfereComOPdf(pdf, "Logo[nota: *Id.*, p. 20.]. De novo[nota: SILVA, ref. 1, p. 16.]. É {fr: « le soin »}.")).toBe(false);
    expect(wordConfereComOPdf(pdf, "Logo[nota: *Ibid.*, p. 20.]. De novo[nota: SILVA, ref. ?, p. 16.]. É {fr: « le soin »}.")).toBe(false);
    expect(wordConfereComOPdf("Fonte:^{1}", "Fonte: ^{1}")).toBe(false);
  });

  describe("a ida e volta: ABNT → APA → ABNT dá o mesmo código e o mesmo .apud", () => {
    it("com todos os casos num trabalho só", () => {
      const original = documentoComTodos();
      const r = idaEVolta(original);
      expect(r.depois.codigo).toBe(r.antes.codigo);
      expect(r.depois.arquivo).toBe(r.antes.arquivo);
      // Nada do texto nem das obras mudou (nem por dentro, por quem montou as citações).
      expect(r.depois.trabalho.documento).toEqual(original);
      // E a APA de passagem é a mesma de um trabalho começado na APA.
      const naApa = trocarOModelo(trabalhoNaAbnt(original, modelos), modelos.apa, modelos.estilos).norma;
      expect(r.apa.codigo).toBe(codigoDoTrabalho(original, naApa));
    });

    for (const caso of CASOS) {
      it(`${caso.nome}: ${caso.descricao}`, () => {
        const r = idaEVolta(documentoDoCaso(caso));
        expect(r.depois.codigo).toBe(r.antes.codigo);
        expect(r.depois.arquivo).toBe(r.antes.arquivo);
      });
    }

    it("com as escolhas do trabalho em cada modelo, que ficam guardadas e não passam de um para o outro", () => {
      // O sobrenome em maiúsculas (NBR 10520:2002) na ABNT; a sigla na primeira citação (APA 7, 8.21) na APA.
      const ajustes = { ABNT: { "citação, autor na chamada": "maiúsculas" }, APA: { "citação, sigla da instituição": "apresentar na primeira citação" } };
      const d = documentoDoCaso(CASOS.find((c) => c.nome === "instituicao-com-sigla")!);
      d.blocos.splice(1, 0, { tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } }] });
      const r = idaEVolta(d, ajustes);
      expect(r.depois.codigo).toBe(r.antes.codigo);
      expect(r.depois.arquivo).toBe(r.antes.arquivo);
      expect(r.depois.trabalho.ajustes).toEqual(ajustes);
      const textos = (n: typeof r.abnt) => montarTodas(d, n.perfil).map(textoDaCitacao);
      expect(textos(r.abnt)).toEqual(["(SILVA, 2019)", "(INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA, 2020)", "(INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA, 2020)", "Instituto Brasileiro de Geografia e Estatística (2020)"]);
      expect(textos(r.apa.norma)).toEqual(["(Silva, 2019)", "(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)", "(IBGE, 2020)", "IBGE (2020)"]);
      expect(textos(r.depois.norma)).toEqual(textos(r.abnt));
    });
  });

  describe("nada vaza de uma norma para a outra", () => {
    // O texto do caso, sem a lista de referências nem o bloco "Referência da obra" (são do estilo, e o gabarito os confere).
    const texto = (codigo: string) =>
      textoDoPdf(codigo)
        .split("\n== ")[0]
        .split("\n")
        .filter((l) => !l.startsWith("- "))
        .join("\n");
    const abnt = trocarOModelo(trabalhoNaAbnt(documentoComTodos(), modelos), modelos.abnt, modelos.estilos).norma;
    const apa = trocarOModelo(trabalhoNaAbnt(documentoComTodos(), modelos), modelos.apa, modelos.estilos).norma;
    const daAbnt: Array<[string, RegExp]> = [
      ["o apud", /\bapud\b/],
      ["o grifo nosso", /grifo nosso/],
      ["a supressão no título da obra sem autor", /\[\.\.\.\]/],
      ["o ponto e vírgula entre os autores", /\p{L}; \p{Lu}\p{L}*(?:, \d{4}|;)/u],
      ["o sobrenome em maiúsculas", /\b\p{Lu}{3,}\b/u],
      ["o sem data com colchetes", /\[\d{3}-\?\]/],
    ];
    const daApa: Array<[string, RegExp]> = [
      ["o “como citado em”", /como citado em/],
      ["a ênfase adicionada", /ênfase adicionada/],
      ["o & entre os autores", / & /],
      ["o pp.", /\bpp\. /],
      ["a data da obra original", /\d{4}\/\d{4}/],
      ["o et al. (a ABNT escreve todos os autores)", /et al\./],
    ];
    // A citação escrita à mão é da pessoa: ela não muda com a norma (o aviso diz que o montado mudou).
    const daPessoa = new Set(["a-mao", "notas-a-mao"]);
    // Os casos em outro idioma (3n-3a) têm as marcas traduzidas: o teste do idioma, mais abaixo, os confere.
    for (const caso of CASOS.filter((c) => !daPessoa.has(c.nome) && !c.idioma)) {
      it(`${caso.nome}`, () => {
        const d = documentoDoCaso(caso);
        const naAbnt = texto(codigoDoTrabalho(d, abnt));
        const naApa = texto(codigoDoTrabalho(d, apa));
        for (const [nome, marca] of daApa) expect(naAbnt, `${nome} da APA apareceu na ABNT`).not.toMatch(marca);
        for (const [nome, marca] of daAbnt) expect(naApa, `${nome} da ABNT apareceu na APA`).not.toMatch(marca);
      });
    }
  });

  it("o que uma norma marca não se perde na outra: o destaque seu, a tradução e o apud, cada um na forma da norma", () => {
    const abnt = trocarOModelo(trabalhoNaAbnt(documentoComTodos(), modelos), modelos.abnt, modelos.estilos).norma;
    const apa = trocarOModelo(trabalhoNaAbnt(documentoComTodos(), modelos), modelos.apa, modelos.estilos).norma;
    const obras = (c: (typeof CASOS)[number]) => JSON.stringify(c.blocos);
    for (const caso of CASOS.filter((c) => !c.idioma)) {
      const d = documentoDoCaso(caso);
      const [naAbnt, naApa] = [abnt, apa].map((n) => textoDoPdf(codigoDoTrabalho(d, n)).split("\n== ")[0]);
      const conta = (s: string, marca: RegExp) => s.match(new RegExp(marca, "g"))?.length ?? 0;
      const grifos = conta(obras(caso), /"grifo":true/);
      expect(conta(naAbnt, /grifo nosso/), `${caso.nome}: grifo nosso na ABNT`).toBe(grifos);
      expect(conta(naApa, /\[ênfase adicionada\]/), `${caso.nome}: ênfase adicionada na APA`).toBe(grifos);
      const traducoes = conta(obras(caso), /"traducao":true/);
      for (const t of [naAbnt, naApa]) expect(conta(t, /tradução nossa/), `${caso.nome}: tradução nossa`).toBe(traducoes);
      const apuds = conta(obras(caso), /"tipo":"apud"/);
      expect(conta(naAbnt, /\bapud\b/), `${caso.nome}: apud na ABNT`).toBe(apuds);
      expect(conta(naApa, /como citado em/), `${caso.nome}: como citado em na APA`).toBe(apuds);
    }
  });

  it("num trabalho em inglês (3n-3a), as marcas saem traduzidas nas duas normas, e as expressões latinas da ABNT ficam", () => {
    const caso = CASOS.find((c) => c.idioma === "en")!;
    const d = documentoDoCaso(caso);
    expect(d.dados.idioma).toBe("en");
    const [abnt, apa] = [modelos.abnt, modelos.apa].map((m) => trocarOModelo(trabalhoNaAbnt(structuredClone(d), modelos), m, modelos.estilos).norma);
    const [naAbnt, naApa] = [abnt, apa].map((n) => textoDoPdf(codigoDoTrabalho(d, n)));
    expect(naAbnt).toContain("Dias and Lopes (2025, p. 15)");
    expect(naAbnt).toContain("p. 47, emphasis added)");
    expect(naAbnt).toContain("p. 4, our translation)");
    expect(naAbnt).toContain("*apud* Costa");
    expect(naAbnt).toContain("(Nunes, n.d.)");
    expect(naAbnt).toContain("== REFERENCES ==");
    expect(naAbnt).toMatch(/3 July 2024\. Available at: .*Accessed on: 3 July 2024\./);
    expect(naAbnt).toContain("*In*: MELO, Rui; NUNES, Sara (eds.)");
    expect(naApa).toContain("*listening* [emphasis added]");
    expect(naApa).toContain("as cited in Costa, 2021");
    expect(naApa).toContain("(2024, July 3)");
    expect(naApa).toContain("== References ==");
    for (const t of [naAbnt, naApa]) expect(t).not.toMatch(/grifo nosso|tradução nossa|como citado em|Disponível em|Acesso em|s\.d\./);
    // A ida e a volta pela tela guardam o idioma do trabalho.
    expect(idaEVolta(d).depois.trabalho.documento.dados.idioma).toBe("en");
  });

  it("a citação escrita à mão continua igual nas duas normas, e o aviso “a-mao-mudou” aparece só quando o montado muda", () => {
    const caso = CASOS.find((c) => c.nome === "a-mao")!;
    const r = idaEVolta(documentoDoCaso(caso));
    const citacao = (n: typeof r.abnt, t: Trabalho) => montarTodas(t.documento, n.perfil)[0];
    const naAbnt = citacao(r.abnt, trabalhoNaAbnt(documentoDoCaso(caso), modelos));
    const naApa = citacao(r.apa.norma, r.apa.trabalho);
    const deVolta = citacao(r.depois.norma, r.depois.trabalho);
    for (const m of [naAbnt, naApa, deVolta]) expect(textoDaCitacao(m)).toBe("(Lima; Costa; Reis, 2018, p. 4, passim)");
    expect(naAbnt.avisos).toEqual([]);
    expect(naApa.avisos.map((a) => a.tipo)).toEqual(["a-mao-mudou"]);
    expect(naApa.avisos[0].mensagem).toContain("(Lima et al., 2018, p. 4)");
    expect(deVolta.avisos).toEqual([]);
    // O texto da pessoa e o que o Apud escrevia quando ela escreveu ficam guardados como estavam.
    expect(r.depois.trabalho.documento).toEqual(documentoDoCaso(caso));
  });

  describe("o sistema de notas (14d-1)", () => {
    const nome = modelos.abnt.identificacao.nome;

    it("ABNT → cada forma das notas → ABNT, pelas Escolhas do autor: o mesmo código e o mesmo .apud", () => {
      const original = documentoComTodos();
      const inicio = trocarEReabrir(trabalhoNaAbnt(structuredClone(original), modelos), modelos.abnt, modelos);
      const antes = { codigo: codigoDoTrabalho(inicio.trabalho.documento, inicio.norma), arquivo: arquivo(inicio.trabalho) };
      for (const v of VARIANTES_DAS_NOTAS) {
        let ajustes = inicio.trabalho.ajustes;
        for (const [chave, valor] of Object.entries(v.ajustes)) ajustes = ajustesComEscolha(ajustes, nome, chave, valor, "");
        const emNotas = trocarEReabrir({ ...inicio.trabalho, ajustes }, modelos.abnt, modelos);
        expect(codigoDoTrabalho(emNotas.trabalho.documento, emNotas.norma), v.nome).not.toBe(antes.codigo);
        let deVolta = emNotas.trabalho.ajustes;
        // Voltar ao padrão tira o ajuste: vale para as regras e para as propriedades da Nota de rodapé (14d-2).
        for (const chave of Object.keys(v.ajustes)) deVolta = ajustesComEscolha(deVolta, nome, chave, "", "");
        const fim = trocarEReabrir({ ...emNotas.trabalho, ajustes: deVolta }, modelos.abnt, modelos);
        expect(codigoDoTrabalho(fim.trabalho.documento, fim.norma), v.nome).toBe(antes.codigo);
        expect(arquivo(fim.trabalho), v.nome).toBe(antes.arquivo);
        expect(fim.trabalho.documento).toEqual(original);
      }
    });

    it("a ABNT em notas → APA → ABNT em notas: a escolha fica guardada na ABNT, e a APA não abre nota", () => {
      const ajustes = { [nome]: VARIANTES_DAS_NOTAS[0].ajustes };
      const r = idaEVolta(documentoComTodos(), ajustes);
      expect(r.depois.codigo).toBe(r.antes.codigo);
      expect(r.depois.arquivo).toBe(r.antes.arquivo);
      expect(r.depois.trabalho.ajustes).toEqual(ajustes);
      const naApa = trocarOModelo(trabalhoNaAbnt(documentoComTodos(), modelos), modelos.apa, modelos.estilos).norma;
      expect(r.apa.codigo).toBe(codigoDoTrabalho(documentoComTodos(), naApa));
    });
  });

  describe("a ABNT numérica (14a)", () => {
    const nome = modelos.abnt.identificacao.nome;

    it("ABNT → ABNT numérica → ABNT, pelas Escolhas do autor: o mesmo código e o mesmo .apud", () => {
      const original = documentoComTodos();
      const inicio = trocarEReabrir(trabalhoNaAbnt(structuredClone(original), modelos), modelos.abnt, modelos);
      const antes = { codigo: codigoDoTrabalho(inicio.trabalho.documento, inicio.norma), arquivo: arquivo(inicio.trabalho) };
      for (const v of VARIANTES_NUMERICAS) {
        let ajustes = inicio.trabalho.ajustes;
        for (const [chave, valor] of Object.entries(v.ajustes)) ajustes = ajustesComEscolha(ajustes, nome, chave, valor, "");
        const numerico = trocarEReabrir({ ...inicio.trabalho, ajustes }, modelos.abnt, modelos);
        expect(codigoDoTrabalho(numerico.trabalho.documento, numerico.norma)).not.toBe(antes.codigo);
        // De volta ao padrão: escolher o valor do modelo tira o ajuste.
        let deVolta = numerico.trabalho.ajustes;
        // Voltar ao padrão tira o ajuste: vale para as regras e para as propriedades da Nota de rodapé (14d-2).
        for (const chave of Object.keys(v.ajustes)) deVolta = ajustesComEscolha(deVolta, nome, chave, "", "");
        const fim = trocarEReabrir({ ...numerico.trabalho, ajustes: deVolta }, modelos.abnt, modelos);
        expect(codigoDoTrabalho(fim.trabalho.documento, fim.norma)).toBe(antes.codigo);
        expect(arquivo(fim.trabalho)).toBe(antes.arquivo);
        expect(fim.trabalho.documento).toEqual(original);
      }
    });

    it("a ABNT numérica → APA → ABNT numérica: a escolha fica guardada na ABNT e não passa para a APA", () => {
      const ajustes = { [nome]: VARIANTES_NUMERICAS[0].ajustes };
      const r = idaEVolta(documentoComTodos(), ajustes);
      expect(r.depois.codigo).toBe(r.antes.codigo);
      expect(r.depois.arquivo).toBe(r.antes.arquivo);
      expect(r.depois.trabalho.ajustes).toEqual(ajustes);
      // Na APA de passagem, nada de número.
      const naApa = trocarOModelo(trabalhoNaAbnt(documentoComTodos(), modelos), modelos.apa, modelos.estilos).norma;
      expect(r.apa.codigo).toBe(codigoDoTrabalho(documentoComTodos(), naApa));
    });

    for (const v of VARIANTES_NUMERICAS) {
      it(`${v.nome}: arrastar um parágrafo para antes de outro troca os números das obras e a ordem da lista`, () => {
        const norma = normaDaVariante(modelos, v.ajustes);
        const silva = CASOS.find((c) => c.nome === "um-autor")!.blocos[0];
        const lima = CASOS.find((c) => c.nome === "tres-autores")!.blocos[0];
        const caso = (blocos: typeof silva[]) => documentoDoCaso({ nome: "arrastar", descricao: "", blocos });
        const antes = textoDoPdf(codigoDoTrabalho(caso([silva, lima]), norma));
        const depois = textoDoPdf(codigoDoTrabalho(caso([lima, silva]), norma));
        const lista = (s: string) => s.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2, 9));
        expect(lista(antes)).toEqual(["1 SILVA", "2 LIMA,"]);
        expect(lista(depois)).toEqual(["1 LIMA,", "2 SILVA"]);
        const um = v.ajustes["citação, forma do número"] === "sobrescrito" ? "^{1}" : v.ajustes["citação, forma do número"] === "entre colchetes" ? "[1]" : "(1)";
        expect(depois.split("\n")[0]).toContain(`Texto${um === "^{1}" ? "" : " "}${um}. Para Lima, Costa e Reis`);
      });
    }
  });

  describe("os estilos prontos (14a-2)", () => {
    for (const v of VARIANTES_DE_ESTILO) {
      it(`ABNT → ${v.nome} → ABNT: o mesmo código e o mesmo .apud; no meio, o .apud leva o estilo`, () => {
        const original = documentoComTodos();
        const inicio = trocarEReabrir(trabalhoNaAbnt(structuredClone(original), modelos), modelos.abnt, modelos);
        const antes = { codigo: codigoDoTrabalho(inicio.trabalho.documento, inicio.norma), arquivo: arquivo(inicio.trabalho) };
        const comEstilo = trocarEReabrir(inicio.trabalho, modeloDoEstiloPronto(v), modelos);
        // Reaberto, o trabalho sai como a norma montada direto do modelo: a cópia do estilo foi junto.
        expect(comEstilo.trabalho.modelo.estilos?.map((e) => e.nome)).toContain(v.estilo);
        expect(codigoDoTrabalho(comEstilo.trabalho.documento, comEstilo.norma)).toBe(codigoDoTrabalho(original, normaDoEstiloPronto(modelos, v)));
        expect(codigoDoTrabalho(comEstilo.trabalho.documento, comEstilo.norma)).not.toBe(antes.codigo);
        const fim = trocarEReabrir(comEstilo.trabalho, modelos.abnt, modelos);
        expect(codigoDoTrabalho(fim.trabalho.documento, fim.norma)).toBe(antes.codigo);
        expect(arquivo(fim.trabalho)).toBe(antes.arquivo);
        expect(fim.trabalho.documento).toEqual(original);
      });

      it(`${v.nome}: arrastar um parágrafo para antes de outro troca os números das obras e a ordem da lista`, () => {
        const norma = normaDoEstiloPronto(modelos, v);
        const silva = CASOS.find((c) => c.nome === "um-autor")!.blocos[0];
        const lima = CASOS.find((c) => c.nome === "tres-autores")!.blocos[0];
        const caso = (blocos: typeof silva[]) => documentoDoCaso({ nome: "arrastar", descricao: "", blocos });
        const antes = textoDoPdf(codigoDoTrabalho(caso([silva, lima]), norma));
        const depois = textoDoPdf(codigoDoTrabalho(caso([lima, silva]), norma));
        // O número de cada obra na lista: "1. Silva JP" no Vancouver, "[1] J. P. Silva" no IEEE.
        const lista = (s: string) => s.split("\n").filter((l) => l.startsWith("- ")).map((l) => `${l.slice(2).split(" ")[0]} ${l.match(/Silva|Lima/)![0]}`);
        const [um, dois] = v.estilo === "ieee.csl" ? ["[1]", "[2]"] : ["1.", "2."];
        expect(lista(antes)).toEqual([`${um} Silva`, `${dois} Lima`]);
        expect(lista(depois)).toEqual([`${um} Lima`, `${dois} Silva`]);
        const chamada = v.estilo === "ieee.csl" ? "[1]" : "(1)";
        expect(depois.split("\n")[0]).toContain(`Texto ${chamada}. Para Lima, Costa e Reis`);
      });
    }
  });

  describe("a referência escrita à mão no numérico (14b-1)", () => {
    const caso = CASOS.find((c) => c.nome === "lista-a-mao")!;
    const [silva, lima] = (() => {
      // O parágrafo do caso em dois: Silva e Lima, para trocar de lugar.
      const trechos = (caso.blocos[0] as Extract<Documento["blocos"][number], { tipo: "paragrafo" }>).trechos;
      return [{ tipo: "paragrafo" as const, trechos: trechos.slice(0, 3) }, { tipo: "paragrafo" as const, trechos: trechos.slice(3) }];
    })();
    const documentoCom = (blocos: Bloco[]) => documentoDoCaso({ ...caso, blocos });
    const aMao = (s: string) => s.split("\n").filter((l) => l.startsWith("- ") && l.includes("escrita à mão")).map((l) => l.slice(2, l.indexOf("LIMA")));
    const normas = [
      ...VARIANTES_DE_ESTILO.map((v) => ({ nome: v.nome, norma: () => normaDoEstiloPronto(modelos, v) })),
      ...VARIANTES_NUMERICAS.map((v) => ({ nome: v.nome, norma: () => normaDaVariante(modelos, v.ajustes) })),
    ];
    for (const { nome, norma } of normas) {
      it(`${nome}: o número fica na frente do texto da pessoa e muda ao arrastar o parágrafo`, () => {
        const n = norma();
        const antes = textoDoPdf(codigoDoTrabalho(documentoCom([silva, lima]), n));
        const depois = textoDoPdf(codigoDoTrabalho(documentoCom([lima, silva]), n));
        const [um, dois] = nome.includes("IEEE") ? ["[1] ", "[2] "] : nome.includes("Vancouver") ? ["1. ", "2. "] : ["1 ", "2 "];
        expect(aMao(antes)).toEqual([dois]);
        expect(aMao(depois)).toEqual([um]);
      });
    }
  });
});
