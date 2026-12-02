// O texto escrito à mão, como as telas da 5d-2 o escrevem e o leem.

import { describe, expect, it } from "vitest";
import { conferirCitacao } from "../arquivos/formato";
import { aReferenciaAMao, comACitacaoAMao, textoDaCitacaoAMao, textoDaReferenciaAMao, trechosDaCitacao, trechosDaReferencia } from "./a-mao-na-tela";
import { formularioParaCitacao, citacaoParaFormulario } from "./janela";

describe("a citação à mão: o itálico entre asteriscos", () => {
  it("parte o texto nos trechos em itálico e junta de volta, sem perder nada", () => {
    expect(trechosDaCitacao("(SILVA *et al.*, 2019)")).toEqual([{ texto: "(SILVA " }, { texto: "et al.", italico: true }, { texto: ", 2019)" }]);
    for (const t of ["(Silva, 2019)", "*apud* Freud", "a *b* c *d*", "dois ** asteriscos", "sem par *aberto"]) {
      expect(textoDaCitacaoAMao(trechosDaCitacao(t))).toBe(t);
    }
    expect(trechosDaCitacao("")).toEqual([]);
  });

  it("um asterisco sem par fica como foi escrito", () => {
    expect(trechosDaCitacao("p. 5 * nota")).toEqual([{ texto: "p. 5 * nota" }]);
  });

  it("um texto à mão vazio ou só de espaços não vale: a janela devolve a citação automática", () => {
    const c = comACitacaoAMao({ tipo: "parenteses", obras: [{ referencia: "silva" }] }, "  ", "(Silva, 2019)");
    const r = formularioParaCitacao(citacaoParaFormulario(c));
    expect(r.ok && r.citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva" }] });
  });

  it("o que a janela grava passa pela conferência do arquivo", () => {
    const c = comACitacaoAMao({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "silva" } }, "(Freud, 1915 *apud* Silva, 2019)", "(FREUD, 1915 apud SILVA, 2019)");
    expect(conferirCitacao(c)).toEqual(c);
  });
});

describe("a referência à mão: itálico, negrito e endereço", () => {
  it("lê *itálico*, **negrito** e os endereços que se clicam", () => {
    expect(trechosDaReferencia("SILVA, A. *Título*. São Paulo, 2019.")).toEqual([{ texto: "SILVA, A. " }, { texto: "Título", italico: true }, { texto: ". São Paulo, 2019." }]);
    expect(trechosDaReferencia("**Importante** aqui")).toEqual([{ texto: "Importante", negrito: true }, { texto: " aqui" }]);
    expect(trechosDaReferencia("Disponível em: https://exemplo.com/a. Acesso em: 1 dez. 2026.")).toEqual([
      { texto: "Disponível em: " },
      { texto: "https://exemplo.com/a", endereco: "https://exemplo.com/a" },
      { texto: ". Acesso em: 1 dez. 2026." },
    ]);
  });

  it("escreve de volta o itálico e o negrito, e o texto que a pessoa viu é o que fica", () => {
    for (const t of ["A *b* c", "**x** y *z*", "sem marcas"]) {
      expect(textoDaReferenciaAMao(trechosDaReferencia(t))).toBe(t);
    }
    expect(aReferenciaAMao("A *b*", "A b")).toEqual({ texto: [{ texto: "A " }, { texto: "b", italico: true }], automatica: "A b" });
  });
});
