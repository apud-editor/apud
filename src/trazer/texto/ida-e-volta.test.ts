// @vitest-environment jsdom
// A ida e volta do Markdown (16c): os trabalhos do marco (testes/artigos) e o documento de prova, exportados pelo
// Apud em Markdown (os dois jeitos de citação) e reabertos pela porta de entrada, voltam com a mesma estrutura:
// os títulos e os níveis, as notas, as tabelas, as figuras, as citações longas e, no jeito do Pandoc, as citações
// ligadas às obras. O Pandoc devolve também os dados do trabalho e os textos da Abertura.

import { describe, expect, it } from "vitest";
import { pacoteDoMarkdownComLista } from "../../markdown/com-lista";
import { pedidoDaProva, pedidoDoArtigo, type Pedido } from "../../../scripts/word-lib";
import { pecasDe, textoDe } from "../../documento/lista";
import { tituloDoComecoDe } from "../../documento/titulo-do-comeco";
import { textoSimples, type Bloco, type Documento } from "../../documento/modelo";
import { abrirArquivo, type ArquivoAberto } from "./abrir";
import { AVISO_DA_CITACAO_SEM_OBRA } from "./reconhecer";

type Jeito = "pronto" | "pandoc";

async function idaEVolta(p: Pedido, jeito: Jeito): Promise<ArquivoAberto> {
  const { csl, listas, citacoes } = p.opcoes;
  const pacote = await pacoteDoMarkdownComLista(p.doc, p.modelo, { nomeBase: "trabalho", csl, listas, citacoes, citacoesComo: jeito });
  if (pacote.tipo === "pasta") throw new Error("o pacote devia ser um arquivo só");
  const r = await abrirArquivo(pacote.tipo === "zip" ? "trabalho.zip" : "trabalho.md", pacote.bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r;
}

const SEM_NUMERO = /^\d+(?:\.\d+)*\.?\s+/;
const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Os títulos como (nível, texto sem o número que o Apud escreve na frente). */
const titulos = (blocos: Bloco[]) => blocos.flatMap((b) => (b.tipo === "titulo" ? [`${b.nivel} ${textoSimples(b.trechos).replace(SEM_NUMERO, "")}`] : []));
const quantos = (blocos: Bloco[], chave: string) => (JSON.stringify(blocos).match(new RegExp(`"${chave}":`, "g")) ?? []).length;
/** As citações cujas obras estão todas no cadastro e sem grifo nem tradução: as que o Apud escreve com a chave (as outras saem como texto). */
function citacoesComObra(blocos: Bloco[], cadastradas: Set<string>): number {
  let n = 0;
  const chaves = (x: unknown, saida: string[]) => {
    if (Array.isArray(x)) x.forEach((y) => chaves(y, saida));
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) typeof v === "string" && k === "referencia" ? saida.push(v) : chaves(v, saida);
    return saida;
  };
  const andar = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(andar);
    else if (x && typeof x === "object") {
      const c = (x as { citacao?: unknown }).citacao;
      if (c) {
        const ids = chaves(c, []);
        if (ids.length && ids.every((id) => cadastradas.has(id)) && !/"(grifo|traducao)":true/.test(JSON.stringify(c))) n++;
      } else Object.values(x).forEach(andar);
    }
  };
  andar(blocos);
  return n;
}
const contar = (blocos: Bloco[], tipo: Bloco["tipo"]) => blocos.filter((b) => b.tipo === tipo).length;

const CASOS: { nome: string; pedido: () => Pedido }[] = [
  { nome: "o artigo da Univali (ABNT)", pedido: () => pedidoDoArtigo("univali-abnt") },
  { nome: "o artigo de revista (APA)", pedido: () => pedidoDoArtigo("revista-apa") },
  { nome: "o TCC de saúde (ABNT com Vancouver)", pedido: () => pedidoDoArtigo("tcc-saude-vancouver") },
  { nome: "o documento de prova (ABNT)", pedido: () => pedidoDaProva("abnt.txt", {}) },
];

for (const caso of CASOS) {
  describe(`a ida e volta de ${caso.nome}`, () => {
    for (const jeito of ["pronto", "pandoc"] as Jeito[]) {
      it(`volta com a mesma estrutura (citações ${jeito === "pandoc" ? "no jeito do Pandoc" : "como texto pronto"})`, async () => {
        const p = caso.pedido();
        const original: Documento = p.doc;
        const volta = (await idaEVolta(p, jeito)).trazido;
        // Os títulos do corpo (o "REFERÊNCIAS" do texto pronto é a lista escrita, não um título do trabalho).
        const dosTitulos = titulos(volta.blocos).filter((t) => !(jeito === "pronto" && /^1 referencias$/.test(semAcento(t))));
        // O título do trabalho no começo do texto (APA) não se repete no .md (R14h).
        expect(dosTitulos).toEqual(titulos(textoDe(original).filter((b) => b !== tituloDoComecoDe(original))));
        for (const tipo of ["tabela", "figura"] as const) expect(contar(volta.blocos, tipo), tipo).toBe(contar(textoDe(original), tipo));
        // A dedicatória e a epígrafe não têm título no .md: ficam como citações longas no alto do texto (a 16f as sugere).
        const soltas = pecasDe(original).filter((b) => b.tipo === "dedicatoria" || b.tipo === "epigrafe").length;
        expect(contar(volta.blocos, "citacaoLonga"), "citações longas").toBe(contar(textoDe(original), "citacaoLonga") + soltas);
        expect(quantos(volta.blocos, "nota"), "notas").toBe(quantos(textoDe(original), "nota"));
        expect(volta.imagens.length, "imagens").toBe(original.imagens.length);
        expect(volta.conferencia.naoVeio).toEqual([]);

        if (jeito === "pandoc") {
          // As citações voltam ligadas às obras, a mesma quantidade, e as obras vêm com a chave que o .bib dá.
          const citacoes = citacoesComObra(textoDe(original), new Set(original.referencias.map((r) => r.id)));
          expect(quantos(volta.blocos, "citacao"), "citações").toBe(citacoes);
          expect(volta.conferencia.reconhecido.citacoes ?? 0).toBe(citacoes);
          if (citacoes) {
            expect(volta.referencias.length).toBeGreaterThan(0);
            // A citação que o Apud escreve como texto (a que não tem obra, como a entrevista "Prefeito 01, 2025") volta como
            // texto, e a conferência diz (16f); as ligadas não entram em nenhum aviso.
            expect(volta.conferencia.simples.map((l) => l.rotulo).filter((r) => /citação|obra/i.test(r) && r !== AVISO_DA_CITACAO_SEM_OBRA)).toEqual([]);
          }
          expect(volta.blocos.at(-1)?.tipo === "referencias" || textoDe(original).at(-1)?.tipo !== "referencias").toBe(true);
        } else {
          expect(quantos(volta.blocos, "citacao"), "no texto pronto, a citação é texto").toBe(0);
          expect(volta.referencias).toEqual([]);
        }

        // Os dados do alto e os textos da Abertura voltam para onde estavam.
        expect(volta.dados?.titulo).toBe(original.dados.titulo);
        expect(volta.dados?.autores).toEqual(original.dados.autores);
        const resumos = pecasDe(original).filter((b) => b.tipo === "resumo").length;
        expect(volta.abertura.filter((b) => b.tipo === "resumo")).toHaveLength(resumos);
      });
    }
  });
}
