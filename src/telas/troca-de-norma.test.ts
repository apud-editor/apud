import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { carregarNorma } from "../../scripts/prova-lib";
import { aberturaVazia, type Abertura } from "../documento/modelo";
import { aplicarTroca, perguntaDaTroca, rotuloDeVoltar } from "./troca-de-norma";
import TrocaDeNorma from "./TrocaDeNorma";

const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const abertura = (blocos: Abertura["blocos"]): Abertura => ({ ...aberturaVazia(), blocos });
const tcc: Abertura = abertura([
  { tipo: "capa" },
  { tipo: "folhaDeRosto" },
  { tipo: "dedicatoria", paragrafos: [[{ texto: "À família." }]] },
  { tipo: "resumo", idioma: "pt-BR", trechos: [{ texto: "Resumo." }], palavrasChave: [] },
  { tipo: "resumo", idioma: "en", trechos: [{ texto: "Abstract." }], palavrasChave: [] },
  { tipo: "sumario" },
]);

describe("a pergunta ao trocar de norma (paridade entre as normas)", () => {
  it("ABNT → APA: lista o que a APA não pede e o que ela põe num trabalho novo", () => {
    const p = perguntaDaTroca(tcc, apa, "tcc");
    expect(p).toEqual({
      norma: "APA",
      naoPede: [
        { tipo: "capa", rotulo: "Capa" },
        { tipo: "folhaDeRosto", rotulo: "Folha de rosto" },
        { tipo: "dedicatoria", rotulo: "Dedicatória" },
        { tipo: "sumario", rotulo: "Sumário" },
      ],
      comecaCom: [{ tipo: "paginaDeTitulo", rotulo: "Página de título" }],
    });
  });

  it("APA → ABNT: a página de título não é pedida; a capa, a folha de rosto e o sumário do TCC entram de início", () => {
    const p = perguntaDaTroca(abertura([{ tipo: "paginaDeTitulo" }]), abnt, "tcc");
    expect(p?.naoPede.map((i) => i.tipo)).toEqual(["paginaDeTitulo"]);
    expect(p?.comecaCom.map((i) => i.tipo)).toEqual(["capa", "folhaDeRosto", "sumario"]);
  });

  it("nada a perguntar: a Abertura já é a da norma nova", () => {
    expect(perguntaDaTroca(abertura([{ tipo: "paginaDeTitulo" }]), apa, "artigo")).toBeNull();
    expect(perguntaDaTroca(abertura([{ tipo: "paginaDeTitulo" }]), abnt, "artigo")).toBeNull();
  });

  it("um artigo que passa para a ABNT começa com o título e a autoria no alto do texto (R8f)", () => {
    expect(perguntaDaTroca(aberturaVazia(), abnt, "artigo")?.comecaCom.map((i) => i.tipo)).toEqual(["paginaDeTitulo"]);
  });

  it("aplicar tira o que foi escolhido (o texto fica guardado) e põe o resto; voltar à norma de antes traz o texto de volta", () => {
    const depois = aplicarTroca(tcc, ["capa", "folhaDeRosto", "dedicatoria", "sumario"], ["paginaDeTitulo"]);
    expect(depois.blocos.map((b) => b.tipo)).toEqual(["paginaDeTitulo", "resumo", "resumo"]);
    expect(depois.guardados.some((g) => g.tipo === "dedicatoria")).toBe(true);
    const deVolta = aplicarTroca(depois, ["paginaDeTitulo"], ["capa", "folhaDeRosto", "dedicatoria", "sumario"]);
    const dedicatoria = deVolta.blocos.find((b) => b.tipo === "dedicatoria");
    expect(dedicatoria && "paragrafos" in dedicatoria ? dedicatoria.paragrafos : null).toEqual([[{ texto: "À família." }]]);
  });

  it("a capa arrumada (com a logo) e a ficha posta avisam o que se perde e começam desmarcadas", () => {
    const arrumada: Abertura = abertura([
      { tipo: "capa", faixas: { topo: [{ tipo: "logo", imagem: "logo" }], meio: [], pe: [] } },
      { tipo: "folhaDeRosto" },
      { tipo: "fichaCatalografica", imagem: "ficha" },
    ]);
    const p = perguntaDaTroca(arrumada, apa, "tcc")!;
    expect(p.naoPede.find((i) => i.tipo === "capa")?.perde).toContain("arrumação desta folha");
    expect(p.naoPede.find((i) => i.tipo === "fichaCatalografica")?.perde).toContain("ficha da biblioteca");
    expect(p.naoPede.find((i) => i.tipo === "folhaDeRosto")?.perde).toBeUndefined();
    const html = renderToStaticMarkup(createElement(TrocaDeNorma, { pergunta: p, aoAplicar: () => {}, aoManter: () => {}, aoVoltar: () => {}, nomeDeAntes: "ABNT" }));
    // Só a folha de rosto e a página de título vêm marcadas.
    expect(html.match(/role="checkbox" aria-checked="true"/g)).toHaveLength(2);
    // Os que perdem algo ficam num grupo à parte, com um selo curto (a frase inteira vai na dica do mouse).
    expect(html).toContain("Ficam, para não perder o que você arrumou");
    expect(html).toContain("perde o arranjo da folha");
    expect(html).toContain("perde a ficha posta");
    // Duas marcadas: o botão diz quantas mudanças aplica.
    expect(html).toContain("Aplicar 2 mudanças");
  });

  it("“Manter as folhas” não muda a abertura (aplicar sem escolhas devolve a mesma Abertura)", () => {
    expect(aplicarTroca(tcc, [], [])).toBe(tcc);
  });

  it("a janela: as duas listas marcadas, Voltar, Manter as folhas e Aplicar", () => {
    const html = renderToStaticMarkup(createElement(TrocaDeNorma, { pergunta: perguntaDaTroca(tcc, apa, "tcc")!, aoAplicar: () => {}, aoManter: () => {}, aoVoltar: () => {}, nomeDeAntes: "ABNT" }));
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("O trabalho agora segue a APA");
    expect(html).toMatch(/A APA não pede estes \d+ elementos/);
    expect(html).not.toContain("Ficam, para não perder");
    expect(html).toContain("A APA já traz, num trabalho novo");
    expect(html.match(/role="checkbox" aria-checked="true"/g)).toHaveLength(5);
    expect(html.indexOf("Voltar à ABNT")).toBeGreaterThan(-1);
    expect(html.indexOf("Voltar à ABNT")).toBeLessThan(html.indexOf("Manter as folhas"));
    expect(html.indexOf("Manter as folhas")).toBeLessThan(html.indexOf("Aplicar"));
    expect(html).toContain("Aplicar");
  });
});

describe("R14b: o botão que desfaz a troca", () => {
  it("diz o modelo de antes, com o artigo certo, e corta um nome comprido", () => {
    expect(rotuloDeVoltar("ABNT")).toBe("Voltar à ABNT");
    expect(rotuloDeVoltar("APA")).toBe("Voltar à APA");
    expect(rotuloDeVoltar("Revista X")).toBe("Voltar a “Revista X”");
    expect(rotuloDeVoltar("Revista Brasileira de Psicologia e Saúde Coletiva")).toBe("Voltar a “Revista Brasileira de Ps…”");
  });
});
