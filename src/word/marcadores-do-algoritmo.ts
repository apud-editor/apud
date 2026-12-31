// Os nomes com que o algoritmo sai no .docx (word/algoritmo.ts) e por que ele se reconhece na volta (trazer/texto/docx.ts): num arquivo
// só deles, como os do código.

export const ESTILO_DO_ALGORITMO = "Algoritmo";
/** Também o nome do estilo na lista do Word. */
export const NOME_DO_ALGORITMO = "Algoritmo";

/** O marcador do algoritmo `k` (a partir de 1, na ordem do texto), na primeira linha dele. */
export const marcadorDoAlgoritmo = (k: number, semNumeros: boolean): string => `_apud_algoritmo_${k}${semNumeros ? "_sem_numeros" : ""}`;
export const doMarcadorDoAlgoritmo = (nome: string): { semNumeros: boolean } | undefined => {
  const m = nome.match(/^_apud_algoritmo_\d+(_sem_numeros)?$/);
  return m ? { semNumeros: !!m[1] } : undefined;
};

/** O marcador do "fim" que o programa escreveu: na volta, ele não é uma linha da pessoa. */
export const marcadorDoFim = (k: number, linha: number): string => `_apud_fim_${k}_${linha + 1}`;
export const ehMarcadorDoFim = (nome: string): boolean => /^_apud_fim_\d+_\d+$/.test(nome);
