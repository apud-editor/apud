// @vitest-environment jsdom
// A janelinha da citação refeita nas peças (R6i, M-22, M-25): a página, trocar a obra (do trabalho e da biblioteca),
// "Outra obra", tirar uma obra, "Editar a obra", e o que Enter, Esc e o clique fora fazem.

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { previaDaCitacao } from "../citacoes/todas";
import type { Citacao, Referencia } from "../documento/modelo";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { montagem } from "../pecas/montar-no-teste";
import JanelinhaDaCitacao, { itensDaListaDeObras } from "./JanelinhaDaCitacao";

const livro = (id: string, sobrenome: string, prenomes: string, ano: number, titulo = `Obra ${id}`): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes }], titulo, data: { ano } });
const silva = livro("silva", "Silva", "Ana", 2019);
const lima = livro("lima", "Lima", "Beto", 2018);
const daBiblioteca: ObraDaBiblioteca = { codigo: "b1", revisao: 1, obra: livro("pavan", "Pavan", "Joana", 2025, "Redes de cuidado") } as unknown as ObraDaBiblioteca;
const refs = [silva, lima];
const perfil = carregarNorma("abnt.txt").perfil;
const doc = () => document.body;
const obrasDaCitacao = (c: Citacao) => (c.tipo === "parenteses" ? c.obras : []);

function Janelinha({ citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }] } as Citacao, ...props }: Partial<React.ComponentProps<typeof JanelinhaDaCitacao>> & { citacao?: Citacao }) {
  return (
    <JanelinhaDaCitacao
      estado={{ aberta: true, chave: 1, pos: 1, citacao, posicao: { x: 10, y: 10, acima: 0 } }}
      referencias={refs}
      previa={(c) => previaDaCitacao([], [...refs, daBiblioteca.obra], perfil, c)}
      aoAplicar={() => {}}
      aoAbrirJanela={() => {}}
      aoRemover={() => {}}
      aoFechar={() => {}}
      {...props}
    />
  );
}

const campo = (i = 0) => doc().querySelector<HTMLInputElement>(`#jc-pagina-${i}`)!;
const escrever = (el: HTMLInputElement, valor: string) =>
  act(async () => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    set.call(el, valor);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
const botao = (nome: RegExp | string) => Array.from(doc().querySelectorAll<HTMLButtonElement>("button")).find((b) => (typeof nome === "string" ? b.textContent?.trim() === nome || b.getAttribute("aria-label") === nome : nome.test(`${b.textContent} ${b.getAttribute("aria-label") ?? ""}`)))!;

describe("a janelinha da citação (R6i)", () => {
  const m = montagem();
  afterEach(() => vi.restoreAllMocks());

  it("escrever a página e dar Enter grava a citação com a página", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} />);
    await escrever(campo(), "15");
    await m.tecla(campo(), "Enter");
    expect(aoAplicar).toHaveBeenCalledTimes(1);
    const c = aoAplicar.mock.calls[0][0] as Citacao;
    expect(obrasDaCitacao(c)[0].localizador).toEqual({ tipo: "pagina", valor: "15" });
  });

  it("o Esc descarta o que foi escrito: não grava e fecha", async () => {
    const aoAplicar = vi.fn();
    const aoFechar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} aoFechar={aoFechar} />);
    await escrever(campo(), "15");
    await m.tecla(campo(), "Escape");
    expect(aoAplicar).not.toHaveBeenCalled();
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("clicar fora grava o que já está certo; sem mudança, só fecha", async () => {
    const aoAplicar = vi.fn();
    const aoFechar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} aoFechar={aoFechar} />);
    await escrever(campo(), "7");
    await act(async () => void document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(aoAplicar).toHaveBeenCalledTimes(1);
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("a página que não se entende pede correção e não fecha", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} />);
    await escrever(campo(), "p. ???");
    await m.tecla(campo(), "Enter");
    expect(aoAplicar).not.toHaveBeenCalled();
    expect(doc().querySelector(".citar-erro")).not.toBeNull();
  });

  it("trocar a obra: a lista mostra as do trabalho e as da biblioteca, e a escolhida entra na citação", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} biblioteca={[daBiblioteca]} />);
    await m.clicar(doc().querySelector(".citar-obra__nome")!);
    const grupos = Array.from(doc().querySelectorAll(".ap-menu__grupo")).map((g) => g.textContent);
    expect(grupos).toEqual(["Neste trabalho", "Na biblioteca"]);
    // A obra que a citação já tem não se oferece para trocar por ela mesma... mas a outra do trabalho, sim.
    const linhas = Array.from(doc().querySelectorAll<HTMLElement>("[data-linha]")).map((l) => l.textContent ?? "");
    expect(linhas.some((l) => l.includes("Lima"))).toBe(true);
    await m.clicar(Array.from(doc().querySelectorAll<HTMLElement>("[data-linha]")).find((l) => l.textContent?.includes("Lima"))!);
    await m.tecla(campo(), "Enter");
    expect(obrasDaCitacao(aoAplicar.mock.calls[0][0])[0].referencia).toBe("lima");
  });

  it("escolher uma obra só da biblioteca a traz para o trabalho antes de citar", async () => {
    const aoAplicar = vi.fn();
    const trazer = vi.fn((o: ObraDaBiblioteca) => o.obra);
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} biblioteca={[daBiblioteca]} trazerDaBiblioteca={trazer} />);
    await m.clicar(doc().querySelector(".citar-obra__nome")!);
    await m.clicar(Array.from(doc().querySelectorAll<HTMLElement>("[data-linha]")).find((l) => l.textContent?.includes("Pavan"))!);
    expect(trazer).toHaveBeenCalledWith(daBiblioteca);
    await m.tecla(campo(), "Enter");
    expect(obrasDaCitacao(aoAplicar.mock.calls[0][0])[0].referencia).toBe("pavan");
  });

  it("a busca da lista acha a obra pelo título, e o Esc volta para a citação sem fechar a janelinha", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Janelinha aoFechar={aoFechar} biblioteca={[daBiblioteca]} />);
    await m.clicar(doc().querySelector(".citar-obra__nome")!);
    const busca = doc().querySelector<HTMLInputElement>(".ap-menu__busca input")!;
    await escrever(busca, "redes de cuidado");
    expect(Array.from(doc().querySelectorAll("[data-linha]")).map((l) => l.textContent)).toEqual([expect.stringContaining("Pavan")]);
    await m.tecla(busca, "Escape");
    expect(doc().querySelector(".ap-menu")).toBeNull();
    expect(campo()).not.toBeNull();
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("“Outra obra” acrescenta uma obra à citação, com a página dela", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} />);
    await m.clicar(botao("Outra obra"));
    await m.clicar(Array.from(doc().querySelectorAll<HTMLElement>("[data-linha]")).find((l) => l.textContent?.includes("Lima"))!);
    expect(campo(1)).not.toBeNull();
    await escrever(campo(1), "4");
    await m.tecla(campo(1), "Enter");
    const obras = obrasDaCitacao(aoAplicar.mock.calls[0][0]);
    expect(obras.map((o) => o.referencia)).toEqual(["silva", "lima"]);
    expect(obras[1].localizador).toEqual({ tipo: "pagina", valor: "4" });
  });

  it("abre já na lista de “Outra obra” quando vem do “+ outra obra” do “@”", async () => {
    await m.desenhar(<Janelinha comecarPorOutraObra />);
    expect(doc().querySelector(".ap-menu__busca input")).not.toBeNull();
    expect(doc().querySelector(".citar-apoio")?.textContent).toContain("Outra obra");
  });

  it("tirar uma de duas obras deixa a outra", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha citacao={{ tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "lima" }] }} aoAplicar={aoAplicar} />);
    await m.clicar(botao("Tirar a obra 1 da citação"));
    await m.tecla(campo(), "Enter");
    expect(obrasDaCitacao(aoAplicar.mock.calls[0][0]).map((o) => o.referencia)).toEqual(["lima"]);
  });

  it("“Editar a obra” fecha gravando e abre a obra no formulário", async () => {
    const aoEditarObra = vi.fn();
    const aoFechar = vi.fn();
    await m.desenhar(<Janelinha aoEditarObra={aoEditarObra} aoFechar={aoFechar} />);
    await m.clicar(botao(/Editar a obra/));
    expect(aoEditarObra).toHaveBeenCalledWith(silva);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("o foco entra no campo da página e, ao fechar com Esc, volta para onde estava", async () => {
    const ponto = document.createElement("button");
    document.body.appendChild(ponto);
    ponto.focus();
    await m.desenhar(<Janelinha />);
    expect(document.activeElement).toBe(campo());
    await m.tecla(campo(), "Escape");
    expect(document.activeElement).toBe(ponto);
    ponto.remove();
  });

  it("uma obra de outro autor com o mesmo sobrenome ganha a inicial na lista (M-21)", () => {
    const outraSilva = livro("silva2", "Silva", "Carlos", 2019);
    const itens = itensDaListaDeObras([silva, outraSilva], [], {}, new Set(), () => {});
    const fortes = itens.flatMap((i) => (i.tipo === "item" ? [i.forte] : []));
    expect(fortes).toEqual(["Silva, A.", "Silva, C."]);
  });
});
