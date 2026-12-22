// O que a pessoa lê quando o arquivo exportado não foi salvo (pendência 5 do grupo "Etapa 6", R6g): o Windows não deixa
// gravar por cima de um arquivo que está aberto em outro programa, e o aviso diz o que fazer.

import type { Documento } from "../documento/modelo";
import { nomeDoBlocoDaAbertura } from "../telas/abertura";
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

/**
 * O motor não aceita um PDF que pede senha para abrir (R14a). Para a Prévia e a exportação: a frase em português, com a
 * folha em que o PDF está, quando o trabalho a mostra; null nos outros erros. Um PDF desses só entra em trabalho antigo.
 */
export function mensagemDoPdfComSenha(mensagem: string, doc?: Pick<Documento, "blocos">): string | null {
  if (!/encrypted or password-protected/i.test(mensagem)) return null;
  const imagem = mensagem.match(/\/imagens\/\d+-([A-Za-z0-9_-]+)\.pdf/)?.[1];
  const folha =
    imagem &&
    doc?.blocos.find(
      (b) => ((b.tipo === "capa" || b.tipo === "folhaDeRosto" || b.tipo === "paginaEmBranco") && "pdf" in b && b.pdf === imagem) || (b.tipo === "fichaCatalografica" && b.imagem === imagem),
    );
  const qual = folha ? `O PDF usado em “${nomeDoBlocoDaAbertura(folha as Parameters<typeof nomeDoBlocoDaAbertura>[0])}”` : "Um PDF usado neste trabalho";
  return `${qual} pede senha para abrir. Troque-o por uma cópia sem senha.`;
}

/** A frase do aviso de erro: diz o que fazer quando o arquivo está aberto; senão, o que o programa disse. */
export function mensagemDoErroDeExportar(formato: FormatoDeExportacao, erro: unknown, doc?: Pick<Documento, "blocos">): string {
  const original = erro instanceof Error ? erro.message : String(erro);
  const mensagem = mensagemDoPdfComSenha(original, doc) ?? original;
  const nome = descricaoDoFormato(formato).nome;
  if (ehArquivoAberto(mensagem)) return `Não consegui salvar ${nome}: ele está aberto ${ONDE_ABRE[formato]}. Feche-o lá e tente de novo.`;
  // "não consegui salvar o PDF: …" já diz o que houve; não repete o começo.
  const resto = mensagem.replace(/^não consegui (salvar|exportar) [^:]*:\s*/i, "");
  return `Não consegui exportar ${nome}: ${resto.replace(/\.$/, "")}.`;
}
