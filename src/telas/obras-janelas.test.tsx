// @vitest-environment jsdom
// R6m-2: o jeito de usar as janelas das obras (teclado, foco, o que acontece ao clicar): a confirmação de "Refazer a
// biblioteca", a janela "Importar obras" (Esc, foco que volta, "Conferir" na mesma janela) e a janela "O que foi colado".

import { describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";
import BibliotecaIndisponivel from "./BibliotecaIndisponivel";
import { JanelaDoQueNaoVeio } from "./ConferenciaDoTexto";
import { ObrasParaTrazer } from "./TrazerObras";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { Conferencia } from "../trazer/texto/tradutor";

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;
const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === texto) as HTMLButtonElement | undefined;

describe("Refazer a biblioteca pede confirmação (é uma ação perigosa)", () => {
  const m = montagem();
  const loja = () => ({ refazer: vi.fn(async () => ({ copia: "Biblioteca (antes).apud" })), atual: () => ({ obras: [] }) }) as unknown as LojaDaBiblioteca & { refazer: ReturnType<typeof vi.fn> };

  it("o botão só abre a pergunta; o foco começa em Cancelar e nada é refeito até o botão perigoso", async () => {
    const l = loja();
    const aoRefazer = vi.fn();
    await m.desenhar(<BibliotecaIndisponivel erro="o arquivo está estragado" loja={l} lerTrabalhos={async () => []} aoRefazer={aoRefazer} />);
    await m.clicar(botao("Refazer a biblioteca a partir dos trabalhos")!);
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Refazer a biblioteca?");
    expect(l.refazer).not.toHaveBeenCalled();
    expect((document.activeElement as HTMLElement).textContent).toBe("Cancelar");
    await m.clicar(botao("Cancelar")!);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(l.refazer).not.toHaveBeenCalled();
    await m.clicar(botao("Refazer a biblioteca a partir dos trabalhos")!);
    await m.clicar(botao("Refazer a biblioteca")!);
    expect(l.refazer).toHaveBeenCalledTimes(1);
    expect(aoRefazer).toHaveBeenCalledWith({ obras: 0, copia: "Biblioteca (antes).apud" });
  });

  it("o Esc cancela a pergunta, e o foco volta ao botão que a abriu", async () => {
    const l = loja();
    await m.desenhar(<BibliotecaIndisponivel erro="x" loja={l} lerTrabalhos={async () => []} aoRefazer={() => {}} />);
    const abrir = botao("Refazer a biblioteca a partir dos trabalhos")!;
    abrir.focus();
    await m.clicar(abrir);
    await m.tecla(document.activeElement!, "Escape");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(abrir);
    expect(l.refazer).not.toHaveBeenCalled();
  });
});

describe("a janela Importar obras", () => {
  const m = montagem();
  const obras = [livro("a", "Silva", "Um livro"), livro("b", "Costa", "Outro livro")].map((referencia) => ({ referencia, perdas: [] }));
  const desenhar = (aoFechar: () => void) =>
    m.desenhar(<ObrasParaTrazer obras={obras} introducao="2 obras em “a.bib”." existentes={[]} biblioteca={null} tambemNoTrabalho={false} aoTrazer={() => ({ entraram: 2, jaEstavam: 0 })} aoFechar={aoFechar} />);

  it("o Esc fecha a janela sem importar nada", async () => {
    const aoFechar = vi.fn();
    await desenhar(aoFechar);
    await m.tecla(document.activeElement!, "Escape");
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("a frase do alto é uma linha só, e sem trabalho aberto não há a caixa “Usar neste trabalho”", async () => {
    await desenhar(() => {});
    expect(document.querySelector(".ob-imp__resumo p")?.textContent).toBe("2 obras em “a.bib”.");
    expect(document.body.textContent).not.toContain("Usar neste trabalho");
  });

  it("“Conferir” abre a obra na mesma janela, e “Voltar à lista” traz a lista de volta com o que estava marcado", async () => {
    await desenhar(() => {});
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    await m.clicar(document.querySelector('button[aria-label^="Conferir Silva"]')!);
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe("Conferir a obra");
    await m.clicar(botao("Voltar à lista")!);
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe("Importar obras");
    expect(botao("Importar 2 obras")).toBeDefined();
  });

  it("desmarcar uma obra muda o botão, e com nenhuma marcada ele fica desligado", async () => {
    await desenhar(() => {});
    await m.clicar(document.querySelector('[role="checkbox"][aria-label^="Importar Silva"]')!);
    expect(botao("Importar 1 obra")).toBeDefined();
    await m.clicar(document.querySelector('[role="checkbox"][aria-label^="Importar Costa"]')!);
    expect(botao("Importar")!.disabled).toBe(true);
  });
});

describe("a janela O que foi colado", () => {
  const m = montagem();
  const conferencia: Conferencia = {
    reconhecido: { titulos: 0, paragrafos: 1, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 0, figuras: 0 },
    simples: [],
    naoVeio: [],
    sugestoes: [{ id: "ignorar", tipo: "ignorar", ate: 1, pontos: [{ ate: 0, texto: "UNIVERSIDADE" }, { ate: 1, texto: "Orientador" }] }],
  };

  it("escolher o ponto do “ignorar até” pelo menu marca a sugestão e aplica o ponto escolhido", async () => {
    const aoAplicar = vi.fn(() => true);
    await m.desenhar(<JanelaDoQueNaoVeio conferencia={conferencia} aoFechar={() => {}} aoAplicar={aoAplicar} />);
    expect(botao("Aplicar as marcadas")!.disabled).toBe(true);
    await m.clicar(botao("“Orientador”")!);
    await m.clicar(Array.from(document.querySelectorAll('[role="menuitemradio"]')).find((i) => i.textContent?.includes("UNIVERSIDADE"))!);
    expect(botao("Aplicar as marcadas")!.disabled).toBe(false);
    await m.clicar(botao("Aplicar as marcadas")!);
    expect(aoAplicar).toHaveBeenCalledWith([expect.objectContaining({ id: "ignorar", ate: 0 })]);
  });

  it("se o trecho mudou, o aviso aparece e o botão se desliga", async () => {
    await m.desenhar(<JanelaDoQueNaoVeio conferencia={conferencia} aoFechar={() => {}} aoAplicar={() => false} />);
    await m.clicar(document.querySelector('[role="checkbox"]')!);
    await m.clicar(botao("Aplicar as marcadas")!);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain("O trecho colado mudou");
    expect(botao("Aplicar as marcadas")!.disabled).toBe(true);
  });
});
