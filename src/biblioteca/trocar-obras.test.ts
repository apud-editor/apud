import { describe, expect, it } from "vitest";
import type { Citacao, Documento, Referencia } from "../documento/modelo";
import { trocarNaCitacao, trocarNoValor, trocarObrasNoDocumento } from "./trocar-obras";

// A obra que sai tem um código que não se confunde com nenhum texto: o teste procura o código em todo o documento.
const SAI = "obra-que-sai-x9";
const FICA = "obra-que-fica-k2";

const ref = (id: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo, data: { ano: 2019 } }) as Referencia;
const cit = (c: Citacao) => ({ citacao: c });
const par = (...trechos: unknown[]) => ({ tipo: "paragrafo", trechos });

/** Um trabalho que usa as duas obras em todo lugar que guarda o código de uma obra. */
function trabalhoComAsDuas(): Documento {
  return {
    versao: 56,
    dados: { tipo: "disciplina", idioma: "pt-BR", titulo: "Teste", autores: [] },
    referencias: [ref(FICA, "Obras completas"), ref(SAI, "Obras completas."), ref("outra", "Outra")],
    imagens: [],
    obrasSemCitacao: { [SAI]: "consultada" },
    foraDaLista: [SAI],
    guardados: [{ tipo: "errata", referencia: [{ texto: "x" }], linhas: [] }],
    blocos: [
      // Na Abertura (um bloco de dentro dela com citação numa nota, de um jeito que a lista não prevê).
      { tipo: "resumo", idioma: "pt-BR", trechos: [{ texto: "Resumo." }], palavrasChave: [], extra: [cit({ tipo: "narrativa", obra: { referencia: SAI } })] },
      par({ texto: "Entre parênteses " }, cit({ tipo: "parenteses", obras: [{ referencia: FICA }, { referencia: SAI }] })),
      par(cit({ tipo: "narrativa", obra: { referencia: SAI, localizador: { tipo: "pagina", valor: "12" } } })),
      par(cit({ tipo: "apud", original: "Freud, 1915", referenciaOriginal: SAI, obra: { referencia: "outra" } })),
      par(cit({ tipo: "apud", original: "x", obra: { referencia: SAI } })),
      par({ nota: { trechos: [{ texto: "Ver " }, cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })] } }),
      { tipo: "tabela", titulo: [cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })], fonte: [cit({ tipo: "narrativa", obra: { referencia: SAI } })], linhas: [[[cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })]]], cabecalho: 0 },
      { tipo: "figura", imagem: "i1", titulo: [], fonte: [cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })], nota: [cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })] },
      { tipo: "lista", ordenada: false, itens: [{ trechos: [cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })], maisParagrafos: [[cit({ tipo: "narrativa", obra: { referencia: SAI } })]] }] },
      { tipo: "citacaoLonga", trechos: [cit({ tipo: "parenteses", obras: [{ referencia: SAI }] })] },
      { tipo: "referenciaDaObra", obra: SAI },
      {
        tipo: "referencias",
        aMao: { [SAI]: { texto: [{ texto: "SILVA, A. Obras." }], automatica: "a" }, outra: { texto: [{ texto: "OUTRA" }], automatica: "b" } },
        movidas: [
          { referencia: SAI, depoisDe: null },
          { referencia: "outra", depoisDe: SAI },
        ],
      },
    ],
  } as unknown as Documento;
}

describe("trocar a obra que sai pela que fica, no trabalho inteiro", () => {
  it("não sobra nenhum código da obra que saiu", () => {
    const depois = trocarObrasNoDocumento(trabalhoComAsDuas(), { [SAI]: FICA });
    expect(JSON.stringify(depois)).not.toContain(`"${SAI}"`);
    expect(depois.referencias.map((r) => r.id)).toEqual([FICA, "outra"]);
  });

  it("não muda o documento de antes", () => {
    const antes = trabalhoComAsDuas();
    const copia = JSON.stringify(antes);
    trocarObrasNoDocumento(antes, { [SAI]: FICA });
    expect(JSON.stringify(antes)).toBe(copia);
  });

  it("sem a obra que fica no trabalho, nada muda (quem chama põe a obra antes)", () => {
    const doc = trabalhoComAsDuas();
    expect(trocarObrasNoDocumento(doc, { [SAI]: "nao-existe" })).toBe(doc);
    expect(trocarObrasNoDocumento(doc, {})).toBe(doc);
  });

  it("a citação com as duas obras vira uma, e as outras citações apontam para a que ficou", () => {
    const d = trocarObrasNoDocumento(trabalhoComAsDuas(), { [SAI]: FICA }) as unknown as { blocos: Array<{ trechos?: Array<{ citacao?: Citacao }> }> };
    expect(d.blocos[1].trechos![1].citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: FICA }] });
    expect(d.blocos[2].trechos![0].citacao).toEqual({ tipo: "narrativa", obra: { referencia: FICA, localizador: { tipo: "pagina", valor: "12" } } });
    expect(d.blocos[3].trechos![0].citacao).toMatchObject({ referenciaOriginal: FICA, original: "Freud, 1915" });
  });

  it("as marcas: a escrita à mão da que fica vale; a da que saiu entra se a que fica não tem", () => {
    const doc = trabalhoComAsDuas();
    const d = trocarObrasNoDocumento(doc, { [SAI]: FICA }) as unknown as { blocos: Array<Record<string, unknown>>; obrasSemCitacao?: Record<string, string>; foraDaLista?: string[] };
    const lista = d.blocos.find((b) => b.tipo === "referencias")!;
    expect(Object.keys(lista.aMao as object).sort()).toEqual([FICA, "outra"]);
    expect(lista.movidas).toEqual([
      { referencia: FICA, depoisDe: null },
      { referencia: "outra", depoisDe: FICA },
    ]);
    expect(d.obrasSemCitacao).toEqual({ [FICA]: "consultada" });
    // A obra que fica já estava no trabalho: a marca "fora da lista" da que saiu sai junto com ela.
    expect(d.foraDaLista).toBeUndefined();
  });
});

describe("a citação com as duas obras (caso a)", () => {
  const p = (obras: Array<Record<string, unknown>>) => ({ tipo: "parenteses", obras }) as unknown as Citacao;
  it("com a mesma página, ou sem nada nas duas, vira uma entrada só", () => {
    expect(trocarNaCitacao(p([{ referencia: FICA }, { referencia: SAI }]), { [SAI]: FICA })).toEqual(p([{ referencia: FICA }]));
    const pag = { tipo: "pagina", valor: "3" };
    expect(trocarNaCitacao(p([{ referencia: FICA, localizador: pag }, { referencia: SAI, localizador: pag }]), { [SAI]: FICA })).toEqual(p([{ referencia: FICA, localizador: pag }]));
  });
  it("quando só uma tem a página ou o texto antes e depois, fica a que tem", () => {
    const pag = { tipo: "pagina", valor: "3" };
    expect(trocarNaCitacao(p([{ referencia: FICA }, { referencia: SAI, localizador: pag, antes: "cf." }]), { [SAI]: FICA })).toEqual(p([{ referencia: FICA, localizador: pag, antes: "cf." }]));
  });
  it("com páginas diferentes, ficam as duas entradas da mesma obra: nada se perde", () => {
    const c = p([
      { referencia: FICA, localizador: { tipo: "pagina", valor: "3" } },
      { referencia: SAI, localizador: { tipo: "pagina", valor: "9" } },
    ]);
    expect(trocarNaCitacao(c, { [SAI]: FICA })).toEqual(
      p([
        { referencia: FICA, localizador: { tipo: "pagina", valor: "3" } },
        { referencia: FICA, localizador: { tipo: "pagina", valor: "9" } },
      ]),
    );
  });
  it("a citação escrita à mão continua com o texto da pessoa", () => {
    const aMao = { texto: [{ texto: "(Silva, s.d.)" }], automatica: "(Silva, 2019)" };
    const c = { tipo: "parenteses", obras: [{ referencia: SAI }], aMao } as Citacao;
    expect(trocarNaCitacao(c, { [SAI]: FICA })).toEqual({ tipo: "parenteses", obras: [{ referencia: FICA }], aMao });
  });
  it("devolve o mesmo valor quando nada muda (o editor não refaz o que não mudou)", () => {
    const c = p([{ referencia: "outra" }]);
    expect(trocarNaCitacao(c, { [SAI]: FICA })).toBe(c);
    const valor = { trechos: [{ citacao: c }] };
    expect(trocarNoValor(valor, { [SAI]: FICA })).toBe(valor);
  });
});
