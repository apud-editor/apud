import { describe, expect, it } from "vitest";
import type { CitacaoMontada } from "../citacoes/motor";
import type { ListasDoEditor } from "../citacoes/lista-no-editor";
import type { Bloco, Citacao, Trecho } from "../documento/modelo";
import { contagemDaTela, textoDaBarra, textoDaMontada, textosDasReferencias } from "./contagem-na-tela";

const montada = (texto: string, resto: Partial<CitacaoMontada> = {}): CitacaoMontada => ({ pedacos: [{ texto }], obras: [], avisos: [], ...resto });
const cit = (texto: string): Citacao => ({ tipo: "sem-referencia", texto });
const t = (texto: string): Trecho => ({ texto });
const base = { titulo: "", abertura: { blocos: [], guardados: [], semIdentificacao: false }, listas: null, referenciaCruzada: () => "Figura 1", rotuloDoResumo: () => "Resumo" };

describe("o texto da barra de status", () => {
  it("diz as palavras com o ponto dos milhares", () => {
    expect(textoDaBarra(8430, null)).toBe("8.430 palavras");
    expect(textoDaBarra(1, null)).toBe("1 palavra");
    expect(textoDaBarra(0, null)).toBe("0 palavras");
  });
  it("com um trecho selecionado, diz quantas são dele", () => {
    expect(textoDaBarra(8430, { noTexto: 120, fora: 0 })).toBe("120 de 8.430 palavras");
    expect(textoDaBarra(1, { noTexto: 1, fora: 0 })).toBe("1 de 1 palavra");
  });
  it("seleção vazia vale como nenhuma seleção", () => {
    expect(textoDaBarra(50, { noTexto: 0, fora: 0 })).toBe("50 palavras");
  });
});

describe("o texto de uma citação montada", () => {
  it("no autor e data, é o que aparece no texto", () => {
    expect(textoDaMontada(montada("(SILVA, 2020)"))).toEqual({ corpo: "(SILVA, 2020)" });
  });
  it("no sistema de notas, a nota numerada vai para as Notas e o texto fica só com o que sobra", () => {
    const m = montada("", { nota: { numero: 1, pedacos: [{ texto: "SILVA, 2020, p. 3" }] } as never });
    expect(textoDaMontada(m)).toEqual({ corpo: "", nota: "SILVA, 2020, p. 3." });
  });
  it("a nota sem número (no lugar da citação) é texto do parágrafo", () => {
    const m = montada("Segundo Silva", { nota: { pedacos: [{ texto: "SILVA, 2020" }], entreParenteses: true } as never });
    expect(textoDaMontada(m).nota).toBeUndefined();
    expect(textoDaMontada(m).corpo).toBe("Segundo Silva (SILVA, 2020)");
  });
});

describe("as referências prontas", () => {
  it("o texto de cada uma, e as consultadas junto; sem bloco de lista, nada", () => {
    const listas = { blocos: [{ estilo: [{ id: "a", pedacos: [{ texto: "SILVA. Obra." }] }], consultadas: [{ id: "b", pedacos: [{ texto: "SOUZA. Outra." }] }] }] } as unknown as ListasDoEditor;
    expect(textosDasReferencias(listas)).toEqual(["SILVA. Obra.", "SOUZA. Outra."]);
    expect(textosDasReferencias(null)).toBeNull();
    expect(textosDasReferencias({ blocos: [] } as unknown as ListasDoEditor)).toBeNull();
  });
});

describe("a contagem da tela", () => {
  const c1 = cit("a");
  const c2 = cit("b");
  const blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [t("veja "), { citacao: c1 }] }, { tipo: "paragrafo", trechos: [{ citacao: c2 }, t(" fim")] }];

  it("casa as citações montadas com as do texto, pela ordem", () => {
    const c = contagemDaTela({ ...base, blocos, montadas: [montada("(A, 1)"), montada("(B, 2)")] });
    expect(c.texto.palavras).toBe(1 + 2 + 2 + 1);
  });

  it("se ainda não há montadas (ou a conta não bate), as citações contam zero, sem derrubar a conta", () => {
    expect(contagemDaTela({ ...base, blocos, montadas: null }).texto.palavras).toBe(2);
    expect(contagemDaTela({ ...base, blocos, montadas: [montada("(A, 1)")] }).texto.palavras).toBe(2);
    expect(contagemDaTela({ ...base, blocos, montadas: [undefined, montada("(B, 2)")] }).texto.palavras).toBe(2 + 2);
  });
});
