// A forma das referências, ajustável (R27o-5): cada opção nos estilos do Apud, com obras de todos os tipos e as dos artigos de
// teste; e a amostra dos estilos do catálogo em forma-no-catalogo.test.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { normaEmbutida } from "../modelos/embutidos";
import { montarLista, type PedacoDaLista } from "./lista";
import { prepararReferencias } from "./preparar";

const RAIZ = join(__dirname, "../..");
const lerObras = (arquivo: string) => JSON.parse(readFileSync(join(RAIZ, "testes", arquivo), "utf8")) as Referencia[];
/** As obras dos testes: os 33 tipos e os três artigos. */
const OBRAS = ["prova/referencias.json", "prova/tipos-da-5f-1b.json", "prova/tipos-da-5f-1b-2.json", "artigos/revista-apa/referencias.json", "artigos/univali-abnt/referencias.json", "artigos/tcc-saude-vancouver/referencias.json"].map(lerObras);

/** O texto com o destaque escrito: *itálico*, **negrito**, __sublinhado__. */
export const comDestaque = (ps: readonly PedacoDaLista[]) =>
  ps.map((p) => [p.italico && "*", p.negrito && "**", p.sublinhado && "__"].filter(Boolean).reduce((t, m) => `${m}${t}${m}`, p.texto)).join("");

/** A lista montada com as escolhas de um trabalho. */
function listar(norma: string, obras: Referencia[], ajustes: Record<string, string> = {}, mudar = (csl: string) => csl): Map<string, string> {
  const n = normaEmbutida(norma, ajustes);
  const lista = montarLista(mudar(n.csl), Object.values(prepararReferencias(obras, n.perfil)));
  return new Map(lista.referencias.map((r) => [r.id, comDestaque(r.pedacos)]));
}

describe("o título do livro e o nome da revista no lugar do antigo destaque do título", () => {
  // Até a R27o-4, "referências, destaque do título" trocava o negrito destes cinco lugares do abnt.csl.
  const DO_ANTIGO = /(<text variable="(?:title|container-title)" )font-weight="bold"/g;
  for (const [valor, atributo] of [
    ["itálico", 'font-style="italic"'],
    ["sublinhado", 'text-decoration="underline"'],
    ["negrito", 'font-weight="bold"'],
  ])
    it(`${valor}: a lista da ABNT sai igual à de antes`, () => {
      for (const obras of OBRAS)
        for (const resto of [{}, { "estilo, prenomes": "iniciais" }] as Record<string, string>[]) {
          const antes = listar("ABNT", obras, resto, (csl) => csl.replace(DO_ANTIGO, `$1${atributo}`));
          const agora = listar("ABNT", obras, { ...resto, "estilo, título do livro": valor, "estilo, nome da revista, destaque": valor });
          expect([...agora]).toEqual([...antes]);
        }
    });
});
