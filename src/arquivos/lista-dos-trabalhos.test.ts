// A lista de trabalhos sem ler tudo (R0c-12, B-M2): o Painel pedia ao Rust o texto inteiro de todos os trabalhos, com
// as imagens, e convertia cada um, a cada atualização (mover, renomear uma pasta, voltar de um trabalho). Agora o
// Rust lista só o nome, a data e o tamanho, e a tela abre só o que é novo ou mudou; o resto vem do que já leu.

import { describe, expect, it, vi } from "vitest";
import { escreverArquivo, lerArquivo, type Trabalho } from "./formato";
import type { ArquivoListado } from "./armazenamento";
import { ListaDosTrabalhos } from "./lista-dos-trabalhos";
import { documentoVazio } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DAwPAfAAcAAf9+CLHQAAAAAElFTkSuQmCC";

const trabalho = (nome: string): Trabalho => ({
  nome,
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm: "2026-12-02T10:00:00.000Z",
  documento: {
    ...documentoVazio(),
    blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] }],
    referencias: [{ id: "s", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica", data: { ano: 2019 } }],
    imagens: [{ id: "i1", formato: "png", dados: PNG, largura: 2, altura: 1 }],
  },
});

/** Uma pasta de mentira: os arquivos, com a data e o tamanho, e quantas vezes cada um foi aberto. */
function pasta(inicial: Record<string, string>) {
  const arquivos = new Map<string, { texto: string; modificado: number }>();
  let relogio = 100;
  for (const [a, texto] of Object.entries(inicial)) arquivos.set(a, { texto, modificado: relogio++ });
  const presos = new Set<string>();
  const fonte = {
    listar: vi.fn(async (): Promise<ArquivoListado[]> =>
      [...arquivos].map(([arquivo, { texto, modificado }]) => ({ arquivo, modificado, tamanho: texto.length })).sort((a, b) => b.modificado - a.modificado),
    ),
    ler: vi.fn(async (arquivo: string) => {
      if (presos.has(arquivo)) throw new Error("o arquivo está sendo usado por outro programa");
      const a = arquivos.get(arquivo);
      if (!a) throw new Error(`o arquivo ${arquivo} não está mais na pasta`);
      return a.texto;
    }),
  };
  return {
    fonte,
    gravar: (arquivo: string, texto: string) => arquivos.set(arquivo, { texto, modificado: relogio++ }),
    mover: (de: string, para: string) => {
      arquivos.set(para, arquivos.get(de)!);
      arquivos.delete(de);
    },
    apagar: (arquivo: string) => arquivos.delete(arquivo),
    prender: (arquivo: string, preso: boolean) => (preso ? presos.add(arquivo) : presos.delete(arquivo)),
  };
}

const abertos = (p: ReturnType<typeof pasta>) => p.fonte.ler.mock.calls.map((c) => c[0]).sort();

describe("a lista de trabalhos sem ler tudo (B-M2)", () => {
  it("abre cada arquivo só na primeira vez; sem mudança, a lista seguinte não abre nenhum", async () => {
    const p = pasta({ "A.apud": escreverArquivo(trabalho("Relato")), "TCC/B.apud": escreverArquivo(trabalho("Artigo")) });
    const lista = new ListaDosTrabalhos(p.fonte);
    const primeira = await lista.linhas();
    expect(primeira.map((l) => [l.arquivo, l.trabalho?.nome])).toEqual([
      ["TCC/B.apud", "Artigo"],
      ["A.apud", "Relato"],
    ]);
    expect(abertos(p)).toEqual(["A.apud", "TCC/B.apud"]);
    p.fonte.ler.mockClear();
    const segunda = await lista.linhas();
    expect(segunda).toEqual(primeira);
    expect(abertos(p)).toEqual([]);
  });

  it("abre de novo só o que mudou (a data ou o tamanho), o que é novo e o que mudou de nome ou de pasta", async () => {
    const p = pasta({ "A.apud": escreverArquivo(trabalho("A")), "B.apud": escreverArquivo(trabalho("B")), "C.apud": escreverArquivo(trabalho("C")), "D.apud": escreverArquivo(trabalho("D")) });
    const lista = new ListaDosTrabalhos(p.fonte);
    await lista.linhas();
    p.fonte.ler.mockClear();
    p.gravar("A.apud", escreverArquivo(trabalho("A mudado")));
    p.gravar("Novo.apud", escreverArquivo(trabalho("Novo")));
    p.mover("B.apud", "TCC/B.apud");
    p.apagar("C.apud");
    const linhas = await lista.linhas();
    expect(abertos(p)).toEqual(["A.apud", "Novo.apud", "TCC/B.apud"]);
    expect(linhas.map((l) => [l.arquivo, l.trabalho?.nome]).sort()).toEqual([
      ["A.apud", "A mudado"],
      ["D.apud", "D"],
      ["Novo.apud", "Novo"],
      ["TCC/B.apud", "B"],
    ]);
  });

  it("guarda o que a lista mostra (o nome, a cópia do modelo, as datas e as obras), e não o texto nem as imagens", async () => {
    const p = pasta({ "A.apud": escreverArquivo(trabalho("Relato")) });
    const [linha] = await new ListaDosTrabalhos(p.fonte).linhas();
    const lido = lerArquivo(escreverArquivo(trabalho("Relato")));
    if (!lido.ok) throw new Error(lido.erro);
    expect(linha.trabalho).toEqual({
      nome: "Relato",
      modelo: lido.trabalho.modelo,
      ajustes: {},
      criadoEm: "2026-12-01T10:00:00.000Z",
      modificadoEm: "2026-12-02T10:00:00.000Z",
      referencias: lido.trabalho.documento.referencias,
      // A Biblioteca (R15g) monta a referência na norma e no idioma do trabalho mexido por último.
      idioma: lido.trabalho.documento.dados.idioma,
      // A tela Trabalhos (R6f) mostra o tipo na lista e o cadeado das obras travadas.
      tipo: lido.trabalho.documento.dados.tipo,
      obrasTravadas: false,
      // A miniatura de uma capa sobe mais (R21).
      capa: false,
    });
    expect(JSON.stringify(linha)).not.toContain(PNG);
  });

  it("um arquivo que não abre fica na linha dele; o estragado não é aberto de novo, e o preso é tentado de novo", async () => {
    const p = pasta({ "Bom.apud": escreverArquivo(trabalho("Relato")), "Estragado.apud": "{ pela metade", "Preso.apud": escreverArquivo(trabalho("Preso")) });
    p.prender("Preso.apud", true);
    const lista = new ListaDosTrabalhos(p.fonte);
    const linhas = await lista.linhas();
    expect(linhas.map((l) => [l.arquivo, l.trabalho?.nome ?? null, l.erro ?? null]).sort()).toEqual([
      ["Bom.apud", "Relato", null],
      ["Estragado.apud", null, expect.any(String)],
      ["Preso.apud", null, "o arquivo está sendo usado por outro programa"],
    ]);
    p.fonte.ler.mockClear();
    p.prender("Preso.apud", false);
    const depois = await lista.linhas();
    expect(abertos(p)).toEqual(["Preso.apud"]);
    expect(depois.find((l) => l.arquivo === "Preso.apud")?.trabalho?.nome).toBe("Preso");
  });

  it("um erro que a leitura não previu fica no arquivo dele (R0c-4, B-D20)", async () => {
    const p = pasta({ "A.apud": "a", "B.apud": escreverArquivo(trabalho("B")) });
    const lista = new ListaDosTrabalhos(p.fonte, (texto) => {
      if (texto === "a") throw new TypeError("Cannot create property 'x' on string 'y'");
      return lerArquivo(texto);
    });
    const linhas = await lista.linhas();
    expect(linhas.map((l) => [l.arquivo, l.erro ?? "abre"]).sort()).toEqual([
      ["A.apud", "o arquivo não é um .apud válido (não deu para lê-lo)"],
      ["B.apud", "abre"],
    ]);
  });

  it("sem a pasta, o erro vai para quem pediu a lista, como antes", async () => {
    const p = pasta({});
    p.fonte.listar.mockRejectedValueOnce(new Error("não consegui ler a pasta: o Windows não deu permissão"));
    await expect(new ListaDosTrabalhos(p.fonte).linhas()).rejects.toThrow("não consegui ler a pasta");
  });
});
