// O sistema numérico (14a): a conta dos números e a chamada numérica do motor,
// com o modelo da ABNT de verdade (modelos/abnt.txt) e o sistema trocado.

import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { criarMotor, type Pedaco } from "./motor";
import { comIntervalos, numeroNaLista, numerosDasObras } from "./numerico";
import { documentoVazio, type Autor, type Bloco, type Citacao, type Documento, type ObraCitada, type Referencia } from "../documento/modelo";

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
const obra = (referencia: string, pagina?: string, extra: Partial<ObraCitada> = {}): ObraCitada => ({
  referencia,
  ...(pagina ? { localizador: { tipo: "pagina" as const, valor: pagina } } : {}),
  ...extra,
});
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });
const narr = (o: ObraCitada, autor?: "só o ano" | "nome completo"): Citacao => ({ tipo: "narrativa", obra: o, ...(autor ? { autor } : {}) });

/** O texto dos pedaços, com o sobrescrito marcado ^{assim} e o itálico *assim*. */
const comoTexto = (pedacos: Pedaco[]) => pedacos.map((p) => (p.sobrescrito ? `^{${p.texto}}` : p.italico ? `*${p.texto}*` : p.texto)).join("");

const REFS = [
  livro("silva", ["Silva, Ana"], 2019),
  livro("lima", ["Lima, Ana", "Costa, Bruno", "Reis, Carla"], 2018),
  livro("rudio", ["Rudio, Franz"], 2003),
  livro("freud", ["Freud, Sigmund"], 1915),
  livro("costa", ["Costa, Rui"], 2021),
  livro("brasil", ["Brasil"], 1988, "Constituição"),
];

/** Monta as citações num parágrafo cada, na ordem, com a ABNT numérica na forma dada. */
function montar(citacoes: Citacao[], forma = "entre parênteses", ajustes: Record<string, string> = {}, doc: Partial<Documento> = {}) {
  const { perfil } = carregarNorma("abnt.txt", { "sistema de chamada": "numérico", "citação, forma do número": forma, ...ajustes });
  const documento: Documento = {
    ...documentoVazio(),
    referencias: REFS,
    blocos: citacoes.map((citacao): Bloco => ({ tipo: "paragrafo", trechos: [{ citacao }] })),
    ...doc,
  };
  const motor = criarMotor(documento, perfil);
  return { textos: citacoes.map((c) => comoTexto(motor.montar(c).pedacos)), motor };
}

describe("a conta dos números (citacoes/numerico.ts)", () => {
  it("a obra ganha o número da primeira citação, e a repetida mantém o dela", () => {
    expect([...numerosDasObras(["b", "a", "b", "c"])]).toEqual([
      ["b", 1],
      ["a", 2],
      ["c", 3],
    ]);
  });
  it("três ou mais números seguidos viram intervalo; dois seguidos, não", () => {
    expect(comIntervalos([5, 1, 3, 4], "-")).toBe("1, 3-5");
    expect(comIntervalos([1, 2], "-")).toBe("1, 2");
    expect(comIntervalos([7, 2, 3, 4, 5, 9, 9], "–")).toBe("2–5, 7, 9");
  });
  it("o número da lista na forma da regra", () => {
    expect(["1", "1.", "(1)", "[1]"].map((f) => numeroNaLista(12, f))).toEqual(["12", "12.", "(12)", "[12]"]);
  });
});

describe("a chamada numérica da ABNT, entre parênteses", () => {
  it("uma obra, com e sem página, e a repetida com o mesmo número", () => {
    expect(montar([par(obra("silva")), par(obra("lima", "15")), par(obra("silva", "3"))]).textos).toEqual(["(1)", "(2, p. 15)", "(1, p. 3)"]);
  });
  it("com grifo e tradução, depois da página", () => {
    expect(montar([par(obra("silva", "15", { grifo: true, traducao: true }))]).textos).toEqual(["(1, p. 15, grifo nosso, tradução nossa)"]);
  });
  it("várias obras: em ordem crescente, com intervalo", () => {
    const { textos } = montar([par(obra("silva")), par(obra("lima")), par(obra("rudio")), par(obra("freud")), par(obra("freud"), obra("silva"), obra("rudio"), obra("lima"))]);
    expect(textos[4]).toBe("(1-4)");
  });
  it("várias obras, uma com página: separadas por ponto e vírgula, sem intervalo", () => {
    const { textos } = montar([par(obra("silva")), par(obra("lima")), par(obra("rudio")), par(obra("rudio"), obra("silva", "15"), obra("lima"))]);
    expect(textos[3]).toBe("(1, p. 15; 2; 3)");
  });
  it("o texto livre antes e depois fica com o número da obra", () => {
    expect(montar([par(obra("silva", undefined, { antes: "cf.", depois: "grifos no original" }))]).textos).toEqual(["(cf. 1, grifos no original)"]);
  });
  it("narrativa: o nome e o número; “só o ano”, só o número; o nome completo", () => {
    expect(montar([narr(obra("lima")), narr(obra("silva", "4"), "só o ano"), narr(obra("silva"), "nome completo")]).textos).toEqual([
      "Lima, Costa e Reis (1)",
      "(2, p. 4)",
      "Ana Silva (2)",
    ]);
  });
  it("narrativa com texto livre antes: na frente do nome", () => {
    expect(montar([narr(obra("silva", undefined, { antes: "cf." }))]).textos).toEqual(["cf. Silva (1)"]);
  });
  it("apud com a original só no texto: o autor e data dela, e o número da lida", () => {
    const apud: Citacao = { tipo: "apud", original: "", referenciaOriginal: "freud", obra: obra("costa", "12") };
    expect(montar([apud]).textos).toEqual(["(Freud, 1915 *apud* 1, p. 12)"]);
  });
  it("apud com a original escrita à mão (sem cadastro)", () => {
    const apud: Citacao = { tipo: "apud", original: "Freud, 1915", obra: obra("costa") };
    expect(montar([apud]).textos).toEqual(["(Freud, 1915 *apud* 1)"]);
  });
  it("apud com a original na lista: os dois números", () => {
    const apud: Citacao = { tipo: "apud", original: "", referenciaOriginal: "freud", obra: obra("costa", "12") };
    expect(montar([apud], "entre parênteses", { "citação de citação, nas referências": "também a obra original" }).textos).toEqual(["(1 *apud* 2, p. 12)"]);
  });
  it("a obra fora da lista: no autor e data, depois dos números; sozinha, como antes", () => {
    const { textos } = montar([par(obra("silva"), obra("brasil")), par(obra("brasil"))], "entre parênteses", {}, { foraDaLista: ["brasil"] });
    expect(textos).toEqual(["(1; Brasil, 1988)", "(Brasil, 1988)"]);
  });
  it("a fala de participante não muda", () => {
    expect(montar([{ tipo: "sem-referencia", texto: "Participante 3" }]).textos).toEqual(["(Participante 3)"]);
  });
});

describe("as outras formas do número", () => {
  it("entre colchetes", () => {
    const apud: Citacao = { tipo: "apud", original: "Freud, 1915", obra: obra("costa", "12") };
    expect(montar([par(obra("silva")), narr(obra("lima", "4")), apud], "entre colchetes").textos).toEqual(["[1]", "Lima, Costa e Reis [2, p. 4]", "[Freud, 1915 *apud* 3, p. 12]"]);
  });
  it("sobrescrito: o número e a página sobem; o resto fica na linha", () => {
    const apud: Citacao = { tipo: "apud", original: "Freud, 1915", obra: obra("costa", "12") };
    expect(
      montar([par(obra("silva")), par(obra("lima", "15", { grifo: true })), narr(obra("silva")), apud, par(obra("rudio", undefined, { antes: "cf." }))], "sobrescrito").textos,
    ).toEqual(["^{1}", "^{2, p. 15} (grifo nosso)", "Silva^{1}", "Freud, 1915 *apud*^{3, p. 12}", "cf. ^{4}"]);
  });
  it("sobrescrito com a obra fora da lista: entre parênteses, na linha", () => {
    expect(montar([par(obra("silva"), obra("brasil"))], "sobrescrito", {}, { foraDaLista: ["brasil"] }).textos).toEqual(["^{1} (Brasil, 1988)"]);
  });
});

describe("o sistema numérico no motor", () => {
  it("sem as letras do ano: o número já distingue as obras", () => {
    const refs = [livro("a", ["Silva, Ana"], 2019, "Alfa"), livro("b", ["Silva, Ana"], 2019, "Beta")];
    const { perfil } = carregarNorma("abnt.txt", { "sistema de chamada": "numérico" });
    const doc: Documento = { ...documentoVazio(), referencias: refs, blocos: [{ tipo: "paragrafo", trechos: [{ citacao: par(obra("b")) }, { citacao: par(obra("a")) }] }] };
    const motor = criarMotor(doc, perfil);
    expect(motor.itens.map((i) => i["call-number"])).toEqual([undefined, undefined]);
    expect([...motor.numeros!]).toEqual([
      ["b", 1],
      ["a", 2],
    ]);
  });
  it("arrastar um parágrafo para antes de outro troca os números", () => {
    const antes = montar([par(obra("silva")), par(obra("lima"))]);
    expect(antes.textos).toEqual(["(1)", "(2)"]);
    const depois = montar([par(obra("lima")), par(obra("silva"))]);
    expect(depois.textos).toEqual(["(1)", "(2)"]);
    expect([...depois.motor.numeros!.keys()]).toEqual(["lima", "silva"]);
  });
  it("no autor-data, nada muda: sem números", () => {
    const { perfil } = carregarNorma("abnt.txt");
    const doc: Documento = { ...documentoVazio(), referencias: REFS, blocos: [{ tipo: "paragrafo", trechos: [{ citacao: par(obra("silva")) }] }] };
    const motor = criarMotor(doc, perfil);
    expect(motor.numeros).toBeUndefined();
    expect(comoTexto(motor.montar(par(obra("silva"))).pedacos)).toBe("(Silva, 2019)");
  });
});

// ---------------------------------------------------------------------------
// A lista numerada (14a), montada pelo processador com o abnt.csl

import { vi } from "vitest";
import { doProcessador } from "../conversor/com-lista";
import { documentoParaTypst } from "../conversor/typst";
import { textoDaReferencia, type ListasProntas } from "./lista";
import { comAsMudancas } from "./lista-a-mao";

vi.setConfig({ testTimeout: 60_000 });

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: par(obra(referencia)) })) });
const capitulo = (titulo: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto: titulo }] });
const comLista = (blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias: REFS, blocos: [...blocos, { tipo: "referencias" }], ...extra });
const textosDaLista = (listas: ListasProntas | undefined, k = 0) => listas!.porBloco[k].lista.referencias.map(textoDaReferencia);

describe("a lista numerada", () => {
  const numerica = (ajustes: Record<string, string> = {}) => carregarNorma("abnt.txt", { "sistema de chamada": "numérico", ...ajustes });

  it("na ordem dos números, com o número na frente, mesmo com a ordem alfabética pedida", () => {
    const n = numerica();
    const { listas } = doProcessador(comLista([cita("silva", "lima"), cita("rudio", "silva")]), n.modelo, n.csl);
    const textos = textosDaLista(listas);
    expect(textos.map((x) => x.slice(0, 8))).toEqual(["1 SILVA,", "2 LIMA, ", "3 RUDIO,"]);
    expect(listas!.porBloco[0].lista.referencias.map((r) => r.margem)).toEqual([2, 2, 2]);
  });

  it("a forma do número na lista é a da regra", () => {
    const n = numerica({ "referências, forma do número": "[1]" });
    const { listas } = doProcessador(comLista([cita("silva", "lima")]), n.modelo, n.csl);
    expect(textosDaLista(listas).map((x) => x.slice(0, 4))).toEqual(["[1] ", "[2] "]);
  });

  it("arrastar o parágrafo: os números e a ordem da lista mudam juntos", () => {
    const n = numerica();
    const antes = doProcessador(comLista([cita("silva"), cita("lima")]), n.modelo, n.csl);
    const depois = doProcessador(comLista([cita("lima"), cita("silva")]), n.modelo, n.csl);
    expect(textosDaLista(antes.listas).map((x) => x.slice(0, 7))).toEqual(["1 SILVA", "2 LIMA,"]);
    expect(textosDaLista(depois.listas).map((x) => x.slice(0, 7))).toEqual(["1 LIMA,", "2 SILVA"]);
  });

  it("a lista por capítulo: uma numeração só no trabalho; a obra repetida repete o número", () => {
    const n = numerica({ "Lista de referências › listas": "ao fim de cada capítulo" });
    const d: Documento = {
      ...documentoVazio(),
      referencias: REFS,
      blocos: [capitulo("Um"), cita("silva", "lima"), { tipo: "referencias" }, capitulo("Dois"), cita("rudio", "silva"), { tipo: "referencias" }],
    };
    const { listas } = doProcessador(d, n.modelo, n.csl);
    expect(textosDaLista(listas, 0).map((x) => x.slice(0, 2))).toEqual(["1 ", "2 "]);
    expect(textosDaLista(listas, 1).map((x) => x.slice(0, 7))).toEqual(["1 SILVA", "3 RUDIO"]);
  });

  it("as obras consultadas à parte ficam sem número", () => {
    const n = numerica();
    const { listas } = doProcessador(comLista([cita("silva")], { obrasSemCitacao: { lima: "consultada" } }), n.modelo, n.csl);
    expect(textosDaLista(listas)[0].slice(0, 2)).toBe("1 ");
    expect(listas!.consultadas!.referencias.map(textoDaReferencia)[0].slice(0, 4)).toBe("LIMA");
  });

  it("a referência escrita à mão fica depois do número, que acompanha a renumeração", () => {
    const n = numerica();
    const { listas } = doProcessador(comLista([cita("silva"), cita("lima")]), n.modelo, n.csl);
    const prontas = listas!.porBloco[0].lista.referencias;
    const automatica = textoDaReferencia({ ...prontas[1], pedacos: prontas[1].pedacos.slice(1) });
    const r = comAsMudancas(prontas, { aMao: { lima: { texto: [{ texto: "LIMA, A. et al. Texto meu." }], automatica } } }, listas!.ordem);
    expect(textoDaReferencia(r.referencias[1])).toBe("2 LIMA, A. et al. Texto meu.");
    expect(r.avisos).toEqual([]);
  });

  it("no PDF: as chamadas e a lista numeradas, sem as letras do ano", () => {
    const n = numerica();
    const refs = [...REFS, livro("silva2", ["Silva, Ana"], 2019, "Outra")];
    const d: Documento = { ...comLista([cita("silva", "silva2")]), referencias: refs };
    const typst = documentoParaTypst(d, n.modelo, { listas: doProcessador(d, n.modelo, n.csl).listas });
    expect(typst).toContain("\\(1\\)");
    expect(typst).toContain("\\(2\\)");
    expect(typst).not.toMatch(/2019a/);
  });
});

describe("o aviso das notas de rodapé no numérico", () => {
  const comNota: Bloco[] = [{ tipo: "paragrafo", trechos: [{ texto: "Texto" }, { nota: { trechos: [{ texto: "Uma nota." }] } }, { citacao: par(obra("silva")) }] }, { tipo: "referencias" }];
  it("a ABNT numérica avisa quando o texto tem nota de rodapé", async () => {
    const { avisosDoTexto } = await import("./todas");
    const { numericoSemNotas } = await import("./numerico");
    const n = carregarNorma("abnt.txt", { "sistema de chamada": "numérico" });
    expect(numericoSemNotas(n.perfil)).toBe(true);
    expect(avisosDoTexto(comNota, { numericoSemNotas: true }).map((a) => a.tipo)).toEqual(["notas-no-numerico"]);
    expect(avisosDoTexto(comNota.slice(0, 0).concat([{ tipo: "paragrafo", trechos: [{ citacao: par(obra("silva")) }] }, { tipo: "referencias" }]), { numericoSemNotas: true })).toEqual([]);
  });
  it("no autor-data, ou quando o modelo aceita as notas, nada", async () => {
    const { numericoSemNotas } = await import("./numerico");
    expect(numericoSemNotas(carregarNorma("abnt.txt").perfil)).toBe(false);
    // Um modelo que aceita as notas no numérico (o Em branco dá "pode").
    const { perfil } = carregarNorma("abnt.txt", { "sistema de chamada": "numérico" });
    const regras = new Map(perfil.regras);
    const regra = regras.get("sistema numérico, com notas explicativas")!;
    regras.set("sistema numérico, com notas explicativas", { ...regra, texto: "pode", valor: { tipo: "texto", valor: "pode" } });
    expect(numericoSemNotas({ ...perfil, regras })).toBe(false);
  });
});

describe("o apud com texto livre antes (14a)", () => {
  it("o texto antes abre a chamada, antes da original, como no autor e data", () => {
    const apud: Citacao = { tipo: "apud", original: "Freud, 1915", obra: obra("costa", "12", { antes: "cf." }) };
    expect(montar([apud]).textos).toEqual(["(cf. Freud, 1915 *apud* 1, p. 12)"]);
    expect(montar([apud], "sobrescrito").textos).toEqual(["cf. Freud, 1915 *apud*^{1, p. 12}"]);
  });
});

describe("o texto antes de uma das obras, no sobrescrito (14a)", () => {
  it("o da primeira fica na linha; o de outra sobe com o número dela, como nos parênteses", () => {
    const { textos } = montar([par(obra("silva")), par(obra("lima")), par(obra("silva"), obra("lima", undefined, { antes: "ver também" }))], "sobrescrito");
    expect(textos[2]).toBe("^{1; ver também 2}");
    expect(montar([par(obra("silva")), par(obra("lima")), par(obra("silva"), obra("lima", undefined, { antes: "ver também" }))]).textos[2]).toBe("(1; ver também 2)");
  });
});
