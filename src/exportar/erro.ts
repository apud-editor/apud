// O que a pessoa lê quando o arquivo exportado não foi salvo (pendência 5 do grupo "Etapa 6", R6g): o Windows não deixa
// gravar por cima de um arquivo que está aberto em outro programa, e o aviso diz o que fazer.

import { descricaoDoFormato, type FormatoDeExportacao } from "./formatos";

/** O Windows recusou porque o arquivo está aberto em outro programa (o Word, o leitor de PDF…): a mensagem do programa traz isto. */
export const ehArquivoAberto = (mensagem: string) => /aberto em outro programa/i.test(mensagem);

/** Onde o arquivo costuma estar aberto, por formato: o aviso nomeia o programa. */
const ONDE_ABRE: Record<FormatoDeExportacao, string> = {
  pdf: "no leitor de PDF",
  pdfa: "no leitor de PDF",
  docx: "no Word",
  md: "em outro programa",
};

/** A frase do aviso de erro: diz o que fazer quando o arquivo está aberto; senão, o que o programa disse. */
export function mensagemDoErroDeExportar(formato: FormatoDeExportacao, erro: unknown): string {
  const mensagem = erro instanceof Error ? erro.message : String(erro);
  const nome = descricaoDoFormato(formato).nome;
  if (ehArquivoAberto(mensagem)) return `Não consegui salvar ${nome}: ele está aberto ${ONDE_ABRE[formato]}. Feche-o lá e tente de novo.`;
  // "não consegui salvar o PDF: …" já diz o que houve; não repete o começo.
  const resto = mensagem.replace(/^não consegui (salvar|exportar) [^:]*:\s*/i, "");
  return `Não consegui exportar ${nome}: ${resto.replace(/\.$/, "")}.`;
}
