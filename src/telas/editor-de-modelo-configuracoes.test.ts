// R6l, "nenhuma configuração se perde": as regras que o Editor de modelo oferecia antes da R6l (lidas do Editor antigo, com o
// modelo ABNT e o APA, e guardadas em editor-de-modelo-configuracoes-antes.json) estão todas no Editor refeito, em algum item
// de algum assunto do índice, e o Editor refeito não ganhou regra que não existia. Cada entrada é "item/elemento/propriedade"
// (uma regra do painel) ou "idioma/palavra" (uma linha da tabela de um idioma).
// R6k-4: a lista ganhou "listas/listas/tamanho" (o tamanho das Listas passou a ser delas, não mais o do Texto).
// R26b: e as duas da figura com partes ("letra das partes" e "lugar da letra e da legenda").
// R27o-2: e o espaço depois das palavras-chave.
// R27o-3: e a letra de cada título, as formas das referências, o espaço em volta das equações, o do sumário, as linhas da
// legenda, o destaque do cabeçalho das tabelas e as seções numeradas do apêndice e do anexo.
// R27o-4: e as da capa, da folha de rosto, da banca, da epígrafe e do lugar da figura.
// R27o-5: as onze da forma das referências, no lugar da do destaque do título.
// R27o-7: o lugar das figuras e das tabelas no trabalho, a forma do número delas, a tabela curta e o lugar da nota.
// R27o-8: onde começa a numeração das linhas e o lugar das obras citadas só em tabelas e figuras.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { ABAS, painelDoElemento } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import { ASSUNTOS } from "./editor-de-modelo";
import { ehTabelaDeIdioma, gruposDoIdioma } from "./idiomas-do-modelo";

const antes: Record<string, string[]> = JSON.parse(readFileSync("src/telas/editor-de-modelo-configuracoes-antes.json", "utf-8"));

/** Todas as regras que o Editor oferece para um modelo: as linhas do painel de cada item e as palavras de cada idioma. */
function configuracoesDoEditor(modelo: ModeloResolvido): string[] {
  const saida: string[] = [];
  for (const assunto of ASSUNTOS)
    for (const i of assunto.itens) {
      if (ehTabelaDeIdioma(i.id)) {
        for (const g of gruposDoIdioma(modelo, modelo, i.id, modelo.identificacao.nome)) for (const l of g.linhas) saida.push(`${i.id}/${l.propriedade}`);
        continue;
      }
      for (const s of painelDoElemento(modelo, modelo, i.elemento).secoes)
        for (const a of ABAS) for (const l of s.abas[a]) if (!i.linhas || i.linhas.includes(l.propriedade)) saida.push(`${i.id}/${s.elemento}/${l.propriedade}`);
    }
  return saida;
}

describe("o Editor de modelo refeito oferece as mesmas regras do de antes (nenhuma se perde)", () => {
  for (const [nome, arquivo] of [
    ["ABNT", "abnt.txt"],
    ["APA", "apa.txt"],
  ] as const) {
    it(`${nome}: as ${antes[nome].length} regras de antes continuam, nos assuntos do índice`, () => {
      const agora = new Set(configuracoesDoEditor(carregarModelo(arquivo)));
      const faltam = antes[nome].filter((c) => !agora.has(c));
      expect(faltam).toEqual([]);
      const novas = [...agora].filter((c) => !antes[nome].includes(c));
      expect(novas).toEqual([]);
      expect(agora.size).toBe(antes[nome].length);
    });
  }

  it("cada regra aparece em um item só (a conta não é inflada por itens repetidos)", () => {
    const todas = configuracoesDoEditor(carregarModelo("abnt.txt"));
    expect(new Set(todas).size).toBe(todas.length);
  });
});
