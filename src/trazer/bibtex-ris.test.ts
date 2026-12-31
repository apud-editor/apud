// A parte 5f-2b: trazer e levar referências em BibTeX e RIS, pela citation-js.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Referencia } from "../documento/modelo";
import { levarEmCslJson } from "./csl-json";
import { lerBibtex, lerRis, textoEmBibtex, textoEmRis } from "./bibtex-ris";

const ler = (arquivo: string) => JSON.parse(readFileSync(new URL(`../../testes/prova/${arquivo}`, import.meta.url), "utf8")) as Referencia[];
const todas = [...ler("referencias.json"), ...ler("tipos-da-5f-1b.json"), ...ler("tipos-da-5f-1b-2.json")];
let n = 0;
const opcoes = () => ({ existentes: [] as string[], sorteio: () => (n++ % 997) / 997 });
const obras = (r: ReturnType<typeof lerBibtex>) => {
  if ("erro" in r) throw new Error(r.erro);
  expect(r.erros).toEqual([]);
  return r.obras.map((o) => o.referencia);
};

describe("os defeitos da revisão do código (R17d)", () => {
  const livro = (titulo: string) => ({ id: "k", tipo: "livro", autores: [{ sobrenome: "Silva_x", prenomes: "Ana" }, { instituicao: "C&A {x} 5%" }], titulo, editora: "A & B 100%", data: { ano: 2020 }, url: "https://x.org/a_b?c=%20&d#e" }) as Referencia;

  it("os sinais que o BibTeX lê como comando vão e voltam iguais, e não estragam o arquivo", () => {
    for (const titulo of ["100% de A & B", "#1", "x {y} z", "a { b", "a } b", "a \\ b", "~a", "x^2", "$5 e $6", "a_b_c", "\\textit{x}"]) {
      const [volta] = obras(lerBibtex(textoEmBibtex([livro(titulo)]), opcoes()));
      expect(volta).toMatchObject({ titulo, autores: livro("").autores, editora: "A & B 100%", url: "https://x.org/a_b?c=%20&d#e" });
    }
    const varios = { ...livro("a_ b # c"), autores: [{ sobrenome: "Silva_", prenomes: "A_" }, { sobrenome: "Lima", prenomes: "B}" }, { sobrenome: "Reis", prenomes: "C" }] } as Referencia;
    expect(obras(lerBibtex(textoEmBibtex([varios]), opcoes()))[0]).toMatchObject({ titulo: varios.titulo, autores: varios.autores });
    // Um "<b>" escrito pela pessoa, sem par, não estraga o arquivo inteiro.
    expect(obras(lerBibtex(textoEmBibtex([livro("a <b> c"), livro("d < e")]), opcoes())).map((r) => r.titulo)).toEqual(["a c", "d < e"]);
    expect(textoEmBibtex([livro("100% de A")])).toContain("100\\% de");
  });

  it("“and others” não vira um autor, e o tipo da tese não aparece como código", () => {
    const r = lerBibtex("@phdthesis{b, author={Silva, Ana and others}, title={T}, school={USP}, year={2020}}\n@mastersthesis{c, author={Silva, Ana}, title={U}, school={USP}, year={2020}}", opcoes());
    const [tese, dissertacao] = obras(r);
    expect(tese).toMatchObject({ autores: [{ sobrenome: "Silva", prenomes: "Ana" }], tipoDoTrabalho: "Tese", grau: "Doutorado" });
    expect(dissertacao).toMatchObject({ tipoDoTrabalho: "Dissertação", grau: "Mestrado" });
    expect("obras" in r && r.obras[0].perdas.join()).toContain("não traz todos os nomes");
  });

  it("o itálico do título (<i>) não aparece como código", () => {
    const [r] = obras(lerBibtex("@article{a, author={Silva, Ana}, title={A {\\textit{E. coli}} na água}, journal={R}, year={2020}}", opcoes()));
    expect(r.titulo).toBe("A E. coli na água");
  });

  it("no RIS, a notícia vai e volta com o autor, o dia e as páginas", () => {
    const noticia = { id: "k", tipo: "noticia", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Abrigo amplia vagas", publicacao: { titulo: "Jornal do Litoral", cidade: "Itajaí" }, data: { ano: 2024, mes: 7, dia: 3 }, paginas: "3" } as Referencia;
    const ris = textoEmRis([noticia]);
    expect(ris).toContain("AU  - Silva, Ana");
    expect(ris).toContain("DA  - 2024/7/3/");
    const [volta] = obras(lerRis(ris, opcoes()));
    expect(volta).toMatchObject({ tipo: "noticia", autores: noticia.autores, data: noticia.data, publicacao: noticia.publicacao, paginas: "3" });
  });
});

describe("trazer um BibTeX como o Zotero e o Mendeley escrevem", () => {
  const bib = String.raw`
@article{lane2006,
	title = {Psicologia social e compromisso},
	volume = {12}, number = {2}, pages = {45--60},
	journal = {Psicologia \& Sociedade}, shortjournal = {Psicol. Soc.},
	author = {Lane, Silvia T. M. and de Oliveira, Lucas Freitas},
	doi = {10.1590/S0102-71822006000100002}, url = {https://exemplo.org/a}, urldate = {2025-05-15},
	month = mar, year = {2006}, language = {pt-BR}, issn = {1234-5678},
}
@book{freud2011,
	address = {São Paulo}, edition = {2}, series = {Obras completas},
	title = {O mal-estar na civilização}, isbn = {978-85-63560-00-0}, publisher = {Penguin},
	author = {Freud, Sigmund}, translator = {Souza, Paulo César de}, year = {2011}, origdate = {1930},
}
@incollection{candido1995,
	address = {São Paulo}, title = {O significado de {Raízes} do {Brasil}}, booktitle = {Raízes do {Brasil}},
	publisher = {Companhia das Letras}, author = {Candido, Antonio}, editor = {Holanda, Sérgio Buarque de},
	year = {1995}, pages = {9--21},
}
@phdthesis{costa2017,
	address = {Londrina}, type = {Tese ({Doutorado} em {Psicologia})}, title = {A clínica e o cuidado},
	school = {Universidade Estadual de Londrina}, author = {Costa, Helena}, year = {2017},
}
@misc{ibge2023,
	title = {Censo 2022}, url = {https://exemplo.org/censo},
	author = {{Instituto Brasileiro de Geografia e Estatística}}, year = {2023}, note = {[Online; accessed 2026-12-05]},
}`;

  it("cada obra no tipo e nos campos do Apud, com a chave do BibTeX como chave legível", () => {
    const [artigo, livro, capitulo, tese, site] = obras(lerBibtex(bib, opcoes()));
    expect(artigo).toMatchObject({
      tipo: "artigo",
      chave: "lane2006",
      autores: [{ sobrenome: "Lane", prenomes: "Silvia T. M." }, { sobrenome: "Oliveira", prenomes: "Lucas Freitas de" }],
      publicacao: { titulo: "Psicologia & Sociedade", tituloAbreviado: "Psicol. Soc.", volume: "12", numero: "2" },
      data: { ano: 2006, mes: 3 },
      acesso: { ano: 2025, mes: 5, dia: 15 },
      doi: "10.1590/s0102-71822006000100002",
      paginas: "45-60",
      idioma: "pt-BR",
      issn: "1234-5678",
    });
    expect(livro).toMatchObject({ tipo: "livro", cidade: "São Paulo", edicao: "2", serie: "Obras completas", isbn: "978-85-63560-00-0", papeis: { tradutor: [{ sobrenome: "Souza", prenomes: "Paulo César de" }] }, original: { data: { ano: 1930 } } });
    expect(capitulo).toMatchObject({ tipo: "capitulo", titulo: "O significado de Raízes do Brasil", publicacao: { titulo: "Raízes do Brasil", organizadores: [{ sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }] }, paginas: "9-21" });
    expect(tese).toMatchObject({ tipo: "tese", tipoDoTrabalho: "Tese", grau: "Doutorado em Psicologia", editora: "Universidade Estadual de Londrina" });
    // A instituição entre chaves; a nota da data de acesso da citation-js não entra.
    expect(site).toMatchObject({ tipo: "generica", autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística" }], url: "https://exemplo.org/censo" });
    expect(site.semForma).toBeUndefined();
  });

  // R0c-8 (A-D18): uma obra estragada não derruba o arquivo inteiro, e o aviso diz qual.
  it("uma obra com uma chave aberta sem fechar: as outras entram, e o aviso diz qual não deu", () => {
    const estragado = "@string{rev = {Revista X}}\n@article{a, title={Um}, journal=rev, year={2020}}\n@book{b, title={Dois, year={2021}}\n@book{c, title={Três}, year={2022}}\n";
    const lido = lerBibtex(estragado, opcoes());
    if ("erro" in lido) throw new Error(lido.erro);
    expect(lido.obras.map((o) => o.referencia.titulo)).toEqual(["Um", "Três"]);
    expect(lido.obras[0].referencia.publicacao?.titulo).toBe("Revista X");
    expect(lido.erros).toEqual(["a obra 2 (b): o texto dela no BibTeX está estragado (uma chave “{” sem fechar?)"]);
  });

  it("um arquivo em que nenhuma obra se lê continua recusado", () => {
    expect(lerBibtex("@book{a, title={Um, year={2020}}\n", opcoes())).toEqual({ erro: "o arquivo BibTeX está estragado e não pôde ser lido" });
  });

  it("o que não é BibTeX", () => {
    expect(lerBibtex("só um texto", opcoes())).toEqual({ erro: "o arquivo não é um BibTeX (não tem nenhuma obra, como @article{…})" });
  });
});

describe("trazer um RIS como o Zotero e as bases de dados escrevem", () => {
  const ris = [
    "TY  - JOUR\nID  - lane2006\nTI  - Psicologia social e compromisso\nAU  - Lane, Silvia T. M.\nT2  - Psicologia & Sociedade\nJ2  - Psicol. Soc.\nVL  - 12\nIS  - 2\nSP  - 45\nEP  - 60\nPY  - 2006\nDA  - 2006/03//\nDO  - 10.1590/S0102-71822006000100002\nER  - ",
    "TY  - BOOK\nTI  - O mal-estar na civilização\nAU  - Freud, Sigmund\nA4  - Souza, Paulo César de\nCY  - São Paulo\nPB  - Penguin\nPY  - 2011\nSN  - 978-85-63560-00-0\nER  - ",
    "TY  - MPCT\nTI  - Central do Brasil\nAU  - Salles Júnior, Walter\nPB  - Riofilme\nPY  - 1998\nER  - ",
    "TY  - VIDEO\nTI  - Como fazer um fichamento\nPY  - 2020\nUR  - https://www.youtube.com/watch?v=exemplo\nER  - ",
    "TY  - SOUND\nTI  - Mosaico\nAU  - Toquinho\nPB  - Biscoito Fino\nPY  - 2005\nER  - ",
    "TY  - SLIDE\nTI  - Normas da ABNT\nAU  - Souza, Ana Beatriz\nPY  - 2022\nER  - ",
    // Um valor que continua na linha de baixo, como alguns programas escrevem.
    "TY  - BOOK\nTI  - Um título muito longo que um programa\nquebrou em duas linhas\nPY  - 2020\nER  - ",
  ].join("\n\n");

  it("cada registro no tipo que o TY diz (o filme, o vídeo, o som, os slides) e no papel certo", () => {
    const [artigo, livro, filme, video, som, slides, longo] = obras(lerRis(ris, opcoes()));
    expect(artigo).toMatchObject({ tipo: "artigo", chave: "lane2006", publicacao: { titulo: "Psicologia & Sociedade", volume: "12", numero: "2" }, data: { ano: 2006, mes: 3 }, paginas: "45-60" });
    expect(livro).toMatchObject({ tipo: "livro", papeis: { tradutor: [{ sobrenome: "Souza", prenomes: "Paulo César de" }] }, isbn: "978-85-63560-00-0" });
    expect(filme).toMatchObject({ tipo: "filme-e-video", subtipo: "filme", papeis: { diretor: [{ sobrenome: "Salles Júnior", prenomes: "Walter" }] } });
    expect(video).toMatchObject({ tipo: "filme-e-video", subtipo: "vídeo" });
    expect(som).toMatchObject({ tipo: "documento-sonoro", subtipo: "música" });
    expect(slides).toMatchObject({ tipo: "apresentacao" });
    expect(longo.titulo).toBe("Um título muito longo que um programa quebrou em duas linhas");
  });

  // R0c-8 (A-D15): a última obra sem o "ER" do fim.
  it("a última obra sem o ER do fim entra", () => {
    const lido = lerRis("TY  - BOOK\nTI  - Um\nER  - \n\nTY  - BOOK\nTI  - Dois\nPY  - 2020\n", opcoes());
    expect(obras(lido).map((r) => [r.titulo, r.data?.ano])).toEqual([["Um", undefined], ["Dois", 2020]]);
  });

  it("uma obra do meio sem o ER entra também", () => {
    const lido = lerRis("TY  - BOOK\nTI  - Um\n\nTY  - BOOK\nTI  - Dois\nER  - \n", opcoes());
    expect(obras(lido).map((r) => r.titulo)).toEqual(["Um", "Dois"]);
  });

  it("o que não é RIS", () => {
    expect(lerRis("@article{x, title={y}}", opcoes())).toEqual({ erro: "o arquivo não é um RIS (não tem nenhuma obra, começando por TY  - )" });
  });
});

describe("levar em BibTeX e RIS", () => {
  const chaves = levarEmCslJson(todas).map((i) => i.id as string);

  it("o BibTeX (no dialeto do BibLaTeX) com a chave legível, os acentos como são e sem a nota da data de acesso", () => {
    const bib = textoEmBibtex(todas);
    expect(bib).toContain("@article{dias2025,");
    expect(bib).toContain("urldate = {2025-05-15}");
    expect(bib).toContain("Vínculo terapêutico na atenção psicossocial");
    expect(bib).toContain("Lei nº 10.216");
    expect(bib).not.toContain("[Online; accessed");
    expect((bib.match(/^@\w+\{/gm) ?? []).length).toBe(todas.length);
  });

  it("o RIS com a chave legível no ID, um valor por linha, o vídeo (VIDEO) e os slides (SLIDE)", () => {
    const ris = textoEmRis(todas);
    expect(ris).toContain("ID  - dias2025");
    expect(ris).toContain("TI  - Eletrodos de difusão gasosa modificados com catalisadores redox, processo e reator eletroquímico de síntese de peróxido de hidrogênio utilizando os mesmos");
    expect(ris.split("\n").every((l) => l === "" || /^[A-Z][A-Z0-9]  - /.test(l))).toBe(true);
    expect(ris).toContain("TY  - VIDEO");
    expect(ris).toContain("TY  - SLIDE");
  });

  // O título inteiro (com o subtítulo): num tipo que o formato não tem (o mapa no BibLaTeX), ele volta sem a separação.
  const inteiro = (r: Referencia) => [r.titulo, r.subtitulo].filter(Boolean).join(": ");

  it("as 48 obras de prova vão e voltam pelos dois formatos com o título, os autores, o ano e a chave", () => {
    for (const [levar, trazer] of [
      [textoEmBibtex, lerBibtex],
      [textoEmRis, lerRis],
    ] as const) {
      const voltas = obras(trazer(levar(todas), opcoes()));
      expect(voltas).toHaveLength(todas.length);
      voltas.forEach((v, i) => {
        const r = todas[i];
        expect([inteiro(v), v.data?.ano ?? v.dataIncerta, v.chave], r.id).toEqual([inteiro(r), r.data?.ano ?? r.dataIncerta, chaves[i]]);
        expect(v.autores.length, r.id).toBe(r.autores.length);
      });
    }
  });
});
