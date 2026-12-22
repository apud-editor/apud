// A referência pronta e os campos que o modelo mostra (5e-3), com o citeproc direto (sem worker).

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { normaDoTrabalho } from "../modelos/norma";
import { montarLista } from "../citacoes/lista";
import { estiloDoFormulario } from "../telas/estilo-do-formulario";
import { camposQueOModeloMostra, esbocoDaReferencia, fazFalta, obraDeExemploDoTipo, obrasNoEstilo, TITULO_DE_EXEMPLO, textoDosPedacos, type MontarItens } from "./previa-do-formulario";
import { formularioVazio, TIPOS_NO_FORMULARIO, type Formulario } from "./formulario";

const PASTA = join(import.meta.dirname, "..", "..", "modelos");
const lerPasta = (p: string): Arquivo[] =>
  readdirSync(p)
    .filter((n) => n.endsWith(".txt"))
    .map((nome) => ({ nome, conteudo: readFileSync(join(p, nome), "utf8") }));
const MODELOS = [...lerPasta(PASTA), ...lerPasta(join(PASTA, "exemplos"))];
const ESTILOS = readdirSync(join(PASTA, "estilos"))
  .filter((n) => n.endsWith(".csl"))
  .map((nome) => ({ nome, conteudo: readFileSync(join(PASTA, "estilos", nome), "utf8") }));

const norma = (arquivo: string) => normaDoTrabalho(conferirModelos(MODELOS).find((x) => x.arquivo === arquivo)!.resolvido!, ESTILOS);
const ABNT = norma("abnt.txt");
const APA = norma("apa.txt");
const montarCom = (n: typeof ABNT): MontarItens => async (itens) => montarLista(n.csl, itens);

/** Um livro do jeito que a pessoa o preenche, com o que ela quiser por cima. */
function livro(muda: (f: Formulario) => void = () => {}): Formulario {
  const f = formularioVazio("livro");
  f.texto.titulo = "Psicologia política";
  f.autores = [{ tipo: "pessoa", sobrenome: "Martín-Baró", prenomes: "Ignacio" }];
  f.data = { ano: "1989", mes: "", dia: "" };
  f.texto.editora = "UCA";
  muda(f);
  return f;
}
const aqui = { existentes: [] as string[] };

describe("o esboço da referência", () => {
  it("sem título não há o que mostrar", () => {
    expect(esbocoDaReferencia(livro((f) => (f.texto.titulo = "")), aqui)).toBeNull();
  });

  it("com o título, sai mesmo sem autor e sem data", () => {
    const r = esbocoDaReferencia(livro((f) => ((f.autores = []), (f.data = { ano: "", mes: "", dia: "" }))), aqui);
    expect(r?.titulo).toBe("Psicologia política");
    expect(r?.autores).toEqual([]);
    expect(r?.data).toBeUndefined();
  });

  it("um autor ainda sem sobrenome fica de fora, e os outros ficam", () => {
    const r = esbocoDaReferencia(
      livro((f) => (f.autores = [{ tipo: "pessoa", sobrenome: "Freire", prenomes: "Paulo" }, { tipo: "pessoa", sobrenome: "", prenomes: "Er" }])),
      aqui,
    );
    expect(r?.autores).toEqual([{ sobrenome: "Freire", prenomes: "Paulo" }]);
  });

  it("uma data errada fica de fora, e o resto da obra sai", () => {
    const r = esbocoDaReferencia(livro((f) => (f.data = { ano: "19", mes: "13", dia: "" })), aqui);
    expect(r?.titulo).toBe("Psicologia política");
    expect(r?.data).toBeUndefined();
  });

  it("o nome da revista que ainda falta tira só o grupo da revista", () => {
    const f = formularioVazio("artigo");
    f.texto.titulo = "Um artigo";
    f.texto["publicacao.volume"] = "10";
    const r = esbocoDaReferencia(f, aqui);
    expect(r?.titulo).toBe("Um artigo");
    expect(r?.publicacao).toBeUndefined();
  });
});

describe("a obra no estilo do trabalho", () => {
  it("sai como o modelo a escreve: ABNT e APA", async () => {
    const r = esbocoDaReferencia(livro((f) => (f.texto.cidade = "San Salvador")), aqui)!;
    const [abnt] = await obrasNoEstilo([r], ABNT.perfil, montarCom(ABNT));
    const [apa] = await obrasNoEstilo([r], APA.perfil, montarCom(APA));
    expect(textoDosPedacos(abnt)).toMatch(/^MARTÍN-BARÓ, Ignacio\. Psicologia política\. San Salvador: UCA, 1989\./);
    expect(textoDosPedacos(apa)).toMatch(/^Martín-Baró, I\. \(1989\)\. Psicologia política\. UCA\./);
  });

  it("duas obras iguais saem as duas inteiras: a lista não as junta nem tira o autor da segunda", async () => {
    const r = esbocoDaReferencia(livro(), aqui)!;
    const [a, b] = await obrasNoEstilo([r, r], ABNT.perfil, montarCom(ABNT));
    expect(textoDosPedacos(b)).toBe(textoDosPedacos(a));
    expect(textoDosPedacos(a)).toContain("MARTÍN-BARÓ");
  });
});

describe("os campos que o modelo mostra", () => {
  it("a ABNT mostra a cidade do livro, e a APA, não", async () => {
    const abnt = await camposQueOModeloMostra("livro", ABNT.perfil, montarCom(ABNT));
    const apa = await camposQueOModeloMostra("livro", APA.perfil, montarCom(APA));
    expect(abnt.has("cidade")).toBe(true);
    expect(apa.has("cidade")).toBe(false);
    for (const m of [abnt, apa]) for (const k of ["titulo", "editora", "edicao", "subtitulo", "url"] as const) expect(m.has(k), k).toBe(true);
  });

  it("as páginas do artigo contam, mesmo quando o estilo as troca pelo número eletrônico", async () => {
    // Com os dois preenchidos, a ABNT e a APA escrevem só o número eletrônico: o campo vale mesmo assim.
    for (const n of [ABNT, APA]) {
      const m = await camposQueOModeloMostra("artigo", n.perfil, montarCom(n));
      expect(m.has("paginas")).toBe(true);
      expect(m.has("numeroEletronico")).toBe(true);
    }
  });

  it("o campo que só sai com outro conta (o volume, com a revista)", async () => {
    const m = await camposQueOModeloMostra("artigo", ABNT.perfil, montarCom(ABNT));
    expect(m.has("publicacao.titulo")).toBe(true);
    expect(m.has("publicacao.volume")).toBe(true);
  });

  it("o nome abreviado da revista não sai em nenhum dos dois", async () => {
    for (const n of [ABNT, APA]) expect((await camposQueOModeloMostra("artigo", n.perfil, montarCom(n))).has("publicacao.tituloAbreviado")).toBe(false);
  });

  it("todo tipo do formulário tem conta (nenhum devolve vazio)", async () => {
    const { TIPOS_NO_FORMULARIO } = await import("./formulario");
    for (const tipo of TIPOS_NO_FORMULARIO) expect((await camposQueOModeloMostra(tipo, ABNT.perfil, montarCom(ABNT))).size, tipo).toBeGreaterThan(1);
  });
});

describe("o que não é texto (5f-4c): papéis, obra original, datas e caso", () => {
  const sonda = (tipo: Parameters<typeof camposQueOModeloMostra>[0], n: typeof ABNT, caso?: string) => camposQueOModeloMostra(tipo, n.perfil, montarCom(n), caso);

  it("os papéis do livro: os dois estilos escrevem o tradutor e o ilustrador", async () => {
    for (const n of [ABNT, APA]) {
      const m = await sonda("livro", n);
      expect(m.has("papel:tradutor")).toBe(true);
      expect(m.has("papel:ilustrador")).toBe(true);
    }
  });

  it("a obra original: a APA a escreve, e a ABNT, não (a dica avisa quem preencheu)", async () => {
    expect((await sonda("livro", APA)).has("original")).toBe(true);
    expect((await sonda("livro", ABNT)).has("original")).toBe(false);
    // Um tipo sem tradutor não tem obra original para sondar.
    expect((await sonda("site", APA)).has("original")).toBe(false);
  });

  it("a patente: a ABNT escreve o depositante, o titular, o procurador e a data do depósito; a APA, nenhum", async () => {
    const abnt = await sonda("patente", ABNT);
    for (const k of ["papel:depositante", "papel:titular", "papel:procurador", "data:dataDoDeposito"] as const) expect(abnt.has(k), k).toBe(true);
    const apa = await sonda("patente", APA);
    for (const k of ["papel:depositante", "papel:titular", "papel:procurador", "data:dataDoDeposito"] as const) expect(apa.has(k), k).toBe(false);
  });

  it("a data do julgamento sai nas duas normas e só existe na jurisprudência", async () => {
    for (const n of [ABNT, APA]) {
      expect((await sonda("jurisprudencia", n)).has("data:dataDoJulgamento")).toBe(true);
      expect((await sonda("livro", n)).has("data:dataDoJulgamento")).toBe(false);
    }
  });

  it("os papéis valem no caso do tipo: a direção, no filme e no vídeo; o compositor, só na música", async () => {
    expect((await sonda("filme-e-video", ABNT, "filme")).has("papel:diretor")).toBe(true);
    const musica = await sonda("documento-sonoro", ABNT, "música");
    expect(musica.has("papel:compositor")).toBe(true);
    const podcast = await sonda("documento-sonoro", ABNT, "podcast");
    expect(podcast.has("papel:compositor")).toBe(false);
    expect(podcast.has("papel:apresentador")).toBe(true);
  });

  it("o caso do tipo conta quando trocar de caso muda a referência", async () => {
    // A ABNT escreve a entrevista de outro jeito que a carta; no filme e no vídeo, igual. Na APA é ao contrário.
    expect((await sonda("entrevista-e-correspondencia", ABNT, "entrevista")).has("caso")).toBe(true);
    expect((await sonda("filme-e-video", ABNT, "filme")).has("caso")).toBe(false);
    expect((await sonda("filme-e-video", APA, "filme")).has("caso")).toBe(true);
    // O tipo sem casos nunca tem "caso".
    expect((await sonda("livro", ABNT)).has("caso")).toBe(false);
  });
});

describe("o que faz falta", () => {
  it("os complementos vazios não são falta; o resto é", () => {
    for (const k of ["subtitulo", "publicacao.subtitulo", "edicao", "numeroEletronico", "notas"] as const) expect(fazFalta("livro", k), k).toBe(false);
    for (const k of ["cidade", "editora", "paginas", "publicacao.titulo", "publicacao.volume"] as const) expect(fazFalta("livro", k), k).toBe(true);
  });

  it("o endereço só faz falta nas obras da internet", () => {
    expect(fazFalta("livro", "url")).toBe(false);
    expect(fazFalta("artigo", "url")).toBe(false);
    for (const t of ["site", "noticia", "rede-social"] as const) expect(fazFalta(t, "url"), t).toBe(true);
  });
});

describe("o estilo do formulário", () => {
  it("guarda a conta por tipo e por estilo, e uma conta que falha não fica guardada", async () => {
    let chamadas = 0;
    let norma = ABNT;
    const estilo = estiloDoFormulario(
      () => norma,
      async (csl, itens) => {
        chamadas++;
        return montarLista(csl, itens);
      },
    );
    await estilo.camposMostrados("livro");
    const depoisDaPrimeira = chamadas;
    await estilo.camposMostrados("livro");
    expect(chamadas).toBe(depoisDaPrimeira);
    // Outro estilo é outra conta.
    norma = APA;
    expect((await estilo.camposMostrados("livro")).has("cidade")).toBe(false);
    expect(chamadas).toBeGreaterThan(depoisDaPrimeira);

    let falha = true;
    const quebrado = estiloDoFormulario(
      () => ABNT,
      async (csl, itens) => {
        if (falha) throw new Error("o motor parou");
        return montarLista(csl, itens);
      },
    );
    await expect(quebrado.camposMostrados("livro")).rejects.toThrow("o motor parou");
    falha = false;
    expect((await quebrado.camposMostrados("livro")).has("cidade")).toBe(true);
  });

  it("monta a obra com a norma de agora", async () => {
    let norma = ABNT;
    const estilo = estiloDoFormulario(
      () => norma,
      async (csl, itens) => montarLista(csl, itens),
    );
    const r = esbocoDaReferencia(livro(), aqui)!;
    expect(textoDosPedacos((await estilo.montar([r]))[0])).toMatch(/^MARTÍN-BARÓ/);
    norma = APA;
    expect(textoDosPedacos((await estilo.montar([r]))[0])).toMatch(/^Martín-Baró, I\./);
  });
});

// R8g, linha 73: a coluna "Como fica na lista" da janela "Nova obra" mostra, apagada, uma obra de exemplo do tipo escolhido.
describe("a obra de exemplo de cada tipo", () => {
  it("todo tipo do formulário tem uma, que o estilo monta, com o nome do título daquele tipo e sem “Amostra” no meio", async () => {
    for (const tipo of TIPOS_NO_FORMULARIO) {
      const obra = obraDeExemploDoTipo(tipo, undefined, null);
      expect(obra, tipo).not.toBeNull();
      const [pedacos] = await obrasNoEstilo([obra!], ABNT.perfil, montarCom(ABNT));
      const texto = textoDosPedacos(pedacos).toLocaleLowerCase("pt-BR");
      expect(texto, tipo).toContain(TITULO_DE_EXEMPLO[tipo].toLocaleLowerCase("pt-BR"));
      expect(texto, tipo).not.toMatch(/amostra/i);
    }
  });

  // R14c (24): só os dados comuns do tipo; nada que não sai junto (tradução e original num artigo).
  it("leva só os dados comuns: o artigo sem tradução, sem número eletrônico e sem subtítulo", async () => {
    const [artigo] = await obrasNoEstilo([obraDeExemploDoTipo("artigo", undefined, null)!], ABNT.perfil, montarCom(ABNT));
    const texto = textoDosPedacos(artigo);
    expect(texto).toContain("Título do artigo");
    expect(texto).toContain("Psicologia em Estudo");
    expect(texto).toContain("DOI");
    expect(texto).toContain("Disponível em");
    expect(texto).not.toMatch(/Tradução|Originalmente|e2024017|O que vem depois/);
    const [livro] = await obrasNoEstilo([obraDeExemploDoTipo("livro", undefined, null)!], ABNT.perfil, montarCom(ABNT));
    expect(textoDosPedacos(livro)).toContain("Vozes");
    expect(textoDosPedacos(livro)).not.toMatch(/Disponível|DOI|Tradução|2\. ed/);
    const [capitulo] = await obrasNoEstilo([obraDeExemploDoTipo("capitulo", undefined, null)!], ABNT.perfil, montarCom(ABNT));
    expect(textoDosPedacos(capitulo)).toContain("Título do livro");
  });

  it("segue o tipo escolhido: o livro leva a editora; o artigo, a revista", async () => {
    const [livroPronto] = await obrasNoEstilo([obraDeExemploDoTipo("livro", undefined, null)!], ABNT.perfil, montarCom(ABNT));
    const [artigoPronto] = await obrasNoEstilo([obraDeExemploDoTipo("artigo", undefined, null)!], ABNT.perfil, montarCom(ABNT));
    expect(textoDosPedacos(livroPronto)).not.toEqual(textoDosPedacos(artigoPronto));
    expect(textoDosPedacos(artigoPronto)).toMatch(/v\.|n\./);
  });
});
