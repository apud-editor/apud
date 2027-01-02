// Parte 4a-4: "o modelo mudou" por dentro. A cópia do modelo de um trabalho
// contra o modelo de agora: a diferença, valor a valor, aplicar só o que a
// pessoa aceitar e lembrar o que ela recusou (.apud versão 23).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { modeloComEstiloDoZotero } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { PROPRIEDADES_NOVAS_DA_R27O_7 } from "./arquivo";
import { escreverArquivoDeModelo, modeloAPartirDe, renomearModelo } from "./arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "./conferir";
import { conferirModelosDaPessoa, modeloDoTrabalho } from "./da-pessoa";
import { propriedade } from "./elementos";
import { valorEfetivo } from "./herdar";
import { aplicarMudancas, impressaoDigital, modeloAtualDaCopia, oQueMudou, oQueMudouNoTrabalho, trabalhoComModeloNovo, type MudancaNoValor } from "./mudou";
import { normaDoTrabalho, trocarOModelo } from "./norma";
import type { ModeloResolvido, ValorNoModelo } from "./tipos";

const raiz = join(import.meta.dirname, "..", "..");
const lerModelo = (nome: string) => readFileSync(join(raiz, "modelos", nome), "utf8");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: lerModelo(nome) }));
const estilosDoApud = ["abnt.csl", "apa.csl"].map((nome) => ({ nome, conteudo: lerModelo(join("estilos", nome)) }));
const resolvido = (arquivos: Arquivo[], nome: string) => {
  const r = conferirModelos(arquivos).find((x) => x.resolvido?.identificacao.nome === nome);
  if (!r?.resolvido) throw new Error(`o modelo ${nome} não confere`);
  return r.resolvido;
};
const abnt = resolvido(doApud, "ABNT");
const apa = resolvido(doApud, "APA");
/** A revisão de hoje de cada modelo que vem no Apud: sobe a cada parte, e os testes contam a partir dela. */
const REV_ABNT = abnt.identificacao.revisao;
const REV_APA = apa.identificacao.revisao;
const texto = (m: ModeloResolvido, el: string, p: string) => valorEfetivo(m, el, p)?.texto;

/** Os modelos que vêm no Apud, com um deles numa revisão nova: as linhas trocadas e a revisão +1 (ou +`mais`). */
function comRevisaoNova(arquivo: string, trocas: Array<[de: string | RegExp, para: string]>, mais = 1): Arquivo[] {
  return doApud.map((a) => {
    if (a.nome !== arquivo) return a;
    let conteudo = a.conteudo.replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) + mais}`);
    for (const [de, para] of trocas) {
      const antes = conteudo;
      conteudo = conteudo.replace(de, para);
      if (conteudo === antes) throw new Error(`a troca de “${de}” não achou a linha em ${arquivo}`);
    }
    return { nome: a.nome, conteudo };
  });
}

/** A linha da página nova da lista de referências, na ABNT. */
const PAGINA_NOVA_DA_LISTA = /^página nova: menos em artigo( +\| NBR 14724:2024, que não fixa a página nova \(como)/m;

/** A ABNT na revisão seguinte à de hoje: o recuo do texto e a página nova da lista mudam; a errata (só anotação) também. */
const abnt23 = comRevisaoNova("abnt.txt", [
  [/^recuo da primeira linha: 1,25 cm( +\|)/m, "recuo da primeira linha: 1,5 cm$1"],
  [PAGINA_NOVA_DA_LISTA, "página nova: sim$1"],
  [/^(errata: opcional +\| )([^\n|]+)/m, "$1NBR 14724:2024, conferida de novo "],
]);
const abntNova = resolvido(abnt23, "ABNT");

const chaves = (m: { perguntar: Array<{ chave: string }> } | undefined) => m?.perguntar.map((x) => x.chave);
const doValor = (m: { perguntar: Array<{ chave: string }> } | undefined, chave: string) => m?.perguntar.find((x) => x.chave === chave) as MudancaNoValor | undefined;

function trabalho(modelo: ModeloResolvido, ajustes: Record<string, string> = {}): Trabalho {
  return { nome: "Teste", modelo, ajustes: Object.keys(ajustes).length ? { [modelo.identificacao.nome]: ajustes } : {}, criadoEm: "", modificadoEm: "", documento: documentoVazio() };
}

/** Grava e lê de novo o trabalho, como o Apud faz ao salvar e abrir. */
function salvarEAbrir(t: Trabalho): Trabalho {
  const lido = lerArquivo(escreverArquivo(t), (nome) => ({ ABNT: abnt, APA: apa })[nome]);
  if (!lido.ok) throw new Error(lido.erro);
  return lido.trabalho;
}

describe("o que mudou: a cópia do trabalho contra o modelo de agora", () => {
  it("o mesmo modelo: nada mudou", () => {
    expect(oQueMudou(abnt, abnt)).toBeUndefined();
    expect(oQueMudou(salvarEAbrir(trabalho(abnt)).modelo, abnt)).toBeUndefined();
  });

  it("uma revisão nova da ABNT: cada valor que muda o PDF, com o antes e o depois, quem mudou e a revisão de cada modelo", () => {
    const m = oQueMudou(abnt, abntNova)!;
    expect(chaves(m)).toEqual(["texto › recuo da primeira linha", "referencias › página nova"]);
    const recuo = doValor(m, "texto › recuo da primeira linha")!;
    expect([recuo.antes?.texto, recuo.depois?.texto, recuo.quem]).toEqual(["1,25 cm", "1,5 cm", "ABNT"]);
    expect(recuo.depois?.situacao).toEqual({ tipo: "ajustavel" });
    expect(m.cadeia).toEqual([
      { id: "em-branco", nome: "Em branco", antes: 37, agora: 37 },
      { id: "abnt", nome: "ABNT", antes: REV_ABNT, agora: REV_ABNT + 1, nota: abntNova.identificacao.notaDaRevisao },
    ]);
    // A errata é uma anotação da norma: entra sozinha.
    expect(m.sozinhas).toBeGreaterThanOrEqual(1);
  });

  it("uma mudança no Texto aparece uma vez só, e não em cada elemento que herda dele", () => {
    const arquivos = comRevisaoNova("abnt.txt", [[/^fonte: Times New Roman( +\|)/m, "fonte: Arial$1"]]);
    const m = oQueMudou(abnt, resolvido(arquivos, "ABNT"))!;
    expect(chaves(m)).toEqual(["texto › fonte"]);
  });

  it("o valor herdado aparece como antes, com o elemento de onde vinha", () => {
    // A APA passou a escrever o destaque do cabeçalho; antes, ele vinha do Texto.
    const semDestaque: ModeloResolvido = { ...apa, valores: new Map([...apa.valores].map(([el, p]) => [el, new Map([...p].filter(([n]) => !(el === "pagina.cabecalho" && n === "destaque")))])) };
    const m = oQueMudou(semDestaque, apa)!;
    const destaque = doValor(m, "pagina.cabecalho › destaque")!;
    expect(destaque.antes?.herdadoDe).toBe("texto");
    expect(destaque.depois?.texto).toBe(texto(apa, "pagina.cabecalho", "destaque"));
  });

  it("o que não muda o PDF entra sozinho: a fonte da regra, o comentário, as anotações da norma", () => {
    const arquivos = comRevisaoNova("abnt.txt", [[/^(errata: opcional +\| )([^\n|]+)/m, "$1outra fonte "]]);
    const nova = resolvido(arquivos, "ABNT");
    const m = oQueMudou(abnt, nova)!;
    expect(m.perguntar).toEqual([]);
    expect(m.sozinhas).toBe(1);
    const aplicado = aplicarMudancas(abnt, nova, []);
    expect(aplicado.identificacao.revisao).toBe(REV_ABNT + 1);
    expect(valorEfetivo(aplicado, "abertura.errata", "errata")?.origem).toMatch(/^outra fonte/);
    expect(aplicado.recusadas).toBeUndefined();
  });

  it("uma revisão nova sem nenhuma diferença: só a ficha muda, sem pergunta", () => {
    const nova = resolvido(comRevisaoNova("abnt.txt", []), "ABNT");
    const m = oQueMudou(abnt, nova)!;
    expect(m.perguntar).toEqual([]);
    expect(m.sozinhas).toBe(0);
    expect(aplicarMudancas(abnt, nova, []).cadeia.map((c) => c.revisao)).toEqual([37, REV_ABNT + 1]);
  });
});

describe("aplicar só o que a pessoa aceitar e lembrar o que ela recusou", () => {
  it("aceita uma, recusa a outra: o PDF muda só na aceita; a recusada fica guardada no trabalho", () => {
    const novo = aplicarMudancas(abnt, abntNova, ["texto › recuo da primeira linha"]);
    expect(texto(novo, "texto", "recuo da primeira linha")).toBe("1,5 cm");
    expect(texto(novo, "referencias", "página nova")).toBe("menos em artigo");
    expect(novo.cadeia.map((c) => c.revisao)).toEqual([37, REV_ABNT + 1]);
    expect(novo.recusadas).toEqual([{ elemento: "referencias", propriedade: "página nova", valor: "sim", situacao: { tipo: "ajustavel" } }]);
  });

  it("salvo e aberto de novo (.apud versão 23), não pergunta mais", () => {
    const t = salvarEAbrir({ ...trabalho(abnt), modelo: aplicarMudancas(abnt, abntNova, ["texto › recuo da primeira linha"]) });
    expect(VERSAO_DO_ARQUIVO).toBeGreaterThanOrEqual(23);
    expect(t.modelo.recusadas).toHaveLength(1);
    expect(oQueMudou(t.modelo, abntNova)).toBeUndefined();
  });

  it("numa revisão seguinte, pergunta de novo só se o modelo mudar o valor recusado outra vez", () => {
    const depois = aplicarMudancas(abnt, abntNova, ["texto › recuo da primeira linha"]);
    // A revisão 39 muda a entrelinha; a página nova continua "sim" (já recusada).
    const r23 = resolvido(
      comRevisaoNova(
        "abnt.txt",
        [
          [/^recuo da primeira linha: 1,25 cm( +\|)/m, "recuo da primeira linha: 1,5 cm$1"],
          [PAGINA_NOVA_DA_LISTA, "página nova: sim$1"],
          [/^(== Texto ==[\s\S]*?)^entrelinha: 1,5( +\|)/m, "$1entrelinha: 2$2"],
        ],
        2,
      ),
      "ABNT",
    );
    expect(r23.identificacao.revisao).toBe(REV_ABNT + 2);
    const m = oQueMudou(depois, r23)!;
    expect(chaves(m)).toEqual(["texto › entrelinha"]);
    expect(m.jaRecusadas).toBe(1);
    const aplicado = aplicarMudancas(depois, r23, ["texto › entrelinha"]);
    expect(texto(aplicado, "referencias", "página nova")).toBe("menos em artigo");
    expect(aplicado.recusadas).toEqual(depois.recusadas);
    // A revisão 40 muda a página nova de novo: aí pergunta.
    const r24 = resolvido(
      comRevisaoNova("abnt.txt", [[PAGINA_NOVA_DA_LISTA, "página nova: não$1"]], 3),
      "ABNT",
    );
    expect(chaves(oQueMudou(aplicado, r24))).toContain("referencias › página nova");
  });

  it("recusar tudo deixa o PDF como estava e a ficha na revisão nova", () => {
    const novo = aplicarMudancas(abnt, abntNova, []);
    for (const [el, p] of [
      ["texto", "recuo da primeira linha"],
      ["referencias", "página nova"],
    ])
      expect(texto(novo, el, p)).toBe(texto(abnt, el, p));
    expect(novo.identificacao.revisao).toBe(REV_ABNT + 1);
    expect(novo.recusadas).toHaveLength(2);
  });

  it("o modelo que tirou um valor: recusar mantém o da cópia; aceitar passa a herdar", () => {
    // A APA deixa de escrever o destaque do cabeçalho (ele passa a vir do Texto).
    const semDestaque: ModeloResolvido = { ...apa, identificacao: { ...apa.identificacao, revisao: 33 }, valores: new Map([...apa.valores].map(([el, p]) => [el, new Map([...p].filter(([n]) => !(el === "pagina.cabecalho" && n === "destaque")))])) };
    const m = oQueMudou(apa, semDestaque)!;
    const destaque = doValor(m, "pagina.cabecalho › destaque")!;
    expect(destaque.depois?.herdadoDe).toBe("texto");
    expect(texto(aplicarMudancas(apa, semDestaque, []), "pagina.cabecalho", "destaque")).toBe(texto(apa, "pagina.cabecalho", "destaque"));
    expect(aplicarMudancas(apa, semDestaque, [destaque.chave]).valores.get("pagina.cabecalho")?.has("destaque")).toBe(false);
  });
});

describe("os atalhos e as escolhas do trabalho", () => {
  // A APA numa revisão nova, com outras margens.
  const LADOS = ["margem superior", "margem inferior", "margem esquerda", "margem direita"];
  const outrasMargens = resolvido(comRevisaoNova("apa.txt", [[/^margens: 2,54 cm( +\|)/m, "margens: 3 cm$1"]]), "APA");

  it("um atalho que muda vira um valor por propriedade, com o nome do atalho para a tela juntar", () => {
    const m = oQueMudou(apa, outrasMargens)!;
    expect([...chaves(m)!].sort()).toEqual(LADOS.map((l) => `pagina › ${l}`).sort());
    expect(m.perguntar.map((x) => (x as MudancaNoValor).atalho)).toEqual(LADOS.map(() => "margens"));
  });

  it("aceitando todos, o atalho continua; recusando um, ele sai e cada valor fica escrito", () => {
    const todas = LADOS.map((l) => `pagina › ${l}`);
    expect(aplicarMudancas(apa, outrasMargens, todas).atalhos.get("pagina")?.get("margens")?.texto).toBe("3 cm");
    const metade = aplicarMudancas(apa, outrasMargens, todas.slice(1));
    expect(LADOS.map((l) => texto(metade, "pagina", l))).toEqual(["2,54 cm", "3 cm", "3 cm", "3 cm"]);
    expect(metade.atalhos.get("pagina")?.has("margens")).toBeFalsy();
    expect(aplicarMudancas(apa, outrasMargens, []).atalhos.get("pagina")?.get("margens")?.texto).toBe("2,54 cm");
  });

  it("a letra e o tamanho da APA são duas mudanças: aceitar uma não leva a outra (R22b)", () => {
    const nova = resolvido(comRevisaoNova("apa.txt", [[/^fonte: Times New Roman( +\|)/m, "fonte: Arial$1"], [/^tamanho: 12 pt( +\|)/m, "tamanho: 11 pt$1"]]), "APA");
    const m = oQueMudou(apa, nova)!;
    expect(chaves(m)).toEqual(["texto › fonte", "texto › tamanho"]);
    expect(m.perguntar.map((x) => (x as MudancaNoValor).atalho)).toEqual([undefined, undefined]);
    const metade = aplicarMudancas(apa, nova, ["texto › fonte"]);
    expect([texto(metade, "texto", "fonte"), texto(metade, "texto", "tamanho")]).toEqual(["Arial", "12 pt"]);
  });

  it("a escolha do trabalho num valor que mudou vem junto (ela continua valendo por cima)", () => {
    const m = oQueMudouNoTrabalho(trabalho(abnt, { "Texto › recuo da primeira linha": "2 cm" }), abntNova)!;
    expect(doValor(m, "texto › recuo da primeira linha")?.escolhaDoTrabalho).toBe("2 cm");
    expect(doValor(m, "referencias › página nova")?.escolhaDoTrabalho).toBeUndefined();
  });

  it("só a situação mudou: entra sozinha, a não ser que o trabalho tenha uma escolha ali", () => {
    const fixo = resolvido(comRevisaoNova("abnt.txt", [[/^(fonte: Times New Roman +\| NBR 14724:2024, que não fixa a fonte \(UFV 2026\)) \| ajustável/m, "$1"]]), "ABNT");
    expect(oQueMudou(abnt, fixo)!.perguntar).toEqual([]);
    const comEscolha = oQueMudouNoTrabalho(trabalho(abnt, { "Texto › fonte": "Arial" }), fixo)!;
    expect(chaves(comEscolha)).toEqual(["texto › fonte"]);
    expect(doValor(comEscolha, "texto › fonte")?.depois?.situacao).toEqual({ tipo: "confirmada" });
  });

  it("uma escolha que o modelo novo não aceita mais sai do trabalho, e a tela fica sabendo", () => {
    // "estilo, prenomes" deixa de ser uma escolha na ABNT.
    const fixa = resolvido(comRevisaoNova("abnt.txt", [[/^(estilo, prenomes: [^|]+\|[^|\n]+)\|[^\n]*$/m, "$1"]]), "ABNT");
    const t = trabalho(abnt, { "estilo, prenomes": "iniciais", "Texto › fonte": "Arial" });
    const m = oQueMudouNoTrabalho(t, fixa)!;
    expect(chaves(m)).toEqual(["citacoes › estilo, prenomes"]);
    const { trabalho: novo, escolhasQueSairam } = trabalhoComModeloNovo(t, fixa, chaves(m)!);
    expect(escolhasQueSairam).toEqual(["estilo, prenomes"]);
    expect(novo.ajustes).toEqual({ ABNT: { "Texto › fonte": "Arial" } });
    expect(normaDoTrabalho(novo.modelo, estilosDoApud, novo.ajustes.ABNT).problemas).toEqual([]);
  });
});

describe("modelos em vários níveis e a peça das citações", () => {
  /** A revista (da pessoa) feita a partir da APA, e a cópia da pessoa feita a partir da revista. */
  const lido = propriedade("texto", "recuo da primeira linha")!.tipo.ler("1 cm", "recuo da primeira linha");
  if (!lido.ok) throw new Error(lido.erro);
  const recuo: ValorNoModelo = { valor: lido.valor, texto: lido.texto, origem: "Normas da Revista X", situacao: { tipo: "confirmada" }, de: "Revista X" };
  const fonteDaRevista = new Map([["texto", new Map([["recuo da primeira linha", recuo]])]]);
  const revista = modeloAPartirDe(apa, "Revista X", { codigo: "m-aaaaaaaaaaaa", data: "01/12/2026" });
  const revistaComValor = { ...revista, diferencas: fonteDaRevista };
  const pastaCom = (doApudAgora: Arquivo[], ...modelos: Array<typeof revista>) => conferirModelosDaPessoa(doApudAgora, modelos.map((m) => ({ nome: `${m.identificacao.nome}.apudmodelo`, conteudo: escreverArquivoDeModelo(m) })));
  const primeira = pastaCom(doApud, revistaComValor);
  const daRevista = primeira[0].resolvido!;
  const copiaDaPessoa = modeloAPartirDe(daRevista, "Minha cópia", { codigo: "m-bbbbbbbbbbbb", data: "01/12/2026" });

  it("a revisão nova da APA, dois níveis acima: a cópia do trabalho mostra a mudança, com quem a fez", () => {
    const antes = pastaCom(doApud, revistaComValor, copiaDaPessoa).find((m) => m.modelo?.identificacao.id === "m-bbbbbbbbbbbb")!.resolvido!;
    const apa19 = comRevisaoNova("apa.txt", [[/^(== Texto ==[\s\S]*?)^entrelinha: duplo( +\|)/m, "$1entrelinha: 1,5$2"]]);
    const pasta = pastaCom(apa19, revistaComValor, copiaDaPessoa);
    const agora = modeloAtualDaCopia(antes, () => undefined, pasta)!;
    expect(agora.cadeia.map((c) => c.nome)).toEqual(["Em branco", "APA", "Revista X", "Minha cópia"]);
    const m = oQueMudou(antes, agora)!;
    expect(chaves(m)).toEqual(["texto › entrelinha"]);
    expect(doValor(m, "texto › entrelinha")?.quem).toBe("APA");
    expect(m.cadeia.map((c) => [c.nome, c.antes, c.agora])).toEqual([
      ["Em branco", 37, 37],
      ["APA", REV_APA, REV_APA + 1],
      ["Revista X", 1, 1],
      ["Minha cópia", 1, 1],
    ]);
    // O valor da revista continua por cima.
    expect(texto(aplicarMudancas(antes, agora, chaves(m)!), "texto", "recuo da primeira linha")).toBe("1 cm");
  });

  it("a peça das citações: uma revisão nova da APA muda as citações de um modelo da ABNT com as citações da APA", () => {
    const exemplo = { nome: "exemplo.txt", conteudo: readFileSync(join(raiz, "modelos", "exemplos", "abnt-com-citacoes-da-apa.txt"), "utf8") };
    const antes = resolvido([...doApud, exemplo], "ABNT com citações da APA");
    const apa19 = comRevisaoNova("apa.txt", [[/^(citação narrativa, antes do último autor: )e( +\|)/m, "$1&$2"]]);
    const agora = resolvido([...apa19, exemplo], "ABNT com citações da APA");
    const m = oQueMudou(antes, agora)!;
    expect(chaves(m)).toEqual(["citacoes › citação narrativa, antes do último autor"]);
    expect(doValor(m, "citacoes › citação narrativa, antes do último autor")?.quem).toBe("APA");
    // A cadeia do modelo não muda (a peça não está nela): a lista de mudanças diz de onde veio.
    expect(m.cadeia.map((c) => c.antes === c.agora)).toEqual([true, true, true]);
  });

  it("um modelo da pessoa renomeado: nada a perguntar, e as escolhas do trabalho vão para o nome novo", () => {
    const antes = daRevista;
    const renomeado = pastaCom(doApud, renomearModelo(revistaComValor, "Revista X (2027)"))[0].resolvido!;
    const t = trabalho(antes, { "estilo, prenomes": "por extenso" });
    const m = oQueMudouNoTrabalho(t, renomeado)!;
    expect(m.perguntar).toEqual([]);
    expect(m.cadeia.at(-1)).toEqual({ id: "m-aaaaaaaaaaaa", nome: "Revista X (2027)", nomeAntes: "Revista X", antes: 1, agora: 1 });
    const { trabalho: novo } = trabalhoComModeloNovo(t, renomeado, []);
    expect(novo.ajustes).toEqual({ "Revista X (2027)": { "estilo, prenomes": "por extenso" } });
    expect(novo.modelo.identificacao.nome).toBe("Revista X (2027)");
  });
});

describe("o estilo importado que mudou", () => {
  const { arquivo, modelo: antes } = modeloComEstiloDoZotero("apa.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
  const json = JSON.parse(arquivo);
  json.modelo.revisao = 2;
  json.modelo.estilos[0].conteudo = json.modelo.estilos[0].conteudo.replace(/<updated>[^<]*<\/updated>/, "<updated>2027-01-01T00:00:00+00:00</updated>");
  const agora = conferirModelosDaPessoa(doApud, [{ nome: "Revista de teste.apudmodelo", conteudo: JSON.stringify(json) }])[0].resolvido!;

  it("o arquivo do estilo mudou: uma mudança só, com o nome do estilo", () => {
    const m = oQueMudou(antes, agora)!;
    expect(m.perguntar).toEqual([
      { tipo: "estilo", chave: "estilo › revista-brasileira-de-ciencias-do-esporte.csl", nome: "revista-brasileira-de-ciencias-do-esporte.csl", antes: expect.any(String), depois: expect.any(String), quem: "Revista de teste" },
    ]);
  });

  it("recusado, o trabalho fica com o estilo de antes e guarda só a impressão digital do novo", () => {
    const novo = aplicarMudancas(antes, agora, []);
    expect(novo.estilos?.map((e) => e.conteudo)).toEqual(antes.estilos?.map((e) => e.conteudo));
    expect(novo.recusadas).toEqual([{ estilo: "revista-brasileira-de-ciencias-do-esporte.csl", impressao: impressaoDigital(json.modelo.estilos[0].conteudo) }]);
    const aberto = salvarEAbrir({ ...trabalho(novo) });
    expect(oQueMudou(aberto.modelo, agora)).toBeUndefined();
  });

  it("aceito, o trabalho passa a levar o estilo novo (com o pai)", () => {
    const novo = aplicarMudancas(antes, agora, ["estilo › revista-brasileira-de-ciencias-do-esporte.csl"]);
    expect(novo.estilos?.map((e) => e.conteudo)).toEqual(agora.estilos?.map((e) => e.conteudo));
    expect(novo.estilos).toHaveLength(2);
  });
});

describe("“Salvar como modelo” com mudanças recusadas (R17e)", () => {
  const lerNovo = (arquivos: Arquivo[], m: Parameters<typeof escreverArquivoDeModelo>[0]) => {
    const r = conferirModelosDaPessoa(arquivos, [{ nome: "n.apudmodelo", conteudo: escreverArquivoDeModelo(m) }])[0];
    expect(r.mensagens.filter((x) => x.gravidade === "erro")).toEqual([]);
    return r.resolvido!;
  };

  it("o que a pessoa recusou não volta: o modelo novo dá o que o trabalho mostra, e as escolhas valem por cima", () => {
    const copia = aplicarMudancas(abnt, abntNova, []);
    expect(copia.recusadas?.length).toBeGreaterThan(0);
    const novo = lerNovo(abnt23, modeloDoTrabalho(copia, {}, "Meu").modelo!);
    for (const r of copia.recusadas!) if ("elemento" in r) expect([r.elemento, r.propriedade, texto(novo, r.elemento, r.propriedade)]).toEqual([r.elemento, r.propriedade, texto(copia, r.elemento, r.propriedade)]);
    expect(texto(novo, "paragrafo", "recuo da primeira linha")).toBe("1,25 cm");
    const comEscolha = lerNovo(abnt23, modeloDoTrabalho(copia, { "Parágrafo › recuo da primeira linha": "2 cm" }, "Meu").modelo!);
    expect(texto(comEscolha, "paragrafo", "recuo da primeira linha")).toBe("2 cm");
  });

  it("o estilo e a logo recusados também não voltam", () => {
    const { arquivo, modelo: antes } = modeloComEstiloDoZotero("apa.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
    const json = JSON.parse(arquivo);
    json.modelo.revisao = 2;
    json.modelo.estilos[0].conteudo = json.modelo.estilos[0].conteudo.replace(/<updated>[^<]*<\/updated>/, "<updated>2027-01-01T00:00:00+00:00</updated>");
    const revista = { nome: "Revista de teste.apudmodelo", conteudo: JSON.stringify(json) };
    const agora = conferirModelosDaPessoa(doApud, [revista])[0].resolvido!;
    const copia = aplicarMudancas(antes, agora, []);
    const m = modeloDoTrabalho(copia, {}, "Meu").modelo!;
    const novo = conferirModelosDaPessoa(doApud, [revista, { nome: "n.apudmodelo", conteudo: escreverArquivoDeModelo(m) }])[1];
    expect(novo.mensagens.filter((x) => x.gravidade === "erro")).toEqual([]);
    expect(novo.resolvido!.estilos?.map((e) => e.conteudo).sort()).toEqual(antes.estilos?.map((e) => e.conteudo).sort());

    // Outro arquivo de estilo no lugar do de antes: o recusado é a regra "estilo csl", e o arquivo vai junto.
    const ieee = modeloComEstiloDoZotero("apa.txt", "ieee.csl");
    const comIeee = JSON.parse(ieee.arquivo);
    comIeee.modelo.id = json.modelo.id;
    comIeee.modelo.revisao = 2;
    const trocada = { nome: revista.nome, conteudo: JSON.stringify(comIeee) };
    const outra = aplicarMudancas(antes, conferirModelosDaPessoa(doApud, [trocada])[0].resolvido!, []);
    expect(outra.recusadas).toEqual(expect.arrayContaining([expect.objectContaining({ elemento: "citacoes", propriedade: "estilo csl" })]));
    const doOutro = conferirModelosDaPessoa(doApud, [trocada, { nome: "n.apudmodelo", conteudo: escreverArquivoDeModelo(modeloDoTrabalho(outra, {}, "Meu").modelo!) }])[1];
    expect(doOutro.mensagens.filter((x) => x.gravidade === "erro")).toEqual([]);
    expect(texto(doOutro.resolvido!, "citacoes", "estilo csl")).toBe(texto(antes, "citacoes", "estilo csl"));

    const logo = { id: "logo-velha", nome: "l.png" } as never;
    const comLogo = { ...abnt, dadosDaInstituicao: { logo }, recusadas: [{ logo: "logo-nova" }] };
    expect(modeloDoTrabalho(comLogo, {}, "Meu").modelo!.dadosDaInstituicao).toEqual({ logo });
  });
});

describe("“Salvar como modelo” com mudanças recusadas e um estilo de “Como citar” (R17e)", () => {
  it("as regras da lista são as do estilo, como no trabalho", () => {
    const nova = comRevisaoNova("abnt.txt", [[/^estilo, prenomes: por extenso( +\|)/m, "estilo, prenomes: iniciais$1"]]);
    const copia = aplicarMudancas(abnt, resolvido(nova, "ABNT"), []);
    expect(copia.recusadas).toEqual(expect.arrayContaining([expect.objectContaining({ propriedade: "estilo, prenomes" })]));
    const estilos = [...estilosDoApud, { nome: "ieee.csl", conteudo: lerModelo(join("estilos", "ieee.csl")) }];
    const ajustes = { "estilo csl": "ieee.csl" };
    const noTrabalho = normaDoTrabalho(copia, estilos, ajustes).modelo;
    const m = modeloDoTrabalho(copia, ajustes, "Meu", { estilos }).modelo!;
    const salvo = conferirModelosDaPessoa(nova, [{ nome: "n.apudmodelo", conteudo: escreverArquivoDeModelo(m) }])[0].resolvido!;
    expect(texto(salvo, "citacoes", "estilo, prenomes")).toBe(texto(noTrabalho, "citacoes", "estilo, prenomes"));
  });
});

describe("o modelo de agora de um trabalho", () => {
  it("um que vem no Apud, pelo nome; um da pessoa, pelo código; sem ele, nada a comparar", () => {
    const embutido = (nome: string) => ({ ABNT: abntNova })[nome];
    expect(modeloAtualDaCopia(abnt, embutido)).toBe(abntNova);
    expect(modeloAtualDaCopia(apa, embutido)).toBeUndefined();
    const revista = modeloAPartirDe(apa, "Revista X", { codigo: "m-cccccccccccc", data: "01/12/2026" });
    const pasta = conferirModelosDaPessoa(doApud, [{ nome: "x.apudmodelo", conteudo: escreverArquivoDeModelo(revista) }]);
    const copia = pasta[0].resolvido!;
    expect(modeloAtualDaCopia(copia, embutido, pasta)).toBe(pasta[0].resolvido);
    expect(modeloAtualDaCopia(copia, embutido, [])).toBeUndefined();
  });
});

describe("as recusadas no .apud (versão 23)", () => {
  const recusadas: ModeloResolvido["recusadas"] = [
    { elemento: "referencias", propriedade: "página nova", valor: "sim", situacao: { tipo: "ajustavel" } },
    { elemento: "texto", propriedade: "fonte", valor: "Arial", situacao: { tipo: "escolha", opcoes: ["Arial", "Times New Roman"] } },
    { estilo: "revista-x.csl", impressao: "c-1f3a9b0e7d2c4" },
  ];

  it("vão e voltam como estavam", () => {
    const texto = escreverArquivo({ ...trabalho(abnt), modelo: { ...abnt, recusadas } });
    expect(JSON.parse(texto).modelo.recusadas[0]).toEqual({ elemento: "referencias", propriedade: "página nova", valor: "sim", situacao: "ajustável" });
    expect(salvarEAbrir({ ...trabalho(abnt), modelo: { ...abnt, recusadas } }).modelo.recusadas).toEqual(recusadas);
  });

  it("estragadas, o trabalho é recusado com o motivo", () => {
    const json = JSON.parse(escreverArquivo(trabalho(abnt)));
    json.modelo.recusadas = [{ elemento: "texto" }];
    const lido = lerArquivo(JSON.stringify(json), () => undefined);
    expect(lido.ok).toBe(false);
    if (!lido.ok) expect(lido.erro).toMatch(/recusadas/);
  });

  it("um Apud que só conhece a versão 22 recusaria o arquivo (a versão subiu)", () => {
    expect(JSON.parse(escreverArquivo(trabalho(abnt))).versao).toBeGreaterThan(22);
  });
});

// R8f: a ABNT passou a ter a página de título "só em artigo", no alto do texto. Nenhum trabalho que já existe pode abrir
// perguntando por uma mudança que não o afeta: o "existe" só diz o que entra num trabalho novo, e a página de título só
// muda quem tem uma.
describe("o que não afeta o trabalho entra sozinho (R8f)", () => {
  /** A ABNT como era antes da R8f: sem a seção da página de título, uma revisão antes. */
  const abntDeAntes = resolvido(
    doApud.map((a) =>
      a.nome !== "abnt.txt"
        ? a
        : { nome: a.nome, conteudo: a.conteudo.replace(/^== Abertura › Página de título ==\n[\s\S]*?\n\n(?===)/m, "").replace(/^# R8f: no artigo, o resumo[\s\S]*?\npágina nova: menos em artigo .*\n/m, "").replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) - 1}`) },
    ),
    "ABNT",
  );
  const com = (tipo: "tcc" | "artigo", blocos: Trabalho["documento"]["blocos"]): Trabalho => {
    const documento = documentoVazio();
    documento.dados = { ...documento.dados, tipo };
    documento.blocos = [...blocos, ...documento.blocos];
    return { nome: "Teste", modelo: abntDeAntes, ajustes: {}, criadoEm: "", modificadoEm: "", documento };
  };

  it("a ABNT de antes não tinha a página de título; a de agora tem, só no artigo e no alto do texto", () => {
    expect(texto(abntDeAntes, "abertura.paginaDeTitulo", "existe")).toBe("não");
    expect(texto(abntDeAntes, "abertura.paginaDeTitulo", "ocupa uma página própria")).toBe("sim");
    expect(texto(abnt, "abertura.paginaDeTitulo", "existe")).toBe("só em artigo");
    expect(texto(abnt, "abertura.paginaDeTitulo", "ocupa uma página própria")).toBe("não");
    expect(texto(abntDeAntes, "abertura.resumo", "página nova")).toBe("sim");
    expect(texto(abnt, "abertura.resumo", "página nova")).toBe("menos em artigo");
  });

  it("um TCC e um artigo sem página de título abrem sem pergunta, e a cópia fica com o modelo de agora", () => {
    for (const t of [com("tcc", []), com("artigo", [])]) {
      const mudou = oQueMudouNoTrabalho(t, abnt);
      expect(mudou?.perguntar).toEqual([]);
      const novo = trabalhoComModeloNovo(t, abnt, []).trabalho;
      expect(texto(novo.modelo, "abertura.paginaDeTitulo", "ocupa uma página própria")).toBe("não");
      expect(oQueMudouNoTrabalho(novo, abnt)).toBeUndefined();
    }
  });

  it("sem o documento (a conta de antes), a página de título ainda pergunta; o \"existe\" nunca", () => {
    const mudou = oQueMudou(abntDeAntes, abnt);
    expect(chaves(mudou)).toContain("abertura.paginaDeTitulo › ocupa uma página própria");
    expect(chaves(mudou)).not.toContain("abertura.paginaDeTitulo › existe");
    // A página nova da Abertura fica nas quebras do trabalho (R3g-1): nunca pergunta.
    expect(chaves(mudou)).not.toContain("abertura.resumo › página nova");
  });

  it("um trabalho que já tem a página de título (posta à mão) é perguntado, e nada muda até a pessoa aceitar", () => {
    const t = com("tcc", [{ tipo: "paginaDeTitulo" }]);
    const mudou = oQueMudouNoTrabalho(t, abnt);
    expect(chaves(mudou)).toContain("abertura.paginaDeTitulo › ocupa uma página própria");
    // As peças da NBR 6022 (o título, os autores e a afiliação) no lugar das do Em branco (a disciplina, o professor e
    // a data de entrega): também mudam o PDF de quem tem a página, e também são perguntadas.
    expect(chaves(mudou)).toContain("abertura.paginaDeTitulo › campos no modo estudante");
    expect(chaves(mudou)).not.toContain("abertura.paginaDeTitulo › existe");
    const recusou = trabalhoComModeloNovo(t, abnt, []).trabalho;
    expect(texto(recusou.modelo, "abertura.paginaDeTitulo", "ocupa uma página própria")).toBe("sim");
    expect(texto(recusou.modelo, "abertura.paginaDeTitulo", "campos no modo estudante")).toBe(texto(abntDeAntes, "abertura.paginaDeTitulo", "campos no modo estudante"));
  });
});

// R23: a ABNT passou a nascer com a hifenização. Ligá-la num trabalho que já existe muda o PDF dele: o valor de antes fica,
// sem pergunta, também quando a pessoa aceita as outras mudanças do modelo.
describe("a hifenização da ABNT só vale nos trabalhos novos (R23)", () => {
  const deAntes = resolvido(
    doApud.map((a) => (a.nome !== "abnt.txt" ? a : { nome: a.nome, conteudo: a.conteudo.replace(/^hifenização: sim .*\n/m, "").replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) - 1}`) })),
    "ABNT",
  );
  const trabalho = (ajustes: Trabalho["ajustes"] = {}): Trabalho => ({ nome: "Teste", modelo: deAntes, ajustes, criadoEm: "", modificadoEm: "", documento: documentoVazio() });
  const hifenizacao = (m: ModeloResolvido) => texto(m, "texto", "hifenização");

  it("o de antes não tinha; o de agora tem", () => {
    expect([hifenizacao(deAntes), hifenizacao(abnt), hifenizacao(apa)]).toEqual(["não", "sim", "não"]);
  });

  it("um trabalho de antes abre sem pergunta, fica sem a hifenização e não volta a comparar", () => {
    const mudou = oQueMudouNoTrabalho(trabalho(), abnt);
    expect(mudou?.perguntar).toEqual([]);
    const novo = trabalhoComModeloNovo(trabalho(), abnt, []).trabalho;
    expect(hifenizacao(novo.modelo)).toBe("não");
    expect(novo.modelo.identificacao.revisao).toBe(REV_ABNT);
    expect(oQueMudouNoTrabalho(novo, abnt)).toBeUndefined();
  });

  it("aceitar as outras mudanças do modelo não a liga, nem agora nem na revisão seguinte", () => {
    for (const comecar of [trabalho(), trabalhoComModeloNovo(trabalho(), abnt, []).trabalho]) {
      const mudou = oQueMudouNoTrabalho(comecar, abntNova)!;
      expect(chaves(mudou)).not.toContain("texto › hifenização");
      expect(mudou.perguntar.length).toBeGreaterThan(0);
      const aceito = trabalhoComModeloNovo(comecar, abntNova, chaves(mudou)!).trabalho;
      expect(texto(aceito.modelo, "texto", "recuo da primeira linha")).toBe("1,5 cm");
      expect(hifenizacao(aceito.modelo)).toBe("não");
      expect(hifenizacao(salvarEAbrir(aceito).modelo)).toBe("não");
    }
  });

  it("“Salvar como modelo” num trabalho de antes: o modelo novo também diz “não”, e o trabalho que passa a usá-lo não muda", () => {
    const copia = trabalhoComModeloNovo(trabalho(), abnt, []).trabalho.modelo;
    const r = conferirModelosDaPessoa(doApud, [{ nome: "n.apudmodelo", conteudo: escreverArquivoDeModelo(modeloDoTrabalho(copia, {}, "Meu").modelo!) }])[0];
    expect(r.mensagens.filter((x) => x.gravidade === "erro")).toEqual([]);
    expect(hifenizacao(r.resolvido!)).toBe("não");
    // O de um trabalho novo segue a ABNT.
    const doNovo = modeloDoTrabalho(abnt, {}, "Meu").modelo!;
    expect(hifenizacao(conferirModelosDaPessoa(doApud, [{ nome: "n.apudmodelo", conteudo: escreverArquivoDeModelo(doNovo) }])[0].resolvido!)).toBe("sim");
  });

  it("trocar o modelo de um trabalho antigo traz o valor do modelo novo, como as outras regras", () => {
    const paraAbnt = trocarOModelo({ ...trabalho(), modelo: apa }, abnt, estilosDoApud).trabalho;
    expect([hifenizacao(paraAbnt.modelo), oQueMudouNoTrabalho(paraAbnt, abnt)]).toEqual(["sim", undefined]);
    expect(hifenizacao(trocarOModelo(paraAbnt, apa, estilosDoApud).trabalho.modelo)).toBe("não");
  });

  it("quem já a tinha ligado à mão continua com ela", () => {
    const t = trabalho({ ABNT: { "Texto › hifenização": "sim" } });
    expect(oQueMudouNoTrabalho(t, abnt)?.perguntar).toEqual([]);
    expect(trabalhoComModeloNovo(t, abnt, []).trabalho.ajustes).toEqual(t.ajustes);
  });
});

// R27o-7: o trabalho novo deixa a tabela curta inteira numa página; num que já existe, ela se partia, e a cópia dele guarda isso.
describe("a tabela curta inteira numa página só vale nos trabalhos novos (R27o-7)", () => {
  const curta = (m: ModeloResolvido) => texto(m, "ilustracoes.tabela", "tabela curta");
  const daCopia = (): Trabalho => {
    const j = JSON.parse(escreverArquivo({ nome: "Teste", modelo: abnt, ajustes: {}, criadoEm: "2027-01-02T00:00:00.000Z", modificadoEm: "2027-01-02T00:00:00.000Z", documento: documentoVazio() }));
    j.versao = 71;
    j.documento.versao = 71;
    for (const [el, p] of PROPRIEDADES_NOVAS_DA_R27O_7) delete j.modelo.valores[el]?.[p];
    const r = lerArquivo(JSON.stringify(j));
    if (!r.ok) throw new Error(r.erro);
    return r.trabalho;
  };

  it("um trabalho de antes abre sem pergunta e continua a partir a tabela", () => {
    const t = daCopia();
    expect([curta(t.modelo), curta(abnt)]).toEqual(["pode se partir", "inteira numa página"]);
    expect(oQueMudouNoTrabalho(t, abnt)?.perguntar ?? []).toEqual([]);
  });

  it("aceitar as outras mudanças do modelo não a muda", () => {
    const mudou = oQueMudouNoTrabalho(daCopia(), abntNova)!;
    expect(chaves(mudou)).not.toContain("ilustracoes.tabela › tabela curta");
    expect(mudou.perguntar.length).toBeGreaterThan(0);
    expect(curta(salvarEAbrir(trabalhoComModeloNovo(daCopia(), abntNova, chaves(mudou)!).trabalho).modelo)).toBe("pode se partir");
  });
});
