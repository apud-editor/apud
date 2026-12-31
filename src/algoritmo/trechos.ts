// A linha do algoritmo como o documento a guarda (R27d-2): de trechos para as contas de palavras.ts e linhas.ts, e o comentário em itálico.

import { ehFormula, ehTexto, type Algoritmo, type LinhaDoAlgoritmo, type Trecho } from "../documento/modelo";
import { codigoInteiro } from "../equacoes/ler";
import { comecoDoComentario, papelDaLinha, textoDasPecas, type Peca } from "./palavras";
import { linhasQueSaem, niveisQueValem, type LinhaQueSai } from "./linhas";

export const pecasDaLinha = (trechos: readonly Trecho[]): Peca[] =>
  trechos.map((t) =>
    ehTexto(t) ? { texto: t.texto, tamanho: t.texto.length, negrito: !!t.marcas?.includes("negrito"), codigo: !!t.marcas?.includes("codigo") } : ehFormula(t) ? { tamanho: 1, formula: codigoInteiro(t) } : { tamanho: 1 },
  );

/** A linha não tem nada que apareça. */
export const linhaVazia = (trechos: readonly Trecho[]): boolean => trechos.every((t) => ehTexto(t) && !t.texto.trim());

/** A linha como ela sai: o comentário, do `//` ao fim, em itálico. O documento não guarda esse itálico: ele vem daqui. */
export function comOComentario(trechos: readonly Trecho[]): Trecho[] {
  const comeco = comecoDoComentario(textoDasPecas(pecasDaLinha(trechos)));
  if (comeco === undefined) return [...trechos];
  let pos = 0;
  return trechos.flatMap((t): Trecho[] => {
    const de = pos;
    pos += ehTexto(t) ? t.texto.length : 1;
    if (!ehTexto(t) || pos <= comeco || t.marcas?.includes("italico")) return [t];
    const emItalico = (texto: string): Trecho => ({ ...t, texto, marcas: [...(t.marcas?.includes("negrito") ? (["negrito"] as const) : []), "italico", ...(t.marcas ?? []).filter((m) => m !== "negrito")] });
    if (de >= comeco) return [emItalico(t.texto)];
    return [{ ...t, texto: t.texto.slice(0, comeco - de) }, emItalico(t.texto.slice(comeco - de))];
  });
}

/** O contrário, para a linha que volta de um arquivo: no comentário, o itálico não se guarda. */
export function semOItalicoDoComentario(trechos: readonly Trecho[]): Trecho[] {
  const comeco = comecoDoComentario(textoDasPecas(pecasDaLinha(trechos)));
  let pos = 0;
  return trechos.map((t): Trecho => {
    const de = pos;
    pos += ehTexto(t) ? t.texto.length : 1;
    if (comeco === undefined || !ehTexto(t) || de < comeco || !t.marcas?.includes("italico")) return t;
    const { marcas: _tiradas, ...resto } = t;
    const marcas = t.marcas.filter((m) => m !== "italico");
    return marcas.length ? { ...resto, marcas } : resto;
  });
}

/** Uma linha do algoritmo pronta para sair: a da pessoa, com o comentário em itálico, ou o "fim" do programa (sem `linha`). */
export interface LinhaPronta extends LinhaQueSai {
  linha?: LinhaDoAlgoritmo;
  trechos: Trecho[];
}

/** As linhas do algoritmo como elas saem, na ordem, com os números. `fim` é a palavra do programa, quando o modelo a escreve. */
export function linhasProntas(b: Pick<Algoritmo, "linhas">, fim: string | undefined, idioma: string): LinhaPronta[] {
  return linhasQueSaem(
    b.linhas.map((l) => ({ nivel: l.nivel, papel: papelDaLinha(pecasDaLinha(l.trechos), idioma), vazia: linhaVazia(l.trechos) })),
    fim !== undefined,
  ).map((l) => {
    const linha = l.indice === undefined ? undefined : b.linhas[l.indice];
    return { ...l, ...(linha ? { linha } : {}), trechos: linha ? comOComentario(linha.trechos) : [{ texto: fim ?? "", marcas: ["negrito"] }] };
  });
}

/** As linhas com os níveis que valem. */
export function comNiveisCertos(linhas: readonly LinhaDoAlgoritmo[]): LinhaDoAlgoritmo[] {
  const niveis = niveisQueValem(linhas.map((l) => l.nivel));
  return linhas.map((l, i) => (l.nivel === niveis[i] ? l : { ...l, nivel: niveis[i] }));
}
