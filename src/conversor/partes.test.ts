// Etapa 3g: as partes do trabalho no PDF. Apêndices e anexos (com a letra e o
// título na forma da norma), o glossário em ordem alfabética, as listas de
// ilustrações e de tabelas com a página, a referência cruzada ("ver Tabela 2")
// e a página nova da lista de referências.

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { carregarNorma, documentoDeProva, mapearImagens } from "../../scripts/prova-lib";
import { trabalhoDeTeste } from "../../scripts/trabalho-de-teste";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { letraDaParte, letrasDasPartes, parteDeCadaBloco } from "../documento/partes";
import { numerarIlustracoes, textoDaReferencia } from "../modelos/ilustracoes";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";
import type { ModeloResolvido } from "../modelos/tipos";
import { termosEmOrdem, type Bloco, type Documento, type Figura, type Tabela } from "../documento/modelo";

const compilador = NodeCompiler.create({ workspace: join(import.meta.dirname, "..", ".."), fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });

/** O documento na lista do trabalho (o da forma de antes passa pelo modelo, como a conversão dos arquivos). */
const naLista = (doc: DocumentoDeAntes | Documento, modelo: ModeloResolvido): Documento => ("abertura" in doc ? naListaDoTrabalho(doc, modelo) : doc);

function codigo(doc: DocumentoDeAntes | Documento, arquivo = "abnt.txt", ajustes: Record<string, string> = {}): string {
  const n = carregarNorma(arquivo, ajustes);
  return documentoParaTypst(naLista(doc, n.modelo), n.modelo, { csl: n.csl });
}

/** Confere que o Typst monta o PDF; devolve o PDF. */
function compila(typst: string, doc: DocumentoDeAntes | Documento): Uint8Array {
  mapearImagens(compilador, naLista(doc, carregarNorma("abnt.txt").modelo));
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não compilou");
  }
  return compilador.pdf(r.result);
}

const t = (texto: string) => [{ texto }];
const figura = (id: string | undefined, titulo: string, especie?: "grafico" | "quadro"): Figura => ({
  tipo: "figura",
  ...(id ? { id } : {}),
  imagem: "x",
  ...(especie ? { especie } : {}),
  titulo: t(titulo),
  fonte: [],
});
const tabela = (id: string | undefined, titulo: string): Tabela => ({ tipo: "tabela", ...(id ? { id } : {}), linhas: [[t("a")], [t("1")]], cabecalho: 1, titulo: t(titulo), fonte: [] });

/** Um trabalho curto: texto, lista de referências e o que vier depois. */
function curto(blocos: Bloco[], tipo: Documento["dados"]["tipo"] = "tcc"): DocumentoDeAntes {
  const prova = documentoDeProva().documento;
  return { ...prova, dados: { ...prova.dados, tipo }, abertura: { blocos: [], guardados: [], semIdentificacao: false }, blocos };
}

describe("a numeração das figuras e tabelas, uma conta só", () => {
  const blocos: Bloco[] = [figura("a", "A"), figura("b", "B", "quadro"), tabela("c", "C"), figura("d", "D", "grafico"), figura("e", "E"), tabela("f", "F")];

  it("ABNT: cada espécie com a sua contagem; APA: figura, quadro e gráfico são todos Figura", () => {
    const abnt = numerarIlustracoes(blocos, carregarNorma("abnt.txt").modelo).map(textoDaReferencia);
    expect(abnt).toEqual(["Figura 1", "Quadro 1", "Tabela 1", "Gráfico 1", "Figura 2", "Tabela 2"]);
    const apa = numerarIlustracoes(blocos, carregarNorma("apa.txt").modelo).map(textoDaReferencia);
    expect(apa).toEqual(["Figura 1", "Figura 2", "Tabela 1", "Figura 3", "Figura 4", "Tabela 2"]);
  });

  it("é a mesma do PDF", () => {
    const doc = curto(blocos);
    const typst = codigo(doc);
    for (const r of ["Figura 1", "Quadro 1", "Tabela 1", "Gráfico 1", "Figura 2", "Tabela 2"]) expect(typst).toContain(r);
  });
});

describe("referência cruzada", () => {
  const blocos: Bloco[] = [
    { tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "c" } }, { texto: " e " }, { referenciaCruzada: { alvo: "d" } }, { texto: "." }] },
    figura("a", "A"),
    tabela("b", "B"),
    tabela("c", "C"),
    figura("d", "D", "grafico"),
  ];

  it("escreve o rótulo e o número do alvo, com um link para ele, mesmo antes dele", () => {
    const typst = codigo(curto(blocos));
    expect(typst).toContain("Ver #context link(query(<apud-ilustracao-3>).first().location())[Tabela 2] e #context link(query(<apud-ilustracao-4>).first().location())[Gráfico 1]\\.");
    // Cada figura e tabela leva a etiqueta junto do número.
    expect(typst).toContain("#metadata(none) <apud-ilustracao-3>");
    expect(compila(typst, curto(blocos)).length).toBeGreaterThan(0);
  });

  it("muda sozinha quando a ilustração muda de lugar ou o trabalho troca de norma", () => {
    const trocados = [blocos[0], blocos[3], blocos[2], blocos[1], blocos[4]];
    expect(codigo(curto(trocados))).toContain("[Tabela 1] e");
    expect(codigo(curto(blocos), "apa.txt")).toContain("[Figura 2]\\.");
  });

  it("um alvo que não existe mais sai com o aviso, sem link", () => {
    const doc = curto([{ tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "sumiu" } }] }, figura("a", "A")]);
    const typst = codigo(doc);
    expect(typst).toContain("Ver \\[ilustração apagada\\]");
    compila(typst, doc);
  });

  it("sem referência cruzada nem lista, as figuras e tabelas não ganham etiqueta (o código antigo fica igual)", () => {
    expect(codigo(curto([figura("a", "A"), tabela("b", "B")]))).not.toContain("apud-ilustracao");
  });
});

describe("apêndices e anexos", () => {
  const blocos: Bloco[] = [
    { tipo: "titulo", nivel: 1, trechos: t("Introdução") },
    { tipo: "paragrafo", trechos: t("Texto.") },
    { tipo: "referencias" },
    { tipo: "apendice", trechos: t("Questionário") },
    { tipo: "titulo", nivel: 1, trechos: t("1 Perguntas") },
    { tipo: "paragrafo", trechos: t("Pergunta.") },
    { tipo: "apendice", trechos: t("Diário") },
    { tipo: "anexo", trechos: t("Termo") },
    { tipo: "titulo", nivel: 1, trechos: t("Depois") },
  ];

  it("a letra é do Apud, na ordem do texto, separada para apêndices e anexos", () => {
    const letras = [...letrasDasPartes(blocos).values()].map((l) => `${l.letra}/${l.quantas}`);
    expect(letras).toEqual(["A/2", "B/2", "A/1"]);
    expect([0, 1, 25, 26, 27, 51, 52].map(letraDaParte)).toEqual(["A", "B", "Z", "AA", "AB", "AZ", "BA"]);
  });

  it("o que vem depois do divisor é da parte, até o próximo divisor, o glossário ou a lista de referências", () => {
    const partes = parteDeCadaBloco([...blocos.slice(0, 5), { tipo: "glossario", termos: [] }, { tipo: "paragrafo", trechos: [] }]);
    expect(partes.map((p) => (p ? (p.trechos[0] as { texto: string }).texto : "-"))).toEqual(["-", "-", "-", "Questionário", "Questionário", "-", "-"]);
  });

  it("ABNT: “APÊNDICE A — Título” centralizado, com o travessão (NBR 14724:2024, 4.2.3.3; 3n-2b), em página nova e no sumário; o título de dentro fica sem número e fora do sumário", () => {
    const typst = codigo(curto(blocos));
    expect(typst).toContain("#pagebreak(weak: true)\n#align(center, heading(level: 1, numbering: none, outlined: true)[APÊNDICE A — Questionário])");
    expect(typst).toContain("[APÊNDICE B — Diário]");
    expect(typst).toContain("[ANEXO A — Termo]");
    // O número escrito à mão dentro do apêndice fica (a numeração do Apud não vale ali).
    expect(typst).toContain(`#heading(level: 1, numbering: (..n) => "1", outlined: false)[Perguntas]`);
    // O texto principal continua numerado; um título depois de um anexo também é do anexo.
    expect(typst).toContain(`#heading(level: 1, numbering: (..n) => "1")[Introdução]`);
    expect(typst).toContain(`#heading(level: 1, numbering: none, outlined: false)[Depois]`);
  });

  it("APA: “Apêndice A” e o título na linha de baixo; com um só, sem a letra (anexo na forma do apêndice)", () => {
    const typst = codigo(curto(blocos), "apa.txt");
    expect(typst).toContain("[Apêndice A \\ Questionário]");
    expect(typst).toContain("[Apêndice B \\ Diário]");
    expect(typst).toContain("[Anexo \\ Termo]");
  });

  it("“só este: sem página nova” tira a página nova de uma parte", () => {
    const comExcecao = structuredClone(blocos);
    (comExcecao[6] as { excecoes?: Record<string, string> }).excecoes = { "página nova": "não" };
    const typst = codigo(curto(comExcecao));
    expect(typst).not.toContain("#pagebreak(weak: true)\n#align(center, heading(level: 1, numbering: none, outlined: true)[APÊNDICE B");
    expect(typst).toContain("#pagebreak(weak: true)\n#align(center, heading(level: 1, numbering: none, outlined: true)[APÊNDICE A");
  });
});

describe("glossário", () => {
  const glossario: Bloco = {
    tipo: "glossario",
    termos: [
      { termo: t("Vínculo"), definicao: t("relação de confiança.") },
      { termo: [], definicao: [] },
      { termo: t("acolhimento"), definicao: t("primeira escuta.") },
      { termo: t("CAPS"), definicao: t("Centro de Atenção Psicossocial.") },
    ],
  };

  it("sai em ordem alfabética (sem diferença de maiúsculas e acentos), sem os termos vazios", () => {
    expect(termosEmOrdem(glossario as Extract<Bloco, { tipo: "glossario" }>).map((x) => x.termo[0].texto)).toEqual(["acolhimento", "CAPS", "Vínculo"]);
  });

  it("ABNT: GLOSSÁRIO em página nova, no sumário, com o termo em negrito e dois-pontos", () => {
    const typst = codigo(curto([{ tipo: "paragrafo", trechos: t("Texto.") }, glossario]));
    expect(typst).toContain("#pagebreak(weak: true)\n#align(center, heading(level: 1, numbering: none, outlined: true)[GLOSSÁRIO])");
    expect(typst).toContain("#strong[acolhimento]\\: primeira escuta\\.\n\n#strong[CAPS]\\: Centro de Atenção Psicossocial\\.\n\n#strong[Vínculo]\\: relação de confiança\\.");
  });
});

describe("página nova da lista de referências", () => {
  const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Ver " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } }] }, { tipo: "referencias" }];

  it("ABNT: em página nova nos trabalhos acadêmicos, não no artigo; “só este” tira", () => {
    const antes = (typst: string) => /#pagebreak\(weak: true\)\n#align\(center, heading\(level: 1, numbering: none, outlined: true\)\[REFERÊNCIAS\]\)/.test(typst);
    expect(antes(codigo(curto(blocos, "tcc")))).toBe(true);
    expect(antes(codigo(curto(blocos, "artigo")))).toBe(false);
    const soEsta = structuredClone(blocos);
    soEsta[1] = { tipo: "referencias", excecoes: { "página nova": "não" } };
    expect(antes(codigo(curto(soEsta, "tcc")))).toBe(false);
  });

  it("APA: sempre em página nova; sem obras citadas, a quebra não sai", () => {
    expect(codigo(curto(blocos), "apa.txt")).toContain("#pagebreak(weak: true)\n#align(center, heading(level: 1, numbering: none, outlined: true)[Referências])");
    expect(codigo(curto([{ tipo: "paragrafo", trechos: t("Sem citações.") }, { tipo: "referencias" }]), "apa.txt")).not.toContain("#pagebreak");
  });
});

describe("listas de ilustrações e de tabelas", () => {
  it("saem na abertura, antes do sumário, com cada item, a ligação e a página (no trabalho de teste)", () => {
    const { documento } = trabalhoDeTeste();
    const typst = codigo(documento);
    const lista = typst.slice(typst.indexOf("LISTA DE ILUSTRAÇÕES"), typst.indexOf("LISTA DE TABELAS"));
    // O quadro feito como tabela (3l-1) entra com o quadro feito como imagem, na mesma contagem.
    expect(lista).toContain(`let prefixos = ([Figura 1 – ], [Quadro 1 – ], [Quadro 2 – ], [Gráfico 1 – ])`);
    expect(lista).toContain("linha(<apud-ilustracao-4>, prefixos.at(2), [Atividades da equipe no acolhimento])");
    expect(typst.slice(typst.indexOf("LISTA DE TABELAS"), typst.indexOf("SUMÁRIO"))).not.toContain("Atividades da equipe");
    expect(lista).toContain("linha(<apud-ilustracao-1>, prefixos.at(0), [Fluxo do acolhimento no serviço])");
    expect(lista).toContain("box(width: 1fr, repeat(gap: 0.15em)[.])");
    expect(typst.indexOf("LISTA DE TABELAS")).toBeLessThan(typst.indexOf("SUMÁRIO"));
    expect(compila(typst, documento).length).toBeGreaterThan(0);
  });

  it("uma lista sem nada (sem figuras, ou sem tabelas) não sai; na APA, não existe", () => {
    const doc = curto([figura("a", "A")]);
    doc.abertura = { ...doc.abertura, blocos: [{ tipo: "listaDeIlustracoes" }, { tipo: "listaDeTabelas" }] };
    const typst = codigo(doc);
    expect(typst).toContain("LISTA DE ILUSTRAÇÕES");
    expect(typst).not.toContain("LISTA DE TABELAS");
    expect(codigo(doc, "apa.txt")).not.toContain("LISTA DE");
  });
});
