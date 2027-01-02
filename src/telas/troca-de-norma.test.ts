import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { carregarNorma } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type Bloco } from "../documento/modelo";
import { aplicarTroca, perguntaDaTroca, rotuloDeVoltar } from "./troca-de-norma";
import TrocaDeNorma from "./TrocaDeNorma";

const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const abertura = (blocos: Abertura["blocos"]): Abertura => ({ ...aberturaVazia(), blocos });
const tcc: Abertura = abertura([
  { tipo: "capa" },
  { tipo: "folhaDeRosto" },
  { tipo: "dedicatoria", paragrafos: [[{ texto: "À família." }]] },
  { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Resumo." }]], palavrasChave: [] },
  { tipo: "resumo", idioma: "en", paragrafos: [[{ texto: "Abstract." }]], palavrasChave: [] },
  { tipo: "sumario" },
]);

/** Um trabalho sem título nos Dados: a troca não oferece o título no começo do texto. */
const semTitulo = { dados: dadosVazios(), texto: [] };

describe("a pergunta ao trocar de norma (paridade entre as normas)", () => {
  it("ABNT → APA: lista o que a APA não pede e o que ela põe num trabalho novo", () => {
    const p = perguntaDaTroca(tcc, apa, "tcc", semTitulo);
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
    const p = perguntaDaTroca(abertura([{ tipo: "paginaDeTitulo" }]), abnt, "tcc", semTitulo);
    expect(p?.naoPede.map((i) => i.tipo)).toEqual(["paginaDeTitulo"]);
    expect(p?.comecaCom.map((i) => i.tipo)).toEqual(["capa", "folhaDeRosto", "sumario"]);
  });

  it("nada a perguntar: a Abertura já é a da norma nova", () => {
    expect(perguntaDaTroca(abertura([{ tipo: "paginaDeTitulo" }]), apa, "artigo", semTitulo)).toBeNull();
    expect(perguntaDaTroca(abertura([{ tipo: "paginaDeTitulo" }]), abnt, "artigo", semTitulo)).toBeNull();
  });

  it("um artigo que passa para a ABNT começa com o título e a autoria no alto do texto (R8f)", () => {
    expect(perguntaDaTroca(aberturaVazia(), abnt, "artigo", semTitulo)?.comecaCom.map((i) => i.tipo)).toEqual(["paginaDeTitulo"]);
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
    const p = perguntaDaTroca(arrumada, apa, "tcc", semTitulo)!;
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
    const html = renderToStaticMarkup(createElement(TrocaDeNorma, { pergunta: perguntaDaTroca(tcc, apa, "tcc", semTitulo)!, aoAplicar: () => {}, aoManter: () => {}, aoVoltar: () => {}, nomeDeAntes: "ABNT" }));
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

describe("R14h: o título no começo do texto, na lista do que a norma já traz", () => {
  const dados = { ...dadosVazios(), titulo: "O acolhimento", subtitulo: "um relato" };
  const comPagina = abertura([{ tipo: "paginaDeTitulo" }]);
  const par: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Texto." }] };
  const tit = (texto: string, doTrabalho?: true): Bloco => ({ tipo: "titulo", nivel: 1, ...(doTrabalho ? { doTrabalho } : {}), trechos: [{ texto }] });
  const oferece = (texto: Bloco[], modelo = apa, a = comPagina, d = dados) => !!perguntaDaTroca(a, modelo, "artigo", { dados: d, texto })?.tituloNoComeco;

  it("a APA o oferece, mesmo quando não há mais nada a perguntar; a ABNT, não", () => {
    expect(perguntaDaTroca(comPagina, apa, "artigo", { dados, texto: [par] })).toEqual({ norma: "APA", naoPede: [], comecaCom: [], tituloNoComeco: true });
    expect(oferece([par], abnt)).toBe(false);
  });

  it("não o oferece quando o texto já começa por ele, quando o bloco do programa ainda está no texto ou sem título nos Dados", () => {
    expect(oferece([tit("O acolhimento: um relato")])).toBe(false);
    expect(oferece([tit("O acolhimento")])).toBe(false);
    expect(oferece([tit("O acolhimento na escola", true), par])).toBe(false);
    expect(oferece([par], apa, comPagina, { ...dados, titulo: "" })).toBe(false);
  });

  it("não o oferece quando a página de título fica no alto do texto, nem quando é a troca que a põe", () => {
    const noAlto = carregarNorma("apa.txt", { "Abertura › Página de título › ocupa uma página própria": "não" }).modelo;
    expect(oferece([par], noAlto)).toBe(false);
    expect(oferece([par], noAlto, aberturaVazia())).toBe(false);
  });

  it("vem marcado na janela e conta como uma mudança", () => {
    const pergunta = perguntaDaTroca(comPagina, apa, "artigo", { dados, texto: [par] })!;
    const html = renderToStaticMarkup(createElement(TrocaDeNorma, { pergunta, aoAplicar: () => {}, aoManter: () => {}, aoVoltar: () => {}, nomeDeAntes: "ABNT" }));
    expect(html).toContain("A APA já traz, num trabalho novo");
    expect(html).toContain("Título no começo do texto");
    expect(html).toContain("Aplicar 1 mudança");
    // Sem folhas na pergunta, o botão do meio não fala delas.
    expect(html).toContain("Deixar como está");
    expect(html).not.toContain("Manter as folhas");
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
