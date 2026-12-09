// Os formatos da janela Exportar (6e). A janela mostra esta lista, um formato
// por vez: o PDF, o Word (.docx, 6a-2), o Markdown (.md, 6d) e o PDF para o
// repositório (PDF/A).

import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { FOLHAS_MONTADAS } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { BLOCOS_DO_MARKDOWN, BLOCOS_DO_TYPST, BLOCOS_DO_WORD, blocosQueNaoSaem } from "../forma/blocos";
import { imagensEmPdfUsadas } from "./pdfa";
import { elementosQueSaem } from "../forma/folhas-da-abertura";
import { tipoNoWord } from "../word/imagens";
import { imagensDoTrabalho } from "../conversor/elementos";
import { folhaArrumada } from "../forma/folha-em-faixas";

export type FormatoDeExportacao = "pdf" | "docx" | "md" | "pdfa";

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
    id: "md",
    rotulo: "Markdown (.md)",
    para: "Para continuar no Obsidian, no Pandoc ou em outro editor de texto simples.",
    montando: "Montando o Markdown…",
    salvo: "Markdown salvo em",
    abrir: "Abrir o arquivo",
    nome: "o Markdown",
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
 * A página no Word (6b-1a, 6b-1b): o sumário ainda vazio e as folhas prontas em
 * PDF em branco (até a 6b-1c), as listas de ilustrações e de tabelas vazias (até
 * a 6b-2), a logo ou a imagem de fundo num formato que o Word ainda não põe (o
 * PDF; o webp e o svg) e os números das linhas à esquerda (o Word não numera do
 * lado direito). Cada linha só quando o trabalho usa o recurso.
 */
function avisosDaPaginaNoWord(doc: Documento, modelo: ModeloResolvido): string[] {
  const forma = formaResolvida(modelo, doc.dados.idioma);
  const elementos = elementosQueSaem(doc, forma.modelo);
  const avisos: string[] = [];
  // 6b-1b: a Abertura sai no Word; ficam o sumário (6b-1c), as folhas prontas em PDF (6b-1c) e as listas de ilustrações e de tabelas (6b-2).
  if (elementos.some((e) => e.tipo === "sumario")) avisos.push("No Word, o sumário sai como uma folha vazia: esta versão do Apud ainda não o escreve.");
  const imagens = new Map(imagensDoTrabalho(doc, forma.modelo).map((im) => [im.id, im]));
  const semWord = (id: string | undefined) => {
    const im = id ? imagens.get(id) : undefined;
    return !!im && !tipoNoWord(im.formato);
  };
  const prontas = [
    elementos.some((e) => e.tipo === "capa" && semWord(e.pdf)) && "a capa",
    elementos.some((e) => e.tipo === "folhaDeRosto" && semWord(e.pdf)) && "a folha de rosto",
    elementos.some((e) => e.tipo === "fichaCatalografica" && semWord(e.bloco.imagem)) && "a ficha catalográfica",
    elementos.some((e) => e.tipo === "paginaEmBranco" && semWord(e.bloco.pdf)) && "a página em branco",
  ].filter((x): x is string => !!x);
  if (prontas.length) {
    const lista = prontas.length === 1 ? prontas[0] : `${prontas.slice(0, -1).join(", ")} e ${prontas[prontas.length - 1]}`;
    avisos.push(`No Word, ${lista} ${prontas.length === 1 ? "que vem de um PDF sai" : "que vêm de um PDF saem"} em branco.`);
  }
  if (elementos.some((e) => e.tipo === "listaDeIlustracoes" || e.tipo === "listaDeTabelas")) avisos.push("No Word, as listas de ilustrações e de tabelas saem como folhas vazias.");
  const logos = new Set(
    elementos.flatMap((e) =>
      (e.tipo === "capa" || e.tipo === "folhaDeRosto" || e.tipo === "paginaDeTitulo" || e.tipo === "folhaDeAprovacao") && !("pdf" in e && e.pdf)
        ? folhaArrumada(doc, forma, e.tipo, e.faixas).linhas.flatMap((l) => ("grupo" in l ? l.grupo.flatMap((t) => t.pecas) : [])).flatMap((p) => (p.tipo === "logo" ? [p.imagem] : []))
        : [],
    ),
  );
  const formatoDaLogo = [...logos].map((id) => imagens.get(id)).find((im) => im && !tipoNoWord(im.formato))?.formato;
  if (formatoDaLogo) avisos.push(`A logo em ${formatoDaLogo === "pdf" ? "PDF" : formatoDaLogo.toUpperCase()} ainda não sai no Word.`);
  if (forma.pagina.numeracaoDasLinhas?.lado === "direito") avisos.push("No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito.");
  const { onde } = forma.pagina.fundo;
  const fundo = forma.modelo.dadosDaInstituicao?.imagemDeFundo;
  const aparece = onde === "todas as páginas" || onde === "só as páginas do texto" || (onde === "só a capa" && elementos.some((e) => e.tipo === "capa"));
  if (fundo && aparece && !tipoNoWord(fundo.formato)) avisos.push(`A imagem de fundo em ${fundo.formato === "pdf" ? "PDF" : fundo.formato.toUpperCase()} ainda não sai no Word.`);
  return avisos;
}

/**
 * O que sai simplificado no formato, só quando o trabalho usa o recurso: uma
 * frase por recurso, na ordem em que aparecem. O PDF não tem nada a avisar. A 6b-1c
 * tira a linha do sumário e a das folhas prontas em PDF, e a 6b-2, a das listas e
 * as dos blocos que ainda não saem.
 */
export function avisosDoFormato(formato: FormatoDeExportacao, doc: Documento, modelo: ModeloResolvido): string[] {
  if (formato === "md") return avisosDoMarkdown(doc, modelo);
  if (formato === "docx") {
    const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_WORD, "Word").map((a) => a.mensagem);
    return [...avisosDaPaginaNoWord(doc, modelo), ...blocos];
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

/** As folhas da Abertura que o Markdown não tem (os dados delas ficam no alto do arquivo). */
const FOLHAS_QUE_NAO_SAEM: ReadonlySet<string> = new Set([...FOLHAS_MONTADAS, "fichaCatalografica"]);

/**
 * O que sai simplificado no Markdown (6d): a aparência e as páginas, sempre
 * (é o que o formato é); o resto, só quando o trabalho usa o recurso.
 */
function avisosDoMarkdown(doc: Documento, modelo: ModeloResolvido): string[] {
  const avisos = ["A aparência (margens, fonte, entrelinha, recuos) e as páginas (número, cabeçalho, quebra de página, Espaço) não saem: o Markdown guarda a estrutura e o texto."];
  if (doc.abertura.blocos.some((b) => FOLHAS_QUE_NAO_SAEM.has(b.tipo))) {
    avisos.push("A capa, a folha de rosto, o sumário e as outras folhas da Abertura não saem como folhas: o título, os autores e os outros dados ficam no alto do arquivo, e os resumos e os agradecimentos saem como texto.");
  }
  if (doc.blocos.some((b) => b.tipo === "indice")) avisos.push("O índice remissivo não sai: ele depende das páginas.");
  const tabelas = doc.blocos.flatMap((b) => (b.tipo === "tabela" ? [b] : []));
  if (tabelas.some((t) => t.juncoes?.length)) avisos.push("As células juntadas de uma tabela saem separadas: o Markdown não junta células.");
  if (tabelas.some((t) => t.cabecalho > 1)) avisos.push("O cabeçalho de uma tabela com mais de uma linha sai com a primeira linha de cabeçalho; as outras saem em negrito, no corpo.");
  if (formaResolvida(modelo, doc.dados.idioma).notas.latinas) avisos.push("As expressões latinas das notas (Ibid., Id.) saem por extenso: elas dependem da página.");
  return [...avisos, ...blocosQueNaoSaem(doc, BLOCOS_DO_MARKDOWN, "Markdown").map((a) => a.mensagem)];
}
