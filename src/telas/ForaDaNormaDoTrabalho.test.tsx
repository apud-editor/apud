// @vitest-environment jsdom
// A lista "Fora da norma" desenhada (etapa 3e-3).

import { act } from "react";
import { createRoot } from "react-dom/client";

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { Documento } from "../documento/modelo";
import { foraDaNormaNoTrabalho } from "../modelos/fora-da-norma";
import ForaDaNormaDoTrabalho, { type VoltaDeUmaLinha } from "./ForaDaNormaDoTrabalho";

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
    // R8g (linha 31): a frase de abertura saiu; a lista já diz tudo.
    expect(html).not.toContain("Onde este trabalho difere");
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
    expect(html).toContain('<span class="fn-titulo" data-dica="Texto">Texto</span>');
    expect(html).toContain('<span class="fn-item__nome" data-dica="Tamanho">Tamanho</span>');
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

  // O pedido do Francisco (18/12/2026): "Voltar ao modelo" em cada linha, sem mudar nada além daquela propriedade.
  describe("“Voltar ao modelo” em cada linha", () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const montar = (doc: Documento, modelo = abnt, aoVoltar?: (v: VoltaDeUmaLinha) => void) => {
      const alvo = document.body.appendChild(document.createElement("div"));
      const raiz = createRoot(alvo);
      act(() => raiz.render(<ForaDaNormaDoTrabalho fora={foraDaNormaNoTrabalho(abnt, modelo, doc)} documento={doc} nomeDaNorma="ABNT" aoIrAoBloco={() => {}} {...(aoVoltar ? { aoVoltarAoModelo: aoVoltar } : {})} />));
      return { alvo, raiz };
    };

    it("cada linha de um bloco tem o botão, que pede para tirar a exceção daquela propriedade no lugar do bloco", () => {
      const pedidos: VoltaDeUmaLinha[] = [];
      const { alvo, raiz } = montar(documento({ entrelinha: "simples", tamanho: "14 pt" }), abnt, (v) => pedidos.push(v));
      const botoes = alvo.querySelectorAll<HTMLButtonElement>("[data-voltar]");
      expect(botoes).toHaveLength(2);
      expect(botoes[0].textContent).toBe("Voltar ao modelo");
      expect(botoes[0].getAttribute("aria-label")).toMatch(/^Voltar ao modelo: (Entrelinha|Tamanho), Parágrafo/);
      act(() => botoes[1].click());
      expect(pedidos).toHaveLength(1);
      expect(pedidos[0]).toMatchObject({ tipo: "bloco", lugar: { parte: "texto", bloco: 0 } });
      expect(["entrelinha", "tamanho"]).toContain((pedidos[0] as { propriedade: string }).propriedade);
      act(() => raiz.unmount());
      alvo.remove();
    });

    it("uma linha do trabalho todo pede o valor da norma para aquele elemento e propriedade", () => {
      const pedidos: VoltaDeUmaLinha[] = [];
      const doc = documento();
      const modelo = carregarNorma("abnt.txt", { "Texto › tamanho": "14 pt" }).modelo;
      const { alvo, raiz } = montar(doc, modelo, (v) => pedidos.push(v));
      act(() => alvo.querySelector<HTMLButtonElement>("[data-voltar]")!.click());
      expect(pedidos).toEqual([{ tipo: "escolha", elemento: "texto", propriedade: "tamanho", valorDaNorma: "12 pt" }]);
      act(() => raiz.unmount());
      alvo.remove();
    });

    it("sem quem trate o pedido, as linhas não têm o botão", () => {
      const { alvo, raiz } = montar(documento({ entrelinha: "simples" }));
      expect(alvo.querySelector("[data-voltar]")).toBeNull();
      act(() => raiz.unmount());
      alvo.remove();
    });

    it("o valor da norma que cada linha carrega vem do modelo (a primeira opção, quando ele escolhe)", () => {
      const doc = documento({ entrelinha: "simples" });
      const itens = foraDaNormaNoTrabalho(abnt, abnt, doc).blocos[0].itens;
      expect(itens[0].daNorma).toBe("1,5");
    });
  });
});
