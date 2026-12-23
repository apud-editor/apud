import { describe, expect, it } from "vitest";
import type { BlocoDeFora, PedacoDeFora } from "./forma";
import { juntarAsIdentificacoes, separarAAbertura, tirarOTituloDaLista } from "./secoes";

const t = (texto: string, marcas?: ("negrito" | "italico")[]): PedacoDeFora[] => [{ tipo: "texto", texto, ...(marcas ? { marcas } : {}) }];
const titulo = (texto: string, nivel = 1): BlocoDeFora => ({ tipo: "titulo", nivel, conteudo: t(texto) });
const par = (texto: string): BlocoDeFora => ({ tipo: "paragrafo", conteudo: t(texto) });
const citacao = (texto: string): BlocoDeFora => ({ tipo: "citacaoLonga", paragrafos: [t(texto)] });
const nomes = (blocos: BlocoDeFora[]) => blocos.map((b) => (b.tipo === "titulo" || b.tipo === "paragrafo" ? `${b.tipo}:${b.conteudo.map((p) => (p.tipo === "texto" ? p.texto : "")).join("")}` : b.tipo));

describe("separarAAbertura", () => {
  it("o resumo termina nas palavras-chave: o texto sem título que vem depois (a introdução da APA) fica no corpo", () => {
    const r = separarAAbertura([titulo("Abstract"), par("Este artigo analisa."), par("Keywords: a; b"), par("A introdução, sem título."), titulo("Metodologia")]);
    expect(r.abertura).toEqual([{ tipo: "resumo", idioma: "en", paragrafos: [t("Este artigo analisa.")], palavrasChave: ["a", "b"] }]);
    expect(nomes(r.blocos)).toEqual(["paragrafo:A introdução, sem título.", "titulo:Metodologia"]);
  });

  it("depois dessa sobra, um título da Abertura no meio do texto não é mais da Abertura", () => {
    const r = separarAAbertura([titulo("Resumo"), par("Texto."), par("Palavras-chave: x"), par("Corpo."), titulo("Agradecimentos"), par("Obrigado.")]);
    expect(r.abertura.map((a) => a.tipo)).toEqual(["resumo"]);
    expect(nomes(r.blocos)).toEqual(["paragrafo:Corpo.", "titulo:Agradecimentos", "paragrafo:Obrigado."]);
  });

  it("a epígrafe que vem depois dos agradecimentos (uma citação longa, sem título) fica no alto do texto, e a Abertura continua a ser lida", () => {
    const r = separarAAbertura([titulo("AGRADECIMENTOS"), par("Ao orientador."), citacao("Uma frase. — Autor"), titulo("RESUMO"), par("Texto."), par("Palavras-chave: x"), titulo("Introdução")]);
    expect(r.abertura.map((a) => a.tipo)).toEqual(["agradecimentos", "resumo"]);
    expect(nomes(r.blocos)).toEqual(["citacaoLonga", "titulo:Introdução"]);
  });

  it("uma seção com outra coisa dentro (uma tabela num resumo) não é da Abertura, e dali em diante nada sai", () => {
    const r = separarAAbertura([titulo("Resumo"), par("Texto."), { tipo: "tabela", linhas: [[{ conteudo: [t("a")] }]], cabecalho: 0 }, titulo("Agradecimentos"), par("Obrigado.")]);
    expect(r.abertura).toEqual([]);
    expect(r.blocos).toHaveLength(5);
  });
});

describe("a lista de referências e as figuras", () => {
  it("o título 'Referências' antes da lista {#refs} sai", () => {
    expect(nomes(tirarOTituloDaLista([par("a"), titulo("Referências"), { tipo: "listaDeReferencias" }]))).toEqual(["paragrafo:a", "listaDeReferencias"]);
  });

  it("a identificação em cima da figura entra no título dela quando é igual ao texto da imagem", () => {
    const figura: BlocoDeFora = { tipo: "figura", imagem: { formato: "png", dados: "AA==" }, titulo: t("Fluxo do serviço") } as unknown as BlocoDeFora;
    const r = juntarAsIdentificacoes([par("Figura 1 – Fluxo do serviço"), figura, par("Fonte: autores")]);
    expect(nomes(r)).toEqual(["figura", "paragrafo:Fonte: autores"]);
  });

  it("o título da figura fica com o itálico, o sublinhado e a nota que a identificação traz (R15a)", () => {
    const figura: BlocoDeFora = { tipo: "figura", titulo: t("Fluxo do serviço") } as unknown as BlocoDeFora;
    const nota: PedacoDeFora = { tipo: "nota", conteudo: [t("Uma nota.")] } as unknown as PedacoDeFora;
    const escrito: PedacoDeFora[] = [{ tipo: "texto", texto: "Fluxo do " }, { tipo: "texto", texto: "serviço", marcas: ["italico", "sublinhado"] }, nota];
    const emUmaLinha: BlocoDeFora = { tipo: "paragrafo", conteudo: [{ tipo: "texto", texto: "Figura 1 – Fluxo do " }, ...escrito.slice(1)] };
    const emDuas: BlocoDeFora[] = [par("Figura 1"), { tipo: "paragrafo", conteudo: escrito }];
    for (const blocos of [[emUmaLinha, figura], [figura, emUmaLinha], [...emDuas, figura], [figura, ...emDuas]]) expect(juntarAsIdentificacoes(blocos)).toEqual([{ ...figura, titulo: escrito }]);
  });
});
