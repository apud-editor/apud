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

  it("bloco com “só este” fora da norma: aparece com a linha do que muda e o botão Ir ao bloco", () => {
    const html = desenhar(documento({ entrelinha: "simples" }));
    expect(html).toContain("Só em alguns blocos");
    expect(html).toContain("Onde este trabalho difere da ABNT");
    expect(html).toContain("Parágrafo · Um parágrafo.");
    expect(html).toContain("Ir ao bloco");
    expect(html).not.toContain("Em todo o trabalho");
  });

  // R0d-4, item 64: cada item de "Em todo o trabalho" diz o elemento, a propriedade, o que a norma pede e o que o trabalho tem.
  // Polimento da R6m-1: o elemento é o título do bloco e cada propriedade é uma linha "Propriedade, pedido → valor, fonte".
  it("“Em todo o trabalho”: o elemento no título, e uma linha por propriedade com o que a norma pede, o que o trabalho tem e a fonte", () => {
    const doc = documento();
    const modelo = carregarNorma("abnt.txt", { "Texto › tamanho": "14 pt" }).modelo;
    const html = renderToStaticMarkup(<ForaDaNormaDoTrabalho fora={foraDaNormaNoTrabalho(abnt, modelo, doc)} documento={doc} nomeDaNorma="ABNT" aoIrAoBloco={() => {}} />);
    expect(html).toContain("Em todo o trabalho");
    expect(html).toContain('<span class="fn-titulo" title="Texto">Texto</span>');
    expect(html).toContain('<span class="fn-item__nome" title="Tamanho">Tamanho</span>');
    expect(html).toContain('<span class="fn-item__pedido">12 pt</span>');
    expect(html).toContain('<strong class="fn-item__valor">14 pt</strong>');
    expect(html).toContain("A ABNT pede 12 pt; o trabalho tem 14 pt.");
    // Sem a frase de alarme de antes e sem “Ir ao bloco” (é do trabalho todo, não de um bloco).
    expect(html).not.toContain("Se o curso ou o orientador pediu assim");
    expect(html).not.toContain("Ir ao bloco");
  });

  it("um bloco com mais de uma propriedade fora da norma tem uma linha para cada, sob o mesmo título", () => {
    const html = desenhar(documento({ entrelinha: "simples", "tamanho": "14 pt" }));
    expect(html.match(/class="fn-bloco"/g)).toHaveLength(1);
    expect(html.match(/class="fn-item"/g)!.length).toBeGreaterThanOrEqual(2);
  });
});
