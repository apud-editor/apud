// @vitest-environment jsdom
// A janela Exportar (6e; R6g): os quatro formatos numa escolha só, o "?" do PDF/A, o Markdown com "Texto pronto" × "Para o
// Pandoc" sempre à vista, o último arquivo de cada formato com "Mostrar na pasta", o que sai simplificado recolhido, o botão
// Salvar e o que acontece enquanto o arquivo é montado.

import { act } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { FRASE_DO_PDFA, type FormatoDeExportacao } from "../../exportar/formatos";
import { montagem } from "../../pecas/montar-no-teste";
import JanelaDeExportar from "./JanelaDeExportar";

describe("a janela Exportar", () => {
  const m = montagem();
  const salvar = vi.fn();
  const fechar = vi.fn();
  const escolheu = vi.fn();
  const mudouMarkdown = vi.fn();
  const mostrar = vi.fn();
  const avisos: Record<FormatoDeExportacao, string[]> = { pdf: [], docx: ["No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito."], md: ["A aparência e as páginas não saem."], pdfa: ["A imagem em PDF “Ficha.pdf” sai em branco: o PDF/A não aceita um PDF dentro dele."] };
  const doc = () => document.body;

  beforeEach(() => {
    for (const f of [salvar, fechar, escolheu, mudouMarkdown, mostrar]) f.mockReset();
  });

  const abrir = (mais: Partial<React.ComponentProps<typeof JanelaDeExportar>> = {}) =>
    m.desenhar(<JanelaDeExportar formatoInicial="pdf" avisosDe={(f) => avisos[f]} exportando={false} concluida={false} aoEscolherFormato={escolheu} aoSalvar={salvar} aoFechar={fechar} markdownInicial={{ citacoes: "pronto", arquivos: "zip" }} arquivosDoMarkdown={(c) => (c === "pandoc" ? "as imagens e o .bib" : "as imagens")} aoMudarOpcoesDoMarkdown={mudouMarkdown} {...mais} />);

  const formatos = () => Array.from(doc().querySelectorAll<HTMLElement>('[aria-label="Formato"] [role="radio"]'));
  const nomes = () => formatos().map((f) => document.getElementById(f.getAttribute("aria-labelledby")!)?.textContent);
  const marcados = () => formatos().map((f) => f.getAttribute("aria-checked") === "true");
  const botao = (texto: string) => Array.from(doc().querySelectorAll("button")).find((b) => b.textContent?.includes(texto) || b.getAttribute("aria-label")?.includes(texto))!;
  const enviar = () => act(async () => void doc().querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  const grupo = (rotulo: string) => Array.from(doc().querySelectorAll<HTMLElement>(`[aria-label="${rotulo}"] [role="radio"]`));

  it("mede todas as versões ao abrir, sem deixar a régua na tela, e nasce com lugar para a maior (R18b)", async () => {
    const altura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight")!;
    const medidas: string[] = [];
    // De mentira: cada linha de texto do que está na régua conta 10 px.
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get(this: HTMLElement) {
        if (this.parentElement?.className !== "ex-regua") return 0;
        medidas.push(this.textContent!);
        return this.querySelectorAll("li, .ex-markdown__campo, .ex-faltam").length * 10;
      },
    });
    const observou = vi.fn();
    vi.stubGlobal("ResizeObserver", class { observe = observou; disconnect() {} });
    try {
      await abrir({ aoVerObrasComFalta: () => {} });
      // A de agora, e as cinco possíveis: o Markdown tem duas, pelas citações.
      expect(medidas).toHaveLength(6);
      expect(medidas.some((t) => t.includes("Arquivos") && t.includes("A aparência"))).toBe(true);
      expect(doc().querySelector(".ex-regua")).toBeNull();
      expect(doc().querySelectorAll(".ex-simplificado")).toHaveLength(0);
    } finally {
      Object.defineProperty(HTMLElement.prototype, "offsetHeight", altura);
      vi.unstubAllGlobals();
    }
  });

  it("lista os quatro formatos, na ordem PDF, PDF/A, Word e Markdown, no último que a pessoa escolheu, com o foco nele", async () => {
    await abrir({ formatoInicial: "docx" });
    expect(nomes()).toEqual(["PDF", "PDF/A", "Word (.docx)", "Markdown (.md)"]);
    expect(marcados()).toEqual([false, false, true, false]);
    expect(document.activeElement).toBe(formatos()[2]);
  });

  it("não explica cada formato: nenhuma frase embaixo do nome, e o “?” só no PDF/A, com a frase da ficha", async () => {
    await abrir();
    expect(doc().querySelectorAll(".ap-escolha-descrita__descricao")).toHaveLength(0);
    const ajudas = Array.from(doc().querySelectorAll('.ap-ajuda'));
    expect(ajudas).toHaveLength(1);
    expect(ajudas[0].getAttribute("aria-label")).toBe("O que é PDF/A");
    await m.clicar(ajudas[0]);
    expect(doc().textContent).toContain(FRASE_DO_PDFA);
    expect(doc().textContent).toContain("repositórios das universidades");
  });

  it("o “?” fica fora do círculo do PDF/A: apertá-lo não escolhe o PDF/A", async () => {
    await abrir();
    await m.clicar(doc().querySelector(".ap-ajuda")!);
    expect(marcados()).toEqual([true, false, false, false]);
    expect(escolheu).not.toHaveBeenCalled();
  });

  it("Esc com o “?” aberto (e o foco nele) fecha só o cartão: a janela fica", async () => {
    await abrir();
    const ajuda = doc().querySelector<HTMLElement>(".ap-ajuda")!;
    await m.clicar(ajuda);
    expect(doc().querySelector(".ap-ajuda-cartao")).toBeTruthy();
    await m.tecla(ajuda, "Escape");
    expect(doc().querySelector(".ap-ajuda-cartao")).toBeNull();
    expect(fechar).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(ajuda);
    await m.tecla(ajuda, "Escape");
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it("escolher um formato avisa quem guarda a preferência, e Salvar pede o arquivo no formato escolhido", async () => {
    await abrir();
    await m.clicar(formatos()[1]);
    expect(escolheu).toHaveBeenCalledWith("pdfa");
    await enviar();
    expect(salvar).toHaveBeenCalledWith("pdfa", { citacoes: "pronto", arquivos: "zip" });
  });

  it("pelo teclado: as setas trocam de formato e Enter salva", async () => {
    await abrir();
    await m.tecla(formatos()[0], "ArrowDown");
    expect(escolheu).toHaveBeenLastCalledWith("pdfa");
    await m.tecla(formatos()[1], "Enter");
    expect(salvar).toHaveBeenCalledWith("pdfa", { citacoes: "pronto", arquivos: "zip" });
  });

  it("Cancelar fecha sem salvar", async () => {
    await abrir();
    await m.clicar(botao("Cancelar"));
    expect(fechar).toHaveBeenCalledTimes(1);
    expect(salvar).not.toHaveBeenCalled();
  });

  it("o que sai simplificado fica recolhido, com o número de itens, e abre ao apertar; no PDF não aparece nada", async () => {
    await abrir();
    expect(doc().querySelector(".ex-simplificado")).toBeNull();
    await m.clicar(formatos()[1]);
    const alto = botao("Sai simplificado (1)");
    expect(alto.getAttribute("aria-expanded")).toBe("false");
    expect(doc().querySelector(".ex-simplificado__lista")).toBeNull();
    await m.clicar(alto);
    expect(doc().querySelector(".ex-simplificado__lista")?.textContent).toContain("“Ficha.pdf” sai em branco");
    await m.clicar(formatos()[0]);
    expect(doc().querySelector(".ex-simplificado")).toBeNull();
  });

  it("trabalho sem nada a simplificar: o PDF/A também não mostra a linha", async () => {
    await abrir({ formatoInicial: "pdfa", avisosDe: () => [] });
    expect(doc().querySelector(".ex-simplificado")).toBeNull();
  });

  it("o último arquivo de cada formato aparece embaixo do nome, com “Mostrar na pasta”", async () => {
    const agora = Date.now();
    await abrir({ ultimos: { pdf: { caminho: "C:\\Users\\Maria\\Documents\\Relato.pdf", quando: agora } }, aoMostrar: mostrar });
    expect(doc().textContent).toContain("Relato.pdf");
    expect(doc().textContent).not.toContain("Users");
    await m.clicar(botao("Mostrar na pasta o último PDF"));
    expect(mostrar).toHaveBeenCalledWith("C:\\Users\\Maria\\Documents\\Relato.pdf");
    expect(botao("Mostrar na pasta o último PDF/A")).toBeUndefined();
  });

  it("no navegador (sem como mostrar a pasta), o último arquivo aparece, mas sem “Mostrar na pasta”", async () => {
    await abrir({ ultimos: { pdf: { caminho: "Relato.pdf", quando: Date.now() } } });
    expect(doc().textContent).toContain("Relato.pdf");
    expect(botao("Mostrar na pasta")).toBeUndefined();
  });

  it("enquanto o arquivo é montado, o botão diz o que está sendo montado e nada mais se mexe; Esc não fecha", async () => {
    await abrir({ formatoInicial: "pdfa", exportando: true });
    expect((botao("Montando o PDF/A…") as HTMLButtonElement).disabled).toBe(true);
    expect((botao("Cancelar") as HTMLButtonElement).disabled).toBe(true);
    expect(doc().querySelector("fieldset")!.disabled).toBe(true);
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

  describe("o Markdown", () => {
    it("“Texto pronto” × “Para o Pandoc” só aparece no Markdown, e fica sempre à vista, tenha o trabalho citações ou não", async () => {
      await abrir();
      expect(grupo("Citações")).toHaveLength(0);
      await m.clicar(formatos()[3]);
      expect(grupo("Citações").map((r) => r.textContent)).toEqual(["Texto pronto", "Para o Pandoc"]);
      await m.clicar(formatos()[0]);
      expect(grupo("Citações")).toHaveLength(0);
    });

    it("o texto pronto e o .zip são o padrão, e as escolhas mudam o que Salvar entrega", async () => {
      await abrir({ formatoInicial: "md" });
      expect(grupo("Citações").map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
      expect(grupo("Arquivos").map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
      expect(grupo("Arquivos").map((r) => r.textContent)).toEqual(["Um .zip com tudo", "Uma pasta ao lado"]);
      await m.clicar(grupo("Citações")[1]);
      expect(mudouMarkdown).toHaveBeenLastCalledWith({ citacoes: "pandoc", arquivos: "zip" });
      await m.clicar(grupo("Arquivos")[1]);
      expect(mudouMarkdown).toHaveBeenLastCalledWith({ citacoes: "pandoc", arquivos: "pasta" });
      await enviar();
      expect(salvar).toHaveBeenCalledWith("md", { citacoes: "pandoc", arquivos: "pasta" });
    });

    it("abre com as escolhas da última vez", async () => {
      await abrir({ formatoInicial: "md", markdownInicial: { citacoes: "pandoc", arquivos: "pasta" } });
      expect(grupo("Citações").map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true"]);
      expect(grupo("Arquivos").map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    });

    it("sem imagem nem .bib que vá junto, a escolha dos arquivos não aparece, mas a das citações sim", async () => {
      await abrir({ formatoInicial: "md", arquivosDoMarkdown: (c) => (c === "pandoc" ? "o .bib" : null) });
      expect(grupo("Citações")).toHaveLength(2);
      expect(grupo("Arquivos")).toHaveLength(0);
      await m.clicar(grupo("Citações")[1]);
      expect(grupo("Arquivos")).toHaveLength(2);
    });

    it("enquanto monta, as escolhas do Markdown também ficam paradas", async () => {
      await abrir({ formatoInicial: "md", exportando: true });
      expect(Array.from(doc().querySelectorAll("fieldset")).every((f) => f.disabled)).toBe(true);
      expect((botao("Montando o Markdown…") as HTMLButtonElement).disabled).toBe(true);
    });
  });

  // R8f (linha 55, pergunta 10): a linha discreta das obras com dados faltando.
  // R27o-6 (item 52): a linha diz o que falta, e separa o que a norma pede do que é só recomendado.
  it("com obras com dados faltando, uma linha diz o que falta, com “Ver”, que não impede salvar; sem nenhuma, não há linha", async () => {
    const ver = vi.fn();
    await abrir({ oQueFalta: { obras: 19, pedidos: [{ nome: "o ano", quantas: 3 }, { nome: "a cidade", quantas: 18 }], recomendados: [{ nome: "“Edição”", quantas: 1 }] }, aoVerObrasComFalta: ver });
    const linha = doc().querySelector(".ex-faltam")!;
    expect(linha.textContent).toBe("Falta o que a norma pede: 3 obras sem o ano, 18 sem a cidade·Ver");
    expect(Array.from(doc().querySelectorAll(".ex-faltam")).map((l) => l.textContent)).toContain("Falta o recomendado: 1 obra sem “Edição”");
    await m.clicar(botao("Ver as obras com dados faltando"));
    expect(ver).toHaveBeenCalledTimes(1);
    await enviar();
    expect(salvar).toHaveBeenCalled();
    await abrir({ oQueFalta: { obras: 1, pedidos: [{ nome: "o ano", quantas: 1 }], recomendados: [] }, aoVerObrasComFalta: ver });
    expect(doc().querySelector(".ex-faltam")!.textContent).toBe("Falta o que a norma pede: 1 obra sem o ano·Ver");
    expect(doc().querySelectorAll(".ex-faltam")).toHaveLength(1);
    await abrir({ oQueFalta: { obras: 0, pedidos: [], recomendados: [] }, aoVerObrasComFalta: ver });
    expect(doc().querySelector(".ex-faltam")).toBeNull();
    // Na tela Trabalhos (o "Exportar…" do ⋯), sem a coluna Referências, a linha não aparece.
    await abrir({ oQueFalta: { obras: 3, pedidos: [{ nome: "o ano", quantas: 3 }], recomendados: [] } });
    expect(doc().querySelector(".ex-faltam")).toBeNull();
  });
  // R9a (W6): a linha das citações que apontam para uma obra apagada, como a das obras com dados faltando.
  it("com citações de obra apagada, uma linha diz quantas, com “Ver”, que não impede salvar (em todos os formatos)", async () => {
    const ver = vi.fn();
    await abrir({ citacoesApagadas: 2, aoVerCitacoesApagadas: ver });
    expect(doc().querySelector(".ex-apagadas")!.textContent).toBe("2 citações apontam para uma obra apagada·Ver");
    await m.clicar(botao("Ver as citações de obra apagada"));
    expect(ver).toHaveBeenCalledTimes(1);
    await enviar();
    expect(salvar).toHaveBeenCalled();
    for (const formatoInicial of ["docx", "md", "pdfa"] as const) {
      await abrir({ formatoInicial, citacoesApagadas: 1, aoVerCitacoesApagadas: ver });
      expect(doc().querySelector(".ex-apagadas")!.textContent).toContain("1 citação aponta para uma obra apagada");
    }
    await abrir({ citacoesApagadas: 0, aoVerCitacoesApagadas: ver });
    expect(doc().querySelector(".ex-apagadas")).toBeNull();
  });
});
