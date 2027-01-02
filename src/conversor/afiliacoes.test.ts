// Etapa 3k-1b: os autores com várias afiliações (os números da APA e a nota com
// asterisco da ABNT) e as marcas do MLA (o sobrenome do autor no cabeçalho e a
// página de título no alto do texto). A conta (afiliacoes.ts), as peças
// (pecas.ts) e o PDF (typst.ts).

import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { describe, expect, it } from "vitest";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import { documentoVazio, moverAutor, reordenarAutores, tirarAutor, type Abertura, type DadosDoTrabalho, type Documento, type FaixasDaFolha } from "../documento/modelo";
import { limparDados } from "../telas/trabalho";
import { afiliacoesDoTrabalho, marcaDaAfiliacao, marcasEmSobrescrito } from "../forma/afiliacoes";
import { comTexto, textoDe } from "../documento/lista";
import { tituloDoComecoDe } from "../documento/titulo-do-comeco";
import { cabeOTituloNoComeco } from "../forma/titulo-do-comeco";
import { ocupaAFolha, paginaDeTituloPropria, paginaNovaPodeSair, sobrenomeDoAutor, sobrenomeNoCabecalho } from "../forma/abertura";
import { afiliacoesDaFolha, faixasDaFolha, textoDaPeca } from "../forma/pecas";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";
import type { ModeloResolvido } from "../modelos/tipos";

const norma = (arquivo: string, ajustes: Record<string, string> = {}) => carregarNorma(arquivo, ajustes);
const abnt = norma("abnt.txt");
const apa = norma("apa.txt");

const tres: Pick<DadosDoTrabalho, "autores" | "afiliacoes"> = {
  autores: ["Ana Souza", "Bruno Lima", "Carla Dias"],
  // Escritas na ordem contrária à dos autores: o 1 vai para a da Ana.
  afiliacoes: [
    { texto: "Universidade B", autores: [1, 2] },
    { texto: "Universidade A", autores: [0, 1] },
  ],
};
const dados = (mais: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({
  ...documentoVazio().dados,
  tipo: "artigo",
  titulo: "O acolhimento",
  autores: ["Ana Souza"],
  curso: "Psicologia",
  instituicao: "Universidade do Vale",
  ...mais,
});

describe("a conta das afiliações", () => {
  it("sem a lista, a afiliação é o curso e a instituição, de todos, sem números (o caso simples)", () => {
    const a = afiliacoesDoTrabalho(dados({ autores: ["Ana Souza", "Bruno Lima"] }), "lista com números");
    expect(a).toEqual({ forma: "lista com números", comMarcas: false, afiliacoes: [{ marca: "", texto: "Psicologia, Universidade do Vale", autores: [0, 1] }], dosAutores: [[0], [0]] });
    expect(afiliacoesDoTrabalho(dados({ curso: undefined, instituicao: undefined }), "lista com números").afiliacoes).toEqual([]);
  });

  it("os números seguem a ordem dos autores: nunca um 2 antes de um 1", () => {
    const a = afiliacoesDoTrabalho(dados(tres), "lista com números");
    expect(a.comMarcas).toBe(true);
    expect(a.afiliacoes.map((x) => [x.marca, x.texto])).toEqual([
      ["1", "Universidade A"],
      ["2", "Universidade B"],
    ]);
    expect(a.dosAutores).toEqual([[0], [0, 1], [1]]);
  });

  it("todos com as mesmas afiliações, ou um autor só com duas: sem números (APA 7, 2.6); com “sempre”, com números", () => {
    const iguais = dados({ autores: ["Ana", "Bruno"], afiliacoes: [{ texto: "Universidade A", autores: [0, 1] }] });
    expect(afiliacoesDoTrabalho(iguais, "lista com números").comMarcas).toBe(false);
    expect(afiliacoesDoTrabalho(iguais, "lista com números", "sempre").afiliacoes[0].marca).toBe("1");
    const umSoComDuas = dados({ afiliacoes: [{ texto: "Universidade A", autores: [0] }, { texto: "Hospital B", autores: [0] }] });
    const a = afiliacoesDoTrabalho(umSoComDuas, "lista com números");
    expect([a.comMarcas, a.afiliacoes.map((x) => x.texto)]).toEqual([false, ["Universidade A", "Hospital B"]]);
    // Ninguém ligado a nenhuma: todas são de todos.
    const semLigacao = dados({ autores: ["Ana", "Bruno"], afiliacoes: [{ texto: "Universidade A", autores: [] }, { texto: "Hospital B", autores: [] }] });
    expect(afiliacoesDoTrabalho(semLigacao, "lista com números")).toMatchObject({ comMarcas: false, dosAutores: [[0, 1], [0, 1]] });
  });

  it("na nota de rodapé (ABNT), as marcas são *, †, ‡, § e depois dobradas, e aparecem mesmo com uma afiliação só", () => {
    expect([0, 1, 2, 3, 4, 5, 8].map((n) => marcaDaAfiliacao(n, "nota de rodapé"))).toEqual(["*", "†", "‡", "§", "**", "††", "***"]);
    expect(afiliacoesDoTrabalho(dados(), "nota de rodapé").afiliacoes).toEqual([{ marca: "*", texto: "Psicologia, Universidade do Vale", autores: [0] }]);
    expect(afiliacoesDoTrabalho(dados(tres), "nota de rodapé").afiliacoes.map((x) => x.marca)).toEqual(["*", "†"]);
  });

  it("a afiliação de ninguém vem depois na lista; na nota, não sai (não teria chamada); autores sem nome não contam", () => {
    const d = dados({ autores: ["Ana", "", "Bruno"], afiliacoes: [{ texto: "Ninguém", autores: [] }, { texto: "A", autores: [0] }, { texto: "B", autores: [1, 2] }] });
    expect(afiliacoesDoTrabalho(d, "lista com números").afiliacoes.map((x) => `${x.marca} ${x.texto}`)).toEqual(["1 A", "2 B", "3 Ninguém"]);
    expect(afiliacoesDoTrabalho(d, "nota de rodapé").afiliacoes.map((x) => `${x.marca} ${x.texto}`)).toEqual(["* A", "† B"]);
    expect(afiliacoesDoTrabalho(d, "lista com números").dosAutores).toEqual([[0], [], [1]]);
  });

  it("as marcas na tela: números sobrescritos (¹˒²) e os símbolos como estão", () => {
    expect(marcasEmSobrescrito(["1", "2"], "lista com números")).toBe("¹˒²");
    expect(marcasEmSobrescrito(["12"], "lista com números")).toBe("¹²");
    expect(marcasEmSobrescrito(["*", "†"], "nota de rodapé")).toBe("*†");
  });
});

describe("os autores mudam de lugar sem perder as afiliações", () => {
  it("subir, descer e tirar um autor levam a ligação junto", () => {
    const d = dados(tres);
    expect(moverAutor(d, 2, 0)).toMatchObject({ autores: ["Carla Dias", "Ana Souza", "Bruno Lima"], afiliacoes: [{ autores: [0, 2] }, { autores: [1, 2] }] });
    expect(tirarAutor(d, 0)).toMatchObject({ autores: ["Bruno Lima", "Carla Dias"], afiliacoes: [{ autores: [0, 1] }, { autores: [0] }] });
    expect(moverAutor(d, 0, 9)).toBe(d);
    expect(reordenarAutores(dados(), [0])).toEqual(dados());
  });

  it("limparDados tira os autores em branco e as afiliações sem texto, e a ligação continua certa", () => {
    const d = dados({ autores: ["Ana", "  ", "Bruno"], afiliacoes: [{ texto: " Universidade  A ", autores: [0, 2] }, { texto: " ", autores: [1] }, { texto: "B", autores: [1, 2] }] });
    expect(limparDados(d)).toMatchObject({
      autores: ["Ana", "Bruno"],
      afiliacoes: [
        { texto: "Universidade A", autores: [0, 1] },
        { texto: "B", autores: [1] },
      ],
    });
    expect(limparDados(dados()).afiliacoes).toBeUndefined();
  });
});

const paginaDeTitulo = (faixas?: FaixasDaFolha): Abertura => ({ blocos: [faixas ? { tipo: "paginaDeTitulo", faixas } : { tipo: "paginaDeTitulo" }], guardados: [], semIdentificacao: false });
const antes = (d: DadosDoTrabalho, abertura: Abertura): DocumentoDeAntes => ({
  ...documentoVazio(),
  dados: d,
  abertura,
  blocos: [
    { tipo: "paragrafo", trechos: [{ texto: "O texto começa aqui." }, { nota: { trechos: [{ texto: "Uma nota do texto." }] } }] },
  ],
});
/** O documento na lista do trabalho, com as quebras do modelo (o da APA, se nenhum). */
const doc = (d: DadosDoTrabalho, abertura: Abertura, modelo: ModeloResolvido = apa.modelo): Documento => naListaDoTrabalho(antes(d, abertura), modelo);

describe("as peças da folha", () => {
  it("APA: os autores numa linha com os números sobrescritos, e cada afiliação na sua linha, com o número na frente", () => {
    const d = dados(tres);
    const faixas = faixasDaFolha(apa.modelo, "paginaDeTitulo", undefined, d);
    const a = afiliacoesDaFolha(apa.modelo, "paginaDeTitulo", faixas, d, false)!;
    const autores = textoDaPeca({ tipo: "dado", campo: "autores" }, d, apa.modelo, false, "paginaDeTitulo", a);
    expect(autores.linhas).toEqual(["Ana Souza¹, Bruno Lima¹˒² e Carla Dias²"]);
    expect(autores.pedacos).toEqual([
      [
        { texto: "Ana Souza" },
        { marcas: ["1"], afiliacoes: [0] },
        { texto: ", " },
        { texto: "Bruno Lima" },
        { marcas: ["1", "2"], afiliacoes: [0, 1] },
        { texto: " e " },
        { texto: "Carla Dias" },
        { marcas: ["2"], afiliacoes: [1] },
      ],
    ]);
    expect(textoDaPeca({ tipo: "dado", campo: "afiliacao" }, d, apa.modelo, false, "paginaDeTitulo", a).linhas).toEqual(["¹ Universidade A", "² Universidade B"]);
  });

  it("sem a peça da afiliação na folha, nem os autores escondidos, nada de marcas; a afiliação “escrita só aqui” também tira as marcas", () => {
    const d = dados(tres);
    const semAfiliacao: FaixasDaFolha = { topo: [{ tipo: "dado", campo: "autores" }], meio: [], pe: [] };
    expect(afiliacoesDaFolha(apa.modelo, "paginaDeTitulo", semAfiliacao, d, false)).toBeUndefined();
    const soAqui: FaixasDaFolha = { topo: [{ tipo: "dado", campo: "autores" }, { tipo: "dado", campo: "afiliacao", texto: "Duas universidades" }], meio: [], pe: [] };
    expect(afiliacoesDaFolha(apa.modelo, "paginaDeTitulo", soAqui, d, false)).toBeUndefined();
    // Versão sem identificação: sem marcas (não há a quem ligar), e a afiliação some junto com os autores
    // (escolha do Francisco na 3k-2: numa avaliação cega, a instituição também identifica).
    const todas: FaixasDaFolha = { topo: [{ tipo: "dado", campo: "autores" }, { tipo: "dado", campo: "afiliacao" }], meio: [], pe: [] };
    const cega = afiliacoesDaFolha(abnt.modelo, "paginaDeTitulo", todas, d, true)!;
    expect(cega.comMarcas).toBe(false);
    expect(textoDaPeca({ tipo: "dado", campo: "afiliacao" }, d, abnt.modelo, true, "paginaDeTitulo", cega)).toMatchObject({ linhas: [], escondida: true });
    expect(textoDaPeca({ tipo: "dado", campo: "afiliacao" }, d, abnt.modelo, true, "paginaDeTitulo", cega).emNota).toBeUndefined();
  });

  it("ABNT: a afiliação vai para a nota (não ocupa lugar), e os autores levam a chamada (*, †)", () => {
    const d = dados(tres);
    const faixas: FaixasDaFolha = { topo: [{ tipo: "dado", campo: "autores" }, { tipo: "dado", campo: "afiliacao" }], meio: [], pe: [] };
    const a = afiliacoesDaFolha(abnt.modelo, "capa", faixas, d, false)!;
    expect(a.forma).toBe("nota de rodapé");
    expect(textoDaPeca({ tipo: "dado", campo: "autores" }, d, abnt.modelo, false, "capa", a).linhas).toEqual(["Ana Souza*", "Bruno Lima*†", "Carla Dias†"]);
    expect(textoDaPeca({ tipo: "dado", campo: "afiliacao" }, d, abnt.modelo, false, "capa", a)).toMatchObject({ linhas: ["* Universidade A", "† Universidade B"], emNota: true });
    // A lista com números na ABNT, para o trabalho todo (a forma é ajustável).
    const lista = norma("abnt.txt", { "Abertura › Peças › Afiliação › forma": "lista com números" }).modelo;
    expect(afiliacoesDaFolha(lista, "capa", faixas, d, false)?.forma).toBe("lista com números");
  });
});

const compilador = criarCompiladorDeTeste();
function compilar(typst: string, documento: Documento) {
  mapearImagens(compilador, documento);
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não compilou");
  }
  return r.result;
}
const paginas = (typst: string, documento: Documento) => {
  const pdf = compilador.pdf(compilar(typst, documento));
  return (Buffer.from(pdf).toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
};
/** As marcas das notas de rodapé, na ordem em que saem (sem as chamadas repetidas). */
function notas(typst: string, documento: Documento): string[] {
  compilar(typst, documento);
  const sonda = `\n#context [#metadata(query(footnote).filter(n => type(n.body) != label).map(n => numbering(n.numbering, ..counter(footnote).at(n.location())))) <sonda>]\n`;
  const [r] = compilador.query({ mainFileContent: typst + sonda }, { selector: "<sonda>", field: "value" }) as string[][];
  return r;
}

describe("o PDF", () => {
  const todas: FaixasDaFolha = { topo: [{ tipo: "dado", campo: "titulo" }, { tipo: "dado", campo: "autores" }, { tipo: "dado", campo: "afiliacao" }], meio: [], pe: [] };

  it("APA: os números sobrescritos e a página de título numa página só", () => {
    const d = doc(dados(tres), paginaDeTitulo());
    const typst = documentoParaTypst(d, apa.modelo, { csl: apa.csl });
    expect(typst).toContain("Ana Souza#super[1]\\, Bruno Lima#super[1,2] e Carla Dias#super[2]");
    expect(typst).toContain("#super[1] Universidade A \\\n#super[2] Universidade B");
    expect(paginas(typst, d)).toBe(2);
    // O caso simples sai como antes (a afiliação "Psicologia, Universidade do Vale", sem números).
    const simples = documentoParaTypst(doc(dados(), paginaDeTitulo()), apa.modelo, { csl: apa.csl });
    expect(simples).toContain("Psicologia\\, Universidade do Vale");
    expect(simples).not.toContain("#super[");
  });

  it("ABNT: as afiliações nas notas (*, †), a segunda chamada da mesma nota repetida, e as notas do texto começando em 1", () => {
    const d = doc(dados(tres), paginaDeTitulo(todas), abnt.modelo);
    const typst = documentoParaTypst(d, abnt.modelo, { csl: abnt.csl });
    expect(typst).toContain(`Ana Souza#footnote(numbering: (..n) => "*")[Universidade A]<apud-afiliacao-paginaDeTitulo-1>`);
    expect(typst).toContain(`Bruno Lima#footnote(<apud-afiliacao-paginaDeTitulo-1>, numbering: (..n) => "*")#footnote(numbering: (..n) => "†")[Universidade B]<apud-afiliacao-paginaDeTitulo-2>`);
    // R8f: na ABNT de hoje, a página de título fica no alto do texto (NBR 6022): as notas do texto continuam começando em 1.
    expect(typst).toContain("#counter(footnote).update(0)");
    expect(notas(typst, d)).toEqual(["*", "†", "1"]);
    expect(paginas(typst, d)).toBe(1);
    // Com a página de título numa página própria (o modelo da pessoa pode pedir), a folha com as notas continua numa página só.
    const propria = norma("abnt.txt", { "Abertura › Página de título › ocupa uma página própria": "sim" });
    const naPagina = documentoParaTypst(doc(dados(tres), paginaDeTitulo(todas), propria.modelo), propria.modelo, { csl: propria.csl });
    expect(naPagina).toContain("#counter(footnote).update(0)\n#pagebreak()");
    expect(notas(naPagina, d)).toEqual(["*", "†", "1"]);
    expect(paginas(naPagina, d)).toBe(2);
  });

  it("ABNT: a capa com a afiliação (arrumada pela pessoa) também leva as notas, numa página só", () => {
    const capa: FaixasDaFolha = { topo: [{ tipo: "dado", campo: "instituicao" }, { tipo: "dado", campo: "autores", excecoes: { afastar: "sim" } }, { tipo: "dado", campo: "afiliacao" }], meio: [{ tipo: "dado", campo: "titulo" }], pe: [{ tipo: "dado", campo: "cidade" }] };
    const d = doc(dados({ ...tres, cidade: "Itajaí" }), { blocos: [{ tipo: "capa", faixas: capa }], guardados: [], semIdentificacao: false }, abnt.modelo);
    const typst = documentoParaTypst(d, abnt.modelo, { csl: abnt.csl });
    expect(notas(typst, d)).toEqual(["*", "†", "1"]);
    expect(paginas(typst, d)).toBe(2);
  });
});

describe("as marcas do MLA", () => {
  it("o sobrenome: a última palavra, com o Filho, o Júnior ou o Neto junto", () => {
    expect(["Ana Beatriz Souza", "Carlos Silva Filho", "João Neto", "Maria da Silva Júnior", "Platão", "  "].map(sobrenomeDoAutor)).toEqual([
      "Souza",
      "Silva Filho",
      "Neto",
      "Silva Júnior",
      "Platão",
      "",
    ]);
  });

  it("o cabeçalho com o sobrenome antes do número: desligado nos modelos; ligado, sai em toda página (menos na versão sem identificação)", () => {
    expect(sobrenomeNoCabecalho(apa.modelo, dados())).toBe("");
    expect(sobrenomeNoCabecalho(abnt.modelo, dados())).toBe("");
    const mla = norma("apa.txt", { "Página › Cabeçalho › sobrenome do autor": "antes do número" });
    expect(sobrenomeNoCabecalho(mla.modelo, dados({ autores: ["Ana Souza", "Bruno Lima"] }))).toBe("Souza e Lima");
    expect(sobrenomeNoCabecalho(mla.modelo, dados(), true)).toBe("");
    const d = doc(dados(), { blocos: [], guardados: [], semIdentificacao: false });
    const typst = documentoParaTypst(d, mla.modelo, { csl: mla.csl });
    expect(typst).toContain(`[Souza #counter(page).display("1")]`);
    expect(documentoParaTypst(d, apa.modelo, { csl: apa.csl })).not.toContain("Souza #counter");
  });

  it("a página de título ocupa uma página própria na APA; na ABNT, fica no alto do texto (R8f, NBR 6022)", () => {
    expect(paginaDeTituloPropria(apa.modelo)).toBe(true);
    expect(ocupaAFolha("paginaDeTitulo", apa.modelo)).toBe(true);
    expect(paginaDeTituloPropria(abnt.modelo)).toBe(false);
    expect(ocupaAFolha("paginaDeTitulo", abnt.modelo)).toBe(false);
  });

  it("com “não”, a página de título fica no alto da primeira página, o texto começa logo abaixo e o título não se repete", () => {
    const mla = norma("apa.txt", { "Abertura › Página de título › ocupa uma página própria": "não" });
    // O texto sem o título: na APA ele cabe; neste modelo, a página de título já o mostra.
    const naApa = doc(dados(), paginaDeTitulo());
    const d = comTexto(naApa, textoDe(naApa).filter((b) => b !== tituloDoComecoDe(naApa)));
    expect(cabeOTituloNoComeco(d, apa.modelo)).toBe(true);
    expect(cabeOTituloNoComeco(d, mla.modelo)).toBe(false);
    const typst = documentoParaTypst(d, mla.modelo, { csl: mla.csl });
    expect(typst).not.toContain("height: 100%");
    expect(typst).not.toMatch(/#heading\(level: 1, numbering: none, outlined: false\)/);
    expect(paginas(typst, d)).toBe(1);
    expect(ocupaAFolha("paginaDeTitulo", mla.modelo)).toBe(false);
    // Um resumo depois: começa numa página nova, como pede o modelo (e o texto, na outra); com "só este: página nova
    // não", ele fica na primeira página, embaixo da identificação.
    expect(paginaNovaPodeSair("paginaDeTitulo", "resumo", mla.modelo)).toBe(true);
    expect(paginaNovaPodeSair("paginaDeTitulo", "resumo", apa.modelo)).toBe(false);
    const comResumo = (excecoes?: Record<string, string>): Documento => {
      const a = paginaDeTitulo();
      return naListaDoTrabalho(
        antes(dados(), { ...a, blocos: [...a.blocos, { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Um resumo." }]], palavrasChave: [], ...(excecoes ? { excecoes } : {}) }] }),
        mla.modelo,
      );
    };
    expect(paginas(documentoParaTypst(comResumo(), mla.modelo, { csl: mla.csl }), d)).toBe(3);
    expect(paginas(documentoParaTypst(comResumo({ "página nova": "não" }), mla.modelo, { csl: mla.csl }), d)).toBe(2);
  });
});
