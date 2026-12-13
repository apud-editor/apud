// @vitest-environment jsdom
// O Painel relê a pasta quando a janela do Apud volta ao foco e ao entrar numa pasta (R0d-4, item 7): oito .apud
// copiados para Documentos\Apud\Testes pelo Explorador, com o Apud aberto, só apareciam ao fechar e abrir o Apud.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { armazenamento } from "../arquivos/armazenamento";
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

describe("o Painel e os arquivos postos na pasta por fora", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(async () => {
    localStorage.clear();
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

  it("um trabalho posto na pasta com o Apud aberto aparece quando a janela volta ao foco", async () => {
    expect(div.textContent).toContain("Nenhum trabalho ainda");
    // O Explorador copiou o arquivo para a pasta: o Apud não ficou sabendo.
    await armazenamento.criar("Roteiro de fora", escreverArquivo(trabalho("Roteiro de fora")));
    await esperar();
    expect(div.textContent).not.toContain("Roteiro de fora");
    await act(async () => void window.dispatchEvent(new Event("focus")));
    await esperar();
    expect(div.textContent).toContain("Roteiro de fora");
    expect(div.textContent).not.toContain("Nenhum trabalho ainda");
  });

  it("também quando a janela volta a ficar visível", async () => {
    await armazenamento.criar("Roteiro visível", escreverArquivo(trabalho("Roteiro visível")));
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
    await esperar();
    expect(div.textContent).toContain("Roteiro visível");
  });

  it("um trabalho posto numa pasta aparece ao entrar nela", async () => {
    // A pasta já existe quando o Painel abre; o arquivo chega depois, por fora.
    await act(async () => raiz.unmount());
    const pasta = await armazenamento.criarPasta("Testes");
    raiz = createRoot(div);
    await act(async () => raiz.render(<Painel aoAbrir={nada} temaEscolhido="claro" aoEscolherTema={nada} />));
    await esperar();
    await armazenamento.criar("Dentro da pasta", escreverArquivo(trabalho("Dentro da pasta")), pasta);
    await act(async () => div.querySelector<HTMLButtonElement>(`button[aria-label^="Abrir a pasta ${pasta}"]`)!.click());
    await esperar();
    expect(div.textContent).toContain("Dentro da pasta");
  });

  it("depois que o Painel sai da tela, a janela voltar ao foco não lê mais nada", async () => {
    await act(async () => raiz.unmount());
    raiz = createRoot(div);
    await armazenamento.criar("Sem Painel", escreverArquivo(trabalho("Sem Painel")));
    await act(async () => void window.dispatchEvent(new Event("focus")));
    await esperar();
    expect(div.textContent).not.toContain("Sem Painel");
  });
});
