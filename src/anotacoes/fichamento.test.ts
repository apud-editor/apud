// "Criar fichamento…" (R15f): o que cada seção recebe, em ABNT e em APA, e num tipo sem as seções dele.

import { describe, expect, it } from "vitest";
import { escreverConferido, lerArquivoSemDerrubar } from "../arquivos/formato";
import type { Biblioteca } from "../biblioteca/biblioteca";
import { textoDe } from "../documento/lista";
import { ehTexto, type Bloco, type TipoDeTrabalho, type Trecho } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { trabalhoNovo } from "../telas/trabalho";
import { cadastrar, computador } from "./dois-computadores";
import { strFromU8, unzipSync } from "fflate";
import { lerPdf, textoDa } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoParaWordComLista } from "../word/com-lista";
import { comAsAnotacoes } from "./fichamento";
import type { BlocoDaAnotacao, PaginaDeAnotacoes } from "./modelo";

const LONGO = "O corpo que anda pela cidade aprende com ela o que nenhuma escola ensina, e essa aprendizagem se faz devagar, de rua em rua, de encontro em encontro, até que a cidade inteira caiba no gesto de quem a percorre todos os dias sem saber que a estuda, e que um dia a conta para alguém que nunca esteve ali.";

async function fazer(blocos: Array<Record<string, unknown>>, { tipo = "fichamento" as TipoDeTrabalho, modelo = "ABNT" as "ABNT" | "APA" } = {}) {
  const c = await computador();
  const obra = cadastrar(c, "Ética");
  const outra = cadastrar(c, "Vigiar e punir");
  const b = c.biblioteca.atual() as Biblioteca;
  const pagina = { codigo: "p", dono: { tipo: "obra", obra }, criadaEm: "", mudadaEm: "", blocos: blocos.map((x, i) => ({ codigo: `a${i}`, ...(x.deOutra ? { obra: outra } : {}), ...x, deOutra: undefined })) as unknown as BlocoDaAnotacao[] } as PaginaDeAnotacoes;
  const novo = trabalhoNovo({ dados: { tipo, idioma: "pt-BR", titulo: "Fichamento: Ética", autores: ["Ana"], ano: 2026 }, resumo: null }, modeloEmbutido(modelo));
  const antes = JSON.stringify(pagina);
  const trabalho = comAsAnotacoes(novo, obra.codigo, pagina, b);
  expect(JSON.stringify(pagina)).toBe(antes);
  // O arquivo se grava e abre igual.
  const lido = lerArquivoSemDerrubar(escreverConferido(trabalho));
  if (!lido.ok) throw new Error(lido.erro);
  expect(lido.trabalho.documento.blocos).toEqual(trabalho.documento.blocos);
  return { trabalho, texto: textoDe(trabalho.documento) };
}
const dizer = (t: Trecho[]) => t.map((x) => (ehTexto(x) ? x.texto : "citacao" in x ? `[${x.citacao.tipo} ${"obras" in x.citacao ? (x.citacao.obras[0].localizador as { valor?: string })?.valor : (x.citacao as { original?: string }).original}]` : "?")).join("");
const emLinhas = (b: Bloco[]) =>
  b.map((x) =>
    x.tipo === "titulo" ? `${"#".repeat(x.nivel)} ${dizer(x.trechos)}` : x.tipo === "paragrafo" ? dizer(x.trechos) : x.tipo === "citacaoLonga" ? `> ${x.paragrafos.map(dizer).join(" / ")}` : x.tipo === "lista" ? `${x.sequencia ? "1." : "-"} ${x.itens.map((i) => dizer(i.trechos)).join(" | ")}` : x.tipo,
  );

const texto = (t: string) => [{ texto: t }];
const PAGINA = [
  { tipo: "titulo", texto: texto("Capítulo 1") },
  { tipo: "citacao", trecho: texto("A rua ensina."), localizador: { tipo: "pagina", valor: "32" }, comentario: texto("ver com o Certeau\noutra linha") },
  { tipo: "texto", texto: [{ texto: "Ideia " }, { texto: "solta", marcas: ["negrito", "riscado"], marcaTexto: "mel" }] },
  { tipo: "item", texto: texto("um") },
  { tipo: "item", texto: texto("dois") },
  { tipo: "item-numerado", texto: texto("primeiro") },
  { tipo: "divisoria" },
  { tipo: "tarefa", feita: false, texto: texto("devolver o livro") },
  { tipo: "subtitulo", texto: texto("Parte") },
  { tipo: "citacao", trecho: texto(LONGO), comentario: texto("lindo") },
  { tipo: "citacao", trecho: texto("De outro"), original: "Freud, 1915", localizador: { tipo: "pagina", valor: "4-5" }, comentario: texto("rever") },
  { tipo: "citacao", deOutra: true, trecho: texto("Panóptico"), localizador: { tipo: "outro", rotulo: "cap.", valor: "3" }, comentario: texto("aqui também") },
  { tipo: "citacao", trecho: [], comentario: texto("sem trecho") },
  { tipo: "texto", texto: texto("  ") },
];
const COMENTARIOS = [
  "## Capítulo 1",
  "Sobre a p. 32: ver com o Certeau",
  "outra linha",
  "Ideia solta",
  "- um | dois",
  "1. primeiro",
  "### Parte",
  "Sobre “O corpo que anda pela cidade…”: lindo",
  "Sobre as p. 4-5: rever",
  "Sobre o cap. 3, de Silva, A. (2019): aqui também",
  "sem trecho",
];
const CITACOES = ["“A rua ensina” [parenteses 32].", `> ${LONGO} [parenteses undefined]`, "“De outro” [apud Freud, 1915].", "“Panóptico” [parenteses 3]."];

describe("criar fichamento", () => {
  it("cada coisa na seção dela; “Ideia central” e “Resumo” ficam vazias", async () => {
    const { trabalho, texto } = await fazer(PAGINA);
    expect(emLinhas(texto)).toEqual(["# Referência da obra", "referenciaDaObra", "# Ideia central", "", "# Resumo", "", "# Citações para guardar", ...CITACOES, "# Comentários", ...COMENTARIOS]);
    expect(trabalho.documento.referencias.map((r) => r.titulo)).toEqual(["Ética", "Vigiar e punir"]);
    // O destaque da pessoa que um trabalho tem vai junto; o riscado e o marca-texto ficam.
    expect(JSON.stringify(texto)).toContain('{"texto":"solta","marcas":["negrito"]}');
    // As duas ligadas à Biblioteca, como as que se adicionam de lá.
    expect(trabalho.documento.referencias.every((r) => r.biblioteca?.codigo)).toBe(true);
  });

  it("em APA, o texto começa pelo título, e as seções vêm depois", async () => {
    const { texto } = await fazer(PAGINA, { modelo: "APA" });
    expect(emLinhas(texto).slice(0, 3)).toEqual(["# Fichamento: Ética", "# Referência da obra", "referenciaDaObra"]);
    expect(emLinhas(texto).slice(-COMENTARIOS.length - 1)).toEqual(["# Comentários", ...COMENTARIOS]);
  });

  it("num tipo sem essas seções, elas entram no fim, com esses nomes, antes da lista de referências", async () => {
    const { texto } = await fazer(PAGINA, { tipo: "tcc" });
    const linhas = emLinhas(texto);
    const de = linhas.indexOf("# Referência da obra");
    expect(linhas[de - 2]).toBe("# Considerações finais");
    expect(linhas.slice(de)).toEqual(["# Referência da obra", "referenciaDaObra", "# Citações para guardar", ...CITACOES, "# Comentários", ...COMENTARIOS, "referencias", ""]);
    expect(emLinhas((await fazer(PAGINA, { tipo: "semTipo" })).texto)[0]).toBe("# Referência da obra");
  });

  it("sai certo no PDF e no Word, com as citações na norma", async () => {
    const { trabalho } = await fazer(PAGINA);
    const { documento, modelo } = trabalho;
    const { csl } = carregarNorma("abnt.txt", {});
    const pdf = (await lerPdf({ doc: documento, modelo, typst: documentoParaTypstComLista(documento, modelo, { titulo: "Fichamento", csl }) })).map(textoDa).join(" ").replace(/\s+/g, " ");
    const word = strFromU8(unzipSync(await documentoParaWordComLista(documento, modelo, { csl }))["word/document.xml"]);
    const noWord = [...word.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("").replace(/\s+/g, " ");
    for (const lido of [pdf, noWord])
      for (const x of ["[S. l.: s. n.]", "“A rua ensina” (Silva, 2019, p. 32).", "“De outro” (Freud, 1915 apud Silva, 2019, p. 4-5).", "Sobre a p. 32: ver com o Certeau", "sem trecho"]) expect(lido).toContain(x);
  });

  it("sem nada anotado, só a referência", async () => {
    const { texto } = await fazer([]);
    expect(emLinhas(texto)).toEqual(["# Referência da obra", "referenciaDaObra", "# Ideia central", "", "# Resumo", "", "# Citações para guardar", "", "# Comentários", ""]);
  });
});
