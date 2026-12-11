// O texto que entra e o endereço que sai (R0c-1).
//
// - Os caracteres de controle (B-M5; a entrada do A-D10): o colar, o .txt e os arquivos trazidos os
//   tiram na entrada, para nenhuma saída precisar se proteger deles (o Word recusa o .docx com eles).
//   O `\v` é a quebra manual de linha do Word (Shift+Enter): vira a quebra que o lugar aceita.
// - Os links (B-6.3 e B-S1): o PDF, a Prévia, o Word e o Markdown só fazem link de um endereço
//   http, https ou mailto. Outro começo (como `javascript:`) sai como texto.

/**
 * Os caracteres de controle (menos o Tab, a quebra de linha e o retorno), o U+FFFE e o U+FFFF
 * (que nenhum XML aceita) e as metades soltas dos caracteres de duas partes.
 */
const CONTROLES = /[\u0000-\u0008\u000C\u000E-\u001F\u007F-\u009F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** O texto sem os caracteres de controle. A quebra manual do Word (`\v`) vira `quebra`: "\n" onde cabe outra linha, " " onde não cabe. */
export function semControles(texto: string, quebra: "\n" | " " = " "): string {
  return texto.replace(/\u000B/g, quebra).replace(CONTROLES, "");
}

/** Os começos de endereço que viram link. */
const LINK = /^(https?:\/\/|mailto:)/i;

/** O endereço que pode virar link (http, https ou mailto, sem caractere de controle), ou nada: aí ele sai como texto. */
export function enderecoQueAbre(endereco: string | undefined): string | undefined {
  const e = endereco?.trim();
  return e && LINK.test(e) && !/[\u0000-\u001F\u007F]/.test(e) ? e : undefined;
}
