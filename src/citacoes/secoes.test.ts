// As seções fechadas da janela completa (3i): quais são e quais já começam abertas.

import { describe, expect, it } from "vitest";
import { citacaoParaFormulario, formularioNovo, obraVazia, type FormularioDeCitacao } from "./janela";
import { SECOES, secoesEmUso } from "./secoes";

const com = (parcial: Partial<FormularioDeCitacao>, obra: Partial<ReturnType<typeof obraVazia>> = {}): FormularioDeCitacao => ({
  ...formularioNovo(),
  ...parcial,
  obras: [{ ...obraVazia(), referencia: "silva", ...obra }],
});

describe("as seções da janela de citar", () => {
  it("são sete, e nenhuma função da janela antiga ficou sem seção", () => {
    expect(SECOES.map((s) => s.id)).toEqual(["varias", "forma", "onde", "marcas", "apud", "fala", "amao"]);
    expect(SECOES.map((s) => s.titulo)).toEqual([
      "Várias obras",
      "Citação direta e autor no texto",
      "Tempo do vídeo ou áudio e outros localizadores",
      "Grifo e tradução",
      "Citação de citação (apud)",
      "Fala sem referência",
      "Escrever à mão",
    ]);
  });

  it("uma citação nova, com só a obra e a página, começa com tudo fechado", () => {
    expect(secoesEmUso(formularioNovo())).toEqual([]);
    expect(secoesEmUso(com({}, { valor: "15" }))).toEqual([]);
  });

  it("cada coisa usada abre a sua seção", () => {
    expect(secoesEmUso(com({ direta: true }))).toEqual(["forma"]);
    expect(secoesEmUso(com({ autorNoTexto: true }))).toEqual(["forma"]);
    expect(secoesEmUso(com({}, { onde: "tempo", valor: "1:56" }))).toEqual(["onde"]);
    expect(secoesEmUso(com({}, { onde: "outro", rotulo: "cap.", valor: "3" }))).toEqual(["onde"]);
    expect(secoesEmUso(com({}, { grifo: true }))).toEqual(["marcas"]);
    expect(secoesEmUso(com({}, { traducao: true }))).toEqual(["marcas"]);
    expect(secoesEmUso(com({ oQue: "apud", original: "Freud, 1915" }))).toEqual(["apud"]);
    expect(secoesEmUso(com({ oQue: "fala", fala: "Usuária A" }))).toEqual(["fala"]);
    expect(secoesEmUso(com({ aMao: { texto: [{ texto: "(Silva, 2019)" }], automatica: "(Silva, 2019)" } }))).toEqual(["amao"]);
    expect(secoesEmUso({ ...com({}), obras: [obraVazia(), obraVazia()] })).toEqual(["varias"]);
  });

  it("abrir uma citação já escrita abre o que ela usa", () => {
    const f = citacaoParaFormulario({
      tipo: "parenteses",
      direta: true,
      obras: [{ referencia: "silva", grifo: true }, { referencia: "costa", localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } }],
    });
    expect(secoesEmUso(f)).toEqual(["varias", "forma", "onde", "marcas"]);
  });

  it("a linha fechada resume o que está valendo", () => {
    const resumo = (id: string, f: FormularioDeCitacao) => SECOES.find((s) => s.id === id)!.resumo(f);
    expect(resumo("forma", com({ direta: true, autorNoTexto: true }))).toBe("direta, autor no texto");
    expect(resumo("forma", com({ autorNoTexto: true, autor: "só o ano" }))).toBe("só o ano");
    expect(resumo("marcas", com({}, { grifo: true, traducao: true }))).toBe("grifo meu, tradução minha");
    expect(resumo("onde", com({}, { onde: "tempo", valor: "1:56" }))).toBe("tempo");
    expect(resumo("apud", com({ oQue: "apud", original: " Freud, 1915 " }))).toBe("Freud, 1915");
    expect(resumo("varias", formularioNovo())).toBe("");
  });
});
