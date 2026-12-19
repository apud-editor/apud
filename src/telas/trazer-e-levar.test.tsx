// As telas de trazer e levar obras (5f-4b), desenhadas sem navegador (renderToStaticMarkup).

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import { ForaDaListaDaObra } from "./MarcasDaObra";
import { itensDoMenuDaObra } from "./menu-da-obra";
import FormularioDeReferencia from "./FormularioDeReferencia";
import Gaveta from "./Gaveta";
import { ListaParaConferir, obrasQueJaEstao } from "./TrazerObras";

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;
const nada = () => {};

describe("os volumes de uma obra na lista de importar (R6j, M-50)", () => {
  it("cada linha mostra o volume: os dois volumes não aparecem iguais", () => {
    const v = (id: string, volume: string) => ({ referencia: { ...livro(id, "Foucault", "História da sexualidade"), volume } as Referencia, perdas: [] });
    const html = renderToStaticMarkup(<ListaParaConferir obras={[v("a", "1"), v("b", "2")]} marcadas={new Set([0, 1])} repetidas={new Map()} aoMarcar={nada} aoConferir={nada} />);
    const [um, dois] = html.split("<li ").slice(1);
    expect(um).toContain("(2020) · v. 1");
    expect(dois).toContain("(2020) · v. 2");
  });
});

describe("a lista para conferir ao trazer", () => {
  const obras = [
    { referencia: livro("a", "Silva", "Um livro novo"), perdas: [] },
    { referencia: livro("b", "Souza", "Um livro repetido"), perdas: ["o campo “extra” ficou guardado, sem forma"] },
  ];
  const html = renderToStaticMarkup(<ListaParaConferir obras={obras} marcadas={new Set([0])} repetidas={new Map([[1, "biblioteca" as const]])} aoMarcar={nada} aoConferir={nada} />);

  it("a obra nova vem marcada, e a repetida (no Painel) desmarcada, com o aviso de que já está na biblioteca", () => {
    const [primeira, segunda] = html.split("<li ").slice(1);
    expect(primeira).toContain('aria-checked="true"');
    expect(primeira).not.toContain("já está na biblioteca");
    expect(segunda).toContain('aria-checked="false"');
    expect(segunda).toContain("já está na biblioteca");
    expect(segunda).not.toContain("Importar como obra nova");
  });

  it("cada caixinha diz a obra, e há um \"Conferir\" por obra", () => {
    expect(html).toContain('aria-label="Importar ');
    expect(html.match(/>Conferir</g)).toHaveLength(2);
  });

  it("o que não coube só aparece na obra que tem perdas", () => {
    expect(html.match(/O que não coube/g)).toHaveLength(1);
    expect(html).toContain("ficou guardado, sem forma");
  });
});

describe("quais obras já estão na biblioteca", () => {
  it("acha as que a biblioteca tem e as repetidas dentro do próprio arquivo", () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Um livro novo"), "2026-12-06T10:00:00Z");
    const lidas = [livro("a", "Silva", "Um livro novo"), livro("b", "Souza", "Outro"), livro("c", "Souza", "Outro")];
    expect([...obrasQueJaEstao(biblioteca, lidas)]).toEqual([
      [0, "biblioteca"],
      [2, "lista"],
    ]);
  });
  it("na gaveta, a que o trabalho já tem (ligada à da biblioteca) já está neste trabalho", () => {
    const { biblioteca, obra } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Um livro novo"), "2026-12-06T10:00:00Z");
    const doTrabalho = [{ ...obra.obra, id: "s", biblioteca: { codigo: obra.codigo, revisao: 1 } }];
    expect([...obrasQueJaEstao(biblioteca, [livro("a", "Silva", "Um livro novo")], doTrabalho)]).toEqual([[0, "trabalho"]]);
  });
  it("sem biblioteca aberta, nenhuma é repetida", () => {
    expect(obrasQueJaEstao(null, [livro("a", "Silva", "Um")]).size).toBe(0);
  });
});

describe("o formulário de uma obra que veio de um arquivo", () => {
  const abrir = () =>
    renderToStaticMarkup(
      <FormularioDeReferencia base={livro("a", "Silva", "Um livro")} origemDoArquivo={{ arquivo: "zotero.bib", perdas: ["o campo “extra” ficou guardado"] }} existentes={[]} aoSalvar={nada} aoCancelar={nada} />,
    );
  it("diz de onde a obra veio e o que ficou de fora, sem falar do Crossref", () => {
    const html = abrir();
    expect(html).toContain("Conferir a obra do arquivo");
    expect(html).toContain("zotero.bib");
    expect(html).toContain("o campo “extra” ficou guardado");
    expect(html).not.toContain("Crossref");
    expect(html).toContain("Guardar a correção");
    expect(html).toContain("Voltar à lista");
  });
});

describe("a marca \"fora da lista\"", () => {
  it("na linha da obra citada: o botão para tirar da lista, e o selo quando já está fora", () => {
    expect(renderToStaticMarkup(<ForaDaListaDaObra fora={false} aoMudar={nada} />)).toContain("tirar da lista de referências");
    const fora = renderToStaticMarkup(<ForaDaListaDaObra fora aoMudar={nada} />);
    expect(fora).toContain("fora da lista");
    expect(fora).toContain("pôr na lista");
  });

  const loja = { estado: () => ({ tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA }), atual: () => BIBLIOTECA_VAZIA, erroAoGravar: () => null, carregar: async () => ({ tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA }), ouvir: () => () => {} } as unknown as LojaDaBiblioteca;
  const citada = [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "a" }] } }] }] as never;
  const gaveta = (extra: object = {}, daBiblioteca = true) =>
    renderToStaticMarkup(
      <Gaveta
        referencias={[livro("a", "Silva", "Citada"), livro("b", "Souza", "Não citada")]}
        escolhas={[]}
        nomeDaNorma="ABNT"
        lerBlocos={() => citada}
        mudancas={new EventTarget()}
        aoSalvar={nada}
        aoApagar={nada}
        aoAbrirEscolhas={nada}
        aoFechar={nada}
        {...(daBiblioteca ? { biblioteca: { loja, arquivo: "T.apud", nome: "Relato", criadoEm: "2026-12-01T10:00:00Z", lerTrabalhos: async () => [], aoTrazer: nada, aoTrazerVarias: nada } } : {})}
        {...extra}
      />,
    );

  it("o controle de tirar da lista mora no ⋯ da obra citada, e só quando quem usa a gaveta o liga", () => {
    const citadaNoMenu = itensDoMenuDaObra({ foraDaLista: { fora: false, aoMudar: nada }, aoApagar: nada });
    expect(citadaNoMenu.map((i) => (i.tipo === "acao" ? i.rotulo : i.tipo))).toEqual(["Tirar da lista de referências", "separador", "Apagar…"]);
    const foraNoMenu = itensDoMenuDaObra({ foraDaLista: { fora: true, aoMudar: nada }, aoApagar: nada });
    expect(foraNoMenu[0]).toMatchObject({ rotulo: "Pôr de volta na lista de referências" });
    // À vista na lista, nunca o texto do controle: só o ⋯ (um por obra).
    expect(gaveta({ aoForaDaLista: nada })).not.toContain("tirar da lista de referências");
    // O ⋯ só aparece com a obra aberta (R6i); fechada, a linha não o mostra.
    expect(gaveta({ aoForaDaLista: nada })).not.toContain("tirar da lista de referências");
  });

  it("a obra que já está fora mostra o selo", () => {
    expect(gaveta({ aoForaDaLista: nada, foraDaLista: ["a"] })).toContain("fora da lista");
  });

  // R8g, linha 74: "Importar…" e "Exportar…" saem da fileira e vão para um "⋯" ao lado de "Nova obra" (o menu abre no clique:
  // o que ele guarda é conferido em gaveta-mais-obras.test.tsx).
  it("com a biblioteca, a gaveta tem o ⋯ de importar e exportar; sem ela (documento de exemplo), não tem", () => {
    const com = gaveta();
    expect(com).toContain('aria-label="Importar e exportar obras"');
    expect(com).not.toContain(">Importar…<");
    expect(com).not.toContain(">Exportar…<");
    expect(gaveta({}, false)).not.toContain("Importar e exportar obras");
  });
});
