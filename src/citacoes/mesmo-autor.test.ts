// "Mesmo autor" (R0c-5, A-M5): uma regra só, para a chamada, as letras do ano e as notas.
// As obras sem autor se separam pela entrada, e não viram "um autor só" (A-D5 = B-D9, A-D6).

import { describe, expect, it, vi } from "vitest";
import { carregarNorma, documentoDoTexto, referenciaComoTexto } from "../../scripts/prova-lib";
import { listaDoTrabalho } from "../conversor/com-lista";
import { documentoVazio, type Autor, type Citacao, type Documento, type ObraCitada, type Referencia } from "../documento/modelo";
import { chaveDoAutor } from "./mesmo-autor";
import { criarMotor, pedacosComoTexto } from "./motor";
import { pedacosDaLatina, pedacosDaNota } from "./notas";
import { montarTodas } from "./todas";

// O processador lê o estilo uma vez por teste novo: na máquina do GitHub, pode passar de 5 s.
vi.setConfig({ testTimeout: 60_000 });

const pessoa = (nome: string): Autor => {
  const [sobrenome, prenomes] = nome.split(",").map((s) => s.trim());
  return prenomes ? { sobrenome, prenomes } : { sobrenome };
};
const livro = (id: string, autores: string[], ano: number, titulo = `Obra ${id}`): Referencia => ({
  id,
  tipo: "livro",
  autores: autores.map(pessoa),
  titulo,
  data: { ano },
  editora: "Vozes",
  cidade: "Petrópolis",
});
const obra = (referencia: string, pagina?: string): ObraCitada =>
  pagina ? { referencia, localizador: { tipo: "pagina", valor: pagina } } : { referencia };
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });

/** As chamadas, uma por citação, como saem. */
function chamadas(norma: "abnt.txt" | "apa.txt", referencias: Referencia[], citacoes: Citacao[], ajustes: Record<string, string> = {}): string[] {
  const { perfil } = carregarNorma(norma, ajustes);
  const doc: Documento = { ...documentoVazio(), referencias, blocos: [{ tipo: "paragrafo", trechos: citacoes.map((citacao) => ({ citacao })) }] };
  const motor = criarMotor(doc, perfil);
  return citacoes.map((c) => pedacosComoTexto(motor.montar(c).pedacos));
}

/** A lista de um texto curto, como texto. */
function lista(texto: string, referencias: Referencia[], norma: "abnt.txt" | "apa.txt"): string[] {
  const { documento } = documentoDoTexto(`${texto}\n\n::: referências\n:::`, referencias);
  const n = carregarNorma(norma);
  return (listaDoTrabalho(documento, n.modelo, n.csl)?.referencias ?? []).map(referenciaComoTexto);
}

describe("a chave de mesmo autor (chaveDoAutor)", () => {
  it("as mesmas pessoas, sem diferença de maiúsculas, são o mesmo autor", () => {
    expect(chaveDoAutor([pessoa("Silva, Ana")], "a")).toBe(chaveDoAutor([pessoa("SILVA, ana")], "b"));
    expect(chaveDoAutor([{ instituicao: "Brasil" }], "a")).toBe(chaveDoAutor([{ instituicao: "BRASIL" }], "b"));
  });
  it("dois Silva com prenomes diferentes não são o mesmo autor, nem a mesma pessoa com outra coautora", () => {
    expect(chaveDoAutor([pessoa("Silva, Ana")], "")).not.toBe(chaveDoAutor([pessoa("Silva, Maria")], ""));
    expect(chaveDoAutor([pessoa("Silva, Ana")], "")).not.toBe(chaveDoAutor([pessoa("Silva, Ana"), pessoa("Costa, Rui")], ""));
  });
  it("sem autor, a obra se separa pela entrada: não vira um autor só", () => {
    expect(chaveDoAutor([], "Guia [...]")).not.toBe(chaveDoAutor([], "Manual [...]"));
    expect(chaveDoAutor([], "Manual [...]")).toBe(chaveDoAutor([], "manual [...]"));
    // A entrada não se confunde com um autor de mesmo nome.
    expect(chaveDoAutor([], "Brasil")).not.toBe(chaveDoAutor([{ instituicao: "Brasil" }], "Brasil"));
  });
});

describe("as letras das obras sem autor (A-D5 = B-D9)", () => {
  const guia = livro("guia", [], 2019, "Guia de estilo");
  const manual = livro("manual", [], 2019, "Manual de redação");
  const outroManual = livro("estilo", [], 2019, "Manual de estilo");

  it("ABNT: títulos que dão chamadas diferentes não ganham letra, nem na chamada nem na lista", () => {
    expect(chamadas("abnt.txt", [guia, manual], [par(obra("guia")), par(obra("manual"))])).toEqual(["(Guia [...], 2019)", "(Manual [...], 2019)"]);
    const l = lista("[@guia] [@manual]", [guia, manual], "abnt.txt");
    expect(l.join("\n")).not.toMatch(/2019[ab]/);
  });
  it("ABNT: a mesma chamada (Manual [...]) continua com as letras", () => {
    expect(chamadas("abnt.txt", [manual, outroManual], [par(obra("manual")), par(obra("estilo"))])).toEqual(["(Manual [...], 2019b)", "(Manual [...], 2019a)"]);
  });
  it("APA: o título inteiro na chamada, sem letras", () => {
    const [a, b] = chamadas("apa.txt", [guia, manual], [par(obra("guia")), par(obra("manual"))]);
    expect(a).toMatch(/Guia de estilo.*, 2019\)$/);
    expect(b).toMatch(/Manual de redação.*, 2019\)$/);
    const l = lista("[@guia] [@manual]", [guia, manual], "apa.txt");
    expect(l.join("\n")).not.toMatch(/2019[ab]/);
  });
  it("APA: a lei entra pelo título, e duas leis do Brasil do mesmo ano não ganham letra; na ABNT, (Brasil, 2001a) continua", () => {
    const lei = (id: string, titulo: string): Referencia => ({ id, tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo, data: { ano: 2001 } });
    const leis = [lei("l1", "Lei nº 10.216, de 6 de abril de 2001"), lei("l2", "Lei nº 10.172, de 9 de janeiro de 2001")];
    const citacoes = [par(obra("l1")), par(obra("l2"))];
    expect(chamadas("apa.txt", leis, citacoes)).toEqual(["(Lei nº 10.216, 2001)", "(Lei nº 10.172, 2001)"]);
    expect(chamadas("abnt.txt", leis, citacoes)).toEqual(["(Brasil, 2001b)", "(Brasil, 2001a)"]);
  });
  it("com autor, nada muda: o mesmo autor e ano ganha as letras", () => {
    const refs = [livro("a", ["Silva, Ana"], 2019, "Alfa"), livro("b", ["Silva, Ana"], 2019, "Beta")];
    expect(chamadas("abnt.txt", refs, [par(obra("a"), obra("b"))])).toEqual(["(Silva, 2019a, 2019b)"]);
  });
});

describe("o Id. entre obras sem autor (A-D6)", () => {
  const LATINAS = { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência" };
  const refs = [
    livro("guia", [], 2019, "Guia de estilo"),
    livro("manual", [], 2019, "Manual de redação"),
    livro("estilo", [], 2019, "Manual de estilo"),
    livro("a", ["Silva, Ana"], 2019, "Alfa"),
    livro("b", ["Silva, Ana"], 2020, "Beta"),
  ];

  /** A latina candidata de cada nota; sem ela, "—". */
  function latinas(citacoes: Citacao[]): string[] {
    const doc: Documento = {
      ...documentoVazio(),
      referencias: refs,
      blocos: [{ tipo: "paragrafo", trechos: citacoes.flatMap((citacao) => [{ citacao }, { texto: " " }]) }, { tipo: "referencias" }],
    };
    return montarTodas(doc, carregarNorma("abnt.txt", LATINAS).perfil).map((m) => (m.nota?.latina ? pedacosDaLatina(m.nota)!.map((p) => p.texto).join("") : "—"));
  }

  it("duas obras diferentes sem autor, já citadas, uma depois da outra: sem Id.", () => {
    const [, , terceira] = latinas([par(obra("guia", "2")), par(obra("manual", "3")), par(obra("guia", "4"))]);
    expect(terceira).not.toMatch(/Id\./);
  });
  it("nem quando a chamada das duas é igual (Manual [...])", () => {
    const [, , terceira] = latinas([par(obra("manual", "2")), par(obra("estilo", "3")), par(obra("manual", "4"))]);
    expect(terceira).not.toMatch(/Id\./);
  });
  it("com autor, o Id. continua: outra obra da mesma pessoa", () => {
    expect(latinas([par(obra("a", "2")), par(obra("b", "3")), par(obra("a", "4"))])[2]).toBe("Id., 2019, p. 4.");
  });
  it("a mesma obra sem autor continua com o Ibid.", () => {
    expect(latinas([par(obra("guia", "2")), par(obra("guia", "4"))])[1]).toBe("Ibid., p. 4.");
  });
});

describe("as citações da R0c-5 no sistema numérico e no de notas", () => {
  const refs = [
    livro("guia", [], 2019, "Guia de estilo"),
    livro("manual", [], 2019, "Manual de redação"),
    livro("a2020", ["Silva, Ana"], 2020, "Alfa"),
    { ...livro("a2019", ["Silva, Ana"], 2019, "Beta"), data: undefined, dataIncerta: "[2019?]" },
  ];
  const NUMERICO = { "sistema de chamada": "numérico" };
  const NOTAS = { "sistema de chamada": "notas" };

  it("numérico (ABNT): o número distingue as obras, sem letras; as páginas como no autor e data", () => {
    const abnt = chamadas("abnt.txt", refs, [par(obra("guia", "3, 7")), par(obra("manual", "  "))], NUMERICO);
    expect(abnt).toEqual(["(1, p. 3, 7)", "(2)"]);
  });

  it("notas: as duas obras sem autor sem letras, e os anos do mesmo autor em ordem dentro da nota", () => {
    const doc: Documento = {
      ...documentoVazio(),
      referencias: refs,
      blocos: [{ tipo: "paragrafo", trechos: [{ citacao: par(obra("guia")) }, { texto: " " }, { citacao: par(obra("manual")) }, { texto: " " }, { citacao: par(obra("a2020", "5"), obra("a2019", "3, 7")) }] }, { tipo: "referencias" }],
    };
    const notas = montarTodas(doc, carregarNorma("abnt.txt", NOTAS).perfil).map((m) => (m.nota ? pedacosDaNota(m.nota).map((p) => p.texto).join("") : ""));
    expect(notas[0]).toMatch(/2019\.$/);
    expect(notas[1]).toMatch(/2019\.$/);
    expect(notas[2].indexOf("[2019?]")).toBeLessThan(notas[2].indexOf("2020"));
    expect(notas[2]).toMatch(/p\. 3, 7/);
  });
});
