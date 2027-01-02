// O conversor do Markdown (6d), conferido pelo sentido: cada parte do .md que o
// gabarito guarda (gabarito.test.ts) tem aqui o motivo dela.

import { describe, expect, it } from "vitest";
import { REGRAS_DA_IDENTIFICACAO_EMBAIXO } from "../../scripts/ilustracoes-de-prova";
import { carregarNorma, comoNaNorma, documentoDeProva, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import type { Bloco, Citacao, Documento, Imagem, Trecho, TrechoDeTexto } from "../documento/modelo";
import { chavesLegiveis } from "../referencias/chave";
import { documentoParaMarkdownComLista } from "./com-lista";
import type { OpcoesDoMarkdown } from "./markdown";

const abnt = carregarNorma("abnt.txt");
const apa = carregarNorma("apa.txt");

const tx = (texto: string, ...marcas: ("negrito" | "italico" | "sobrescrito")[]): TrechoDeTexto => ({ texto, ...(marcas.length ? { marcas } : {}) });
const cita = (citacao: Citacao): Trecho => ({ citacao });
const parenteses = (...obras: Extract<Citacao, { tipo: "parenteses" }>["obras"]): Extract<Citacao, { tipo: "parenteses" }> => ({ tipo: "parenteses", obras });

/** O trabalho de prova com outros blocos (e a Abertura vazia): o que sai é só o que o teste pôs. */
function comBlocos(blocos: Bloco[], norma = abnt): { doc: Documento; norma: typeof abnt } {
  const base = comoNaNorma(documentoDeProva().documento, norma.modelo);
  return { doc: { ...base, blocos }, norma };
}

function md(blocos: Bloco[], opcoes: OpcoesDoMarkdown = {}, norma = abnt) {
  const { doc } = comBlocos(blocos, norma);
  return documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl, ...opcoes });
}

/** O texto do .md sem os metadados do alto. */
const corpo = (texto: string) => texto.replace(/^---\n[\s\S]*?\n---\n\n/, "");

describe("os dados do trabalho, no alto do arquivo", () => {
  it("o título, o subtítulo, os autores, a data e o idioma viram os metadados (YAML) que o Obsidian e o Pandoc leem", () => {
    const { texto } = md([]);
    const topo = texto.split("\n---\n")[0];
    expect(topo).toContain('title: "O acolhimento em saúde mental"');
    expect(topo).toContain('subtitle: "relato de uma experiência de estágio"');
    expect(topo).toContain('author:\n  - "Ana Beatriz Souza"\n  - "Carlos Eduardo Lima"');
    expect(topo).toMatch(/date: "\d{4}-\d{2}-\d{2}"/);
    expect(topo).toContain('lang: "pt-BR"');
    expect(topo).toContain('orientador: "Profa. Dra. Marta Ribeiro"');
    expect(texto.startsWith("---\n")).toBe(true);
  });

  it("aspas e barras nos dados não quebram o YAML", () => {
    const { doc } = comBlocos([]);
    doc.dados = { ...doc.dados, titulo: 'O "sim" e a barra \\ do acolhimento' };
    const { texto } = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl });
    expect(texto).toContain('title: "O \\"sim\\" e a barra \\\\ do acolhimento"');
  });

  it("o trabalho sem nada nos dados não leva o bloco", () => {
    const { doc } = comBlocos([]);
    doc.dados = { tipo: "disciplina", idioma: "", titulo: "", autores: [] };
    expect(documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl }).texto).toBe("\n");
  });
});

describe("a página deitada (R26a)", () => {
  it("não muda o texto: o Markdown não tem folhas", () => {
    const blocos: Bloco[] = [
      { tipo: "paragrafo", trechos: [tx("Antes.")] },
      { tipo: "titulo", nivel: 1, trechos: [tx("Dentro")] },
      { tipo: "paragrafo", trechos: [tx("Também.")] },
      { tipo: "paragrafo", trechos: [tx("Depois.")] },
    ];
    const deitados = blocos.map((b, i): Bloco => (i === 1 || i === 2 ? { ...b, deitada: true } : b));
    expect(md(deitados).texto).toBe(md(blocos).texto);
  });
});

describe("os títulos", () => {
  const titulos: Bloco[] = [
    { tipo: "titulo", nivel: 1, trechos: [tx("Introdução")] },
    { tipo: "titulo", nivel: 2, trechos: [tx("Objetivos")] },
    { tipo: "titulo", nivel: 2, trechos: [tx("Justificativa")] },
    { tipo: "titulo", nivel: 1, trechos: [tx("Método")] },
    { tipo: "titulo", nivel: 5, trechos: [tx("Fundo")] },
  ];

  it("saem de # a #####, com o número que o Apud conta (a ABNT numera sozinha)", () => {
    expect(corpo(md(titulos).texto)).toBe("# 1 Introdução\n\n## 1.1 Objetivos\n\n## 1.2 Justificativa\n\n# 2 Método\n\n##### 2.2.0.0.1 Fundo\n".replace("2.2.0.0.1", "2.0.0.0.1"));
  });

  it("na APA, que não numera, saem sem número", () => {
    expect(corpo(md(titulos, {}, apa).texto)).toBe("# Introdução\n\n## Objetivos\n\n## Justificativa\n\n# Método\n\n##### Fundo\n");
  });

  it("o número que a pessoa escreveu à mão fica quando o modelo não numera, e não sai duas vezes quando numera", () => {
    expect(corpo(md([{ tipo: "titulo", nivel: 1, trechos: [tx("1 Introdução")] }], {}, apa).texto)).toBe("# 1 Introdução\n");
    expect(corpo(md([{ tipo: "titulo", nivel: 1, trechos: [tx("7 Introdução")] }]).texto)).toBe("# 1 Introdução\n");
  });

  it("o título que termina em ` #` leva a barra no `#` (senão o Pandoc o lê como o fim do título e o tira)", () => {
    expect(corpo(md([{ tipo: "titulo", nivel: 1, trechos: [tx("Linguagem C #")] }, { tipo: "apendice", trechos: [tx("Códigos #")] }]).texto)).toBe("# 1 Linguagem C \\#\n\n# APÊNDICE A — Códigos \\#\n");
  });

  it("um título sem nada escrito não sai", () => {
    expect(corpo(md([{ tipo: "titulo", nivel: 1, trechos: [tx("   ")] }, { tipo: "paragrafo", trechos: [tx("Texto")] }]).texto)).toBe("Texto\n");
  });
});

describe("o texto", () => {
  it("o parágrafo leva as marcas, as aspas curvas do idioma e o escape do que o Markdown leria como marca", () => {
    const { texto } = md([{ tipo: "paragrafo", trechos: [tx('Ele disse "oi" e d\'água, '), tx("setting", "italico"), tx(" e "), tx("importante", "negrito"), tx(" m"), tx("2", "sobrescrito"), tx(" a*b_c")] }]);
    expect(corpo(texto)).toBe("Ele disse “oi” e d’água, *setting* e **importante** m<sup>2</sup> a\\*b\\_c\n");
  });

  it("o trecho em inglês usa as aspas dele", () => {
    const { texto } = md([{ tipo: "paragrafo", trechos: [tx("Como em "), { texto: '"ok"', idioma: "de" }] }]);
    expect(corpo(texto)).toBe("Como em „ok“\n");
  });

  it("um parágrafo que começaria uma lista ou um título leva o escape", () => {
    expect(corpo(md([{ tipo: "paragrafo", trechos: [tx("1. Primeiro, e # depois")] }]).texto)).toBe("1\\. Primeiro, e # depois\n");
  });

  it("a quebra de página, o Espaço, a página em branco e o índice não deixam nada", () => {
    const { texto } = md([
      { tipo: "paragrafo", trechos: [tx("Antes")] },
      { tipo: "quebra" },
      { tipo: "espaco", linhas: 2 },
      { tipo: "paginaEmBranco" },
      { tipo: "indice", lista: "todos" },
      { tipo: "paragrafo", trechos: [tx("Depois")] },
    ]);
    expect(corpo(texto)).toBe("Antes\n\nDepois\n");
  });

  it("um bloco que o conversor não conhece não sai, e a exportação continua com o aviso", () => {
    const avisos: string[] = [];
    const { texto } = md([{ tipo: "paragrafo", trechos: [tx("Antes")] }, { tipo: "bloco-de-amanha" } as never, { tipo: "paragrafo", trechos: [tx("Depois")] }], { avisar: (a) => avisos.push(a.mensagem) });
    expect(corpo(texto)).toBe("Antes\n\nDepois\n");
    expect(avisos).toEqual(["Um bloco do tipo “bloco-de-amanha” (o 2º do texto) não sai no Markdown: esta versão do programa ainda não sabe escrevê-lo."]);
  });
});

describe("as listas", () => {
  it("itens, sub-itens (recuados) e a lista em sequência numerada", () => {
    const item = (t: string, subitens?: { trechos: Trecho[] }[]) => ({ trechos: [tx(t)], ...(subitens ? { subitens } : {}) });
    const { texto } = md([
      { tipo: "lista", sequencia: false, itens: [item("um", [item("um-a"), item("um-b")]), item("dois")] },
      { tipo: "lista", sequencia: true, itens: [item("primeiro"), item("segundo")] },
    ]);
    expect(corpo(texto)).toBe("- um\n    - um-a\n    - um-b\n- dois\n\n1. primeiro\n2. segundo\n");
  });

  it("o que o Markdown leria como lista no meio do item (depois da quebra de linha) ou como código (começo com 4 espaços) leva o escape (B-D16)", () => {
    const { texto } = md([{ tipo: "lista", sequencia: false, itens: [{ trechos: [tx("um\n- sub")] }, { trechos: [tx("- dois")] }, { trechos: [tx("    três")], maisParagrafos: [[tx("1. continua")]] }] }]);
    expect(corpo(texto)).toBe("- um\\\n    \\- sub\n- \\- dois\n- três\n\n    1\\. continua\n");
  });

  it("os parágrafos seguintes de um item ficam no recuo do texto dele, sem marcador", () => {
    const { texto } = md([{ tipo: "lista", sequencia: false, itens: [{ trechos: [tx("um")], maisParagrafos: [[tx("continua")]] }] }]);
    expect(corpo(texto)).toBe("- um\n\n    continua\n");
  });
});

describe("a citação longa e a epígrafe", () => {
  it("a citação longa leva > em cada linha, um parágrafo por parágrafo dela, e a citação no fim", () => {
    const { texto } = md([{ tipo: "citacaoLonga", paragrafos: [[tx("Primeiro parágrafo "), cita(parenteses({ referencia: "silva2019", localizador: { tipo: "pagina", valor: "47" } }))], [tx("Segundo.")]] }]);
    expect(corpo(texto)).toBe("> Primeiro parágrafo (Silva, 2019, p. 47)\n>\n> Segundo.\n");
  });

  it("o que viraria lista ou código dentro da citação e da epígrafe leva o escape", () => {
    expect(corpo(md([{ tipo: "citacaoLonga", paragrafos: [[tx("1. um\n- dois")], [tx("    três")]] }]).texto)).toBe("> 1\\. um\\\n> \\- dois\n>\n> três\n");
    expect(corpo(md([{ tipo: "epigrafe", paragrafos: [[tx("# não é título")]], autoria: "" }]).texto)).toBe("> \\# não é título\n");
  });

  it("a epígrafe no texto leva a autoria depois de um travessão", () => {
    const { texto } = md([{ tipo: "epigrafe", paragrafos: [[tx("Ninguém escapa ao sonho de voar.")]], autoria: "Rubem Alves" }]);
    expect(corpo(texto)).toBe("> Ninguém escapa ao sonho de voar.\n>\n> — Rubem Alves\n");
  });
});

describe("as citações", () => {
  const texto = (c: Citacao, opcoes: OpcoesDoMarkdown = {}, norma = abnt) => corpo(md([{ tipo: "paragrafo", trechos: [tx("Veja "), cita(c), tx(".")] }], opcoes, norma).texto).trim();
  const silva = (extra: object = {}) => ({ referencia: "silva2019", localizador: { tipo: "pagina" as const, valor: "15" }, ...extra });

  it("como texto pronto, é o mesmo que sai no PDF", () => {
    expect(texto(parenteses(silva()))).toBe("Veja (Silva, 2019, p. 15).");
    expect(texto({ tipo: "narrativa", obra: silva() })).toBe("Veja Silva (2019, p. 15).");
    expect(texto(parenteses(silva()), {}, apa)).toBe("Veja (Silva, 2019, p. 15).");
  });

  it("no jeito do Pandoc, com a chave legível da obra e o localizador", () => {
    const pandoc: OpcoesDoMarkdown = { citacoesComo: "pandoc" };
    expect(texto(parenteses(silva()), pandoc)).toBe("Veja [@silva2019, p. 15].");
    expect(texto(parenteses({ referencia: "silva2019" }, { referencia: "lima2018", localizador: { tipo: "pagina", valor: "4-5" } }), pandoc)).toBe("Veja [@silva2019; @lima2018, pp. 4-5].");
    expect(texto(parenteses({ referencia: "costa2021", localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } }), pandoc)).toBe("Veja [@costa2021, cap. 3].");
    // As duas obras com o mesmo sobrenome e ano ganham as chaves com letra, as mesmas do .bib.
    expect(texto(parenteses({ referencia: "souza2020a" }, { referencia: "souza2020b" }), pandoc)).toBe("Veja [@souza2020; @souza2020a].");
  });

  it("a narrativa, com o ano só e com o texto antes e depois", () => {
    const pandoc: OpcoesDoMarkdown = { citacoesComo: "pandoc" };
    expect(texto({ tipo: "narrativa", obra: silva() }, pandoc)).toBe("Veja @silva2019 [p. 15].");
    expect(texto({ tipo: "narrativa", obra: { referencia: "silva2019" } }, pandoc)).toBe("Veja @silva2019.");
    expect(texto({ tipo: "narrativa", autor: "só o ano", obra: silva() }, pandoc)).toBe("Veja [-@silva2019, p. 15].");
    expect(texto(parenteses(silva({ antes: "cf.", depois: "grifos no original" })), pandoc)).toBe("Veja [cf. @silva2019, p. 15, grifos no original].");
  });

  it("o que a pessoa escreveu antes, depois e do localizador da citação leva o escape, senão um `]`, um `;` ou um `@` desfaz a citação do Pandoc (A-S3)", () => {
    const pandoc: OpcoesDoMarkdown = { citacoesComo: "pandoc" };
    expect(texto(parenteses(silva({ antes: "cf. [sic]", depois: "grifo; ver @nota" })), pandoc)).toBe("Veja [cf. \\[sic\\] @silva2019, p. 15, grifo\\; ver \\@nota].");
    expect(texto({ tipo: "narrativa", obra: silva({ antes: "como *diz*", depois: "grifo; ver [x]" }) }, pandoc)).toBe("Veja como \\*diz\\* @silva2019 [p. 15, grifo\\; ver \\[x\\]].");
    expect(texto({ tipo: "apud", original: "Freud [1915]; Jung", obra: silva() }, pandoc)).toBe("Veja [Freud \\[1915\\]\\; Jung apud @silva2019, p. 15].");
    expect(texto(parenteses({ referencia: "costa2021", localizador: { tipo: "outro", rotulo: "cap.", valor: "3]" } }), pandoc)).toBe("Veja [@costa2021, cap. 3\\]].");
  });

  it("a citação de citação leva o que a pessoa escreveu da obra original e a chave da lida", () => {
    expect(texto({ tipo: "apud", original: "Freud, 1915", obra: silva() }, { citacoesComo: "pandoc" })).toBe("Veja [Freud, 1915 apud @silva2019, p. 15].");
  });

  it("o que o Pandoc não escreve fica como texto pronto: o texto à mão, o grifo, a tradução, a obra apagada e a citação sem referência", () => {
    const pandoc: OpcoesDoMarkdown = { citacoesComo: "pandoc" };
    expect(texto(parenteses(silva({ grifo: true })), pandoc)).toBe("Veja (Silva, 2019, p. 15, grifo nosso).");
    expect(texto(parenteses(silva({ traducao: true })), pandoc)).toBe("Veja (Silva, 2019, p. 15, tradução nossa).");
    expect(texto({ ...parenteses(silva()), aMao: { texto: [{ texto: "(Silva, [2019])" }], automatica: "(Silva, 2019, p. 15)" } }, pandoc)).toBe("Veja (Silva, \\[2019\\]).");
    expect(texto({ tipo: "sem-referencia", texto: "Usuária A" }, pandoc)).toBe("Veja (Usuária A).");
    expect(texto(parenteses({ referencia: "nao-existe" }), pandoc)).not.toContain("@nao-existe");
  });

  it("as chaves do texto são as do .bib: todas as do texto estão nas obras, e as obras trazem a chave escrita", () => {
    const { doc } = comBlocos([{ tipo: "paragrafo", trechos: [cita(parenteses({ referencia: "souza2020a" }, { referencia: "souza2020b" })), cita(parenteses({ referencia: "silva2019" }))] }, { tipo: "referencias" }]);
    const r = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl, citacoesComo: "pandoc", arquivoBib: "t.bib" });
    const chavesDoTexto = [...r.texto.matchAll(/@([\w-]+)/g)].map((m) => m[1]);
    const chaves = chavesLegiveis(doc.referencias);
    expect(new Set(r.obras.map((o) => o.chave))).toEqual(new Set(["souza2020", "souza2020a", "silva2019"]));
    for (const c of chavesDoTexto) expect(r.obras.map((o) => o.chave)).toContain(c);
    // Cada obra do .bib carrega a chave que o texto usou, mesmo quando só uma parte das obras vai.
    expect(r.obras.map((o) => [o.id, o.chave])).toEqual(expect.arrayContaining([["souza2020a", chaves.souza2020a], ["souza2020b", chaves.souza2020b]]));
    expect(r.texto).toContain("bibliography: \"t.bib\"");
  });

  it("como texto pronto, não vai obra para o .bib nem o bibliography nos metadados", () => {
    const r = md([{ tipo: "paragrafo", trechos: [cita(parenteses(silva()))] }], { arquivoBib: "t.bib" });
    expect(r.obras).toEqual([]);
    expect(r.texto).not.toContain("bibliography");
  });
});

describe("as notas", () => {
  const nota = (...trechos: Trecho[]): Trecho => ({ nota: { trechos: trechos as never } });

  it("a nota da pessoa vira [^1], com o texto logo depois do parágrafo, e a numeração segue a ordem do texto", () => {
    const { texto } = md([
      { tipo: "paragrafo", trechos: [tx("Primeira"), nota(tx("Texto da primeira, com "), tx("itálico", "italico"), tx("."))] },
      { tipo: "paragrafo", trechos: [tx("Segunda"), nota(tx("Texto da segunda."))] },
    ]);
    expect(corpo(texto)).toBe("Primeira[^1]\n\n[^1]: Texto da primeira, com *itálico*.\n\nSegunda[^2]\n\n[^2]: Texto da segunda.\n");
  });

  it("a citação dentro da nota sai como texto pronto ou no jeito do Pandoc, e o título e a tabela também levam nota", () => {
    const { texto } = md([{ tipo: "paragrafo", trechos: [tx("Texto"), nota(tx("Ver "), cita(parenteses({ referencia: "silva2019" })))] }], { citacoesComo: "pandoc" });
    expect(corpo(texto)).toBe("Texto[^1]\n\n[^1]: Ver [@silva2019]\n");
  });

  it("no sistema de notas do Apud, a citação vira a nota, colada na palavra de antes, e as latinas saem por extenso", () => {
    const notas = carregarNorma("abnt.txt", { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência" });
    const { texto } = md(
      [
        { tipo: "paragrafo", trechos: [tx("Um "), cita(parenteses({ referencia: "silva2019", localizador: { tipo: "pagina", valor: "15" } })), tx(".")] },
        { tipo: "paragrafo", trechos: [tx("Dois "), cita(parenteses({ referencia: "silva2019", localizador: { tipo: "pagina", valor: "16" } })), tx(".")] },
        { tipo: "referencias" },
      ],
      {},
      notas,
    );
    expect(corpo(texto)).toMatch(/^Um\[\^1\]\.\n\n\[\^1\]: SILVA, João Pedro\. \*\*Psicologia clínica\*\*.* p\. 15\.\n\nDois\[\^2\]\.\n\n\[\^2\]: SILVA, 2019, p\. 16\./);
    expect(texto).not.toContain("Ibid");
  });
});

describe("as figuras e as tabelas", () => {
  const png = (id: string): Imagem => ({ id, formato: "png", dados: Buffer.from([137, 80, 78, 71]).toString("base64"), nome: `${id}.png` });
  const figura = (id: string, titulo: string, extra: object = {}): Bloco => ({ tipo: "figura", imagem: id, titulo: [tx(titulo)], fonte: [tx("IBGE (2020)")], ...extra }) as Bloco;

  it("a figura: a identificação em cima (ABNT), a imagem num arquivo da pasta e a fonte embaixo", () => {
    const { doc } = comBlocos([figura("a", "Fluxo")]);
    doc.imagens = [png("a")];
    const r = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl, pastaDasImagens: "imagens" });
    expect(corpo(r.texto)).toBe("Figura 1 – Fluxo\n\n![Fluxo](imagens/figura-1.png)\n\nFonte: IBGE (2020)\n");
    expect(r.imagens.map((i) => [i.caminho, [...i.dados]])).toEqual([["imagens/figura-1.png", [137, 80, 78, 71]]]);
  });

  it("a nota de rodapé no título da figura sai uma vez só, e o texto alternativo da imagem fica sem ela (B-D14)", () => {
    const { doc } = comBlocos([
      { tipo: "paragrafo", trechos: [tx("Antes"), { nota: { trechos: [tx("Primeira.")] } }] },
      { tipo: "figura", imagem: "a", titulo: [tx("Fluxo"), { nota: { trechos: [tx("Da figura.")] } }], fonte: [tx("IBGE (2020)")] } as Bloco,
      { tipo: "paragrafo", trechos: [tx("Depois"), { nota: { trechos: [tx("Terceira.")] } }] },
    ]);
    doc.imagens = [png("a")];
    const r = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl, pastaDasImagens: "imagens" });
    expect(corpo(r.texto)).toBe("Antes[^1]\n\n[^1]: Primeira.\n\nFigura 1 – Fluxo[^2]\n\n![Fluxo](imagens/figura-1.png)\n\nFonte: IBGE (2020)\n\n[^2]: Da figura.\n\nDepois[^3]\n\n[^3]: Terceira.\n");
  });

  it("duas figuras com o mesmo número (apêndice A e anexo A, por capítulo) saem em dois arquivos (R17c)", () => {
    const n = carregarNorma("abnt.txt", { "Ilustrações › numeração": "por capítulo" });
    const figura = (imagem: string): Bloco => ({ tipo: "figura", imagem, titulo: [{ texto: imagem }], fonte: [] });
    const { doc } = comBlocos([{ tipo: "apendice", trechos: [{ texto: "Um" }] } as Bloco, figura("a"), { tipo: "anexo", trechos: [{ texto: "Dois" }] } as Bloco, figura("b")]);
    doc.imagens = [png("a"), png("b")];
    const r = documentoParaMarkdownComLista(doc, n.modelo, { csl: n.csl, pastaDasImagens: "imagens" });
    expect(r.imagens.map((i) => i.caminho)).toEqual(["imagens/figura-a-1.png", "imagens/figura-a-1-2.png"]);
    expect(r.texto).toContain("(imagens/figura-a-1-2.png)");
  });

  it("a mesma imagem em duas figuras é um arquivo só; imagens diferentes, dois, e a pasta é a que a exportação manda", () => {
    const { doc } = comBlocos([figura("a", "Um"), figura("a", "Dois"), figura("b", "Três")]);
    doc.imagens = [png("a"), png("b")];
    const r = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl, pastaDasImagens: "Meu trabalho-imagens" });
    expect(r.imagens.map((i) => i.caminho)).toEqual(["Meu trabalho-imagens/figura-1.png", "Meu trabalho-imagens/figura-3.png"]);
    expect(r.texto).toContain("![Um](Meu%20trabalho-imagens/figura-1.png)");
    expect(r.texto).toContain("![Dois](Meu%20trabalho-imagens/figura-1.png)");
  });

  it("a figura sem a imagem (apagada) sai só com a legenda", () => {
    expect(corpo(md([figura("sumiu", "Perdida")]).texto)).toBe("Figura 1 – Perdida\n\nFonte: IBGE (2020)\n");
  });

  it("a APA põe o número e o título em linhas separadas, com o destaque do modelo, e a nota com a fonte dentro", () => {
    const { doc } = comBlocos([figura("a", "Fluxo", { nota: [tx("Adaptado.")] })], apa);
    doc.imagens = [png("a")];
    const r = documentoParaMarkdownComLista(doc, apa.modelo, { csl: apa.csl });
    expect(corpo(r.texto)).toBe("**Figura 1**\n\n*Fluxo*\n\n![Fluxo](imagens/figura-1.png)\n\n*Nota.* Adaptado. IBGE (2020)\n");
  });

  it("a figura da própria pessoa leva a fonte do modelo, e a referência cruzada leva o rótulo e o número", () => {
    const { doc } = comBlocos([{ tipo: "paragrafo", trechos: [tx("Veja a "), { referenciaCruzada: { alvo: "fig-1" } }, tx(" e a "), { referenciaCruzada: { alvo: "sumiu" } }, tx(".")] }, figura("a", "Fluxo", { id: "fig-1", fontePropria: true })]);
    doc.imagens = [png("a")];
    const r = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl });
    expect(corpo(r.texto)).toBe("Veja a Figura 1 e a \\[ilustração apagada\\].\n\nFigura 1 – Fluxo\n\n![Fluxo](imagens/figura-1.png)\n\nFonte: Elaborado pelo próprio autor\n");
  });

  const celula = (t: string): Trecho[] => [tx(t)];
  const tabela = (extra: object = {}): Bloco => ({ tipo: "tabela", titulo: [tx("Atendimentos")], fonte: [tx("Serviço (2026)")], cabecalho: 1, linhas: [[celula("Mês"), celula("Total")], [celula("Março"), celula("32")], [celula("a|b"), celula("1")]], ...extra }) as Bloco;

  it("a tabela: o cabeçalho, a linha dos traços e as linhas, com a barra | da célula protegida", () => {
    expect(corpo(md([tabela()]).texto)).toBe("Tabela 1 – Atendimentos\n\n| Mês | Total |\n| --- | --- |\n| Março | 32 |\n| a\\|b | 1 |\n\nFonte: Serviço (2026)\n");
  });

  it("sem cabeçalho, a primeira linha da grade do Markdown fica vazia; com mais de uma linha de cabeçalho, as outras saem em negrito", () => {
    expect(corpo(md([tabela({ cabecalho: 0 })]).texto)).toContain("|   |   |\n| --- | --- |\n| Mês | Total |");
    expect(corpo(md([tabela({ cabecalho: 2 })]).texto)).toContain("| Mês | Total |\n| --- | --- |\n| **Março** | **32** |\n| a\\|b | 1 |");
  });

  it("as células juntadas saem separadas (as cobertas ficam vazias), e a linha de uma célula vira <br>", () => {
    const t = tabela({ linhas: [[celula("Junta"), []], [[tx("a\nb")], celula("2")]], cabecalho: 1, juncoes: [{ linha: 0, coluna: 0, linhas: 1, colunas: 2 }] });
    expect(corpo(md([t]).texto)).toContain("| Junta |   |\n| --- | --- |\n| a<br>b | 2 |");
  });

  it("a figura com a identificação embaixo (modelo da faculdade) leva a identificação depois da imagem, e a tabela continua em cima", () => {
    const embaixo = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", REGRAS_DA_IDENTIFICACAO_EMBAIXO));
    const { doc } = comBlocos([figura("a", "Fluxo"), tabela()], embaixo);
    doc.imagens = [png("a")];
    const { texto } = documentoParaMarkdownComLista(doc, embaixo.modelo, { csl: embaixo.csl });
    expect(corpo(texto).indexOf("![Fluxo]")).toBeLessThan(corpo(texto).indexOf("Figura 1 – Fluxo"));
    expect(corpo(texto).indexOf("Tabela 1 – Atendimentos")).toBeLessThan(corpo(texto).indexOf("| Mês |"));
  });
});

describe("o que vem depois do texto", () => {
  it("o apêndice e o anexo levam a letra; o glossário, os termos em ordem alfabética", () => {
    const { texto } = md([
      { tipo: "apendice", trechos: [tx("Roteiro")] },
      { tipo: "paragrafo", trechos: [tx("Perguntas.")] },
      { tipo: "apendice", trechos: [tx("Diário")] },
      { tipo: "anexo", trechos: [tx("Termo")] },
      { tipo: "glossario", termos: [{ termo: [tx("Vínculo")], definicao: [tx("Relação de confiança.")] }, { termo: [tx("Acolhimento")], definicao: [tx("Primeira "), tx("escuta", "italico"), tx(".")] }] },
    ]);
    expect(corpo(texto)).toBe("# APÊNDICE A — Roteiro\n\nPerguntas.\n\n# APÊNDICE B — Diário\n\n# ANEXO A — Termo\n\n# GLOSSÁRIO\n\n**Acolhimento**: Primeira *escuta*.\n\n**Vínculo**: Relação de confiança.\n");
  });

  it("o termo do glossário que começaria uma lista ou um título leva o escape", () => {
    // Sem destaque no termo (o negrito já protege), o termo é o começo da linha.
    const semDestaque = carregarNorma("abnt.txt", { "Depois do texto › Glossário › destaque do termo": "normal" });
    const { texto } = md([{ tipo: "glossario", termos: [{ termo: [tx("1. Primeiro")], definicao: [tx("x")] }] }], {}, semDestaque);
    expect(corpo(texto)).toBe("# GLOSSÁRIO\n\n1\\. Primeiro: x\n");
  });

  it("a lista de referências sai como texto pronto, um parágrafo por referência, com o endereço como link", () => {
    const { texto } = md([{ tipo: "paragrafo", trechos: [cita(parenteses({ referencia: "silva2019" }), ), cita(parenteses({ referencia: "dias2025" }))] }, { tipo: "referencias" }]);
    const lista = corpo(texto).split("# REFERÊNCIAS\n\n")[1];
    expect(lista).toContain("DIAS, Eva; LOPES, Ivo. Vínculo terapêutico na atenção psicossocial. **Psicologia em Estudo**");
    expect(lista).toContain("DOI: [10.0000/pe.2025.0102](https://doi.org/10.0000/pe.2025.0102)");
    expect(lista).not.toContain(":::");
    expect(lista.indexOf("DIAS")).toBeLessThan(lista.indexOf("SILVA"));
  });

  it("no jeito do Pandoc, o bloco `refs` fica vazio: o Pandoc põe nele a lista dele, e a do Apud não sai duas vezes (B-D15)", () => {
    const r = md([{ tipo: "paragrafo", trechos: [cita(parenteses({ referencia: "silva2019" }))] }, { tipo: "referencias" }], { citacoesComo: "pandoc" });
    expect(r.texto).toMatch(/# REFERÊNCIAS\n\n::: \{#refs\}\n:::\n$/);
    expect(r.texto).not.toContain("SILVA, João Pedro");
    // As obras da lista continuam no .bib.
    expect(r.obras.map((o) => o.chave)).toEqual(["silva2019"]);
  });

  it("no jeito do Pandoc, a obra que está na lista e que nenhuma citação do texto chama vai para o `nocite`, para o Pandoc listá-la", () => {
    const { doc } = comBlocos([{ tipo: "paragrafo", trechos: [cita(parenteses({ referencia: "silva2019" }))] }, { tipo: "referencias" }]);
    doc.obrasSemCitacao = { dias2025: "nas referências" };
    const { texto } = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl, citacoesComo: "pandoc", arquivoBib: "t.bib" });
    expect(texto).toContain('bibliography: "t.bib"\nnocite: |\n  @dias2025\n---');
    // A obra que o texto cita não precisa dele.
    expect(texto).not.toContain("@silva2019,");
    expect(texto).toMatch(/::: \{#refs\}\n:::\n$/);
  });

  it("no jeito do Pandoc, as obras consultadas ficam como texto pronto, sob o título delas (o Pandoc só tem uma lista), e a lista com um bloco `refs` só", () => {
    const { doc } = comBlocos([{ tipo: "paragrafo", trechos: [cita(parenteses({ referencia: "silva2019" }))] }, { tipo: "referencias" }]);
    doc.obrasSemCitacao = { dias2025: "consultada" };
    const { texto } = documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl, citacoesComo: "pandoc", arquivoBib: "t.bib" });
    expect(texto.match(/\{#refs\}/g)).toHaveLength(1);
    expect(texto).toMatch(/# REFERÊNCIAS\n\n::: \{#refs\}\n:::\n\n# Obras consultadas\n\nDIAS, Eva; LOPES, Ivo\./);
    expect(texto).not.toContain("nocite");
  });

  it("o bloco “Referência da obra” sai na forma da lista", () => {
    const { texto } = md([{ tipo: "referenciaDaObra", obra: "silva2019" }]);
    expect(corpo(texto)).toMatch(/^SILVA, João Pedro\. \*\*Psicologia clínica\*\*/);
  });
});

describe("a Abertura: o que é texto sai, as folhas não", () => {
  it("a capa, a folha de rosto, o sumário e as listas de ilustrações não saem; os resumos, os agradecimentos e a dedicatória, sim", () => {
    const { texto } = documentoParaMarkdownComLista(comoNaNorma(documentoDeProva().documento, abnt.modelo), abnt.modelo, { csl: abnt.csl });
    const t = corpo(texto);
    expect(t).toContain("> Às equipes dos serviços de saúde mental, que acolhem todos os dias.");
    expect(t).toContain("# AGRADECIMENTOS");
    expect(t).toContain("# RESUMO");
    expect(t).toContain("**Palavras-chave:** acolhimento; saúde mental; estágio; Psicologia.");
    expect(t).toContain("# ABSTRACT");
    expect(t).toContain("**Keywords:** welcoming; mental health; internship; Psychology.");
    expect(t).not.toMatch(/SUMÁRIO|Sumário|FOLHA DE|LISTA DE ILUSTRAÇÕES/);
    // Os resumos vêm antes do texto, na ordem da Abertura.
    expect(t.indexOf("# RESUMO")).toBeLessThan(t.indexOf("# 1 Introdução"));
  });
});

describe("as figuras e as tabelas da R27o-7", () => {
  const figura = (resto: object = {}): Bloco => ({ tipo: "figura", imagem: "x", titulo: [{ texto: "Visão geral" }], fonte: [{ texto: "A autora" }], nota: [{ texto: "A explicação segue." }], ...resto }) as unknown as Bloco;
  const escrever = (blocos: Bloco[], ajustes: Record<string, string>, arquivo = "abnt.txt") => md(blocos, {}, carregarNorma(arquivo, ajustes)).texto;
  const NA_LINHA = { "Ilustrações › Fonte e nota › lugar da nota": "na linha do título", "Ilustrações › Identificação › separador": "barra" };

  it("a nota segue o título, depois do ponto dele, e o rótulo da nota pode ser nenhum", () => {
    expect(escrever([figura()], NA_LINHA)).toMatch(/Figura 1 \\?\| Visão geral\. A explicação segue\.\n/);
    expect(escrever([figura({ titulo: [{ texto: "Visão geral " }] })], NA_LINHA)).toMatch(/Figura 1 \\?\| Visão geral\. A explicação segue\.\n/);
    expect(escrever([figura({ titulo: [] })], NA_LINHA)).toMatch(/Figura 1 \\?\| A explicação segue\.\n/);
    const SEM = { "Ilustrações › Fonte e nota › rótulo da nota": "nenhum" };
    expect(escrever([figura()], SEM, "apa.txt")).toMatch(/\nA explicação segue\. A autora\n/);
    expect(escrever([figura()], { ...SEM, ...NA_LINHA }, "apa.txt")).toMatch(/Visão geral\.\*? A explicação segue\. A autora\n/);
  });

  it("no fim do trabalho, nada muda de lugar: o Markdown não tem páginas", () => {
    const blocos = [figura(), { tipo: "paragrafo", trechos: [{ texto: "depois" }] } as Bloco];
    expect(escrever(blocos, { "Ilustrações › Figura › lugar no trabalho": "só as legendas no fim" })).toBe(escrever(blocos, {}));
  });
});
