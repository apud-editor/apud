// O sistema de notas (14d-1): cada citação vira o número de uma nota do Apud,
// com a referência completa na primeira vez e a forma do modelo depois; as
// notas da pessoa e as do Apud têm uma numeração só, na ordem de leitura.
// Com o modelo da ABNT de verdade (modelos/abnt.txt) e o sistema trocado.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypstComLista, doProcessador } from "../conversor/com-lista";
import { documentoVazio, type Autor, type Bloco, type Citacao, type Documento, type ObraCitada, type Referencia, type Trecho, type TrechoDaNota } from "../documento/modelo";
import { textoDe as textoDoDoc } from "../documento/lista";
import { referenciasDasNotas } from "./lista-a-mao";
import { pedacosComoTexto, textoAutomatico, type CitacaoMontada } from "./motor";
import { chamadaComANota, notaNoRotulo, pedacosDaLatina, pedacosDaNota, textoDaNotaComALatina } from "./notas";
import { montarTodas } from "./todas";
import { listasDoEditor } from "./lista-no-editor";
import { conteudoDoCartao } from "../editor/cartao-da-citacao";
import { textoDaNota } from "../editor/notas";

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
const REFS = [
  livro("silva", ["Silva, Ana"], 2019),
  livro("souza", ["Souza, Bruno"], 2020),
  livro("lima", ["Lima, Ana", "Costa, Bruno", "Reis, Carla"], 2018),
  livro("freud", ["Freud, Sigmund"], 1915, "Luto e melancolia"),
];
const obra = (referencia: string, pagina?: string, extra: Partial<ObraCitada> = {}): ObraCitada => ({
  referencia,
  ...(pagina ? { localizador: { tipo: "pagina" as const, valor: pagina } } : {}),
  ...extra,
});
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });
const narr = (o: ObraCitada, autor?: "só o ano"): Citacao => ({ tipo: "narrativa", obra: o, ...(autor ? { autor } : {}) });
const apud = (o: ObraCitada, original: string, referenciaOriginal?: string): Citacao => ({ tipo: "apud", obra: o, original, ...(referenciaOriginal ? { referenciaOriginal } : {}) });
const nota = (...trechos: TrechoDaNota[]): Trecho => ({ nota: { trechos } });
const paragrafo = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
const documento = (blocos: Bloco[], extra: Partial<Documento> = {}): Documento => ({ ...documentoVazio(), referencias: REFS, blocos: [...blocos, { tipo: "referencias" }], ...extra });

const NOTAS = { "sistema de chamada": "notas" };

/** Cada citação como sai: o que fica no texto e, entre colchetes, a nota com o número (ou "no lugar"). */
function comoSaem(doc: Documento, ajustes: Record<string, string> = NOTAS): string[] {
  const n = carregarNorma("abnt.txt", ajustes);
  const referencias = referenciasDasNotas(doProcessador(doc, n.modelo, n.csl).listas, textoDoDoc(doc));
  return montarTodas(doc, n.perfil).map((m) => textoDe(m, referencias));
}
const textoDe = (m: CitacaoMontada, referencias?: Parameters<typeof pedacosDaNota>[1]) => {
  const texto = pedacosComoTexto(m.pedacos);
  if (!m.nota) return texto;
  const conteudo = pedacosDaNota(m.nota, referencias)
    .map((p) => (p.negrito ? `**${p.texto}**` : p.italico ? `*${p.texto}*` : p.texto))
    .join("");
  return m.nota.numero === undefined ? `${texto}{${conteudo}}` : `${texto}[${m.nota.numero}: ${conteudo}]`;
};

describe("a nota da primeira vez e as seguintes", () => {
  const doc = documento([paragrafo({ citacao: par(obra("silva", "15")) }, { texto: " e " }, { citacao: par(obra("silva", "20")) }, { texto: "." }), paragrafo({ citacao: par(obra("silva")) })]);

  it("a primeira traz a referência completa, como na lista, e a página depois do ponto; as seguintes, a forma curta", () => {
    expect(comoSaem(doc)).toEqual(["[1: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019. p. 15.]", "[2: SILVA, 2019, p. 20.]", "[3: SILVA, 2019.]"]);
  });

  it("a referência completa de novo, ou o “ref.” com o número da nota da primeira vez", () => {
    expect(comoSaem(doc, { ...NOTAS, "notas, forma das seguintes": "referência completa" })[1]).toBe("[2: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019. p. 20.]");
    expect(comoSaem(doc, { ...NOTAS, "notas, forma das seguintes": "ref. e o número da nota" }).slice(1)).toEqual(["[2: SILVA, ref. 1, p. 20.]", "[3: SILVA, ref. 1.]"]);
  });

  it("o autor da forma curta em maiúsculas e minúsculas, quando o modelo pede", () => {
    expect(comoSaem(doc, { ...NOTAS, "notas, autor na forma curta": "maiúsculas e minúsculas" })[1]).toBe("[2: Silva, 2019, p. 20.]");
  });

  it("enquanto a lista não chega (o editor, logo depois de abrir), a forma curta no lugar da referência completa", () => {
    const n = carregarNorma("abnt.txt", NOTAS);
    expect(textoDe(montarTodas(doc, n.perfil)[0])).toBe("[1: SILVA, 2019. p. 15.]");
  });
});

describe("as notas da pessoa e as do Apud: uma numeração só", () => {
  it("a nota da pessoa no meio conta, e a citação de dentro dela sai na forma da nota, no lugar", () => {
    const doc = documento([
      paragrafo({ texto: "A" }, { citacao: par(obra("silva")) }, { texto: " B" }, nota({ texto: "Ver " }, { citacao: par(obra("souza", "3")) }, { texto: "." }), { texto: " C" }, { citacao: par(obra("souza")) }),
    ]);
    expect(comoSaem(doc)).toEqual(["[1: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019.]", "{SOUZA, Bruno. **Obra souza**. Petrópolis: Vozes, 2020. p. 3}", "[3: SOUZA, 2020.]"]);
  });

  it("o “ref.” aponta a nota da pessoa onde a obra saiu pela primeira vez", () => {
    const doc = documento([paragrafo({ texto: "A" }, nota({ texto: "Ver " }, { citacao: par(obra("souza")) }, { texto: "." }), { texto: " C" }, { citacao: par(obra("souza", "9")) })]);
    expect(comoSaem(doc, { ...NOTAS, "notas, forma das seguintes": "ref. e o número da nota" })).toEqual(["{SOUZA, Bruno. **Obra souza**. Petrópolis: Vozes, 2020}", "[2: SOUZA, ref. 1, p. 9.]"]);
  });

  it("num título a citação não abre nota: sai no lugar, e a primeira vez continua para a nota seguinte", () => {
    const doc = documento([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Sobre " }, { citacao: par(obra("silva")) }] }, paragrafo({ citacao: par(obra("silva")) })]);
    expect(comoSaem(doc)).toEqual(["{SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019}", "[1: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019.]"]);
  });
});

describe("os casos da chamada", () => {
  it("narrativa: o nome fica no texto, o resto vai na nota", () => {
    const doc = documento([paragrafo({ texto: "Segundo " }, { citacao: narr(obra("lima", "4", { antes: "cf." })) }), paragrafo({ citacao: narr(obra("lima"), "só o ano") })]);
    expect(comoSaem(doc)).toEqual(["*cf.* Lima, Costa e Reis[1: LIMA, Ana; COSTA, Bruno; REIS, Carla. **Obra lima**. Petrópolis: Vozes, 2018. p. 4.]", "[2: LIMA; COSTA; REIS, 2018.]"]);
  });

  it("várias obras: uma nota só, em ordem, separadas por ponto e vírgula", () => {
    const doc = documento([paragrafo({ citacao: par(obra("souza", "3"), obra("silva")) }), paragrafo({ citacao: par(obra("souza"), obra("silva", "8")) })]);
    expect(comoSaem(doc)).toEqual(["[1: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019; SOUZA, Bruno. **Obra souza**. Petrópolis: Vozes, 2020. p. 3.]", "[2: SILVA, 2019, p. 8; SOUZA, 2020.]"]);
  });

  it("apud: a original e, depois do apud, a consultada na forma da vez", () => {
    const doc = documento([paragrafo({ citacao: apud(obra("souza", "12"), "Freud, 1915") }), paragrafo({ citacao: apud(obra("souza"), "", "freud") })]);
    expect(comoSaem(doc)).toEqual(["[1: Freud, 1915 *apud* SOUZA, Bruno. **Obra souza**. Petrópolis: Vozes, 2020. p. 12.]", "[2: FREUD, 1915 *apud* SOUZA, 2020.]"]);
  });

  it("a obra fora da lista: a referência completa vem montada sozinha", () => {
    const doc = documento([paragrafo({ citacao: par(obra("lima")) })], { foraDaLista: ["lima"] });
    expect(comoSaem(doc)).toEqual(["[1: LIMA, Ana; COSTA, Bruno; REIS, Carla. **Obra lima**. Petrópolis: Vozes, 2018.]"]);
  });

  it("o trabalho sem o bloco da lista também tem a referência completa nas notas", () => {
    const doc: Documento = { ...documentoVazio(), referencias: REFS, blocos: [paragrafo({ citacao: par(obra("silva")) })] };
    expect(comoSaem(doc)).toEqual(["[1: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019.]"]);
  });

  it("a fala de participante fica no texto, sem nota", () => {
    const doc = documento([paragrafo({ citacao: { tipo: "sem-referencia", texto: "Participante 3" } }, { citacao: par(obra("silva")) })]);
    expect(comoSaem(doc)).toEqual(["(Participante 3)", "[1: SILVA, Ana. **Obra silva**. Petrópolis: Vozes, 2019.]"]);
  });

  it("a referência escrita à mão na lista: a nota usa o texto da pessoa", () => {
    const doc: Documento = {
      ...documentoVazio(),
      referencias: REFS,
      blocos: [paragrafo({ citacao: par(obra("silva", "2")) }), { tipo: "referencias", aMao: { silva: { texto: [{ texto: "SILVA, Ana. Escrita à mão. 2019." }], automatica: "x" } } }],
    };
    expect(comoSaem(doc)).toEqual(["[1: SILVA, Ana. Escrita à mão. 2019. p. 2.]"]);
  });

  it("a citação escrita à mão: o texto da pessoa é o conteúdo da nota, com o aviso quando o automático muda", () => {
    const n = carregarNorma("abnt.txt", NOTAS);
    const semAMao = documento([paragrafo({ citacao: par(obra("silva", "5")) })]);
    const automatico = pedacosComoTexto(textoAutomatico(montarTodas(semAMao, n.perfil)[0]));
    expect(automatico).toBe("SILVA, 2019. p. 5.");
    const aMao = (automatica: string): Citacao => ({ tipo: "parenteses", obras: [obra("silva", "5")], aMao: { texto: [{ texto: "Silva, à mão." }], automatica } });
    const [igual] = montarTodas(documento([paragrafo({ citacao: aMao(automatico) })]), n.perfil);
    expect(textoDe(igual)).toBe("[1: Silva, à mão.]");
    expect(igual.avisos.map((a) => a.tipo)).not.toContain("a-mao-mudou");
    const [mudou] = montarTodas(documento([paragrafo({ citacao: aMao("outro") })]), n.perfil);
    expect(mudou.avisos.map((a) => a.tipo)).toContain("a-mao-mudou");
  });
});

describe("a obra original em nota (a escolha 4)", () => {
  const ORIGINAL = { "citação de citação, nas referências": "a obra original em nota de rodapé" };
  const doc = documento([paragrafo({ citacao: apud(obra("souza", "12"), "", "freud") }, nota({ texto: "Da pessoa." })), paragrafo({ citacao: apud(obra("souza"), "", "freud") })]);

  it("no autor e data: a chamada no texto e uma nota com a original, completa na primeira vez", () => {
    expect(comoSaem(doc, ORIGINAL)).toEqual(["(Freud, 1915 *apud* Souza, 2020, p. 12)[1: FREUD, Sigmund. **Luto e melancolia**. Petrópolis: Vozes, 1915.]", "(Freud, 1915 *apud* Souza, 2020)[3: FREUD, 1915.]"]);
  });

  it("no sistema de notas: a original também na forma da nota, antes do apud", () => {
    expect(comoSaem(doc, { ...NOTAS, ...ORIGINAL })).toEqual([
      "[1: FREUD, Sigmund. **Luto e melancolia**. Petrópolis: Vozes, 1915. *apud* SOUZA, Bruno. **Obra souza**. Petrópolis: Vozes, 2020. p. 12.]",
      "[3: FREUD, 1915 *apud* SOUZA, 2020.]",
    ]);
  });

  it("no numérico, não abre nota", () => {
    expect(comoSaem(doc, { ...ORIGINAL, "sistema de chamada": "numérico" }).every((t) => !t.includes("["))).toBe(true);
  });

  it("a original em nota não entra na lista", () => {
    const n = carregarNorma("abnt.txt", ORIGINAL);
    const listas = doProcessador(doc, n.modelo, n.csl).listas!;
    expect(listas.porBloco[0].lista.referencias.map((r) => r.id)).toEqual(["souza"]);
  });
});

describe("as expressões latinas (14d-2)", () => {
  const LATINAS = { ...NOTAS, "expressões latinas": "só em notas de referência" };
  const livroDaSilva2020 = livro("silva2", ["Silva, Ana"], 2021, "Outra obra");
  /** A latina candidata de cada nota, com a nota de que depende e as que a desfazem; sem ela, "—". */
  function latinas(doc: Documento, ajustes: Record<string, string> = LATINAS): string[] {
    const n = carregarNorma("abnt.txt", ajustes);
    return montarTodas(doc, n.perfil).map((m) => {
      const l = m.nota?.latina;
      if (!l) return "—";
      const texto = pedacosDaLatina(m.nota!)!.map((p) => (p.italico ? `*${p.texto}*` : p.texto)).join("");
      return `${texto} (de ${l.depende}${l.outras.length ? `; não com ${l.outras.join(", ")}` : ""})`;
    });
  }
  const cita = (...citacoes: Citacao[]) => documento([paragrafo(...citacoes.flatMap((c) => [{ citacao: c }, { texto: " " }]))]);

  it("Ibid. na mesma obra da nota anterior, com a página ou sozinho", () => {
    const doc = cita(par(obra("silva", "15")), par(obra("silva", "20")), par(obra("silva")));
    expect(latinas(doc)).toEqual(["—", "*Ibid.*, p. 20. (de 1)", "*Ibid.* (de 2)"]);
  });

  it("Id. no mesmo autor da nota anterior, com outra obra já citada; na primeira vez dela, a referência completa", () => {
    const doc = { ...cita(par(obra("silva2", "1")), par(obra("silva", "15")), par(obra("silva2", "25"))), referencias: [...REFS, livroDaSilva2020] };
    expect(latinas(doc)).toEqual(["—", "—", "*Id.*, 2021, p. 25. (de 2)"]);
  });

  it("dois Silva diferentes não são o mesmo autor: sem Id.", () => {
    const doc = { ...cita(par(obra("silva", "15")), par(obra("silvaj", "25"))), referencias: [...REFS, livro("silvaj", ["Silva, José"], 2021)] };
    expect(latinas(doc)).toEqual(["—", "—"]);
  });

  it("op. cit. e loc. cit. com notas no meio, e as notas com outra obra do mesmo autor", () => {
    const doc = {
      ...cita(par(obra("silva", "15")), par(obra("souza", "3")), par(obra("silva", "78")), par(obra("souza", "3")), par(obra("silva2")), par(obra("souza", "9")), par(obra("silva", "78"))),
      referencias: [...REFS, livroDaSilva2020],
    };
    expect(latinas(doc)).toEqual(["—", "—", "SILVA, *op. cit.*, p. 78. (de 1)", "SOUZA, *loc. cit.* (de 2)", "—", "SOUZA, *op. cit.*, p. 9. (de 4)", "SILVA, *loc. cit.* (de 3; não com 5)"]);
  });

  it("a forma de sempre continua por baixo, para quando a latina não vale (outra página)", () => {
    const doc = cita(par(obra("silva", "15")), par(obra("silva", "20")));
    expect(comoSaem(doc, LATINAS)[1]).toBe("[2: SILVA, 2019, p. 20.]");
  });

  it("a nota da pessoa, a de várias obras e o apud cortam a sequência do Ibid.", () => {
    const comNota = documento([paragrafo({ citacao: par(obra("silva", "1")) }, nota({ texto: "Explicação." }), { citacao: par(obra("silva", "2")) })]);
    expect(latinas(comNota)).toEqual(["—", "SILVA, *op. cit.*, p. 2. (de 1)"]);
    const varias = cita(par(obra("silva", "1")), par(obra("silva"), obra("souza")), par(obra("souza")), apud(obra("souza", "4"), "Freud, 1915"), par(obra("souza", "4")));
    expect(latinas(varias)).toEqual(["—", "—", "SOUZA, *op. cit.* (de 2)", "—", "SOUZA, *loc. cit.* (de 4)"]);
  });

  it("na narrativa, o nome fica no texto e a latina vai na nota; o texto livre antes e depois ficam", () => {
    const doc = cita(narr(obra("silva", "15")), narr(obra("silva", "20")), par(obra("silva", "20", { antes: "Cf.", depois: "grifo nosso" })));
    expect(latinas(doc)).toEqual(["—", "*Ibid.*, p. 20. (de 1)", "*Cf.* *Ibid.*, p. 20, grifo nosso. (de 2)"]);
  });

  it("sem destaque, quando o modelo pede; e nada sem a regra, nem fora das notas", () => {
    const doc = cita(par(obra("silva", "15")), par(obra("silva", "20")));
    expect(latinas(doc, { ...LATINAS, "expressões latinas, destaque": "sem destaque" })[1]).toBe("Ibid., p. 20. (de 1)");
    expect(latinas(doc, NOTAS)).toEqual(["—", "—"]);
    expect(latinas(doc, { "expressões latinas": "só em notas de referência" })).toEqual(["—", "—"]);
  });

  it("com as notas que recomeçam a cada capítulo, a obra volta a ter a referência completa, e as latinas recomeçam", () => {
    const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
    const doc = documento([titulo("Um"), paragrafo({ citacao: par(obra("silva", "1")) }), titulo("Dois"), paragrafo({ citacao: par(obra("silva", "1")) }, { texto: " " }, { citacao: par(obra("silva", "2")) })]);
    const porCapitulo = { ...LATINAS, "Nota de rodapé › numeração das notas": "recomeça a cada capítulo" };
    expect(comoSaem(doc, porCapitulo)[1]).toMatch(/^\[2: SILVA, Ana\. /);
    expect(latinas(doc, porCapitulo)).toEqual(["—", "—", "*Ibid.*, p. 2. (de 2)"]);
    // Contínua: a segunda é a forma curta, com o loc. cit. por cima.
    expect(comoSaem(doc, LATINAS)[1]).toBe("[2: SILVA, 2019, p. 1.]");
    expect(latinas(doc)[1]).toBe("*Ibid.*, p. 1. (de 1)");
  });

  it("a citação escrita à mão não tem latina", () => {
    const aMao: Citacao = { ...par(obra("silva", "20")), aMao: { texto: [{ texto: "Ver Silva." }], automatica: "SILVA, 2019, p. 20." } } as Citacao;
    expect(latinas(cita(par(obra("silva", "15")), aMao))).toEqual(["—", "—"]);
  });
});

describe("no PDF", () => {
  it("a nota do Apud sai como nota de rodapé, colada na palavra de antes, e a da pessoa conta junto", () => {
    const n = carregarNorma("abnt.txt", NOTAS);
    const doc = documento([paragrafo({ texto: "Texto " }, { citacao: par(obra("silva", "15")) }, { texto: "." }, nota({ texto: "Ver " }, { citacao: par(obra("silva")) }, { texto: "." }))]);
    const codigo = documentoParaTypstComLista(doc, n.modelo, { csl: n.csl });
    expect(codigo).toContain(String.raw`Texto #metadata("apud-obra")#h(0pt, weak: true)#footnote[#"SILVA, Ana. "#strong[#"Obra silva"]#". Petrópolis: Vozes, 2019."#" p. 15"#"."]\.#footnote[Ver #metadata("apud-obra")#"SILVA, 2019"\.]`);
  });

  it("sem notas, nada muda: a mesma ABNT no autor e data não tem nota do Apud", () => {
    const n = carregarNorma("abnt.txt");
    const doc = documento([paragrafo({ texto: "Texto " }, { citacao: par(obra("silva", "15")) }, { texto: "." })]);
    expect(documentoParaTypstComLista(doc, n.modelo, { csl: n.csl })).toContain(String.raw`Texto #metadata("apud-obra")\(Silva\, 2019\, p\. 15\)\.`);
  });
});

describe("no editor", () => {
  const doc = documento([paragrafo({ texto: "A " }, { citacao: par(obra("silva", "15")) }, nota({ texto: "Ver " }, { citacao: par(obra("silva")) }, { texto: "." }))]);
  const n = carregarNorma("abnt.txt", NOTAS);
  const [primeira, naNota] = montarTodas(doc, n.perfil);
  const listas = listasDoEditor(doc, doProcessador(doc, n.modelo, n.csl).listas);
  const referenciaDaNota = (id: string) => listas.dasNotas[id];

  it("as listas do editor trazem a referência completa de cada obra para as notas", () => {
    expect(listas.dasNotas.silva.map((p) => p.texto).join("")).toBe("SILVA, Ana. Obra silva. Petrópolis: Vozes, 2019.");
  });

  it("o cartão da citação mostra a nota, com o número e a referência completa quando a lista já chegou", () => {
    expect(conteudoDoCartao(primeira, REFS, referenciaDaNota)?.nota).toBe("Nota 1: SILVA, Ana. Obra silva. Petrópolis: Vozes, 2019. p. 15.");
    expect(conteudoDoCartao(primeira, REFS)?.nota).toBe("Nota 1: SILVA, 2019. p. 15.");
    expect(conteudoDoCartao(primeira, REFS)?.obras.map((o) => o.autores)).toEqual(["Silva"]);
  });

  it("o rótulo da citação (para quem não vê a tela) diz a nota sem o ponto final, sem “p. 15..”", () => {
    expect(notaNoRotulo(pedacosDaNota(primeira.nota!))).toBe("SILVA, 2019. p. 15");
  });

  it("a prévia das janelas mostra o número e a nota", () => {
    expect(pedacosComoTexto(chamadaComANota(primeira))).toBe("1 (nota: SILVA, 2019. p. 15.)");
  });

  it("com a latina (14d-2), o cartão, o rótulo e a prévia mostram as duas formas", () => {
    const d = documento([paragrafo({ citacao: par(obra("silva", "15")) }, { texto: " " }, { citacao: par(obra("silva", "20")) })]);
    const [, segunda] = montarTodas(d, carregarNorma("abnt.txt", { ...NOTAS, "expressões latinas": "só em notas de referência" }).perfil);
    expect(conteudoDoCartao(segunda, REFS)?.nota).toBe("Nota 2: Ibid., p. 20. Em outra página: SILVA, 2019, p. 20.");
    expect(textoDaNotaComALatina(segunda.nota!)).toBe("Ibid., p. 20; em outra página: SILVA, 2019, p. 20");
    // O "Ibid." sozinho continua com o ponto da abreviatura.
    const [, sem] = montarTodas(documento([paragrafo({ citacao: par(obra("silva")) }, { texto: " " }, { citacao: par(obra("silva")) })]), carregarNorma("abnt.txt", { ...NOTAS, "expressões latinas": "só em notas de referência" }).perfil);
    expect(textoDaNotaComALatina(sem.nota!)).toBe("Ibid.; em outra página: SILVA, 2019");
    expect(pedacosComoTexto(chamadaComANota(segunda))).toBe("2 (nota: *Ibid.*, p. 20; em outra página: SILVA, 2019, p. 20.)");
  });

  it("o contador do texto recomeça no título de nível 1 com counter-set (o counter-reset no Chrome valeria só dentro do título)", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "App.css"), "utf8");
    const regra = /\.notas-por-capitulo \.texto h1 \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(regra).toContain("counter-set: nota-de-rodape 0");
    expect(regra).not.toContain("counter-reset");
  });

  it("com a numeração que recomeça a cada capítulo, o número que o editor mostra é o do capítulo, também no “ref.”", () => {
    const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
    const d = documento([titulo("Um"), paragrafo({ citacao: par(obra("souza")) }), titulo("Dois"), paragrafo({ citacao: par(obra("silva", "1")) }, { texto: " " }, { citacao: par(obra("silva", "2")) })]);
    const ajustes = { ...NOTAS, "Nota de rodapé › numeração das notas": "recomeça a cada capítulo", "notas, forma das seguintes": "ref. e o número da nota" };
    const [, , terceira] = montarTodas(d, carregarNorma("abnt.txt", ajustes).perfil);
    expect(terceira.nota).toMatchObject({ numero: 3, mostrado: 2 });
    expect(conteudoDoCartao(terceira, REFS)?.nota).toBe("Nota 2: SILVA, ref. 1, p. 2.");
  });

  it("a dica do número da nota da pessoa mostra a citação de dentro na forma da nota", () => {
    const daPessoa = (doc.blocos[0] as Extract<Bloco, { tipo: "paragrafo" }>).trechos[2] as { nota: Parameters<typeof textoDaNota>[0] };
    expect(textoDaNota(daPessoa.nota, [naNota])).toBe("Ver SILVA, 2019.");
  });
});

describe("passim, Cf. e et seq. nas notas (14e)", () => {
  const cita = (...citacoes: Citacao[]) => documento([paragrafo(...citacoes.flatMap((citacao) => [{ texto: "Texto " }, { citacao }]))]);

  it("a primeira nota: Cf. na frente, et seq. depois da página, sem vírgula, em itálico", () => {
    const [nota1] = comoSaem(cita(par(obra("silva", "15", { antes: "Cf.", depois: "et seq." }))));
    expect(nota1).toMatch(/^\[1: \*Cf\.\* SILVA, Ana\. .* p\. 15 \*et seq\.\*\]$/);
  });

  it("o passim no lugar da página, em itálico", () => {
    const [nota1] = comoSaem(cita(par(obra("silva", undefined, { depois: "passim" }))));
    expect(nota1).toMatch(/^\[1: SILVA, Ana\. .* 2019\. \*passim\*\.\]$/);
  });

  it("nas notas seguintes, a forma curta também: “SILVA, 2019, p. 15 et seq.”", () => {
    const saidas = comoSaem(cita(par(obra("silva", "1")), par(obra("silva", "15", { depois: "et seq." })), par(obra("silva", undefined, { antes: "cf.", depois: "passim" }))));
    expect(saidas[1]).toBe("[2: SILVA, 2019, p. 15 *et seq.*]");
    expect(saidas[2]).toBe("[3: *cf.* SILVA, 2019, *passim*.]");
  });

  it("o texto livre depois continua: “et seq., grifo nosso”", () => {
    const saidas = comoSaem(cita(par(obra("silva", "1")), par(obra("silva", "15", { depois: "et seq., grifos no original" }))));
    expect(saidas[1]).toBe("[2: SILVA, 2019, p. 15 *et seq.*, grifos no original.]");
  });

  it("“sem destaque” (a regra das expressões latinas) deixa as três sem itálico", () => {
    const [nota1] = comoSaem(cita(par(obra("silva", "15", { antes: "Cf.", depois: "et seq." }))), { ...NOTAS, "expressões latinas, destaque": "sem destaque" });
    expect(nota1).toMatch(/^\[1: Cf\. SILVA, Ana\. .* p\. 15 et seq\.\]$/);
  });

  it("na narrativa, o Cf. no texto também sai em itálico", () => {
    const [texto] = comoSaem(cita(narr(obra("silva", "15", { antes: "Cf." }))));
    expect(texto).toMatch(/^\*Cf\.\* Silva\[1: /);
  });

  it("no autor e data, a vírgula some antes do et seq., e nada fica em itálico (as notas são do sistema de notas)", () => {
    const [chamada] = comoSaem(cita(par(obra("silva", "15", { antes: "Cf.", depois: "et seq." }))), {});
    expect(chamada).toBe("(Cf. Silva, 2019, p. 15 et seq.)");
  });
});
