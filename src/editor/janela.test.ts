// A janela da citação desenhada sem navegador: confere que monta, mostra o que
// o protótipo mostra e só oferece o que cada forma de citação usa.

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
  it("citação nova: só a obra e a página à vista; o resto em seções fechadas", () => {
    const html = janela(aberta());
    expect(html).toContain("Citar");
    expect(html).toContain("Buscar por autor ou título");
    expect(html).toContain("Silva");
    expect(html).toContain("Psicologia clínica");
    expect(html).toContain("Página, ex.: 15 ou 4-5");
    expect(html).toContain("Inserir citação");
    // Nada se perdeu: cada função tem a sua seção, fechada, com um jeito claro de abrir.
    for (const titulo of [
      "Várias obras",
      "Citação direta e autor no texto",
      "Tempo do vídeo ou áudio e outros localizadores",
      "Grifo e tradução",
      "Citação de citação (apud)",
      "Fala sem referência",
      "Escrever à mão",
    ]) {
      expect(html).toContain(`>${titulo}</span>`);
    }
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(7);
    expect(html).not.toContain('aria-expanded="true"');
    // O que está dentro das seções só aparece quando a pessoa abre.
    for (const escondido of ["Indireta", "Direta <", "Como a obra entra no texto", "+ outra obra", "Grifo meu", "Tradução minha", "Quem fala", "Obra original", "Texto da citação"]) {
      expect(html).not.toContain(escondido);
    }
    // Ainda sem obra: a janela explica em vez de mostrar uma citação vazia.
    expect(html).toContain("Escolha a obra para ver como fica na norma.");
    expect(html).not.toContain("Remover citação");
  });

  it("aberta pelo @, deixa escrever só o @; aberta pelo botão, não", () => {
    expect(janela(aberta())).toContain("Escrever só o @");
    expect(janela(aberta({ origem: "botao" }))).not.toContain("Escrever só o @");
  });

  it("editar mostra como a citação fica na norma, o aviso do que falta e o botão de remover", () => {
    const direta: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva" }] };
    const html = janela(aberta({ modo: "editar", origem: "clique", citacao: direta }));
    expect(html).toContain("Editar citação");
    expect(html).toContain("Salvar citação");
    expect(html).toContain("Remover citação");
    expect(html).toContain("(Silva, 2019)");
    expect(html).toContain("Atenção: a citação direta de Silva está sem página");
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

  it("apud pede a obra original; fala pede quem fala e não pede obra", () => {
    const apud = janela(aberta({ modo: "editar", citacao: { tipo: "apud", original: "Freud, 1915", obra: { referencia: "souza" } } }));
    expect(apud).toContain("Obra original (a que você não leu)");
    expect(apud).toContain("Obra que você leu");
    // O apud sai em itálico, como a ABNT pede (o motor marca; a janela respeita).
    expect(apud).toContain("(Freud, 1915 <i>apud</i> Souza, 2021)");
    const fala = janela(aberta({ modo: "editar", citacao: { tipo: "sem-referencia", texto: "Usuária A" } }));
    expect(fala).toContain("Quem fala");
    expect(fala).toContain("(Usuária A)");
    expect(fala).not.toContain("Buscar por autor ou título");
    expect(fala).not.toContain("Indireta");
  });

  it("várias obras: uma linha por obra, com Tirar, e a seção Várias obras já aberta", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "souza" }] };
    const html = janela(aberta({ modo: "editar", citacao: c }));
    expect(html).toContain("Obras citadas");
    expect(html.match(/>Tirar</g)).toHaveLength(2);
    expect(html).toContain("+ outra obra");
    expect(html).toContain("2 obras");
  });

  it("com várias obras e a seção da forma aberta, a linha das formas dá lugar a um aviso (só entre parênteses)", () => {
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva" }, { referencia: "souza" }] };
    const html = janela(aberta({ modo: "editar", citacao: c }));
    expect(html).toContain("Com várias obras, a citação fica entre parênteses.");
    expect(html).not.toContain("Como a obra entra no texto");
  });

  it("a linha “Como a obra entra no texto” (5c-2): as quatro formas com o nome da obra, e a da citação acesa", () => {
    const c: Citacao = { tipo: "narrativa", obra: { referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }, autor: "nome completo" };
    const html = janela(aberta({ modo: "editar", citacao: c }));
    expect(html).toContain("Como a obra entra no texto");
    // Sem a página: a linha mostra o jeito do nome; a página está na prévia.
    for (const forma of ["(Silva, 2019)", "Silva (2019)", "Ana Silva (2019)", "(2019)"]) expect(html).toContain(`>${forma}</button>`);
    expect(html).toContain('class="on" aria-pressed="true" title="Nome completo no texto"');
    expect(html).toContain("Ana Silva (2019, p. 15)");
    // A seção mostra a forma no resumo.
    expect(html).toContain("nome completo");
  });

  it("as seções que a citação já usa começam abertas, e só elas", () => {
    const direta = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", direta: true, obras: [{ referencia: "silva" }] } }));
    expect(direta.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(direta).toContain("Indireta");
    expect(direta).toContain("Como a obra entra no texto");
    expect(direta).not.toContain("Grifo meu");

    const marcas = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", obras: [{ referencia: "silva", grifo: true, traducao: true }] } }));
    expect(marcas).toContain("Grifo meu");
    expect(marcas).toContain("Tradução minha");
    expect(marcas).toContain("grifo meu, tradução minha");

    const tempo = janela(aberta({ modo: "editar", citacao: { tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "outro", rotulo: "", valor: "1:56" } }] } }));
    expect(tempo).toContain("Tempo do vídeo ou áudio");
    expect(tempo).toContain('placeholder="Tempo, ex.: 1:56"');

    const apud = janela(aberta({ modo: "editar", citacao: { tipo: "apud", original: "Freud, 1915", obra: { referencia: "souza" } } }));
    expect(apud).toContain("Freud, 1915");
    // No apud a obra lida é uma só: a seção das várias obras não se oferece.
    expect(apud).not.toContain(">Várias obras</span>");
  });

  it("na fala sem referência, só as seções da apud e da fala; a obra e a busca somem", () => {
    const html = janela(aberta({ modo: "editar", citacao: { tipo: "sem-referencia", texto: "Usuária A" } }));
    expect(html).toContain(">Fala sem referência</span>");
    expect(html).toContain(">Citação de citação (apud)</span>");
    for (const fora of [">Várias obras</span>", "Grifo e tradução", "Citação direta e autor no texto", "Tempo do vídeo"]) expect(html).not.toContain(fora);
  });

  it("os mesmos campos na ABNT e na APA: só o texto da pré-visualização muda", () => {
    const apa = carregarNorma("apa.txt").perfil;
    const sem = (html: string) => html.replace(/<div class="janela-previa".*?<\/div>/, "");
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: { tipo: "pagina", valor: "15" } }] };
    const estado = aberta({ modo: "editar", citacao: c });
    const comPerfil = (p: typeof perfil) =>
      renderToStaticMarkup(
        createElement(JanelaDeCitacao, { estado, referencias: refs, previa: (x: Citacao) => previaDaCitacao([], refs, p, x), aoConfirmar: nada, aoRemover: nada, aoFechar: nada, aoEscreverArroba: nada }),
      );
    const deAbnt = comPerfil(perfil);
    const deApa = comPerfil(apa);
    expect(sem(deAbnt)).toBe(sem(deApa));
    expect(sem(deAbnt)).toContain("Grifo e tradução");
  });

  it("sem nenhuma referência cadastrada, leva para o cadastro", () => {
    const html = janela(aberta(), []);
    expect(html).toContain("Você ainda não cadastrou nenhuma referência.");
    expect(html).toContain("Cadastrar uma referência");
  });
});
