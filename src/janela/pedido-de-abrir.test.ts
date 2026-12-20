// O .apud aberto com dois cliques no Explorador (R9d, W25): quem atende, o que espera e a cópia do arquivo de fora.

import { afterEach, describe, expect, it, vi } from "vitest";
import { escreverArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { limparOsAvisos } from "../pecas/Aviso";
import * as Aviso from "../pecas/Aviso";
import { abrirOPedido, atenderPedidos, esquecerPedidos, nomeDoCaminho, receberPedido, type MeiosDoPedido } from "./pedido-de-abrir";

const trabalho: Trabalho = {
  nome: "Recebido",
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm: "2026-12-02T10:00:00.000Z",
  documento: { ...documentoVazio(), blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] }] },
};

const DOWNLOADS = "C:\\Users\\Ana\\Downloads\\AQUI NA RUA, NÃO.apud";

function meios(texto: string): MeiosDoPedido & { criados: Array<[string, string]> } {
  const criados: Array<[string, string]> = [];
  return {
    criados,
    lerDeFora: async () => texto,
    criar: async (nome, conteudo) => {
      criados.push([nome, conteudo]);
      return `${nome} (2).apud`;
    },
  };
}

afterEach(() => {
  esquecerPedidos();
  limparOsAvisos();
  vi.restoreAllMocks();
});

describe("quem atende o pedido", () => {
  it("o pedido que chega antes da tela espera por ela (o Apud aberto pelo arquivo)", async () => {
    receberPedido({ caminho: DOWNLOADS, naPasta: null });
    const quem = vi.fn(() => true);
    atenderPedidos(quem);
    await Promise.resolve();
    expect(quem).toHaveBeenCalledWith({ caminho: DOWNLOADS, naPasta: null });
    // Atendido, não volta.
    const outro = vi.fn(() => true);
    atenderPedidos(outro);
    expect(outro).not.toHaveBeenCalled();
  });

  it("vai para a tela da frente, e quem não pode agora (o Editor de modelo) o deixa para a próxima", async () => {
    const editor = vi.fn(() => false);
    const parar = atenderPedidos(editor);
    receberPedido({ caminho: "C:\\Apud\\Trabalho.apud", naPasta: "Trabalho.apud" });
    await Promise.resolve();
    await Promise.resolve();
    expect(editor).toHaveBeenCalledTimes(1);
    parar();
    const painel = vi.fn(() => true);
    atenderPedidos(painel);
    await Promise.resolve();
    expect(painel).toHaveBeenCalledWith({ caminho: "C:\\Apud\\Trabalho.apud", naPasta: "Trabalho.apud" });
  });
});

describe("abrir o pedido", () => {
  it("o trabalho da pasta abre pelo nome da lista, sem cópia", async () => {
    const m = meios("");
    const abrir = vi.fn(async () => true);
    expect(await abrirOPedido({ caminho: "C:\\Apud\\ARTIGOS\\[Artigo] Aqui Na Rua, Não.apud", naPasta: "ARTIGOS/[Artigo] Aqui Na Rua, Não.apud" }, abrir, m)).toBe(true);
    expect(abrir).toHaveBeenCalledWith("ARTIGOS/[Artigo] Aqui Na Rua, Não.apud");
    expect(m.criados).toEqual([]);
  });

  it("o de fora vira uma cópia na pasta dos trabalhos, com o texto igual, e é a cópia que abre", async () => {
    const texto = escreverArquivo(trabalho);
    const m = meios(texto);
    const abrir = vi.fn(async () => true);
    const avisos = vi.spyOn(Aviso, "avisar");
    expect(await abrirOPedido({ caminho: DOWNLOADS, naPasta: null }, abrir, m)).toBe(true);
    expect(m.criados).toEqual([["AQUI NA RUA, NÃO", texto]]);
    expect(abrir).toHaveBeenCalledWith("AQUI NA RUA, NÃO (2).apud");
    expect(avisos.mock.calls[0][0].texto).toContain("abri uma cópia");
  });

  it("o de versão mais nova ou estragado não é copiado: vale a mensagem de sempre", async () => {
    const novo = JSON.parse(escreverArquivo(trabalho));
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    for (const texto of [JSON.stringify(novo), "{ estragado"]) {
      const m = meios(texto);
      const abrir = vi.fn(async () => true);
      const avisos = vi.spyOn(Aviso, "avisar");
      expect(await abrirOPedido({ caminho: DOWNLOADS, naPasta: null }, abrir, m)).toBe(false);
      expect(m.criados).toEqual([]);
      expect(abrir).not.toHaveBeenCalled();
      const aviso = avisos.mock.calls.at(-1)![0];
      expect(aviso.erro).toBe(true);
      expect(aviso.texto).toMatch(/^Não consegui abrir “AQUI NA RUA, NÃO.apud”: .+\. O arquivo não foi alterado\.$/);
    }
  });

  it("o nome do arquivo sai do caminho do Windows", () => {
    expect(nomeDoCaminho(DOWNLOADS)).toBe("AQUI NA RUA, NÃO.apud");
    expect(nomeDoCaminho("/home/ana/x.apud")).toBe("x.apud");
  });
});
