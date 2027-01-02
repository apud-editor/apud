// Os títulos sem número e "maiúsculas sozinho" (R27o-2, item 21): a ABNT guardava "RESUMO" já em maiúsculas, e com a
// opção desligada ele saía ao lado de "Abstract". Agora, quem põe as maiúsculas é a opção.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma, estilosDoApud, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { lerPdf, linhas } from "../../scripts/pdf-de-teste";
import { comAbertura, comTexto } from "../documento/lista";
import { documentoVazio, type Documento } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { aplicarMudancas, oQueMudou } from "../modelos/mudou";
import { normaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const TITULOS = ["Resumo", "Abstract", "Sumário", "Agradecimentos", "Errata", "Lista de abreviaturas e siglas", "Lista de símbolos", "Referências", "Glossário"];
const par = (texto: string) => ({ tipo: "paragrafo" as const, trechos: [{ texto }] });

function trabalho(): Documento {
  const base = documentoVazio();
  const obra = { id: "a", tipo: "livro" as const, autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Manual", data: { ano: 2019 } };
  const doc = { ...base, dados: { ...base.dados, tipo: "tcc" as const, titulo: "O cuidado", autores: ["Maria"] }, referencias: [obra] };
  return comAbertura(
    comTexto(doc, [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      { ...par("O texto "), trechos: [{ texto: "O texto " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "a" }] } }] },
      { tipo: "referencias" },
      { tipo: "glossario", termos: [{ termo: [{ texto: "Cuidado" }], definicao: [{ texto: "Atenção" }] }] },
    ] as never),
    [
      { tipo: "errata", referencia: [{ texto: "SILVA, A." }], linhas: [{ folha: "1", linha: "2", ondeSeLe: [{ texto: "a" }], leiaSe: [{ texto: "b" }] }] },
      { tipo: "agradecimentos", paragrafos: [[{ texto: "Obrigada." }]] },
      { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Este trabalho." }]], palavrasChave: ["a"] },
      { tipo: "resumo", idioma: "en", paragrafos: [[{ texto: "This paper." }]], palavrasChave: ["a"] },
      { tipo: "listaDeSiglas", itens: [{ termo: [{ texto: "SUS" }], significado: [{ texto: "Sistema" }] }] },
      { tipo: "listaDeSimbolos", itens: [{ termo: [{ texto: "x" }], significado: [{ texto: "Peso" }] }] },
      { tipo: "sumario" },
    ] as never,
  );
}

type Norma = { modelo: ModeloResolvido; csl: string };
const doc = trabalho();
// Sem a primeira linha, um comentário com a revisão do modelo.
const typst = (n: Norma) => documentoParaTypstComLista(doc, n.modelo, { titulo: "x", csl: n.csl }).replace(/^.*\n/, "");
const word = async (n: Norma) => strFromU8(unzipSync(await documentoParaWordComLista(doc, n.modelo, { csl: n.csl, titulo: "x" }))["word/document.xml"]);
const markdown = (n: Norma) => documentoParaMarkdownComLista(doc, n.modelo, { csl: n.csl }).texto;
const textoDoPdf = async (n: Norma) => (await lerPdf({ doc, modelo: n.modelo, typst: typst(n) })).map((p) => linhas(p).map((l) => l.texto));
const paragrafosDoWord = (xml: string) => (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []).map((p) => p.replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, "").replace(/<[^>]+>/g, ""));
const maiusculas = (t: string) => t.toLocaleUpperCase("pt-BR");

/** As duas maneiras de desligar: a opção e o destaque do nível 1. */
const DESLIGADAS: Array<Record<string, string>> = [{ "Títulos › maiúsculas sozinho": "não" }, { "Títulos › Nível 1 › destaque": "negrito" }];

describe("os títulos sem número da ABNT e as maiúsculas", () => {
  it("com a opção ligada, saem em maiúsculas no texto, no sumário, no Word e no Markdown", async () => {
    const n = carregarNorma("abnt.txt");
    const paginas = await textoDoPdf(n);
    const todas = paginas.flat();
    const noWord = paragrafosDoWord(await word(n));
    const md = markdown(n);
    for (const t of TITULOS) {
      expect(todas, t).toContain(maiusculas(t));
      expect(noWord, t).toContain(maiusculas(t));
      expect(todas.some((l) => l.startsWith(t)) || noWord.some((l) => l.startsWith(t)), t).toBe(false);
      if (t !== "Sumário") expect(md, t).toContain(`# ${maiusculas(t)}\n`);
    }
    // A entrada do sumário.
    const sumario = paginas.find((p) => p.includes("SUMÁRIO"))!;
    expect(sumario.some((l) => l.startsWith("REFERÊNCIAS"))).toBe(true);
    expect(noWord.filter((l) => l.startsWith("REFERÊNCIAS")).length).toBeGreaterThan(1);
  });

  it.each(DESLIGADAS)("desligadas (%o), saem como estão escritos: “Resumo”, “Abstract”, “Referências”", async (ajustes) => {
    const n = carregarNorma("abnt.txt", ajustes);
    const todas = (await textoDoPdf(n)).flat();
    const noWord = paragrafosDoWord(await word(n));
    const md = markdown(n);
    for (const t of TITULOS) {
      expect(todas, t).toContain(t);
      expect(noWord, t).toContain(t);
      if (t !== "Sumário") expect(md, t).toContain(`# ${t}\n`);
      expect(`${todas.join("\n")}\n${noWord.join("\n")}\n${md}`, t).not.toContain(maiusculas(t));
    }
  });

  it("o título que a pessoa escreveu em maiúsculas fica como ela escreveu", async () => {
    const n = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "ABNT da Maria", [["referencias", "título", "OBRAS CITADAS"]]), DESLIGADAS[0]);
    expect((await textoDoPdf(n)).flat()).toContain("OBRAS CITADAS");
    expect(paragrafosDoWord(await word(n))).toContain("OBRAS CITADAS");
    expect(markdown(n)).toContain("# OBRAS CITADAS\n");
    // E a opção não alcança os outros por causa dele.
    expect(markdown(n)).toContain("# Resumo\n");
  });
});

describe("os trabalhos que já existiam", () => {
  /** A cópia da ABNT como ela era até a R27o-2: os títulos em maiúsculas e sem o espaço depois das palavras-chave. */
  function copiaDeAntes(): ModeloResolvido {
    const { modelo } = carregarNorma("abnt.txt");
    const valores = new Map([...modelo.valores].map(([el, props]) => [el, new Map(props)]));
    for (const [el, props] of valores) {
      for (const [p, v] of props) {
        if (v.de !== "ABNT" || !p.startsWith("título") || v.valor.tipo !== "texto" || !(el === "referencias" || el.startsWith("abertura.") || el.startsWith("depois."))) continue;
        const texto = maiusculas(v.valor.valor);
        props.set(p, { ...v, texto, valor: { ...v.valor, valor: texto } });
      }
    }
    const doEspaco = carregarModelo("em-branco.txt").valores.get("abertura.resumo.palavrasChave")!.get("espaço depois")!;
    valores.get("abertura.resumo.palavrasChave")!.set("espaço depois", doEspaco);
    return { ...modelo, identificacao: { ...modelo.identificacao, revisao: 47 }, valores };
  }
  const atual = carregarNorma("abnt.txt").modelo;
  const norma = (m: ModeloResolvido, ajustes: Record<string, string>) => normaDoTrabalho(m, estilosDoApud(), ajustes);

  it("com as maiúsculas ligadas, os títulos novos entram sem pergunta, e tudo sai igual; o espaço não entra", async () => {
    const copia = copiaDeAntes();
    expect(oQueMudou(copia, atual)?.perguntar).toEqual([]);
    const nova = aplicarMudancas(copia, atual, []);
    expect(nova.valores.get("abertura.resumo")!.get("título em português")!.texto).toBe("Resumo");
    expect(nova.valores.get("abertura.resumo.palavrasChave")!.get("espaço depois")!.texto).toBe("nenhuma");
    const [a, d] = [norma(copia, {}), norma(nova, {})];
    expect(typst(d)).toBe(typst(a));
    expect(await word(d)).toBe(await word(a));
    expect(markdown(d)).toBe(markdown(a));
  });

  it("com elas desligadas, o trabalho fica como estava, com todos os títulos em maiúsculas", async () => {
    for (const ajustes of DESLIGADAS) {
      const copia = copiaDeAntes();
      expect(oQueMudou(copia, atual, ajustes)?.perguntar).toEqual([]);
      const nova = aplicarMudancas(copia, atual, [], ajustes);
      expect(nova.valores.get("abertura.resumo")!.get("título em português")!.texto).toBe("RESUMO");
      expect(typst(norma(nova, ajustes))).toBe(typst(norma(copia, ajustes)));
      const todas = (await textoDoPdf(norma(nova, ajustes))).flat();
      expect(todas).toContain("RESUMO");
      expect(todas).toContain("REFERÊNCIAS");
    }
    // A opção desligada sozinha não muda o "ABSTRACT" desse trabalho, que sempre saiu assim.
    const nova = aplicarMudancas(copiaDeAntes(), atual, [], DESLIGADAS[0]);
    expect((await textoDoPdf(norma(nova, DESLIGADAS[0]))).flat()).toContain("ABSTRACT");
  });

  const ABERTURA = ["AGRADECIMENTOS", "RESUMO", "ABSTRACT", "LISTA DE SÍMBOLOS", "SUMÁRIO"];
  /** O que sai em cada um desses lugares, no PDF e no Word, seja qual for a caixa. */
  async function titulosDe(n: Norma): Promise<string[][]> {
    const achar = (ls: string[]) => ABERTURA.map((t) => ls.find((l) => maiusculas(l) === t) ?? "");
    return [achar((await textoDoPdf(n)).flat()), achar(paragrafosDoWord(await word(n)))];
  }

  it("com elas desligadas e um título da pessoa no modelo dela, todos continuam em maiúsculas", async () => {
    const copia = copiaDeAntes();
    const resumo = new Map(copia.valores.get("abertura.resumo"));
    const v = resumo.get("título em português")!;
    const comTitulo = { ...copia, valores: new Map(copia.valores).set("abertura.resumo", resumo.set("título em português", { ...v, valor: { tipo: "texto" as const, valor: "Resumo" }, texto: "Resumo", de: "ABNT da Maria" })) };
    expect(await titulosDe(norma(comTitulo, DESLIGADAS[0]))).toEqual([ABERTURA, ABERTURA]);
  });

  it("e também no modelo salvo desse trabalho, em que os títulos passam a ser da pessoa", async () => {
    const copia = copiaDeAntes();
    const salvo = { ...copia, valores: new Map([...copia.valores].map(([el, props]) => [el, new Map([...props].map(([p, v]) => [p, p.startsWith("título") ? { ...v, de: "ABNT da Maria" } : v]))])) };
    expect(await titulosDe(norma(salvo, DESLIGADAS[0]))).toEqual([ABERTURA, ABERTURA]);
  });

  it("na APA, quem pediu as maiúsculas no destaque dos títulos sem número continua com elas na Abertura", async () => {
    const n = carregarNorma("apa.txt", { "Títulos › Nível 1 › Título sem número › destaque": "maiúsculas, negrito" });
    expect(await titulosDe(n)).toEqual([ABERTURA, ABERTURA]);
    // E a mesma pessoa, com a opção desligada por ela, não.
    const desligada = carregarNorma("apa.txt", { "Títulos › Nível 1 › Título sem número › destaque": "maiúsculas, negrito", "Títulos › Nível 1 › Título sem número › maiúsculas sozinho": "não" });
    expect((await titulosDe(desligada))[0]).toContain("Resumo");
  });
});
