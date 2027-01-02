// Parte 4a-2: os modelos da pessoa (arquivos .apudmodelo, em vários níveis,
// presos à revisão do modelo de cima) e a peça trocável das citações
// ("citações de", decisão 12).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { comCitacoesDe, escreverArquivoDeModelo, lerArquivoDeModelo, modeloAPartirDe, novaRevisao, renomearModelo, novoCodigoDeModelo, EXTENSAO_DO_MODELO, VERSAO_DO_ARQUIVO_DE_MODELO } from "./arquivo-de-modelo";
import { aplicarAjustes } from "./ajustes";
import { conferirModelos, type Arquivo } from "./conferir";
import { conferirModelosDaPessoa, lerPastaDeModelos, modeloDaPessoaPeloCodigo, modeloDoTrabalho } from "./da-pessoa";
import { PECA_DAS_CITACOES, valorEfetivo } from "./herdar";
import { normaDoTrabalho } from "./norma";
import type { ModeloResolvido, ValorNoModelo } from "./tipos";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const estilos = ["abnt.csl", "apa.csl"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", "estilos", nome), "utf8") }));
const resolvidos = conferirModelos(doApud);
const doApudPeloNome = (nome: string) => resolvidos.find((r) => r.resolvido?.identificacao.nome === nome)!.resolvido!;
const abnt = doApudPeloNome("ABNT");
const apa = doApudPeloNome("APA");
/** A revisão de hoje de cada modelo do Apud: sobe a cada parte, e os testes contam a partir dela. */
const REV_ABNT = abnt.identificacao.revisao;
const REV_APA = apa.identificacao.revisao;
const texto = (m: ModeloResolvido, el: string, p: string) => valorEfetivo(m, el, p)?.texto;
const valor = (texto: string, origem = "Normas da Revista X"): ValorNoModelo => ({ valor: { tipo: "texto", valor: texto }, texto, origem, situacao: { tipo: "confirmada" }, de: "x" });
const arquivo = (nome: string, conteudo: string): Arquivo => ({ nome, conteudo });

/** Um modelo em texto, como os da pasta modelos/, com a ficha e as seções dadas. */
const emTexto = (nome: string, ficha: string, secoes = "") =>
  arquivo(`${nome}.txt`, `modelo: ${nome}\n${ficha}\nrevisão: 1\ndata da revisão: 01/12/2026\nnota da revisão: teste\n\n${secoes}`);

describe("a peça trocável das citações (decisão 12)", () => {
  const exemplo = conferirModelos([...doApud, arquivo("exemplo.txt", readFileSync(join(raiz, "modelos", "exemplos", "abnt-com-citacoes-da-apa.txt"), "utf8"))]).find(
    (r) => r.arquivo === "exemplo.txt",
  )!;
  const m = exemplo.resolvido!;

  it("o exemplo da pasta modelos/exemplos confere sem erros", () => {
    expect(exemplo.mensagens).toEqual([]);
    expect(m.cadeia.map((c) => c.nome)).toEqual(["Em branco", "ABNT", "ABNT com citações da APA"]);
    expect(m.identificacao.citacoesDe).toEqual({ nome: "APA", versao: "7", revisao: REV_APA });
  });

  it("as regras de Citações e referências vêm inteiras da APA, com o estilo", () => {
    // O elemento inteiro: as regras que só a ABNT tinha ("o que a norma diz") saem.
    expect([...m.valores.get("citacoes")!]).toEqual([...apa.valores.get("citacoes")!]);
    expect(abnt.valores.get("citacoes")!.size).toBeGreaterThan(apa.valores.get("citacoes")!.size);
    expect(texto(m, "citacoes", "estilo csl")).toBe("apa.csl");
    expect(m.valores.get("citacoes")?.get("estilo csl")?.de).toBe("APA");
  });

  it("a forma da lista vem da APA (o recuo, o espaço, a entrelinha dupla que ela herda do Texto); o título, deste modelo, por cima", () => {
    expect(PECA_DAS_CITACOES.referencias).toEqual(["título", "entrelinha", "espaço entre as referências", "recuo das linhas seguintes"]);
    expect([texto(m, "referencias", "recuo das linhas seguintes"), texto(m, "referencias", "espaço entre as referências"), texto(m, "referencias", "entrelinha")]).toEqual([
      texto(apa, "referencias", "recuo das linhas seguintes"),
      texto(apa, "referencias", "espaço entre as referências"),
      texto(apa, "referencias", "entrelinha"),
    ]);
    expect(texto(m, "referencias", "título")).toBe("Referências");
    expect(m.valores.get("referencias")?.get("título")?.de).toBe("ABNT com citações da APA");
  });

  it("o resto é da ABNT: o texto, os títulos, a citação longa, o alinhamento e a página nova da lista", () => {
    for (const [el, p] of [
      ["texto", "entrelinha"],
      ["texto", "fonte"],
      ["titulos.nivel1", "destaque"],
      ["citacaoLonga", "recuo à esquerda"],
      ["citacaoLonga", "tamanho"],
      ["referencias", "alinhamento"],
      ["referencias", "página nova"],
    ]) {
      expect(texto(m, el, p), `${el} › ${p}`).toBe(texto(abnt, el, p));
    }
  });

  it("a norma do trabalho usa o estilo da APA, com os dados na forma da APA", () => {
    const n = normaDoTrabalho(m, estilos);
    expect(n.csl).toBe(normaDoTrabalho(apa, estilos).csl);
    expect(n.perfil.regras.get("estilo csl")?.texto).toBe("apa.csl");
  });

  it("presa à revisão: a APA numa revisão nova dá um aviso; outra versão, um erro; o modelo que não existe, outro", () => {
    const comRevisao = (r: number) => conferirModelos([...doApud, emTexto("Teste", `herda de: ABNT 2025, revisão ${REV_ABNT}\ncitações de: APA 7, revisão ${r}`)]).find((x) => x.arquivo === "Teste.txt")!;
    expect(comRevisao(REV_APA).mensagens).toEqual([]);
    expect(comRevisao(17).mensagens).toEqual([
      {
        gravidade: "aviso",
        texto: `as citações deste modelo vêm da revisão 17 de APA, que agora está na revisão ${REV_APA}. Confira se as mudanças deste modelo continuam valendo e depois atualize o número em “citações de”.`,
      },
    ]);
    expect(comRevisao(17).resolvido).toBeDefined();
    const outraVersao = conferirModelos([...doApud, emTexto("Teste", `herda de: ABNT 2025, revisão ${REV_ABNT}\ncitações de: APA 6, revisão 25`)]).find((x) => x.arquivo === "Teste.txt")!;
    expect(outraVersao.resolvido).toBeUndefined();
    expect(outraVersao.mensagens[0].texto).toBe("as citações deste modelo vêm de “APA 6”, mas o modelo APA é da versão 7.");
    const semModelo = conferirModelos([...doApud, emTexto("Teste", "herda de: ABNT 2025, revisão 36\ncitações de: Vancouver, revisão 1")]).find((x) => x.arquivo === "Teste.txt")!;
    expect(semModelo.mensagens[0].texto).toBe("não achei o modelo “Vancouver”, de onde vêm as citações.");
  });

  it("uma volta (A tira as citações de B, e B herda de A) é recusada", () => {
    const r = conferirModelos([
      ...doApud,
      emTexto("A", "herda de: ABNT 2025, revisão 36\ncitações de: B, revisão 1"),
      emTexto("B", "herda de: A, revisão 1"),
    ]);
    for (const x of r.filter((y) => y.arquivo === "A.txt" || y.arquivo === "B.txt")) {
      expect(x.resolvido).toBeUndefined();
      expect(x.mensagens.some((mm) => mm.texto.includes("a herança dá uma volta"))).toBe(true);
    }
  });

  it("a ficha confere a escrita da linha", () => {
    const r = conferirModelos([...doApud, emTexto("Teste", `herda de: ABNT 2025, revisão ${REV_ABNT}\ncitações de: APA`)]).find((x) => x.arquivo === "Teste.txt")!;
    expect(r.mensagens[0]).toMatchObject({ gravidade: "erro", texto: expect.stringContaining("“citações de: ABNT 2025, revisão 10”") });
  });
});

describe("os modelos da pessoa (decisão 4), em arquivos .apudmodelo", () => {
  const revista = modeloAPartirDe(apa, "APA – Revista X", { codigo: "m-aaaaaaaaaaaa", data: "01/12/2026", diferencas: new Map([["texto", new Map([["fonte", { ...valor("Arial"), valor: { tipo: "texto", valor: "Arial" } as never }]])]]) });

  it("um modelo novo, feito a partir de outro, fica preso à revisão dele, e o código não é tirado do nome", () => {
    expect(revista.identificacao).toEqual({
      id: "m-aaaaaaaaaaaa",
      nome: "APA – Revista X",
      revisao: 1,
      dataDaRevisao: "01/12/2026",
      notaDaRevisao: `Feito a partir de APA 7 (revisão ${REV_APA}).`,
      herdaDe: { id: "apa", nome: "APA", versao: "7", revisao: REV_APA },
    });
    expect(revista.diferencas.get("texto")?.get("fonte")?.de).toBe("APA – Revista X");
    expect(novoCodigoDeModelo()).toMatch(/^m-[0-9a-f]{12}$/);
    expect(novoCodigoDeModelo()).not.toBe(novoCodigoDeModelo());
    expect(EXTENSAO_DO_MODELO).toBe(".apudmodelo");
  });

  it("vai para o arquivo e volta igual", () => {
    const escrito = escreverArquivoDeModelo(revista);
    expect(JSON.parse(escrito)).toMatchObject({ formato: "apud-modelo", versao: 31, modelo: { id: "m-aaaaaaaaaaaa", herdaDe: { id: "apa" } } });
    // Os valores não dizem de que modelo vêm: são todos deste (o nome pode mudar).
    expect(JSON.parse(escrito).modelo.valores.texto.fonte).toEqual({ valor: "Arial", origem: "Normas da Revista X" });
    expect(lerArquivoDeModelo(escrito)).toEqual({ ok: true, modelo: revista, deCima: [] });
  });

  it("em vários níveis (APA › revista › cópia da pessoa), cada um pelo código", () => {
    const daRevista = conferirModelosDaPessoa(doApud, [arquivo("Revista X.apudmodelo", escreverArquivoDeModelo(revista))])[0].resolvido!;
    const copia = modeloAPartirDe(daRevista, "Minha cópia", { codigo: "m-bbbbbbbbbbbb", data: "01/12/2026" });
    const lidos = conferirModelosDaPessoa(doApud, [arquivo("Minha cópia.apudmodelo", escreverArquivoDeModelo(copia)), arquivo("Revista X.apudmodelo", escreverArquivoDeModelo(revista))]);
    expect(lidos.map((l) => l.mensagens)).toEqual([[], []]);
    const m = lidos[0].resolvido!;
    expect(m.cadeia.map((c) => c.nome)).toEqual(["Em branco", "APA", "APA – Revista X", "Minha cópia"]);
    expect(texto(m, "texto", "fonte")).toBe("Arial");
    expect(valorEfetivo(m, "texto", "fonte")?.de).toBe("APA – Revista X");
    expect(texto(m, "texto", "entrelinha")).toBe(texto(apa, "texto", "entrelinha"));
    expect(modeloDaPessoaPeloCodigo(lidos, "m-aaaaaaaaaaaa")?.arquivo).toBe("Revista X.apudmodelo");

    // Renomeado, o modelo de cima continua achado pelo código; numa revisão nova, a cópia avisa.
    const renomeado = novaRevisao(renomearModelo(revista, "Revista X (2027)"), "fonte nova", "02/12/2026");
    const depois = conferirModelosDaPessoa(doApud, [arquivo("a.apudmodelo", escreverArquivoDeModelo(copia)), arquivo("b.apudmodelo", escreverArquivoDeModelo(renomeado))]);
    expect(depois[0].resolvido?.cadeia.map((c) => c.nome)).toEqual(["Em branco", "APA", "Revista X (2027)", "Minha cópia"]);
    expect(depois[0].mensagens).toEqual([{ gravidade: "aviso", texto: "este modelo foi feito sobre a revisão 1 de Revista X (2027), que agora está na revisão 2." }]);
    expect(valorEfetivo(depois[0].resolvido!, "texto", "fonte")?.de).toBe("Revista X (2027)");
  });

  it("com a peça trocável: a forma da APA com as citações da ABNT", () => {
    const m = comCitacoesDe(revista, abnt);
    const r = conferirModelosDaPessoa(doApud, [arquivo("x.apudmodelo", escreverArquivoDeModelo(m))])[0];
    expect(r.mensagens).toEqual([]);
    expect(r.resolvido!.identificacao.citacoesDe).toEqual({ id: "abnt", nome: "ABNT", versao: "2025", revisao: REV_ABNT });
    expect(texto(r.resolvido!, "citacoes", "estilo csl")).toBe("abnt.csl");
    expect(texto(r.resolvido!, "texto", "entrelinha")).toBe(texto(apa, "texto", "entrelinha"));
    expect(comCitacoesDe(m, undefined).identificacao).not.toHaveProperty("citacoesDe");
  });

  it("recusa, explicando: o nome de um modelo do Apud, o código repetido, o modelo de cima que não existe", () => {
    const comNome = (nome: string, codigo: string) => escreverArquivoDeModelo({ ...revista, identificacao: { ...revista.identificacao, nome, id: codigo } });
    const r = conferirModelosDaPessoa(doApud, [arquivo("1.apudmodelo", comNome("APA", "m-111111111111")), arquivo("2.apudmodelo", comNome("Revista", "m-aaaaaaaaaaaa")), arquivo("3.apudmodelo", comNome("Outra", "m-aaaaaaaaaaaa"))]);
    expect(r[0].mensagens[0].texto).toBe("já existe um modelo chamado “APA”. Dê outro nome a este.");
    expect(r[1].mensagens).toEqual([]);
    expect(r[2].mensagens[0].texto).toBe("o código m-aaaaaaaaaaaa já é de outro modelo (2.apudmodelo). Este arquivo parece uma cópia dele.");
    const orfao = modeloAPartirDe({ ...apa, identificacao: { ...apa.identificacao, id: "m-cccccccccccc", nome: "Apagado" } }, "Órfão", { codigo: "m-dddddddddddd" });
    expect(conferirModelosDaPessoa(doApud, [arquivo("o.apudmodelo", escreverArquivoDeModelo(orfao))])[0].mensagens[0].texto).toBe("não achei o modelo “Apagado”, de quem este herda.");
  });

  it("recusa, explicando, o arquivo estragado ou de um Apud mais novo, sem mexer nele", () => {
    const bom = JSON.parse(escreverArquivoDeModelo(revista));
    const ler = (mudar: (j: any) => void) => {
      const j = structuredClone(bom);
      mudar(j);
      return lerArquivoDeModelo(JSON.stringify(j));
    };
    expect(lerArquivoDeModelo("{ quebrado")).toEqual({ ok: false, erro: "o arquivo do modelo está estragado (o texto está incompleto ou foi alterado)" });
    expect(ler((j) => (j.formato = "apud"))).toEqual({ ok: false, erro: "o arquivo não é um modelo do Apud Editor" });
    expect(ler((j) => (j.versao = VERSAO_DO_ARQUIVO_DE_MODELO + 1))).toEqual({ ok: false, erro: "este modelo foi feito numa versão mais nova do Apud Editor. Atualize o programa para usá-lo" });
    // A versão 1 (4a-2, antes dos estilos importados) abre como está.
    expect(ler((j) => (j.versao = 1)).ok).toBe(true);
    expect(ler((j) => (j.modelo.id = "apa"))).toEqual({ ok: false, erro: "o código do modelo (apa) está estragado" });
    expect(ler((j) => delete j.modelo.herdaDe)).toEqual({ ok: false, erro: "o modelo não diz de qual modelo ele vem" });
    expect(ler((j) => (j.modelo.dataDaRevisao = "31/02/2026"))).toEqual({ ok: false, erro: "a data da revisão do modelo precisa estar no formato dia/mês/ano" });
    expect(ler((j) => (j.modelo.valores.texto.tamanho = { valor: "99 pt", origem: "x" }))).toMatchObject({ ok: false, erro: expect.stringContaining("o valor de “tamanho” em “texto” está estragado") });
    expect(ler((j) => (j.modelo.valores.inexistente = {}))).toEqual({ ok: false, erro: "o modelo está estragado: o elemento “inexistente” não existe nesta versão do programa" });
    expect(ler((j) => (j.modelo.valores.citacoes = { "estilo csl": { valor: "apa.csl", origem: "x", situacao: "desligada" } }))).toEqual({
      ok: false,
      erro: "o modelo está estragado: “estilo csl” tem efeito nas citações e não pode ficar desligada",
    });
    expect(ler((j) => (j.modelo.valores.texto.fonte = { valor: "Arial", origem: "x", situacao: { escolha: ["Times New Roman", "Calibri"] } }))).toEqual({
      ok: false,
      erro: "o modelo está estragado: o valor “Arial” de “fonte” em “Texto” não está entre as opções da escolha",
    });
  });

  it("lê a pasta: os arquivos que abrem e os que não abrem, com o motivo", async () => {
    const pasta = {
      listar: async () => [
        { arquivo: "a.apudmodelo", modificado: 2, conteudo: "{}" },
        { arquivo: "b.apudmodelo", modificado: 1, erro: "o arquivo não é texto válido" },
      ],
    };
    expect(await lerPastaDeModelos(pasta)).toEqual({ arquivos: [{ nome: "a.apudmodelo", conteudo: "{}" }], ilegiveis: [{ arquivo: "b.apudmodelo", erro: "o arquivo não é texto válido" }] });
  });
});

describe("“Salvar como modelo” por dentro: as escolhas do trabalho viram um modelo da pessoa", () => {
  const ajustes = { "Texto › fonte": "Arial", "estilo, prenomes": "por extenso" };

  it("o modelo novo dá o mesmo que o trabalho com as escolhas", () => {
    const { modelo, mensagens } = modeloDoTrabalho(abnt, ajustes, "Meu TCC", { codigo: "m-eeeeeeeeeeee", data: "01/12/2026" });
    expect(mensagens).toEqual([]);
    const lido = conferirModelosDaPessoa(doApud, [arquivo("m.apudmodelo", escreverArquivoDeModelo(modelo!))])[0].resolvido!;
    const comAjustes = aplicarAjustes(abnt, ajustes).modelo!;
    for (const [el, p] of [
      ["texto", "fonte"],
      ["citacoes", "estilo, prenomes"],
    ]) {
      expect(texto(lido, el, p)).toBe(texto(comAjustes, el, p));
      expect(valorEfetivo(lido, el, p)?.de).toBe("Meu TCC");
    }
  });

  it("uma escolha que não vale volta como erro, e as outras vão para o modelo (R27o-4)", () => {
    const r = modeloDoTrabalho(abnt, { "Texto › tamanho": "99 pt", "Texto › fonte": "Arial" }, "X");
    expect([...r.modelo!.diferencas].map(([el, ps]) => [el, [...ps].map(([p, v]) => [p, v.texto])])).toEqual([["texto", [["fonte", "Arial"]]]]);
    expect(r.mensagens[0]).toMatchObject({ gravidade: "erro" });
  });
});

describe("o trabalho feito com um modelo da pessoa (o .apud na versão 21)", () => {
  it("guarda o código do modelo e de onde vêm as citações, e abre igual", () => {
    const m = comCitacoesDe(modeloAPartirDe(abnt, "Revista Y", { codigo: "m-ffffffffffff", data: "01/12/2026" }), apa);
    const resolvido = conferirModelosDaPessoa(doApud, [arquivo("y.apudmodelo", escreverArquivoDeModelo(m))])[0].resolvido!;
    const trabalho: Trabalho = { nome: "Artigo", modelo: resolvido, ajustes: {}, criadoEm: "", modificadoEm: "", documento: documentoVazio() };
    const escrito = escreverArquivo(trabalho);
    const json = JSON.parse(escrito);
    expect(json.versao).toBe(73);
    expect(json.modelo).toMatchObject({ id: "m-ffffffffffff", herdaDe: { id: "abnt", nome: "ABNT", versao: "2025", revisao: REV_ABNT }, citacoesDe: { id: "apa", nome: "APA", versao: "7", revisao: REV_APA } });
    const lido = lerArquivo(escrito, (nome) => (nome === "Em branco" ? doApudPeloNome("Em branco") : undefined));
    if (!lido.ok) throw new Error(lido.erro);
    // A cópia não guarda de que linha do .txt veio cada valor: lida e gravada de novo, sai igual.
    expect(escreverArquivo(lido.trabalho)).toBe(escrito);
    expect(lido.trabalho.modelo.identificacao).toEqual(resolvido.identificacao);
    expect(lido.trabalho.modelo.cadeia.map((c) => c.id)).toEqual(["em-branco", "abnt", "m-ffffffffffff"]);
  });

  it("a norma de um trabalho com um modelo da pessoa monta igual à de um trabalho com o modelo em texto", () => {
    const n = carregarNorma("abnt-com-citacoes-da-apa.txt");
    expect(n.perfil.regras.get("estilo csl")?.texto).toBe("apa.csl");
  });
});
