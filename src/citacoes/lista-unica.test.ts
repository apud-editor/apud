// A lista única de regras de citação (etapa 5a-3): as mesmas regras em
// qualquer modelo, lidas pelo valor. O MLA e o Chicago saem só com os valores
// das mesmas regras, num modelo de teste (os modelos prontos de MLA e Chicago
// entram depois da V2); as marcas para a 5c (as formas "nome completo" e "só o
// ano", o lugar das iniciais, a ordem das letras); e as ligações de cada estilo.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { modeloComEstiloDoZotero } from "../../scripts/prova-lib";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { REGRAS_COM_VALOR_NEUTRO, REGRAS_DE_CITACAO } from "../modelos/citacoes";
import { normaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { perfilDeCitacoes } from "../modelos/ponte";
import { documentoVazio, type Autor, type Citacao, type Documento, type ObraCitada, type Referencia } from "../documento/modelo";
import { aplicarRegrasNoCsl, LIGACOES_DOS_ESTILOS, ligacoesDoEstilo, marcasDoEstilo } from "./estilos";
import { ehEstiloDoApud, ESTILOS_PRONTOS } from "./estilo-importado";
import { criarMotor, pedacosComoTexto, type FormaDoAutor } from "./motor";
import { prepararReferencias } from "./preparar";
import { listaDoTrabalho } from "../conversor/com-lista";
import { textoDaReferencia } from "./lista";

const PASTA = join(import.meta.dirname, "..", "..", "modelos");
const lerPasta = (pasta: string): Arquivo[] =>
  readdirSync(pasta)
    .filter((n) => n.endsWith(".txt"))
    .map((nome) => ({ nome, conteudo: readFileSync(join(pasta, nome), "utf8") }));
const MODELOS = [...lerPasta(PASTA), ...lerPasta(join(PASTA, "exemplos"))];
const ESTILOS = readdirSync(join(PASTA, "estilos"))
  .filter((n) => n.endsWith(".csl"))
  .map((nome) => ({ nome, conteudo: readFileSync(join(PASTA, "estilos", nome), "utf8") }));

/** Um modelo de teste, escrito como um arquivo de modelo, sobre os que vêm no Apud. */
function modeloDeTeste(herdaDe: string, citacoes: string): ModeloResolvido {
  const conteudo = [
    "modelo: Teste",
    `herda de: ${herdaDe}`,
    "revisão: 1",
    "data da revisão: 01/12/2026",
    "nota da revisão: modelo de teste da 5a-3",
    "",
    "== Citações e referências ==",
    ...citacoes
      .trim()
      .split("\n")
      .map((l) => (l.includes("|") ? l.trim() : `${l.trim()} | teste`)),
  ].join("\n");
  const r = conferirModelos([...MODELOS, { nome: "teste.txt", conteudo }]).find((x) => x.arquivo === "teste.txt")!;
  const erros = r.mensagens.filter((m) => m.gravidade === "erro");
  if (!r.resolvido || erros.length) throw new Error(erros.map((m) => m.texto).join("\n"));
  return r.resolvido;
}

const modeloPronto = (arquivo: string) => conferirModelos(MODELOS).find((x) => x.arquivo === arquivo)!.resolvido!;

const pessoa = (nome: string): Autor => {
  const [sobrenome, prenomes] = nome.split(",").map((s) => s.trim());
  return prenomes ? { sobrenome, prenomes } : { sobrenome };
};
const livro = (id: string, autores: string[], ano: number, titulo = `Obra ${id}`, extra: Partial<Referencia> = {}): Referencia => ({
  id,
  tipo: "livro",
  autores: autores.map(pessoa),
  titulo,
  data: { ano },
  editora: "Vozes",
  cidade: "Petrópolis",
  ...extra,
});
const obra = (referencia: string, pagina?: string): ObraCitada => (pagina ? { referencia, localizador: { tipo: "pagina", valor: pagina } } : { referencia });
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });
const narr = (o: ObraCitada): Citacao => ({ tipo: "narrativa", obra: o });
const narrComo = (o: ObraCitada, autor: "nome completo" | "nome do cadastro" | "só o ano"): Citacao => ({ tipo: "narrativa", obra: o, autor });

/** As citações montadas na ordem, com o modelo dado (e o estilo dele). */
function montar(modelo: ModeloResolvido, referencias: Referencia[], citacoes: Citacao[], forma?: FormaDoAutor) {
  const { perfil } = normaDoTrabalho(modelo, ESTILOS);
  const doc: Documento = { ...documentoVazio(), referencias, blocos: [{ tipo: "paragrafo", trechos: citacoes.map((citacao) => ({ citacao })) }] };
  const motor = criarMotor(doc, perfil);
  return citacoes.map((c) => pedacosComoTexto(motor.montar(c, forma).pedacos));
}

const REFS = [
  livro("silva", ["Silva, Ana"], 2019),
  livro("silva2", ["Silva, Ana"], 2020),
  livro("costa", ["Costa, Bruno"], 2020),
  livro("dupla", ["Lima, Ana", "Reis, Carla"], 2018),
  livro("trio", ["Lima, Ana", "Costa, Bruno", "Reis, Carla"], 2017),
];

describe("o MLA e o Chicago só com os valores das mesmas regras (decisão 16), num modelo de teste", () => {
  it("MLA, autor e página: (Silva 23), sem o ano, sem rótulo e sem vírgula", () => {
    const mla = modeloDeTeste(
      "Em branco, revisão 12",
      `estilo csl: apa.csl
      citação, ano: não mostrar
      citação, depois do autor: espaço
      citação, rótulo da página: nenhum
      citação, rótulo de várias páginas: nenhum
      citação, dois autores entre parênteses: e
      citação, três ou mais autores: primeiro autor e et al.`,
    );
    expect(
      montar(mla, REFS, [par(obra("silva", "23")), par(obra("silva", "23-25")), narr(obra("silva", "23")), par(obra("dupla", "4")), par(obra("trio", "7")), par(obra("costa")), narr(obra("costa"))]),
    ).toEqual(["(Silva 23)", "(Silva 23–25)", "Silva (23)", "(Lima e Reis 4)", "(Lima et al. 7)", "(Costa)", "Costa"]);
  });

  it("Chicago, autor e data: (Silva 2019, 23), sem vírgula entre o autor e o ano, com vírgula antes da página", () => {
    const chicago = modeloDeTeste(
      "Em branco, revisão 12",
      `estilo csl: apa.csl
      citação, depois do autor: espaço
      citação, rótulo da página: nenhum
      citação, rótulo de várias páginas: nenhum
      citação, dois autores entre parênteses: e
      autores, quatro ou mais: primeiro com et al.`,
    );
    expect(
      montar(chicago, REFS, [par(obra("silva", "23")), narr(obra("silva", "23")), par(obra("silva"), obra("silva2")), par(obra("costa"), obra("silva")), par(obra("trio", "9"))]),
    ).toEqual(["(Silva 2019, 23)", "Silva (2019, 23)", "(Silva 2019, 2020)", "(Costa 2020; Silva 2019)", "(Lima, Costa, e Reis 2017, 9)"]);
  });

  it("a ABNT e a APA continuam como antes, com os valores delas", () => {
    expect(montar(modeloPronto("abnt.txt"), REFS, [par(obra("silva", "23")), par(obra("trio", "9"))])).toEqual(["(Silva, 2019, p. 23)", "(Lima; Costa; Reis, 2017, p. 9)"]);
    expect(montar(modeloPronto("apa.txt"), REFS, [par(obra("silva", "23")), par(obra("dupla"))])).toEqual(["(Silva, 2019, p. 23)", "(Lima & Reis, 2018)"]);
  });
});

describe("as marcas para a 5c", () => {
  const pavan = [livro("leonel", ["Pavan, Leonel Arcângelo"], 2025), livro("julia", ["Pavan, Júlia"], 2025), livro("lima", ["Lima, Ana", "Reis, Carla"], 2018)];

  it("o lugar das iniciais pode ser outro entre parênteses e na narrativa (dois valores)", () => {
    const abnt = modeloPronto("abnt.txt");
    // NBR 10520:2023, 6.1.5: (Barbosa, C., 1958) entre parênteses; "Segundo O. Barbosa (1958)" na narrativa (desde a 5c).
    expect(montar(abnt, pavan, [par(obra("leonel")), narr(obra("julia"))])).toEqual(["(Pavan, L. A., 2025)", "J. Pavan (2025)"]);
    const narrativaDepois = modeloDeTeste("ABNT 2025, revisão 26", "citação narrativa, lugar das iniciais: depois do sobrenome");
    expect(montar(narrativaDepois, pavan, [par(obra("leonel")), narr(obra("julia"))])).toEqual(["(Pavan, L. A., 2025)", "Pavan, J. (2025)"]);
  });

  it("“nome completo”: o nome do cadastro por extenso; “só o ano”: só o ano e a página", () => {
    const abnt = modeloPronto("abnt.txt");
    expect(montar(abnt, pavan, [narr(obra("leonel")), narr(obra("lima", "3"))], "nome completo")).toEqual(["Leonel Arcângelo Pavan (2025)", "Ana Lima e Carla Reis (2018, p. 3)"]);
    expect(montar(abnt, pavan, [par(obra("leonel"))], "nome completo")).toEqual(["(Leonel Arcângelo Pavan, 2025)"]);
    expect(montar(abnt, pavan, [narr(obra("leonel")), par(obra("lima", "3"))], "só o ano")).toEqual(["(2025)", "(2018, p. 3)"]);
    expect(montar(modeloPronto("apa.txt"), pavan, [narr(obra("julia"))], "só o ano")).toEqual(["(2025)"]);
    // Sem a forma, como sempre (as iniciais entram porque a outra Pavan também é citada).
    expect(montar(abnt, pavan, [narr(obra("leonel")), narr(obra("julia"))])).toEqual(["L. A. Pavan (2025)", "J. Pavan (2025)"]);
  });

  it("a forma guardada na citação narrativa (5c) vale sem pedir; o nome pelo qual a pessoa é conhecida entra no “nome completo”", () => {
    const abnt = modeloPronto("abnt.txt");
    const conhecido = [livro("castro", ["Castro, Francisco Diniz Só de"], 2024, "Título", {}), ...pavan];
    (conhecido[0].autores[0] as { nomeConhecido?: string }).nomeConhecido = "Francisco Castro";
    expect(montar(abnt, conhecido, [narrComo(obra("castro"), "nome completo"), narrComo(obra("castro", "4"), "só o ano"), narr(obra("castro"))])).toEqual([
      "Francisco Castro (2024)",
      "(2024, p. 4)",
      "Castro (2024)",
    ]);
    // Sem o nome conhecido, o do cadastro por extenso.
    expect(montar(abnt, pavan, [narrComo(obra("leonel"), "nome completo")])).toEqual(["Leonel Arcângelo Pavan (2025)"]);
  });

  it("“nome do cadastro” (5g-2): sempre o nome do cadastro; com várias pessoas, a forma vale para a citação inteira", () => {
    const juliana = livro("juliana", ["Pavan, Juliana Martins"], 2025, "Escuta");
    (juliana.autores[0] as { nomeConhecido?: string }).nomeConhecido = "Juliana Pavan";
    const dupla = livro("dupla2", ["Pavan, Juliana Martins", "Souza, Marcos Antônio"], 2024, "Clínica");
    (dupla.autores[0] as { nomeConhecido?: string }).nomeConhecido = "Juliana Pavan";
    const refs = [juliana, dupla, ...pavan];
    const citacoes = [
      narrComo(obra("juliana"), "nome completo"),
      narrComo(obra("juliana", "3"), "nome do cadastro"),
      narrComo(obra("dupla2"), "nome completo"),
      narrComo(obra("dupla2"), "nome do cadastro"),
      narrComo(obra("leonel"), "nome do cadastro"),
    ];
    const esperado = ["Juliana Pavan (2025)", "Juliana Martins Pavan (2025, p. 3)", "Juliana Pavan e Marcos Antônio Souza (2024)", "Juliana Martins Pavan e Marcos Antônio Souza (2024)", "Leonel Arcângelo Pavan (2025)"];
    expect(montar(modeloPronto("abnt.txt"), refs, citacoes)).toEqual(esperado);
    expect(montar(modeloPronto("apa.txt"), refs, citacoes)).toEqual(esperado);
    // Na frase, a NBR 10520:2002 também escreve em maiúsculas e minúsculas.
    expect(montar(modeloDeTeste("ABNT 2025, revisão 26", "citação, autor na chamada: maiúsculas"), refs, citacoes)).toEqual(esperado);
    // Entre parênteses, a forma pedida ao motor (os exemplos da tela) também vale.
    expect(montar(modeloPronto("abnt.txt"), refs, [par(obra("juliana"))], "nome do cadastro")).toEqual(["(Juliana Martins Pavan, 2025)"]);
  });

  it("“maiúsculas” no autor da chamada (5c-2): só entre parênteses, como a NBR 10520:2002; na frase, maiúsculas e minúsculas", () => {
    const refs = [...pavan, livro("guia", [], 2025, "Guia de normalização")];
    const citacoes = [par(obra("lima", "3")), narr(obra("lima")), narrComo(obra("leonel"), "nome completo"), par(obra("guia")), narr(obra("guia"))];
    const ate2022 = modeloDeTeste("ABNT 2025, revisão 26", "citação, autor na chamada: maiúsculas");
    expect(montar(ate2022, refs, citacoes)).toEqual(["(LIMA; REIS, 2018, p. 3)", "Lima e Reis (2018)", "Leonel Arcângelo Pavan (2025)", "(GUIA [...], 2025)", "Guia [...] (2025)"]);
    // O padrão da ABNT (NBR 10520:2023): maiúsculas e minúsculas nos dois lugares.
    expect(montar(modeloPronto("abnt.txt"), refs, citacoes)).toEqual(["(Lima; Reis, 2018, p. 3)", "Lima e Reis (2018)", "Leonel Arcângelo Pavan (2025)", "(Guia [...], 2025)", "Guia [...] (2025)"]);
  });

  it("as iniciais também coincidem: a ABNT escreve os prenomes por extenso; a APA, só o sobrenome; o Em branco, as iniciais", () => {
    const barbosa = [livro("cassio", ["Barbosa, Cássio"], 1965), livro("celso", ["Barbosa, Celso"], 1965), livro("olavo", ["Barbosa, Olavo"], 1965)];
    const citacoes = [par(obra("cassio")), narr(obra("celso")), par(obra("olavo"))];
    // NBR 10520:2023, 6.1.5: (Barbosa, Cássio, 1965); "De acordo com Celso Barbosa (1965)"; Olavo não coincide nas iniciais.
    expect(montar(modeloPronto("abnt.txt"), barbosa, citacoes)).toEqual(["(Barbosa, Cássio, 1965)", "Celso Barbosa (1965)", "(Barbosa, O., 1965)"]);
    // APA 7, 8.20: com as mesmas iniciais, a chamada de sempre.
    expect(montar(modeloPronto("apa.txt"), barbosa, citacoes)).toEqual(["(Barbosa, 1965)", "Barbosa (1965)", "(O. Barbosa, 1965)"]);
    const soIniciais = modeloDeTeste("ABNT 2025, revisão 26", "citação, mesmo sobrenome e iniciais: só as iniciais");
    expect(montar(soIniciais, barbosa, citacoes)).toEqual(["(Barbosa, C., 1965)", "C. Barbosa (1965)", "(Barbosa, O., 1965)"]);
  });

  it("a ordem das letras 2020a e 2020b é um valor: “pelo título” (ABNT) ou “pela data” (APA)", () => {
    const refs = [
      livro("depois", ["Souza, Ana"], 2020, "A primeira pelo título", { data: { ano: 2020, mes: 9 } }),
      livro("antes", ["Souza, Ana"], 2020, "B segunda pelo título", { data: { ano: 2020, mes: 2 } }),
    ];
    const letras = (m: ModeloResolvido) => {
      const itens = prepararReferencias(refs, perfilDeCitacoes(m));
      return [itens.depois["call-number"], itens.antes["call-number"]];
    };
    expect(letras(modeloPronto("abnt.txt"))).toEqual(["2020a", "2020b"]);
    expect(letras(modeloDeTeste("ABNT 2025, revisão 26", "citação, mesmo autor e ano, ordem das letras: pela data"))).toEqual(["2020b", "2020a"]);
    expect(letras(modeloPronto("apa.txt"))).toEqual(["2020b", "2020a"]);
  });

  /** A lista do trabalho com as obras citadas na ordem dada, e as chamadas delas. */
  const listaDe = (m: ModeloResolvido, refs: Referencia[]) => {
    const n = normaDoTrabalho(m, ESTILOS);
    const doc: Documento = { ...documentoVazio(), referencias: refs, blocos: [{ tipo: "paragrafo", trechos: refs.map((r) => ({ citacao: par(obra(r.id)) })) }, { tipo: "referencias" }] };
    return listaDoTrabalho(doc, n.modelo, n.csl)!.referencias.map(textoDaReferencia);
  };

  it("duas obras sem data do mesmo autor (APA 7, 8.19): s.d.-a e s.d.-b, na chamada e na lista; na ABNT, que pede a data provável, sem letra (R17d)", () => {
    const refs = [livro("b", ["Souza, Ana"], undefined as never, "Barco"), livro("a", ["Souza, Ana"], undefined as never, "Areia"), livro("c", ["Souza, Ana"], 2020, "Céu"), livro("d", ["Lima, Eva"], undefined as never, "Dado")];
    const apa = modeloPronto("apa.txt");
    expect(montar(apa, refs, [par(obra("b")), par(obra("a")), par(obra("d")), par(obra("b"), obra("c"), obra("a"))])).toEqual(["(Souza, s.d.-b)", "(Souza, s.d.-a)", "(Lima, s.d.)", "(Souza, s.d.-a, s.d.-b, 2020)"]);
    const lista = listaDe(apa, refs);
    expect(lista.map((t) => /\((.+?)\)\. ([^.]+)\./.exec(t)?.slice(1).join(" "))).toEqual(["s.d. Dado", "s.d.-a Areia", "s.d.-b Barco", "2020 Céu"]);
    expect(montar(modeloPronto("abnt.txt"), refs, [par(obra("a"))])).toEqual(["(Souza, s.d.)"]);
  });

  it("sem data, os nomes até diferenciar valem entre a obra com letra e a sem letra, como nas com data (APA 7, 8.18; R17d)", () => {
    const refs = [livro("a", ["Souza, A", "Lima, B", "Reis, C", "Dias, D"], undefined as never, "Areia"), livro("b", ["Souza, A", "Lima, B", "Reis, C", "Dias, D"], undefined as never, "Barco"), livro("c", ["Souza, A", "Costa, B", "Reis, C", "Dias, D"], undefined as never, "Céu")];
    expect(montar(modeloPronto("apa.txt"), refs, refs.map((r) => par(obra(r.id))))).toEqual(["(Souza, Lima, et al., s.d.-a)", "(Souza, Lima, et al., s.d.-b)", "(Souza, Costa, et al., s.d.)"]);
  });

  it("depois da 26ª obra do mesmo autor e ano, as letras seguem com aa e ab, na ordem (R17d)", () => {
    const refs = Array.from({ length: 28 }, (_, i) => livro(`o${i}`, ["Souza, Ana"], 2020, `Obra ${String(i).padStart(2, "0")}`));
    const abnt = modeloPronto("abnt.txt");
    expect(montar(abnt, refs, [par(obra("o27"), obra("o1"), obra("o26")), par(obra("o25")), ...refs.map((r) => par(obra(r.id)))]).slice(0, 2)).toEqual(["(Souza, 2020b, 2020aa, 2020ab)", "(Souza, 2020z)"]);
    const lista = listaDe(abnt, refs);
    expect(lista.slice(24).map((t) => /2020[a-z]+/.exec(t)![0])).toEqual(["2020y", "2020z", "2020aa", "2020ab"]);
  });

  it("a página da notícia entra na referência, na ABNT e na APA; sem ela, nada muda (R17d)", () => {
    const noticia = { id: "n", tipo: "noticia", autores: [pessoa("Souza, Ana")], titulo: "Abrigo amplia vagas", publicacao: { titulo: "Jornal do Litoral", cidade: "Itajaí" }, data: { ano: 2024, mes: 7, dia: 3 } } as Referencia;
    const com = { ...noticia, paginas: "3" } as Referencia;
    expect(listaDe(modeloPronto("abnt.txt"), [com])).toEqual(["SOUZA, Ana. Abrigo amplia vagas. Jornal do Litoral, Itajaí, p. 3, 3 jul. 2024."]);
    expect(listaDe(modeloPronto("abnt.txt"), [noticia])).toEqual(["SOUZA, Ana. Abrigo amplia vagas. Jornal do Litoral, Itajaí, 3 jul. 2024."]);
    expect(listaDe(modeloPronto("apa.txt"), [com])).toEqual(["Souza, A. (2024, 3 de julho). Abrigo amplia vagas. Jornal do Litoral, 3."]);
  });

  it("o nome sem prenomes e a instituição de mesmo nome são o mesmo autor: 2020a e 2020b (R17d)", () => {
    const refs: Referencia[] = [livro("a", ["IBGE"], 2020, "Censo"), { ...livro("b", [], 2020, "Mapa"), autores: [{ instituicao: "IBGE" }] }];
    expect(montar(modeloPronto("abnt.txt"), refs, [par(obra("a")), par(obra("b"))])).toEqual(["(IBGE, 2020a)", "(IBGE, 2020b)"]);
  });

  it("“pela data” na ABNT (5c): a lista também sai em ordem cronológica, e as letras batem com ela", () => {
    const refs = [
      livro("set", ["Souza, Ana"], 2020, "A obra de setembro", { data: { ano: 2020, mes: 9 } }),
      livro("fev", ["Souza, Ana"], 2020, "B obra de fevereiro", { data: { ano: 2020, mes: 2 } }),
      livro("velha", ["Souza, Ana"], 2018, "Z obra de 2018"),
    ];
    const lista = (m: ModeloResolvido) => {
      const n = normaDoTrabalho(m, ESTILOS);
      const doc: Documento = { ...documentoVazio(), referencias: refs, blocos: [{ tipo: "paragrafo", trechos: refs.map((r) => ({ citacao: par(obra(r.id)) })) }, { tipo: "referencias" }] };
      return listaDoTrabalho(doc, n.modelo, n.csl)!.referencias.map(textoDaReferencia).map((t) => t.replace(/^SOUZA, Ana\. (.+?)\. Petrópolis: Vozes, (\S+?)\.$/, "$1 $2"));
    };
    // ABNT (NBR 6023:2025, 9.1): pelo título.
    expect(lista(modeloPronto("abnt.txt"))).toEqual(["A obra de setembro 2020a", "B obra de fevereiro 2020b", "Z obra de 2018 2018"]);
    // Pela data: a mais antiga primeiro, com a letra a.
    expect(lista(modeloDeTeste("ABNT 2025, revisão 26", "citação, mesmo autor e ano, ordem das letras: pela data"))).toEqual([
      "Z obra de 2018 2018",
      "B obra de fevereiro 2020a",
      "A obra de setembro 2020b",
    ]);
  });

  it("o órgão mais específico (5g-2) vale em qualquer modelo; o Em branco e a ABNT continuam como eram", () => {
    const sas: Referencia = { id: "sas", tipo: "livro", autores: [{ instituicao: "Ministério da Saúde. Secretaria de Atenção à Saúde", jurisdicao: "Brasil" }], titulo: "Cadernos", data: { ano: 2014 } };
    const citacoes = [par(obra("sas")), narr(obra("sas"))];
    expect(montar(modeloPronto("abnt.txt"), [sas], citacoes)).toEqual(["(Brasil, 2014)", "Brasil (2014)"]);
    expect(montar(modeloPronto("apa.txt"), [sas], citacoes)).toEqual(["(Secretaria de Atenção à Saúde, 2014)", "Secretaria de Atenção à Saúde (2014)"]);
    expect(montar(modeloDeTeste("ABNT 2025, revisão 26", "citação, entidade subordinada: só a entidade mais específica"), [sas], citacoes)).toEqual([
      "(Secretaria de Atenção à Saúde, 2014)",
      "Secretaria de Atenção à Saúde (2014)",
    ]);
    expect(montar(modeloDeTeste("ABNT 2025, revisão 26", "citação, entidade subordinada: o nome inteiro"), [sas], citacoes)).toEqual([
      "(Brasil. Ministério da Saúde. Secretaria de Atenção à Saúde, 2014)",
      "Brasil. Ministério da Saúde. Secretaria de Atenção à Saúde (2014)",
    ]);
  });

  it("a instituição em partes (5c, decisão 23): a jurisdição antes do órgão na ABNT, sem ela na APA; a sigla como o modelo pede", () => {
    const ms: Referencia = { id: "ms", tipo: "livro", autores: [{ instituicao: "Ministério da Saúde", jurisdicao: "Brasil" }], titulo: "Saúde mental", data: { ano: 2014 }, editora: "MS", cidade: "Brasília" };
    const ibge: Referencia = { id: "ibge", tipo: "livro", autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE" }], titulo: "Censo", data: { ano: 2020 }, editora: "IBGE", cidade: "Rio de Janeiro" };
    const refs = [ms, ibge];
    const citacoes = [par(obra("ms")), par(obra("ibge")), narr(obra("ibge")), par(obra("ibge"))];
    // ABNT: (Brasil, 2014), a entidade principal; o nome por extenso, que é a entrada da lista.
    expect(montar(modeloPronto("abnt.txt"), refs, citacoes)).toEqual(["(Brasil, 2014)", "(Instituto Brasileiro de Geografia e Estatística, 2020)", "Instituto Brasileiro de Geografia e Estatística (2020)", "(Instituto Brasileiro de Geografia e Estatística, 2020)"]);
    // A ABNT com a entrada abreviada: a sigla na chamada e na lista.
    const sigla = modeloDeTeste("ABNT 2025, revisão 26", "citação, sigla da instituição: só a sigla");
    expect(montar(sigla, refs, citacoes).slice(1)).toEqual(["(IBGE, 2020)", "IBGE (2020)", "(IBGE, 2020)"]);
    // APA: sem a jurisdição; a sigla apresentada na primeira citação, se a pessoa pedir (APA 7, 8.21).
    expect(montar(modeloPronto("apa.txt"), refs, citacoes)[0]).toBe("(Ministério da Saúde, 2014)");
    const apresentada = modeloDeTeste("APA 7, revisão 22", "citação, sigla da instituição: apresentar na primeira citação");
    expect(montar(apresentada, refs, citacoes).slice(1)).toEqual(["(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)", "IBGE (2020)", "(IBGE, 2020)"]);
    expect(montar(apresentada, refs, [narr(obra("ibge")), par(obra("ibge"))])).toEqual(["Instituto Brasileiro de Geografia e Estatística (IBGE, 2020)", "(IBGE, 2020)"]);
    // A lista: BRASIL. Ministério da Saúde (ABNT); Ministério da Saúde (APA); IBGE com a entrada abreviada.
    const lista = (m: ModeloResolvido) => {
      const n = normaDoTrabalho(m, ESTILOS);
      const doc: Documento = { ...documentoVazio(), referencias: refs, blocos: [{ tipo: "paragrafo", trechos: citacoes.map((citacao) => ({ citacao })) }, { tipo: "referencias" }] };
      return listaDoTrabalho(doc, n.modelo, n.csl)!.referencias.map(textoDaReferencia);
    };
    expect(lista(modeloPronto("abnt.txt"))).toEqual(["BRASIL. Ministério da Saúde. Saúde mental. Brasília: MS, 2014.", "INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA. Censo. Rio de Janeiro: IBGE, 2020."]);
    expect(lista(sigla)[1]).toBe("IBGE. Censo. Rio de Janeiro: IBGE, 2020.");
    expect(lista(modeloPronto("apa.txt"))[1]).toMatch(/^Ministério da Saúde\. \(2014\)/);
  });

  it("de onde vem a citação: do Apud nos estilos do Apud; do estilo num estilo importado (decisão 17, a 4a liga)", () => {
    const doc = documentoVazio();
    expect(criarMotor(doc, perfilDeCitacoes(modeloPronto("abnt.txt"))).origem).toBe("apud");
    expect(criarMotor(doc, perfilDeCitacoes(modeloComEstiloDoZotero("apa.txt", "ieee.csl").modelo)).origem).toBe("estilo");
  });
});

describe("a lista única e os estilos", () => {
  it("cada regra aparece uma vez; o Em branco dá o neutro a todas as com efeito, menos o estilo", () => {
    const nomes = REGRAS_DE_CITACAO.map((r) => r.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
    expect(REGRAS_COM_VALOR_NEUTRO).not.toContain("estilo csl");
    expect(REGRAS_COM_VALOR_NEUTRO.length).toBe(71);
  });

  it("cada marca de um estilo do Apud tem ligação, e cada ligação tem marca", () => {
    for (const { nome, conteudo } of ESTILOS) {
      const marcas = new Set(marcasDoEstilo(conteudo));
      expect(new Set(Object.keys(ligacoesDoEstilo(nome))), nome).toEqual(marcas);
    }
    // Os estilos prontos (14a-2) também ficam na pasta, mas vêm do Zotero sem mudança: sem marcas.
    const doApud = ESTILOS.filter((e) => ehEstiloDoApud(e.nome));
    expect(Object.keys(LIGACOES_DOS_ESTILOS).sort()).toEqual(doApud.map((e) => e.nome).sort());
    expect(ESTILOS.filter((e) => !ehEstiloDoApud(e.nome)).map((e) => e.nome).sort()).toEqual(
      [...ESTILOS_PRONTOS.map((e) => e.nome), ...ESTILOS_PRONTOS.flatMap((e) => (e.pai ? [e.pai] : []))].sort(),
    );
    // Um estilo que não é do Apud não tem ligações: as regras não mudam nada nele.
    expect(ligacoesDoEstilo("revista.csl")).toEqual({});
  });

  it("paridade (decisão 24): qualquer modelo pronto usa qualquer estilo do Apud, com todos os valores das escolhas", () => {
    for (const arquivo of ["em-branco.txt", "abnt.txt", "apa.txt", "abnt-universidade-exemplo.txt"]) {
      const perfil = perfilDeCitacoes(modeloPronto(arquivo));
      for (const { nome, conteudo } of ESTILOS) expect(() => aplicarRegrasNoCsl(conteudo, perfil, ligacoesDoEstilo(nome)), `${arquivo} com ${nome}`).not.toThrow();
      // Cada valor possível de uma regra ligada tem o ajuste dele em cada estilo.
      for (const { nome } of ESTILOS) {
        for (const [regra, ligacao] of Object.entries(ligacoesDoEstilo(nome))) {
          if (ligacao.tipo !== "atributos") continue;
          const opcoes = REGRAS_DE_CITACAO.find((r) => r.nome === regra)!.tipo.opcoes ?? [];
          expect(Object.keys(ligacao.porValor).sort(), `${regra} em ${nome}`).toEqual([...opcoes].sort());
        }
      }
    }
  });

  it("a conferência recusa uma regra com efeito desligada e um Em branco sem o valor neutro", () => {
    expect(() => modeloDeTeste("ABNT 2025, revisão 26", "citação, entidade subordinada: só a entidade principal | teste | desligada")).toThrow(/tem efeito nas citações e não pode ficar desligada/);
    // As que só dizem o que a norma pede podem ficar desligadas.
    expect(() => modeloDeTeste("ABNT 2025, revisão 26", "citação, supressão: [...] | teste | desligada")).not.toThrow();
    // As expressões latinas ganharam efeito na 14d-2: desligadas, são recusadas.
    expect(() => modeloDeTeste("ABNT 2025, revisão 26", "expressões latinas: só em notas de referência | teste | desligada")).toThrow(/tem efeito nas citações e não pode ficar desligada/);
    const semNeutro = MODELOS.map((m) => (m.nome === "em-branco.txt" ? { ...m, conteudo: m.conteudo.replace(/^citação, ano: .*$/m, "") } : m));
    const r = conferirModelos(semNeutro).find((x) => x.arquivo === "em-branco.txt")!;
    expect(r.mensagens.map((m) => m.texto)).toEqual([
      "o modelo Em branco é a raiz (não herda de ninguém) e precisa dar um valor a “citação, ano” em “Citações e referências” (o valor neutro).",
    ]);
  });
});
