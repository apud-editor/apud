// A citação no texto num estilo importado (4a-3b, decisão 17): o texto vem do
// processador, e o Apud acrescenta o que é dele (apud, grifo nosso, tradução
// nossa, fala de participante, o localizador digitado). Conferido com estilos
// reais do Zotero (testes/estilos) e o documento de prova.

import { describe, expect, it, vi } from "vitest";
import { documentoDeProva, documentoDoTexto, estiloDoZotero, normaComEstiloDoZotero, carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypst } from "../conversor/typst";
import { doProcessador, documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Referencia } from "../documento/modelo";
import { citacaoSobrescrita, citacoesDoEstilo, pedidoAoEstilo } from "./do-estilo";
import { montarCitacoes } from "./lista";
import { citacoesDoTexto, pedacosComoTexto } from "./motor";
import { textoDaCitacao } from "./todas";

// Ler um estilo grande do Zotero leva até meio segundo no citeproc-js, e mais numa máquina lenta do GitHub.
vi.setConfig({ testTimeout: 60_000 });

const RBCE = ["dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl"] as const;
const CARDIOLOGIA = ["dependentes/arquivos-brasileiros-de-cardiologia.csl", "nlm-citation-sequence.csl"] as const;

/** As citações do documento de prova num estilo importado, pela forma curta de cada uma ([@silva2019, p. 15]). */
function citacoesNoEstilo(base: string, estilo: string, pai?: string, regras: Record<string, string> = {}): Map<string, string> {
  const { documento, escritas } = documentoDeProva();
  const n = normaComEstiloDoZotero(base, estilo, pai, regras);
  const { citacoes } = doProcessador(documento, n.modelo, n.csl);
  return new Map(citacoes!.map((m, i) => [escritas[i], pedacosComoTexto(m.pedacos)]));
}

describe("a citação vem do estilo; o Apud acrescenta o que é dele (decisão 17)", () => {
  it("autor e data (a revista brasileira, dependente): a forma do estilo, com o apud, o grifo, a tradução e o localizador do Apud", () => {
    const c = citacoesNoEstilo("abnt.txt", ...RBCE);
    expect(c.get("[@silva2019, p. 15]")).toBe("(Silva, 2019, p. 15)");
    expect(c.get("@lima2018")).toBe("Lima et al. (2018)");
    expect(c.get("[@souza2020a; @souza2020b]")).toBe("(Souza, 2020a, 2020b)");
    expect(c.get("@dias2025 [p. 4]")).toBe("Dias e Lopes (2025, p. 4)");
    expect(c.get("[Freud, 1915 apud @costa2021, p. 12]")).toBe("(Freud, 1915 *apud* Costa, 2021, p. 12)");
    expect(c.get("[@silva2019, p. 47, +grifo]")).toBe("(Silva, 2019, p. 47, grifo nosso)");
    expect(c.get("[@smith2019, p. 4, +tradução]")).toBe("(Smith, 2019, p. 4, tradução nossa)");
    expect(c.get("[@garcia2015, local. 7]")).toBe("(Garcia, 2015, local. 7)");
    // A fala de participante não vai ao processador.
    expect(c.get("[sem referência: Usuária A]")).toBe("(Usuária A)");
  });

  it("a forma do autor na narrativa (5c): “só o ano” fica só com o resto do estilo; o “nome completo” vem do Apud", () => {
    const { documento, escritas } = documentoDeProva();
    const formas: Record<string, "só o ano" | "nome completo" | "nome do cadastro"> = { "@lima2018": "só o ano", "@dias2025 [p. 4]": "nome completo" };
    citacoesDoTexto(documento.blocos).forEach((c, i) => {
      if (c.tipo === "narrativa" && formas[escritas[i]]) c.autor = formas[escritas[i]];
    });
    for (const [estilo, pai, ano, nome] of [
      [...RBCE, "(2018)", "Eva Dias e Ivo Lopes (2025, p. 4)"],
      [...CARDIOLOGIA, "(2)", "Eva Dias e Ivo Lopes (10)"],
    ] as const) {
      const n = normaComEstiloDoZotero("abnt.txt", estilo, pai);
      const { citacoes } = doProcessador(documento, n.modelo, n.csl);
      const texto = new Map(citacoes!.map((m, i) => [escritas[i], pedacosComoTexto(m.pedacos)]));
      expect([texto.get("@lima2018"), texto.get("@dias2025 [p. 4]")]).toEqual([ano, nome]);
    }
  });

  it("o “nome do cadastro” (5g-2) também vem do Apud, com o nome do cadastro mesmo havendo o nome conhecido", () => {
    const { documento, escritas } = documentoDeProva();
    const dias = documento.referencias.find((r) => r.id === "dias2025")!;
    (dias.autores[0] as { nomeConhecido?: string }).nomeConhecido = "Evinha Dias";
    for (const [autor, nome] of [
      ["nome completo", "Evinha Dias e Ivo Lopes (2025, p. 4)"],
      ["nome do cadastro", "Eva Dias e Ivo Lopes (2025, p. 4)"],
    ] as const) {
      citacoesDoTexto(documento.blocos).forEach((c, i) => {
        if (c.tipo === "narrativa" && escritas[i] === "@dias2025 [p. 4]") c.autor = autor;
      });
      const n = normaComEstiloDoZotero("abnt.txt", ...RBCE);
      const { citacoes } = doProcessador(documento, n.modelo, n.csl);
      const texto = new Map(citacoes!.map((m, i) => [escritas[i], pedacosComoTexto(m.pedacos)]));
      expect(texto.get("@dias2025 [p. 4]")).toBe(nome);
    }
  });

  it("pelo nome (5g-3): o nome vem do Apud e a chamada inteira, do estilo", () => {
    const { documento, escritas } = documentoDeProva();
    const lei = documento.referencias.find((r) => r.id === "brasil2001")!;
    lei.nomeConhecido = "Lei da Reforma Psiquiátrica";
    const i = escritas.indexOf("[@brasil2001]");
    const textos = (autor: "nome da obra" | "nome curto da obra" | "nome popular da obra", estilo: string, pai?: string) => {
      // Troca a citação da lei, entre parênteses, pela narrativa pelo nome com o artigo.
      let k = 0;
      const trocar = (x: unknown): unknown => {
        if (Array.isArray(x)) return x.map(trocar);
        if (x && typeof x === "object") {
          if ("citacao" in x) return k++ === i ? { ...x, citacao: { tipo: "narrativa", obra: { referencia: "brasil2001", localizador: { tipo: "outro", rotulo: "art.", valor: "2" } }, autor } } : x;
          return Object.fromEntries(Object.entries(x).map(([a, v]) => [a, trocar(v)]));
        }
        return x;
      };
      const doc = { ...documento, blocos: trocar(documento.blocos) as typeof documento.blocos };
      const n = normaComEstiloDoZotero("abnt.txt", estilo, pai);
      const { citacoes } = doProcessador(doc, n.modelo, n.csl);
      return pedacosComoTexto(citacoes![i].pedacos);
    };
    expect(textos("nome curto da obra", ...RBCE)).toBe("Lei nº 10.216 (Brasil, 2001, art. 2)");
    expect(textos("nome da obra", ...RBCE)).toBe("Lei nº 10.216, de 6 de abril de 2001 (Brasil, 2001, art. 2)");
    expect(textos("nome popular da obra", ...RBCE)).toBe("Lei da Reforma Psiquiátrica (Brasil, 2001, art. 2)");
    // No numérico, o nome e o número do estilo.
    expect(textos("nome popular da obra", ...CARDIOLOGIA)).toMatch(/^Lei da Reforma Psiquiátrica \(\d+, art\. 2\)$/);
  });

  it("a APA do Zotero: o que o CSL não sabe dizer sai como o estilo faz (o “&” também na narrativa, o título inteiro da lei)", () => {
    const c = citacoesNoEstilo("apa.txt", "apa.csl");
    expect(c.get("[@silva2019, p. 15]")).toBe("(J. P. Silva, 2019, p. 15)");
    expect(c.get("@dias2025 [p. 4]")).toBe("Dias & Lopes (2025, p. 4)");
    expect(c.get("[@brasil2001]")).toBe("(Lei nº 10.216, de 6 de abril de 2001, 2001)");
    expect(c.get("[@silvaj2021; @silvam2021]")).toBe("(J. Silva, 2021; M. Silva, 2021)");
  });

  it("numérico (Vancouver): o número do estilo; na narrativa, o nome vem do Apud, porque o estilo não tem a forma “só o autor”", () => {
    const c = citacoesNoEstilo("abnt.txt", ...CARDIOLOGIA);
    expect(c.get("[@silva2019, p. 15]")).toBe("(1)");
    expect(c.get("@lima2018")).toBe("Lima, Costa e Reis (2)");
    expect(c.get("[@souza2020a; @souza2020b]")).toBe("(6,7)");
    expect(c.get("[@silva2019, p. 47, +grifo]")).toBe("(1, grifo nosso)");
    expect(c.get("[Freud, 1915 apud @costa2021, p. 12]")).toBe("(Freud, 1915 *apud* 8)");
  });

  it("autor e página (MLA): sem o ano; a narrativa sem página é só o autor", () => {
    const c = citacoesNoEstilo("apa.txt", "modern-language-association.csl");
    expect(c.get("[@silva2019, p. 15]")).toBe("(J. P. Silva 15)");
    expect(c.get("@lima2018")).toBe("Lima et al.");
    expect(c.get("@alves2022 [p. 40]")).toBe("Alves et al. (40)");
  });

  it("a pontuação que o estilo deixa depois do autor na narrativa sai (a UFRGS: “Silva; Souza, ”)", () => {
    const c = citacoesNoEstilo("abnt.txt", "associacao-brasileira-de-normas-tecnicas-ufrgs.csl");
    expect(c.get("@dias2025 [p. 4]")).toBe("Dias; Lopes (2025, p. 4)");
  });

  it("a mudança por cima do et al. na citação vale; as da lista não mexem na citação", () => {
    const antes = citacoesNoEstilo("abnt.txt", ...RBCE);
    const naLista = citacoesNoEstilo("abnt.txt", ...RBCE, { "estilo, sobrenome": "maiúsculas", "estilo, prenomes": "iniciais" });
    expect([...naLista]).toEqual([...antes]);
    const etAl = citacoesNoEstilo("abnt.txt", ...RBCE, { "estilo, et al. na citação": "todos os autores" });
    expect(etAl.get("@lima2018")).toBe("Lima, Costa, e Reis (2018)");
  });

  it("os avisos continuam do Apud (página que falta, obra apagada), e a obra apagada sai como no Apud", () => {
    const refs: Referencia[] = [{ id: "a", tipo: "livro", autores: [{ sobrenome: "Souza", prenomes: "Eva" }], titulo: "Alfa", data: { ano: 2020 }, editora: "V", cidade: "P" }];
    const { documento } = documentoDoTexto("Texto [@a, +direta] e [@sumiu].\n\n::: referências\n", refs);
    const n = normaComEstiloDoZotero("abnt.txt", ...RBCE);
    const { citacoes } = doProcessador(documento, n.modelo, n.csl);
    expect(citacoes!.map(textoDaCitacao)).toEqual(["(Souza, 2020)", "(referência apagada)"]);
    expect(citacoes!.map((m) => m.avisos.map((a) => a.tipo))).toEqual([["direta-sem-pagina"], ["referencia-apagada"]]);
  });

  it("numa citação sobrescrita (“texto¹”), o que o Apud acrescenta fica fora do número", () => {
    const sobrescrito = estiloDoZotero("nlm-citation-sequence.csl").replace(/(<citation\b[\s\S]*?<layout\b)([^>]*)>/, '$1 vertical-align="sup" delimiter=",">');
    expect(citacaoSobrescrita(sobrescrito)).toBe(true);
    expect(citacaoSobrescrita(estiloDoZotero("nlm-citation-sequence.csl"))).toBe(false);
    const { documento } = documentoDeProva();
    const norma = normaComEstiloDoZotero("abnt.txt", "nlm-citation-sequence.csl");
    const pedido = pedidoAoEstilo(documento, norma.perfil, sobrescrito);
    const pronto = montarCitacoes(sobrescrito, pedido.itens, pedido.chamadas);
    const montadas = citacoesDoEstilo(documento, norma.perfil, sobrescrito, pronto.citacoes);
    const { escritas } = documentoDeProva();
    const por = (e: string) => montadas[escritas.indexOf(e)].pedacos;
    expect(por("[@silva2019, p. 47, +grifo]")).toEqual([{ texto: "1", sobrescrito: true }, { texto: " (grifo nosso)" }]);
    expect(por("[Freud, 1915 apud @costa2021, p. 12]")).toEqual([{ texto: "Freud, 1915 " }, { texto: "apud", italico: true }, { texto: " " }, { texto: "8", sobrescrito: true }]);
    expect(por("@lima2018")).toEqual([{ texto: "Lima, Costa e Reis" }, { texto: "2", sobrescrito: true }]);
  });
});

describe("o PDF usa a citação do processador", () => {
  it("o conversor pede as citações prontas num estilo importado, e as escreve com as marcas", () => {
    const { documento } = documentoDeProva();
    const n = normaComEstiloDoZotero("abnt.txt", ...CARDIOLOGIA);
    expect(() => documentoParaTypst(documento, n.modelo, { listas: doProcessador(documento, n.modelo, n.csl).listas })).toThrow(/faltam as citações prontas do estilo importado/);
    const typst = documentoParaTypstComLista(documento, n.modelo, { csl: n.csl });
    expect(typst).toContain("#metadata(\"apud-obra\")\\(1\\)");
    // Sem citações no texto, não é preciso nada.
    expect(() => documentoParaTypst(documentoVazio(), n.modelo)).not.toThrow();
  });

  it("nos estilos do Apud, nada muda: o motor do Apud monta as citações", () => {
    const { documento } = documentoDeProva();
    const n = carregarNorma("abnt.txt");
    expect(doProcessador(documento, n.modelo, n.csl).citacoes).toBeUndefined();
  });
});
