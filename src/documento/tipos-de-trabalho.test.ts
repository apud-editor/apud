// A lista única de tipos (R3g-4): um tipo, uma linha, e o resto do Apud pergunta à linha. Os 4 tipos de
// antes continuam fazendo o que faziam (os gabaritos não mudam); os novos fazem o que o Francisco escolheu:
// a resenha e o fichamento como o artigo; o estudo de caso, o relato de experiência e o projeto de pesquisa
// como o trabalho de disciplina; "Sem tipo" não liga nada e segue o modelo como um trabalho que não é artigo.

import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { gabaritoDo } from "../../scripts/word-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { naturezaDoTrabalho, modoProfissional } from "../forma/abertura";
import { formaDoDepois } from "../forma/depois";
import { comecaEmPaginaNova } from "../modelos/titulos";
import { aberturaPadrao, trabalhoNovo } from "../telas/trabalho";
import { perguntaDaTroca } from "../telas/troca-de-norma";
import { dadosVazios, documentoVazio, TIPOS_DE_TRABALHO, type Bloco, type DadosDoTrabalho, type TipoDeTrabalho } from "./modelo";
import { textoDe } from "./lista";
import { blocosDoTipo, comoArtigo, descricaoDoTipo, nomeDoTipo, TIPOS_DE_TRABALHO_DESCRITOS } from "./tipos-de-trabalho";

const abnt = carregarPerfil("abnt.txt").modelo;
const apa = carregarPerfil("apa.txt").modelo;

const COMO_ARTIGO: TipoDeTrabalho[] = ["artigo", "resenha", "fichamento"];
const COMO_DISCIPLINA: TipoDeTrabalho[] = ["disciplina", "estudoDeCaso", "relatoDeExperiencia", "estagio", "projetoDePesquisa", "tcc"];

const titulosDe = (blocos: Bloco[]) => blocos.flatMap((b) => (b.tipo === "titulo" ? [`${"#".repeat(b.nivel)} ${b.trechos.map((t) => ("texto" in t ? t.texto : "")).join("")}`] : b.tipo === "referencias" ? ["@referências"] : []));

describe("a lista", () => {
  it("tem os 10 tipos, na ordem da escolha 2, e cada tipo que o arquivo aceita tem uma linha só", () => {
    expect(TIPOS_DE_TRABALHO_DESCRITOS.map((t) => t.nome)).toEqual([
      "Sem tipo",
      "Artigo",
      "Trabalho de disciplina",
      "Estudo de caso",
      "Relato de experiência",
      "Relatório de estágio",
      "Projeto de pesquisa",
      "Resenha",
      "Fichamento",
      "TCC (monografia)",
    ]);
    expect([...TIPOS_DE_TRABALHO_DESCRITOS.map((t) => t.tipo)].sort()).toEqual([...TIPOS_DE_TRABALHO].sort());
    expect(nomeDoTipo("tcc")).toBe("TCC (monografia)");
  });

  it("os que se comportam como o artigo: o artigo, a resenha e o fichamento; “Sem tipo” não", () => {
    expect(TIPOS_DE_TRABALHO.filter(comoArtigo).sort()).toEqual([...COMO_ARTIGO].sort());
    expect(comoArtigo("semTipo")).toBe(false);
  });
});

describe("as seções que cada tipo traz", () => {
  it("o trabalho de disciplina e o relatório de estágio têm as seções aprovadas pelo Francisco", () => {
    expect(titulosDe(blocosDoTipo("disciplina"))).toEqual(["# Introdução", "# Desenvolvimento", "# Considerações finais", "@referências"]);
    expect(titulosDe(blocosDoTipo("estagio"))).toEqual(["# Introdução", "# O local do estágio", "# Atividades desenvolvidas", "# Discussão", "# Considerações finais", "@referências"]);
  });

  it("as dos esqueletos de antes chegam como estavam, com os níveis (a do estudo de caso, por exemplo)", () => {
    expect(titulosDe(blocosDoTipo("estudoDeCaso"))).toEqual([
      "# Introdução",
      "# Referencial teórico",
      "# Método",
      "## Tipo de estudo",
      "## Participante e contexto",
      "## Procedimentos",
      "## Cuidados éticos",
      "# Apresentação do caso",
      "## Identificação e queixa",
      "## História e contexto",
      "## Intervenção ou acompanhamento",
      "# Discussão",
      "# Considerações finais",
      "@referências",
    ]);
    expect(titulosDe(blocosDoTipo("resenha"))).toEqual(["# Referência da obra", "# Apresentação", "# Resumo do conteúdo", "# Análise crítica", "# Indicação"]);
  });

  it("cada título tem um parágrafo vazio embaixo, nenhum traz dica, e o texto termina num parágrafo", () => {
    for (const { tipo } of TIPOS_DE_TRABALHO_DESCRITOS) {
      const blocos = blocosDoTipo(tipo);
      blocos.forEach((b, i) => {
        if (b.tipo === "titulo") expect(blocos[i + 1]).toEqual({ tipo: "paragrafo", trechos: [] });
        expect(Object.keys(b)).not.toContain("dica");
      });
      if (blocos.length) expect(blocos.at(-1)).toEqual({ tipo: "paragrafo", trechos: [] });
    }
    expect(blocosDoTipo("semTipo")).toEqual([]);
  });

  it("o trabalho novo começa com as seções do tipo; “Sem tipo” começa com um parágrafo vazio, como antes", () => {
    const novo = (tipo: TipoDeTrabalho) => trabalhoNovo({ dados: { ...dadosVazios(), tipo, titulo: "T", autores: ["A"] }, resumo: null }, abnt);
    expect(textoDe(novo("fichamento").documento)).toEqual(blocosDoTipo("fichamento"));
    expect(textoDe(novo("semTipo").documento)).toEqual(textoDe(documentoVazio()));
  });
});

describe("o que liga sozinho na Abertura de um trabalho novo", () => {
  const de = (t: TipoDeTrabalho, modelo = abnt) => aberturaPadrao(t, modelo).blocos.map((b) => b.tipo);

  it("ABNT: como o artigo, a página de título no alto do texto (R8f); como o trabalho de disciplina, a capa e a folha de rosto (o estágio e o TCC, com o sumário)", () => {
    for (const t of COMO_ARTIGO) expect(de(t)).toEqual(["paginaDeTitulo"]);
    for (const t of ["disciplina", "estudoDeCaso", "relatoDeExperiencia", "projetoDePesquisa"] as const) expect(de(t)).toEqual(["capa", "folhaDeRosto"]);
    for (const t of ["estagio", "tcc"] as const) expect(de(t)).toEqual(["capa", "folhaDeRosto", "sumario"]);
  });

  it("APA: a página de título em todos os tipos, menos em “Sem tipo”", () => {
    for (const { tipo } of TIPOS_DE_TRABALHO_DESCRITOS) expect(de(tipo, apa)).toEqual(tipo === "semTipo" ? [] : ["paginaDeTitulo"]);
  });

  const semTitulo = { dados: dadosVazios(), texto: [] };

  it("“Sem tipo”: nada, em nenhuma norma; e a troca de norma não oferece nada para pôr", () => {
    expect([de("semTipo"), de("semTipo", apa)]).toEqual([[], []]);
    expect(perguntaDaTroca(aberturaPadrao("semTipo", abnt), apa, "semTipo", semTitulo)).toBeNull();
    // Um trabalho de disciplina que vai para a APA continua recebendo a página de título.
    expect(perguntaDaTroca(aberturaPadrao("estudoDeCaso", abnt), apa, "estudoDeCaso", semTitulo)?.comecaCom.map((i) => i.tipo)).toEqual(["paginaDeTitulo"]);
  });
});

describe("o que o tipo muda no motor (o PDF e o Word)", () => {
  it("a página nova “menos em artigo” do Título 1 e da lista de referências na ABNT", () => {
    for (const t of TIPOS_DE_TRABALHO) {
      expect(comecaEmPaginaNova(abnt, 1, t)).toBe(!COMO_ARTIGO.includes(t));
      expect(formaDoDepois(abnt).comecaEmPaginaNova({ tipo: "referencias" }, t)).toBe(!COMO_ARTIGO.includes(t));
    }
  });

  // Um texto sem Abertura, com títulos e a lista: a resenha sai como o artigo, e o estudo de caso como o trabalho
  // de disciplina, letra por letra, no Typst (o PDF) e no Word.
  const doc = (tipo: TipoDeTrabalho) => {
    const d = documentoVazio();
    d.dados = { ...dadosVazios(), tipo, titulo: "Um título", autores: ["Maria Silva"] };
    d.blocos = [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] },
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Discussão" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Outro parágrafo." }] },
      { tipo: "referencias" },
    ];
    return d;
  };
  const typst = (tipo: TipoDeTrabalho) => documentoParaTypstComLista(doc(tipo), abnt, { titulo: "Um título" });
  const word = (tipo: TipoDeTrabalho) => gabaritoDo({ doc: doc(tipo), modelo: abnt, opcoes: { titulo: "Um título" } });

  it("no Typst: os que são como o artigo saem iguais ao artigo; os outros, iguais ao trabalho de disciplina; e os dois jeitos são diferentes", () => {
    expect(typst("artigo")).not.toBe(typst("disciplina"));
    for (const t of COMO_ARTIGO) expect(typst(t)).toBe(typst("artigo"));
    for (const t of [...COMO_DISCIPLINA, "semTipo" as const]) expect(typst(t)).toBe(typst("disciplina"));
  });

  it("no Word: a resenha sai igual ao artigo, e o estudo de caso e “Sem tipo”, iguais ao trabalho de disciplina", async () => {
    const [artigo, disciplina, resenha, estudo, semTipo] = await Promise.all([word("artigo"), word("disciplina"), word("resenha"), word("estudoDeCaso"), word("semTipo")]);
    expect(artigo).not.toBe(disciplina);
    expect([resenha, estudo, semTipo]).toEqual([artigo, disciplina, disciplina]);
  }, 60_000);
});

describe("a natureza, o rótulo de quem orienta e o modo profissional da APA", () => {
  const d = (p: Partial<DadosDoTrabalho>): DadosDoTrabalho => ({ ...dadosVazios(), titulo: "T", autores: ["A"], disciplina: "Psicopatologia", curso: "Psicologia", instituicao: "Universidade do Vale do Itajaí", ...p });

  it("os 4 tipos de antes: a mesma frase de antes", () => {
    expect(naturezaDoTrabalho(d({ tipo: "disciplina" }))).toBe("Trabalho apresentado à disciplina de Psicopatologia, do curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para aprovação na disciplina.");
    expect(naturezaDoTrabalho(d({ tipo: "disciplina", disciplina: undefined }))).toBe("Trabalho apresentado ao curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para aprovação.");
    expect(naturezaDoTrabalho(d({ tipo: "estagio" }))).toBe("Relatório de estágio apresentado ao curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para aprovação no estágio.");
    expect(naturezaDoTrabalho(d({ tipo: "artigo" }))).toBe("Artigo apresentado ao curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para aprovação.");
    expect(naturezaDoTrabalho(d({ tipo: "tcc" }))).toBe("Trabalho de Conclusão de Curso apresentado ao curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para a conclusão do curso.");
  });

  it("os novos são entregues numa disciplina: a frase diz qual, com o nome do tipo", () => {
    expect(naturezaDoTrabalho(d({ tipo: "resenha" }))).toBe("Resenha apresentada à disciplina de Psicopatologia, do curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para aprovação na disciplina.");
    expect(naturezaDoTrabalho(d({ tipo: "estudoDeCaso", disciplina: undefined }))).toBe("Estudo de caso apresentado ao curso de Psicologia da Universidade do Vale do Itajaí, como requisito parcial para aprovação.");
    for (const t of ["semTipo", "estudoDeCaso", "relatoDeExperiencia", "projetoDePesquisa", "resenha", "fichamento"] as const) {
      expect(descricaoDoTipo(t).deDisciplina).toBe(true);
      expect(naturezaDoTrabalho(d({ tipo: t }))).toMatch(/^\S.* à disciplina de Psicopatologia, .*na disciplina\.$/);
    }
  });

  it("o modo profissional da APA continua só do artigo (a resenha e o fichamento de um estudante ficam no modo estudante)", () => {
    for (const t of TIPOS_DE_TRABALHO) expect(modoProfissional(apa, d({ tipo: t }))).toBe(t === "artigo");
  });
});
