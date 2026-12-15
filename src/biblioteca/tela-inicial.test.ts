import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { apagarDaBiblioteca, BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, gravarNaBiblioteca, ligarAoAbrir, mudarNaBiblioteca, obraDaBiblioteca, usadaEm } from "./biblioteca";

// A biblioteca mexida pela tela inicial (5e-5): cadastrar, editar e apagar sem trabalho aberto.

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const A = "2026-11-20T18:40:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";
const DEPOIS = "2026-12-03T09:00:00.000Z";

describe("cadastrar na biblioteca", () => {
  it("a obra entra com código próprio, revisão 1 e sem origem", () => {
    const { biblioteca, obra } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, silva, AGORA);
    expect(biblioteca.obras).toHaveLength(1);
    expect(obra).toMatchObject({ revisao: 1, cadastradaEm: AGORA, modificadaEm: AGORA });
    expect(obra.codigo).toMatch(/^b[0-9a-z]{12}$/);
    expect(obra.obra.id).toBe(obra.codigo);
    expect(obra.obra.biblioteca).toBeUndefined();
    expect(obra.origens).toBeUndefined();
    // A chave legível (5f-1a): do sobrenome e do ano.
    expect(obra.obra.chave).toBe("silva2019");
  });

  it("duas obras ganham dois códigos", () => {
    const um = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, silva, AGORA);
    const dois = cadastrarNaBiblioteca(um.biblioteca, { ...silva, titulo: "Outro" }, AGORA);
    expect(new Set(dois.biblioteca.obras.map((o) => o.codigo)).size).toBe(2);
    // E duas chaves: a segunda obra do mesmo autor e ano ganha a letra (5f-1a).
    expect(dois.biblioteca.obras.map((o) => o.obra.chave)).toEqual(["silva2019", "silva2019a"]);
  });
});

describe("editar na biblioteca", () => {
  const { biblioteca: b, obra } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, silva, AGORA);
  // A obra como o formulário a devolve: com a chave que a biblioteca deu (5f-1a).
  const comAChave = { ...silva, chave: "silva2019" };

  it("dados novos sobem a revisão e a data de mudança, e o código fica", () => {
    const nova = mudarNaBiblioteca(b, obra.codigo, { ...silva, editora: "Vozes" }, DEPOIS);
    const o = obraDaBiblioteca(nova, obra.codigo)!;
    expect(o).toMatchObject({ revisao: 2, cadastradaEm: AGORA, modificadaEm: DEPOIS });
    expect(o.obra).toMatchObject({ id: obra.codigo, editora: "Vozes" });
  });

  it("os mesmos dados não mudam nada (o mesmo objeto)", () => {
    expect(mudarNaBiblioteca(b, obra.codigo, { ...comAChave, id: "qualquer" }, DEPOIS)).toBe(b);
  });

  it("um código que não existe não muda nada", () => {
    expect(mudarNaBiblioteca(b, "bnaoexiste000", { ...silva, editora: "Vozes" }, DEPOIS)).toBe(b);
  });

  it("o trabalho que usa a obra recebe a correção ao abrir, sem pergunta (R3g-2)", () => {
    const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA });
    const doTrabalho = [g.obra];
    const editada = mudarNaBiblioteca(g.biblioteca, g.obra.biblioteca!.codigo, { ...comAChave, editora: "Vozes" }, DEPOIS);
    const aoAbrir = ligarAoAbrir(editada, { criadoEm: A, referencias: doTrabalho }, DEPOIS);
    expect(aoAbrir.atualizadas).toEqual(["silva2019"]);
    expect(aoAbrir.referencias[0]).toMatchObject({ id: "silva2019", editora: "Vozes", biblioteca: { revisao: 2 } });
  });
});

describe("apagar da biblioteca", () => {
  it("tira a obra e só ela", () => {
    const um = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, silva, AGORA);
    const dois = cadastrarNaBiblioteca(um.biblioteca, { ...silva, titulo: "Outro" }, AGORA);
    const sem = apagarDaBiblioteca(dois.biblioteca, um.obra.codigo);
    expect(sem.obras.map((o) => o.codigo)).toEqual([dois.obra.codigo]);
  });

  it("um código que não existe não muda nada (o mesmo objeto)", () => {
    const um = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, silva, AGORA);
    expect(apagarDaBiblioteca(um.biblioteca, "bnaoexiste000")).toBe(um.biblioteca);
  });

  it("uma obra que um trabalho ainda usa (fora da pasta, por exemplo) fica com a cópia nele, só nele, e não volta à biblioteca (R3g-2)", () => {
    const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA });
    const apagada = apagarDaBiblioteca(g.biblioteca, g.obra.biblioteca!.codigo);
    expect(usadaEm(g.biblioteca, [{ nome: "Relato", criadoEm: A, referencias: [g.obra] }]).get(g.obra.biblioteca!.codigo)).toEqual(["Relato"]);
    const aoAbrir = ligarAoAbrir(apagada, { criadoEm: A, referencias: [g.obra] }, DEPOIS);
    expect(aoAbrir.biblioteca.obras).toHaveLength(0);
    expect(aoAbrir.referencias[0]).toEqual({ ...g.obra, biblioteca: { ...g.obra.biblioteca, soNesteTrabalho: true } });
  });
});
