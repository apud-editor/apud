import { describe, expect, it } from "vitest";
import { citacoesNaOrdem, contarTexto, contarTrabalho, type EntradaDaContagem } from "./contagem";
import type { Bloco, Citacao, NotaDeRodape, Resumo, Trecho, TrechoDeTexto } from "./modelo";

const t = (texto: string): TrechoDeTexto => ({ texto });
const par = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [t(texto)] });
const tit = (nivel: 1 | 2 | 3 | 4 | 5, texto: string): Bloco => ({ tipo: "titulo", nivel, trechos: [t(texto)] });
const cit = (texto: string): Citacao => ({ tipo: "sem-referencia", texto });
const nota = (...trechos: NotaDeRodape["trechos"]): Trecho => ({ nota: { trechos } });
const resumo = (idioma: string, texto: string, palavrasChave: string[] = []): Resumo => ({ tipo: "resumo", idioma, paragrafos: [[{ texto }]], palavrasChave });

function entrada(blocos: Bloco[], resto: Partial<EntradaDaContagem> = {}): EntradaDaContagem {
  return {
    abertura: { blocos: [] },
    blocos,
    titulo: "O acolhimento",
    citacao: (c) => ({ corpo: c.tipo === "sem-referencia" ? `(${c.texto})` : "(X, 2020)" }),
    referenciaCruzada: () => "Tabela 2",
    rotuloDoResumo: (r) => (r.idioma === "en" ? "Abstract" : "Resumo"),
    referencias: null,
    ...resto,
  };
}
const linha = (c: ReturnType<typeof contarTrabalho>, id: string) => c.linhas.find((l) => l.id === id);

describe("contarTexto", () => {
  it("conta as palavras entre espaços: hífen e número valem uma palavra; o espaço sem quebra separa", () => {
    expect(contarTexto("guarda-chuva 2020 não vale").palavras).toBe(4);
  });
  it("conta os caracteres com e sem espaços, pelas letras (acento e emoji são um só)", () => {
    expect(contarTexto("ação é").caracteres).toBe(6);
    expect(contarTexto("ação é").semEspacos).toBe(5);
    expect(contarTexto("a 😀").caracteres).toBe(3);
  });
  it("vazio ou só espaços não tem nada", () => {
    expect(contarTexto("  \n ")).toEqual({ palavras: 0, caracteres: 0, semEspacos: 0 });
  });
  it("espaços repetidos contam uma vez", () => {
    expect(contarTexto("a   b").caracteres).toBe(3);
  });
});

describe("contarTrabalho: o Texto", () => {
  it("soma títulos, parágrafos, listas, citações longas, legendas e células", () => {
    const c = contarTrabalho(
      entrada([
        tit(1, "Introdução"),
        par("um dois três"),
        { tipo: "lista", sequencia: false, itens: [{ trechos: [t("item um")] }, { trechos: [t("item dois")], subitens: [{ trechos: [t("sub")] }] }] },
        { tipo: "citacaoLonga", paragrafos: [[t("fala longa aqui")]] },
        { tipo: "tabela", titulo: [t("Resultados")], fonte: [t("elaborado")], linhas: [[[t("a")], [t("b")]]], cabecalho: 0 },
      ] as Bloco[]),
    );
    // título 1; parágrafo 3; lista 2 + 2 + 1; citação longa 3; tabela: título 1, fonte 1, células 2
    expect(c.texto.palavras).toBe(1 + 3 + (2 + 2 + 1) + 3 + (1 + 1 + 2));
  });

  it("a citação conta pelo texto que mostra; a referência cruzada, pelo rótulo", () => {
    const c = contarTrabalho(entrada([{ tipo: "paragrafo", trechos: [t("veja "), { citacao: cit("Silva e Souza, 2020, p. 3") }, t(" e "), { referenciaCruzada: { alvo: "x" } }] }]));
    // "veja" 1; "(Silva e Souza, 2020, p. 3)" 6; "e" 1; "Tabela 2" 2
    expect(c.texto.palavras).toBe(1 + 6 + 1 + 2);
  });

  it("blocos soltos antes do primeiro título entram no Texto", () => {
    const c = contarTrabalho(entrada([par("antes de tudo"), tit(1, "Começo"), par("depois")]));
    expect(c.texto.palavras).toBe(3 + 1 + 1);
  });

  it("a numeração automática dos títulos não conta (não é texto escrito)", () => {
    expect(contarTrabalho(entrada([tit(2, "Método"), par("Foi assim.")])).texto.palavras).toBe(3);
  });

  it("os textos guardados da Abertura não entram em nada", () => {
    const c = contarTrabalho({ ...entrada([par("só isto")]), abertura: { blocos: [], guardados: [resumo("pt-BR", "guardado e fora")] } as never });
    expect(c.total.palavras).toBe(2);
  });
});

describe("contarTrabalho: as notas", () => {
  it("o texto da nota fica em Notas, e não no Texto", () => {
    const c = contarTrabalho(entrada([{ tipo: "paragrafo", trechos: [t("corpo do texto"), nota(t("nota longa da pessoa")), t(" fim")] }]));
    expect(c.texto.palavras).toBe(3 + 1);
    expect(linha(c, "notas")?.palavras).toBe(4);
  });

  it("a citação de dentro da nota conta como texto da nota", () => {
    const c = contarTrabalho(entrada([{ tipo: "paragrafo", trechos: [t("corpo"), nota(t("ver "), { citacao: cit("Silva, 2020") })] }]));
    expect(linha(c, "notas")?.palavras).toBe(1 + 2);
    expect(c.texto.palavras).toBe(1);
  });

  it("a nota que o Apud monta para a citação conta em Notas, e o que fica no texto, no Texto", () => {
    const c = contarTrabalho(entrada([{ tipo: "paragrafo", trechos: [t("diz"), { citacao: cit("x") }] }], { citacao: () => ({ corpo: "", nota: "SILVA, 2020, p. 3." }) }));
    expect(c.texto.palavras).toBe(1);
    expect(linha(c, "notas")?.palavras).toBe(4);
  });
});

describe("contarTrabalho: os capítulos", () => {
  it("cada título de nível 1 abre um capítulo, que vai até o próximo; o Texto continua inteiro", () => {
    const c = contarTrabalho(entrada([par("solto"), tit(1, "Um"), par("a b"), tit(2, "Sub"), par("c"), tit(1, "Dois"), par("d e f")]));
    const caps = c.linhas.filter((l) => l.recuada);
    expect(caps.map((l) => [l.rotulo, l.palavras])).toEqual([
      ["Um", 1 + 2 + 1 + 1],
      ["Dois", 1 + 3],
    ]);
    expect(c.texto.palavras).toBe(1 + 1 + 2 + 1 + 1 + 1 + 3);
  });

  it("o total não repete os capítulos", () => {
    const c = contarTrabalho(entrada([tit(1, "Um"), par("a b")]));
    expect(c.total.palavras).toBe(3);
  });

  it("sem título de nível 1, não há capítulos", () => {
    expect(contarTrabalho(entrada([tit(2, "Só nível dois"), par("x")])).linhas.some((l) => l.recuada)).toBe(false);
  });
});

describe("contarTrabalho: as partes depois do texto", () => {
  const blocos = [
    tit(1, "Corpo"),
    par("texto do corpo"),
    { tipo: "referencias" },
    { tipo: "apendice", trechos: [t("Questionário")] },
    par("pergunta um dois"),
    tit(2, "Dentro do apêndice"),
    { tipo: "apendice", trechos: [t("Roteiro")] },
    par("roteiro"),
    { tipo: "anexo", trechos: [t("Autorização")] },
    par("termo"),
  ] as Bloco[];

  it("cada apêndice e cada anexo é uma linha, com a letra e o título", () => {
    const c = contarTrabalho(entrada(blocos));
    expect(c.linhas.filter((l) => l.id.startsWith("parte-")).map((l) => [l.rotulo, l.palavras])).toEqual([
      ["Apêndice A: Questionário", 1 + 3 + 3],
      ["Apêndice B: Roteiro", 1 + 1],
      ["Anexo A: Autorização", 1 + 1],
    ]);
  });

  it("o que está nas partes não entra no Texto nem nos capítulos", () => {
    const c = contarTrabalho(entrada(blocos));
    expect(c.texto.palavras).toBe(1 + 3);
    expect(c.linhas.filter((l) => l.recuada)).toHaveLength(1);
  });

  it("o glossário fecha o apêndice e ganha linha própria, só quando existe", () => {
    const sem = contarTrabalho(entrada([par("a")]));
    expect(linha(sem, "glossario")).toBeUndefined();
    const com = contarTrabalho(entrada([{ tipo: "apendice", trechos: [t("A")] }, { tipo: "glossario", termos: [{ termo: [{ texto: "sigla" }], definicao: [t("significado da sigla")] }] }, par("depois do glossário")] as Bloco[]));
    expect(linha(com, "glossario")?.palavras).toBe(1 + 3);
    expect(linha(com, "parte-0")?.palavras).toBe(1);
    expect(com.texto.palavras).toBe(3);
  });

  it("com a lista ao fim de cada capítulo (vários blocos de referências), o texto depois da primeira lista continua no Texto", () => {
    const c = contarTrabalho(entrada([tit(1, "Um"), par("a"), { tipo: "referencias" }, tit(1, "Dois"), par("b c"), { tipo: "referencias" }] as Bloco[]));
    expect(c.texto.palavras).toBe(1 + 1 + 1 + 2);
  });
});

describe("contarTrabalho: os resumos e as referências", () => {
  it("cada resumo e abstract é uma linha, só com o texto (sem título e sem palavras-chave)", () => {
    const c = contarTrabalho({ ...entrada([par("x")]), abertura: { blocos: [{ ...resumo("pt-BR", "um resumo curto", ["a", "b"]), titulo: "Título em português" }, resumo("en", "a short abstract here")] } });
    expect(c.linhas.slice(0, 2).map((l) => [l.rotulo, l.palavras])).toEqual([
      ["Resumo", 3],
      ["Abstract", 4],
    ]);
  });

  it("o rótulo em caixa alta da folha ('RESUMO') aparece como 'Resumo'; um rótulo misto fica como está", () => {
    const rotulos = (rotuloDoResumo: (r: Resumo) => string) => contarTrabalho({ ...entrada([]), rotuloDoResumo, abertura: { blocos: [resumo("pt-BR", "x")] } }).linhas[0].rotulo;
    expect(rotulos(() => "RESUMO")).toBe("Resumo");
    expect(rotulos(() => "Abstract")).toBe("Abstract");
    expect(rotulos(() => "РЕЗЮМЕ")).toBe("Резюме");
    expect(rotulos(() => "123")).toBe("123");
  });

  it("a capa, o sumário e as outras folhas não contam", () => {
    const c = contarTrabalho({ ...entrada([par("x")]), abertura: { blocos: [{ tipo: "capa" }, { tipo: "sumario" }] as never } });
    expect(c.total.palavras).toBe(1);
  });

  it("as referências contam o texto de cada uma; sem lista no texto, a linha fica sem dados", () => {
    const com = contarTrabalho(entrada([par("x")], { referencias: ["SILVA, J. Título. 2020.", "SOUZA, M. Outro. 2019."] }));
    expect(linha(com, "referencias")?.palavras).toBe(8);
    expect(linha(com, "referencias")).not.toHaveProperty("semDados");
    const sem = contarTrabalho(entrada([par("x")]));
    expect(linha(sem, "referencias")).toMatchObject({ palavras: 0, semDados: true });
  });

  it("o total soma resumos, texto, notas, referências e partes", () => {
    const c = contarTrabalho({
      ...entrada([par("um dois"), { tipo: "paragrafo", trechos: [nota(t("nota aqui"))] }, { tipo: "anexo", trechos: [t("Anexo")] }] as Bloco[], { referencias: ["ref um"] }),
      abertura: { blocos: [resumo("pt-BR", "resumo de três")] },
    });
    expect(c.total.palavras).toBe(3 + 2 + 2 + 2 + 1);
  });
});

describe("citacoesNaOrdem", () => {
  it("lista as citações do texto e as de dentro das notas, na ordem de leitura", () => {
    const a = cit("a");
    const b = cit("b");
    const c = cit("c");
    const blocos: Bloco[] = [
      { tipo: "paragrafo", trechos: [{ citacao: a }, nota(t("x"), { citacao: b })] },
      { tipo: "tabela", titulo: [{ citacao: c }], fonte: [], linhas: [[[t("z")]]], cabecalho: 0 } as Bloco,
    ];
    expect(citacoesNaOrdem(blocos)).toEqual([a, b, c]);
  });

  // R27o-6 (item 54): o trabalho novo nasce com os títulos do roteiro, e marcava 28 palavras sem ninguém ter escrito nada.
  it("um título só conta quando há algo escrito embaixo dele", () => {
    expect(contarTrabalho(entrada([tit(1, "Introdução"), par(""), tit(2, "Objetivos"), par(""), tit(1, "Conclusão"), par("")])).texto.palavras).toBe(0);
    // O texto da seção de dentro vale também para o título de fora; o vizinho continua de fora.
    expect(contarTrabalho(entrada([tit(1, "Introdução"), tit(2, "Objetivos"), par("Um texto."), tit(2, "Justificativa"), tit(1, "Conclusão")])).texto.palavras).toBe(4);
  });

  it("a Abertura tem uma linha dela, que entra no Total e não no Texto", () => {
    const c = contarTrabalho(entrada([par("um dois")], { daAbertura: ["Maria da Silva", "____/____/______", ""] }));
    expect(c.linhas[0]).toMatchObject({ id: "abertura", rotulo: "Abertura", palavras: 3 });
    expect([c.texto.palavras, c.total.palavras]).toEqual([2, 5]);
    expect(contarTrabalho({ ...entrada([par("x")], { daAbertura: ["a"] }), abertura: { blocos: [resumo("pt-BR", "r")] } }).linhas[0].rotulo).toBe("Abertura, sem os resumos");
  });
});
