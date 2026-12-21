import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { faltamDadosDaObra, obrasQueSaem } from "./faltam";
import type { Bloco } from "../documento/modelo";
import type { ChaveMostrada } from "./previa-do-formulario";

const modelo = (chaves: ChaveMostrada[]) => ({ camposMostrados: async () => new Set<ChaveMostrada>(chaves) });
const livro: Referencia = { id: "a", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Obra", data: { ano: 2019 }, editora: "Editora X", cidade: "São Paulo" } as Referencia;

describe("faltamDadosDaObra", () => {
  it("a obra com o que o modelo usa não tem falta", async () => {
    expect(await faltamDadosDaObra(livro, modelo(["titulo", "editora", "cidade"]))).toBe(false);
  });
  it("sem autor, ou sem ano, falta", async () => {
    expect(await faltamDadosDaObra({ ...livro, autores: [] }, modelo([]))).toBe(true);
    expect(await faltamDadosDaObra({ ...livro, data: undefined }, modelo([]))).toBe(true);
  });
  it("um campo vazio que o modelo mostra faz falta; o que ele não mostra, não", async () => {
    const semEditora = { ...livro, editora: undefined } as Referencia;
    expect(await faltamDadosDaObra(semEditora, modelo(["editora"]))).toBe(true);
    expect(await faltamDadosDaObra(semEditora, modelo(["titulo"]))).toBe(false);
  });
});

describe("obrasQueSaem (R9b, W19)", () => {
  it("a citada e a marcada saem; a “ainda não citada” não", () => {
    const outra = { ...livro, id: "b" } as Referencia;
    const marcada = { ...livro, id: "c" } as Referencia;
    const citacao = { tipo: "parenteses", obras: [{ referencia: "a" }] };
    const blocos = [{ tipo: "paragrafo", trechos: [{ texto: "Como diz " }, { citacao }] }] as unknown as Bloco[];
    expect(obrasQueSaem([livro, outra, marcada], blocos, { c: "nas referências" }).map((r) => r.id)).toEqual(["a", "c"]);
  });
});

// ---------------------------------------------------------------------------
// R11b: "Ignorar" o que falta numa obra, e a conta do que falta num lugar só.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { normaDoTrabalho } from "../modelos/norma";
import { montarLista } from "../citacoes/lista";
import { estiloDoFormulario } from "../telas/estilo-do-formulario";
import { comOQueFaltaIgnorado, contarObrasComFalta, fraseDoIgnorado, listaDosDados, oQueFalta, oQueFaltaNaObra, semAsMarcas } from "./faltam";
import { formularioParaReferencia, ignoradosQueValem, referenciaParaFormulario, trocarDeTipo } from "./formulario";

const PASTA = join(import.meta.dirname, "..", "..", "modelos");
const lerPasta = (p: string): Arquivo[] =>
  readdirSync(p)
    .filter((n) => n.endsWith(".txt"))
    .map((nome) => ({ nome, conteudo: readFileSync(join(p, nome), "utf8") }));
const MODELOS = [...lerPasta(PASTA), ...lerPasta(join(PASTA, "exemplos"))];
const ESTILOS = readdirSync(join(PASTA, "estilos"))
  .filter((n) => n.endsWith(".csl"))
  .map((nome) => ({ nome, conteudo: readFileSync(join(PASTA, "estilos", nome), "utf8") }));
const estiloDa = (arquivo: string) => {
  const norma = normaDoTrabalho(conferirModelos(MODELOS).find((x) => x.arquivo === arquivo)!.resolvido!, ESTILOS);
  return estiloDoFormulario(() => norma, async (csl, itens) => montarLista(csl, itens));
};
const NORMAS = [
  ["ABNT", estiloDa("abnt.txt")],
  ["APA", estiloDa("apa.txt")],
] as const;

/** O artigo do exemplo da versão 53, com o "Número do artigo (sem páginas)" e sem páginas. */
const doExemplo = (): Referencia => {
  const texto = readFileSync(join(import.meta.dirname, "..", "arquivos", "exemplos", "trabalho-de-teste-versao-53.apud"), "utf8");
  return (JSON.parse(texto).documento.referencias as Referencia[]).find((r) => r.id === "ferraz2024")!;
};
const artigoSemPaginas: Referencia = {
  id: "silva2019",
  tipo: "artigo",
  autores: [{ sobrenome: "Silva", prenomes: "Ana" }],
  titulo: "Escuta e cuidado",
  data: { ano: 2019 },
  publicacao: { titulo: "Revista de Saúde", cidade: "São Paulo", volume: "3", numero: "2" },
} as Referencia;

describe("o artigo com o número do artigo não pede páginas (R11b, item 5)", () => {
  for (const [nome, estilo] of NORMAS) {
    it(`${nome}: o artigo com “e2024017” e sem páginas não tem a etiqueta; sem o número, tem`, async () => {
      const r = doExemplo();
      expect(r.numeroEletronico).toBe("e2024017");
      expect(r.paginas).toBeUndefined();
      const comNumero = { ...r, publicacao: { ...r.publicacao!, numero: "2" } } as Referencia;
      expect((await oQueFaltaNaObra(comNumero, estilo)).faltam.map((d) => d.chave)).not.toContain("paginas");
      expect(await faltamDadosDaObra(comNumero, estilo)).toBe(false);
      const semNumero = { ...comNumero, numeroEletronico: undefined } as Referencia;
      expect((await oQueFaltaNaObra(semNumero, estilo)).faltam.map((d) => d.chave)).toContain("paginas");
      expect(await faltamDadosDaObra(semNumero, estilo)).toBe(true);
    });
  }
});

describe("o que falta e o que foi ignorado (R11b)", () => {
  for (const [nome, estilo] of NORMAS) {
    it(`${nome}: ignorar as páginas tira a etiqueta, e o resto continua contando`, async () => {
      expect((await oQueFaltaNaObra(artigoSemPaginas, estilo)).faltam.map((d) => d.chave)).toEqual(["paginas"]);
      const ignorada = comOQueFaltaIgnorado(artigoSemPaginas, (await oQueFaltaNaObra(artigoSemPaginas, estilo)).faltam);
      expect(ignorada.ignorados).toEqual(["paginas"]);
      const conta = await oQueFaltaNaObra(ignorada, estilo);
      expect(conta.faltam).toEqual([]);
      expect(conta.ignorados.map((d) => d.rotulo)).toEqual(["Páginas"]);
      expect(await faltamDadosDaObra(ignorada, estilo)).toBe(false);
      // A janela Exportar conta com a mesma conta.
      expect(await contarObrasComFalta([artigoSemPaginas, ignorada], estilo)).toBe(1);
      // Sem a revista também, só ela falta (a marca é por dado).
      const semRevista = { ...ignorada, publicacao: { ...ignorada.publicacao!, titulo: "" } } as Referencia;
      expect((await oQueFaltaNaObra(semRevista, estilo)).faltam.map((d) => d.chave)).toEqual(["publicacao.titulo"]);
    });

    it(`${nome}: preencher o dado ignorado tira a marca ao salvar`, async () => {
      const f = referenciaParaFormulario({ ...artigoSemPaginas, ignorados: ["paginas"] });
      expect(f.ignorados).toEqual(["paginas"]);
      f.texto.paginas = "10-20";
      const salva = formularioParaReferencia(f, { existentes: [], base: artigoSemPaginas });
      expect(salva.ok && salva.referencia.ignorados).toBeUndefined();
      expect(salva.ok && (await faltamDadosDaObra(salva.referencia, estilo))).toBe(false);
    });
  }

  it("o autor, o ano, os papéis e as datas do tipo entram na lista; só o autor, o ano e os campos acendem a etiqueta", () => {
    const f = referenciaParaFormulario({ id: "x", tipo: "jurisprudencia", autores: [], titulo: "Recurso" } as Referencia);
    const conta = oQueFalta(f, new Set<ChaveMostrada>(["data:dataDoJulgamento"]));
    expect(conta.faltam.map((d) => [d.chave, d.etiqueta])).toEqual([
      ["autor", true],
      ["ano", true],
      ["data:dataDoJulgamento", false],
    ]);
    const filme = referenciaParaFormulario({ id: "y", tipo: "filme-e-video", autores: [{ sobrenome: "Coutinho", prenomes: "Eduardo" }], titulo: "Cabra", data: { ano: 1984 } } as Referencia);
    const doFilme = oQueFalta(filme, new Set<ChaveMostrada>(["papel:diretor"]));
    expect(doFilme.faltam.map((d) => [d.chave, d.etiqueta])).toEqual([["papel:diretor", false]]);
  });

  it("a marca de um dado preenchido, ou que o tipo não tem, não vale (trocar de tipo tira)", () => {
    const f = referenciaParaFormulario({ ...artigoSemPaginas, ignorados: ["paginas", "publicacao.volume"] });
    // O volume está preenchido: a marca dele sai.
    expect(ignoradosQueValem(f)).toEqual(["paginas"]);
    // O livro não tem páginas no formulário (o artigo tem): a marca sai ao salvar como livro.
    const livroF = trocarDeTipo(f, "livro");
    expect(ignoradosQueValem(livroF)).not.toContain("paginas");
    expect(ignoradosQueValem({ ...f, ignorados: ["paginas", "paginas"] })).toEqual(["paginas"]);
  });

  it("a frase do aviso, a lista dos dados e o Desfazer", () => {
    expect(listaDosDados([{ rotulo: "Revista" }, { rotulo: "Volume" }, { rotulo: "Páginas" }])).toBe("revista, volume e páginas");
    expect(fraseDoIgnorado(artigoSemPaginas, [{ rotulo: "Páginas" }])).toBe("Páginas: ignorado em Silva (2019).");
    expect(fraseDoIgnorado(artigoSemPaginas, [{ rotulo: "Revista" }, { rotulo: "Páginas" }])).toBe("Revista e páginas: ignorados em Silva (2019).");
    expect(fraseDoIgnorado({ ...artigoSemPaginas, autores: [] }, [{ rotulo: "Autores" }])).toBe("Autores: ignorado em “Escuta e cuidado”.");
    const marcada = { ...artigoSemPaginas, ignorados: ["autor", "paginas"] };
    expect(semAsMarcas(marcada, ["paginas"]).ignorados).toEqual(["autor"]);
    expect("ignorados" in semAsMarcas(marcada, ["autor", "paginas"])).toBe(false);
  });
});
