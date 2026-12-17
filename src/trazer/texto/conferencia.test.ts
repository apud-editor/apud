import { describe, expect, it } from "vitest";
import { botaoDoColar, fraseDoColar, itensDoReconhecido, numerosDoReconhecido, textoDaOcorrencia } from "./conferencia";
import type { SugestaoDaConferencia } from "./reconhecer";
import type { Conferencia } from "./tradutor";

const vazia = (): Conferencia => ({
  reconhecido: { titulos: 0, paragrafos: 0, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 0, figuras: 0 },
  simples: [],
  naoVeio: [],
  sugestoes: [],
});

describe("as frases da conferência", () => {
  it("os números só do que apareceu, no singular e no plural", () => {
    const c = vazia();
    c.reconhecido = { ...c.reconhecido, titulos: 3, paragrafos: 1, notas: 2, citacoesLongas: 1 };
    expect(numerosDoReconhecido(c.reconhecido)).toEqual(["3 títulos", "1 parágrafo", "1 citação longa", "2 notas"]);
  });

  it("os itens do “O que veio” trazem a chave (para o ícone), o número e o nome, na mesma ordem dos números (R6g)", () => {
    const c = vazia();
    c.reconhecido = { ...c.reconhecido, titulos: 3, paragrafos: 1, notas: 2 };
    expect(itensDoReconhecido(c.reconhecido)).toEqual([
      { chave: "titulos", numero: 3, nome: "títulos" },
      { chave: "paragrafos", numero: 1, nome: "parágrafo" },
      { chave: "notas", numero: 2, nome: "notas" },
    ]);
    expect(itensDoReconhecido(vazia().reconhecido)).toEqual([]);
  });

  it("o colar só avisa quando algo não veio ou ficou como texto simples", () => {
    const c = vazia();
    expect(fraseDoColar(c)).toBeNull();
    c.naoVeio = [{ rotulo: "Comentário", ocorrencias: [{ detalhe: "rever" }, {}] }];
    expect(fraseDoColar(c)).toBe("Colado. 2 coisas não vieram.");
    c.simples = [{ rotulo: "Título de nível 6 (entrou como nível 5)", ocorrencias: [{}] }];
    expect(fraseDoColar(c)).toBe("Colado. 2 coisas não vieram, e 1 coisa ficou como texto simples.");
  });

  it("as sugestões do colar entram no aviso (16f-2), e o botão diz o que a janela mostra", () => {
    const c = vazia();
    const titulo = (bloco: number): SugestaoDaConferencia => ({ id: `titulo:${bloco}`, tipo: "titulo", bloco, nivel: 1, texto: "Introdução" });
    c.sugestoes = [titulo(0), titulo(3)];
    expect(fraseDoColar(c)).toBe("Colado. 2 sugestões para conferir.");
    expect(botaoDoColar(c)).toBe("Ver as sugestões");
    c.sugestoes = [titulo(0)];
    c.naoVeio = [{ rotulo: "Comentário", ocorrencias: [{}] }];
    c.simples = [{ rotulo: "Subscrito", ocorrencias: [{}] }];
    expect(fraseDoColar(c)).toBe("Colado. 1 coisa não veio, 1 coisa ficou como texto simples, e 1 sugestão para conferir.");
    expect(botaoDoColar(c)).toBe("Ver o que não veio");
  });

  it("cada ocorrência diz o que era e onde estava", () => {
    expect(textoDaOcorrencia({ detalhe: "rever a data", perto: "O termo aparece…" })).toBe("“rever a data”, em “O termo aparece…”");
    expect(textoDaOcorrencia({ perto: "depois de “Veja o vídeo:”" })).toBe("depois de “Veja o vídeo:”");
    expect(textoDaOcorrencia({})).toBe("");
  });
});
