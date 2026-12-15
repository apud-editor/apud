// Etapa 3h: a página. A ficha catalográfica (a página reservada logo depois da
// folha de rosto, com a ficha da biblioteca, se houver), o cabeçalho com o
// título curto (APA profissional), a página de título da APA em faixas e a
// nota do autor.

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { carregarNorma, imagemDoDisco, mapearImagens, PASTA_TESTES } from "../../scripts/prova-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { cabecalhoComTituloCurto, LIMITE_DO_TITULO_CURTO, tituloCurtoDoTrabalho } from "../forma/abertura";
import { camposDaFolha, elementoDaPeca, faixasDoModelo, linhasDoDado, textoDaPeca } from "../forma/pecas";
import { CAMPOS_DAS_PECAS, documentoVazio, type BlocoDaAbertura, type DadosDoTrabalho, type Imagem } from "../documento/modelo";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });

const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;

function codigo(doc: DocumentoDeAntes, arquivo = "abnt.txt", ajustes: Record<string, string> = {}): string {
  const n = carregarNorma(arquivo, ajustes);
  return documentoParaTypst(naListaDoTrabalho(doc, n.modelo), n.modelo, { csl: n.csl });
}

/** Onde o texto começa: o número da página (a contagem) e a folha (física). */
function inicioDoTexto(typst: string, doc: DocumentoDeAntes): { contagem: number; folha: number } {
  mapearImagens(compilador, naListaDoTrabalho(doc, abnt));
  const marcado = typst.replace(
    `#metadata("texto") <apud-texto>`,
    `#metadata("texto") <apud-texto>\n#context [#metadata((contagem: counter(page).get().first(), folha: here().page())) <inicio>]`,
  );
  return compilador.query({ mainFileContent: marcado }, { selector: "<inicio>" })[0].value as { contagem: number; folha: number };
}

/** Confere que o Typst monta o PDF. */
function compila(typst: string, doc: DocumentoDeAntes): void {
  mapearImagens(compilador, naListaDoTrabalho(doc, abnt));
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não compilou");
  }
}

const dados: DadosDoTrabalho = {
  ...documentoVazio().dados,
  tipo: "tcc",
  titulo: "Escuta no CAPS",
  subtitulo: "um relato",
  autores: ["Ana Souza", "Bruno Lima"],
  orientador: "Profa. Marta",
  instituicao: "Universidade do Vale do Itajaí",
  curso: "Psicologia",
  cidade: "Itajaí",
  ano: 2026,
  disciplina: "Psicopatologia",
  dataDeEntrega: { ano: 2026, mes: 11, dia: 30 },
};
const texto = [{ tipo: "paragrafo" as const, trechos: [{ texto: "Texto." }] }];
const doc = (blocos: BlocoDaAbertura[], extra: Partial<DocumentoDeAntes> = {}, d: Partial<DadosDoTrabalho> = {}): DocumentoDeAntes => ({
  ...documentoVazio(),
  dados: { ...dados, ...d },
  abertura: { blocos, guardados: [], semIdentificacao: false },
  blocos: texto,
  ...extra,
});

const logo = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "logo-universidade.png"), "ficha.png");

describe("a ficha catalográfica (NBR 14724)", () => {
  it("sai logo depois da folha de rosto, numa página que não conta: o texto começa na mesma contagem de antes", () => {
    const sem = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }]);
    const com = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica" }]);
    const antes = inicioDoTexto(codigo(sem), sem);
    const depois = inicioDoTexto(codigo(com), com);
    // Uma folha a mais no PDF, e a mesma contagem: a folha de rosto é a 1 e a ficha não conta.
    expect(depois.folha).toBe(antes.folha + 1);
    expect(depois.contagem).toBe(antes.contagem);
    expect(codigo(com)).toContain("#counter(page).update(n => n - 1)");
  });

  it("a página da ficha que não conta também não mostra número, quando o número aparece desde a primeira página contada (3k-2)", () => {
    const com = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica" }]);
    // Na ABNT padrão o número só aparece no texto: o código fica como antes.
    expect(codigo(com)).not.toContain("apud-sem-numero");
    const desde = codigo(com, "abnt.txt", { "Página › Número da página › mostrar desde": "primeira página contada" });
    expect(desde).toContain("if query(<apud-sem-numero>).all(x => x.location().page() != here().page())");
    // A marca cai na folha da ficha (a terceira folha: capa, folha de rosto, ficha).
    mapearImagens(compilador, naListaDoTrabalho(com, abnt));
    const sonda = `${desde}\n#context [#metadata(query(<apud-sem-numero>).map(x => x.location().page())) <paginas>]`;
    expect(compilador.query({ mainFileContent: sonda }, { selector: "<paginas>" })[0].value).toEqual([3]);
    compila(desde, com);
    // Contada, a ficha mostra o número dela.
    expect(codigo(com, "abnt.txt", { "Página › Número da página › mostrar desde": "primeira página contada", "Abertura › Ficha catalográfica › contada": "sim" })).not.toContain("apud-sem-numero");
  });

  it("com “contada: sim” (ajustável), a página da ficha conta", () => {
    const com = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica" }]);
    const conta = codigo(com, "abnt.txt", { "Abertura › Ficha catalográfica › contada": "sim" });
    expect(conta).not.toContain("#counter(page).update(n => n - 1)");
    expect(inicioDoTexto(conta, com).contagem).toBe(inicioDoTexto(codigo(com), com).contagem + 1);
  });

  it("em frente e verso, a ficha (no verso da folha de rosto) conta: cada página da frente tem número ímpar até o fim (3n-1a)", () => {
    const capitulos = Array.from({ length: 3 }, (_, k) => [
      { tipo: "titulo" as const, nivel: 1 as const, trechos: [{ texto: `Capítulo ${k + 1}` }] },
      { tipo: "paragrafo" as const, trechos: [{ texto: "Texto do capítulo. ".repeat(40) }] },
    ]).flat();
    const d = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica" }, { tipo: "sumario" }], { blocos: capitulos });
    const typst = codigo(d, "abnt.txt", { "Página › impressão": "frente e verso" });
    expect(typst).not.toContain("n => n - 1");
    mapearImagens(compilador, d);
    // O número que o primeiro plano da página mostra, ao lado da folha do papel.
    const sonda = typst.replace("foreground: context {", "foreground: context { [#metadata((folha: here().page(), conta: counter(page).get().first())) <pg>];");
    const paginas = compilador.query({ mainFileContent: sonda }, { selector: "<pg>", field: "value" }) as Array<{ folha: number; conta: number }>;
    // A folha de rosto é a 1 (folha 3, depois da capa e do verso dela) e a ficha, a 2.
    expect(paginas.find((p) => p.folha === 3)?.conta).toBe(1);
    expect(paginas.find((p) => p.folha === 4)?.conta).toBe(2);
    for (const p of paginas.filter((p) => p.folha >= 3)) expect(p.conta % 2, `folha ${p.folha}, número ${p.conta}`).toBe(p.folha % 2);
    // Só de frente, nada muda: a ficha continua fora da contagem.
    expect(codigo(d)).toContain("#counter(page).update(n => n - 1)");
  });

  it("sem a ficha da biblioteca, a página fica em branco; com ela, a ficha sai no pé da página, com 12,5 cm", () => {
    const vazia = codigo(doc([{ tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica" }]));
    expect(vazia).toContain("#block(width: 100%, height: 100%, {\n  []\n})");
    const d = doc([{ tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica", imagem: logo.id }], { imagens: [logo] });
    const c = codigo(d);
    expect(c).toMatch(/align\(bottom \+ center, image\("[^"]+", width: 12\.5cm\)\)/);
    compila(c, d);
    // A posição e a largura são ajustáveis.
    expect(codigo(d, "abnt.txt", { "Abertura › Ficha catalográfica › posição na página": "no meio da página", "Abertura › Ficha catalográfica › largura": "10 cm" })).toMatch(
      /align\(horizon \+ center, image\("[^"]+", width: 10cm\)\)/,
    );
  });

  it("uma ficha que já vem numa página A4 inteira ocupa a página toda, por cima das margens", () => {
    const pagina: Imagem = { ...logo, id: "pagina-a4", largura: 2100, altura: 2970 };
    const d = doc([{ tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica", imagem: pagina.id }], { imagens: [pagina] });
    const c = codigo(d);
    expect(c).toMatch(/place\(top \+ left, dx: -3cm, dy: -3cm, image\("[^"]+", width: 21cm, height: 29\.7cm, fit: "contain"\)\)/);
    compila(c, d);
  });

  it("a ficha de página inteira segue o papel do modelo e, em frente e verso, a margem do verso (3n-1a)", () => {
    const pagina: Imagem = { ...logo, id: "pagina-a4", largura: 2100, altura: 2970 };
    const d = doc([{ tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica", imagem: pagina.id }], { imagens: [pagina] });
    // Antes, a página era sempre 21 × 29,7 cm, e a margem, a esquerda, mesmo no verso.
    const carta = codigo(d, "abnt.txt", { "Página › papel": "Carta" });
    expect(carta).toMatch(/image\("[^"]+", width: 21\.59cm, height: 27\.94cm, fit: "contain"\)/);
    const fv = codigo(d, "abnt.txt", { "Página › impressão": "frente e verso" });
    // No verso (página par), a margem de dentro, a de 3 cm, fica à direita: a imagem recua só a de fora, 2 cm.
    expect(fv).toMatch(/context \{ if calc\.odd\(here\(\)\.page\(\)\) \{ place\(top \+ left, dx: -3cm, [^}]+\} else \{ place\(top \+ left, dx: -2cm, /);
    compila(fv, d);
  });

  it("a ficha da biblioteca pode ser um PDF (o Typst põe a primeira página dele)", () => {
    const pdf: Imagem = { id: "ficha-pdf", formato: "pdf", dados: Buffer.from(gerarPdfDeUmaPagina()).toString("base64"), nome: "ficha.pdf" };
    const d = doc([{ tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica", imagem: pdf.id }], { imagens: [pdf] });
    const c = codigo(d);
    expect(c).toMatch(/image\("[^"]+\.pdf", width: 12\.5cm\)/);
    compila(c, d);
  });

  it("ficha cuja imagem sumiu do arquivo sai como um quadro com o aviso; na APA, a ficha que está na Abertura sai também (paridade)", () => {
    expect(codigo(doc([{ tipo: "folhaDeRosto" }, { tipo: "fichaCatalografica", imagem: "sumiu" }]))).toContain("Ficha não encontrada no arquivo");
    // A APA não pede ficha, mas a página reservada sai, e não conta (o "não contada" vem do modelo Em branco).
    expect(codigo(doc([{ tipo: "paginaDeTitulo" }, { tipo: "fichaCatalografica" }]), "apa.txt")).toContain("n => n - 1");
  });
});

/** Um PDF de uma página, feito pelo próprio Typst. */
function gerarPdfDeUmaPagina(): Uint8Array {
  const r = compilador.compile({ mainFileContent: `#set page(width: 12.5cm, height: 7.5cm)\nFicha da biblioteca` });
  return compilador.pdf(r.result!);
}

describe("o título curto no cabeçalho (APA 7, 2.18)", () => {
  it("é o que a pessoa escreveu; sem ele, o título (sem o subtítulo), se couber em 50 letras e espaços", () => {
    expect(tituloCurtoDoTrabalho({ ...dados, tituloCurto: "  Escuta   na rede " })).toEqual({ texto: "Escuta na rede", doTitulo: false });
    expect(tituloCurtoDoTrabalho(dados)).toEqual({ texto: "Escuta no CAPS", doTitulo: true });
    const longo = "x".repeat(LIMITE_DO_TITULO_CURTO + 1);
    expect(tituloCurtoDoTrabalho({ ...dados, titulo: longo })).toMatchObject({ texto: "", doTitulo: true, aviso: expect.stringContaining("escreva um título curto") });
    expect(tituloCurtoDoTrabalho({ ...dados, tituloCurto: longo })).toMatchObject({ texto: longo, aviso: expect.stringContaining("51 letras") });
    expect(tituloCurtoDoTrabalho({ ...dados, titulo: "" })).toEqual({ texto: "", doTitulo: true });
  });

  it("na APA, só no modo profissional (artigo); “sempre” vale também no modo estudante; a ABNT não tem", () => {
    expect(cabecalhoComTituloCurto(apa, { ...dados, tipo: "artigo" })).toBe(true);
    expect(cabecalhoComTituloCurto(apa, dados)).toBe(false);
    expect(cabecalhoComTituloCurto(abnt, { ...dados, tipo: "artigo" })).toBe(false);
    const artigo = doc([{ tipo: "paginaDeTitulo" }], {}, { tipo: "artigo" });
    const c = codigo(artigo, "apa.txt");
    expect(c).toContain("place(top + left, dx: 2.54cm, dy: 1.27cm, text(size: 12pt, top-edge: \"cap-height\", bottom-edge: \"baseline\")[#upper[Escuta no CAPS]])");
    compila(c, artigo);
    expect(codigo(doc([{ tipo: "paginaDeTitulo" }]), "apa.txt")).not.toContain("#upper[Escuta no CAPS]");
    expect(codigo(doc([{ tipo: "paginaDeTitulo" }]), "apa.txt", { "Página › Cabeçalho › título curto": "sempre" })).toContain("#upper[Escuta no CAPS]");
    expect(codigo(doc([{ tipo: "capa" }], {}, { tipo: "artigo" }))).not.toContain("#upper[Escuta no CAPS]");
  });

  it("título longo sem título curto: o cabeçalho sai só com o número", () => {
    const c = codigo(doc([{ tipo: "paginaDeTitulo" }], {}, { tipo: "artigo", titulo: "Um título que passa bastante das cinquenta letras e espaços" }), "apa.txt");
    expect(c).not.toContain("place(top + left");
    expect(c).toContain("foreground: context place(top + right");
  });
});

describe("a página de título da APA em faixas", () => {
  it("o modelo dá as peças de cada modo: estudante no Topo; no profissional, a nota do autor no Pé", () => {
    const estudante = faixasDoModelo(apa, "paginaDeTitulo", dados);
    expect(estudante.topo.map((p) => p.tipo === "dado" && p.campo)).toEqual(["titulo", "subtitulo", "autores", "afiliacao", "disciplina", "orientador", "dataDeEntrega"]);
    expect([estudante.meio, estudante.pe]).toEqual([[], []]);
    const profissional = faixasDoModelo(apa, "paginaDeTitulo", { ...dados, tipo: "artigo" });
    expect(profissional.topo.map((p) => p.tipo === "dado" && p.campo)).toEqual(["titulo", "subtitulo", "autores", "afiliacao"]);
    expect(profissional.pe).toEqual([{ tipo: "dado", campo: "notaDoAutor" }]);
  });

  it("as peças da página de título têm a forma delas (a APA não afasta o autor) e os dados saem como a APA pede", () => {
    expect(elementoDaPeca({ tipo: "dado", campo: "autores" }, "paginaDeTitulo")).toBe("abertura.paginaDeTitulo.pecas.autor");
    expect(elementoDaPeca({ tipo: "dado", campo: "autores" })).toBe("abertura.pecas.autor");
    expect(linhasDoDado("autores", dados, apa, "paginaDeTitulo")).toEqual(["Ana Souza e Bruno Lima"]);
    expect(linhasDoDado("autores", dados, apa)).toEqual(["Ana Souza", "Bruno Lima"]);
    expect(linhasDoDado("orientador", dados, apa, "paginaDeTitulo")).toEqual(["Profa. Marta"]);
    expect(linhasDoDado("afiliacao", dados, apa, "paginaDeTitulo")).toEqual(["Psicologia, Universidade do Vale do Itajaí"]);
    expect(linhasDoDado("dataDeEntrega", dados, apa, "paginaDeTitulo")).toEqual(["30 de novembro de 2026"]);
    // Paridade: as três folhas oferecem todas as peças (a nota do autor também na capa; a cidade também na página de título).
    for (const folha of ["capa", "folhaDeRosto", "paginaDeTitulo"] as const) expect(camposDaFolha(folha)).toEqual(CAMPOS_DAS_PECAS);
  });

  it("a nota do autor: o rótulo em negrito, centralizado, e os parágrafos na ordem da APA, os vazios de fora", () => {
    const nota = { contato: "Correspondência: ana@exemplo.com", orcid: "Ana Souza https://orcid.org/0000-0001", declaracoes: "  " };
    expect(linhasDoDado("notaDoAutor", { ...dados, notaDoAutor: nota }, apa, "paginaDeTitulo")).toEqual([
      "Ana Souza https://orcid.org/0000-0001",
      "Correspondência: ana@exemplo.com",
    ]);
    const artigo = doc([{ tipo: "paginaDeTitulo" }], {}, { tipo: "artigo", notaDoAutor: nota });
    const c = codigo(artigo, "apa.txt");
    expect(c).toContain("align(center)[#strong[Nota do autor]]");
    expect(c).toContain("set par(first-line-indent: (amount: 1.27cm, all: true), justify: false)");
    expect(c.indexOf("orcid\\.org")).toBeLessThan(c.indexOf("ana\\@exemplo\\.com"));
    compila(c, artigo);
    // Na versão sem identificação, a nota não sai (ela diz quem escreveu).
    expect(textoDaPeca({ tipo: "dado", campo: "notaDoAutor" }, { ...dados, notaDoAutor: nota }, apa, true, "paginaDeTitulo")).toMatchObject({ escondida: true });
    const cego = { ...artigo, abertura: { ...artigo.abertura, semIdentificacao: true } };
    expect(codigo(cego, "apa.txt")).not.toContain("Nota do autor");
  });

  it("a página arrumada pela pessoa vale no lugar das faixas do modelo: texto a mais, peça movida e “só esta”", () => {
    const arrumada = doc([
      {
        tipo: "paginaDeTitulo",
        faixas: {
          topo: [{ tipo: "dado", campo: "titulo" }, { tipo: "dado", campo: "subtitulo" }],
          meio: [{ tipo: "texto", texto: "Versão para a banca" }],
          pe: [
            { tipo: "dado", campo: "autores", excecoes: { posição: "à direita" } },
            { tipo: "dado", campo: "dataDeEntrega" },
          ],
        },
      },
    ]);
    const c = codigo(arrumada, "apa.txt");
    expect(c).toContain("Versão para a banca");
    expect(c).toContain("align(right)[Ana Souza e Bruno Lima]");
    expect(c).not.toContain("Psicologia\\, Universidade");
    compila(c, arrumada);
  });
});
