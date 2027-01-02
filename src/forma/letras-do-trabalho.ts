// As letras que um trabalho usa (R27o-3): a do texto, a das referências, a dos títulos que ele tem e a de cada peça da capa e das
// outras folhas em faixas. O PDF olha se a Latin Modern está entre elas; o Exportar avisa das que só vêm com o Apud.

import { textoDe } from "../documento/lista";
import { FOLHAS_EM_FAIXAS, type Documento, type FolhaEmFaixas } from "../documento/modelo";
import type { FormaResolvida } from ".";
import { elementosQueSaem } from "./folhas-da-abertura";
import { faixasDaFolha } from "./pecas";

const ehFolhaEmFaixas = (tipo: string): tipo is FolhaEmFaixas => (FOLHAS_EM_FAIXAS as readonly string[]).includes(tipo);

export function letrasDoTrabalho(doc: Documento, forma: FormaResolvida): string[] {
  const niveis = new Set<number>(textoDe(doc).flatMap((b) => (b.tipo === "titulo" ? [b.nivel] : [])));
  const letras = new Set([forma.texto.fonte, ...forma.titulos.niveis.filter((_, i) => niveis.has(i + 1)).map((n) => n.fonte), forma.titulos.semNumero.fonte, forma.referencias.fonte]);
  for (const el of elementosQueSaem(doc, forma.modelo)) {
    if (!ehFolhaEmFaixas(el.tipo)) continue;
    const faixas = faixasDaFolha(forma.modelo, el.tipo, "faixas" in el ? el.faixas : undefined, doc.dados);
    for (const p of [...faixas.topo, ...faixas.meio, ...faixas.pe]) letras.add(forma.abertura.daPeca(p, el.tipo).fonte);
  }
  return [...letras];
}
