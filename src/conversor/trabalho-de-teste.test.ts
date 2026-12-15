// O trabalho de teste do Apud (testes/trabalho-de-teste) continua abrindo no
// Apud e montando o PDF nas duas normas: se o formato ou os modelos mudarem,
// este teste avisa que é hora de rodar npm run trabalho-de-teste de novo.

import { describe, expect, it } from "vitest";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import { trabalhoDeTeste } from "../../scripts/trabalho-de-teste";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { textosDosBlocos } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { aberturaDoTrabalho, comAberturaDoTrabalho } from "../forma/abertura-na-lista";

describe("trabalho de teste do Apud", () => {
  const trabalho = trabalhoDeTeste();

  it("tem todos os elementos do Apud", () => {
    const { referencias, imagens } = trabalho.documento;
    const blocos = textoDe(trabalho.documento);
    const { abertura } = aberturaDoTrabalho(trabalho);
    const tipos = new Set(blocos.map((b) => b.tipo));
    for (const t of ["titulo", "paragrafo", "lista", "citacaoLonga", "figura", "tabela", "quebra", "referencias"]) expect(tipos).toContain(t);
    expect(new Set(blocos.flatMap((b) => (b.tipo === "titulo" ? [b.nivel] : [])))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(blocos.some((b) => b.tipo === "lista" && b.sequencia)).toBe(true);
    expect(blocos.some((b) => b.tipo === "lista" && !b.sequencia && b.itens.some((i) => i.subitens?.length))).toBe(true);
    expect(blocos.filter((b) => (b.tipo === "paragrafo" || b.tipo === "titulo") && b.excecoes).length).toBeGreaterThanOrEqual(5);
    const trechos = blocos.flatMap((b) => ("trechos" in b ? b.trechos : []));
    expect(new Set(trechos.flatMap((t) => ("marcas" in t ? (t.marcas ?? []) : [])))).toEqual(new Set(["negrito", "italico", "sobrescrito"]));
    expect(trechos.some((t) => "nota" in t)).toBe(true);
    expect(new Set(referencias.map((r) => r.tipo)).size).toBe(10);
    // As duas tabelas juntam células, alinham células e têm fio embaixo de uma linha (3f).
    const tabelas = blocos.flatMap((b) => (b.tipo === "tabela" && !b.especie ? [b] : []));
    expect(tabelas.map((t) => [t.cabecalho, !!t.juncoes?.length, !!t.alinhamentos?.length, !!t.fios?.length])).toEqual([
      [2, true, true, true],
      [2, true, true, true],
      [1, false, true, false],
    ]);
    // Etapa 3g: as partes depois do texto, as referências cruzadas (uma sem alvo) e as listas na abertura.
    expect(blocos.filter((b) => b.tipo === "apendice" || b.tipo === "anexo" || b.tipo === "glossario").map((b) => b.tipo)).toEqual(["glossario", "apendice", "apendice", "anexo"]);
    const alvos = textosDosBlocos(blocos).flatMap((ts) => ts.flatMap((t) => ("referenciaCruzada" in t ? [t.referenciaCruzada.alvo] : [])));
    expect(alvos).toEqual(["fluxo", "demandas", "mensal", "grafico", "semanas", "apagada"]);
    expect(blocos.flatMap((b) => (b.tipo === "figura" || b.tipo === "tabela" ? [b.id] : []))).toEqual(["fluxo", "demandas", "mensal", "atividades", "semanas", "grafico", "perguntas"]);
    // Etapa 3l-1: o quadro feito como tabela (duas colunas de 30% e 70%) e a tabela longa com a largura de cada coluna.
    expect(blocos.filter((b) => b.tipo === "tabela").map((b) => b.tipo === "tabela" && [b.id, b.especie ?? "tabela", b.larguras ?? null])).toEqual([
      ["mensal", "tabela", null],
      ["atividades", "quadro", [30, 70]],
      ["semanas", "tabela", [15, 9, 21, 18, 22]],
      ["perguntas", "tabela", null],
    ]);
    // As três ilustrações, a logo da capa (3c-2b) e a ficha catalográfica (3h), guardadas como as figuras.
    expect(imagens).toHaveLength(5);
    const capa = abertura.blocos[0];
    const logo = capa.tipo === "capa" && "faixas" in capa ? capa.faixas?.topo[0] : undefined;
    expect(logo?.tipo === "logo" && imagens.some((i) => i.id === logo.imagem && i.nome === "logo-universidade.png")).toBe(true);
    const ficha = abertura.blocos[2];
    expect(ficha.tipo === "fichaCatalografica" && imagens.some((i) => i.id === ficha.imagem && i.nome === "ficha-catalografica.png")).toBe(true);
    // Etapa 3h: o título curto e a nota do autor (saem na APA, como artigo).
    expect(trabalho.documento.dados.tituloCurto).toBeTruthy();
    expect(Object.keys(trabalho.documento.dados.notaDoAutor ?? {})).toEqual(["orcid", "declaracoes", "contato"]);
    expect(abertura.blocos.map((b) => b.tipo)).toEqual([
      "capa",
      "folhaDeRosto",
      "fichaCatalografica",
      // A página de título não: o trabalho de teste é um TCC em ABNT, que não a pede (paridade: se estivesse aqui, sairia no PDF).
      // Etapa 3j: a errata e a folha de aprovação.
      "errata",
      "folhaDeAprovacao",
      "dedicatoria",
      "agradecimentos",
      "epigrafe",
      "resumo",
      "resumo",
      "resumo",
      "listaDeIlustracoes",
      "listaDeTabelas",
      "listaDeSiglas",
      "listaDeSimbolos",
      "sumario",
    ]);
    expect(abertura.blocos.flatMap((b) => (b.tipo === "resumo" ? [b.idioma] : []))).toEqual(["pt-BR", "en", "es"]);
    // Etapa 3j: a data da aprovação e a banca, com a orientadora (o nome vem do campo Orientador).
    expect(trabalho.documento.dados.dataDeAprovacao).toEqual({ ano: 2026, mes: 12, dia: 10 });
    expect(trabalho.documento.dados.banca?.map((m) => (m.orientador ? "orientador" : m.nome))).toEqual(["orientador", "Carla Mendes", "Rafael Prado"]);
    // Etapa 3k-1b: a autora tem duas afiliações (o curso e o CAPS do estágio).
    expect(trabalho.documento.dados.afiliacoes?.map((a) => [a.texto, a.autores])).toEqual([
      ["Curso de Psicologia, Universidade do Vale do Itajaí", [0]],
      ["Centro de Atenção Psicossocial (CAPS II) de Itajaí", [0]],
    ]);
  });

  it("na ABNT, as afiliações não mudam a capa nem a folha de rosto; trocado para APA, a página de título mostra as duas, sem números", () => {
    const abnt = carregarNorma("abnt.txt");
    const semAfiliacoes = { ...trabalho.documento, dados: { ...trabalho.documento.dados, afiliacoes: undefined } };
    expect(documentoParaTypst(trabalho.documento, abnt.modelo, { csl: abnt.csl })).toBe(documentoParaTypst(semAfiliacoes, abnt.modelo, { csl: abnt.csl }));
    const apa = carregarNorma("apa.txt");
    const comPaginaDeTitulo = comAberturaDoTrabalho(trabalho, { ...aberturaDoTrabalho(trabalho).abertura, blocos: [{ tipo: "paginaDeTitulo" as const }] }).documento;
    const typst = documentoParaTypst(comPaginaDeTitulo, apa.modelo, { csl: apa.csl });
    expect(typst).toContain("Ana Beatriz Souza \\\nCurso de Psicologia\\, Universidade do Vale do Itajaí \\\nCentro de Atenção Psicossocial \\(CAPS II\\) de Itajaí");
    expect(typst).not.toContain("Souza#super[");
  });

  it("abre no Apud do jeito que foi gravado", () => {
    const lido = lerArquivo(escreverArquivo(trabalho));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.blocos).toEqual(trabalho.documento.blocos);
  });

  it.each(["abnt.txt", "apa.txt"])("monta o PDF em %s", (arquivo) => {
    const norma = carregarNorma(arquivo);
    const compilador = NodeCompiler.create({ workspace: process.cwd(), fontArgs: [{ fontPaths: ["public/fontes"] }] });
    mapearImagens(compilador, trabalho.documento);
    const r = compilador.compile({ mainFileContent: documentoParaTypst(trabalho.documento, norma.modelo, { csl: norma.csl }) });
    expect(r.result).toBeTruthy();
  });
});
