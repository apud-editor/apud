// A forma das referências, ajustável (R27o-5): cada opção nos estilos do Apud, com obras de todos os tipos e as dos artigos de
// teste; e a amostra dos estilos do catálogo em forma-no-catalogo.test.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { normaEmbutida } from "../modelos/embutidos";
import { aplicarForma, REGRA_DA_FORMA } from "./forma-da-lista";
import { montarCitacoes, montarLista, type PedacoDaLista } from "./lista";
import { prepararReferencias } from "./preparar";

const RAIZ = join(__dirname, "../..");
const lerObras = (arquivo: string) => JSON.parse(readFileSync(join(RAIZ, "testes", arquivo), "utf8")) as Referencia[];
/** As obras dos testes: os 33 tipos e os três artigos. */
const OBRAS = ["prova/referencias.json", "prova/tipos-da-5f-1b.json", "prova/tipos-da-5f-1b-2.json", "artigos/revista-apa/referencias.json", "artigos/univali-abnt/referencias.json", "artigos/tcc-saude-vancouver/referencias.json"].map(lerObras);

/** As mesmas, numa lista só. */
const TODAS_AS_OBRAS = [...new Map(OBRAS.flat().map((o) => [o.id, o])).values()];

/** O texto com o destaque escrito: *itálico*, **negrito**, __sublinhado__. */
export const comDestaque = (ps: readonly PedacoDaLista[]) =>
  ps.map((p) => [p.italico && "*", p.negrito && "**", p.sublinhado && "__"].filter(Boolean).reduce((t, m) => `${m}${t}${m}`, p.texto)).join("");

/** A lista montada com as escolhas de um trabalho. */
function listar(norma: string, obras: Referencia[], ajustes: Record<string, string> = {}, mudar = (csl: string) => csl): Map<string, string> {
  const n = normaEmbutida(norma, ajustes);
  const lista = montarLista(mudar(n.csl), Object.values(prepararReferencias(obras, n.perfil)));
  return new Map(lista.referencias.map((r) => [r.id, comDestaque(r.pedacos)]));
}

describe("o título do livro e o nome da revista no lugar do antigo destaque do título", () => {
  // Até a R27o-4, "referências, destaque do título" trocava o negrito destes cinco lugares do abnt.csl.
  const DO_ANTIGO = /(<text variable="(?:title|container-title)" )font-weight="bold"/g;
  for (const [valor, atributo] of [
    ["itálico", 'font-style="italic"'],
    ["sublinhado", 'text-decoration="underline"'],
    ["negrito", 'font-weight="bold"'],
  ])
    it(`${valor}: a lista da ABNT sai igual à de antes`, () => {
      for (const obras of OBRAS)
        for (const resto of [{}, { "estilo, prenomes": "iniciais" }] as Record<string, string>[]) {
          const antes = listar("ABNT", obras, resto, (csl) => csl.replace(DO_ANTIGO, `$1${atributo}`));
          const agora = listar("ABNT", obras, { ...resto, "estilo, título do livro": valor, "estilo, nome da revista, destaque": valor });
          expect([...agora]).toEqual([...antes]);
        }
    });
});

// ---------------------------------------------------------------------------
// As opções, uma a uma e juntas

const SEM_MUDAR = Object.fromEntries(Object.values(REGRA_DA_FORMA).map((r) => [r, "como no estilo"]));
/** Uma escolha em cada opção. */
const TODAS = {
  "estilo, título do artigo": "entre aspas",
  "estilo, título do livro": "itálico",
  "estilo, nome da revista, destaque": "negrito",
  "estilo, ano": "depois dos autores",
  "estilo, volume e páginas": "25(3):275-296",
  "estilo, páginas": "abreviadas",
  "estilo, data do artigo": "só o ano",
  "estilo, entre a cidade e a editora": "vírgula",
  "estilo, data do acesso": "em números",
  "estilo, endereço entre < >": "sim",
  "estilo, partículas nas iniciais": "tirar",
};
const AO_CONTRARIO = { ...TODAS, "estilo, título do artigo": "sem aspas", "estilo, ano": "no fim", "estilo, título do livro": "entre aspas", "estilo, volume e páginas": "v. 25, n. 3, p. 275-296", "estilo, páginas": "inteiras" };
const VANCOUVER = { "estilo csl": "vancouver-nlm.csl" };
const IEEE = { "estilo csl": "ieee.csl" };
const ESTILOS: ReadonlyArray<readonly [string, string, Record<string, string>]> = [
  ["ABNT", "ABNT", {}],
  ["APA", "APA", {}],
  ["Vancouver", "ABNT", VANCOUVER],
  ["IEEE", "ABNT", IEEE],
];

const artigo = (mais: Partial<Referencia> = {}): Referencia =>
  ({ id: "a", tipo: "artigo", autores: [{ sobrenome: "Reis", prenomes: "Elisa" }], titulo: "Elites agrárias", publicacao: { titulo: "Dados", volume: "25", numero: "3" }, paginas: "275-296", data: { ano: 1982 }, ...mais }) as Referencia;
const livro = (mais: Partial<Referencia> = {}): Referencia =>
  ({ id: "l", tipo: "livro", autores: [{ sobrenome: "Sachs", prenomes: "Ignacy" }], titulo: "Ecodesenvolvimento", data: { ano: 1986 }, cidade: "São Paulo", editora: "Vértice", ...mais }) as Referencia;
/** A referência de uma obra só. */
const uma = (norma: string, obra: Referencia, ajustes: Record<string, string>) => listar(norma, [obra], ajustes).get(obra.id)!;

describe("as formas que os artigos pedem, só com as opções", () => {
  it("o ano entre parênteses depois dos autores, o artigo entre aspas e “25, 3: 275-96”", () => {
    const saida = uma("ABNT", artigo({ titulo: "Elites agrárias, state-building e autoritarismo" }), {
      "estilo, título do artigo": "entre aspas",
      "estilo, nome da revista, destaque": "itálico",
      "estilo, ano": "depois dos autores",
      "estilo, volume e páginas": "25, 3: 275-296",
      "estilo, páginas": "abreviadas",
      "referências, sem local": "nenhum",
    });
    expect(saida).toBe("REIS, Elisa (1982). “Elites agrárias, state-building e autoritarismo”. *Dados*, 25, 3: 275-96.");
  });

  it("as iniciais, o artigo entre aspas e as páginas abreviadas", () => {
    const russell = artigo({ autores: [{ sobrenome: "Russell", prenomes: "Bertrand" }], titulo: "On Denoting", publicacao: { titulo: "Mind", volume: "14" }, paginas: "479-493", data: { ano: 1905 } });
    const ajustes = { "estilo, prenomes": "iniciais", "estilo, título do artigo": "entre aspas", "estilo, nome da revista, destaque": "itálico", "estilo, páginas": "abreviadas", "referências, sem local": "nenhum" };
    expect(uma("ABNT", russell, ajustes)).toBe("RUSSELL, B. “On Denoting”. *Mind*, v. 14, p. 479-93, 1905.");
  });

  it("as partículas fora das iniciais, a revista em itálico e as páginas inteiras", () => {
    const pelegrini = artigo({
      autores: [{ sobrenome: "Pelegrini", prenomes: "Maria Lourdes de M." }, { sobrenome: "Castro", prenomes: "Janice Dornelles de" }, { sobrenome: "Drachler", prenomes: "Maria de Lourdes" }],
      titulo: "Equidade na alocação de recursos para a saúde",
      publicacao: { titulo: "Cien Saude Colet", volume: "10", numero: "2" },
      data: { ano: 2005 },
    } as Partial<Referencia>);
    const saida = uma("ABNT", pelegrini, { ...VANCOUVER, "estilo, nome da revista, destaque": "itálico", "estilo, páginas": "inteiras", "estilo, partículas nas iniciais": "tirar" });
    expect(saida).toBe("1. Pelegrini MLM, Castro JD, Drachler ML. Equidade na alocação de recursos para a saúde. *Cien Saude Colet*. 2005;10(2):275–296.");
  });

  it("o livro em itálico e a vírgula entre a cidade e a editora", () => {
    const saida = uma("ABNT", livro({ titulo: "Ecodesenvolvimento, crescer sem destruir", edicao: "2" } as Partial<Referencia>), { "estilo, ano": "depois dos autores", "estilo, título do livro": "itálico", "estilo, entre a cidade e a editora": "vírgula" });
    expect(saida).toBe("SACHS, Ignacy (1986). *Ecodesenvolvimento, crescer sem destruir*. 2. ed. São Paulo, Vértice.");
  });
});

describe("o que as opções não mudam", () => {
  it.each(ESTILOS)("%s: “como no estilo” em todas deixa o estilo letra por letra", (_n, norma, ajustes) => {
    expect(normaEmbutida(norma, { ...ajustes, ...SEM_MUDAR }).csl).toBe(normaEmbutida(norma, ajustes).csl);
  });

  it.each(ESTILOS)("%s: a chamada no texto e a ordem da lista continuam, com tudo mudado", (_n, norma, ajustes) => {
    const obras = TODAS_AS_OBRAS;
    for (const forma of [TODAS, AO_CONTRARIO]) {
      const [antes, depois] = [ajustes, { ...ajustes, ...forma }].map((a) => {
        const n = normaEmbutida(norma, a);
        const itens = Object.values(prepararReferencias(obras, n.perfil));
        return { ordem: montarLista(n.csl, itens).referencias.map((r) => r.id), chamadas: montarCitacoes(n.csl, itens, obras.map((o) => [{ id: o.id }]), false) };
      });
      expect(depois).toEqual(antes);
    }
  });

  it.each(ESTILOS)("%s: nenhuma obra perde o ano, ganha outro ou sai com a pontuação dobrada", (_n, norma, ajustes) => {
    const DOBRADA = /\.\.(?!\.)|,,|;;|::|\(\)|\[\]|“”|[.,;:]\s+[,;:.]|\s[,.;:](?!\.)|\?[”"]?\.(?!\s?\])|””/g;
    const conta = (t: string, r: RegExp) => (t.match(r) ?? []).length;
    const obras = TODAS_AS_OBRAS;
    const antes = listar(norma, obras, ajustes);
    for (const forma of [TODAS, AO_CONTRARIO])
      for (const [id, texto] of listar(norma, obras, { ...ajustes, ...forma })) {
        const ano = obras.find((o) => o.id === id)?.data?.ano;
        const velho = antes.get(id)!;
        const limpo = (t: string) => t.replace(/[*_]/g, "");
        expect.soft(conta(limpo(texto), DOBRADA), `${id}: ${texto}`).toBeLessThanOrEqual(conta(limpo(velho), DOBRADA));
        if (ano && velho.includes(String(ano))) expect.soft(conta(texto, new RegExp(`(?<!\\d)${ano}`, "g")), `${id}: ${velho}\n→ ${texto}`).toBeGreaterThanOrEqual(1);
      }
  });
});

it("um comentário do estilo que fala de <bibliography> não atrapalha a mudança", () => {
  const { csl } = normaEmbutida("ABNT", { "estilo csl": "vancouver-nlm.csl" });
  const dados = { anoEscrito: false, subtituloAParte: false };
  const comNota = csl.replace("<macro ", "<!-- para <citation> e <bibliography> -->\n  <macro ");
  const itens = Object.values(prepararReferencias([livro()], normaEmbutida("ABNT").perfil));
  const ler = (c: string) => montarLista(aplicarForma(c, { tituloDoLivro: "entre aspas" }, "pt-BR", dados), itens).referencias.map((r) => comDestaque(r.pedacos));
  expect(ler(comNota)).toEqual(ler(csl));
  expect(ler(comNota)[0]).toContain("“Ecodesenvolvimento”");
});

it("num estilo grande como o da APA, a mudança não trava a tela", () => {
  // Com a procura repetida em cada título, uma opção só levava mais de 5 segundos; o certo é menos de meio.
  const inicio = performance.now();
  normaEmbutida("APA", { "estilo, título do livro": "sublinhado" });
  expect(performance.now() - inicio).toBeLessThan(3000);
});

describe("o ano", () => {
  const DEPOIS = { "estilo, ano": "depois dos autores" };
  it("leva a letra das obras do mesmo ano", () => {
    const [a, b] = [...listar("ABNT", [livro({ id: "l1", titulo: "Um" }), livro({ id: "l2", titulo: "Dois" })], DEPOIS).values()];
    expect([a, b].map((t) => /\(.*?\)/.exec(t)?.[0])).toEqual(["(1986a)", "(1986b)"]);
  });
  it("depois das iniciais, o ponto da frase continua", () => {
    expect(uma("ABNT", livro(), { ...DEPOIS, "estilo, prenomes": "iniciais" })).toBe("SACHS, I. (1986). **Ecodesenvolvimento**. São Paulo: Vértice.");
  });
  it("sem autor, vai depois do título; sem data, nada se inventa", () => {
    const semAutor = uma("ABNT", livro({ autores: [] }), DEPOIS);
    expect(semAutor).toContain("(1986)");
    expect(semAutor.indexOf("1986")).toBeLessThan(semAutor.indexOf("São Paulo"));
    const semData = uma("ABNT", livro({ data: undefined }), DEPOIS);
    expect(semData).not.toMatch(/\(\)|1986/);
    expect(semData).toContain("São Paulo: Vértice");
  });
  it("o organizador continua com o “(org.)”", () => {
    const org = uma("ABNT", livro({ autores: [{ sobrenome: "Melo", prenomes: "Rui" }], papelDosAutores: "organizador" } as unknown as Partial<Referencia>), DEPOIS);
    expect(org.match(/1986/g)).toHaveLength(1);
  });
  it("a data provável vai inteira, sem os colchetes dentro dos parênteses e com a letra", () => {
    const DEPOIS_DOS = { "estilo, ano": "depois dos autores" };
    const incerto = (dataIncerta: string, mais = {}) => livro({ data: undefined, dataIncerta, ...mais } as Partial<Referencia>);
    for (const escrita of ["ca. 1960", "1971 ou 1972", "entre 1906 e 1912", "2019?", "197-"]) {
      const obra = incerto(`[${escrita}]`);
      expect(uma("ABNT", obra, {})).toContain(`Vértice, [${escrita}].`);
      expect(uma("ABNT", obra, DEPOIS_DOS)).toBe(`SACHS, Ignacy (${escrita}). **Ecodesenvolvimento**. São Paulo: Vértice.`);
      expect(uma("ABNT", obra, { "estilo, ano": "no fim" })).toBe(uma("ABNT", obra, {}));
    }
    const duas = [incerto("[2019?]", { id: "l1", titulo: "Um" }), incerto("[2019?]", { id: "l2", titulo: "Dois" })];
    expect([...listar("ABNT", duas, DEPOIS_DOS).values()].map((t) => /\(.*?\)/.exec(t)?.[0])).toEqual(["(2019?a)", "(2019?b)"]);
  });
  it("a postagem: o nome de usuário não se separa do nome nem da rede", () => {
    const posts = OBRAS.flat().filter((o) => o.tipo === "rede-social");
    expect(posts.length).toBeGreaterThan(0);
    for (const o of posts) {
      expect(uma("APA", o, DEPOIS)).toBe(uma("APA", o, {}));
      const usuario = /(\p{L}+: @\w+)/u.exec(uma("ABNT", o, {}))?.[1];
      if (usuario) expect(uma("ABNT", o, { "estilo, ano": "no fim" })).toContain(usuario);
    }
  });
  it("o título que termina em “?” entre as aspas do próprio estilo não ganha ponto quando o ano sai dali", () => {
    const csl = readFileSync(join(RAIZ, "testes/estilos/chicago-author-date.csl"), "utf8");
    const itens = Object.values(prepararReferencias([artigo({ titulo: "Para onde vai a escola?" })], normaEmbutida("ABNT", VANCOUVER).perfil));
    for (const ano of ["depois dos autores", "no fim"] as const)
      expect(comDestaque(montarLista(aplicarForma(csl, { ano }, "pt-BR", { anoEscrito: false, subtituloAParte: false }), itens).referencias[0].pedacos)).toMatch(/escola\?” /);
  });
  it("a lei, a decisão e a patente ficam como no estilo", () => {
    for (const id of ["brasil2001", "stf2006", "stj2007", "bertazzoli2008"]) {
      const obras = OBRAS.flat().filter((o) => o.id === id);
      for (const valor of ["depois dos autores", "no fim"]) expect(listar("ABNT", obras, { "estilo, ano": valor })).toEqual(listar("ABNT", obras));
    }
  });
});

describe("as aspas", () => {
  const ASPAS = { "estilo, título do artigo": "entre aspas" };
  it("o título que termina em “?” não ganha ponto, e as aspas de dentro viram simples", () => {
    expect(uma("ABNT", artigo({ titulo: "O que é o SUS?" }), ASPAS)).toBe("REIS, Elisa. “O que é o SUS?” **Dados**, *[S. l.]*, v. 25, n. 3, p. 275-296, 1982.");
    expect(uma("APA", artigo({ titulo: 'O "novo" SUS' }), ASPAS)).toContain("“O ‘novo’ SUS”");
  });
  it("num estilo que põe o título do livro em itálico, as aspas também saem dele", () => {
    expect(uma("APA", livro(), { "estilo, título do livro": "entre aspas" })).toBe("Sachs, I. (1986). “Ecodesenvolvimento”. Vértice.");
  });
  it("o subtítulo fica dentro das mesmas aspas", () => {
    expect(uma("ABNT", artigo({ subtitulo: "um estudo" }), ASPAS)).toContain("“Elites agrárias: um estudo”.");
    expect(uma("ABNT", livro({ subtitulo: "crescer" }), { "estilo, título do livro": "entre aspas" })).toContain("“Ecodesenvolvimento: crescer”.");
  });
});

describe("o volume e as páginas", () => {
  it("a abreviatura do volume não cola no que vem antes", () => {
    expect(uma("ABNT", artigo(), { ...VANCOUVER, "estilo, volume e páginas": "v. 25, n. 3, p. 275-296" })).toContain("1982; v. 25, n. 3, p. 275");
  });
  it("uma obra que o estilo não escreve na lista não troca os dados das seguintes", () => {
    const csl = readFileSync(join(RAIZ, "testes/estilos/chicago-author-date.csl"), "utf8");
    const verbete = { id: "v", tipo: "verbete", autores: [], titulo: "Abacaxi", publicacao: { titulo: "Aurélio" }, data: { ano: 2010 } } as unknown as Referencia;
    const itens = Object.values(prepararReferencias([verbete, artigo(), artigo({ id: "b", autores: [{ sobrenome: "Sá", prenomes: "Ana" }], titulo: "Outro", publicacao: { titulo: "Lua", volume: "7", numero: "1" }, paginas: "11-15" })], normaEmbutida("ABNT", VANCOUVER).perfil));
    const ler = (c: string) => montarLista(c, itens).referencias.map((r) => [r.id, comDestaque(r.pedacos)]);
    expect(ler(csl).map(([id]) => id)).toEqual(["a", "b"]);
    const mudada = new Map(ler(aplicarForma(csl, { volume: "v. 25, n. 3, p. 275-296" }, "pt-BR", { anoEscrito: false, subtituloAParte: false })) as [string, string][]);
    expect(mudada.get("a")).toContain("v. 25, n. 3, p. 275");
    expect(mudada.get("b")).toContain("v. 7, n. 1, p. 11");
  });
  it("o volume perde o destaque do estilo só quando ganha a abreviatura", () => {
    expect(uma("APA", artigo(), {})).toContain("*25*(3)");
    expect(uma("APA", artigo(), { "estilo, volume e páginas": "v. 25, n. 3, p. 275-296" })).toContain("*Dados*, v. 25, n. 3, p. 275");
  });
  it("as páginas abreviadas guardam dois algarismos", () => {
    const de = (paginas: string) => uma("ABNT", artigo({ paginas }), { "estilo, páginas": "abreviadas" });
    expect(de("11-15")).toContain("p. 11-15");
    expect(de("275-296")).toContain("p. 275-96");
    expect(de("998-1004")).toContain("p. 998-1004");
  });
  it("o número do artigo, no lugar das páginas, não perde nem repete o rótulo", () => {
    const pelo = OBRAS.flat().filter((o) => o.tipo === "artigo" && !!(o as { numeroEletronico?: string }).numeroEletronico);
    expect(pelo.length).toBeGreaterThan(0);
    for (const o of pelo) for (const volume of ["25(3):275-296", "v. 25, n. 3, p. 275-296"]) expect(uma("APA", o, { "estilo, volume e páginas": volume })).not.toMatch(/(Artigo|Article)\s*[.,]|(Artigo|Article).*\1 /);
  });
});

describe("o endereço e as partículas", () => {
  const PARTICULAS = { "estilo, prenomes": "iniciais", "estilo, partículas nas iniciais": "tirar" };
  it("o DOI escrito como endereço fica inteiro entre < >", () => {
    const doi = artigo({ doi: "10.1000/xyz" } as Partial<Referencia>);
    for (const ano of ["como no estilo", "no fim"]) expect(uma("APA", doi, { "estilo, endereço entre < >": "sim", "estilo, ano": ano })).toContain("<https://doi.org/10.1000/xyz>");
  });
  it("na ordem direta, a partícula está junto do sobrenome e fica", () => {
    const de = (sobrenome: string, prenomes: string) => uma("ABNT", livro({ autores: [{ sobrenome, prenomes }] } as Partial<Referencia>), { ...IEEE, "estilo, partículas nas iniciais": "tirar" });
    expect(de("Souza", "Paulo César de")).toContain("P. C. de Souza");
    expect(de("Drachler", "Maria de Lourdes")).toContain("M. L. Drachler");
  });
  it("some dos prenomes, nunca do sobrenome nem do nome de uma instituição", () => {
    const de = (autores: unknown) => uma("ABNT", livro({ autores } as Partial<Referencia>), PARTICULAS);
    expect(de([{ sobrenome: "Drachler", prenomes: "Maria de Lourdes" }])).toMatch(/^DRACHLER, M\. L\. /);
    expect(de([{ sobrenome: "van der Schee", prenomes: "Jan" }])).toMatch(/^VAN DER SCHEE, J\. /i);
    const ms = OBRAS.flat().find((o) => o.id === "ibge2020")!;
    expect(uma("ABNT", ms, PARTICULAS)).toMatch(/INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA/);
  });
});

describe("a obra sem cidade e sem editora (item 42)", () => {
  it("“nenhum” não escreve nada, e a pontuação continua certa", () => {
    const sem = livro({ cidade: undefined, editora: undefined });
    expect(uma("ABNT", sem, {})).toMatch(/\[\*?S\. l/);
    expect(uma("ABNT", sem, { "referências, sem local": "nenhum", "referências, sem editora": "nenhum" })).toBe("SACHS, Ignacy. **Ecodesenvolvimento**. 1986.");
    expect(uma("ABNT", livro({ cidade: undefined }), { "referências, sem local": "nenhum" })).toBe("SACHS, Ignacy. **Ecodesenvolvimento**. Vértice, 1986.");
  });
});
