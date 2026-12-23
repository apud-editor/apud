// @vitest-environment jsdom
// A ida e volta do LibreOffice (16e): os três trabalhos do marco (testes/artigos), exportados pelo próprio
// Apud em .docx e convertidos em .odt pelo LibreOffice (scripts/exemplos-do-odt.ts), voltam a abrir com a
// mesma estrutura: os títulos e os níveis, as notas, as citações longas, as tabelas (com as junções, o
// cabeçalho, a legenda e a fonte) e as figuras (com a imagem, a legenda e a fonte). É a prova principal da 16e,
// a mesma da 16b (o .docx), com um passo a mais: o LibreOffice entre o Word do Apud e o Apud.
//
// O que não volta, e por quê: a Abertura (a capa e as primeiras páginas entram como parágrafos; a pessoa as
// refaz na Abertura, como diz o plano), a lista de referências (entra como texto, com o título dela) e as
// citações (o .docx do Apud as escreve como texto: elas entram como texto, e a 16f as reconhece).

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { pedidoDoApud } from "../../../scripts/word-lib";
import { textoDe } from "../../documento/lista";
import { tituloDoComecoDe } from "../../documento/titulo-do-comeco";
import { ehNota, textoSimples, type Bloco, type Imagem, type Trecho } from "../../documento/modelo";
import { lerOdt } from "./odt";
import { traduzir } from "./tradutor";


const limpo = (t: string) => t.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-BR");
const texto = (trechos: Trecho[]) => limpo(textoSimples(trechos));
const titulos = (blocos: Bloco[]) => blocos.flatMap((b) => (b.tipo === "titulo" ? [`${b.nivel} ${texto(b.trechos)}`] : []));
const notas = (blocos: Bloco[]) => blocos.flatMap((b) => ("trechos" in b ? b.trechos.filter(ehNota).map((n) => limpo(textoSimples(n.nota.trechos))) : []));
const paragrafosDasCitacoes = (blocos: Bloco[]) => blocos.flatMap((b) => (b.tipo === "citacaoLonga" ? b.paragrafos.map(texto) : []));

function tabelas(blocos: Bloco[]) {
  return blocos.flatMap((b) =>
    b.tipo === "tabela" ? [{ linhas: b.linhas.length, colunas: b.linhas[0]?.length ?? 0, juncoes: b.juncoes ?? [], cabecalho: b.cabecalho, titulo: texto(b.titulo), comFonte: b.fonte.length > 0 }] : [],
  );
}

function figuras(blocos: Bloco[], imagens: Imagem[]) {
  return blocos.flatMap((b) => (b.tipo === "figura" ? [{ titulo: texto(b.titulo), comFonte: b.fonte.length > 0, imagem: imagens.find((i) => i.id === b.imagem)?.dados.slice(0, 200) }] : []));
}

describe("ida e volta: os trabalhos do marco exportados pelo Apud em .docx e convertidos em .odt pelo LibreOffice voltam com a mesma estrutura", () => {
  // Quantos títulos, notas, citações longas, tabelas e figuras cada um tem (para o teste não passar à toa).
  const QUANTOS: Record<string, [number, number, number, number, number]> = {
    "univali-abnt": [6, 1, 8, 1, 1],
    "revista-apa": [5, 1, 7, 1, 1],
    "tcc-saude-vancouver": [6, 0, 1, 1, 1],
  };
  for (const pasta of Object.keys(QUANTOS)) {
    it(pasta, async () => {
      const p = pedidoDoApud(pasta);
      const lido = lerOdt(new Uint8Array(readFileSync(`${process.cwd()}/testes/odt/marco-${pasta}.odt`)));
      const volta = await traduzir(lido.documento);
      // O título do trabalho no começo do texto (APA, R14h) sai no arquivo fora do sumário: não conta como título do texto.
      const original = textoDe(p.doc).filter((b) => b !== tituloDoComecoDe(p.doc));
      expect([titulos(original).length, notas(original).length, paragrafosDasCitacoes(original).length, tabelas(original).length, figuras(original, p.doc.imagens).length]).toEqual(QUANTOS[pasta]);

      // Os títulos, com os níveis, na mesma ordem; depois deles, só o título das referências.
      const deAntes = titulos(original);
      const deVolta = titulos(volta.blocos);
      const comeco = deVolta.indexOf(deAntes[0]);
      expect(comeco).toBeGreaterThanOrEqual(0);
      expect(deVolta.slice(comeco, comeco + deAntes.length)).toEqual(deAntes);
      expect(deVolta.slice(comeco + deAntes.length)).toEqual([expect.stringMatching(/^1 referências$/)]);

      // As notas do texto voltam como notas (as da Abertura, como a da afiliação, vêm junto).
      for (const n of notas(original)) expect(notas(volta.blocos).some((v) => v.startsWith(n.slice(0, 40)))).toBe(true);

      // As citações longas: os mesmos parágrafos (sem as citações, que voltam como texto).
      const citacoes = paragrafosDasCitacoes(volta.blocos);
      expect(citacoes).toHaveLength(paragrafosDasCitacoes(original).length);
      paragrafosDasCitacoes(original).forEach((c, i) => expect(citacoes[i].startsWith(c.slice(0, 40))).toBe(true));

      // As tabelas e as figuras, com a legenda (sem o "Tabela 1 –", que o modelo escreve) e a fonte.
      expect(tabelas(volta.blocos)).toEqual(tabelas(original));
      expect(figuras(volta.blocos, volta.imagens)).toEqual(figuras(original, p.doc.imagens));

      // As listas (nenhum dos três tem) e o que não veio: nada da estrutura do texto.
      expect(volta.blocos.filter((b) => b.tipo === "lista")).toHaveLength(original.filter((b) => b.tipo === "lista").length);
      expect(volta.conferencia.naoVeio.map((l) => l.rotulo)).not.toContain("Imagem (insira pela Figura)");
    });
  }
});
