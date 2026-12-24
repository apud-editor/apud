// @vitest-environment jsdom
// A janela Importar (R6g): o quadro do arquivo (só o nome, sem o caminho), a leitura, o formulário já preenchido com o que o
// arquivo traz, "O que veio" e o botão Criar; o arquivo de origem nunca muda.

import { act } from "react";
import { describe, expect, it } from "vitest";
import type { Trabalho } from "../../arquivos/formato";
import { montagem } from "../../pecas/montar-no-teste";
import JanelaDeImportarArquivo, { respostasDoArquivo, tamanhoDoArquivo } from "./JanelaDeImportarArquivo";
import type { Armazem } from "./lembrancas";

let guardados: string[] = [];
const armazemVazio = (): Armazem => ({ getItem: () => null, setItem: (_c, v) => void (guardados = (JSON.parse(v) as { nomes: string[] }).nomes) });
const MARKDOWN = "---\ntitle: A rotina de estudo\nauthor:\n  - Maria Silva\n  - João Souza\n---\n\n# Introdução\n\nUm parágrafo de texto.\n\n# Considerações finais\n\nOutro parágrafo.\n";
const arquivoMd = (nome = "rotina.md", texto = MARKDOWN) => {
  const f = new File([texto], nome, { type: "text/markdown" });
  // O jsdom ainda não lê o arquivo em bytes: a janela pede `arrayBuffer`.
  Object.defineProperty(f, "arrayBuffer", { value: async () => new TextEncoder().encode(texto).buffer });
  return f;
};

describe("a janela Importar", () => {
  const m = montagem();
  const doc = () => document.body;
  const botao = (nome: string) => Array.from(doc().querySelectorAll("button")).find((b) => b.textContent?.trim() === nome) as HTMLButtonElement | undefined;
  const esperar = async () => {
    for (let i = 0; i < 20; i++) await act(async () => void (await new Promise((r) => setTimeout(r, 15))));
  };
  const abrir = async (arquivo = arquivoMd()) => {
    const criados: Trabalho[] = [];
    const cancelados: number[] = [];
    await m.desenhar(<JanelaDeImportarArquivo arquivo={arquivo} aoCriar={(t) => criados.push(t)} aoCancelar={() => cancelados.push(1)} armazem={armazemVazio()} />);
    await esperar();
    return { criados, cancelados };
  };

  it("mostra o nome do arquivo, sem o caminho, e o tamanho", async () => {
    await abrir();
    expect(doc().querySelector(".cm-arquivo__nome")?.textContent).toBe("rotina.md");
    expect(doc().querySelector(".cm-arquivo__apoio")?.textContent).toMatch(/bytes|KB/);
  });

  it("lida a leitura, o formulário vem preenchido com o título e os autores do arquivo, e o Criar acende", async () => {
    await abrir();
    expect(doc().querySelector<HTMLInputElement>("#cm-titulo")?.value).toBe("A rotina de estudo");
    expect(Array.from(doc().querySelectorAll<HTMLInputElement>("input[data-autor]")).map((i) => i.value)).toEqual(["Maria Silva", "João Souza"]);
    expect(doc().querySelector("#cm-tipo")).toBeNull();
    expect(botao("Criar")!.disabled).toBe(false);
  });

  it("“O que veio” conta o que o arquivo trouxe, com ícone", async () => {
    await abrir();
    const linhas = Array.from(doc().querySelectorAll(".cm-veio__linha")).map((l) => l.textContent);
    expect(linhas.some((l) => /2.*títulos/.test(l ?? ""))).toBe(true);
    expect(doc().querySelectorAll(".cm-veio__linha .ap-icone").length).toBe(linhas.length);
  });

  it("Criar monta o trabalho com o texto do arquivo", async () => {
    const { criados } = await abrir();
    await m.clicar(botao("Criar")!);
    expect(criados).toHaveLength(1);
    expect(criados[0].documento.dados.titulo).toBe("A rotina de estudo");
    expect(criados[0].documento.dados.autores).toEqual(["Maria Silva", "João Souza"]);
    // R18a: importar também ensina os nomes que os campos de autor sugerem.
    expect(guardados).toEqual(["Maria Silva", "João Souza"]);
    expect(JSON.stringify(criados[0].documento)).toContain("Um parágrafo de texto.");
  });

  it("o que a pessoa troca nos campos vale mais que o do arquivo, e sem título não cria", async () => {
    const { criados } = await abrir();
    const titulo = doc().querySelector<HTMLInputElement>("#cm-titulo")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(titulo, "");
      titulo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await m.clicar(botao("Criar")!);
    expect(criados).toHaveLength(0);
    expect(doc().querySelector("#cm-erro-do-titulo")?.textContent).toBe("Escreva o título do trabalho.");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(titulo, "Outro título");
      titulo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await m.clicar(botao("Criar")!);
    expect(criados[0].documento.dados.titulo).toBe("Outro título");
  });

  it("um arquivo que não dá para ler diz por quê e só deixa Fechar", async () => {
    const { cancelados } = await abrir(arquivoMd("estragado.xyz", "abc"));
    expect(doc().querySelector('[role="alert"]')?.textContent).toBeTruthy();
    expect(botao("Criar")).toBeUndefined();
    await m.clicar(botao("Fechar")!);
    expect(cancelados).toHaveLength(1);
  });

  it("Cancelar fecha sem criar nada", async () => {
    const { criados, cancelados } = await abrir();
    await m.clicar(botao("Cancelar")!);
    expect(cancelados).toHaveLength(1);
    expect(criados).toHaveLength(0);
  });

  it("o tamanho do arquivo vem em bytes, KB ou MB", () => {
    expect(tamanhoDoArquivo(500)).toBe("500 bytes");
    expect(tamanhoDoArquivo(2048)).toBe("2 KB");
    expect(tamanhoDoArquivo(1.5 * 1024 * 1024)).toBe("1,5 MB");
  });

  it("sem título nem autores no arquivo, as respostas começam vazias, em português", () => {
    expect(respostasDoArquivo({ trazido: { dados: undefined }, titulo: undefined } as never)).toEqual({ titulo: "", tipo: "semTipo", autores: [""], idioma: "pt-BR" });
  });
});
