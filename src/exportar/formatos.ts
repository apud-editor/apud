// Os formatos da janela Exportar (6e). A janela mostra esta lista, um formato
// por vez: o PDF, o Word (.docx, 6a-2) e o PDF para o repositório (PDF/A). O
// Markdown (.md, 6d) entra nesta mesma lista quando existir: a janela não
// mostra o que ainda não existe.

import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { BLOCOS_DO_TYPST, BLOCOS_DO_WORD, blocosQueNaoSaem } from "../forma/blocos";
import { imagensEmPdfUsadas } from "./pdfa";

export type FormatoDeExportacao = "pdf" | "docx" | "pdfa";

export interface DescricaoDoFormato {
  id: FormatoDeExportacao;
  /** O nome na lista. */
  rotulo: string;
  /** Uma linha dizendo para que serve. */
  para: string;
  /** O que a espera diz enquanto o arquivo é montado. */
  montando: string;
  /** O começo da frase de "salvo em …" depois de exportar. */
  salvo: string;
  /** O botão que abre o arquivo exportado. */
  abrir: string;
  /** O nome do arquivo na mensagem de erro ("Não consegui exportar o PDF"). */
  nome: string;
}

export const FORMATOS_DE_EXPORTACAO: DescricaoDoFormato[] = [
  { id: "pdf", rotulo: "PDF", para: "Para ler, imprimir e enviar.", montando: "Montando o PDF…", salvo: "PDF salvo em", abrir: "Abrir o PDF", nome: "o PDF" },
  {
    id: "docx",
    rotulo: "Word (.docx)",
    para: "Para continuar no Word ou entregar a quem pede o arquivo em Word.",
    montando: "Montando o documento do Word…",
    salvo: "Documento do Word salvo em",
    abrir: "Abrir o documento",
    nome: "o documento do Word",
  },
  {
    id: "pdfa",
    rotulo: "PDF para o repositório (PDF/A)",
    para: "Para entregar tese ou dissertação em repositório de universidade que pede PDF/A.",
    montando: "Montando o PDF/A…",
    salvo: "PDF/A salvo em",
    abrir: "Abrir o PDF",
    nome: "o PDF/A",
  },
];

export const FORMATO_PADRAO: FormatoDeExportacao = "pdf";

export const descricaoDoFormato = (id: FormatoDeExportacao): DescricaoDoFormato => FORMATOS_DE_EXPORTACAO.find((f) => f.id === id) ?? FORMATOS_DE_EXPORTACAO[0];

/**
 * O que sai simplificado no formato, só quando o trabalho usa o recurso: uma
 * frase por recurso, na ordem em que aparecem. O PDF não tem nada a avisar. A 6b-1 e a
 * 6b-2 trocam a linha da Abertura e da página do Word pelas do que sai simplificado.
 */
export function avisosDoFormato(formato: FormatoDeExportacao, doc: Documento, modelo: ModeloResolvido): string[] {
  if (formato === "docx") {
    const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_WORD, "Word").map((a) => a.mensagem);
    // 6a-2: o Word tem o texto; a Abertura e a página (o número, o cabeçalho) vêm na 6b-1.
    const pagina = doc.abertura.blocos.length
      ? "A Abertura (capa, folha de rosto, resumos, sumário), o número das páginas e o cabeçalho ainda não saem no Word."
      : "O número das páginas e o cabeçalho ainda não saem no Word.";
    return [pagina, ...blocos];
  }
  // Um bloco que o conversor não conhece (um tipo novo, como as equações de depois da V2) não sai: a janela diz qual (6a-1a, decisão 33).
  const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_TYPST, formato === "pdfa" ? "PDF/A" : "PDF").map((a) => a.mensagem);
  if (formato !== "pdfa") return blocos;
  const emPdf = imagensEmPdfUsadas(doc, modelo);
  if (!emPdf.length) return blocos;
  const nomes = emPdf.map((n) => `“${n}”`).join(", ");
  return [
    ...blocos,
    emPdf.length === 1
      ? `A imagem em PDF ${nomes} sai em branco: o PDF/A não aceita um PDF dentro dele. Troque-a por uma imagem PNG ou JPG se precisar dela.`
      : `As imagens em PDF ${nomes} saem em branco: o PDF/A não aceita um PDF dentro dele. Troque-as por imagens PNG ou JPG se precisar delas.`,
  ];
}
