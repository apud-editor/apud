// @vitest-environment jsdom
// M-60 (R2d-2): "Desfazer a pasta…" passa a "Apagar a pasta…" (decisão do Francisco, 13/12/2026, como o "Excluir coleção" do
// Zotero). O que a ação faz não muda: os trabalhos voltam para a lista geral e só a pasta sai. Desde a R6f, na tela
// Trabalhos: a janela é a ConfirmacaoDePerda (o foco em Cancelar, o botão vermelho).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { armazenamento, guardaDaTelaTrabalhos } from "../arquivos/armazenamento";
import { escreverArquivo, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import Painel from "./Painel";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const trabalho = (nome: string): Trabalho => ({
  nome,
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm: "2026-12-01T10:00:00.000Z",
  documento: documentoVazio(),
});

const nada = () => {};
const esperar = () => act(async () => void (await new Promise((r) => setTimeout(r, 30))));

describe("apagar a pasta (o que se chamava “desfazer a pasta”)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  // Uma pasta de nome diferente em cada teste: o Painel guarda a lista dos trabalhos entre um teste e outro.
  let n = 0;
  let pasta = "";
  beforeEach(async () => {
    localStorage.clear();
    pasta = `Estágio ${++n}`;
    await armazenamento.criarPasta(pasta);
    await armazenamento.criar(`Relatório ${n}`, escreverArquivo(trabalho(`Relatório ${n}`)), pasta);
    await armazenamento.criar(`Diário ${n}`, escreverArquivo(trabalho(`Diário ${n}`)), pasta);
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    await act(async () => raiz.render(<Painel aoAbrir={nada} temaEscolhido="claro" aoEscolherTema={nada} />));
    await esperar();
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    localStorage.clear();
  });

  const botao = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>("button, [role=menuitem]")).find((b) => b.textContent?.trim() === texto);
  const abrirOMenuDaPasta = async () => {
    await act(async () => div.querySelector<HTMLButtonElement>(`button[aria-label="Mais opções da pasta ${pasta}"]`)!.click());
  };

  it("o menu da pasta diz “Apagar a pasta…”, e não “Desfazer a pasta…”", async () => {
    await abrirOMenuDaPasta();
    expect(botao("Apagar a pasta…")).toBeDefined();
    expect(div.textContent).not.toContain("Desfazer a pasta");
  });

  it("a janela pergunta “Apagar a pasta …?”, diz que os trabalhos voltam e nenhum é apagado, e o botão de perigo é “Apagar a pasta”", async () => {
    await abrirOMenuDaPasta();
    await act(async () => botao("Apagar a pasta…")!.click());
    await esperar();
    const janela = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(janela.textContent).toContain(`Apagar a pasta “${pasta}”?`);
    expect(janela.textContent).toMatch(/2 trabalhos saem da pasta e ficam em Trabalhos/);
    expect(janela.textContent).toMatch(/nenhum é apagado/i);
    expect(janela.textContent).not.toContain("Desfazer");
    const perigo = janela.querySelector<HTMLButtonElement>('button[data-variante="perigoso"]')!;
    expect(perigo.textContent).toBe("Apagar a pasta");
    expect(document.activeElement?.textContent).toBe("Cancelar");
  });

  it("confirmar apaga só a pasta: os trabalhos voltam para a lista geral", async () => {
    await abrirOMenuDaPasta();
    await act(async () => botao("Apagar a pasta…")!.click());
    await esperar();
    await act(async () => document.querySelector<HTMLButtonElement>('[role="dialog"] button[data-variante="perigoso"]')!.click());
    await esperar();
    expect(await armazenamento.pastas()).not.toContain(pasta);
    const arquivos = (await armazenamento.listar()).map((a) => a.arquivo).sort();
    expect(arquivos).toEqual([`Diário ${n}.apud`, `Relatório ${n}.apud`]);
  });

  it("a pasta das prévias (as miniaturas) sai junto com a pasta (R9a, W10)", async () => {
    const tirar = vi.spyOn(guardaDaTelaTrabalhos, "apagarPreviasDaPasta");
    await abrirOMenuDaPasta();
    await act(async () => botao("Apagar a pasta…")!.click());
    await esperar();
    await act(async () => document.querySelector<HTMLButtonElement>('[role="dialog"] button[data-variante="perigoso"]')!.click());
    await esperar();
    expect(tirar).toHaveBeenCalledWith(pasta);
    tirar.mockRestore();
  });
});
