// R0c-2: o formulário da obra sabe o que é dele (B-R1).
//
// A regra (decisão do Claude, 10/12/2026): o que a obra tem e o tipo não mostra fica guardado, mas à vista, com
// um jeito de tirar. Nada sai sem a pessoa tirar, e nada fica preso.
//   - B-D1: salvar sem mudar nada devolve a mesma obra, em todos os tipos (a publicação de um site não some);
//   - A-D3 = B-M9: o DOI é um campo, que se edita e se apaga;
//   - B-M9, B-6.6: o que fica guardado sem campo (o `semForma` e os dados que o tipo não usa) aparece, com um "×";
//   - B-D12: o endereço sem "https://" ganha o "https://" ao salvar.

import { describe, expect, it, vi } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { conferirReferencia } from "../arquivos/formato";
import { doProcessador } from "../conversor/com-lista";
import { textoDaReferencia } from "../citacoes/lista";
import { documentoVazio, PAPEIS_DA_OBRA, SUBTIPOS, TIPOS_DE_REFERENCIA, type Referencia, type TipoDeReferencia } from "../documento/modelo";
import { lerCslJson } from "../trazer/csl-json";
import { completarEndereco } from "./endereco";
import { esbocoDaReferencia, fazFalta } from "./previa-do-formulario";
import { dadosGuardados, formularioParaReferencia, referenciaParaFormulario, tirarGuardado, type Formulario } from "./formulario";

vi.setConfig({ testTimeout: 60_000 });

const pessoa = (sobrenome: string, prenomes: string) => ({ sobrenome, prenomes });
const data = { ano: 2019, mes: 5, dia: 12 };

/** Uma obra com todos os campos e todos os grupos preenchidos, do tipo e do caso pedidos. */
function obraCheia(tipo: TipoDeReferencia, caso?: string): Referencia {
  const r: Record<string, unknown> = {
    id: "cheia",
    tipo,
    autores: [pessoa("Silva", "Ana"), { instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE", jurisdicao: "Brasil" }],
    titulo: "Um título",
    subtitulo: "um subtítulo",
    data,
    edicao: "2",
    cidade: "São Paulo",
    editora: "Editora",
    paginas: "9-30",
    numeroEletronico: "e2024017",
    folhas: "312",
    tipoDoTrabalho: "Tese",
    grau: "Doutorado em Psicologia",
    repositorio: "Repositório",
    serie: "Primeiros Passos",
    numeroNaSerie: "39",
    ementa: "Uma ementa.",
    perfil: "@perfil",
    tipoDaPostagem: "Vídeo",
    doi: "10.1590/abc.2020",
    url: "https://exemplo.org/obra",
    notas: "Tradução de Maria Souza.",
    isbn: "978-85-359-1484-9",
    issn: "1413-389X",
    idioma: "pt-BR",
    resumo: "Um resumo.",
    volume: "2",
    numeroDeVolumes: "3",
    numeroDePaginas: "290",
    chave: "silva2019",
    numero: "123",
    relator: "Min. Fulano",
    descricao: "1 DVD (106 min)",
    arquivo: "Arquivo Nacional",
    localNoArquivo: "Caixa 3",
    versao: "1.0",
    escala: "1:600.000",
    canal: "Canal do Fulano",
    acesso: { ano: 2024, mes: 3, dia: 9 },
    autoresOrganizadores: true,
    evento: { nome: "Seminário", numero: "20", ano: "2024", cidade: "Curitiba" },
    publicacao: {
      titulo: "Portal G1",
      subtitulo: "seção 1",
      cidade: "Rio de Janeiro",
      volume: "10",
      numero: "2",
      tituloAbreviado: "G1",
      organizadores: [pessoa("Souza", "Bia")],
      autores: [pessoa("Holanda", "Sérgio Buarque de")],
    },
    papeis: Object.fromEntries(PAPEIS_DA_OBRA.map((p) => [p, [pessoa(`Pessoa${p}`, "Maria")]])),
    original: { titulo: "Das Original", data: { ano: 1930 }, editora: "Verlag", cidade: "Viena" },
    dataDoJulgamento: { ano: 2005, mes: 11, dia: 29 },
    dataDoDeposito: { ano: 2006, mes: 1, dia: 27 },
    textoPronto: [{ texto: "SILVA, Ana. " }, { texto: "Um título", italico: true }, { texto: ". 2019." }],
    semForma: { archive: "Arquivo do Zotero", note: "Uma nota do Zotero", keyword: ["a", "b"] },
    biblioteca: { codigo: "b123", revisao: 2 },
    // Um campo que este Apud não conhece (de um Apud mais novo): o arquivo o guarda como está.
    campoDoFuturo: "fica",
  };
  if (caso !== undefined) r.subtipo = caso;
  const conferida = conferirReferencia(r);
  if (!conferida) throw new Error(`a obra cheia do tipo ${tipo} não passou na conferência`);
  return conferida;
}

const salvar = (f: Formulario, base?: Referencia) => formularioParaReferencia(f, { existentes: [], base });
const salvarSemMudar = (r: Referencia) => salvar(referenciaParaFormulario(r), r);

describe("nada some ao salvar (B-D1)", () => {
  for (const tipo of TIPOS_DE_REFERENCIA) {
    const casos: Array<string | undefined> = SUBTIPOS[tipo]?.length ? [...SUBTIPOS[tipo]!] : [undefined];
    for (const caso of casos) {
      it(`${tipo}${caso ? ` (${caso})` : ""}: salvar sem mudar nada devolve a mesma obra`, () => {
        const obra = obraCheia(tipo, caso);
        const r = salvarSemMudar(obra);
        expect(r.ok ? r.referencia : r.erros).toEqual(obra);
      });
    }
  }

  it("a publicação de um site fica, mesmo que o formulário do site não a mostre", () => {
    const site: Referencia = { id: "g1", tipo: "site", autores: [], titulo: "Vacina", data: { ano: 2021 }, publicacao: { titulo: "Portal G1" } };
    const r = salvarSemMudar(site);
    expect(r.ok && r.referencia.publicacao).toEqual({ titulo: "Portal G1" });
  });

  it("um campo de outro caso do tipo fica (o arquivo de uma entrevista)", () => {
    const entrevista: Referencia = { id: "e", tipo: "entrevista-e-correspondencia", subtipo: "entrevista", autores: [], titulo: "Entrevista", arquivo: "Arquivo Nacional" };
    const r = salvarSemMudar(entrevista);
    expect(r.ok && r.referencia.arquivo).toBe("Arquivo Nacional");
  });

  it("trocar o tipo deixa de fora o que é só do outro tipo, como antes", () => {
    const site: Referencia = { id: "g1", tipo: "site", autores: [], titulo: "Vacina", data: { ano: 2021 }, publicacao: { titulo: "Portal G1" } };
    const r = salvar({ ...referenciaParaFormulario(site), tipo: "livro" }, site);
    expect(r.ok && r.referencia.publicacao).toBeUndefined();
  });
});

describe("o site trazido do Zotero (B-D1, o caso da revisão)", () => {
  const apa = carregarNorma("apa.txt");
  const zotero = JSON.stringify([
    {
      id: "http://zotero.org/users/1/items/ABC",
      type: "webpage",
      title: "Vacinação avança no país",
      "container-title": "Portal G1",
      author: [{ family: "Souza", given: "Maria" }],
      issued: { "date-parts": [[2021, 3, 5]] },
      URL: "https://g1.globo.com/vacina",
    },
  ]);

  it("corrigir uma letra do título não tira o nome do site da APA", () => {
    const trazido = lerCslJson(zotero, { existentes: [] });
    if ("erro" in trazido) throw new Error(trazido.erro);
    const obra = trazido.obras[0].referencia;
    expect(obra.tipo).toBe("site");
    // Desde a R0c-8 (B-D8), o nome do site vai para o "Site ou instituição", que a ABNT e a APA leem.
    expect(obra.editora).toBe("Portal G1");
    expect(obra.publicacao).toBeUndefined();
    const f = referenciaParaFormulario(obra);
    f.texto.titulo = "Vacinação avança no Brasil";
    const r = salvar(f, obra);
    if (!r.ok) throw new Error(JSON.stringify(r.erros));
    const doc = { ...documentoVazio(), referencias: [r.referencia], blocos: [{ tipo: "paragrafo" as const, trechos: [{ citacao: { tipo: "parenteses" as const, obras: [{ referencia: r.referencia.id }] } }] }, { tipo: "referencias" as const }] };
    const lista = (doProcessador(doc, apa.modelo, apa.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias.map(textoDaReferencia));
    expect(lista.join("\n")).toContain("Portal G1");
    expect(lista.join("\n")).toContain("Vacinação avança no Brasil");
  });

  it("o nome do site sai na ABNT e na APA, uma vez só (R0c-8, B-D8)", () => {
    const trazido = lerCslJson(zotero, { existentes: [] });
    if ("erro" in trazido) throw new Error(trazido.erro);
    const obra = trazido.obras[0].referencia;
    const doc = { ...documentoVazio(), referencias: [obra], blocos: [{ tipo: "paragrafo" as const, trechos: [{ citacao: { tipo: "parenteses" as const, obras: [{ referencia: obra.id }] } }] }, { tipo: "referencias" as const }] };
    for (const norma of [carregarNorma("abnt.txt"), apa]) {
      const lista = (doProcessador(doc, norma.modelo, norma.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias.map(textoDaReferencia)).join("\n");
      expect(lista.match(/Portal G1/g), lista).toHaveLength(1);
      expect(lista).not.toContain("s. n.");
    }
  });
});

describe("o DOI é um campo (A-D3 = B-M9)", () => {
  const artigo: Referencia = { id: "a", tipo: "artigo", autores: [pessoa("Silva", "Ana")], titulo: "Um artigo", data: { ano: 2020 }, publicacao: { titulo: "Psicologia em Estudo" }, doi: "10.1590/1413-73722020" };

  it("o formulário abre com o DOI no campo", () => {
    expect(referenciaParaFormulario(artigo).texto.doi).toBe("10.1590/1413-73722020");
  });

  it("apagado, o DOI sai da obra", () => {
    const f = referenciaParaFormulario(artigo);
    f.texto.doi = "";
    const r = salvar(f, artigo);
    expect(r.ok).toBe(true);
    expect(r.ok && "doi" in r.referencia).toBe(false);
  });

  it("editado, o DOI vai na forma do Apud (só o código, em minúsculas)", () => {
    const f = referenciaParaFormulario(artigo);
    f.texto.doi = " https://doi.org/10.1590/ABC.2021. ";
    const r = salvar(f, artigo);
    expect(r.ok && r.referencia.doi).toBe("10.1590/abc.2021");
  });

  it("um texto que não é DOI é recusado no campo", () => {
    const f = referenciaParaFormulario(artigo);
    f.texto.doi = "não sei";
    const r = salvar(f, artigo);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erros.map((e) => e.campo)).toEqual(["doi"]);
  });

  it("o DOI que veio de fora, num jeito que o Apud não escreve, volta igual se ninguém mexeu", () => {
    const deFora = { ...artigo, doi: "10.123/XYZ" };
    const r = salvarSemMudar(deFora);
    expect(r.ok && r.referencia.doi).toBe("10.123/XYZ");
  });

  it("uma obra nova também ganha o DOI escrito no campo", () => {
    const f = referenciaParaFormulario({ ...artigo, doi: undefined });
    f.texto.doi = "10.1590/nova";
    const r = salvar(f);
    expect(r.ok && r.referencia.doi).toBe("10.1590/nova");
  });
});

describe("o que fica guardado sem campo, à vista e com um “×” (B-M9, B-6.6)", () => {
  const site: Referencia = {
    id: "g1",
    tipo: "site",
    autores: [],
    titulo: "Vacina",
    data: { ano: 2021 },
    publicacao: { titulo: "Portal G1", cidade: "Rio de Janeiro" },
    semForma: { archive: "Arquivo do Zotero", PMID: "123" },
    biblioteca: { codigo: "b1", revisao: 1 },
  };

  it("lista a publicação (um dado só) e cada campo do semForma, e não a ligação com a biblioteca", () => {
    const guardados = dadosGuardados(referenciaParaFormulario(site), site);
    expect(guardados.map((g) => g.id)).toEqual(["publicacao", "semForma.archive", "semForma.PMID"]);
    expect(guardados[0]).toMatchObject({ rotulo: "Publicação", valor: "Portal G1, Rio de Janeiro" });
    expect(guardados[1]).toMatchObject({ rotulo: "Arquivo", valor: "Arquivo do Zotero" });
    expect(guardados[2]).toMatchObject({ rotulo: "PMID", valor: "123" });
  });

  it("o “×” tira só aquele dado: o resto fica", () => {
    let f = tirarGuardado(referenciaParaFormulario(site), "publicacao");
    expect(dadosGuardados(f, site).map((g) => g.id)).toEqual(["semForma.archive", "semForma.PMID"]);
    f = tirarGuardado(f, "semForma.archive");
    const r = salvar(f, site);
    if (!r.ok) throw new Error(JSON.stringify(r.erros));
    expect(r.referencia.publicacao).toBeUndefined();
    expect(r.referencia.semForma).toEqual({ PMID: "123" });
    expect(r.referencia.biblioteca).toEqual(site.biblioteca);
  });

  it("tirados todos os campos do semForma, a obra fica sem ele", () => {
    let f = referenciaParaFormulario(site);
    f = tirarGuardado(tirarGuardado(f, "semForma.archive"), "semForma.PMID");
    const r = salvar(f, site);
    expect(r.ok && "semForma" in r.referencia).toBe(false);
  });

  it("um campo de texto que o tipo não usa aparece com o nome dele, e o “×” o tira", () => {
    const livro: Referencia = { id: "l", tipo: "livro", autores: [], titulo: "Livro", ementa: "Uma ementa que veio de fora." };
    const f = referenciaParaFormulario(livro);
    expect(dadosGuardados(f, livro)).toEqual([{ id: "ementa", rotulo: "Ementa", valor: "Uma ementa que veio de fora." }]);
    const r = salvar(tirarGuardado(f, "ementa"), livro);
    expect(r.ok && "ementa" in r.referencia).toBe(false);
  });

  it("o que o tipo mostra não entra na lista (a publicação de um artigo é a revista)", () => {
    const artigo: Referencia = { id: "a", tipo: "artigo", autores: [], titulo: "Artigo", publicacao: { titulo: "Revista", subtitulo: "um subtítulo" } };
    expect(dadosGuardados(referenciaParaFormulario(artigo), artigo)).toEqual([{ id: "publicacao.subtitulo", rotulo: "Subtítulo da publicação", valor: "um subtítulo" }]);
  });

  it("a obra original, a data de outro tipo e o texto da referência genérica também aparecem", () => {
    const site2: Referencia = { id: "s", tipo: "site", autores: [], titulo: "Site", original: { titulo: "Original", data: { ano: 1915 } }, dataDoJulgamento: { ano: 2005, mes: 11, dia: 29 } };
    const ids = dadosGuardados(referenciaParaFormulario(site2), site2).map((g) => [g.id, g.valor]);
    expect(ids).toEqual([
      ["original", "Original, 1915"],
      ["dataDoJulgamento", "29/11/2005"],
    ]);
  });

  it("com o tipo trocado, só o semForma continua na lista (ele é da obra, não do tipo)", () => {
    const f = { ...referenciaParaFormulario(site), tipo: "livro" as const };
    expect(dadosGuardados(f, site).map((g) => g.id)).toEqual(["semForma.archive", "semForma.PMID"]);
  });

  it("uma obra nova não tem nada guardado", () => {
    expect(dadosGuardados(referenciaParaFormulario({ id: "n", tipo: "livro", autores: [], titulo: "" }), undefined)).toEqual([]);
  });
});

describe("o endereço sem “https://” (B-D12, a parte do formulário)", () => {
  it("“www.” e um domínio ganham o “https://”", () => {
    expect(completarEndereco("www.ibge.gov.br/censo")).toBe("https://www.ibge.gov.br/censo");
    expect(completarEndereco("ibge.gov.br/censo")).toBe("https://ibge.gov.br/censo");
    expect(completarEndereco("g1.globo.com")).toBe("https://g1.globo.com");
    expect(completarEndereco("exemplo.com.br:8080/a?b=1")).toBe("https://exemplo.com.br:8080/a?b=1");
  });

  it("o que já tem o começo, ou não é um endereço da internet, fica como está", () => {
    for (const e of ["https://www.ibge.gov.br", "http://exemplo.org", "ftp://arquivos.org/a", "mailto:fulano@exemplo.org", "fulano@exemplo.org", "10.1590/abc", "arquivo local", "C:/Documentos/a.pdf"]) {
      expect(completarEndereco(e), e).toBe(e);
    }
  });

  it("ao salvar, “www.ibge.gov.br/censo” vira “https://www.ibge.gov.br/censo”, e a lista não leva ao doi.org", () => {
    const abnt = carregarNorma("abnt.txt");
    const f = referenciaParaFormulario({ id: "c", tipo: "site", autores: [{ instituicao: "IBGE" }], titulo: "Censo", data: { ano: 2022 } });
    f.texto.url = "www.ibge.gov.br/censo";
    const r = salvar(f);
    if (!r.ok) throw new Error(JSON.stringify(r.erros));
    expect(r.referencia.url).toBe("https://www.ibge.gov.br/censo");
    const doc = { ...documentoVazio(), referencias: [r.referencia], blocos: [{ tipo: "paragrafo" as const, trechos: [{ citacao: { tipo: "parenteses" as const, obras: [{ referencia: r.referencia.id }] } }] }, { tipo: "referencias" as const }] };
    const pedacos = (doProcessador(doc, abnt.modelo, abnt.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias.flatMap((ref) => ref.pedacos));
    const links = pedacos.map((p) => p.endereco).filter(Boolean);
    expect(links.join(" ")).not.toContain("doi.org");
    expect(links).toContain("https://www.ibge.gov.br/censo");
  });
});

describe("a prévia do formulário com o DOI (R0c-2)", () => {
  it("um DOI ainda pela metade não apaga a referência pronta: ela sai sem ele", () => {
    const f = referenciaParaFormulario({ id: "a", tipo: "artigo", autores: [], titulo: "Um artigo", publicacao: { titulo: "Revista" } });
    f.texto.doi = "10.15";
    const r = esbocoDaReferencia(f, { existentes: [] });
    expect(r?.titulo).toBe("Um artigo");
    expect(r?.doi).toBeUndefined();
  });

  it("o DOI vazio não é falta (fica sem a faixa)", () => {
    expect(fazFalta("artigo", "doi")).toBe(false);
  });
});
