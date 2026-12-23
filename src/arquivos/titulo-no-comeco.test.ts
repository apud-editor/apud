// O título do trabalho no começo do texto (R14h, versão 55): os trabalhos de
// antes, em que ele era uma linha que não ficava no texto, abrem com o mesmo
// PDF (o código Typst), o mesmo Word e o mesmo Markdown. Os arquivos titulo-*
// e as saídas ao lado foram gravados pelo programa de antes (main em a225a20,
// 22/12/2026), com trabalhos de teste.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normaDoTrabalho } from "../modelos/norma";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { contarTrabalho } from "../documento/contagem";
import { aberturaDe, ehFimDaAbertura, textoDe } from "../documento/lista";
import { ehTexto, type Bloco, type Titulo } from "../documento/modelo";
import { ehCapitulo, tituloDoComecoDe, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { estilosEmbutidos } from "../modelos/embutidos";
import { gabaritoDo } from "../../scripts/word-lib";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO } from "./formato";

const pasta = join(import.meta.dirname, "exemplos");
const ler = (nome: string) => readFileSync(join(pasta, nome), "utf8");

function abrir(nome: string) {
  const texto = ler(`${nome}.apud`);
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(`${nome}: ${r.erro}`);
  const t = r.trabalho;
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  return { texto, r, t, n, doTexto: textoDe(t.documento) };
}

const escrito = (b: Bloco | undefined) => (b?.tipo === "titulo" ? b.trechos.map((x) => (ehTexto(x) ? x.texto : "")).join("") : undefined);
const comMarca = (texto: Bloco[]) => texto.filter((b): b is Titulo => b.tipo === "titulo" && !!b.doTrabalho);

const COM_O_BLOCO = ["artigo-apa-versao-12", "ajustes-do-texto-apa-versao-51", "titulo-sai-apa-versao-54", "titulo-sem-abertura-apa-versao-54", "titulo-capitulos-apa-versao-54", "titulo-capitulos-abnt-versao-54"];
// Dos três artigos, dois não têm título e, no terceiro, a pessoa tirou a linha.
const SEM_O_BLOCO = ["artigo-apa-versao-18", "artigo-apa-versao-33", "artigo-apa-versao-48", "titulo-tirado-apa-versao-54", "titulo-escrito-apa-versao-54", "titulo-escrito-abnt-versao-54", "titulo-no-alto-apa-versao-54"];

describe.each([...COM_O_BLOCO, ...SEM_O_BLOCO])("o trabalho de antes %s", (nome) => {
  const { texto, r, t, n, doTexto } = abrir(nome);
  const opcoes = { titulo: t.nome, csl: n.csl };

  it("sai no PDF, no Word e no Markdown como antes", async () => {
    expect(JSON.parse(texto).versao).toBeLessThan(55);
    expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(ler(`${nome}.typ`));
    expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(ler(`${nome}.word.xml`));
    expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(ler(`${nome}.md`));
  }, 60_000);

  it.runIf(existsSync(join(pasta, `${nome}.contagem.json`)))("conta as mesmas palavras de antes", () => {
    const contagem = contarTrabalho({ abertura: { blocos: [] }, blocos: doTexto, titulo: tituloPorExtenso(t.documento.dados), citacao: () => ({ corpo: "(Autor, 2020)" }), referenciaCruzada: () => "Tabela 1", rotuloDoResumo: () => "Resumo", referencias: null });
    expect(JSON.stringify(contagem, null, 2) + "\n").toBe(ler(`${nome}.contagem.json`));
  });

  it(COM_O_BLOCO.includes(nome) ? "ganha o título no começo do texto, uma vez só" : "não ganha nada no começo do texto", () => {
    const doComeco = tituloDoComecoDe(t.documento);
    if (COM_O_BLOCO.includes(nome)) {
      expect(doTexto[0]).toBe(doComeco);
      expect(comMarca(doTexto)).toEqual([doComeco]);
      expect(escrito(doTexto[0])).toBe(tituloPorExtenso(t.documento.dados));
    } else {
      expect(doComeco).toBeUndefined();
      expect(comMarca(doTexto)).toEqual([]);
    }
  });

  it("gravado de novo, abre igual, sem um segundo título e sem o «só este» da linha de antes", () => {
    const regravado = escreverArquivo(t);
    expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    expect(aberturaDe(t.documento).filter(ehFimDaAbertura)).toEqual(aberturaDe(t.documento).length ? [{ tipo: "titulo", nivel: 1, repetido: true }] : []);
    expect(JSON.stringify(t.ajustes)).not.toContain("repetir no começo do texto");
  });
});

describe("o que cada trabalho de antes tem no começo do texto", () => {
  it("a epígrafe e a quebra de página continuam no texto, depois do título", () => {
    const { t, doTexto } = abrir("titulo-sai-apa-versao-54");
    expect(doTexto.slice(0, 3).map((b) => b.tipo)).toEqual(["titulo", "epigrafe", "quebra"]);
    expect(aberturaDe(t.documento).some((b) => b.tipo === "epigrafe")).toBe(false);
  });

  it("na APA de fábrica, o bloco não leva nenhum «só este»; num modelo que numera os títulos, leva o que o tira da conta", () => {
    expect(abrir("titulo-sai-apa-versao-54").doTexto[0]).toEqual({ tipo: "titulo", nivel: 1, doTrabalho: true, trechos: [{ texto: "O acolhimento na clínica-escola: relato de dez meses" }] });
    const abnt = abrir("titulo-capitulos-abnt-versao-54").doTexto[0] as Titulo;
    expect(abnt.excecoes?.["numerar sozinho"]).toBe("não");
  });

  it("o Título 1 que a pessoa escreveu igual ao título continua como capítulo, na APA e na ABNT", () => {
    for (const nome of ["titulo-escrito-apa-versao-54", "titulo-escrito-abnt-versao-54"]) {
      const { t, doTexto } = abrir(nome);
      expect(escrito(doTexto[0])).toBe(tituloPorExtenso(t.documento.dados));
      expect(ehCapitulo(doTexto[0], tituloDoComecoDe(t.documento))).toBe(true);
    }
  });
});

describe("a marca do título no arquivo", () => {
  const { t } = abrir("titulo-sai-apa-versao-54");
  const mudado = (muda: (a: { versao: number; documento: { versao: number; blocos: Record<string, unknown>[] } }) => void) => {
    const a = JSON.parse(escreverArquivo(t));
    muda(a);
    return lerArquivo(JSON.stringify(a));
  };
  const doTitulo = (blocos: Record<string, unknown>[]) => blocos.find((b) => b.doTrabalho)!;

  it("só existe da versão 55 em diante, e só como verdadeira", () => {
    expect(mudado(() => {}).ok).toBe(true);
    expect(mudado((a) => (doTitulo(a.documento.blocos).doTrabalho = false)).ok).toBe(false);
    expect(
      mudado((a) => {
        a.versao = 54;
        a.documento.versao = 54;
      }).ok,
    ).toBe(false);
  });

  it("o fim da Abertura não tem mais «só este»", () => {
    expect(mudado((a) => (a.documento.blocos.find((b) => b.repetido)!.excecoes = { "repetir no começo do texto": "não" })).ok).toBe(false);
  });

  it("apagado, não volta ao salvar e abrir", () => {
    const sem = { ...t, documento: { ...t.documento, blocos: t.documento.blocos.filter((b) => !("doTrabalho" in b)) } };
    const lido = lerArquivo(escreverArquivo(sem));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho).toEqual(sem);
    expect(tituloDoComecoDe(lido.trabalho.documento)).toBeUndefined();
  });
});
