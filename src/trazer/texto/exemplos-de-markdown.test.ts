// @vitest-environment jsdom
// O Markdown dos programas de fora (16c): os exemplos de testes/markdown (Obsidian, Typora, Google Docs e Notion),
// o que o Pandoc escreve no alto (YAML), as citações `[@chave]` ligadas ao .bib e a lista `{#refs}`.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { textoSimples, type Bloco, type Citacao } from "../../documento/modelo";
import type { ArquivoDeApoio } from "./apoio";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "./abrir";
import { AVISO_DO_SUMARIO_ESCRITO } from "./reconhecer";
import { sugestaoNaTela } from "./conferencia";

const PASTA = join(__dirname, "..", "..", "..", "testes", "markdown");
const doDisco = (caminho: string) => new Uint8Array(readFileSync(join(PASTA, caminho)));
const bytes = (t: string) => new TextEncoder().encode(t);
const apoioDe = (caminho: string, dados: Uint8Array | string): ArquivoDeApoio => ({ caminho, ler: async () => (typeof dados === "string" ? bytes(dados) : dados) });

async function abrir(nome: string, dados: Uint8Array, apoio: ArquivoDeApoio[] = []): Promise<ArquivoAberto> {
  const r = await abrirArquivo(nome, dados, { apoio });
  if ("erro" in r) throw new Error(r.erro);
  return r;
}

const rotulos = (r: ArquivoAberto, grupo: "simples" | "naoVeio") => r.trazido.conferencia[grupo].map((l) => l.rotulo);
const tipos = (blocos: Bloco[]) => blocos.map((b) => (b.tipo === "titulo" ? `h${b.nivel}:${textoSimples(b.trechos)}` : b.tipo));
const citacoesDe = (blocos: Bloco[]): Citacao[] => {
  const achadas: Citacao[] = [];
  const andar = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(andar);
    else if (x && typeof x === "object") {
      const c = (x as { citacao?: Citacao }).citacao;
      if (c) achadas.push(c);
      else Object.values(x).forEach(andar);
    }
  };
  andar(blocos);
  return achadas;
};

describe("os exemplos de fora", () => {
  it("a nota do Obsidian: o que é do Obsidian é lido ou avisado, e nada some em silêncio", async () => {
    const r = await abrir("obsidian-nota.md", doDisco("obsidian-nota.md"));
    expect(r.titulo).toBe("Acolhimento no estágio");
    expect(r.trazido.dados).toEqual({ titulo: "Acolhimento no estágio" });
    expect(tipos(r.trazido.blocos)).toEqual([
      "h1:Acolhimento no estágio",
      "citacaoLonga", // o callout
      "paragrafo",
      "paragrafo",
      "h2:Mapa",
      "lista",
      "h2:Equação",
      "equacao",
      "paragrafo",
    ]);
    const textos = r.trazido.blocos.flatMap((b) => (b.tipo === "paragrafo" ? [textoSimples(b.trechos)] : []));
    // O [[link]] fica com o nome, o [[link|apelido]] com o apelido, o ==destaque== e o ^id perdem a marca, o %%comentário%% sai.
    expect(textos[0]).toBe("O acolhimento começa antes da consulta, como mostra Silva 2019 e o trabalho de Lima.");
    expect(textos[1]).toBe("Uma ideia importante aqui, com um bloco que dá para referenciar.");
    expect(rotulos(r, "naoVeio")).toEqual(
      expect.arrayContaining(["Dado do alto do arquivo que o programa não tem", "Comentário", "Nota incorporada de outro arquivo", "Imagem (insira pela Figura)"]),
    );
    expect(rotulos(r, "naoVeio")).not.toContain("Equação");
    expect(rotulos(r, "simples")).toEqual(["Destaque do Obsidian (entrou como citação longa)"]);
  });

  it("o Typora: com a imagem junto (a pasta assets), a figura entra; sem ela, fica avisado onde estava", async () => {
    const sem = await abrir("typora.md", doDisco("typora.md"));
    expect(sem.trazido.imagens).toHaveLength(0);
    expect(sem.trazido.conferencia.naoVeio).toEqual([
      // O [TOC] do Typora sai, como o sumário escrito (16f-2): o Apud monta o dele.
      { rotulo: AVISO_DO_SUMARIO_ESCRITO, ocorrencias: [{ detalhe: "[TOC]" }] },
      { rotulo: "Imagem (insira pela Figura)", ocorrencias: [{ detalhe: "assets/pixel.png (não está na pasta)", perto: expect.any(String) }] },
    ]);
    const com = await abrir("typora.md", doDisco("typora.md"), [apoioDe("assets/pixel.png", doDisco("pixel.png"))]);
    expect(com.trazido.imagens).toHaveLength(1);
    expect(com.trazido.conferencia.naoVeio).toEqual([{ rotulo: AVISO_DO_SUMARIO_ESCRITO, ocorrencias: [{ detalhe: "[TOC]" }] }]);
    expect(tipos(com.trazido.blocos)).toEqual(["h1:Relatório de estágio", "paragrafo", "lista", "tabela", "figura", "codigo", "paragrafo"]);
    const tabela = com.trazido.blocos.find((b) => b.tipo === "tabela");
    expect(tabela?.tipo === "tabela" && tabela.linhas.map((l) => l.map(textoSimples))).toEqual([["Dia", "Atividade"], ["Segunda", "Acolhimento"], ["Terça", "Reunião de equipe"]]);
  });

  it("o Google Docs: a imagem vem dentro do arquivo (data:) e os caracteres escapados voltam ao normal", async () => {
    const r = await abrir("google-docs.md", doDisco("google-docs.md"));
    expect(r.titulo).toBe("google docs");
    expect(r.trazido.imagens).toHaveLength(1);
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
    const textos = r.trazido.blocos.flatMap((b) => (b.tipo === "paragrafo" ? [textoSimples(b.trechos)] : []));
    expect(textos).toEqual(["Texto com negrito e itálico e uma imagem no meio:", "Fim do relatório.", "[1] Referência escrita à mão."]);
  });

  it("o Notion: o .zip da exportação (a pasta com o mesmo nome do .md, endereços com %20) traz a imagem; o código do nome não vira título", async () => {
    const nome = "Relatório de estágio 0a1b2c3d4e5f60718293a4b5c6d7e8f9";
    const zip = zipSync({ [`${nome}.md`]: doDisco(`notion/${nome}.md`), [`${nome}/visitas.png`]: doDisco(`notion/${nome}/visitas.png`) });
    const r = await abrir("Export-1234.zip", zip);
    expect(r.titulo).toBe("Relatório de estágio");
    expect(r.trazido.imagens).toHaveLength(1);
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
    // As propriedades do Notion ("Created: …", "Tags: …") entram uma por linha, e a conferência sugere tirá-las (16f-2).
    expect(tipos(r.trazido.blocos)).toEqual(["h1:Relatório de estágio", "paragrafo", "paragrafo", "paragrafo", "figura", "lista", "citacaoLonga"]);
    const tirar = r.trazido.conferencia.sugestoes.find((s) => s.tipo === "tirar")!;
    expect(sugestaoNaTela(tirar)).toEqual({ rotulo: "Propriedades do Notion (saem do texto)", texto: "Created: December 1, 2026 9:00 AM; Tags: estágio" });
    expect(tipos(comAsSugestoes(r, [tirar]).trazido.blocos)).toEqual(["h1:Relatório de estágio", "paragrafo", "figura", "lista", "citacaoLonga"]);
  });
});

const BIB = `@book{silva2020,
  author = {Silva, Ana},
  title = {O livro da escuta},
  year = {2020},
  publisher = {Editora Aurora},
  address = {São Paulo}
}
@article{lima2018,
  author = {Lima, João and Souza, Maria},
  title = {Um artigo sobre acolhimento},
  journal = {Revista de Saúde},
  year = {2018},
  volume = {3},
  pages = {10--20}
}
`;

describe("o Pandoc: o YAML, as citações e a lista", () => {
  const CABECALHO = `---
title: "O acolhimento em saúde mental"
subtitle: "um relato"
author:
  - Ana Beatriz Souza
  - Carlos Eduardo Lima
date: "2026-11-30"
lang: "pt-BR"
instituicao: "Universidade do Vale do Itajaí"
curso: "Psicologia"
orientador: "Profa. Dra. Marta Ribeiro"
coorientador:
  - "Carla Mendes"
  - "Rui Prado"
cidade: "Itajaí"
bibliography: "trabalho.bib"
---
`;
  const TEXTO = `${CABECALHO}
# Resumo

Este trabalho relata uma experiência.

*Palavras-chave:* acolhimento; saúde mental.

# Introdução

O acolhimento é o primeiro cuidado [@silva2020, p. 15]. Segundo @lima2018 [p. 12], ele começa antes. Ver também [@silva2020; @lima2018].

# Referências

::: {#refs}
:::
`;

  it("o YAML do alto volta para os dados do trabalho, e o resumo para a Abertura", async () => {
    const r = await abrir("trabalho.md", bytes(TEXTO), [apoioDe("trabalho.bib", BIB)]);
    expect(r.trazido.dados).toEqual({
      titulo: "O acolhimento em saúde mental",
      subtitulo: "um relato",
      autores: ["Ana Beatriz Souza", "Carlos Eduardo Lima"],
      ano: 2026,
      dataDeEntrega: { ano: 2026, mes: 11, dia: 30 },
      idioma: "pt-BR",
      instituicao: "Universidade do Vale do Itajaí",
      curso: "Psicologia",
      orientador: "Profa. Dra. Marta Ribeiro",
      coorientadores: ["Carla Mendes", "Rui Prado"],
      cidade: "Itajaí",
    });
    expect(r.trazido.abertura.map((b) => b.tipo)).toEqual(["resumo"]);
    const resumo = r.trazido.abertura[0];
    expect(resumo.tipo === "resumo" && [resumo.idioma, resumo.palavrasChave]).toEqual(["pt-BR", ["acolhimento", "saúde mental"]]);
    expect(tipos(r.trazido.blocos)).toEqual(["h1:Introdução", "paragrafo", "referencias"]);
  });

  it("as citações [@chave, p. 15] ficam ligadas às obras do .bib ao lado, com o localizador, e a lista {#refs} vira a lista de referências", async () => {
    const r = await abrir("trabalho.md", bytes(TEXTO), [apoioDe("trabalho.bib", BIB)]);
    const citacoes = citacoesDe(r.trazido.blocos);
    expect(citacoes.map((c) => c.tipo)).toEqual(["parenteses", "narrativa", "parenteses"]);
    const primeira = citacoes[0];
    expect(primeira.tipo === "parenteses" && primeira.obras).toHaveLength(1);
    expect(primeira.tipo === "parenteses" && primeira.obras[0].localizador).toEqual({ tipo: "pagina", valor: "15" });
    expect(citacoes[2].tipo === "parenteses" && citacoes[2].obras).toHaveLength(2);
    expect(r.trazido.referencias).toHaveLength(2);
    expect(r.trazido.referencias.map((x) => x.tipo).sort()).toEqual(["artigo", "livro"]);
    expect(r.trazido.conferencia.reconhecido.citacoes).toBe(3);
    expect(r.trazido.conferencia.reconhecido.listasDeReferencias).toBe(1);
    expect(r.trazido.conferencia.naoVeio).toEqual([]);
    // As citações apontam para as referências que o trabalho novo leva.
    const ids = new Set(r.trazido.referencias.map((x) => x.id));
    for (const c of citacoes) if (c.tipo === "parenteses") for (const o of c.obras) expect(ids.has(o.referencia)).toBe(true);
  });

  it("o .bib dentro do .zip (o que o Apud exporta) vale como o ao lado, achado pelo `bibliography` do YAML", async () => {
    const zip = zipSync({ "Meu trabalho/Meu trabalho.md": bytes(TEXTO.replace("trabalho.bib", "Meu trabalho.bib")), "Meu trabalho/Meu trabalho.bib": bytes(BIB) });
    const r = await abrir("Meu trabalho.zip", zip);
    expect(r.trazido.referencias).toHaveLength(2);
    expect(citacoesDe(r.trazido.blocos)).toHaveLength(3);
  });

  it("sem `bibliography`, todos os .bib que vieram junto valem", async () => {
    const r = await abrir("trabalho.md", bytes(TEXTO.replace('bibliography: "trabalho.bib"\n', "")), [apoioDe("refs/minhas obras.bib", BIB)]);
    expect(r.trazido.referencias).toHaveLength(2);
  });

  it("sem o .bib, as citações entram como texto (o que o Pandoc escreveu) e a conferência avisa", async () => {
    const r = await abrir("trabalho.md", bytes(TEXTO));
    expect(citacoesDe(r.trazido.blocos)).toEqual([]);
    expect(r.trazido.referencias).toEqual([]);
    const intro = r.trazido.blocos.find((b) => b.tipo === "paragrafo");
    expect(intro?.tipo === "paragrafo" && textoSimples(intro.trechos)).toContain("[@silva2020, p. 15]");
    expect(JSON.stringify(r.trazido.conferencia)).toMatch(/\.bib/);
  });

  it("a chave que não está no .bib fica como texto, com aviso, e as outras ligam", async () => {
    const r = await abrir("trabalho.md", bytes(`Um [@silva2020] e um [@naoexiste2000].\n\nOutro [@lima2018].\n`), [apoioDe("a.bib", BIB)]);
    expect(citacoesDe(r.trazido.blocos)).toHaveLength(2);
    const p = r.trazido.blocos[0];
    expect(p.tipo === "paragrafo" && textoSimples(p.trechos)).toContain("[@naoexiste2000]");
    expect(JSON.stringify(r.trazido.conferencia)).toContain("naoexiste2000");
  });

  it("um e-mail, um @usuário e um \\[@x] escapado não são citações", async () => {
    const r = await abrir("trabalho.md", bytes("Escreva para ana@exemplo.org ou @ana_s e veja \\[@silva2020].\n"), [apoioDe("a.bib", BIB)]);
    expect(citacoesDe(r.trazido.blocos)).toEqual([]);
    expect(r.trazido.referencias).toEqual([]);
  });
});
