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
  const avisos: Record<FormatoDeExportacao, string[]> = { pdf: [], docx: ["No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito."], pdfa: ["A imagem em PDF “Ficha.pdf” sai em branco: o PDF/A não aceita um PDF dentro dele."] };

  const abrir = (mais: Partial<React.ComponentProps<typeof JanelaDeExportar>> = {}) =>
    act(async () => raiz.render(<JanelaDeExportar formatoInicial="pdf" avisosDe={(f) => avisos[f]} exportando={false} concluida={false} aoEscolherFormato={escolheu} aoSalvar={salvar} aoFechar={fechar} {...mais} />));
  beforeEach(() => {
    salvar.mockReset();
    fechar.mockReset();
    escolheu.mockReset();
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
    expect(nomes()).toEqual(["PDF", "Word (.docx)", "PDF para o repositório (PDF/A)"]);
    expect(formatos().map((f) => f.checked)).toEqual([false, false, true]);
    expect(document.activeElement).toBe(formatos()[2]);
  });

  it("para o PDF, sem aviso nenhum; para o PDF/A, a linha do que sai simplificado, só quando o trabalho usa o recurso", async () => {
    await abrir();
    expect(div.querySelector(".aviso-de-exportar")).toBeNull();
    await clicar(formatos()[2]);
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
    await clicar(formatos()[2]);
    expect(escolheu).toHaveBeenCalledWith("pdfa");
  });

  it("Salvar pede o arquivo no formato escolhido", async () => {
    await abrir();
    await clicar(formatos()[2]);
    await enviar();
    expect(salvar).toHaveBeenCalledWith("pdfa");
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
});
