import { comOTitulo, trechosDoTitulo } from "../documento/titulo-com-forma";
import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { elementosDaAbertura } from "../forma/abertura";
import { lerArquivo, escreverArquivo } from "../arquivos/formato";
import { pecasDe, textoDe } from "../documento/lista";
import { nomeSemCaracteresProibidos } from "../arquivos/armazenamento";
import { dadosVazios, type DadosDoTrabalho } from "../documento/modelo";
import { blocosDoTipo } from "../documento/tipos-de-trabalho";
import {
  aberturaPadrao,
  dataDoCampo,
  dataParaCampo,
  elementosDaNorma,
  idiomaDoProximoResumo,
  lerAno,
  limparDados,
  palavrasChaveDoTexto,
  problemasDosDados,
  resumoDoAssistente,
  trabalhoNovo,
} from "./trabalho";

const abnt = carregarPerfil("abnt.txt").modelo;
const apa = carregarPerfil("apa.txt").modelo;
const dados = (p: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...dadosVazios(), titulo: "Um título", autores: ["Maria Silva"], ...p });

describe("elementos que ligam sozinhos", () => {
  it("ABNT: disciplina com capa e folha de rosto; estágio e TCC também com sumário; artigo com a página de título no alto do texto (R8f)", () => {
    const de = (t: DadosDoTrabalho["tipo"]) => aberturaPadrao(t, abnt).blocos.map((b) => b.tipo);
    expect(de("disciplina")).toEqual(["capa", "folhaDeRosto"]);
    expect(de("estagio")).toEqual(["capa", "folhaDeRosto", "sumario"]);
    expect(de("tcc")).toEqual(["capa", "folhaDeRosto", "sumario"]);
    expect(de("artigo")).toEqual(["paginaDeTitulo"]);
  });

  it("APA: só a página de título, em todos os tipos; nada de capa, folha de rosto ou sumário", () => {
    for (const t of ["disciplina", "estagio", "artigo", "tcc"] as const) {
      expect(aberturaPadrao(t, apa).blocos).toEqual([{ tipo: "paginaDeTitulo" }]);
    }
  });

  it("diz quais elementos cada norma tem", () => {
    expect(elementosDaNorma(abnt)).toMatchObject({ capa: true, folhaDeRosto: true, paginaDeTitulo: false, dedicatoria: true, sumario: true, resumo: true });
    expect(elementosDaNorma(apa)).toMatchObject({ capa: false, folhaDeRosto: false, paginaDeTitulo: true, dedicatoria: false, sumario: false, resumo: true });
  });
});

describe("dados do trabalho", () => {
  it("a aparência do título fica, com os mesmos espaços arrumados do texto (R27e-3)", () => {
    const com = comOTitulo(comOTitulo(dados({}), "titulo", [{ texto: "  Correlações   a " }, { formula: "\\sqrt{s}" }, { texto: "  em  p" }, { texto: "T", marcas: ["subscrito"] }, { texto: " " }]), "subtitulo", [{ texto: "em " }, { texto: "Homo  sapiens ", marcas: ["italico"] }]);
    const l = limparDados(com);
    expect(l.titulo).toBe("Correlações a √s em pT");
    expect(trechosDoTitulo(l)).toEqual([{ texto: "Correlações a " }, { formula: "\\sqrt{s}", legivel: "√s" }, { texto: " em p" }, { texto: "T", marcas: ["subscrito"] }]);
    expect(trechosDoTitulo(l, "subtitulo")).toEqual([{ texto: "em " }, { texto: "Homo sapiens", marcas: ["italico"] }]);
    expect(limparDados(l)).toEqual(l);
  });

  it("limpa espaços, tira autor em branco e campo vazio", () => {
    const l = limparDados(dados({ titulo: "  Um   título  ", autores: [" Maria  Silva ", "", "  "], subtitulo: "   ", curso: " Psicologia ", ano: 2026, natureza: "  \n " }));
    expect(l.titulo).toBe("Um título");
    expect(l.autores).toEqual(["Maria Silva"]);
    expect(l).not.toHaveProperty("subtitulo");
    expect(l).not.toHaveProperty("natureza");
    expect(l.curso).toBe("Psicologia");
    expect(l.ano).toBe(2026);
  });

  it("guarda o título curto e a nota do autor (etapa 3h): sem espaços sobrando, partes vazias saem", () => {
    const l = limparDados(dados({ tituloCurto: "  Escuta   no CAPS ", notaDoAutor: { orcid: " Ana https://orcid.org/1 ", vinculo: "  ", contato: "ana@exemplo.com\nItajaí" } }));
    expect(l.tituloCurto).toBe("Escuta no CAPS");
    expect(l.notaDoAutor).toEqual({ orcid: "Ana https://orcid.org/1", contato: "ana@exemplo.com\nItajaí" });
    expect(limparDados(dados({ tituloCurto: " ", notaDoAutor: { vinculo: " " } }))).not.toHaveProperty("notaDoAutor");
    expect(limparDados(dados({ tituloCurto: " " }))).not.toHaveProperty("tituloCurto");
  });

  it("não aceita ano que não é número", () => {
    expect(limparDados(dados({ ano: Number.NaN }))).not.toHaveProperty("ano");
    expect(lerAno("2026")).toBe(2026);
    expect(lerAno("")).toBeUndefined();
    expect(lerAno("20x6")).toBeNaN();
  });

  it("pede título e pelo menos um autor, em português simples", () => {
    expect(problemasDosDados(dados())).toEqual([]);
    expect(problemasDosDados(dados({ titulo: "  ", autores: [""] }))).toEqual(["Escreva o título do trabalho.", "Escreva o nome de pelo menos um autor."]);
    expect(problemasDosDados(dados({ ano: 12 }))[0]).toContain("ano");
  });

  it("palavras-chave: ponto e vírgula, vírgula ou linha; sem ponto final", () => {
    expect(palavrasChaveDoTexto("saúde mental; psicologia clínica,  estágio.\nclínica")).toEqual(["saúde mental", "psicologia clínica", "estágio", "clínica"]);
    expect(palavrasChaveDoTexto("  ")).toEqual([]);
  });

  it("resumo do assistente: pulado dá null; com texto, um parágrafo no idioma do trabalho", () => {
    expect(resumoDoAssistente("pt-BR", "  ", " ")).toBeNull();
    expect(resumoDoAssistente("pt-BR", "Este trabalho\n  estuda.", "a; b")).toEqual({ tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Este trabalho estuda." }]], palavrasChave: ["a", "b"] });
  });

  it("data do campo de data e de volta", () => {
    expect(dataDoCampo("2026-11-22")).toEqual({ ano: 2026, mes: 11, dia: 22 });
    expect(dataDoCampo("")).toBeUndefined();
    expect(dataParaCampo({ ano: 2026, mes: 3, dia: 5 })).toBe("2026-03-05");
    expect(dataParaCampo({ ano: 2026 })).toBe("");
  });

  it("o próximo resumo usa um idioma que ainda não tem", () => {
    expect(idiomaDoProximoResumo(["pt-BR"])).toBe("en");
    expect(idiomaDoProximoResumo(["pt-BR", "en"])).toBe("es");
  });
});

describe("trabalho novo", () => {
  it("monta o trabalho com os dados, a abertura do tipo e o resumo; o nome do arquivo é o título", () => {
    const resumo = resumoDoAssistente("pt-BR", "Resumo.", "x; y");
    const t = trabalhoNovo({ dados: dados({ tipo: "tcc", curso: "Psicologia", ano: 2026 }), resumo }, abnt, new Date("2026-11-22T12:00:00Z"));
    expect(t.nome).toBe("Um título");
    expect(t.modelo.identificacao.nome).toBe("ABNT");
    expect(t.documento.dados).toMatchObject({ tipo: "tcc", titulo: "Um título", autores: ["Maria Silva"], curso: "Psicologia", ano: 2026 });
    expect(pecasDe(t.documento)).toEqual([{ tipo: "capa" }, { tipo: "folhaDeRosto" }, resumo, { tipo: "sumario" }]);
    // R3g-4: o texto começa com as seções do tipo (antes da lista única, só com um parágrafo vazio).
    expect(textoDe(t.documento)).toEqual(blocosDoTipo("tcc"));
    expect(t.criadoEm).toBe("2026-11-22T12:00:00.000Z");
  });

  it("a partir de um arquivo (16a): o texto e as imagens trazidos entram no trabalho, que é lido de volta igual", async () => {
    const { abrirArquivo } = await import("../trazer/texto/abrir");
    const { imagemDosBytes } = await import("../editor/imagens");
    const { readFileSync } = await import("node:fs");
    const aberto = await abrirArquivo("com-linhas-em-branco.txt", new Uint8Array(readFileSync(`${process.cwd()}/testes/colar/com-linhas-em-branco.txt`)));
    if ("erro" in aberto) throw new Error(aberto.erro);
    const imagem = await imagemDosBytes(new Uint8Array([137, 80, 78, 71]), "png", "a.png");
    const blocos = [...aberto.trazido.blocos, { tipo: "figura" as const, imagem: imagem.id, titulo: [], fonte: [] }];
    const t = trabalhoNovo({ dados: dados({ titulo: aberto.titulo }), resumo: null, texto: { blocos, imagens: [imagem] } }, abnt);
    expect(t.nome).toBe("com linhas em branco");
    expect(textoDe(t.documento)).toEqual(blocos);
    expect(t.documento.imagens).toEqual([imagem]);
    const lido = lerArquivo(escreverArquivo(t));
    expect(lido.ok && lido.trabalho.documento).toEqual(t.documento);
  });

  it("pulando o resumo, não cria resumo vazio", () => {
    const t = trabalhoNovo({ dados: dados(), resumo: null }, apa);
    expect(pecasDe(t.documento)).toEqual([{ tipo: "paginaDeTitulo" }]);
  });

  it("o arquivo do trabalho novo é lido de volta igual, e a abertura gera os elementos da norma", () => {
    const t = trabalhoNovo({ dados: dados({ tipo: "estagio" }), resumo: resumoDoAssistente("pt-BR", "Texto.", "a") }, abnt);
    const lido = lerArquivo(escreverArquivo(t));
    expect(lido.ok).toBe(true);
    if (!lido.ok) return;
    expect(lido.trabalho.documento).toEqual(t.documento);
    const tipos = elementosDaAbertura(lido.trabalho.documento, abnt).map((e) => e.tipo);
    expect(tipos).toEqual(["capa", "folhaDeRosto", "resumo", "sumario"]);
  });

  it("título muito longo vira um nome de arquivo de até 80 letras", () => {
    expect(trabalhoNovo({ dados: dados({ titulo: "a".repeat(200) }), resumo: null }, abnt).nome).toHaveLength(80);
  });
});

describe("o nome do trabalho e o do arquivo saem do título que se lê (R27e-3)", () => {
  it("com fórmula: o código dela não vai para o nome, e o que o Windows recusa sai", () => {
    const d = comOTitulo(dados(), "titulo", [{ texto: "Decaimento " }, { formula: "K_L \\to \\pi^0 : \\frac{a}{b} < 1" }, { texto: "?" }]);
    const { nome } = trabalhoNovo({ dados: d, resumo: null }, abnt);
    expect(nome).toBe(d.titulo);
    expect(nome).not.toMatch(/[\\{}]/);
    const arquivo = nomeSemCaracteresProibidos(nome);
    expect(arquivo).not.toMatch(/[<>:"/\\|?*]/);
    expect(arquivo).toMatch(/^Decaimento K/);
  });

  it("o título comprido é cortado entre palavras, sem pontuação no fim (R27o-1, item 8)", () => {
    const nome = (titulo: string) => trabalhoNovo({ dados: dados({ titulo }), resumo: null }, abnt).nome;
    expect(nome("Estudo da produção de hádrons em colisões de íons pesados utilizando o detector Centauro de raios")).toBe("Estudo da produção de hádrons em colisões de íons pesados utilizando o detector");
    expect(nome(`${"a".repeat(39)} ${"b".repeat(38)}, e o resto`)).toBe(`${"a".repeat(39)} ${"b".repeat(38)}`);
    // A palavra que acaba bem no limite fica inteira, e o que cabe não muda.
    expect(nome(`${"a".repeat(40)} ${"b".repeat(39)} c`)).toBe(`${"a".repeat(40)} ${"b".repeat(39)}`);
    expect(nome("b".repeat(80))).toBe("b".repeat(80));
  });

  it("o corte em 80 letras não parte uma letra ao meio", () => {
    const { nome } = trabalhoNovo({ dados: dados({ titulo: `${"a".repeat(79)}𝒮 e o resto` }), resumo: null }, abnt);
    expect(nome).toBe(`${"a".repeat(79)}𝒮`);
  });
});
