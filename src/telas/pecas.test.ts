// As peças da capa e da folha de rosto na tela (3c-2), sem tela: mover entre as
// faixas, onde a peça cai ao arrastar, pôr e apagar, "escrever diferente só
// aqui", o ⚙ da peça e o desfazer da arrumação.

import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type FaixasDaFolha, type FolhaMontada, type Imagem, type PecaDaFolha } from "../documento/modelo";
import { escreverTodos } from "../editor/janelinha";
import { estilosEmbutidos } from "../modelos/embutidos";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { normaDoTrabalho } from "../modelos/norma";
import { faixasDaFolha } from "./abertura";
import {
  alturaDaLinhaNaFolha,
  apagarPeca,
  camposQueFaltam,
  comFaixas,
  copiaDasFaixas,
  escritaDasFaixasNoModelo,
  escreverNaPeca,
  escreverSoEstaPeca,
  lacunaAoMoverPeca,
  lacunaDaSolturaNaFolha,
  lacunaNaFaixa,
  linhasDaPeca,
  linhasDoEngrenagemDaPeca,
  comALogoTrocada,
  comASegundaLogoNasFolhas,
  logosDoTrabalho,
  porLogo,
  moverPeca,
  nomeDaPeca,
  nomeDoCampo,
  origemDaPeca,
  pecaFicaNoMesmoLugar,
  pecaSemExcecoes,
  porPeca,
  temLogo,
  voltarAoDado,
  type FaixaMedida,
} from "./pecas";

const abnt = carregarPerfil("abnt.txt").modelo;
const d = (campo: string): PecaDaFolha => ({ tipo: "dado", campo: campo as never });
const nomes = (f: FaixasDaFolha) => ({
  topo: f.topo.map((p) => nomeDaPeca(p)),
  meio: f.meio.map((p) => nomeDaPeca(p)),
  pe: f.pe.map((p) => nomeDaPeca(p)),
});
const capaDaAbnt = () => copiaDasFaixas(abnt, "capa", undefined);

describe("mover peças entre as faixas", () => {
  it("leva uma peça para outra faixa, ou para outro lugar na mesma faixa", () => {
    const f = capaDaAbnt();
    expect(nomes(f)).toEqual({ topo: ["Instituição", "Curso", "Autor"], meio: ["Título", "Subtítulo"], pe: ["Cidade", "Ano"] });
    // O autor do Topo para o começo do Pé.
    expect(nomes(moverPeca(f, { faixa: "topo", indice: 2 }, { faixa: "pe", antes: 0 })!)).toEqual({
      topo: ["Instituição", "Curso"],
      meio: ["Título", "Subtítulo"],
      pe: ["Autor", "Cidade", "Ano"],
    });
    // A instituição para depois do curso (a lacuna 2 fica antes do autor).
    expect(nomes(moverPeca(f, { faixa: "topo", indice: 0 }, { faixa: "topo", antes: 2 })!).topo).toEqual(["Curso", "Instituição", "Autor"]);
    // O original não muda.
    expect(nomes(f).topo).toEqual(["Instituição", "Curso", "Autor"]);
  });

  it("soltar logo acima ou logo abaixo da própria peça não muda nada", () => {
    const f = capaDaAbnt();
    expect(pecaFicaNoMesmoLugar({ faixa: "meio", indice: 1 }, { faixa: "meio", antes: 1 })).toBe(true);
    expect(pecaFicaNoMesmoLugar({ faixa: "meio", indice: 1 }, { faixa: "meio", antes: 2 })).toBe(true);
    expect(moverPeca(f, { faixa: "meio", indice: 1 }, { faixa: "meio", antes: 2 })).toBeNull();
    expect(moverPeca(f, { faixa: "meio", indice: 1 }, { faixa: "pe", antes: 9 })).toBeNull();
  });

  it("subir e descer passam de uma faixa para a outra; o começo do Topo e o fim do Pé param", () => {
    const f = capaDaAbnt();
    expect(lacunaAoMoverPeca(f, { faixa: "meio", indice: 0 }, "cima")).toEqual({ faixa: "topo", antes: 3 });
    expect(lacunaAoMoverPeca(f, { faixa: "meio", indice: 1 }, "baixo")).toEqual({ faixa: "pe", antes: 0 });
    expect(lacunaAoMoverPeca(f, { faixa: "meio", indice: 0 }, "baixo")).toEqual({ faixa: "meio", antes: 2 });
    expect(lacunaAoMoverPeca(f, { faixa: "topo", indice: 0 }, "cima")).toBeNull();
    expect(lacunaAoMoverPeca(f, { faixa: "pe", indice: 1 }, "baixo")).toBeNull();
    // Numa faixa vazia, subir do Pé vai para o Meio vazio.
    const semMeio = { ...f, meio: [] };
    expect(lacunaAoMoverPeca(semMeio, { faixa: "pe", indice: 0 }, "cima")).toEqual({ faixa: "meio", antes: 0 });
  });

  it("“Mover para o Topo / Meio / Pé” leva ao fim da outra faixa", () => {
    const f = capaDaAbnt();
    expect(lacunaNaFaixa(f, { faixa: "meio", indice: 0 }, "pe")).toEqual({ faixa: "pe", antes: 2 });
    expect(lacunaNaFaixa(f, { faixa: "meio", indice: 0 }, "meio")).toBeNull();
  });
});

describe("arrastar: onde a peça cai", () => {
  // Topo de 0 a 100 com duas peças; Meio vazio de 120 a 160; Pé de 200 a 260 com uma peça.
  const medidas: FaixaMedida[] = [
    { faixa: "topo", topo: 0, base: 100, pecas: [{ topo: 10, base: 40 }, { topo: 50, base: 80 }] },
    { faixa: "meio", topo: 120, base: 160, pecas: [] },
    { faixa: "pe", topo: 200, base: 260, pecas: [{ topo: 210, base: 240 }] },
  ];

  it("a faixa sob o mouse, ou a mais perto; dentro dela, a lacuna pela metade da peça", () => {
    expect(lacunaDaSolturaNaFolha(medidas, 20)).toEqual({ faixa: "topo", antes: 0 });
    expect(lacunaDaSolturaNaFolha(medidas, 70)).toEqual({ faixa: "topo", antes: 2 });
    expect(lacunaDaSolturaNaFolha(medidas, 140)).toEqual({ faixa: "meio", antes: 0 });
    expect(lacunaDaSolturaNaFolha(medidas, 112)).toEqual({ faixa: "meio", antes: 0 });
    expect(lacunaDaSolturaNaFolha(medidas, 400)).toEqual({ faixa: "pe", antes: 1 });
    expect(lacunaDaSolturaNaFolha(medidas, -50)).toEqual({ faixa: "topo", antes: 0 });
    expect(lacunaDaSolturaNaFolha([], 10)).toBeNull();
  });

  it("a linha de mel fica entre as peças, nas pontas, ou no meio da faixa vazia", () => {
    expect(alturaDaLinhaNaFolha(medidas, { faixa: "topo", antes: 1 })).toBe(45);
    expect(alturaDaLinhaNaFolha(medidas, { faixa: "topo", antes: 0 })).toBe(7);
    expect(alturaDaLinhaNaFolha(medidas, { faixa: "topo", antes: 2 })).toBe(83);
    expect(alturaDaLinhaNaFolha(medidas, { faixa: "meio", antes: 0 })).toBe(140);
  });
});

describe("pôr, apagar e escrever nas peças", () => {
  it("“+ Peça” oferece os dados que faltam na folha, na ordem da lista (todas as peças, em qualquer folha: paridade)", () => {
    expect(camposQueFaltam(capaDaAbnt())).toEqual([
      "natureza",
      "orientador",
      "disciplina",
      "afiliacao",
      "dataDeEntrega",
      "notaDoAutor",
      "dataDeAprovacao",
      "banca",
      // 3n-1b (decisão 38, itens 2 e 9).
      "areaDeConcentracao",
      "datasDeSubmissaoEAprovacao",
      "tituloEmOutroIdioma",
      "identificacaoEDisponibilidade",
    ]);
    expect(camposQueFaltam({ topo: [], meio: [], pe: [] })).toHaveLength(19);
    expect(nomeDoCampo("autores")).toBe("Autor");
  });

  it("a peça nova vai para o fim da faixa; apagar tira só ela", () => {
    const { faixas, lugar } = porPeca(capaDaAbnt(), "meio", { tipo: "texto", texto: "Volume 1" });
    expect(lugar).toEqual({ faixa: "meio", indice: 2 });
    expect(nomes(faixas).meio).toEqual(["Título", "Subtítulo", "Texto a mais"]);
    expect(nomes(apagarPeca(faixas, { faixa: "meio", indice: 0 })).meio).toEqual(["Subtítulo", "Texto a mais"]);
    // A logo entra no começo da faixa.
    const comLogo = porPeca(faixas, "topo", { tipo: "logo", imagem: "x" }, 0);
    expect([comLogo.lugar, nomes(comLogo.faixas).topo]).toEqual([{ faixa: "topo", indice: 0 }, ["Logo", "Instituição", "Curso", "Autor"]]);
  });

  it("escrever: o texto a mais em branco sai; o dado em branco volta ao dado do trabalho", () => {
    expect(escreverNaPeca({ tipo: "texto", texto: "x" }, "  Programa de\n  Pós-Graduação  \n\n")).toEqual({ tipo: "texto", texto: "Programa de\nPós-Graduação" });
    expect(escreverNaPeca({ tipo: "texto", texto: "x" }, "   ")).toBeNull();
    expect(escreverNaPeca(d("instituicao"), "UNIVERSIDADE  X")).toEqual({ tipo: "dado", campo: "instituicao", texto: "UNIVERSIDADE X" });
    expect(escreverNaPeca({ tipo: "dado", campo: "instituicao", texto: "U", excecoes: { tamanho: "14 pt" } }, "")).toEqual({
      tipo: "dado",
      campo: "instituicao",
      excecoes: { tamanho: "14 pt" },
    });
    expect(voltarAoDado({ tipo: "dado", campo: "ano", texto: "MMXXVI" })).toEqual(d("ano"));
  });

  it("a folha guarda as faixas; igual à do modelo, o campo sai", () => {
    const capa: FolhaMontada = { tipo: "capa" };
    const mudadas = moverPeca(capaDaAbnt(), { faixa: "topo", indice: 2 }, { faixa: "pe", antes: 0 })!;
    const arrumada = comFaixas(capa, mudadas, abnt);
    expect(arrumada.faixas).toEqual(mudadas);
    const devolvida = moverPeca(mudadas, { faixa: "pe", indice: 0 }, { faixa: "topo", antes: 2 })!;
    expect(comFaixas(arrumada, devolvida, abnt)).toEqual({ tipo: "capa" });
    expect(comFaixas(arrumada, undefined, abnt)).toEqual({ tipo: "capa" });
  });
});

describe("as peças na tela", () => {
  it("mostra o texto a mais, a logo e o dado escrito só aqui, com o lugar de cada um; as três faixas aparecem", () => {
    const faixas: FaixasDaFolha = {
      topo: [{ tipo: "logo", imagem: "abc" }, { tipo: "dado", campo: "instituicao", texto: "UNIVERSIDADE\nCentro", excecoes: { tamanho: "14 pt" } }],
      meio: [],
      pe: [{ tipo: "texto", texto: "Volume 1" }],
    };
    const f = faixasDaFolha("capa", { ...dadosVazios(), titulo: "T", instituicao: "Univ" }, abnt, false, faixas);
    expect(f.map((x) => [x.nome, x.pecas.length])).toEqual([
      ["Topo", 2],
      ["Meio", 0],
      ["Pé", 1],
    ]);
    expect(f[0].pecas[0]).toMatchObject({ tipo: "logo", imagem: "abc", lugar: { faixa: "topo", indice: 0 } });
    expect(f[0].pecas[1]).toMatchObject({ tipo: "dado", campo: "instituicao", soAqui: true, valor: "UNIVERSIDADE; Centro", editavel: "UNIVERSIDADE\nCentro", excecoes: ["tamanho"] });
    expect(f[2].pecas[0]).toMatchObject({ tipo: "texto", rotulo: "Texto a mais", valor: "Volume 1", lugar: { faixa: "pe", indice: 0 } });
  });
});

describe("o ⚙ da peça", () => {
  const titulo = d("titulo");

  // R6m-1: o ⚙ da peça mostra só posição, tamanho e destaque; o resto vai para as "Opções avançadas…".
  it("R6m-1: o ⚙ da peça fica com posição, tamanho e destaque; o resto sai da janelinha mas continua no elemento", () => {
    const doEngrenagem = (campo: Parameters<typeof d>[0]) => linhasDoEngrenagemDaPeca(linhasDaPeca(abnt, d(campo), "este")).map((l) => l.rotulo);
    expect(doEngrenagem("autores")).toEqual(["Posição na página", "Negrito", "Itálico", "Sublinhado", "Maiúsculas", "Tamanho"]);
    // O que a Univali pôs no caminho curto (subtítulo, cidade antes da data, função e instituição da banca) saiu da janelinha…
    for (const campo of ["titulo", "dataDeAprovacao", "banca"] as const) {
      const todas = linhasDaPeca(abnt, d(campo), "este").map((l) => l.rotulo);
      const ficam = doEngrenagem(campo);
      expect(ficam).not.toContain("Espaço antes");
      expect(ficam).not.toContain("Afastar da peça de cima");
      expect(ficam).not.toContain("Subtítulo");
      expect(ficam).not.toContain("Cidade antes da data");
      expect(ficam).not.toContain("Função");
      // …mas continuam em `linhasDaPeca` (a fonte das Opções avançadas): nada se perdeu.
      expect(todas.length).toBeGreaterThan(ficam.length);
    }
    expect(linhasDaPeca(abnt, d("titulo"), "este").map((l) => l.rotulo)).toEqual(expect.arrayContaining(["Espaço antes", "Afastar da peça de cima", "Subtítulo"]));
  });

  it("3n-4b: o título, a data de aprovação e a banca ganham as linhas da Univali, sempre para todos os iguais", () => {
    const rotulos = (campo: Parameters<typeof d>[0]) => linhasDaPeca(abnt, d(campo), "este").map((l) => l.rotulo);
    expect(rotulos("titulo")).toContain("Subtítulo");
    expect(rotulos("dataDeAprovacao")).toContain("Cidade antes da data");
    expect(rotulos("banca")).toEqual(expect.arrayContaining(["Função", "Instituição"]));
    // As outras peças não ganham nada.
    expect(rotulos("autores")).not.toContain("Subtítulo");
    // A regra não tem "só esta peça": a escolha carrega o elemento, para o ⚙ escrever em "todos", com "este" ou não.
    const subtitulo = linhasDaPeca(abnt, d("titulo"), "este").find((l) => l.rotulo === "Subtítulo")!;
    expect(subtitulo.opcoes.map((o) => [o.rotulo, o.ativa, o.todosEm])).toEqual([
      ["Na mesma linha", true, "abertura.pecas.titulo"],
      ["Na linha de baixo", false, "abertura.pecas.titulo"],
    ]);
    expect(subtitulo.opcoes[1].escrita).toEqual([["subtítulo", "na linha de baixo"]]);
    const banca = linhasDaPeca(abnt, d("banca"), "todos").find((l) => l.rotulo === "Função")!;
    expect(banca.opcoes.map((o) => [o.rotulo, o.escrita[0][1]])).toEqual([
      ["Na linha do nome", "na linha do nome"],
      ["Na linha de baixo", "na linha de baixo"],
    ]);
    const cidade = linhasDaPeca(abnt, d("dataDeAprovacao"), "este").find((l) => l.rotulo === "Cidade antes da data")!;
    expect(cidade.forma).toBe("chave");
    expect(cidade.opcoes[0]).toMatchObject({ ativa: false, escrita: [["cidade antes da data", "sim"]], todosEm: "abertura.pecas.dataDeAprovacao" });
  });

  it("3n-4b: escolher a linha de baixo para o subtítulo (todos os iguais) faz a linha acender no modelo do trabalho", () => {
    const r = escreverTodos(abnt, {}, "abertura.pecas.titulo", [["subtítulo", "na linha de baixo"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(r.ajustes).toEqual({ "Abertura › Peças › Título › subtítulo": "na linha de baixo" });
    const doTrabalho = normaDoTrabalho(abnt, estilosEmbutidos(), r.ajustes).modelo;
    const ativa = linhasDaPeca(doTrabalho, d("titulo"), "este").find((l) => l.rotulo === "Subtítulo")!.opcoes.find((o) => o.ativa)?.rotulo;
    expect(ativa).toBe("Na linha de baixo");
  });

  it("mostra a forma que vale: o título em negrito, centralizado, sem espaço antes", () => {
    const linhas = linhasDaPeca(abnt, titulo, "este");
    const ativo = (rotulo: string) => linhas.find((l) => l.rotulo === rotulo)!.opcoes.filter((o) => o.ativa).map((o) => o.rotulo);
    expect(linhas.map((l) => l.rotulo)).toEqual(["Posição na página", "Negrito", "Itálico", "Sublinhado", "Maiúsculas", "Tamanho", "Espaço antes", "Afastar da peça de cima", "Subtítulo"]);
    expect(ativo("Posição na página")).toEqual(["Ao centro"]);
    expect(ativo("Negrito")).toEqual(["Negrito"]);
    expect(ativo("Itálico")).toEqual([]);
    expect(ativo("Tamanho")).toEqual(["12"]);
    expect(ativo("Espaço antes")).toEqual(["Nenhum"]);
    expect(linhasDaPeca(abnt, d("autores"), "este").find((l) => l.rotulo === "Afastar da peça de cima")!.opcoes[0].ativa).toBe(true);
  });

  it("a logo tem a largura, e não o destaque nem o tamanho da letra; posição sem “do meio para a direita”", () => {
    const linhas = linhasDaPeca(abnt, { tipo: "logo", imagem: "x" }, "este");
    expect(linhas.map((l) => l.rotulo)).toEqual(["Posição na página", "Largura da logo", "Lugar das logos", "Espaço antes", "Afastar da peça de cima"]);
    expect(linhas[0].opcoes.map((o) => o.rotulo)).toEqual(["À esquerda", "Ao centro", "À direita"]);
    expect(linhas[1].opcoes.find((o) => o.ativa)?.rotulo).toBe("3 cm");
  });

  it("o espaço antes da peça tem meia linha, e um valor da pessoa acende o Personalizar… (4b-5)", () => {
    const linhaDoEspaco = (peca: PecaDaFolha) => linhasDaPeca(abnt, peca, "este").find((l) => l.rotulo === "Espaço antes")!;
    expect(linhaDoEspaco(titulo).opcoes.map((o) => o.rotulo)).toEqual(["Nenhum", "½ linha", "1 linha", "2 linhas", "3 linhas"]);
    expect(linhaDoEspaco(titulo).personalizar?.ativo).toBe(false);
    for (const [escrito, botao] of [["meia linha", "½ linha"], ["2 linhas", "2 linhas"]]) {
      const l = linhaDoEspaco({ ...titulo, excecoes: { "espaço antes": escrito } } as PecaDaFolha);
      expect(l.opcoes.filter((o) => o.ativa).map((o) => o.rotulo), escrito).toEqual([botao]);
    }
    // 6 pt e 1,5 linha não são de nenhum botão: acendem o Personalizar…, com o valor.
    for (const escrito of ["6 pt", "1,5 linha"]) {
      const l = linhaDoEspaco({ ...titulo, excecoes: { "espaço antes": escrito } } as PecaDaFolha);
      expect(l.opcoes.some((o) => o.ativa), escrito).toBe(false);
      expect(l.personalizar).toMatchObject({ ativo: true, resumo: escrito });
    }
    // A logo e o tamanho da letra também têm o Personalizar…, em cm e em pt.
    const logo = linhasDaPeca(abnt, { tipo: "logo", imagem: "x" }, "este").find((l) => l.rotulo === "Largura da logo")!;
    expect(logo.personalizar?.campos[0]).toMatchObject({ propriedade: "largura", unidade: "cm" });
    expect(linhasDaPeca(abnt, titulo, "este").find((l) => l.rotulo === "Tamanho")!.personalizar?.campos[0]).toMatchObject({ propriedade: "tamanho", unidade: "pt" });
  });

  it("“só esta” escreve a exceção na peça; o igual ao modelo não vira exceção; o aviso de norma vem junto", () => {
    const r = escreverSoEstaPeca(abnt, titulo, [["tamanho", "14 pt"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(r.peca).toEqual({ ...titulo, excecoes: { tamanho: "14 pt" } });
    expect(r.avisos[0]).toContain("A ABNT pede “12 pt”");
    const italico = linhasDaPeca(abnt, r.peca, "este").find((l) => l.rotulo === "Itálico")!.opcoes[0].escrita;
    const r2 = escreverSoEstaPeca(abnt, r.peca, italico);
    if (!r2.ok) throw new Error(r2.erro);
    expect(r2.peca.excecoes).toEqual({ tamanho: "14 pt", destaque: "negrito, itálico" });
    expect(linhasDaPeca(abnt, r2.peca, "este").filter((l) => l.deExcecao).map((l) => l.rotulo)).toEqual(["Negrito", "Itálico", "Sublinhado", "Maiúsculas", "Tamanho"]);
    const igual = escreverSoEstaPeca(abnt, r2.peca, [["tamanho", "12 pt"]]);
    expect(igual.ok && igual.peca.excecoes).toEqual({ destaque: "negrito, itálico" });
    expect(pecaSemExcecoes({ ...r2.peca, tipo: "dado", campo: "titulo", texto: "Só aqui" } as PecaDaFolha)).toEqual({ tipo: "dado", campo: "titulo", texto: "Só aqui" });
    expect(origemDaPeca(abnt, r2.peca, "este", "ABNT")).toBe("Só nesta peça: destaque, tamanho. O resto vem do modelo.");
  });

  it("em “todos os iguais”, a peça mostra o valor do elemento (sem a exceção dela), e a escolha vale para as duas folhas", () => {
    const comExcecao: PecaDaFolha = { ...titulo, excecoes: { posição: "à esquerda" } };
    const pos = (aplicarA: "todos" | "este", m = abnt) => linhasDaPeca(m, comExcecao, aplicarA)[0].opcoes.find((o) => o.ativa)?.rotulo;
    expect([pos("este"), pos("todos")]).toEqual(["À esquerda", "Ao centro"]);
    const r = escreverTodos(abnt, {}, "abertura.pecas.titulo", [["posição", "à direita"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(r.ajustes).toEqual({ "Abertura › Peças › Título › posição": "à direita" });
  });

  it("o texto a mais aceita “só esta” de destaque e tamanho, mas não a largura da logo", () => {
    expect(escreverSoEstaPeca(abnt, { tipo: "texto", texto: "x" }, [["destaque", "itálico"]]).ok).toBe(true);
    expect(escreverSoEstaPeca(abnt, { tipo: "texto", texto: "x" }, [["largura", "4 cm"]]).ok).toBe(false);
  });
});

// "Todos os iguais" numa peça muda a forma no modelo do trabalho (as escolhas), nas duas folhas.
it("a escolha do trabalho chega à peça pela mesma herança do PDF", () => {
  const r = escreverTodos(abnt, {}, "abertura.pecas.titulo", [["tamanho", "16 pt"]]);
  if (!r.ok) throw new Error(r.erro);
  const doTrabalho = normaDoTrabalho(abnt, estilosEmbutidos(), r.ajustes).modelo;
  expect(linhasDaPeca(doTrabalho, d("titulo"), "todos").find((l) => l.rotulo === "Tamanho")!.opcoes.find((o) => o.ativa)?.rotulo).toBe("16");
  expect(origemDaPeca(doTrabalho, d("titulo"), "todos", "ABNT")).toContain("Título");
});

describe("a logo do trabalho", () => {
  const logo = (imagem: string, excecoes?: Record<string, string>): PecaDaFolha => ({ tipo: "logo", imagem, ...(excecoes ? { excecoes } : {}) });
  const comLogo = (imagem: string, excecoes?: Record<string, string>): FaixasDaFolha => ({ topo: [logo(imagem, excecoes), d("instituicao")], meio: [d("titulo")], pe: [d("ano")] });

  it("“+ Logo” usa as imagens das outras folhas, cada uma uma vez, na ordem delas", () => {
    const a: Abertura = { ...aberturaVazia(), blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto", faixas: comLogo("abc") }, { tipo: "folhaDeAprovacao", faixas: { topo: [logo("abc"), logo("def")], meio: [], pe: [] } }] };
    expect(logosDoTrabalho(a)).toEqual(["abc", "def"]);
    expect(logosDoTrabalho({ ...aberturaVazia(), blocos: [{ tipo: "capa" }] })).toEqual([]);
    expect(temLogo(capaDaAbnt())).toBe(false);
  });

  it("a primeira entra onde a pessoa clicou; a segunda, ao lado dela, de onde quer que seja o clique (R27o-4)", () => {
    const uma = porLogo(capaDaAbnt(), "pe", 1, "a");
    expect(uma.lugar).toEqual({ faixa: "pe", indice: 1 });
    expect(uma.faixas.pe[1]).toEqual(logo("a"));
    const duas = porLogo(uma.faixas, "topo", 0, "b");
    expect(duas.lugar).toEqual({ faixa: "pe", indice: 2 });
    expect(duas.faixas.pe.slice(1, 3)).toEqual([logo("a"), { ...logo("b"), aoLado: true }]);
    expect(duas.faixas.topo).toEqual(capaDaAbnt().topo);
  });

  it("tirar a primeira e pôr de novo devolve a primeira ao lugar dela; no modelo, as duas continuam diferentes", () => {
    const duas = porLogo(porLogo(capaDaAbnt(), "topo", 0, "a").faixas, "topo", 0, "b").faixas;
    const semAPrimeira = { ...duas, topo: duas.topo.filter((p) => !(p.tipo === "logo" && p.imagem === "a")) };
    const deNovo = porLogo(semAPrimeira, "pe", 0, "a");
    expect(deNovo.faixas).toEqual(duas);
    expect(deNovo.lugar).toEqual({ faixa: "topo", indice: 0 });
    const r = escritaDasFaixasNoModelo(deNovo.faixas, abnt, "capa");
    expect(r.ok && r.escrita[0][1]).toMatch(/^logo, segunda logo, /);
  });

  it("cada uma guarda a sua largura: a segunda usa a dela, e a exceção não se mistura com a da primeira", () => {
    const segunda = { ...logo("b"), aoLado: true as const };
    expect(linhasDaPeca(abnt, logo("a"), "este").find((l) => l.rotulo === "Largura da logo")!.propriedades).toEqual(["largura"]);
    const todos = escreverTodos(abnt, {}, "abertura.pecas.logo", [["largura", "5 cm"]]);
    if (!todos.ok) throw new Error(todos.erro);
    const m = normaDoTrabalho(abnt, estilosEmbutidos(), todos.ajustes).modelo;
    const ativa = (p: PecaDaFolha) => linhasDaPeca(m, p, "este").find((l) => l.rotulo === "Largura da logo")!.opcoes.find((o) => o.ativa)?.rotulo;
    expect([ativa(logo("a")), ativa(segunda)]).toEqual(["5 cm", "3 cm"]);
    const r = escreverSoEstaPeca(m, segunda, [["largura da segunda logo", "5 cm"]]);
    expect(r.ok && r.peca.excecoes).toEqual({ "largura da segunda logo": "5 cm" });
  });

  it("o lugar da linha das logos vale para todas, e a distância só aparece perto da beira", () => {
    const rotulos = (m: typeof abnt) => linhasDaPeca(m, logo("a"), "este").map((l) => l.rotulo);
    expect(rotulos(abnt)).toContain("Lugar das logos");
    expect(rotulos(abnt)).not.toContain("Até a beira");
    expect(linhasDaPeca(abnt, logo("a"), "este").find((l) => l.rotulo === "Lugar das logos")!.opcoes.every((o) => o.todosEm === "abertura.pecas.logo")).toBe(true);
    const r = escreverTodos(abnt, {}, "abertura.pecas.logo", [["lugar das logos", "mais perto da beira"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(rotulos(normaDoTrabalho(abnt, estilosEmbutidos(), r.ajustes).modelo)).toContain("Até a beira");
  });
});

describe("a segunda logo no Editor de modelo (R27o-4)", () => {
  const img = (id: string) => ({ id, nome: id + ".png", formato: "png", dados: "AAAA" }) as unknown as Imagem;

  it("entra ao lado da primeira em toda folha que já tem a primeira, e só nelas", () => {
    const escrito = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Da casa", { codigo: "m-1a2b3c4d5e6f" }), "abertura.capa", [["peças do topo", "logo, instituição"]]);
    if (!escrito.ok) throw new Error(escrito.erro);
    const m = porCimaDe(abnt, escrito.modelo);
    expect(comASegundaLogoNasFolhas(m)).toEqual([["abertura.capa", [["peças do topo", "logo, segunda logo, instituição"]]]]);
    const comAsDuas = mudarNoModelo(abnt, escrito.modelo, "abertura.capa", [["peças do topo", "logo, segunda logo, instituição"]]);
    if (!comAsDuas.ok) throw new Error(comAsDuas.erro);
    expect(comASegundaLogoNasFolhas(porCimaDe(abnt, comAsDuas.modelo))).toEqual([]);
    expect(comASegundaLogoNasFolhas(abnt)).toEqual([]);
  });

  it("tirar a primeira passa a segunda para o lugar dela; com a do modelo de cima, não", () => {
    const duas = { curso: "X", logo: img("a"), segundaLogo: img("b") };
    expect(comALogoTrocada(duas, "logo", null, false)).toEqual({ curso: "X", logo: img("b") });
    expect(comALogoTrocada(duas, "logo", null, true)).toEqual({ curso: "X", segundaLogo: img("b") });
    expect(comALogoTrocada(duas, "segundaLogo", null, false)).toEqual({ curso: "X", logo: img("a") });
    expect(comALogoTrocada(duas, "logo", img("c"), false)).toEqual({ curso: "X", logo: img("c"), segundaLogo: img("b") });
  });
});

describe("arrumar a capa no Editor de modelo escreve as peças do modelo (4b-6c)", () => {
  it("a arrumação vira as listas do Topo, do Meio e do Pé", () => {
    const f = moverPeca(capaDaAbnt(), { faixa: "topo", indice: 2 }, { faixa: "pe", antes: 0 })!;
    const r = escritaDasFaixasNoModelo(f, abnt, "capa");
    expect(r).toEqual({
      ok: true,
      escrita: [
        ["peças do topo", "instituição, curso"],
        ["peças do meio", "título, subtítulo"],
        ["peças do pé", "autor, cidade, ano"],
      ],
    });
  });

  it("a logo entra como a peça “logo”; uma faixa vazia fica “nenhuma”", () => {
    const f = { ...capaDaAbnt(), meio: [] };
    f.topo = [{ tipo: "logo", imagem: "img-logo" }, ...f.topo];
    const r = escritaDasFaixasNoModelo(f, abnt, "capa");
    expect(r.ok && r.escrita[0]).toEqual(["peças do topo", "logo, instituição, curso, autor"]);
    expect(r.ok && r.escrita[1]).toEqual(["peças do meio", "nenhuma"]);
  });

  it("um texto escrito só na folha é do trabalho, e não do modelo", () => {
    const f = capaDaAbnt();
    f.meio = [...f.meio, { tipo: "texto", texto: "Volume 1" } as PecaDaFolha];
    const r = escritaDasFaixasNoModelo(f, abnt, "capa");
    expect(r.ok).toBe(false);
  });
});
