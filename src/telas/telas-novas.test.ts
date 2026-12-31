// As telas da parte 5 desenhadas sem navegador (renderToStaticMarkup): conferem
// que montam e mostram o que devem. O uso de verdade (digitar, clicar) é visto
// num Chrome real fora do repositório.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type Imagem } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import type { ModeloResolvido } from "../modelos/tipos";
import { escolhasDoAutor } from "../referencias/escolhas";
import AberturaEmBlocos from "./AberturaEmBlocos";
import { situacaoDaPaginaDeTitulo } from "./abertura";
import Configuracoes from "./Configuracoes";
import { ASSUNTOS, type AssuntoDasConfiguracoes } from "./configuracoes-assuntos";

const nada = () => {};
const abnt = carregarPerfil("abnt.txt");
const apa = carregarPerfil("apa.txt");

const abertura = (p: Partial<Abertura> = {}): Abertura => ({ ...aberturaVazia(), ...p });
const dados = { ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"] };

function areaDaAbertura(a: Abertura, norma: "ABNT" | "APA", d = dados, imagens: Imagem[] = [], abertaDeInicio = true, nomeLivre?: string) {
  const noEditor = new ImagensNoEditor(() => imagens, nada);
  return renderToStaticMarkup(
    createElement(AberturaEmBlocos, { abertura: a, dados: d, nomeDaNorma: nomeLivre ?? norma, modelo: (norma === "ABNT" ? abnt : apa).modelo, aoMudar: nada, aoMudarDados: nada, imagens: noEditor, abertaDeInicio }),
  );
}

/** O interruptor com este nome está ligado? */
const interruptorLigado = (html: string, nome: string) => {
  const m = new RegExp(`${nome}</span><input([^>]*)/>`).exec(html);
  if (!m) throw new Error(`não achei o interruptor “${nome}”`);
  return m[1].includes('checked=""');
};

function configuracoes(assunto: AssuntoDasConfiguracoes, norma: "ABNT" | "APA" = "ABNT", a = abertura(), d = dados) {
  const { modelo, perfil } = norma === "ABNT" ? abnt : apa;
  return renderToStaticMarkup(
    createElement(Configuracoes, {
      assunto,
      aoTrocarAssunto: nada,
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
      lerModelo: () => modelo,
      aoMudarTodos: () => ({ ok: true as const, avisos: [] }),
      aoFechar: nada,
    }),
  );
}

describe("Configurações do trabalho", () => {
  it("tem a lista de assuntos (17d-1), com o escolhido marcado e “O que mudou” separado embaixo", () => {
    const html = configuracoes("dados");
    expect(ASSUNTOS.map((a) => a.nome)).toEqual(["Geral", "Trabalho", "Dados do trabalho", "Página e texto", "Títulos", "Abertura", "Citações", "Ilustrações", "Equações", "Teoremas e definições", "Notas", "Referências", "O que mudou"]);
    for (const a of ASSUNTOS) expect(html).toContain(`>${a.naLista ?? a.nome}</span>`);
    expect(html).toContain('role="tablist"');
    expect(html).toMatch(/id="cfg-aba-dados"[^>]*aria-selected="true"/);
    expect(html).toMatch(/id="cfg-aba-mais-usadas"[^>]*aria-selected="false"/);
    expect(html).toMatch(/primeiro-de-baixo[^>]*>(<svg[^>]*>.*?<\/svg>)?<span>O que mudou/);
    // A busca no alto e o menu suspenso que a lista vira a 1000 px.
    expect(html).toContain('placeholder="Buscar"');
    expect(html).toContain('class="cfg-menu"');
  });

  it("Dados do trabalho: os campos do trabalho", () => {
    const html = configuracoes("dados");
    // R18c: o corretor não sublinha o nome do orientador.
    expect(html).toMatch(/<input[^>]*spellcheck="false"[^>]*aria-label="Orientador[^"]*"/i);
    for (const c of ["Título do trabalho", "Autores", "Ano", "Cidade", "Curso", "Instituição", "Disciplina", "Data de entrega", "Natureza do trabalho"]) expect(html).toContain(c);
    expect(html).toContain("Meu trabalho");
    expect(html).toContain("Maria Silva");
  });

  it("Dados do trabalho na APA diz que o orientador aparece como Professor", () => {
    expect(configuracoes("dados", "APA")).toContain("Professor (ou orientador)");
  });

  it("e quem decide é o modelo, não o nome da norma: um modelo da pessoa feito a partir da APA também (R22b)", () => {
    const como = (m: ModeloResolvido) => situacaoDaPaginaDeTitulo(m, dados, abertura()).orientadorComoProfessor;
    const chamado = (m: ModeloResolvido, nome: string): ModeloResolvido => ({ ...m, identificacao: { ...m.identificacao, nome } });
    expect([como(apa.modelo), como(chamado(apa.modelo, "Revista X"))]).toEqual([true, true]);
    expect([como(abnt.modelo), como(chamado(abnt.modelo, "APA"))]).toEqual([false, false]);
  });

  it("Dados do trabalho na APA: título curto e nota do autor (a conta de letras e o que sai), só quando há página de título", () => {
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

  it("Citações: as escolhas do autor mais usadas, com o padrão marcado; as de expressão ficam para “Mostrar todas”", () => {
    const abnt = configuracoes("citacoes");
    // R6m-1, polimento: o destaque do título e os prenomes (da lista de referências) moram em Referências.
    expect(abnt).not.toContain("Prenomes na lista de referências");
    expect(configuracoes("referencias")).toContain("Prenomes na lista de referências");
    expect(abnt).toContain("Citação no texto");
    expect(abnt).toContain("Obras com quatro ou mais autores");
    // Cada escolha é uma linha; o padrão da norma vem marcado na lista dela (e, quando a pessoa muda, aparece ao lado do nome).
    expect(abnt).toContain('data-escolha="');
    expect(abnt).not.toContain("Voltar ao padrão");
    expect(abnt).not.toContain("Aviso de grifo seu na citação");
    expect(configuracoes("referencias", "APA")).toContain("Cidade da editora na lista");
  });

  it("Trabalho: tipo, modelo, idioma e versão sem identificação (sem a fonte, que está em Página e texto)", () => {
    const html = configuracoes("trabalho");
    expect(html).toContain("Versão sem identificação");
    expect(interruptorLigado(html, "Versão sem identificação")).toBe(false);
    expect(interruptorLigado(configuracoes("trabalho", "ABNT", abertura({ semIdentificacao: true })), "Versão sem identificação")).toBe(true);
    expect(html).toContain("Tipo de trabalho");
    expect(html).toContain('value="Trabalho de disciplina"');
    // M-40: todos os modelos que o trabalho pode usar, numa lista só (e não dois círculos), com o do trabalho no campo.
    expect(html).toContain('value="ABNT"');
    expect(html).not.toContain('role="radio"');
    // 3n-3a: o idioma do trabalho (a lista dos seis está em configuracoes.test.tsx).
    expect(html).toContain('value="Português"');
    expect(html).not.toContain("<select");
    expect(html).not.toContain("Fonte e tamanho");
  });

  it("Mais usadas: as linhas do painel, com a fonte e o valor da norma marcado (3b, 17b)", () => {
    const html = configuracoes("mais-usadas");
    for (const rotulo of ["Fonte", "Tamanho", "Entrelinha", "Margem superior", "Papel", "Impressão", "Posição"]) expect(html).toContain(`>${rotulo}</label>`);
    // É a mesma linha do painel, mas sem ruído: o valor do modelo não leva "Do modelo ABNT" embaixo, e o "padrão" fica ao lado do valor (17d-1).
    expect(html).toMatch(/id="pc-texto-fonte"[^>]*value="Times New Roman"/);
    expect(html).not.toContain("pc-padrao");
    expect(html).not.toContain("Do modelo ABNT");
    expect(html).not.toContain(" · ABNT");
    for (const secao of ["Página e texto", "Títulos", "Abertura", "Citações", "Ilustrações", "Equações", "Teoremas e definições", "Notas", "Referências"]) expect(html).toContain(`<h3 class="cfg-assunto-titulo">${secao}</h3>`);
    for (const nivel of ["Nível 1", "Nível 5"]) expect(html).toContain(nivel);
    // Nunca “só este”: o que é de um bloco continua no ⚙ e no painel.
    expect(html).not.toContain("Só este");
    expect(html).not.toContain("Todos os iguais");
  });

  it("a página de título só aparece nas Mais usadas quando o modelo a pede (a APA sim, a ABNT não)", () => {
    expect(configuracoes("abertura", "APA")).toContain("Modo quando o trabalho é artigo");
    expect(configuracoes("abertura", "ABNT")).not.toContain("Modo quando o trabalho é artigo");
    // ... ou quando a Abertura do trabalho já a tem.
    expect(configuracoes("abertura", "ABNT", abertura({ blocos: [{ tipo: "paginaDeTitulo" }] }))).toContain("Modo quando o trabalho é artigo");
  });

  it("Abertura: diz o que está ligado, com “Editar na Abertura”", () => {
    const html = configuracoes("abertura", "ABNT", abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }] }));
    expect(html).toContain("Ligadas no trabalho");
    expect(html).toContain("capa, folha de rosto, sumário");
    expect(configuracoes("abertura")).toContain("nada antes do texto");
  });
});

describe("Abertura em blocos no editor", () => {
  it("sem blocos: a linha Abertura, com “nada antes do texto” e o botão de adicionar (sem o divisor Texto, desde a R6c)", () => {
    const html = areaDaAbertura(abertura(), "ABNT");
    expect(html).toContain(">Abertura<");
    expect(html).toContain("Adicionar à abertura");
    expect(html).toContain("nada antes do texto");
    expect(html).not.toContain(">Texto<");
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
    // O sumário mostra os títulos do texto (R6c); sem texto, diz que não há nenhum.
    expect(html).toContain("Nenhum título no texto ainda.");
    // Desde a 3c-2, cada peça da capa e da folha de rosto tem a alça e o ⚙; desde a R6c, cada faixa tem o "+" no começo
    // e depois de cada linha (no lugar do "+ Peça" e do "+ Texto" no fim).
    expect(html).toContain('aria-label="Arrastar a peça Instituição para outro lugar"');
    expect(html).toContain('aria-label="Ajustes da peça Título"');
    expect(html.match(/aria-label="Pôr uma linha [^"]*, no começo"/g)).toHaveLength(6);
    expect(html).toContain('aria-label="Pôr uma linha depois de Instituição"');
    expect(html).not.toContain("ab-faixa-acoes");
  });

  it("na APA, a capa que está no trabalho é uma capa como outra qualquer, com a nota discreta de que a APA não a pede (paridade)", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa" }, { tipo: "paginaDeTitulo" }] }), "APA");
    // A nota é uma etiqueta no alto do cartão, com a frase inteira na dica do mouse (R6c, M-33).
    expect(html).toMatch(/data-dica="A APA não pede capa: sai no PDF do mesmo jeito\."[^>]*>.*?a APA não pede</);
    expect(html).not.toContain("fora-da-norma");
    // A capa tem a alça e o ⚙ das peças, como na ABNT.
    expect(html).toContain('aria-label="Ajustes da peça Título"');
    expect(html).toContain('data-etiqueta="Página de título"');
  });

  it("com um modelo de nome comprido, a etiqueta do cartão diz “o modelo não pede” e a dica guarda o nome inteiro (R11c)", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa" }, { tipo: "paginaDeTitulo" }] }), "ABNT", dados, [], true, "[APA] Revista Psicologia Política");
    expect(html).toMatch(/data-dica="O modelo \[APA\] Revista Psicologia Política não pede página de título[^"]*"[^>]*>.*?o modelo não pede</);
    expect(html).not.toMatch(/>o modelo \[APA\][^<]*não pede</);
  });

  it("a logo aparece com a miniatura e o nome; sem a imagem no arquivo, avisa", () => {
    const logo: Imagem = { id: "abc", formato: "png", dados: "iVBORw0KGgo=", nome: "logo-univali.png" };
    const faixas = { topo: [{ tipo: "logo" as const, imagem: "abc" }], meio: [], pe: [] };
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "capa", faixas }, { tipo: "folhaDeRosto" }] }), "ABNT", dados, [logo]);
    expect(html).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(html).toContain("logo-univali.png");
    expect(areaDaAbertura(abertura({ blocos: [{ tipo: "capa", faixas }] }), "ABNT")).toContain("A imagem não está no arquivo");
  });

  it("a página de título da APA se arruma como a capa: alça, ⚙ por peça e o “+” nas três faixas", () => {
    const html = areaDaAbertura(abertura({ blocos: [{ tipo: "paginaDeTitulo" }] }), "APA");
    for (const faixa of ["Topo", "Meio", "Pé"]) expect(html).toContain(`>${faixa}<`);
    expect(html).toContain("data-alca");
    expect(html).toContain("Ajustes da peça Título");
    expect(html.match(/aria-label="Pôr uma linha [^"]*, no começo"/g)).toHaveLength(3);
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
    // Campos que crescem em linhas (R18a): o texto fica dentro do campo, e não num `value`.
    expect(html).toContain(">a; b</textarea>");
    // O título é um campo que aceita fórmula (R27e-3).
    expect(html).toContain("<p>Title</p>");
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
