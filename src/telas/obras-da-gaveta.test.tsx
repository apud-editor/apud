// @vitest-environment jsdom
// A lista de obras da gaveta Referências (R6i, M-27, M-47): abrir a obra no lugar, "Selecionar", as marcas.

import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import ObrasDaGaveta from "./ObrasDaGaveta";
import { resumirOQueFalta } from "../referencias/faltam";

const livro = (id: string, sobrenome: string, ano: number, extra: Partial<Referencia> = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo: `Obra de ${sobrenome}`, data: { ano }, ...extra }) as Referencia;
const silva = livro("silva", "Silva", 2019);
const lima = livro("lima", "Lima", 2018, { biblioteca: { codigo: "b1", revisao: 1, travada: true } });
const costa = livro("costa", "Costa", 2020, { biblioteca: { codigo: "b2", revisao: 1, soNesteTrabalho: true } });
const estilo = { montar: async () => [[{ texto: "SILVA, Ana. Obra de Silva. 2019." }]], camposMostrados: async () => new Set(["editora"]) } as unknown as EstiloDoFormulario;

// O botão "Selecionar" mora ao lado da busca, na Gaveta (R19c): aqui, um igual.
function Lista(props: Partial<React.ComponentProps<typeof ObrasDaGaveta>>) {
  const [selecionando, setSelecionando] = useState(false);
  return (
    <>
    <button type="button" aria-label="Selecionar obras" onClick={() => setSelecionando((s) => !s)} />
    <ObrasDaGaveta
      selecionando={selecionando}
      aoMudarSelecao={setSelecionando}
      obras={[silva, lima, costa]}
      anos={{}}
      citacoes={new Map()}
      nosBlocos={new Map()}
      marcas={{}}
      foraDaLista={[]}
      aoCitar={() => {}}
      aoEditar={() => {}}
      aoNovoCapitulo={() => {}}
      aoApagar={() => {}}
      {...props}
    />
    </>
  );
}
const resumos = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>(".obra-da-gaveta__resumo"));
const botao = (nome: string) => Array.from(document.body.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === nome || b.getAttribute("aria-label") === nome)!;

describe("a lista de obras da gaveta (R6i)", () => {
  const m = montagem();

  it("clicar numa obra a abre no lugar, com a referência e as ações; clicar de novo fecha; só uma aberta", async () => {
    await m.desenhar(<Lista estilo={estilo} />);
    expect(document.body.querySelector(".obra-da-gaveta__aberta")).toBeNull();
    await m.clicar(resumos()[0]);
    await act(async () => {});
    expect(document.body.querySelectorAll(".obra-da-gaveta__aberta")).toHaveLength(1);
    expect(document.body.querySelector(".obra-da-gaveta__referencia")?.textContent).toContain("SILVA, Ana");
    expect(botao("Citar")).toBeDefined();
    expect(botao("Editar")).toBeDefined();
    await m.clicar(resumos()[1]);
    expect(document.body.querySelectorAll(".obra-da-gaveta__aberta")).toHaveLength(1);
    expect(resumos()[0].getAttribute("aria-expanded")).toBe("false");
    expect(resumos()[1].getAttribute("aria-expanded")).toBe("true");
    await m.clicar(resumos()[1]);
    expect(document.body.querySelector(".obra-da-gaveta__aberta")).toBeNull();
  });

  it("“Citar” e “Editar” da obra aberta chamam a tela com a obra", async () => {
    const aoCitar = vi.fn();
    const aoEditar = vi.fn();
    await m.desenhar(<Lista aoCitar={aoCitar} aoEditar={aoEditar} />);
    await m.clicar(resumos()[0]);
    await m.clicar(botao("Citar"));
    expect(aoCitar).toHaveBeenCalledWith([silva]);
    await m.clicar(botao("Editar"));
    expect(aoEditar).toHaveBeenCalledWith(silva);
  });

  it("“Selecionar” põe um círculo em cada obra, e “Citar” faz uma citação só com as escolhidas", async () => {
    const aoCitar = vi.fn();
    await m.desenhar(<Lista aoCitar={aoCitar} />);
    expect(document.body.querySelectorAll('[role="checkbox"]')).toHaveLength(0);
    await m.clicar(botao("Selecionar obras"));
    expect(document.body.querySelectorAll('[role="checkbox"]')).toHaveLength(3);
    await m.clicar(resumos()[0]);
    await m.clicar(resumos()[2]);
    expect(document.body.querySelector(".obras-da-gaveta__quantas")?.textContent).toBe("2 obras escolhidas");
    await m.clicar(Array.from(document.body.querySelectorAll<HTMLButtonElement>(".obras-da-gaveta__cartao button")).find((b) => b.textContent?.includes("Citar"))!);
    expect(aoCitar).toHaveBeenCalledTimes(1);
    expect(aoCitar.mock.calls[0][0].map((o: Referencia) => o.id)).toEqual(["silva", "costa"]);
    // Depois de citar, a escolha acaba.
    expect(document.body.querySelector(".obras-da-gaveta__cartao")).toBeNull();
  });

  it("Ctrl+clique escolhe a obra sem abri-la e liga o Selecionar", async () => {
    await m.desenhar(<Lista />);
    await act(async () => void resumos()[1].dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true })));
    expect(document.body.querySelectorAll('[role="checkbox"]')).toHaveLength(3);
    expect(document.body.querySelector('[role="checkbox"][aria-checked="true"]')).not.toBeNull();
    expect(document.body.querySelector(".obra-da-gaveta__aberta")).toBeNull();
  });

  it("o Selecionar fecha a obra que estava aberta", async () => {
    await m.desenhar(<Lista />);
    await m.clicar(resumos()[0]);
    await m.clicar(botao("Selecionar obras"));
    expect(document.body.querySelector(".obra-da-gaveta__aberta")).toBeNull();
  });

  it("sem “Citar” na tela (o documento de exemplo), não há o botão Citar", async () => {
    await m.desenhar(<Lista aoCitar={undefined} />);
    await m.clicar(resumos()[0]);
    expect(Array.from(document.body.querySelectorAll("button")).some((b) => b.textContent?.trim() === "Citar")).toBe(false);
  });

  it("o cadeado cinza marca a obra travada e “só neste trabalho” é uma etiqueta; “faltam dados” vem do modelo", async () => {
    await m.desenhar(<Lista estilo={estilo} />);
    await act(async () => {});
    const linhas = Array.from(document.body.querySelectorAll<HTMLElement>(".obra-da-gaveta"));
    expect(linhas[1].querySelector(".obra-da-gaveta__cadeado")).not.toBeNull();
    expect(linhas[0].querySelector(".obra-da-gaveta__cadeado")).toBeNull();
    expect(linhas[2].textContent).toContain("só neste trabalho");
    // O modelo mostra a editora e nenhuma das três tem: as três faltam dados.
    expect(linhas.every((l) => l.textContent?.includes("faltam dados"))).toBe(true);
    // R8g, linha 44: as etiquetas ficam dentro da caixa da obra (o botão do resumo, que ganha o fundo quando a obra é escolhida ou aberta).
    for (const l of linhas) expect(l.querySelector(".obra-da-gaveta__resumo .obra-da-gaveta__marcas")?.textContent).toContain("faltam dados");
    expect(linhas[2].querySelector(".obra-da-gaveta__resumo .obra-da-gaveta__marcas")?.textContent).toContain("só neste trabalho");
  });

  it("o “Ver” da janela Exportar mostra só as obras com dados faltando, com “Mostrar todas” (R8f, linha 55)", async () => {
    const editora = livro("editora", "Souza", 2021, { editora: "Ática" } as Partial<Referencia>);
    const mostrarTodas = vi.fn();
    // As três são citadas: saem no que se exporta (R9b, W19).
    const citadas = new Map([["silva", 1], ["editora", 1], ["lima", 2]]);
    await m.desenhar(<Lista obras={[silva, editora, lima]} citacoes={citadas} estilo={estilo} soAsQueFaltam={{ aoMostrarTodas: mostrarTodas }} />);
    await act(async () => {});
    // A Souza tem a editora (o único dado que o modelo mostra): não falta nada, e ela sai da lista.
    expect(resumos().map((r) => r.textContent)).toEqual([expect.stringContaining("Silva"), expect.stringContaining("Lima")]);
    expect(document.body.querySelector(".obras-da-gaveta__filtro")?.textContent).toContain("Só as obras com dados faltando");
    await m.clicar(botao("Mostrar todas"));
    expect(mostrarTodas).toHaveBeenCalledTimes(1);
    // Sem o filtro, as três.
    await m.desenhar(<Lista obras={[silva, editora, lima]} estilo={estilo} />);
    await act(async () => {});
    expect(resumos()).toHaveLength(3);
    expect(document.body.querySelector(".obras-da-gaveta__filtro")).toBeNull();
    // Todas completas: a linha diz que não há nenhuma.
    await m.desenhar(<Lista obras={[editora]} estilo={estilo} soAsQueFaltam={{ aoMostrarTodas: mostrarTodas }} />);
    await act(async () => {});
    expect(resumos()).toHaveLength(0);
    expect(document.body.querySelector(".obras-da-gaveta__filtro")?.textContent).toContain("Nenhuma obra com dados faltando");
  });

  it("W19 (R9b): o “Ver” deixa de fora a obra “ainda não citada”, que não sai no que se exporta; a marcada e a do bloco ficam", async () => {
    const pinto = livro("pinto", "Pinto", 2017);
    const nunes = livro("nunes", "Nunes", 2016);
    await m.desenhar(
      <Lista obras={[silva, lima, pinto, nunes]} citacoes={new Map([["silva", 1]])} nosBlocos={new Map([["lima", 1]])} marcas={{ pinto: "consultada" }} estilo={estilo} soAsQueFaltam={{ aoMostrarTodas: () => {} }} />,
    );
    await act(async () => {});
    expect(resumos().map((r) => r.textContent)).toEqual([expect.stringContaining("Silva"), expect.stringContaining("Lima"), expect.stringContaining("Pinto")]);
  });

  it("a conta da janela Exportar é a mesma da etiqueta (R8f)", async () => {
    const editora = livro("editora", "Souza", 2021, { editora: "Ática" } as Partial<Referencia>);
    expect((await resumirOQueFalta([silva, editora, lima], estilo)).obras).toBe(2);
    expect((await resumirOQueFalta([], estilo)).obras).toBe(0);
  });

  it("tirar do trabalho pede confirmação antes (a confirmação de perda, com o foco em Cancelar), e só depois a obra sai", async () => {
    const aoApagar = vi.fn();
    await m.desenhar(<Lista aoApagar={aoApagar} citacoes={new Map([["silva", 2]])} />);
    await m.clicar(resumos()[0]);
    await m.clicar(botao("Mais ações de Obra de Silva"));
    await m.clicar(Array.from(document.body.querySelectorAll<HTMLElement>("[data-linha]")).find((l) => l.textContent?.includes("Tirar deste trabalho…"))!);
    expect(aoApagar).not.toHaveBeenCalled();
    const janela = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(janela.textContent).toContain("Tirar Silva (2019) deste trabalho?");
    expect(janela.textContent).toContain("citada 2 vezes");
    expect(janela.textContent).toContain("A obra continua na Biblioteca.");
    expect(document.activeElement?.textContent).toBe("Cancelar");
    await m.clicar(botao("Tirar do trabalho"));
    expect(aoApagar).toHaveBeenCalledWith("silva");
  });

  it("o cadeado da obra aberta (R6j): aberto trava com um clique; fechado pede para destravar; no trabalho travado, não aparece", async () => {
    const aoTravar = vi.fn();
    const ligada = livro("pavan", "Pavan", 2021, { biblioteca: { codigo: "b9", revisao: 1 } });
    await m.desenhar(<Lista obras={[ligada, lima, silva]} aoTravar={aoTravar} />);
    await m.clicar(resumos()[0]);
    await m.clicar(botao("Travar a obra"));
    expect(aoTravar).toHaveBeenLastCalledWith("pavan", true);
    await m.clicar(resumos()[1]);
    await m.clicar(botao("Destravar a obra…"));
    expect(aoTravar).toHaveBeenLastCalledWith("lima", false);
    // A obra sem ligação não tem cadeado.
    await m.clicar(resumos()[2]);
    expect(botao("Travar a obra")).toBeUndefined();
    await m.desenhar(<Lista obras={[ligada]} aoTravar={aoTravar} trabalhoTravado />);
    await m.clicar(resumos()[0]);
    expect(botao("Travar a obra")).toBeUndefined();
    expect(document.body.querySelector(".obra-da-gaveta__cadeado")).not.toBeNull();
  });

  it("“Pôr na biblioteca” aparece no ⋯ só da obra “só neste trabalho”", async () => {
    const aoPorNaBiblioteca = vi.fn();
    await m.desenhar(<Lista aoPorNaBiblioteca={aoPorNaBiblioteca} />);
    await m.clicar(resumos()[0]);
    await m.clicar(botao("Mais ações de Obra de Silva"));
    expect(Array.from(document.body.querySelectorAll("[data-linha]")).some((l) => l.textContent?.includes("Pôr na biblioteca"))).toBe(false);
    await m.clicar(resumos()[2]);
    await m.clicar(botao("Mais ações de Obra de Costa"));
    await m.clicar(Array.from(document.body.querySelectorAll<HTMLElement>("[data-linha]")).find((l) => l.textContent?.includes("Pôr na biblioteca"))!);
    expect(aoPorNaBiblioteca).toHaveBeenCalledWith("costa");
  });
});
