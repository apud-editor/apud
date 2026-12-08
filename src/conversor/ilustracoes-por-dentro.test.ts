// 3n-2a: as ilustrações por dentro. A identificação ("Figura 1 – Título") em
// cima ou embaixo, separada na figura e na tabela, e o alinhamento dela e o da
// fonte (ideia 18). Os testes leem o PDF que o Typst monta
// (scripts/pdf-de-teste.ts): o texto e o lugar de cada pedaço.

import { describe, expect, it } from "vitest";
import { CM, lerPdf, linhaQueComeca, linhas, montar, montarNoModeloDaPessoa, textoDa, type Pdf } from "../../scripts/pdf-de-teste";
import type { Documento } from "../documento/modelo";

const FIGURA = "Figura 1";
const TABELA = "Tabela 1";

/** A página do PDF em que um texto aparece. */
const paginaCom = (pdf: Pdf, texto: string) => pdf.findIndex((p) => textoDa(p).includes(texto));

/** A linha que começa com o texto, procurada na página em que ele aparece. */
const linha = (pdf: Pdf, comeco: string) => {
  const i = paginaCom(pdf, comeco);
  expect(i).toBeGreaterThanOrEqual(0);
  return linhaQueComeca(pdf[i], comeco)!;
};

/** A primeira linha que começa com o texto, depois de uma altura, na mesma página de outra linha. */
const linhaDepois = (pdf: Pdf, perto: string, comeco: string) => {
  const p = pdf[paginaCom(pdf, perto)];
  const y = linhaQueComeca(p, perto)!.y;
  return linhas(p).find((l) => l.texto.startsWith(comeco) && l.y > y - 400);
};

/** O meio da largura do texto, na ABNT (margens de 3 cm e 2 cm na A4). */
const MEIO_DO_TEXTO = ((3 + 19) / 2) * CM;

describe("a identificação em cima ou embaixo (3n-2a, ideia 18)", () => {
  it("em cima (o valor de todos os modelos): a identificação, a imagem e a fonte, nessa ordem", async () => {
    const pdf = await lerPdf(montar("abnt.txt"));
    const ident = linha(pdf, FIGURA);
    const fonte = linhaDepois(pdf, FIGURA, "Fonte:")!;
    // A imagem fica entre as duas.
    expect(fonte.y - ident.y).toBeGreaterThan(3 * CM);
  });

  it("embaixo, na figura: a imagem, a identificação e logo depois a fonte", async () => {
    // A ABNT fixa a identificação em cima (NBR 14724:2024, 5.8): um modelo da faculdade a põe embaixo.
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["ilustracoes.figura", "lugar da identificação", "embaixo"]]));
    const ident = linha(pdf, FIGURA);
    const fonte = linhaDepois(pdf, FIGURA, "Fonte:")!;
    expect(fonte.y).toBeGreaterThan(ident.y);
    expect(fonte.y - ident.y).toBeLessThan(1.5 * CM);
    // A tabela continua com a identificação em cima: a regra é separada.
    const tabela = linha(pdf, TABELA);
    const marco = linhaDepois(pdf, TABELA, "Março")!;
    expect(marco.y).toBeGreaterThan(tabela.y);
  });

  it("embaixo, na tabela: as linhas da tabela, a identificação e a fonte; a figura continua em cima", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["ilustracoes.tabela", "lugar da identificação", "embaixo"]]));
    const tabela = linha(pdf, TABELA);
    const abril = linhaDepois(pdf, TABELA, "Abril")!;
    expect(tabela.y).toBeGreaterThan(abril.y);
    const fonte = linhaDepois(pdf, TABELA, "Fonte: Registro")!;
    expect(fonte.y).toBeGreaterThan(tabela.y);
    const ident = linha(pdf, FIGURA);
    expect(linhaDepois(pdf, FIGURA, "Fonte:")!.y - ident.y).toBeGreaterThan(3 * CM);
  });

  it("embaixo para todas (em Ilustrações), na APA: o número e o título na linha de baixo, debaixo da figura", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("apa.txt", [["ilustracoes", "lugar da identificação", "embaixo"]]));
    const numero = linha(pdf, FIGURA);
    const p = pdf[paginaCom(pdf, FIGURA)];
    const titulo = linhas(p).find((l) => l.texto.startsWith("Fluxo do acolhimento"))!;
    expect(titulo.y).toBeGreaterThan(numero.y);
    const nota = linhas(p).find((l) => l.texto.startsWith("Nota."))!;
    expect(nota.y).toBeGreaterThan(titulo.y);
  });

  it("o código muda só com a regra: em cima, a identificação vem antes da imagem", () => {
    const { typst } = montar("abnt.txt");
    expect(typst.indexOf("Fluxo do acolhimento")).toBeLessThan(typst.indexOf("#image("));
    const embaixo = montarNoModeloDaPessoa("abnt.txt", [["ilustracoes", "lugar da identificação", "embaixo"]]).typst;
    expect(embaixo.indexOf("Fluxo do acolhimento")).toBeGreaterThan(embaixo.indexOf("#image("));
  });

  it("“só esta”, mesmo na ABNT: só aquela figura fica com a identificação embaixo", async () => {
    const soEsta = (d: Documento): Documento => ({
      ...d,
      blocos: d.blocos.map((b) => (b.tipo === "figura" ? { ...b, excecoes: { "lugar da identificação": "embaixo" } } : b)),
    });
    const pdf = await lerPdf(montar("abnt.txt", {}, soEsta));
    const ident = linha(pdf, FIGURA);
    expect(linhaDepois(pdf, FIGURA, "Fonte:")!.y - ident.y).toBeLessThan(1.5 * CM);
    expect(linhaDepois(pdf, TABELA, "Março")!.y).toBeGreaterThan(linha(pdf, TABELA).y);
  });
  it("a tabela longa com a identificação embaixo: “(continua)” no alto de cada página, e a identificação uma vez só, no fim", async () => {
    const longa = (d: Documento): Documento => ({
      ...d,
      blocos: d.blocos.map((b) =>
        b.tipo === "tabela"
          ? { ...b, linhas: [b.linhas[0], ...Array.from({ length: 70 }, (_, i) => [[{ texto: `Mês ${i + 1}` }], [{ texto: String(i) }]])] }
          : b,
      ),
    });
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["ilustracoes.tabela", "lugar da identificação", "embaixo"]], longa));
    const primeira = paginaCom(pdf, "Mês 1 ");
    const ultima = paginaCom(pdf, "Mês 70");
    expect(ultima).toBeGreaterThan(primeira);
    expect(textoDa(pdf[primeira])).toContain("(continua)");
    expect(textoDa(pdf[ultima])).toContain("(conclusão)");
    expect(pdf.filter((p) => textoDa(p).includes("Tabela 1 – Atendimentos")).length).toBe(1);
    expect(paginaCom(pdf, "Tabela 1 – Atendimentos")).toBe(ultima);
  });
});

describe("o alinhamento da identificação e o da fonte (3n-2a, ideia 18)", () => {
  it("à esquerda (o valor de todos os modelos): a identificação e a fonte começam juntas", async () => {
    const pdf = await lerPdf(montar("abnt.txt"));
    const ident = linha(pdf, FIGURA);
    const fonte = linhaDepois(pdf, FIGURA, "Fonte:")!;
    expect(fonte.x).toBeCloseTo(ident.x, 0);
  });

  it("centralizada, a identificação fica no meio; a fonte continua à esquerda", async () => {
    const pdf = await lerPdf(montar("abnt.txt", { "Ilustrações › alinhamento da identificação": "centralizado" }));
    const ident = linha(pdf, FIGURA);
    const fonte = linhaDepois(pdf, FIGURA, "Fonte:")!;
    expect(Math.abs((ident.x + ident.fim) / 2 - MEIO_DO_TEXTO)).toBeLessThan(0.3 * CM);
    expect(fonte.x).toBeLessThan(ident.x - 0.5 * CM);
  });

  it("a fonte à direita: termina na margem direita da ilustração, à direita da identificação", async () => {
    const pdf = await lerPdf(montar("abnt.txt", { "Ilustrações › Tabela › alinhamento da fonte": "à direita" }));
    const fonte = linhaDepois(pdf, TABELA, "Fonte: Registro")!;
    const ident = linha(pdf, TABELA);
    expect(fonte.x).toBeGreaterThan(ident.x + 0.5 * CM);
    // A figura continua com a fonte à esquerda.
    expect(linhaDepois(pdf, FIGURA, "Fonte:")!.x).toBeCloseTo(linha(pdf, FIGURA).x, 0);
  });
});

/** O documento de prova com três figuras a mais, cada uma com a espécie que o modelo ABNT lista (3n-2a). */
const comEspecies =
  (listas: (string | undefined)[]) =>
  (d: Documento): Documento => {
    const figura = d.blocos.find((b) => b.tipo === "figura")!;
    const outra = (especie: string, titulo: string) => ({ ...figura, id: undefined, especie, titulo: [{ texto: titulo }] });
    const i = d.blocos.indexOf(figura) + 1;
    const blocos = [...d.blocos.slice(0, i), outra("Fotografia", "Fachada do serviço"), outra("Mapa", "Território atendido"), outra("Fotografia", "Sala de espera"), ...d.blocos.slice(i)];
    const semListas = d.abertura.blocos.filter((b) => b.tipo !== "listaDeIlustracoes");
    const sumario = semListas.findIndex((b) => b.tipo === "listaDeTabelas" || b.tipo === "sumario");
    const novas = listas.map((especie) => (especie ? { tipo: "listaDeIlustracoes" as const, especie } : { tipo: "listaDeIlustracoes" as const }));
    return { ...d, blocos, abertura: { ...d.abertura, blocos: [...semListas.slice(0, sumario), ...novas, ...semListas.slice(sumario)] } };
  };

describe("as espécies vindas do modelo (3n-2a, ideia 19)", () => {
  it("ABNT: cada espécie tem a sua contagem (Fotografia 1, Fotografia 2, Mapa 1), e a figura sem espécie continua Figura 1", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comEspecies([])));
    const texto = pdf.map(textoDa).join(" ");
    expect(texto).toContain("Figura 1 – Fluxo do acolhimento");
    expect(texto).toContain("Fotografia 1 – Fachada do serviço");
    expect(texto).toContain("Mapa 1 – Território atendido");
    expect(texto).toContain("Fotografia 2 – Sala de espera");
  });

  it("APA, que lista só Figura: a espécie que o modelo não tem conta como Figura", async () => {
    const pdf = await lerPdf(montar("apa.txt", {}, comEspecies([])));
    const texto = pdf.map(textoDa).join(" ");
    expect(texto).toContain("Figura 4");
    expect(texto).not.toContain("Fotografia 1");
  });
});

describe("uma lista para cada espécie (3n-2a, ideia 19; decisão 38, item 5)", () => {
  it("a lista de uma espécie traz só aquela espécie, com o título dela; a lista de todas continua com todas", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comEspecies([undefined, "Fotografia", "Mapa"])));
    const pagina = (titulo: string) => textoDa(pdf[paginaCom(pdf, titulo)]);
    const todas = pagina("LISTA DE ILUSTRAÇÕES");
    expect(todas).toContain("Figura 1");
    expect(todas).toContain("Mapa 1");
    const fotografias = pagina("LISTA DE FOTOGRAFIAS");
    expect(fotografias).toContain("Fotografia 1 – Fachada do serviço");
    expect(fotografias).toContain("Fotografia 2 – Sala de espera");
    expect(fotografias).not.toContain("Mapa 1");
    expect(fotografias).not.toContain("Figura 1");
    expect(pagina("LISTA DE MAPAS")).toContain("Mapa 1 – Território atendido");
  });

  it("a lista de uma espécie que o texto não tem não sai, como a lista vazia de hoje", () => {
    const { typst } = montar("abnt.txt", {}, comEspecies(["Gráfico", "Mapa"]));
    expect(typst).not.toContain("LISTA DE GRÁFICOS");
    expect(typst).toContain("LISTA DE MAPAS");
  });
});
