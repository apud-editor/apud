// @vitest-environment jsdom
// O código de programação que vem de fora (R27d-1): o do .docx e o do Markdown que o programa escreve, sem mudar um caractere; o de um
// Markdown qualquer, também dentro de listas e de citações; e o de uma página, com a linguagem que a classe diz.

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import "../../codigo/gramaticas";
import { codigo, COMENTARIO_LONGO, CONSULTA, ENGANOSO, EULER, normaDaProvaDeCodigo, p, t, trabalhoDeCodigo } from "../../../scripts/prova-de-codigo";
import type { Bloco, Codigo } from "../../documento/modelo";
import { documentoParaMarkdown } from "../../markdown/markdown";
import { documentoParaWordComLista } from "../../word/com-lista";
import { abrirArquivo } from "./abrir";
import { lerHtml } from "./html";
import { aplicarSugestoes } from "./reconhecer";

const norma = normaDaProvaDeCodigo("Times New Roman");
const abrir = async (nome: string, bytes: Uint8Array) => {
  const r = await abrirArquivo(nome, bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r.trazido;
};
const doMarkdown = (texto: string) => abrir("t.md", new TextEncoder().encode(texto));
const doWord = async (blocos: Bloco[]) => abrir("t.docx", await documentoParaWordComLista(trabalhoDeCodigo(norma, "beiradas", blocos), norma.modelo, { csl: norma.csl }));
const codigos = (blocos: readonly Bloco[]) => blocos.filter((b): b is Codigo => b.tipo === "codigo");
/** O texto em poucas letras: cada bloco, o código na frase entre crases e quem cada referência aponta. */
const escrito = (blocos: readonly Bloco[]) => {
  const linhas = new Map(codigos(blocos).flatMap((b) => (b.linhasCitadas ?? []).map((l) => [l.id, l.linha] as const)));
  const emTexto = (trechos: Codigo["titulo"]): string =>
    trechos.map((x) => ("texto" in x ? (x.marcas?.includes("codigo") ? `\`${x.texto}\`` : x.texto) : "referenciaCruzada" in x ? `@${linhas.get(x.referenciaCruzada.alvo) ?? "?"}${x.referenciaCruzada.soNumero ? "#" : ""}` : "?")).join("");
  return blocos.map((b) => {
    if (b.tipo === "codigo") return `${b.noEnunciado ? "| " : ""}codigo ${b.linguagem ?? "-"}${b.numerarLinhas ? " n" : ""} (${emTexto(b.titulo)}) ${b.codigo.split("\n").length}`;
    if (b.tipo === "lista") return `lista: ${b.itens.map((i) => emTexto(i.trechos) + (i.subitens ? `(${i.subitens.map((s) => emTexto(s.trechos)).join("|")})` : "")).join(" / ")}`;
    if (b.tipo === "citacaoLonga") return `> ${b.paragrafos.map(emTexto).join(" / ")}`;
    return b.tipo === "paragrafo" || b.tipo === "titulo" ? emTexto(b.trechos) : b.tipo;
  });
};

const programas: [string, string, Partial<Codigo>][] = [
  ["Python, com os números", EULER, { linguagem: "python", numerarLinhas: true }],
  ["Python, sem os números", EULER, { linguagem: "python" }],
  ["SQL", CONSULTA, { linguagem: "sql" }],
  ["o que engana, com os números", ENGANOSO, { linguagem: "c", numerarLinhas: true }],
  ["o que engana, sem nada", ENGANOSO, {}],
  ["um comentário comprido", COMENTARIO_LONGO, { linguagem: "c", numerarLinhas: true }],
  ["linhas em branco no começo e no fim", "\n\n  a = 1\n\n\n", { linguagem: "python" }],
  ["linhas em branco, com os números", "\n\n  a = 1\n\n\n", { linguagem: "python", numerarLinhas: true }],
];

describe("a ida e volta, sem mudar um caractere", () => {
  it.each(programas)("pelo .docx: %s", async (_, programa, mais) => {
    const [volta, ...outros] = codigos((await doWord([p("Antes."), codigo(programa, "O título", { ...mais, fonte: t("Os autores."), fontePropria: undefined }), p("Depois.")])).blocos);
    expect(outros).toEqual([]);
    expect(volta).toEqual({ tipo: "codigo", codigo: programa, ...mais, titulo: [{ texto: "O título" }], fonte: [{ texto: "Os autores." }] });
  });

  it.each(programas)("pelo Markdown: %s", async (_, programa, mais) => {
    const { texto } = documentoParaMarkdown(trabalhoDeCodigo(norma, "beiradas", [p("Antes."), codigo(programa, "O título", { ...mais, fonte: t("Os autores."), fontePropria: undefined }), p("Depois.")]), norma.modelo);
    const trazido = await doMarkdown(texto);
    const { numerarLinhas: _semNumeros, ...restante } = mais;
    expect(codigos(trazido.blocos)).toEqual([{ tipo: "codigo", codigo: programa, ...restante, titulo: [], fonte: [] }]);
    // O título e a fonte, que o Markdown escreve como parágrafos, viram sugestões, como os da tabela.
    const { blocos } = aplicarSugestoes(trazido, trazido.conferencia.sugestoes);
    expect(codigos(blocos)).toEqual([{ tipo: "codigo", codigo: programa, ...restante, titulo: [{ texto: "O título" }], fonte: [{ texto: "Os autores." }] }]);
    expect(escrito(blocos)).toHaveLength(3);
  });

  it("dois códigos seguidos continuam dois, e o código na frase volta com as marcas dele", async () => {
    const blocos = [codigo("a = 1", "Um"), codigo("b = 2", "Dois"), p("O `SELECT  *` e `a\"b\"--c`, *aqui `x` também*.")];
    const volta = await doWord(blocos);
    expect(codigos(volta.blocos).map((b) => b.codigo)).toEqual(["a = 1", "b = 2"]);
    expect(volta.blocos[volta.blocos.length - 1]).toEqual(blocos[2]);
    const { texto } = documentoParaMarkdown(trabalhoDeCodigo(norma, "beiradas", blocos), norma.modelo);
    const doMd = await doMarkdown(texto);
    expect(doMd.blocos[doMd.blocos.length - 1]).toEqual(blocos[2]);
  });

  it("a referência a uma linha volta apontando a linha, inteira ou só com o número", async () => {
    const citado = codigo("a = 1\nb = 2\nc = 3", "Um", { id: "cod-1", numerarLinhas: true, linhasCitadas: [{ id: "lin-1", linha: 1 }, { id: "lin-2", linha: 2 }] });
    const ref = (alvo: string, soNumero?: true) => ({ referenciaCruzada: { alvo, ...(soNumero ? { soNumero } : {}) } });
    const volta = await doWord([{ tipo: "paragrafo", trechos: [{ texto: "Na " }, ref("lin-1"), { texto: ", e nas linhas " }, ref("lin-1", true), { texto: " e " }, ref("lin-2", true), { texto: " do programa." }] }, citado]);
    expect(escrito(volta.blocos)).toEqual(["Na @1, e nas linhas @1# e @2# do programa.", "codigo - n (Um) 3"]);
  });

  it("um código ainda sem programa volta com o título e a fonte, e a tabulação de um código na frase volta tabulação", async () => {
    const volta = await doWord([p("Antes."), codigo("", "Só o título", { fonte: t("Os autores."), fontePropria: undefined }), { tipo: "paragrafo", trechos: [{ texto: "Um " }, { texto: "a\tb", marcas: ["codigo"] }, { texto: " aqui." }] }]);
    expect(codigos(volta.blocos)).toEqual([{ tipo: "codigo", codigo: "", titulo: [{ texto: "Só o título" }], fonte: [{ texto: "Os autores." }] }]);
    expect(escrito(volta.blocos)[2]).toBe("Um `a\tb` aqui.");
  });

  it("um marcador do Word que acaba entre duas linhas não parte o código em dois", async () => {
    const arquivos = unzipSync(await documentoParaWordComLista(trabalhoDeCodigo(norma, "beiradas", [codigo("a = 1\nb = 2\nc = 3", "Um"), p("Fim.")]), norma.modelo, { csl: norma.csl }));
    const xml = strFromU8(arquivos["word/document.xml"]);
    const com = xml.replace(/(<w:r>(?:(?!<w:r>)[\s\S])*?>a = 1<)/, `<w:bookmarkStart w:id="9999" w:name="_GoBack"/>$1`).replace(/(>b = 2<\/w:t><\/w:r><\/w:p>)/, `$1<w:bookmarkEnd w:id="9999"/>`);
    expect(com.match(/9999/g)).toHaveLength(2);
    arquivos["word/document.xml"] = strToU8(com);
    expect(codigos((await abrir("t.docx", zipSync(arquivos))).blocos).map((b) => b.codigo)).toEqual(["a = 1\nb = 2\nc = 3"]);
  });

  it("os trabalhos de prova voltam com os códigos iguais, também dentro de um teorema", async () => {
    for (const qual of ["do LaTeX", "beiradas"] as const) {
      const doc = trabalhoDeCodigo(norma, qual);
      const volta = await abrir("t.docx", await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }));
      const resumo = (b: Codigo) => ({ codigo: b.codigo, linguagem: b.linguagem, numeros: b.numerarLinhas, dentro: (b as Bloco).noEnunciado });
      expect(codigos(volta.blocos).map(resumo)).toEqual(codigos(doc.blocos as Bloco[]).map(resumo));
    }
  });
});

describe("o Markdown de fora", () => {
  it("a linguagem, os atributos do Pandoc, as linhas em branco e o bloco escrito só com o recuo", async () => {
    const r = await doMarkdown("```Python\nx = 1\n\n\ty = 2\n```\n\n~~~ {.r .numberLines}\nx[[1]]\n~~~\n\nTexto:\n\n    a[[i]] == b[[j]]\n      %% não é comentário %%\n\nFim.\n");
    expect(codigos(r.blocos)).toEqual([
      { tipo: "codigo", codigo: "x = 1\n\n\ty = 2", linguagem: "python", titulo: [], fonte: [] },
      { tipo: "codigo", codigo: "x[[1]]", linguagem: "r", numerarLinhas: true, titulo: [], fonte: [] },
      { tipo: "codigo", codigo: "a[[i]] == b[[j]]\n  %% não é comentário %%", titulo: [], fonte: [] },
    ]);
    expect(r.conferencia.simples).toEqual([]);
    expect(r.conferencia.naoVeio).toEqual([]);
  });

  it("os parágrafos recuados de uma nota e de um item de lista são texto: a fórmula neles é fórmula", async () => {
    const formulas = (x: unknown) => (JSON.stringify(x).match(/"formula":/g) ?? []).length;
    for (const [texto, quantas] of [
      ["Texto.[^1]\n\n[^1]: Primeiro.\n\n    Segundo com $x^2$ e ==marca==.\n\nFim.\n", 1],
      ["- item\ncontinua\n\n    segundo $x$\n", 1],
      ["10. item\n\n    segundo $x$\n\n    - sub\n\n        fundo $y$\n", 2],
      ["T[^1]\n\n[^1]: - a\n\n    b $x$\n", 1],
      // Depois de um parágrafo de fora da lista, e de um traço no meio da página, os quatro espaços voltam a ser de um código.
      ["- item $a$\n\ntexto\n\n    codigo $x$\n", 1],
      ["* * *\n\n    codigo $x$\n", 0],
    ] as const) {
      const { blocos } = await doMarkdown(texto);
      expect(formulas(blocos), texto).toBe(quantas);
      expect(codigos(blocos).length, texto).toBe(texto.includes("codigo") ? 1 : 0);
    }
  });

  it("o trecho entre crases logo depois de uma crase ou de uma barra escrita com a barra", async () => {
    const r = await doMarkdown("Um \\``$a$ ==b==`, dois \\\\`$c$` e \\`$x$\\`.\n");
    expect(r.blocos).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "Um `" }, { texto: "$a$ ==b==", marcas: ["codigo"] }, { texto: ", dois \\" }, { texto: "$c$", marcas: ["codigo"] }, { texto: " e `" }, { formula: "x" }, { texto: "`." }] }]);
  });

  it("dentro de uma lista e de uma citação: fica no lugar dele, com o recuo e os colchetes", async () => {
    const r = await doMarkdown("- Um\n- Dois:\n\n  ```r\n  x[[1]] == $a$\n    y\n  ```\n\n  Mais.\n- Três\n  - Dentro\n\n    ```c\n    int a;\n    ```\n  - Último\n\n> Antes.\n>\n> ```sh\n> [[ -f a ]]  == b\n> ```\n>\n> Depois.\n");
    expect(codigos(r.blocos).map((b) => [b.linguagem, b.codigo])).toEqual([["r", "x[[1]] == $a$\n  y"], ["c", "int a;"], ["bash", "[[ -f a ]]  == b"]]);
    expect(escrito(r.blocos)).toEqual(["lista: Um / Dois:", "codigo r (`x`) 2", "Mais.", "lista: Três(Dentro)", "codigo c () 1", "lista: Último", "> Antes.", "codigo bash () 1", "> Depois."].map((l) => l.replace("(`x`)", "()")));
    expect(r.conferencia.naoVeio).toEqual([]);
  });

  it("o trecho entre crases é código, e nada dentro dele se lê como outra coisa", async () => {
    const r = await doMarkdown("O `x[[1]]`, o ``a`b $c$`` e o `==d==  e` com `[@silva]`.\n\n| `a\\|b` | c |\n| --- | --- |\n| 1 | 2 |\n");
    expect(escrito(r.blocos)[0]).toBe("O `x[[1]]`, o `a`b $c$` e o `==d==  e` com `[@silva]`.");
    const tabela = r.blocos[1];
    expect(tabela.tipo === "tabela" && tabela.linhas[0][0]).toEqual([{ texto: "a|b", marcas: ["codigo"] }]);
  });
});

describe("as páginas", () => {
  const pagina = (html: string) => lerHtml(html).blocos;
  it.each([
    ['<pre><code class="language-python">if a:\n    b  = 1\n\n\tc\n</code></pre>', { codigo: "if a:\n    b  = 1\n\n\tc", linguagem: "python" }],
    ['<div class="highlight highlight-source-js"><pre>a <span class="pl-k">=&gt;</span> b</pre></div>', { codigo: "a => b", linguagem: "javascript" }],
    ['<pre class="brush: sql; gutter: true">SELECT 1</pre>', { codigo: "SELECT 1", linguagem: "sql" }],
    ['<div class="sourceCode"><pre class="sourceCode r"><code class="sourceCode r">x &lt;- 1</code></pre></div>', { codigo: "x <- 1", linguagem: "r" }],
    ["<pre>a<br>&nbsp;&nbsp;b</pre>", { codigo: "a\n  b" }],
    ["<pre><div>a</div><div>  b</div><div><br></div><div>c</div></pre>", { codigo: "a\n  b\n\nc" }],
    ['<table><tr><td class="gutter"><pre>1\n2</pre></td><td class="code"><pre><code class="language-c">int a;\nint b;</code></pre></td></tr></table>', { codigo: "int a;\nint b;", linguagem: "c", numerarLinhas: true }],
  ])("%s", (html, esperado) => {
    expect(pagina(html)).toEqual([{ tipo: "codigo", ...esperado }]);
  });

  it("no meio da frase, na lista e na citação", () => {
    const blocos = pagina("<p>O <code>ls</code> lista.</p><ul><li>Um<pre>a\n b</pre></li><li>Dois</li></ul><blockquote><p>Antes.</p><pre>c</pre><p>Depois.</p></blockquote>");
    expect(blocos.map((b) => b.tipo)).toEqual(["paragrafo", "lista", "codigo", "lista", "citacaoLonga", "codigo", "citacaoLonga"]);
    expect(blocos[0]).toEqual({ tipo: "paragrafo", conteudo: [{ tipo: "texto", texto: "O " }, { tipo: "texto", texto: "ls", marcas: ["codigo"] }, { tipo: "texto", texto: " lista." }] });
  });
});
