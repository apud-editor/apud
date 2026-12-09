// Parte 4b-1: a galeria dos modelos na tela (desenhada sem navegador, como os
// outros testes de tela): as duas seções, os cartões, o estado vazio e os
// modelos com problema; a aba "Modelos" do Painel.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { escreverArquivoDeModelo, modeloAPartirDe, comDadosDaInstituicao } from "../modelos/arquivo-de-modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import Galeria from "./Galeria";
import { lojaDeModelos } from "./modelos-disponiveis";

class Memoria {
  dados = new Map<string, string>();
  getItem = (k: string) => this.dados.get(k) ?? null;
  setItem = (k: string, v: string) => void this.dados.set(k, v);
  removeItem = (k: string) => void this.dados.delete(k);
  keys = () => [...this.dados.keys()];
}
const memoria = new Memoria();
(globalThis as { localStorage?: unknown }).localStorage = new Proxy(memoria, { ownKeys: () => memoria.keys(), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });

const desenhar = () => renderToStaticMarkup(createElement(Galeria, { aoUsar: () => {} }));

describe("a galeria sem nenhum modelo da pessoa", () => {
  beforeAll(async () => {
    await lojaDeModelos().recarregar();
  });

  it("mostra os do Apud e o favo apagado com o que fazer", () => {
    const html = desenhar();
    expect(html).toContain("Do Apud");
    for (const n of ["ABNT", "APA", "NBR 14724", "7ª edição"]) expect(html).toContain(n);
    // O Em branco não escolhe o estilo das referências: não serve sozinho a um trabalho.
    expect(html).not.toContain("Em branco");
    expect(html).toContain("Seus modelos");
    expect(html).toContain("vazio-com-favo");
    expect(html).toContain("Salvar como modelo…");
    expect(html.match(/Usar este modelo/g)?.length).toBe(2);
    expect(html).toContain('aria-label="Mais opções de ABNT"');
    expect(html).toContain("Novo modelo…");
  });
});

describe("a galeria com modelos da pessoa", () => {
  beforeAll(async () => {
    const revista = comDadosDaInstituicao(modeloAPartirDe(modeloEmbutido("APA"), "Revista X"), { logo: { id: "l1", formato: "png", dados: "iVBORw0KGgo=" } });
    memoria.setItem("apud:modelo:Revista X.apudmodelo", JSON.stringify({ conteudo: escreverArquivoDeModelo(revista), modificado: 2 }));
    memoria.setItem("apud:modelo:Estragado.apudmodelo", JSON.stringify({ conteudo: "{", modificado: 1 }));
    await lojaDeModelos().recarregar();
  });

  it("cada cartão diz de onde vem e a revisão, com a logo na página pequena; o estragado mostra o problema", () => {
    const html = desenhar();
    expect(html).not.toContain("vazio-com-favo");
    expect(html).toContain("Revista X");
    expect(html).toMatch(/sobre a APA, revisão \d+/);
    expect(html).toContain("com a logo da instituição");
    expect(html).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(html).toContain("Estragado.apudmodelo");
    expect(html).toContain("Não dá para usar este modelo");
    expect(html.match(/Usar este modelo/g)?.length).toBe(3);
  });
});
