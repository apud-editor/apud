// Etapa 16d, os esqueletos de texto: o arquivo de texto (ler, escrever e os erros), os sete que vêm no Apud, o
// que "Salvar como esqueleto" guarda e a orientação das seções, que fica só na tela.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { aberturaDe, ehTituloRepetido } from "../documento/lista";
import type { Bloco, Documento } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoParaWordComLista } from "../word/com-lista";
import { esqueletosDaPessoa, esqueletosDoApud, textosDosEsqueletos } from "./disponiveis";
import { blocosDoEsqueleto, escreverEsqueleto, esqueletoDoTrabalho, lerEsqueleto, textoDoTitulo, VERSAO_DO_ARQUIVO_DE_ESQUELETO } from "./esqueleto";

const texto = (t: string) => [{ texto: t }];
const titulo = (nivel: 1 | 2 | 3 | 4 | 5, t: string, dica?: string): Bloco => ({ tipo: "titulo", nivel, trechos: texto(t), ...(dica ? { dica } : {}) });
const paragrafo = (t = ""): Bloco => ({ tipo: "paragrafo", trechos: t ? texto(t) : [] });

const EXEMPLO = `// um comentário
esqueleto: Estudo de caso
descrição: Para contar um caso.
ordem: 2

# Introdução
> Apresente o caso.

## Objetivos

@referências
`;

describe("o arquivo de um esqueleto", () => {
  it("lê o nome, a descrição, a ordem, os títulos com o nível, as orientações e a lista de referências", () => {
    const r = lerEsqueleto(EXEMPLO);
    if (!r.ok) throw new Error(r.erros.join("; "));
    expect(r.esqueleto).toEqual({
      nome: "Estudo de caso",
      descricao: "Para contar um caso.",
      ordem: 2,
      itens: [{ tipo: "secao", nivel: 1, titulo: "Introdução", dica: "Apresente o caso." }, { tipo: "secao", nivel: 2, titulo: "Objetivos" }, { tipo: "referencias" }],
    });
  });

  it("escrever e ler de volta dá o mesmo esqueleto (o arquivo da pessoa leva a versão do arquivo)", () => {
    const r = lerEsqueleto(EXEMPLO);
    if (!r.ok) throw new Error("não leu");
    const dele = lerEsqueleto(escreverEsqueleto(r.esqueleto, { daPessoa: true }));
    expect(dele).toEqual(r);
    expect(escreverEsqueleto(r.esqueleto, { daPessoa: true })).toContain(`versão do arquivo: ${VERSAO_DO_ARQUIVO_DE_ESQUELETO}`);
    expect(escreverEsqueleto(r.esqueleto)).not.toContain("versão do arquivo");
  });

  it("aceita o fim de linha do Windows e a marca de ordem de bytes", () => {
    const r = lerEsqueleto(`﻿${EXEMPLO.replace(/\n/g, "\r\n")}`);
    expect(r.ok).toBe(true);
  });

  it("cada problema volta em português, com o número da linha, e nada é aceito pela metade", () => {
    const erros = (t: string) => {
      const r = lerEsqueleto(t);
      return r.ok ? [] : r.erros;
    };
    expect(erros("esqueleto: A\n\n####### Fundo\n# Um")).toEqual(["Linha 3: os títulos vão do nível 1 ao 5 (de “#” a “#####”)."]);
    expect(erros("esqueleto: A\n#  \n# Um")).toEqual(["Linha 2: o título da seção está vazio."]);
    expect(erros("esqueleto: A\n> solta\n# Um")).toEqual(["Linha 2: a orientação (“> …”) vem logo depois do título da seção."]);
    expect(erros("esqueleto: A\n# Um\n> a\n> b")).toEqual(["Linha 4: cada seção tem uma orientação só."]);
    expect(erros("esqueleto: A\n# Um\n>")).toEqual(["Linha 3: a orientação está vazia."]);
    expect(erros("esqueleto: A\n# Um\nsoltinho")).toEqual(["Linha 3: não entendi. Um título começa com “#”, uma orientação com “>” e a lista de referências é “@referências”."]);
    expect(erros("esqueleto: A\ncor: azul\n# Um")).toEqual(["Linha 2: não conheço “cor:”. Os campos são esqueleto, descrição e ordem."]);
    expect(erros("esqueleto: A\n# Um\nordem: 3")).toEqual(["Linha 3: “ordem:” vem antes das seções, no alto do arquivo."]);
    expect(erros("# Um")).toEqual(["Falta o nome do esqueleto (a linha “esqueleto: …” no alto do arquivo)."]);
    expect(erros("esqueleto: A")).toEqual(["O esqueleto não tem nenhuma seção (uma linha “# Título”)."]);
    // Vários problemas: todos aparecem, na ordem.
    expect(erros("esqueleto: A\n#\nsoltinho")).toHaveLength(3);
  });

  it("um arquivo de uma versão mais nova do Apud é recusado, com o aviso", () => {
    const r = lerEsqueleto(`esqueleto: A\nversão do arquivo: ${VERSAO_DO_ARQUIVO_DE_ESQUELETO + 1}\n# Um`);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros[0]).toContain("versão mais nova do Apud");
  });

  it("os títulos viram blocos de verdade, cada um com um parágrafo vazio embaixo; a lista de referências entra se o trabalho não tem uma", () => {
    const r = lerEsqueleto(EXEMPLO);
    if (!r.ok) throw new Error("não leu");
    expect(blocosDoEsqueleto(r.esqueleto)).toEqual([titulo(1, "Introdução", "Apresente o caso."), paragrafo(), titulo(2, "Objetivos"), paragrafo(), { tipo: "referencias" }, paragrafo()]);
    expect(blocosDoEsqueleto(r.esqueleto, { semReferencias: true }).some((b) => b.tipo === "referencias")).toBe(false);
  });
});

describe("os sete esqueletos que vêm no Apud", () => {
  const arquivos = textosDosEsqueletos();
  const doApud = esqueletosDoApud();

  it("são sete, na ordem que o Francisco escolheu, e nenhum arquivo tem erro", () => {
    expect(arquivos).toHaveLength(7);
    for (const a of arquivos) {
      const r = lerEsqueleto(a.conteudo);
      expect(r.ok, `${a.nome}: ${r.ok ? "" : r.erros.join(" ")}`).toBe(true);
    }
    expect(doApud.map((e) => e.esqueleto.nome)).toEqual(["Estudo de caso", "Relato de experiência", "Artigo", "Projeto de pesquisa", "Resenha", "TCC (monografia)", "Fichamento"]);
    expect(doApud.every((e) => !e.daPessoa && e.id.startsWith("apud:"))).toBe(true);
  });

  it("cada seção tem uma orientação curta, de uma frase (menos a que só abre subseções), e cada esqueleto tem uma descrição", () => {
    for (const { esqueleto } of doApud) {
      expect(esqueleto.descricao, esqueleto.nome).toBeTruthy();
      esqueleto.itens.forEach((item, i) => {
        if (item.tipo !== "secao") return;
        const seguinte = esqueleto.itens[i + 1];
        if (seguinte?.tipo === "secao" && seguinte.nivel > item.nivel) {
          expect(item.dica, `${esqueleto.nome} › ${item.titulo} só abre subseções`).toBeUndefined();
          return;
        }
        expect(item.dica, `${esqueleto.nome} › ${item.titulo}`).toBeTruthy();
        expect(item.dica!.length, `${esqueleto.nome} › ${item.titulo}`).toBeLessThanOrEqual(130);
        expect(item.dica!.endsWith("."), `${esqueleto.nome} › ${item.titulo}`).toBe(true);
      });
    }
  });

  it("começam por um título de nível 1 e não pulam nível (um 3 sem um 2 antes)", () => {
    for (const { esqueleto } of doApud) {
      let nivel = 0;
      for (const item of esqueleto.itens) {
        if (item.tipo !== "secao") continue;
        expect(item.nivel, `${esqueleto.nome} › ${item.titulo}`).toBeLessThanOrEqual(nivel + 1);
        nivel = item.nivel;
      }
      expect(esqueleto.itens.find((i) => i.tipo === "secao")).toMatchObject({ nivel: 1 });
    }
  });
});

describe("os esqueletos da pessoa", () => {
  it("o que a pasta tem entra na lista, e o arquivo que não dá para ler aparece com o motivo (nada some em silêncio)", () => {
    const { esqueletos, ilegiveis } = esqueletosDaPessoa([
      { arquivo: "Meu artigo.apudesqueleto", modificado: 2, conteudo: "esqueleto: Meu artigo\n# Introdução\n> Comece aqui." },
      { arquivo: "Torto.apudesqueleto", modificado: 1, conteudo: "esqueleto: Torto\nnada" },
      { arquivo: "Sumiu.apudesqueleto", modificado: 0, erro: "o arquivo sumiu" },
      { arquivo: "Modelo.apudmodelo", modificado: 0, conteudo: "{}" },
    ]);
    expect(esqueletos.map((e) => [e.id, e.arquivo, e.daPessoa, e.esqueleto.nome])).toEqual([["pessoa:Meu artigo.apudesqueleto", "Meu artigo.apudesqueleto", true, "Meu artigo"]]);
    expect(ilegiveis).toEqual([
      { arquivo: "Torto.apudesqueleto", erro: expect.stringContaining("Linha 2") },
      { arquivo: "Sumiu.apudesqueleto", erro: "o arquivo sumiu" },
    ]);
  });
});

describe("“Salvar como esqueleto”", () => {
  const trabalho: Bloco[] = [
    titulo(1, "Introdução", "Apresente o caso."),
    paragrafo("O caso de Ana começou em março."),
    titulo(1, "Método", "Diga como foi feito."),
    paragrafo(),
    titulo(2, "Participantes", "Quem participou."),
    paragrafo(),
    paragrafo(),
    titulo(2, "Cuidados éticos"),
    { tipo: "lista", sequencia: false, itens: [{ trechos: texto("Consentimento") }] },
    titulo(1, "Resultados", "Mostre o que achou."),
    { tipo: "referencias" },
  ];

  it("guarda os títulos, com o nível, e a orientação das seções que ainda estão vazias; o texto não vai", () => {
    const r = esqueletoDoTrabalho(trabalho, "Meu caso");
    expect(r).toEqual({
      esqueleto: {
        nome: "Meu caso",
        itens: [
          // A Introdução tem texto: fica o título, sem a orientação.
          { tipo: "secao", nivel: 1, titulo: "Introdução" },
          { tipo: "secao", nivel: 1, titulo: "Método", dica: "Diga como foi feito." },
          { tipo: "secao", nivel: 2, titulo: "Participantes", dica: "Quem participou." },
          { tipo: "secao", nivel: 2, titulo: "Cuidados éticos" },
          // A lista de referências fecha a seção: Resultados continua vazia.
          { tipo: "secao", nivel: 1, titulo: "Resultados", dica: "Mostre o que achou." },
          { tipo: "referencias" },
        ],
      },
    });
    expect(JSON.stringify(r)).not.toContain("O caso de Ana");
  });

  it("o texto do esqueleto salvo, lido de volta, dá o mesmo esqueleto", () => {
    const r = esqueletoDoTrabalho(trabalho, "Meu caso");
    if (!("esqueleto" in r)) throw new Error(r.erro);
    expect(lerEsqueleto(escreverEsqueleto(r.esqueleto, { daPessoa: true }))).toEqual({ ok: true, esqueleto: r.esqueleto });
  });

  it("um trabalho sem títulos não vira esqueleto, e o motivo é dito", () => {
    expect(esqueletoDoTrabalho([paragrafo("Só texto.")], "Nada")).toEqual({ erro: "O trabalho ainda não tem nenhum título. Escreva os títulos das seções e salve de novo." });
  });

  it("um título só de marcas e notas fica com o texto simples; um título vazio fica de fora", () => {
    const r = esqueletoDoTrabalho(
      [{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Sobre ", marcas: ["negrito"] }, { texto: "o caso", marcas: ["italico"] }] }, titulo(2, "   "), paragrafo()],
      "Marcas",
    );
    expect(r).toEqual({ esqueleto: { nome: "Marcas", itens: [{ tipo: "secao", nivel: 1, titulo: "Sobre o caso" }] } });
    expect(textoDoTitulo({ tipo: "titulo", nivel: 1, trechos: texto("  um   título ") })).toBe("um título");
  });
});

describe("a orientação das seções fica só na tela: não sai no PDF, no Word nem no Markdown", () => {
  const norma = carregarNorma("abnt.txt");
  const DICA = "Apresente o caso e diga por que vale a pena estudá-lo (orientação de teste).";
  const comBlocos = (blocos: Bloco[]): Documento => {
    const base = comoNaNorma(documentoDeProva().documento, norma.modelo);
    // A Abertura sem peças: fica só o título repetido (se houver).
    return { ...base, blocos: [...aberturaDe(base).filter(ehTituloRepetido), ...blocos] };
  };
  const com = comBlocos([titulo(1, "Introdução", DICA), paragrafo(), titulo(1, "Método"), paragrafo("Texto do método.")]);
  const sem = comBlocos([titulo(1, "Introdução"), paragrafo(), titulo(1, "Método"), paragrafo("Texto do método.")]);

  it("o código do Typst (o PDF) sai igual, com ou sem a orientação", () => {
    const codigo = (d: Documento) => documentoParaTypstComLista(d, norma.modelo, { titulo: "Trabalho", csl: norma.csl });
    expect(codigo(com)).toBe(codigo(sem));
    expect(codigo(com)).not.toContain("orientação de teste");
  });

  it("o Markdown sai igual, com ou sem a orientação", () => {
    const md = (d: Documento) => documentoParaMarkdownComLista(d, norma.modelo, { csl: norma.csl }).texto;
    expect(md(com)).toBe(md(sem));
    expect(md(com)).not.toContain("orientação de teste");
    expect(md(com)).toContain("Introdução");
  });

  it("o Word sai igual, com ou sem a orientação", async () => {
    const xml = async (d: Documento) => strFromU8(unzipSync(await documentoParaWordComLista(d, norma.modelo, { csl: norma.csl }))["word/document.xml"]);
    const a = await xml(com);
    expect(a).toBe(await xml(sem));
    expect(a).not.toContain("orientação de teste");
    expect(a).toContain("Introdução");
  });
});
