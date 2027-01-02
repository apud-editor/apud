// @vitest-environment jsdom
// A lista "O que mudou" desenhada (etapa 3e-3; R18c).

import { act } from "react";
import { createRoot } from "react-dom/client";

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { Documento } from "../documento/modelo";
import { foraDaNormaNoTrabalho } from "../modelos/fora-da-norma";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import ForaDaNormaDoTrabalho, { type VoltaDeUmaLinha } from "./ForaDaNormaDoTrabalho";
import { ligadasNoTrabalho, linhasDoResto, linhasDosAssuntos } from "./configuracoes-assuntos";
import { mudancasDoTrabalho } from "./o-que-mudou";
import { nomeDasParadas } from "../modelos/ajustes";
import { comAsParadas, escolhasSemValer, semAEscolha } from "./escolhas-sem-valer";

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

const mudancas = (modelo: typeof abnt, ajustes: Record<string, string>) =>
  mudancasDoTrabalho(abnt, modelo, ajustes, linhasDosAssuntos(abnt, modelo, { paginaDeTitulo: false }), escolhasDoTrabalho(abnt, ajustes), linhasDoResto(abnt, modelo, ligadasNoTrabalho([])));
const props = (doc: Documento, modelo = abnt, ajustes: Record<string, string> = {}) => ({
  fora: foraDaNormaNoTrabalho(abnt, modelo, doc),
  documento: doc,
  nomeDaNorma: "ABNT",
  mudancas: mudancas(modelo, ajustes),
  aoIrAoBloco: () => {},
  aoIrAConfiguracao: () => {},
});
const desenhar = (doc: Documento) => renderToStaticMarkup(<ForaDaNormaDoTrabalho {...props(doc)} />);

describe("as escolhas que não valem (R27o-4)", () => {
  const nome = abnt.identificacao.nome;
  const AJUSTES: Record<string, Record<string, string>> = { [nome]: { "regra inventada": "x", "Texto › fonte": "Arial" }, [nomeDasParadas(nome)]: { "Texto › fonte": "Georgia", "Texto › tamanho": "11 pt", "outra inventada": "y" } };

  it("a recusada aparece com o motivo, e a boa ao lado dela não; as paradas, todas, com “Usar todas”", () => {
    const semValer = escolhasSemValer(abnt, AJUSTES);
    expect(semValer).toEqual({
      recusadas: [{ chave: "regra inventada", valor: "x", motivo: "Essa regra não existe no modelo." }],
      paradas: [{ chave: "Texto › fonte", valor: "Georgia" }, { chave: "Texto › tamanho", valor: "11 pt" }, { chave: "outra inventada", valor: "y", motivo: "Essa regra não existe no modelo." }],
    });
    const html = renderToStaticMarkup(<ForaDaNormaDoTrabalho {...props(documento())} semValer={semValer} />);
    for (const t of ["Não estão valendo · 1", "Guardadas, sem valer · 3", "Usar todas", "Essa regra não existe no modelo."]) expect(html).toContain(t);
    expect(html).not.toContain("Nada mudou: o trabalho está como o modelo.");
  });

  it("“Tirar” tira só aquela; “Usar todas” as faz valer, e o que a pessoa escolheu depois fica", () => {
    expect(semAEscolha(AJUSTES, nome, "recusadas", "regra inventada")[nome]).toEqual({ "Texto › fonte": "Arial" });
    expect(semAEscolha(AJUSTES, nome, "paradas", "outra inventada")).toEqual({ [nome]: AJUSTES[nome], [nomeDasParadas(nome)]: { "Texto › fonte": "Georgia", "Texto › tamanho": "11 pt" } });
    expect(comAsParadas(AJUSTES, nome)).toEqual({ [nome]: { "Texto › fonte": "Arial", "Texto › tamanho": "11 pt", "outra inventada": "y", "regra inventada": "x" } });
  });
});

describe("Fora da norma, na tela", () => {
  it("trabalho dentro da norma: diz isso, sem lista", () => {
    const html = desenhar(documento());
    expect(html).toContain("Nada mudou: o trabalho está como o modelo.");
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
    const ajustes = { "Texto › tamanho": "14 pt" };
    const modelo = carregarNorma("abnt.txt", ajustes).modelo;
    const html = renderToStaticMarkup(<ForaDaNormaDoTrabalho {...props(doc, modelo, ajustes)} />);
    expect(html).toContain("Em todo o trabalho · 1");
    expect(html).toContain('<span class="fn-titulo" data-dica="Página e texto">Página e texto</span>');
    expect(html).toContain("Ir à configuração");
    expect(html).toContain('<span class="fn-item__nome" data-dica="Tamanho">Tamanho</span>');
    expect(html).toContain('<span class="fn-item__pedido">12 pt</span>');
    expect(html).toContain('<strong class="fn-item__valor">14 pt</strong>');
    expect(html).toContain("O modelo pede 12 pt; o trabalho tem 14 pt.");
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
    const montar = (doc: Documento, modelo = abnt, aoVoltar?: (v: VoltaDeUmaLinha) => void, ajustes: Record<string, string> = {}) => {
      const alvo = document.body.appendChild(document.createElement("div"));
      const raiz = createRoot(alvo);
      act(() => raiz.render(<ForaDaNormaDoTrabalho {...props(doc, modelo, ajustes)} {...(aoVoltar ? { aoVoltarAoModelo: aoVoltar } : {})} />));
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
      const ajustes = { "Texto › tamanho": "14 pt" };
      const modelo = carregarNorma("abnt.txt", ajustes).modelo;
      const { alvo, raiz } = montar(doc, modelo, (v) => pedidos.push(v), ajustes);
      act(() => alvo.querySelector<HTMLButtonElement>("[data-voltar]")!.click());
      expect(pedidos).toEqual([{ tipo: "linha", elemento: "texto", propriedade: "tamanho", valorDoModelo: "12 pt" }]);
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
