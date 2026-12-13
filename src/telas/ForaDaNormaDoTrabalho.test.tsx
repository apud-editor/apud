// A lista "Fora da norma" desenhada (etapa 3e-3).

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { Documento } from "../documento/modelo";
import { foraDaNormaNoTrabalho } from "../modelos/fora-da-norma";
import ForaDaNormaDoTrabalho from "./ForaDaNormaDoTrabalho";

const abnt = carregarModelo("abnt.txt");

const documento = (excecoes?: Record<string, string>) =>
  ({
    versao: 10,
    dados: { tipo: "disciplina", idioma: "pt-BR", titulo: "", autores: [] },
    abertura: { semIdentificacao: false, blocos: [] },
    blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }], ...(excecoes ? { excecoes } : {}) }],
    referencias: [],
    imagens: [],
  }) as unknown as Documento;

const desenhar = (doc: Documento) =>
  renderToStaticMarkup(<ForaDaNormaDoTrabalho fora={foraDaNormaNoTrabalho(abnt, abnt, doc)} documento={doc} nomeDaNorma="ABNT" aoIrAoBloco={() => {}} />);

describe("Fora da norma, na tela", () => {
  it("trabalho dentro da norma: diz isso, sem lista", () => {
    const html = desenhar(documento());
    expect(html).toContain("Nada fora da norma");
    expect(html).not.toContain("Ir ao bloco");
  });

  it("bloco com “só este” fora da norma: aparece com o aviso e o botão Ir ao bloco", () => {
    const html = desenhar(documento({ entrelinha: "simples" }));
    expect(html).toContain("Só em alguns blocos");
    expect(html).toContain("Parágrafo · Um parágrafo.");
    expect(html).toContain("Ir ao bloco");
    expect(html).not.toContain("Em todo o trabalho");
  });

  // R0d-4, item 64 do roteiro: cada item de "Em todo o trabalho" saía em duas linhas ("tamanho" e ": 14 pt") e sem dizer o elemento.
  it("“Em todo o trabalho”: cada item sai numa linha só, com o elemento, a propriedade, o valor e o que a norma pede", () => {
    const doc = documento();
    const modelo = carregarNorma("abnt.txt", { "Texto › tamanho": "14 pt" }).modelo;
    const html = renderToStaticMarkup(<ForaDaNormaDoTrabalho fora={foraDaNormaNoTrabalho(abnt, modelo, doc)} documento={doc} nomeDaNorma="ABNT" aoIrAoBloco={() => {}} />);
    expect(html).toContain("Em todo o trabalho");
    // O elemento (como as outras telas das configurações o escrevem) e a propriedade, no mesmo trecho que o valor.
    expect(html).toContain('<li><span class="fora-escolha"><strong>Texto</strong> · tamanho: 14 pt<span class="dica-form"> — a ABNT pede 12 pt');
    expect(html).toContain("a ABNT pede 12 pt");
  });
});
