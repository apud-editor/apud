// Os estilos de notas importados (14d-3): num estilo com class="note" (o
// Chicago de notas, a ABNT de notas), cada citação vira uma nota de rodapé. O
// Apud conta as notas (as da pessoa e as automáticas numa numeração só), e o
// processador escreve o conteúdo, sabendo o número da nota de cada chamada
// (noteIndex): a primeira vez, as seguintes e o "Ibid." são do estilo.

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { documentoDoTexto, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador, documentoParaTypstComLista } from "../conversor/com-lista";
import { ehNota, textosDosBlocos, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { pedidoAoEstilo } from "./do-estilo";
import { montarCitacoes } from "./lista";
import { pedacosComoTexto, type CitacaoMontada } from "./motor";
import { citacoesEmNotas, notasPeloEstilo, pedacosDaNota } from "./notas";

vi.setConfig({ testTimeout: 60_000 });

const CHICAGO = "chicago-notes-bibliography.csl";
const ABNT_NOTAS = "associacao-brasileira-de-normas-tecnicas-note.csl";
const REFERENCIAS = JSON.parse(readFileSync("testes/prova/referencias.json", "utf8")) as Referencia[];

const SILVA_P3: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva2019", localizador: { tipo: "pagina", valor: "3" } }] };

/**
 * O texto de prova: a mesma obra duas vezes, outra, uma nota da pessoa com uma
 * citação dentro, a narrativa, a volta, várias obras e o apud.
 */
function documento(): Documento {
  const { documento: doc } = documentoDoTexto(
    "# Um\n\nTexto [@silva2019, p. 15]. Mais [@silva2019, p. 16]. Outra [@lima2018]. Nota^[Como diz]. Segundo @lima2018 [p. 4], texto. Volta [@silva2019, p. 20]. Duas [@silva2019; @lima2018]. Apud [Freud, 1915 apud @costa2021, p. 12].\n\n# Referências\n\n[lista de referências]\n",
    REFERENCIAS,
  );
  // A citação dentro da nota da pessoa (14c): o leitor de prova só escreve texto nas notas.
  for (const trechos of textosDosBlocos(doc.blocos)) for (const t of trechos) if (ehNota(t)) t.nota.trechos.push({ texto: " " }, { citacao: structuredClone(SILVA_P3) });
  return doc;
}

function citacoes(doc: Documento, estilo: string): CitacaoMontada[] {
  const n = normaComEstiloDoZotero("abnt.txt", estilo);
  return doProcessador(doc, n.modelo, n.csl).citacoes!;
}

/** O texto com o espaço que não quebra (o do estilo, "p.\u00a02") como espaço. */
const comEspacos = (texto: string) => texto.replace(/\u00a0/g, " ");

/** Cada citação como "texto | número: nota", a nota como sai (com o ponto final do Apud na nota numerada). */
const comoTexto = (m: CitacaoMontada) =>
  comEspacos(`${pedacosComoTexto(m.pedacos)} | ${m.nota?.numero ?? "-"}: ${m.nota ? pedacosDaNota(m.nota).map((p) => p.texto).join("") : ""}`);

describe("os estilos de notas importados (14d-3)", () => {
  it("o perfil sabe que o estilo é de notas: seja qual for o sistema de chamada; o IEEE e os estilos do Apud, não", () => {
    for (const estilo of [CHICAGO, ABNT_NOTAS]) {
      const n = normaComEstiloDoZotero("abnt.txt", estilo);
      expect(n.perfil.estiloDeNotas, estilo).toBe(true);
      expect(notasPeloEstilo(n.perfil) && citacoesEmNotas(n.perfil)).toBe(true);
      // O estilo manda: a regra do numérico não muda nada.
      expect(normaComEstiloDoZotero("abnt.txt", estilo, undefined, { "sistema de chamada": "numérico" }).perfil.estiloDeNotas).toBe(true);
    }
    expect(normaComEstiloDoZotero("abnt.txt", "ieee.csl").perfil.estiloDeNotas).toBeUndefined();
  });

  it("o Chicago: a primeira nota traz a referência completa, e as seguintes, a forma curta do estilo; o nome da narrativa fica no texto", () => {
    expect(citacoes(documento(), CHICAGO).map(comoTexto)).toEqual([
      " | 1: João Pedro Silva, Psicologia clínica: fundamentos e prática, 2º ed. (Vozes, 2019), 15.",
      " | 2: Silva, Psicologia clínica: fundamentos e prática, 16.",
      " | 3: Ana Lima et al., Saúde mental na atenção básica (Artmed, 2018).",
      // Dentro da nota da pessoa (a 4), no lugar, sem abrir outra nota e sem o ponto do Apud.
      " | -: Silva, Psicologia clínica: fundamentos e prática, 3",
      "Lima, Costa e Reis | 5: Lima et al., Saúde mental na atenção básica, 4.",
      " | 6: Silva, Psicologia clínica: fundamentos e prática, 20.",
      " | 7: Silva, Psicologia clínica: fundamentos e prática; Lima et al., Saúde mental na atenção básica.",
      " | 8: Freud, 1915 apud Helena Costa, “O acolhimento no serviço de saúde mental”, em Psicologia e saúde coletiva: práticas no SUS, org. por Rui Melo e Sara Nunes (Artmed, 2021), 12.",
    ]);
  });

  it("o processador recebe o número da nota de cada chamada: a da pessoa conta, e a citação de dentro leva o número dela", () => {
    const doc = documento();
    const n = normaComEstiloDoZotero("abnt.txt", CHICAGO);
    expect(pedidoAoEstilo(doc, n.perfil, n.csl).notas).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // Num estilo com a citação no texto, nenhum número.
    const ieee = normaComEstiloDoZotero("abnt.txt", "ieee.csl");
    expect(pedidoAoEstilo(doc, ieee.perfil, ieee.csl).notas).toBeUndefined();
  });

  it("a ABNT de notas: o Ibid. do estilo vem da nota anterior; a nota da pessoa no meio o desfaz; a citação de dentro dela pode ser Ibid., com o ponto", () => {
    const doc = documento();
    // Mais uma citação logo depois da primeira, dentro da nota da pessoa: "Ibid." (a mesma obra da citação de antes, na mesma nota).
    for (const trechos of textosDosBlocos(textoDe(doc))) for (const t of trechos) if (ehNota(t)) t.nota.trechos.push({ texto: "; " }, { citacao: structuredClone(SILVA_P3) });
    const texto = citacoes(doc, ABNT_NOTAS).map(comoTexto);
    expect(texto[1]).toBe(" | 2: Ibid., p. 16.");
    expect(texto[4]).toBe(" | -: Ibid.");
    // A nota da pessoa (4) e a narrativa (5) entre o Silva da 6 e o de antes: forma curta.
    expect(texto[6]).toBe(" | 6: SILVA, Psicologia clínica: fundamentos e prática, p. 20.");
  });

  it("o número da nota muda a resposta do processador (o Ibid. depende dele), mesmo com as mesmas chamadas", () => {
    const n = normaComEstiloDoZotero("abnt.txt", ABNT_NOTAS);
    const { itens, chamadas } = pedidoAoEstilo(documento(), n.perfil, n.csl);
    const duas = [chamadas[0], [{ ...chamadas[0][0], locator: "2" }]];
    const segunda = (notas: number[]) => montarCitacoes(n.csl, itens, duas, false, notas).citacoes[1].map((p) => comEspacos(p.texto)).join("");
    expect(segunda([1, 2])).toBe("Ibid., p. 2.");
    expect(segunda([1, 3])).toBe("SILVA, Psicologia clínica: fundamentos e prática, p. 2.");
    // De novo o primeiro pedido: o que estava guardado não vale para o outro.
    expect(segunda([1, 2])).toBe("Ibid., p. 2.");
  });

  it("no PDF, as notas do estilo saem no pé da página, com a forma e a numeração das notas da pessoa", () => {
    const n = normaComEstiloDoZotero("abnt.txt", CHICAGO);
    const typ = documentoParaTypstComLista(documento(), n.modelo, { csl: n.csl });
    expect(typ).toContain('Texto #h(0pt, weak: true)#footnote[#"João Pedro Silva, "#emph[#"Psicologia clínica: fundamentos e prática"]#", 2º ed. (Vozes, 2019), 15"#"."]');
    expect(typ).toContain('Segundo Lima\\, Costa e Reis#h(0pt, weak: true)#footnote[#"Lima et al., "');
    // A nota da pessoa leva a citação no lugar, sem outra nota dentro.
    expect(typ).toContain('#footnote[Como diz #"Silva, "#emph[#"Psicologia clínica: fundamentos e prática"]#", 3"]');
  });

  it("com as notas no fim do trabalho (14d-2), as do estilo também vão para lá", () => {
    const n = normaComEstiloDoZotero("abnt.txt", CHICAGO, undefined, {}, { "Nota de rodapé › lugar das notas": "no fim do trabalho" });
    const typ = documentoParaTypstComLista(documento(), n.modelo, { csl: n.csl });
    expect(typ).not.toContain("#footnote[");
    expect(typ).toContain('#apud-nota-de-fim("1", none, [#"João Pedro Silva, "');
  });

  it("a citação escrita à mão: o texto da pessoa vai na nota; o aviso compara com o que o estilo escreveria", () => {
    const doc = documento();
    const [primeira] = textosDosBlocos(textoDe(doc)).flatMap((trechos) => trechos.flatMap((t) => ("citacao" in t && t.citacao.tipo === "parenteses" ? [t.citacao] : [])));
    // O que o editor guarda ao abrir a citação à mão: o texto automático de agora, o do estilo.
    const automatica = pedacosComoTexto(citacoes(doc, CHICAGO)[0].nota!.pedacos.flatMap((p) => ("texto" in p ? [p] : [])));
    expect(comEspacos(automatica)).toContain("João Pedro Silva, *Psicologia clínica: fundamentos e prática*");
    primeira.aMao = { texto: [{ texto: "Silva, o livro, p. 15" }], automatica: `${automatica}.` };
    const [m] = citacoes(doc, CHICAGO);
    expect(comoTexto(m)).toBe(" | 1: Silva, o livro, p. 15.");
    expect(m.avisos.filter((a) => a.tipo === "a-mao-mudou")).toEqual([]);
    primeira.aMao.automatica = "outra coisa";
    const [mudou] = citacoes(doc, CHICAGO);
    expect(mudou.avisos.find((a) => a.tipo === "a-mao-mudou")?.mensagem).toContain("João Pedro Silva, Psicologia clínica");
  });
});

describe("passim, Cf. e et seq. num estilo de notas importado (14e)", () => {
  const com = (extra: Record<string, unknown>, pagina?: string): Documento => {
    const { documento: doc } = documentoDoTexto("# Um\n\nTexto [@silva2019].\n\n# Referências\n\n[lista de referências]\n", REFERENCIAS);
    for (const trechos of textosDosBlocos(doc.blocos)) for (const t of trechos) if ("citacao" in t && t.citacao.tipo === "parenteses") Object.assign(t.citacao.obras[0], extra, pagina ? { localizador: { tipo: "pagina", valor: pagina } } : {});
    return doc;
  };
  const nota = (doc: Documento) => comEspacos(pedacosDaNota(citacoes(doc, CHICAGO)[0].nota!).map((p) => p.texto).join(""));

  it("o estilo escreve o “Antes” na frente e o “Depois” no fim, como a pessoa pôs (o destaque é do estilo)", () => {
    expect(nota(com({ antes: "Cf.", depois: "et seq." }, "15"))).toBe("Cf. João Pedro Silva, Psicologia clínica: fundamentos e prática, 2º ed. (Vozes, 2019), 15 et seq.");
    expect(nota(com({ depois: "passim" }))).toBe("João Pedro Silva, Psicologia clínica: fundamentos e prática, 2º ed. (Vozes, 2019), passim.");
  });
});
