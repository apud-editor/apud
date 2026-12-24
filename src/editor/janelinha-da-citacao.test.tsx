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

  // R8e (linha 6): antes, o clique fora gravava e o Esc descartava. Agora os dois fecham sem gravar e guardam o rascunho.
  it("clicar fora não grava: com algo mudado, guarda o rascunho (para o “Continuar”); sem mudança, só fecha", async () => {
    const aoAplicar = vi.fn();
    const aoFechar = vi.fn();
    const aoGuardarRascunho = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} aoFechar={aoFechar} aoGuardarRascunho={aoGuardarRascunho} />);
    await escrever(campo(), "7");
    await act(async () => void document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(aoAplicar).not.toHaveBeenCalled();
    expect(aoFechar).not.toHaveBeenCalled();
    expect(aoGuardarRascunho).toHaveBeenCalledTimes(1);
    expect(aoGuardarRascunho.mock.calls[0][0].paginas).toEqual(["7"]);
    m.desmontar();
    const aoFechar2 = vi.fn();
    const aoGuardar2 = vi.fn();
    await m.desenhar(<Janelinha aoFechar={aoFechar2} aoGuardarRascunho={aoGuardar2} />);
    await act(async () => void document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(aoFechar2).toHaveBeenCalledTimes(1);
    expect(aoGuardar2).not.toHaveBeenCalled();
  });

  it("o Esc e o ✕, com a página mudada, guardam o rascunho sem gravar", async () => {
    for (const fechar of [() => m.tecla(campo(), "Escape"), () => m.clicar(botao("Fechar"))]) {
      const aoAplicar = vi.fn();
      const aoGuardarRascunho = vi.fn();
      await m.desenhar(<Janelinha aoAplicar={aoAplicar} aoGuardarRascunho={aoGuardarRascunho} />);
      await escrever(campo(), "99");
      await fechar();
      expect(aoAplicar).not.toHaveBeenCalled();
      expect(aoGuardarRascunho).toHaveBeenCalledTimes(1);
      m.desmontar();
    }
  });

  it("“Cancelar” descarta calado; “Salvar” grava (o “OK” virou “Salvar”)", async () => {
    const aoFechar = vi.fn();
    const aoGuardarRascunho = vi.fn();
    await m.desenhar(<Janelinha aoFechar={aoFechar} aoGuardarRascunho={aoGuardarRascunho} />);
    await escrever(campo(), "12");
    await m.clicar(botao("Cancelar"));
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoGuardarRascunho).not.toHaveBeenCalled();
    m.desmontar();
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha aoAplicar={aoAplicar} />);
    expect(botao("OK")).toBeUndefined();
    await escrever(campo(), "12");
    await m.clicar(botao("Salvar"));
    expect(obrasDaCitacao(aoAplicar.mock.calls[0][0])[0].localizador).toEqual({ tipo: "pagina", valor: "12" });
  });

  it("o rascunho do “Continuar” volta como estava: a página escrita e o texto antes aberto", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(
      <Janelinha
        aoAplicar={aoAplicar}
        rascunho={{ citacao: { tipo: "parenteses", obras: [{ referencia: "silva" }] }, paginas: ["44"], textos: [{ antes: "cf.", depois: "" }], abertos: [0], trazidas: [], fora: [] }}
      />,
    );
    expect(campo().value).toBe("44");
    expect(doc().querySelector<HTMLInputElement>("#jc-antes-0")?.value).toBe("cf.");
    await m.tecla(campo(), "Enter");
    const obra = obrasDaCitacao(aoAplicar.mock.calls[0][0])[0];
    expect(obra.localizador).toEqual({ tipo: "pagina", valor: "44" });
    expect(obra.antes).toBe("cf.");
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

  it("“Na norma” e “Outra obra” ficam no pé, fora do miolo que rola (R18c)", async () => {
    await m.desenhar(<Janelinha />);
    const pe = doc().querySelector(".ap-janelinha__pe")!;
    expect(pe.textContent).toContain("Na norma");
    expect(pe.textContent).toContain("Outra obra");
    expect(doc().querySelector(".ap-janelinha__corpo")!.textContent).not.toContain("Na norma");
  });

  it("tirar uma de duas obras deixa a outra", async () => {
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha citacao={{ tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "lima" }] }} aoAplicar={aoAplicar} />);
    await m.clicar(botao(/Mais ações da obra Silva/));
    await m.clicar(botao("Tirar desta citação"));
    await m.tecla(campo(), "Enter");
    expect(obrasDaCitacao(aoAplicar.mock.calls[0][0]).map((o) => o.referencia)).toEqual(["lima"]);
  });

  it("“Editar a obra” leva junto a página mudada (grava) e abre a obra no formulário", async () => {
    const aoEditarObra = vi.fn();
    const aoAplicar = vi.fn();
    await m.desenhar(<Janelinha aoEditarObra={aoEditarObra} aoAplicar={aoAplicar} />);
    await escrever(campo(), "8");
    await m.clicar(botao(/Editar a obra/));
    expect(aoAplicar).toHaveBeenCalledTimes(1);
    expect(aoEditarObra).toHaveBeenCalledWith(silva);
  });

  it("“Editar a obra” sem mudança só fecha e abre a obra no formulário", async () => {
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

  // R8e (linha 37 da lista final): a obra sem autor aparece pelo título, como na gaveta e na norma.
  it("na lista de obras, a obra sem autor aparece pelo título, com “sem autor” embaixo", () => {
    const manual = { ...livro("manual", "X", "Y", 2020, "Manual de redação"), autores: [] } as Referencia;
    const itens = itensDaListaDeObras([manual], [], {}, new Set(), () => {});
    const item = itens.find((i) => i.tipo === "item")!;
    expect(item.tipo === "item" && [item.forte, item.detalhe]).toEqual(["Manual de redação", "sem autor"]);
  });
});
