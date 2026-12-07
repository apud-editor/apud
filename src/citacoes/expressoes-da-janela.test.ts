// Passim, Cf. e et seq. na janela da citação (14e): os botões leem e escrevem "Antes", "Depois" e a página.

import { describe, expect, it } from "vitest";
import { arrumarExpressoes, comExpressao, expressoesDaObra, podeLigarOEtSeq } from "./expressoes-da-janela";
import { formularioNovo, formularioParaCitacao, obraVazia, type ObraNoFormulario } from "./janela";

const obra = (p: Partial<ObraNoFormulario> = {}): ObraNoFormulario => ({ ...obraVazia(), referencia: "silva", ...p });

describe("quais expressões a obra já tem", () => {
  it("lê o que a pessoa escreveu à mão em “Antes” e “Depois”", () => {
    expect(expressoesDaObra(obra())).toEqual({ cf: false, passim: false, etseq: false });
    expect(expressoesDaObra(obra({ antes: "cf." }))).toMatchObject({ cf: true });
    expect(expressoesDaObra(obra({ antes: "Cf. também" }))).toMatchObject({ cf: true });
    expect(expressoesDaObra(obra({ antes: "ver" }))).toMatchObject({ cf: false });
    expect(expressoesDaObra(obra({ antes: "cfr." }))).toMatchObject({ cf: false });
    expect(expressoesDaObra(obra({ depois: "passim" }))).toMatchObject({ passim: true });
    expect(expressoesDaObra(obra({ depois: "grifos no original, passim" }))).toMatchObject({ passim: true });
    expect(expressoesDaObra(obra({ depois: "et seq." }))).toMatchObject({ etseq: true });
    expect(expressoesDaObra(obra({ depois: "et seq., grifos no original" }))).toMatchObject({ etseq: true });
    expect(expressoesDaObra(obra({ depois: "grifos no original" }))).toMatchObject({ passim: false, etseq: false });
  });
});

describe("Cf.", () => {
  it("liga na frente do que já havia e desliga só ele", () => {
    expect(comExpressao(obra(), "cf", true).antes).toBe("Cf.");
    expect(comExpressao(obra({ antes: "ver também" }), "cf", true).antes).toBe("Cf. ver também");
    expect(comExpressao(obra({ antes: "Cf. ver também" }), "cf", false).antes).toBe("ver também");
    expect(comExpressao(obra({ antes: "Cf." }), "cf", false).antes).toBe("");
  });
  it("o “cf.” que a pessoa escreveu já vale: ligar de novo não repete", () => {
    expect(comExpressao(obra({ antes: "cf." }), "cf", true).antes).toBe("cf.");
  });
});

describe("passim", () => {
  it("fica no lugar da página: liga e apaga a página (também de outro tipo), e desliga só ele", () => {
    const ligado = comExpressao(obra({ valor: "15" }), "passim", true);
    expect(ligado).toMatchObject({ valor: "", depois: "passim", onde: "pagina" });
    expect(comExpressao(obra({ onde: "outro", rotulo: "cap.", valor: "3" }), "passim", true)).toMatchObject({ valor: "", rotulo: "", onde: "pagina", depois: "passim" });
    expect(comExpressao(ligado, "passim", false).depois).toBe("");
    expect(comExpressao(obra({ depois: "passim, grifos no original" }), "passim", false).depois).toBe("grifos no original");
  });
  it("tira o et seq. (ele precisa da página)", () => {
    expect(comExpressao(obra({ valor: "15", depois: "et seq." }), "passim", true).depois).toBe("passim");
  });
  it("guarda o texto que já havia em “Depois”", () => {
    expect(comExpressao(obra({ depois: "grifos no original" }), "passim", true).depois).toBe("passim, grifos no original");
  });
});

describe("et seq.", () => {
  it("só liga com uma página escrita", () => {
    expect(podeLigarOEtSeq(obra())).toBe(false);
    expect(podeLigarOEtSeq(obra({ valor: "15" }))).toBe(true);
    expect(podeLigarOEtSeq(obra({ onde: "tempo", valor: "1:56" }))).toBe(false);
    expect(comExpressao(obra(), "etseq", true).depois).toBe("");
    expect(comExpressao(obra({ valor: "15" }), "etseq", true).depois).toBe("et seq.");
    expect(comExpressao(obra({ valor: "15", depois: "grifos no original" }), "etseq", true).depois).toBe("et seq., grifos no original");
  });
  it("desliga só ele", () => {
    expect(comExpressao(obra({ valor: "15", depois: "et seq., grifos no original" }), "etseq", false).depois).toBe("grifos no original");
    expect(comExpressao(obra({ valor: "15", depois: "et seq." }), "etseq", false).depois).toBe("");
  });
  it("apagar a página desliga o et seq.", () => {
    expect(arrumarExpressoes(obra({ valor: "", depois: "et seq., grifos no original" })).depois).toBe("grifos no original");
    expect(arrumarExpressoes(obra({ valor: "15", depois: "et seq." })).depois).toBe("et seq.");
  });
});

describe("o que a janela grava", () => {
  const grava = (...obras: ObraNoFormulario[]) => {
    const r = formularioParaCitacao({ ...formularioNovo(), obras });
    if (!r.ok) throw new Error(JSON.stringify(r.erros));
    return r.citacao;
  };
  it("uma obra: Cf. e et seq. vão em antes e depois, com a página", () => {
    const o = comExpressao(comExpressao(obra({ valor: "15" }), "cf", true), "etseq", true);
    expect(grava(o)).toMatchObject({ tipo: "parenteses", obras: [{ referencia: "silva", antes: "Cf.", depois: "et seq.", localizador: { tipo: "pagina", valor: "15" } }] });
  });
  it("passim: sem página, com “passim” depois", () => {
    const c = grava(comExpressao(obra({ valor: "15" }), "passim", true));
    expect(c).toMatchObject({ obras: [{ referencia: "silva", depois: "passim" }] });
    expect((c as { obras: { localizador?: unknown }[] }).obras[0].localizador).toBeUndefined();
  });
  it("duas obras: cada uma com os seus", () => {
    const c = grava(comExpressao(obra({ valor: "15" }), "etseq", true), comExpressao(obra({ referencia: "lima" }), "passim", true));
    expect(c).toMatchObject({ obras: [{ referencia: "silva", depois: "et seq." }, { referencia: "lima", depois: "passim" }] });
  });
});
