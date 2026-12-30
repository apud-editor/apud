// Os textos da abertura (resumo, dedicatória, epígrafe, agradecimentos) são
// parágrafos de texto com negrito, itálico, sublinhado, sobrescrito e subscrito. Estas funções levam
// esses parágrafos para um editorzinho e de volta, com a mesma conversão do
// editor grande. Puras, para testar sem navegador.

import { blocosDoEditor, editorDosBlocos, normalizar } from "../documento/tiptap";
import { ehFormula, ehTexto, type TrechoDoResumo } from "../documento/modelo";

export function paragrafosParaCampo(paragrafos: TrechoDoResumo[][]) {
  return editorDosBlocos(paragrafos.length ? paragrafos.map((trechos) => ({ tipo: "paragrafo" as const, trechos })) : [{ tipo: "paragrafo", trechos: [] }]);
}

/**
 * O que a pessoa escreveu, como parágrafos. As fórmulas (R27a-1) só existem no campo que as aceita, o do resumo. Parágrafos vazios saem. Com
 * `unico`, tudo se junta num parágrafo só (o resumo da ABNT é um parágrafo).
 */
export function campoParaParagrafos(json: Parameters<typeof blocosDoEditor>[0], unico = false): TrechoDoResumo[][] {
  const paragrafos: TrechoDoResumo[][] = [];
  for (const bloco of blocosDoEditor(json)) {
    if (bloco.tipo !== "paragrafo") continue;
    const texto = bloco.trechos.filter((t) => ehTexto(t) || ehFormula(t));
    if (!texto.some((t) => ehFormula(t) || t.texto.trim())) continue;
    paragrafos.push(normalizar(texto) as TrechoDoResumo[]);
  }
  if (!unico || paragrafos.length <= 1) return paragrafos;
  const junto: TrechoDoResumo[] = [];
  paragrafos.forEach((p, i) => {
    if (i) junto.push({ texto: " " });
    junto.push(...p);
  });
  return [normalizar(junto) as TrechoDoResumo[]];
}
