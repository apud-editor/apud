import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { nomesDoIndice } from "../estilo/ler-o-estilo";
import { VARIAVEIS_DE_ANTES } from "../tema/variaveis-de-antes";

// R5e-1: as peças novas usam só as variáveis do sistema de design (documentos/consulta/sistema-de-design.md) e a letra
// IBM Plex Sans. Nenhuma cor nem medida solta, e nenhuma variável "de antes da reforma" (a lista das que saíram na R6n-1 está
// em src/tema/variaveis-de-antes.ts; o tema.css não declara mais nenhuma).

const temaComComentarios = readFileSync("src/tema/tema.css", "utf-8");
const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const arquivosDeEstilo = nomesDoIndice().filter((n) => n.startsWith("pecas-"));
const estiloDasPecas = arquivosDeEstilo.map((n) => ({ nome: `src/estilo/${n}`, css: readFileSync(join("src/estilo", n), "utf-8") }));
const galeriaCss = { nome: "src/pecas/galeria/galeria.css", css: readFileSync("src/pecas/galeria/galeria.css", "utf-8") };
/** As telas refeitas na etapa 6, no fim do índice, depois das peças: valem as mesmas regras de cor, medida, variável e letra
 *  (a ficha do sistema de design, seção 8, "Só as variáveis do sistema"). Cada parte que refaz uma tela põe o arquivo dela aqui. */
const TELAS_REFEITAS = [
  "rolagem.css",
  "toque.css",
  "moldura.css",
  "texto-do-editor.css",
  "campo-do-titulo.css",
  "trabalhos.css",
  "comecar.css",
  "exportar.css",
  "atalhos.css",
  "tabela-e-figura.css",
  "codigo-no-texto.css",
  "algoritmo-no-texto.css",
  "equacoes.css",
  "folha-deitada.css",
  "enunciados.css",
  "abertura.css",
  "preferencias.css",
  "modelos.css",
  "citar.css",
  "previa.css",
  "opcoes-do-bloco.css",
  "configuracoes.css",
  "modelo-mudou.css",
  "janelinha-de-ajustes.css",
  "obras.css",
  "importar-obras.css",
  "conferencia.css",
  "sobre.css",
  "controles-da-janela.css",
  "modo-foco.css",
  "localizar.css",
  "editor-de-modelo.css",
  "janelas-da-escrita.css",
  "pagina-do-pdf.css",
  "janelinhas-do-texto.css",
  "configuracoes-dados.css",
  "notas-e-fora-da-norma.css",
  "abertura-adicionar.css",
  "afiliacoes.css",
  "anotacoes.css",
  "anotar-lendo.css",
  "tela-que-quebrou.css",
  "texto-na-tela.css",
  "movimentos.css",
  "area-de-clique.css",
  "tema-do-windows.css",
];
const estiloDasTelas = TELAS_REFEITAS.map((n) => ({ nome: `src/estilo/${n}`, css: readFileSync(join("src/estilo", n), "utf-8") }));

/** Os .ts e .tsx de src/pecas (sem os testes e as ajudas dos testes). */
function codigoDasPecas(pasta = "src/pecas"): { nome: string; texto: string }[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = join(pasta, e.name);
    if (e.isDirectory()) return codigoDasPecas(caminho);
    if (!/\.tsx?$/.test(e.name) || /\.test\.tsx?$/.test(e.name) || ["montar-no-teste.tsx", "contraste.ts"].includes(e.name)) return [];
    return [{ nome: caminho, texto: readFileSync(caminho, "utf-8") }];
  });
}

/** Os nomes das variáveis "de antes da reforma", que saíram do tema.css. */
function variaveisDeAntes(): Set<string> {
  return new Set(VARIAVEIS_DE_ANTES);
}

describe("o estilo das peças comuns (R5e-1)", () => {
  const antes = variaveisDeAntes();

  it("o tema.css não declara mais nenhuma variável de antes da reforma, e as do sistema de design continuam lá", () => {
    const declaradas = new Set([...semComentarios(temaComComentarios).matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    expect([...antes].filter((v) => declaradas.has(v))).toEqual([]);
    for (const v of ["--canto-8", "--esp-8", "--letra-base", "--fundo", "--principal", "--mel", "--altura-32", "--sombra-relevo", "--logo"]) expect(declaradas.has(v), v).toBe(true);
    expect(antes.size).toBeGreaterThan(60);
  });

  it("o índice do estilo só tem peças (prefixo pecas-) e telas refeitas: nada de antes da reforma", () => {
    expect(arquivosDeEstilo.length).toBeGreaterThanOrEqual(8);
    const indice = nomesDoIndice();
    const primeira = indice.findIndex((n) => n.startsWith("pecas-"));
    expect(primeira).toBe(0);
    const depois = indice.slice(primeira);
    expect(depois.slice(0, arquivosDeEstilo.length).every((n) => n.startsWith("pecas-"))).toBe(true);
    expect(depois.slice(arquivosDeEstilo.length)).toEqual(TELAS_REFEITAS);
  });

  it("nenhuma cor solta: tudo vem de var(--nome)", () => {
    for (const { nome, css } of [...estiloDasPecas, galeriaCss, ...estiloDasTelas]) {
      const sem = semComentarios(css);
      expect(sem.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], `${nome}: hexadecimal`).toEqual([]);
      expect(sem.match(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g) ?? [], `${nome}: rgb/hsl`).toEqual([]);
    }
  });

  it("nenhuma medida solta de letra, canto ou espaço (de 1 a 28 px): vem das variáveis; os valores maiores e as larguras ficam", () => {
    const letra = /^font-size$/;
    const canto = /^border(-(top|bottom)-(left|right))?-radius$/;
    const espaco = /^(padding|margin|gap|row-gap|column-gap)(-(top|right|bottom|left|inline|block))?$/;
    const pixels = (v: string) => [...v.matchAll(/(?<![\w.-])-?\d+(?:\.\d+)?px(?![\w-])/g)].map((m) => m[0]);
    const soltos: string[] = [];
    for (const { nome, css } of [...estiloDasPecas, galeriaCss, ...estiloDasTelas]) {
      for (const m of semComentarios(css).matchAll(/([a-z-]+)\s*:\s*([^;{}]*)(?=[;}])/g)) {
        const [, propriedade, valor] = m;
        const px = pixels(valor);
        if (letra.test(propriedade) && px.length) soltos.push(`${nome}: ${propriedade}: ${valor}`);
        if (canto.test(propriedade) && px.length) soltos.push(`${nome}: ${propriedade}: ${valor}`);
        if (espaco.test(propriedade) && px.some((p) => Math.abs(parseFloat(p)) <= 28)) soltos.push(`${nome}: ${propriedade}: ${valor}`);
      }
    }
    expect(soltos).toEqual([]);
  });

  it("nenhuma variável de antes da reforma, e toda variável usada existe", () => {
    const tema = semComentarios(temaComComentarios);
    const usadas = new Map<string, string>();
    for (const { nome, css } of [...estiloDasPecas, galeriaCss, ...estiloDasTelas]) for (const m of css.matchAll(/var\((--[a-z0-9-]+)/g)) usadas.set(m[1], nome);
    expect(usadas.size).toBeGreaterThan(30);
    const deAntes = [...usadas].filter(([v]) => antes.has(v)).map(([v, onde]) => `${onde}: ${v}`);
    expect(deAntes).toEqual([]);
    // As --md-* são as medidas que a moldura calcula na hora (o lugar do texto, useTextoNoLugar.ts): não moram no tema.
    // As --ancora-… são os nomes que o editor dá a cada página deitada e a cada enunciado, para o desenho se prender neles (R27c).
    // --por-linha e --da-largura são de cada figura com partes (R26b): o editor as escreve nela (nos.ts). --algarismos é de cada código (R27d-1) e de cada algoritmo, e --nivel, de cada linha dele (R27d-2): codigo-no-texto.ts e algoritmo-desenho.ts. As duas da vírgula são de cada célula "Pela vírgula" (R27e-2): virgula-na-tela.ts.
    // Uma variável que o próprio arquivo declara (--etiqueta-do-bloco, em texto-do-editor.css, R6b) também existe.
    const textoDe = (nome: string) => [...estiloDasPecas, galeriaCss, ...estiloDasTelas].find((a) => a.nome === nome)?.css ?? "";
    const faltam = [...usadas]
      .filter(([v, onde]) => !v.startsWith("--md-") && !v.startsWith("--ancora-") && !["--por-linha", "--da-largura", "--algarismos", "--nivel", "--antes-da-virgula", "--depois-da-virgula"].includes(v) && !new RegExp(`${v}\\s*:`).test(tema) && !new RegExp(`${v}\\s*:`).test(semComentarios(textoDe(onde))))
      .map(([v, onde]) => `${onde}: ${v}`);
    expect(faltam).toEqual([]);
  });

  it("a letra é a IBM Plex Sans (var(--fonte-interface)): nenhuma outra família escrita nas peças", () => {
    for (const { nome, css } of [...estiloDasPecas, galeriaCss, ...estiloDasTelas]) {
      const familias = [...semComentarios(css).matchAll(/font-family\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
      // R20c: texto-na-tela.css põe no texto a letra escolhida (tema.css: --fonte-livro, --fonte-nitida, --fonte-maquina).
      // R27a-2: o código LaTeX em largura fixa, e o texto de dentro da fórmula na letra do texto em volta. R27d-1: o código.
      const DAS_EQUACOES = /^(var\(--fonte-(interface|maquina)\)|inherit)$/;
      const permitida = nome.includes("texto-na-tela") ? /^var\(--(fonte-(interface|livro|nitida|maquina)|na-tela-letra)\)$/ : /equacoes|codigo-no-texto/.test(nome) ? DAS_EQUACOES : /^var\(--fonte-interface\)$/;
      expect(familias.filter((f) => !permitida.test(f)), nome).toEqual([]);
    }
    expect(semComentarios(temaComComentarios)).toContain('--fonte-interface: "IBM Plex Sans"');
  });

  it("toda classe das peças leva o prefixo ap-, e nenhuma classe de hoje é tocada", () => {
    for (const { nome, css } of [...estiloDasPecas, galeriaCss]) {
      const classes = [...semComentarios(css).matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((m) => m[1]).filter((c) => !/^\d/.test(c));
      expect(classes.filter((c) => !c.startsWith("ap-")), nome).toEqual([]);
    }
  });
});

describe("o código das peças comuns (R5e-1)", () => {
  const arquivos = codigoDasPecas();

  it("achou o código das peças", () => {
    expect(arquivos.length).toBeGreaterThanOrEqual(10);
  });

  it("nenhuma cor nem medida escrita no código (nada de style={{…}}), e nenhuma variável de antes da reforma", () => {
    const antes = variaveisDeAntes();
    for (const { nome, texto } of arquivos) {
      const semComent = texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(semComent, `${nome}: style`).not.toMatch(/style=\{/);
      expect(semComent.match(/#[0-9a-fA-F]{6}\b/g) ?? [], `${nome}: cor`).toEqual([]);
      for (const m of semComent.matchAll(/var\((--[a-z0-9-]+)/g)) expect(antes.has(m[1]), `${nome}: ${m[1]}`).toBe(false);
    }
  });

  it("nada das telas de hoje: as peças não importam de src/telas nem de src/editor", () => {
    for (const { nome, texto } of arquivos) expect(texto, nome).not.toMatch(/from\s+["']\.\.\/(?:\.\.\/)?(telas|editor)\//);
  });
});
