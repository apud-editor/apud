// @vitest-environment jsdom
// A janela Exportar (6e): a lista de formatos, o aviso do que sai simplificado,
// o botão Salvar e o que acontece enquanto o arquivo é montado.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FormatoDeExportacao } from "../exportar/formatos";
import JanelaDeExportar from "./JanelaDeExportar";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a janela Exportar", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const salvar = vi.fn();
  const fechar = vi.fn();
  const escolheu = vi.fn();
  const mudouMarkdown = vi.fn();
  const avisos: Record<FormatoDeExportacao, string[]> = { pdf: [], docx: ["No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito."], md: ["A aparência e as páginas não saem."], pdfa: ["A imagem em PDF “Ficha.pdf” sai em branco: o PDF/A não aceita um PDF dentro dele."] };

  const abrir = (mais: Partial<React.ComponentProps<typeof JanelaDeExportar>> = {}) =>
    act(async () => raiz.render(<JanelaDeExportar formatoInicial="pdf" avisosDe={(f) => avisos[f]} exportando={false} concluida={false} aoEscolherFormato={escolheu} aoSalvar={salvar} aoFechar={fechar} markdownInicial={{ citacoes: "pronto", arquivos: "zip" }} temCitacoes arquivosDoMarkdown={(c) => (c === "pandoc" ? "as imagens e o .bib" : "as imagens")} aoMudarOpcoesDoMarkdown={mudouMarkdown} {...mais} />));
  beforeEach(() => {
    salvar.mockReset();
    fechar.mockReset();
    escolheu.mockReset();
    mudouMarkdown.mockReset();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const formatos = () => Array.from(div.querySelectorAll<HTMLInputElement>("input[type=radio]"));
  const nomes = () => Array.from(div.querySelectorAll(".opcao-de-exportar-nome")).map((n) => n.textContent);
  const botao = (texto: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.includes(texto))!;
  const clicar = (el: HTMLElement) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const enviar = () => act(async () => void div.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));

  it("lista os formatos que existem, um por vez, no último que a pessoa escolheu", async () => {
    await abrir({ formatoInicial: "pdfa" });
    expect(nomes()).toEqual(["PDF", "Word (.docx)", "Markdown (.md)", "PDF para o repositório (PDF/A)"]);
    expect(formatos().map((f) => f.checked)).toEqual([false, false, false, true]);
    expect(document.activeElement).toBe(formatos()[3]);
  });

  it("para o PDF, sem aviso nenhum; para o PDF/A, a linha do que sai simplificado, só quando o trabalho usa o recurso", async () => {
    await abrir();
    expect(div.querySelector(".aviso-de-exportar")).toBeNull();
    await clicar(formatos()[3]);
    expect(div.querySelector(".aviso-de-exportar")?.textContent).toContain("Sai simplificado");
    expect(div.querySelector(".aviso-de-exportar")?.textContent).toContain("“Ficha.pdf” sai em branco");
    await clicar(formatos()[0]);
    expect(div.querySelector(".aviso-de-exportar")).toBeNull();
  });

  it("trabalho sem imagem em PDF: o PDF/A também não mostra aviso", async () => {
    await abrir({ formatoInicial: "pdfa", avisosDe: () => [] });
    expect(div.querySelector(".aviso-de-exportar")).toBeNull();
  });

  it("escolher um formato avisa quem guarda a preferência", async () => {
    await abrir();
    await clicar(formatos()[3]);
    expect(escolheu).toHaveBeenCalledWith("pdfa");
  });

  it("Salvar pede o arquivo no formato escolhido", async () => {
    await abrir();
    await clicar(formatos()[3]);
    await enviar();
    expect(salvar).toHaveBeenCalledWith("pdfa", { citacoes: "pronto", arquivos: "zip" });
  });

  it("Cancelar fecha sem salvar", async () => {
    await abrir();
    await clicar(botao("Cancelar"));
    expect(fechar).toHaveBeenCalledTimes(1);
    expect(salvar).not.toHaveBeenCalled();
  });

  it("enquanto o arquivo é montado, o botão diz o que está sendo montado e nada mais se mexe; Esc não fecha", async () => {
    await abrir({ formatoInicial: "pdfa", exportando: true });
    expect(botao("Montando o PDF/A…").disabled).toBe(true);
    expect(botao("Cancelar").disabled).toBe(true);
    expect(div.querySelector("fieldset")!.disabled).toBe(true);
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(fechar).not.toHaveBeenCalled();
    await enviar();
    expect(salvar).not.toHaveBeenCalled();
  });

  it("Esc fecha a janela quando nada está sendo montado", async () => {
    await abrir();
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it("quando o arquivo é salvo (e a espera já acabou), a janela se fecha sozinha", async () => {
    await abrir({ exportando: false, concluida: false });
    expect(fechar).not.toHaveBeenCalled();
    await abrir({ exportando: false, concluida: true });
    expect(fechar).toHaveBeenCalled();
  });

  describe("o Markdown (6d)", () => {
    const nomesDasEscolhas = () => Array.from(div.querySelectorAll("fieldset legend")).map((l) => l.textContent);
    const radio = (nome: string) => Array.from(div.querySelectorAll<HTMLInputElement>(`input[name=${nome}]`));

    it("só com o Markdown escolhido aparecem as escolhas dele: como citar e os arquivos que vão junto", async () => {
      await abrir();
      expect(nomesDasEscolhas()).toEqual(["Formato"]);
      await clicar(formatos()[2]);
      expect(nomesDasEscolhas()).toEqual(["Formato", "Citações", "Arquivos"]);
      expect(Array.from(div.querySelectorAll(".opcao-de-exportar-nome")).map((n) => n.textContent)).toEqual([
        "PDF",
        "Word (.docx)",
        "Markdown (.md)",
        "PDF para o repositório (PDF/A)",
        "Texto pronto",
        "Para o Pandoc",
        "Um .zip com tudo",
        "Uma pasta ao lado do .md",
      ]);
      await clicar(formatos()[0]);
      expect(nomesDasEscolhas()).toEqual(["Formato"]);
    });

    it("o texto pronto e o .zip são o padrão, e as escolhas mudam o que Salvar entrega e o que o .zip diz que leva", async () => {
      await abrir({ formatoInicial: "md" });
      expect(radio("citacoes-do-markdown").map((r) => r.checked)).toEqual([true, false]);
      expect(radio("arquivos-do-markdown").map((r) => r.checked)).toEqual([true, false]);
      expect(div.textContent).toContain("O .md com as imagens, num arquivo só.");
      await clicar(radio("citacoes-do-markdown")[1]);
      expect(div.textContent).toContain("O .md com as imagens e o .bib, num arquivo só.");
      expect(mudouMarkdown).toHaveBeenLastCalledWith({ citacoes: "pandoc", arquivos: "zip" });
      await clicar(radio("arquivos-do-markdown")[1]);
      expect(div.textContent).toContain("As imagens e o .bib ficam ao lado do .md, no lugar que você escolher.");
      expect(mudouMarkdown).toHaveBeenLastCalledWith({ citacoes: "pandoc", arquivos: "pasta" });
      await enviar();
      expect(salvar).toHaveBeenCalledWith("md", { citacoes: "pandoc", arquivos: "pasta" });
    });

    it("abre com as escolhas da última vez", async () => {
      await abrir({ formatoInicial: "md", markdownInicial: { citacoes: "pandoc", arquivos: "pasta" } });
      expect(radio("citacoes-do-markdown").map((r) => r.checked)).toEqual([false, true]);
      expect(radio("arquivos-do-markdown").map((r) => r.checked)).toEqual([false, true]);
    });

    it("trabalho sem citações não mostra a escolha de citar; sem imagem nem .bib, não mostra a dos arquivos", async () => {
      await abrir({ formatoInicial: "md", temCitacoes: false, arquivosDoMarkdown: () => null });
      expect(nomesDasEscolhas()).toEqual(["Formato"]);
      await abrir({ formatoInicial: "md", temCitacoes: true, arquivosDoMarkdown: (c) => (c === "pandoc" ? "o .bib" : null) });
      expect(nomesDasEscolhas()).toEqual(["Formato", "Citações"]);
      await clicar(radio("citacoes-do-markdown")[1]);
      expect(nomesDasEscolhas()).toEqual(["Formato", "Citações", "Arquivos"]);
      expect(div.textContent).toContain("O .md com o .bib, num arquivo só.");
    });

    it("enquanto monta, as escolhas do Markdown também ficam paradas", async () => {
      await abrir({ formatoInicial: "md", exportando: true });
      expect(Array.from(div.querySelectorAll("fieldset")).every((f) => f.disabled)).toBe(true);
      expect(botao("Montando o Markdown…").disabled).toBe(true);
    });
  });
});
