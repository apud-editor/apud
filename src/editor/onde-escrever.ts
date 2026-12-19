// R7u-5 (R7b, 2.1): onde fica o cursor num trabalho criado agora (Novo trabalho ou Importar). O trabalho abre com as seções
// como títulos e, depois de cada uma, um parágrafo vazio: o cursor vai para o primeiro deles, e a primeira frase entra no
// corpo do texto, e não no título. Sem parágrafo vazio (um .docx com texto), vai para o começo do primeiro parágrafo de
// texto. Sem nenhum parágrafo, quem chama usa o começo do documento.

import type { Node as NoDoEditor } from "@tiptap/pm/model";

/** A posição do cursor (dentro do parágrafo), ou null quando não há parágrafo para escrever. */
export function ondeEscreverNoTrabalhoNovo(doc: NoDoEditor): number | null {
  let primeiroComTexto: number | null = null;
  let posicao: number | null = null;
  doc.forEach((no, pos) => {
    if (posicao !== null || no.type.name !== "paragraph") return;
    if (no.content.size === 0) posicao = pos + 1;
    else if (primeiroComTexto === null) primeiroComTexto = pos + 1;
  });
  return posicao ?? primeiroComTexto;
}
