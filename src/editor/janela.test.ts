// A janela da citação desenhada sem navegador (R6i, refeita na peça Janela): confere que monta, mostra o que a
// prévia aprovada mostra e só oferece o que cada fonte usa.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { previaDaCitacao } from "../citacoes/todas";
import type { Citacao, Referencia } from "../documento/modelo";
import type { EstadoDaJanela } from "./citacoes";
import JanelaDeCitacao from "./JanelaDeCitacao";

const livro = (id: string, sobrenome: string, titulo: string, ano = 2019): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo,
  data: { ano },
  editora: "Vozes",
  cidade: "Petrópolis",
});
const refs = [livro("silva", "Silva", "Psicologia clínica"), livro("souza", "Souza", "O diário de campo", 2021)];
const perfil = carregarNorma("abnt.txt").perfil;
const nada = () => {};

const aberta = (parcial: Partial<EstadoDaJanela> = {}): EstadoDaJanela => ({
  aberta: true,
  chave: 1,
  modo: "inserir",
  origem: "arroba",
  de: 1,
  ate: 2,
  citacao: null,
  ...parcial,
});

function janela(estado: EstadoDaJanela, referencias = refs) {
  return renderToStaticMarkup(
    createElement(JanelaDeCitacao, {
      estado,
      referencias,
      previa: (c: Citacao) => previaDaCitacao([], referencias, perfil, c),
      aoConfirmar: nada,
      aoRemover: nada,
      aoFechar: nada,
      aoEscreverArroba: nada,
      aoCadastrar: nada,
    }),
  );
}

describe("janela da citação na tela", () => {
  it("citação nova: a fonte no alto, a lista de obras aberta e nada escondido em seções", () => {
    const html = janela(aberta());
    expect(html).toContain("Citar");
    // A fonte (R6i, aprovada pelo Francisco): obra, citação de citação ou entrevista, com "Obra" escolhida.
    expect(html).toMatch(/aria-checked="true"[^>]*>Obra<\/button>/);
    for (const fonte of ["Obra", "Citação de citação", "Entrevista ou conversa"]) expect(html).toContain(`>${fonte}</button>`);
    // A obra ainda não foi escolhida: a lista já vem aberta, com a busca.
    expect(html).toContain("Escolha a obra");
    expect(html).toContain("Buscar por autor ou título");
    expect(html).toContain("Silva");
    expect(html).toContain("Psicologia clínica");
    expect(html).toContain("Inserir citação");
    expect(html).toContain(">Indireta</button>");
    expect(html).toContain(">Direta</button>");
    // Não há mais seções que abrem e fecham.
    expect(html).not.toContain("aria-expanded=\"true\"");
    // Ainda sem obra: a janela explica em vez de mostrar uma citação vazia.
    expect(html).toContain("Escolha a obra para ver como fica na norma.");
    expect(html).not.toContain("Remover citação");
    expect(html).not.toContain("Escrever à mão…");
  });

  it("aberta pelo @, deixa escrever só o @; aberta pelo botão, não", () => {
    expect(janela(aberta())).toContain("Escrever só o @");
    expect(janela(aberta({ origem: "botao" }))).not.toContain("Escrever só o @");
  });

  it("editar mostra o cartão da obra, como a citação fica na norma, o aviso do que falta e o botão de remover", () => {
    const direta: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva" }] };
    const html = janela(aberta({ modo: "editar", origem: "clique", citacao: direta }));
    expect(html).toContain("Editar citação");
    expect(html).toContain("Salvar citação");
    expect(html).toContain("Remover citação");
    expect(html).toContain('aria-label="Obra Silva, 2019. Trocar a obra"');
    expect(html).toContain('placeholder="15 ou 4-5"');
    expect(html).toContain(">Página<");
    expect(html).toContain("Texto antes ou depois, grifo, tradução");
    expect(html).toContain("Outra obra");
    expect(html).toContain("(Silva, 2019)");
    expect(html).toContain("Atenção: a citação direta de Silva está sem página");
    expect(html).toContain("Escrever à mão…");
    // Com a obra escolhida, a lista fica fechada.
    expect(html).not.toContain("Buscar por autor ou título");
  });

  it("citação com página completa não tem aviso", () => {
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }] };
    const html = janela(aberta({ modo: "editar", origem: "clique", citacao: c }));
    expect(html).toContain("(Silva, 2019, p. 15)");
    expect(html).not.toContain("Atenção");
  });

  it("citação de uma referência apagada pede para escolher a obra de novo", () => {
    const html = janela(aberta({ modo: "editar", origem: "clique", citacao: { tipo: "parenteses", obras: [{ referencia: "sumiu" }] } }));
    expect(html).toContain("Referência apagada. Escolha a obra de novo.");
  });

  it("citação de citação pede a obra que você leu e a citada por ela; entrevista pede quem fala e não pede obra", () => {
    const apud = janela(aberta({ modo: "editar", citacao: { tipo: "apud", original: "Freud, 1915", obra: { referencia: "souza" } } }));
    expect(apud).toContain(">Obra que você leu</h3>");
    expect(apud).toContain(">Citada por ela</h3>");
    expect(apud).toContain('aria-label="Obra original (a que você não leu)"');
    expect(apud).toContain("Escolher da lista…");
    expect(apud).toContain("Só a obra que você leu entra nas referências.");
    // Na citação de citação a obra lida é uma só.
    expect(apud).not.toContain("Outra obra");
    // O apud sai em itálico, como a ABNT pede (o motor marca; a janela respeita).
    expect(apud).toContain("(Freud, 1915 <i>apud</i> Souza, 2021)");
    const fala = janela(aberta({ modo: "editar", citacao: { tipo: "sem-referencia", texto: "Usuária A" } }));
    expect(fala).toContain(">Quem fala</h3>");
    expect(fala).toContain("Não entra na lista de referências.");
    expect(fala).toContain("(Usuária A)");
    expect(fala).not.toContain("Buscar por autor ou título");
    expect(fala).not.toContain(">Indireta</button>");
    expect(fala).not.toContain("Trocar a obra");
  });

  it("várias obras: um cartão por obra, cada um com o ✕ de tirar, e o autor no texto some", () => {
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva" }, { referencia: "souza" }] };
    const html = janela(aberta({ modo: "editar", citacao: c }));
    expect(html).toContain(">Obras</h3>");
    expect(html.match(/aria-label="Tirar a obra \d da citação"/g)).toHaveLength(2);
    expect(html).toContain("Outra obra");
    // Com várias obras, a citação fica entre parênteses: a escolha do autor no texto não se oferece.
    expect(html).not.toContain("Autor no texto");
  });

  it("o autor no texto (5c-2): as quatro formas com o nome da obra, e a da citação acesa", () => {
    const c: Citacao = { tipo: "narrativa", obra: { referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }, autor: "nome completo" };
    const html = janela(aberta({ modo: "editar", citacao: c }));
    expect(html).toContain("Autor no texto");
    // Sem a página: a linha mostra o jeito do nome; a página está em "Na norma".
    for (const forma of ["(Silva, 2019)", "Silva (2019)", "Ana Silva (2019)", "(2019)"]) expect(html).toContain(`>${forma}</button>`);
    expect(html).toContain('class="on" aria-pressed="true" data-dica="Nome completo no texto"');
    expect(html).toContain("Ana Silva (2019, p. 15)");
  });

  it("o detalhe da obra começa aberto só quando a citação já o usa", () => {
    const simples = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", obras: [{ referencia: "silva" }] } }));
    expect(simples).toContain("Texto antes ou depois, grifo, tradução");
    expect(simples).not.toContain("Grifo nosso");

    const marcas = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", obras: [{ referencia: "silva", grifo: true, traducao: true }] } }));
    expect(marcas).toContain("Grifo nosso");
    expect(marcas).toContain("Tradução nossa");
    expect(marcas).toContain("Texto antes");
    expect(marcas).not.toContain("Texto antes ou depois, grifo, tradução");

    const tempo = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "outro", rotulo: "", valor: "1:56" } }] } }));
    expect(tempo).toContain(">Tempo<");
    expect(tempo).toContain('placeholder="1:56"');
    expect(tempo).toContain('value="1:56"');

    const outro = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "outro", rotulo: "cap.", valor: "7" } }] } }));
    expect(outro).toContain(">Outro<");
    expect(outro).toContain('aria-label="Tipo do localizador"');
    expect(outro).toContain('value="cap."');
  });

  it("escrita à mão: o campo do texto e a volta ao automático", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }], aMao: { texto: [{ texto: "(SILVA, 2019, grifo da autora)" }], automatica: "(SILVA, 2019)" } };
    const html = janela(aberta({ modo: "editar", citacao: c }));
    expect(html).toContain(">Escrito à mão</h3>");
    expect(html).toContain('value="(SILVA, 2019, grifo da autora)"');
    expect(html).toContain("Voltar ao automático");
    expect(html).not.toContain("Escrever à mão…");
  });

  it("os mesmos campos na ABNT e na APA: só o texto de “Na norma” muda", () => {
    const apa = carregarNorma("apa.txt").perfil;
    const sem = (html: string) => html.replace(/<div class="cj-norma".*?<\/form>/, "");
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }] };
    const estado = aberta({ modo: "editar", citacao: c });
    const comPerfil = (p: typeof perfil) =>
      renderToStaticMarkup(
        createElement(JanelaDeCitacao, { estado, referencias: refs, previa: (x: Citacao) => previaDaCitacao([], refs, p, x), aoConfirmar: nada, aoRemover: nada, aoFechar: nada, aoEscreverArroba: nada }),
      );
    const deAbnt = comPerfil(perfil);
    const deApa = comPerfil(apa);
    expect(sem(deAbnt)).toBe(sem(deApa));
    expect(sem(deAbnt)).toContain("Texto antes ou depois, grifo, tradução");
  });

  it("sem nenhuma referência cadastrada, leva para o cadastro", () => {
    const html = janela(aberta(), []);
    expect(html).toContain("Você ainda não cadastrou nenhuma obra.");
    expect(html).toContain("Cadastrar uma obra");
  });
});
