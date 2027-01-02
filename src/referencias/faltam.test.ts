import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { faltamDadosDaObra, fraseDoQueFalta, obrasQueSaem, resumirOQueFalta } from "./faltam";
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
import { comOQueFaltaIgnorado, fraseDoIgnorado, listaDosDados, oQueFalta, oQueFaltaNaObra, semAsMarcas } from "./faltam";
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
      expect((await resumirOQueFalta([artigoSemPaginas, ignorada], estilo)).obras).toBe(1);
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

// ---------------------------------------------------------------------------
// R14f: a etiqueta só aparece quando falta mesmo. Um caso para cada linha da tabela do pedido, nas duas normas.

describe("o que não falta por causa dos outros dados da obra (R14f)", () => {
  const brasil = [{ instituicao: "Brasil" }] as Referencia["autores"];
  const obra = (r: Partial<Referencia>) => ({ id: "x", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Um título", data: { ano: 2019 }, ...r }) as Referencia;
  const lei = (r: Partial<Referencia> = {}) => obra({ tipo: "lei", autores: brasil, titulo: "Lei nº 10.216, de 6 de abril de 2001", ementa: "Dispõe sobre a proteção.", ...r } as Partial<Referencia>);
  const naAbnt = async (r: Referencia) => (await oQueFaltaNaObra(r, NORMAS[0][1])).faltam.map((d) => d.chave);
  const DE_ONDE_SAIU = ["cidade", "editora", "publicacao.titulo", "publicacao.subtitulo", "publicacao.cidade", "publicacao.volume", "publicacao.numero", "paginas"];

  for (const [nome, estilo] of NORMAS) {
    const faltam = async (r: Referencia) => (await oQueFaltaNaObra(r, estilo)).faltam.map((d) => d.chave);
    it(`${nome}: a lei com endereço não pede de onde saiu`, async () => {
      expect(await faltam(lei({ url: "https://www.planalto.gov.br/l10216" }))).toEqual([]);
      const comPublicacao = lei({ url: "https://www.in.gov.br/1", publicacao: { titulo: "Diário Oficial da União" } } as Partial<Referencia>);
      for (const k of DE_ONDE_SAIU) expect(await faltam(comPublicacao), k).not.toContain(k);
    });
    it(`${nome}: a lei com a publicação não pede “Cidade”, “Quem publicou” nem o volume dela`, async () => {
      const doDiario = await faltam(lei({ publicacao: { titulo: "Diário Oficial da União" } } as Partial<Referencia>));
      for (const k of doDiario) expect(["publicacao.cidade", "publicacao.numero", "paginas"]).toContain(k);
    });
    it(`${nome}: a lei sem endereço e sem publicação não pede os campos do Diário Oficial`, async () => {
      for (const k of await faltam(lei())) expect(["cidade", "editora"]).toContain(k);
    });
    it(`${nome}: onde o rótulo diz “se houver”, o autor não falta; nos outros, falta`, async () => {
      for (const tipo of ["noticia", "rede-social", "verbete", "filme-e-video", "documento-sonoro"] as const) expect(await faltam(obra({ tipo, autores: [] })), tipo).not.toContain("autor");
      for (const tipo of ["livro", "artigo", "lei", "site"] as const) expect(await faltam(obra({ tipo, autores: [] })), tipo).toContain("autor");
    });
    it(`${nome}: o volume e o número só faltam quando os dois estão vazios`, async () => {
      const artigo = (publicacao: object) => obra({ tipo: "artigo", paginas: "1-9", publicacao: { titulo: "Revista", cidade: "São Paulo", ...publicacao } } as Partial<Referencia>);
      expect(await faltam(artigo({ volume: "3" }))).toEqual([]);
      expect(await faltam(artigo({ numero: "2" }))).toEqual([]);
      expect(await faltam(artigo({}))).toEqual(["publicacao.volume", "publicacao.numero"]);
    });
    it(`${nome}: a tese não pede o total de folhas`, async () => {
      expect(await faltam(obra({ tipo: "tese" }))).not.toContain("folhas");
    });
  }

  it("ABNT: a lei do Diário Oficial pode ter falta de cidade, número e páginas dele; a sem nada, de “Cidade” e “Quem publicou”", async () => {
    expect(await naAbnt(lei({ publicacao: { titulo: "Diário Oficial da União" } } as Partial<Referencia>))).toEqual(["publicacao.cidade", "publicacao.numero", "paginas"]);
    expect(await naAbnt(lei())).toEqual(["cidade", "editora"]);
  });
  it("ABNT: a Constituição não pede ementa; as outras leis pedem", async () => {
    const url = "https://www.planalto.gov.br/c";
    for (const titulo of ["Constituição da República Federativa do Brasil de 1988", "[Constituição (1988)]. Constituição da República"]) expect(await naAbnt(lei({ titulo, ementa: undefined, url }))).toEqual([]);
    expect(await naAbnt(lei({ ementa: undefined, url }))).toEqual(["ementa"]);
  });
  it("ABNT: a cidade da revista e a do jornal não faltam com endereço ou DOI; sem eles, faltam", async () => {
    const artigo = (r: Partial<Referencia>) => obra({ tipo: "artigo", paginas: "1-9", publicacao: { titulo: "Revista", volume: "3" }, ...r } as Partial<Referencia>);
    expect(await naAbnt(artigo({}))).toEqual(["publicacao.cidade"]);
    expect(await naAbnt(artigo({ doi: "10.1000/x" }))).toEqual([]);
    expect(await naAbnt(artigo({ url: "https://revista.br/1" }))).toEqual([]);
    const noticia = obra({ tipo: "noticia", publicacao: { titulo: "Jornal do Litoral" } } as Partial<Referencia>);
    expect(await naAbnt(noticia)).toContain("publicacao.cidade");
    expect(await naAbnt({ ...noticia, url: "https://jornal.br/1" } as Referencia)).toEqual([]);
    // As páginas da notícia abrem pelo "+" e nunca faltam (R17d).
    expect(await naAbnt(noticia)).not.toContain("paginas");
  });
});

// R27o-6 (item 52).
describe("a frase do que falta, na janela Exportar", () => {
  it("diz até três dados por extenso e conta o resto", () => {
    expect(fraseDoQueFalta([{ nome: "o ano", quantas: 3 }, { nome: "a cidade", quantas: 18 }])).toBe("3 obras sem o ano, 18 sem a cidade");
    expect(fraseDoQueFalta([1, 2, 3, 4, 5].map((n) => ({ nome: `o ${n}`, quantas: 1 })))).toBe("1 obra sem o 1, 1 sem o 2, 1 sem o 3 e mais 2 dados");
  });
  it("junta as obras: o que a norma pede de um lado, o que só completa do outro, com o ano antes do que falta mais", async () => {
    const obras = [{ ...livro, cidade: undefined }, { ...livro, id: "b", cidade: undefined }, { ...livro, id: "c", data: undefined }] as Referencia[];
    const r = await resumirOQueFalta(obras, modelo(["titulo", "editora", "cidade"]));
    expect(r.obras).toBe(3);
    expect(r.pedidos).toEqual([{ nome: "o ano", quantas: 1 }, { nome: "a cidade", quantas: 2 }]);
  });
});
