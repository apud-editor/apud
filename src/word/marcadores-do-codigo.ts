// Os nomes com que o código de programação sai no .docx (word/codigo.ts) e por que ele se reconhece na volta (trazer/texto/docx.ts).
// Ficam num arquivo só deles para quem abre um .docx não carregar a biblioteca que os escreve.

import { nomeDaLinguagem } from "../documento/codigo";

export const ESTILO_DO_CODIGO = "Codigo";
export const ESTILO_DO_CODIGO_NO_TEXTO = "CodigoNoTexto";
export const NOME_DO_CODIGO = "Código";
export const NOME_DO_CODIGO_NO_TEXTO = "Código no texto";
export const NOMES_DO_CODIGO: ReadonlySet<string> = new Set([NOME_DO_CODIGO, NOME_DO_CODIGO_NO_TEXTO]);

/** O marcador do código `k` (a partir de 1, na ordem do texto), com a linguagem: "_apud_codigo_2_python". */
export const marcadorDoCodigo = (k: number, linguagem?: string): string => {
  const nome = nomeDaLinguagem(linguagem) && /^[a-z0-9-]{1,24}$/.test(linguagem!) ? `_${linguagem!.replace(/-/g, "_")}` : "";
  return `_apud_codigo_${k}${nome}`;
};

/** O que um marcador diz: se é de um código, e de que linguagem. */
export function doMarcadorDoCodigo(nome: string): { linguagem?: string } | undefined {
  const m = nome.match(/^_apud_codigo_\d+(?:_([a-z0-9_]+))?$/);
  const linguagem = nomeDaLinguagem(m?.[1]?.replace(/_/g, "-"));
  return m ? (linguagem ? { linguagem } : {}) : undefined;
}

/** O marcador da linha `linha` (a partir de 0) do código `k`, que uma referência aponta. */
export const marcadorDaLinha = (k: number, linha: number): string => `_apud_linha_${k}_${linha + 1}`;
