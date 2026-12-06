// Ler os dados que a página declara (src/referencias/pagina.ts), com páginas de exemplo escritas para os testes
// (src/referencias/paginas-exemplo: nenhuma é cópia de página de site de verdade).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chaveDoEndereco, idiomaDaPagina, lerDadosDaPagina, lerDataDaPagina, mesmoEndereco, normalizarEndereco, paginaSemDados, tituloSemOSite } from "./pagina";

const exemplo = (nome: string) => readFileSync(join(import.meta.dirname, "paginas-exemplo", `${nome}.html`), "utf8");

describe("normalizarEndereco", () => {
  it("aceita http, https e www., e tira o rastreamento e o # do fim", () => {
    expect(normalizarEndereco("https://www.scielo.br/j/x/a/abc/?lang=pt#referencias")).toBe("https://www.scielo.br/j/x/a/abc/?lang=pt");
    expect(normalizarEndereco("www.exemplo.com.br/a")).toBe("https://www.exemplo.com.br/a");
    expect(normalizarEndereco("http://exemplo.com/a?utm_source=x&utm_medium=email&id=7&fbclid=abc&gclid=1")).toBe("http://exemplo.com/a?id=7");
    expect(normalizarEndereco("https://exemplo.com/a?utm_source=x")).toBe("https://exemplo.com/a");
    expect(normalizarEndereco("  https://exemplo.com/a).  ")).toBe("https://exemplo.com/a");
  });
  it("um texto com espaços, sem ponto no nome ou de outro tipo não é endereço", () => {
    for (const t of ["silva 2020", "ver https://exemplo.com", "ftp://exemplo.com/a", "javascript:alert(1)", "https://servidor/a", "exemplo.com/a", "", "   ", "https://u:s@exemplo.com/"]) {
      expect(normalizarEndereco(t), t).toBeNull();
    }
  });
  it("compara endereços sem ligar para http, www e barra do fim", () => {
    expect(mesmoEndereco("http://www.exemplo.com/a/", "https://exemplo.com/a?utm_source=x")).toBe(true);
    expect(mesmoEndereco("https://exemplo.com/a?x=1&y=2", "https://exemplo.com/a?y=2&x=1")).toBe(true);
    expect(mesmoEndereco("https://exemplo.com/a", "https://exemplo.com/b")).toBe(false);
    expect(chaveDoEndereco("não é endereço")).toBeNull();
  });
});

describe("datas e idiomas", () => {
  it("lê as formas de data que as páginas usam", () => {
    expect(lerDataDaPagina("2020")).toEqual({ ano: 2020 });
    expect(lerDataDaPagina("2020/05/12")).toEqual({ ano: 2020, mes: 5, dia: 12 });
    expect(lerDataDaPagina("2026-12-03T08:15:00-03:00")).toEqual({ ano: 2026, mes: 12, dia: 3 });
    expect(lerDataDaPagina("2021-06")).toEqual({ ano: 2021, mes: 6 });
    expect(lerDataDaPagina("12/05/2020")).toEqual({ ano: 2020, mes: 5, dia: 12 });
    expect(lerDataDaPagina("12 de maio de 2020")).toEqual({ ano: 2020, mes: 5, dia: 12 });
    expect(lerDataDaPagina("May 12, 2020")).toEqual({ ano: 2020, mes: 5, dia: 12 });
    expect(lerDataDaPagina("março de 2019")).toEqual({ ano: 2019, mes: 3 });
    expect(lerDataDaPagina("2020-13-45")).toEqual({ ano: 2020 });
    expect(lerDataDaPagina("sem data")).toBeUndefined();
    expect(lerDataDaPagina("0012")).toBeUndefined();
    expect(lerDataDaPagina(undefined)).toBeUndefined();
  });
  it("normaliza o idioma", () => {
    expect(idiomaDaPagina("pt_BR")).toBe("pt-BR");
    expect(idiomaDaPagina("pt-br")).toBe("pt-BR");
    expect(idiomaDaPagina("por")).toBe("pt");
    expect(idiomaDaPagina("EN")).toBe("en");
    expect(idiomaDaPagina("123")).toBeUndefined();
    expect(idiomaDaPagina("")).toBeUndefined();
  });
});

describe("uma página no jeito da SciELO (citation_*)", () => {
  const d = lerDadosDaPagina(exemplo("scielo"));
  it("traz o que as marcas citation_* dizem", () => {
    expect(d.titulo).toBe("Letramento digital e formação docente: um estudo de caso");
    expect(d.autores.map((a) => a.nome)).toEqual(["Souza, Maria Aparecida de", "LIMA, João Carlos"]);
    expect(d.data).toEqual({ ano: 2020 });
    expect(d.revista).toBe("Revista Exemplo de Educação");
    expect(d.volume).toBe("45");
    expect(d.numero).toBe("2");
    expect(d.primeiraPagina).toBe("101");
    expect(d.ultimaPagina).toBe("125");
    expect(d.doi).toBe("10.1590/prova-0000-00000000");
    expect(d.issn).toBe("0000-0000");
    expect(d.idioma).toBe("pt");
    expect(d.tipoDito).toBe("artigo");
    expect(d.fontes[0]).toBe("citation");
  });
});

describe("uma página de revista em OJS (citation_* e Dublin Core)", () => {
  const d = lerDadosDaPagina(exemplo("ojs"));
  it("a data e os nomes vêm do citation_*, e o idioma, o resumo e o resto completam", () => {
    expect(d.titulo).toBe("Práticas de leitura na escola pública");
    expect(d.autores.map((a) => a.nome)).toEqual(["Oliveira, Ana Paula", "Santos, Pedro Henrique dos"]);
    expect(d.data).toEqual({ ano: 2021, mes: 6, dia: 30 });
    expect(d.revista).toBe("Revista de Estudos de Exemplo");
    expect(d.doi).toBe("10.5555/rev.v12i1.1234");
    expect(d.volume).toBe("12");
    expect(d.numero).toBe("1");
    expect(d.idioma).toBe("pt");
    expect(d.tipoDito).toBe("artigo");
    expect(d.resumo).toContain("práticas de leitura");
    expect(d.fontes).toContain("dublin-core");
  });
  it("sem as marcas citation_*, o Dublin Core do OJS basta", () => {
    const sem = exemplo("ojs").replace(/<meta name="citation_[^>]*>/g, "");
    const dc = lerDadosDaPagina(sem);
    expect(dc.titulo).toBe("Práticas de leitura na escola pública");
    expect(dc.autores.map((a) => a.nome)).toEqual(["Oliveira, Ana Paula", "Santos, Pedro Henrique dos"]);
    expect(dc.data).toEqual({ ano: 2021, mes: 6, dia: 30 });
    expect(dc.revista).toBe("Revista de Estudos de Exemplo");
    expect(dc.volume).toBe("12");
    expect(dc.numero).toBe("1");
    expect(dc.issn).toBe("1111-2222");
    expect(dc.doi).toBe("10.5555/rev.v12i1.1234");
    expect(dc.tipoDito).toBe("artigo");
  });
});

describe("uma página de jornal (JSON-LD)", () => {
  const d = lerDadosDaPagina(exemplo("jornal"));
  it("lê o NewsArticle dentro do @graph, ignora o resto e tira o nome do jornal do título", () => {
    expect(d.titulo).toBe("Prefeitura anuncia novo calendário escolar para 2027");
    expect(d.autores).toEqual([{ nome: "Carla Mendes" }, { nome: "Rafael Pinto Duarte" }]);
    expect(d.data).toEqual({ ano: 2026, mes: 12, dia: 3 });
    expect(d.site).toBe("Jornal da Cidade Exemplo");
    expect(d.tipoDito).toBe("noticia");
    expect(d.idioma).toBe("pt-BR");
    expect(d.doi).toBeUndefined();
  });
  it("uma marca dentro de um script não vale (só as da página)", () => {
    expect(d.fontes).not.toContain("citation");
  });
  it("um JSON-LD estragado não derruba a leitura", () => {
    const torto = exemplo("jornal").replace('"headline"', "headline-sem-aspas:");
    const t = lerDadosDaPagina(torto);
    expect(t.titulo).toBe("Prefeitura anuncia novo calendário escolar para 2027"); // pelo Open Graph
    expect(t.data).toEqual({ ano: 2026, mes: 12, dia: 3 });
  });
});

describe("uma página pobre", () => {
  it("só tem o título, e a conversão avisa o resto", () => {
    const d = lerDadosDaPagina(exemplo("pobre"));
    expect(d).toEqual({ fontes: ["titulo"], titulo: "Página inicial", autores: [] });
    expect(paginaSemDados(d)).toBe(false);
  });
  it("uma página sem nada é “sem dados”", () => {
    expect(paginaSemDados(lerDadosDaPagina("<html><body>oi</body></html>"))).toBe(true);
    expect(paginaSemDados(lerDadosDaPagina(""))).toBe(true);
  });
});

describe("outros casos", () => {
  it("um blog: autor, data e o site pelo Open Graph e pela marca author; o título perde o nome do site", () => {
    const d = lerDadosDaPagina(exemplo("blog"));
    expect(d.titulo).toBe("Como organizar um fichamento");
    expect(d.autores).toEqual([{ nome: "Beatriz Alves" }]);
    expect(d.data).toEqual({ ano: 2025, mes: 5, dia: 20 });
    expect(d.site).toBe("Blog do Estudante Exemplo");
    expect(d.tipoDito).toBeUndefined();
    expect(d.idioma).toBe("pt-BR");
  });
  it("um pré-print: o servidor vira a editora", () => {
    const d = lerDadosDaPagina(exemplo("preprint"));
    expect(d.tipoDito).toBe("pre-impressao");
    expect(d.editora).toBe("Preprints Exemplo");
    expect(d.doi).toBe("10.1234/preprints.exemplo.99");
    expect(d.data).toEqual({ ano: 2024, mes: 2, dia: 5 });
  });
  it("uma tese: a universidade e o título da tese", () => {
    const d = lerDadosDaPagina(exemplo("tese"));
    expect(d.tipoDito).toBe("tese");
    expect(d.instituicao).toBe("Universidade de Exemplo");
    expect(d.titulo).toBe("Formação de professores e tecnologias: uma análise histórica");
  });
  it("um livro de uma livraria: o ISBN vem do JSON-LD e o título perde o nome da loja", () => {
    const d = lerDadosDaPagina(exemplo("com-isbn"));
    expect(d.isbn).toBe("9788535914849");
    expect(d.tipoDito).toBe("livro");
    expect(d.titulo).toBe("Metodologia do trabalho científico");
    expect(d.autores).toEqual([{ nome: "Aluísio Azevedo" }]);
  });
  it("as entidades saem e as marcas escritas na página saem; as aspas simples, a ordem e a caixa dos atributos não atrapalham", () => {
    const d = lerDadosDaPagina(`<meta content='A &amp; B: <i>itálico</i> &#233;' name='citation_title'><meta CONTENT="Silva, J." NAME="Citation_Author">`);
    expect(d.titulo).toBe("A & B: itálico é");
    expect(d.autores).toEqual([{ nome: "Silva, J." }]);
  });
  it("vários autores numa marca só, separados por ponto e vírgula", () => {
    expect(lerDadosDaPagina(`<meta name="citation_authors" content="Silva, J.; Costa, M.">`).autores.map((a) => a.nome)).toEqual(["Silva, J.", "Costa, M."]);
  });
  it("o autor que é só um endereço ou um perfil não vale", () => {
    expect(lerDadosDaPagina(`<meta name="article:author" content="https://exemplo.com/autor"><meta name="twitter:creator" content="@fulano">`).autores).toEqual([]);
  });
  it("uma organização autora com o nome do próprio jornal não vale como autora", () => {
    const html = `<meta property="og:site_name" content="Jornal X"><script type="application/ld+json">{"@type":"NewsArticle","headline":"T","author":{"@type":"Organization","name":"Jornal X"}}</script>`;
    expect(lerDadosDaPagina(html).autores).toEqual([]);
    const outra = html.replace('"name":"Jornal X"}}', '"name":"Agência Y"}}');
    expect(lerDadosDaPagina(outra).autores).toEqual([{ nome: "Agência Y", organizacao: true }]);
  });
});

describe("tituloSemOSite", () => {
  it("tira o nome do site do fim ou do começo, só quando é o nome certo", () => {
    expect(tituloSemOSite("Título - Jornal X", "Jornal X")).toBe("Título");
    expect(tituloSemOSite("Título | Jornal X", "jornal x")).toBe("Título");
    expect(tituloSemOSite("Jornal X: Título", "Jornal X")).toBe("Título");
    expect(tituloSemOSite("Título - Outro", "Jornal X")).toBe("Título - Outro");
    expect(tituloSemOSite("Título", undefined)).toBe("Título");
  });
});
