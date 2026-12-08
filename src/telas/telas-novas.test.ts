// As telas da parte 5 desenhadas sem navegador (renderToStaticMarkup): conferem
// que montam e mostram o que devem. O uso de verdade (digitar, clicar) é visto
// num Chrome real fora do repositório.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type Imagem } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import { escolhasDoAutor } from "../referencias/escolhas";
import { linhasDaFonte } from "../editor/janelinha";
import AberturaEmBlocos from "./AberturaEmBlocos";
import { situacaoDaPaginaDeTitulo } from "./abertura";
import Assistente from "./Assistente";
import Configuracoes, { ABAS, type AbaDasConfiguracoes } from "./Configuracoes";

const nada = () => {};
const abnt = carregarPerfil("abnt.txt");
const apa = carregarPerfil("apa.txt");

const abertura = (p: Partial<Abertura> = {}): Abertura => ({ ...aberturaVazia(), ...p });
const dados = { ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"] };

function areaDaAbertura(a: Abertura, norma: "ABNT" | "APA", d = dados, imagens: Imagem[] = [], abertaDeInicio = true) {
  const noEditor = new ImagensNoEditor(() => imagens, nada);
  return renderToStaticMarkup(
    createElement(AberturaEmBlocos, { abertura: a, dados: d, nomeDaNorma: norma, modelo: (norma === "ABNT" ? abnt : apa).modelo, aoMudar: nada, aoMudarDados: nada, imagens: noEditor, abertaDeInicio }),
  );
}

function configuracoes(aba: AbaDasConfiguracoes, norma: "ABNT" | "APA" = "ABNT", a = abertura(), d = dados) {
  const { modelo, perfil } = norma === "ABNT" ? abnt : apa;
  return renderToStaticMarkup(
    createElement(Configuracoes, {
      aba,
      aoTrocarAba: nada,
      dados: d,
      abertura: a,
      paginaDeTitulo: situacaoDaPaginaDeTitulo(modelo, d, a),
      nomeDaNorma: norma,
      modelo,
      modelos: [
        { id: "abnt", nome: "ABNT", grupo: "apud" as const },
        { id: "apa", nome: "APA", grupo: "apud" as const },
      ],
      escolhas: escolhasDoAutor(perfil),
      aoMudarDados: nada,
      aoMudarAbertura: nada,
      aoTrocarNorma: nada,
      aoEscolher: nada,
      lerLinhasDaFonte: () => linhasDaFonte(modelo),
      aoMudarFonte: () => ({ ok: true as const, avisos: [] }),
      aoFechar: nada,
    }),
  );
}

describe("assistente de novo trabalho", () => {
  it("começa pelo passo 1: tipo e modelo, sem criar nada", () => {
    const html = renderToStaticMarkup(createElement(Assistente, { aoCriar: nada, aoCancelar: nada }));
    expect(html).toContain("Que trabalho é este?");
    for (const t of ["Trabalho de disciplina", "Relatório de estágio", "Artigo", "Trabalho de conclusão de curso"]) expect(html).toContain(t);
    expect(html).toContain("ABNT");
    expect(html).toContain("APA");
    expect(html).toContain("Tipo e modelo");
    expect(html).toContain("Continuar");
  });

  it("o passo 1 também escolhe o idioma, com o português marcado (3n-4d)", () => {
    const html = renderToStaticMarkup(createElement(Assistente, { aoCriar: nada, aoCancelar: nada }));
    expect(html).toContain("Em que idioma?");
    expect(html).toMatch(/aria-label="Idioma do trabalho"/);
    expect(html).toMatch(/<option value="pt-BR" selected="">Português<\/option>/);
    for (const nome of ["Inglês", "Espanhol", "Francês", "Italiano", "Alemão"]) expect(html).toContain(`>${nome}</option>`);
  });
});

describe("Configurações do trabalho", () => {
  it("tem as três abas (os elementos foram para a Abertura), com a escolhida marcada", () => {
    const html = configuracoes("dados");
    for (const a of ABAS) expect(html).toContain(a.nome);
    expect(ABAS.map((a) => a.id)).toEqual(["trabalho", "dados", "escolhas"]);
    expect(html).toContain('role="tablist"');
    expect(html).toMatch(/id="aba-dados"[^>]*aria-selected="true"/);
  });

  it("aba Dados: os campos do trabalho", () => {
    const html = configuracoes("dados");
    for (const c of ["Título do trabalho", "Autores", "Ano", "Cidade", "Curso", "Instituição", "Disciplina", "Data de entrega", "Natureza do trabalho"]) expect(html).toContain(c);
    expect(html).toContain("Meu trabalho");
    expect(html).toContain("Maria Silva");
  });

  it("aba Dados na APA diz que o orientador aparece como Professor", () => {
    expect(configuracoes("dados", "APA")).toContain("Professor (ou orientador)");
  });

  it("aba Dados na APA: título curto e nota do autor (a conta de letras e o que sai), só quando há página de título", () => {
    const abPag = abertura({ blocos: [{ tipo: "paginaDeTitulo" }] });
    const artigo = { ...dados, tipo: "artigo" as const, tituloCurto: "Escuta no CAPS", notaDoAutor: { contato: "ana@exemplo.br" } };
    const html = configuracoes("dados", "APA", abPag, artigo);
    expect(html).toContain("Título curto");
    expect(html).toContain("Escuta no CAPS");
    expect(html).toContain("14/50");
    expect(html).toContain("Nota do autor");
    for (const dica of ["ORCID de cada autor", "Mudança de vínculo desde a pesquisa", "Conflitos de interesse, financiamento e agradecimentos", "Com quem falar sobre o artigo, com o e-mail"]) expect(html).toContain(dica);
    expect(html).toContain("ana@exemplo.br");
    // Trabalho de estudante: os campos aparecem, com a nota de que não saem no PDF.
    const estudante = configuracoes("dados", "APA", abPag);
    expect(estudante).toContain("Título curto");
    expect(estudante).toMatch(/Fica guardado, mas não sai/);
    expect(estudante).toMatch(/Fica guardada, mas não sai/);
    // Paridade: na ABNT os campos também aparecem, dizendo onde ligar o cabeçalho e como pôr a nota numa folha.
    const emAbnt = configuracoes("dados", "ABNT");
    expect(emAbnt).toContain("Título curto");
    expect(emAbnt).toContain("Nota do autor");
    expect(emAbnt).toMatch(/desligado neste trabalho/);
  });

  it("aba Escolhas do autor: as escolhas da norma com o padrão marcado", () => {
    const abnt = configuracoes("escolhas");
    expect(abnt).toContain("Prenomes na lista de referências");
    expect(abnt).toContain("(padrão da norma)");
    expect(configuracoes("escolhas", "APA")).toContain("Cidade da editora na lista");
  });

  it("aba Trabalho: tipo, norma, versão sem identificação e idioma", () => {
    const html = configuracoes("trabalho");
    expect(html).toContain("Versão sem identificação");
    expect(configuracoes("trabalho", "ABNT", abertura({ semIdentificacao: true }))).toMatch(/checked=""[^>]*\/?><span>Versão sem identificação/);
    expect(html).toContain("Tipo de trabalho");
    expect(html).toContain("Trabalho de disciplina");
    expect(html).toContain('aria-pressed="true"');
    // 3n-3a: a lista do idioma do trabalho, com os seis e o do trabalho marcado.
    expect(html).toContain("<legend>Idioma do trabalho</legend>");
    expect(html).toMatch(/<option value="pt-BR" selected="">Português<\/option>/);
    for (const nome of ["Inglês", "Espanhol", "Francês", "Italiano", "Alemão"]) expect(html).toContain(`>${nome}</option>`);
    expect(html).not.toContain("português do Brasil");
  });

  it("aba Trabalho: fonte e tamanho do trabalho, com o valor da norma marcado (3b)", () => {
    const html = configuracoes("trabalho");
    expect(html).toContain("<legend>Fonte e tamanho</legend>");
    expect(html).toMatch(/aria-label="Fonte do trabalho".*aria-pressed="true"[^>]*>Times New Roman<\/button>/s);
    expect(html).toMatch(/aria-label="Tamanho da letra".*aria-pressed="true"[^>]*>12<\/button>/s);
    for (const f of ["Arial", "Calibri", "Georgia"]) expect(html).toContain(`>${f}</button>`);
    expect(html).toContain("como a ABNT pede");
  });
});

describe("Abertura em blocos no editor", () => {
  it("sem blocos: o divisor Abertura, o botão de adicionar e o divisor Texto", () => {
    const html = areaDaAbertura(abertura(), "ABNT");
    expect(html).toContain("Abertura");
    expect(html).toContain("Adicionar à abertura");
    expect(html).toContain("Nada antes do texto");
    expect(html).toContain(">Texto<");
    expect(html).not.toContain("ab-bloco");
  });

  it("capa e folha de rosto mostram as peças em faixas, com os dados do trabalho", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }] }), "ABNT", {
      ...dados,
      instituicao: "Universidade do Vale do Itajaí",
      cidade: "Itajaí",
      ano: 2026,
    });
    expect(html).toContain('data-etiqueta="Capa"');
    expect(html).toContain('data-etiqueta="Folha de rosto"');
    expect(html).toContain('data-etiqueta="Sumário"');
    for (const f of ["Topo", "Meio", "Pé"]) expect(html).toContain(`>${f}<`);
    expect(html).toContain("Universidade do Vale do Itajaí");
    expect(html).toContain("Maria Silva");
    expect(html).toContain("Meu trabalho");
    expect(html).toContain("2026");
    // A peça vazia convida a preencher.
    expect(html).toContain("clique para preencher");
    expect(html).toContain("Montado pelo Apud com os títulos do texto");
    // Desde a 3c-2, cada peça da capa e da folha de rosto tem a alça e o ⚙; cada faixa, "+ Peça" e "+ Texto".
    expect(html).toContain('aria-label="Arrastar a peça Instituição para outro lugar"');
    expect(html).toContain('aria-label="Ajustes da peça Título"');
    expect(html.match(/class="ab-faixa-acoes/g)).toHaveLength(6);
  });

  it("na APA, a capa que está no trabalho é uma capa como outra qualquer, com a nota discreta de que a APA não a pede (paridade)", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa" }, { tipo: "paginaDeTitulo" }] }), "APA");
    expect(html).toContain("A APA não pede capa: sai no PDF do mesmo jeito.");
    expect(html).toContain("ab-nota-da-norma");
    expect(html).not.toContain("fora-da-norma");
    // A capa tem a alça e o ⚙ das peças, como na ABNT.
    expect(html).toContain('aria-label="Ajustes da peça Título"');
    expect(html).toContain('data-etiqueta="Página de título"');
  });

  it("a logo aparece com a miniatura e o nome; sem a imagem no arquivo, avisa; uma folha com logo não oferece “+ Logo”", () => {
    const logo: Imagem = { id: "abc", formato: "png", dados: "iVBORw0KGgo=", nome: "logo-univali.png" };
    const faixas = { topo: [{ tipo: "logo" as const, imagem: "abc" }], meio: [], pe: [] };
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa", faixas }, { tipo: "folhaDeRosto" }] }), "ABNT", dados, [logo]);
    expect(html).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(html).toContain("logo-univali.png");
    // A capa já tem logo: só a folha de rosto oferece "+ Logo" (nas três faixas dela).
    expect(html.match(/> Logo</g)).toHaveLength(3);
    expect(areaDaAbertura(abertura({ blocos: [{ tipo: "capa", faixas }] }), "ABNT")).toContain("A imagem não está no arquivo");
  });

  it("a página de título da APA se arruma como a capa: alça, ⚙ por peça, + Peça, + Texto e + Logo nas três faixas", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "paginaDeTitulo" }] }), "APA");
    for (const faixa of ["Topo", "Meio", "Pé"]) expect(html).toContain(`>${faixa}<`);
    expect(html).toContain("ab-alca");
    expect(html).toContain("Ajustes da peça Título");
    expect(html.match(/> Peça</g)).toHaveLength(3);
    expect(html.match(/> Texto</g)).toHaveLength(3);
    expect(html.match(/> Logo</g)).toHaveLength(3);
    // No modo estudante não há linha de cabeçalho nem nota do autor.
    expect(html).not.toContain("ab-cabecalho");
    expect(html).not.toContain("Nota do autor");
  });

  it("o artigo da APA ganha a linha do cabeçalho no alto da página de título e a nota do autor no Pé", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "paginaDeTitulo" }] }), "APA", { ...dados, tipo: "artigo" });
    expect(html).toContain("ab-cabecalho");
    expect(html).toContain("Cabeçalho");
    expect(html).toContain("do título");
    expect(html).toContain("Ajustes do cabeçalho");
    expect(html).toContain("Nota do autor");
    expect(html.indexOf("ab-cabecalho")).toBeLessThan(html.indexOf(">Topo<"));
  });

  it("a ficha catalográfica: sem imagem, o botão para pôr; com imagem ou PDF, trocar, tirar e a descrição", () => {
    const vazio = areaDaAbertura(abertura({ blocos: [{ tipo: "fichaCatalografica" }] }), "ABNT");
    expect(vazio).toContain("Pôr a ficha da biblioteca");
    expect(vazio).not.toContain("Tirar a ficha");
    const png: Imagem = { id: "f1", formato: "png", dados: "iVBORw0KGgo=", nome: "ficha.png" };
    const comImagem = areaDaAbertura(abertura({ blocos: [{ tipo: "fichaCatalografica", imagem: "f1" }] }), "ABNT", dados, [png]);
    expect(comImagem).toContain("Trocar a ficha");
    expect(comImagem).toContain("Tirar a ficha");
    expect(comImagem).toContain("ab-ficha-miniatura");
    expect(comImagem).toContain("ficha.png");
    const pdf: Imagem = { id: "f2", formato: "pdf", dados: "JVBERi0=", nome: "ficha.pdf", largura: 595, altura: 842 };
    const comPdf = areaDaAbertura(abertura({ blocos: [{ tipo: "fichaCatalografica", imagem: "f2" }] }), "ABNT", dados, [pdf]);
    expect(comPdf).toContain("ab-ficha-pdf");
    expect(comPdf).not.toContain("ab-ficha-miniatura");
    expect(comPdf).toContain("ficha.pdf");
    expect(areaDaAbertura(abertura({ blocos: [{ tipo: "fichaCatalografica", imagem: "f3" }] }), "ABNT")).toContain("não está no arquivo");
  });

  it("cada resumo com o idioma na etiqueta, as palavras-chave e o título no idioma estrangeiro", () => {
    const html = areaDaAbertura(
      abertura({
        blocos: [
          { tipo: "resumo", idioma: "pt-BR", trechos: [{ texto: "Texto." }], palavrasChave: ["a", "b"] },
          { tipo: "resumo", idioma: "en", titulo: "Title", trechos: [], palavrasChave: [] },
        ],
      }),
      "ABNT",
    );
    expect(html).toContain('data-etiqueta="Resumo (Português)"');
    expect(html).toContain('data-etiqueta="Resumo (Inglês)"');
    expect(html).toContain('value="a; b"');
    expect(html).toContain('value="Title"');
    expect(html).toContain("Keywords");
    // O resumo em português não pede título (é o do trabalho); o vazio avisa que não sai.
    expect(html.match(/Título neste idioma/g)).toHaveLength(1);
    expect(html).toContain("Vazio: só sai no PDF depois de ter texto.");
  });

  it("a epígrafe tem a linha de quem escreveu", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "epigrafe", paragrafos: [], autoria: "Rubem Alves" }] }), "ABNT");
    expect(html).toContain("Quem escreveu");
    expect(html).toContain('value="Rubem Alves"');
  });

  it("na versão sem identificação, o autor aparece com o aviso de que não sai no PDF", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa" }], semIdentificacao: true }), "ABNT");
    expect(html).toContain("não sai no PDF: versão sem identificação");
  });
});
