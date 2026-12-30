// Os formatos da janela Exportar (6e). A janela mostra esta lista, um formato
// por vez: o PDF, o Word (.docx, 6a-2), o Markdown (.md, 6d) e o PDF para o
// repositório (PDF/A).

import { pecasDe, textoDe } from "../documento/lista";
import type { Documento, Imagem } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { FOLHAS_MONTADAS, imagensDaFigura } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { BLOCOS_DO_MARKDOWN, BLOCOS_DO_TYPST, BLOCOS_DO_WORD, blocosQueNaoSaem } from "../forma/blocos";
import { elementosQueSaem } from "../forma/folhas-da-abertura";
import { tipoNoWord } from "../word/imagens";
import { imagensDoTrabalho } from "../conversor/elementos";
import { folhaArrumada } from "../forma/folha-em-faixas";
import { avisoDasFormulas, temFormula } from "../equacoes/avisos";
import { letraDoApud } from "../forma/letras";

export type FormatoDeExportacao = "pdf" | "docx" | "md" | "pdfa";

export interface DescricaoDoFormato {
  id: FormatoDeExportacao;
  /** O nome na lista. Não há frase de explicação em cada formato (M-57); só o PDF/A tem um "?" (a ficha, seção 6). */
  rotulo: string;
  /** O que a espera diz enquanto o arquivo é montado. */
  montando: string;
  /** O que o aviso diz depois de exportar, antes do nome do arquivo ("PDF salvo: Relato.pdf"). */
  salvo: string;
  /** O nome do arquivo na mensagem de erro ("Não consegui exportar o PDF"). */
  nome: string;
}

/** Os formatos, na ordem da janela (R6g): o PDF, o PDF/A, o Word e o Markdown. */
export const FORMATOS_DE_EXPORTACAO: DescricaoDoFormato[] = [
  { id: "pdf", rotulo: "PDF", montando: "Montando o PDF…", salvo: "PDF salvo", nome: "o PDF" },
  { id: "pdfa", rotulo: "PDF/A", montando: "Montando o PDF/A…", salvo: "PDF/A salvo", nome: "o PDF/A" },
  { id: "docx", rotulo: "Word (.docx)", montando: "Montando o documento do Word…", salvo: "Documento do Word salvo", nome: "o documento do Word" },
  { id: "md", rotulo: "Markdown (.md)", montando: "Montando o Markdown…", salvo: "Markdown salvo", nome: "o Markdown" },
];

/** A frase do "?" do PDF/A (sistema-de-design.md, seção 6; o Francisco aprovou, 16/12/2026). */
export const FRASE_DO_PDFA = "Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir.";

export const FORMATO_PADRAO: FormatoDeExportacao = "pdf";

export const descricaoDoFormato = (id: FormatoDeExportacao): DescricaoDoFormato => FORMATOS_DE_EXPORTACAO.find((f) => f.id === id) ?? FORMATOS_DE_EXPORTACAO[0];

/**
 * A página no Word (6b-1a, 6b-1b, 6b-1c): as listas de ilustrações e de
 * tabelas vazias (até a 6b-2), a logo ou a imagem de fundo em SVG (o Word não
 * a aceita, e o worker do Word não sabe desenhá-la; o PDF e o WEBP viram PNG
 * desde a 6b-1c) e os números das linhas à esquerda (o Word não numera do lado
 * direito); desde a R22, a letra que só vem com o Apud. Cada linha só quando o
 * trabalho usa o recurso.
 */
function avisosDaPaginaNoWord(doc: Documento, modelo: ModeloResolvido): string[] {
  const doTexto = textoDe(doc);
  const forma = formaResolvida(modelo, doc.dados.idioma);
  const elementos = elementosQueSaem(doc, forma.modelo);
  const avisos: string[] = [];
  // R22: o .docx leva só o nome da letra; o Word não aceita embutir uma .otf.
  const letra = letraDoApud(forma.texto.fonte) ?? letraDoApud(forma.referencias.fonte);
  if (letra) avisos.push(`A ${letra.nome} só aparece no Word de quem a tem instalada. Nos outros, sai a ${letra.noLugarDela}.`);
  // 6b-1c: o sumário e as folhas prontas em PDF saem; 6b-2a: as listas de ilustrações e de tabelas também.
  const imagens = new Map(imagensDoTrabalho(doc, forma.modelo).map((im) => [im.id, im]));
  const logos = new Set(
    elementos.flatMap((e) =>
      (e.tipo === "capa" || e.tipo === "folhaDeRosto" || e.tipo === "paginaDeTitulo" || e.tipo === "folhaDeAprovacao") && !("pdf" in e && e.pdf)
        ? folhaArrumada(doc, forma, e.tipo, e.faixas).linhas.flatMap((l) => ("grupo" in l ? l.grupo.flatMap((t) => t.pecas) : [])).flatMap((p) => (p.tipo === "logo" ? [p.imagem] : []))
        : [],
    ),
  );
  if ([...logos].some((id) => imagens.get(id) && !saiNoWord(imagens.get(id)!.formato))) avisos.push("A logo em SVG ainda não sai no Word.");
  if (forma.pagina.numeracaoDasLinhas?.lado === "direito") avisos.push("No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito.");
  const { onde } = forma.pagina.fundo;
  const fundo = forma.modelo.dadosDaInstituicao?.imagemDeFundo;
  const aparece = onde === "todas as páginas" || onde === "só as páginas do texto" || (onde === "só a capa" && elementos.some((e) => e.tipo === "capa"));
  if (fundo && aparece && !saiNoWord(fundo.formato)) avisos.push("A imagem de fundo em SVG ainda não sai no Word.");
  // 6b-2a: a figura em SVG deixa uma linha no lugar da imagem.
  if (doTexto.some((b) => b.tipo === "figura" && imagensDaFigura(b).some((id) => imagens.get(id) && !saiNoWord(imagens.get(id)!.formato)))) avisos.push("A figura em SVG ainda não sai no Word.");
  // 6b-2a: o Word repete o cabeçalho da tabela na página seguinte, mas não sabe onde ela se divide para escrever a indicação.
  const continua = doTexto.flatMap((b) => (b.tipo === "tabela" && b.linhas.length > b.cabecalho ? [forma.ilustracoes.doBloco(b).tabela?.continuidade] : [])).find(Boolean);
  if (continua) avisos.push(`No Word, a tabela que passa de página repete o cabeçalho, mas não escreve “${continua.continua}”.`);
  return avisos;
}

/** O formato de imagem que sai no Word: os que ele aceita e os que o Apud desenha em PNG antes (o PDF e o WEBP, 6b-1c). */
const saiNoWord = (formato: Imagem["formato"]) => !!tipoNoWord(formato) || formato === "pdf" || formato === "webp";

/**
 * O que sai simplificado no formato, só quando o trabalho usa o recurso: uma
 * frase por recurso, na ordem em que aparecem. O PDF e o PDF/A só avisam de um
 * bloco que o conversor não conhece e das fórmulas que o programa não entende (R27a-1). A 6b-2a tirou a linha das listas e as
 * da figura e da tabela; a 6b-2b, as das partes depois do texto (o Word escreve
 * todos os blocos de hoje: a linha só aparece para um tipo de bloco novo).
 */
export function avisosDoFormato(formato: FormatoDeExportacao, doc: Documento, modelo: ModeloResolvido): string[] {
  if (formato === "md") return avisosDoMarkdown(doc, modelo);
  if (formato === "docx") {
    const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_WORD, "Word").map((a) => a.mensagem);
    // Até a R27b, a equação no Word é o código dela.
    const equacoes = temFormula(doc) ? ["No Word, as equações ainda saem como texto, com o código delas, e não desenhadas."] : [];
    return [...avisosDaPaginaNoWord(doc, modelo), ...equacoes, ...blocos];
  }
  // Um bloco que o conversor não conhece (um tipo novo) não sai: a janela diz qual (6a-1a, decisão 33).
  const blocos = blocosQueNaoSaem(doc, BLOCOS_DO_TYPST, formato === "pdfa" ? "PDF/A" : "PDF").map((a) => a.mensagem);
  // O PDF/A (6e) não tinha a imagem em PDF; desde a 6b-1c, ela sai desenhada.
  const formulas = avisoDasFormulas(doc);
  return formulas ? [...blocos, formulas] : blocos;
}

/** As folhas da Abertura que o Markdown não tem (os dados delas ficam no alto do arquivo). */
const FOLHAS_QUE_NAO_SAEM: ReadonlySet<string> = new Set([...FOLHAS_MONTADAS, "fichaCatalografica"]);

/**
 * O que sai simplificado no Markdown (6d): a aparência e as páginas, sempre
 * (é o que o formato é); o resto, só quando o trabalho usa o recurso.
 */
function avisosDoMarkdown(doc: Documento, modelo: ModeloResolvido): string[] {
  const doTexto = textoDe(doc);
  const avisos = ["A aparência (margens, fonte, tamanho, entrelinha, recuos) e as páginas (número, cabeçalho, quebra de página, Espaço) não saem: o Markdown guarda a estrutura e o texto."];
  if (pecasDe(doc).some((b) => FOLHAS_QUE_NAO_SAEM.has(b.tipo))) {
    avisos.push("A capa, a folha de rosto, o sumário e as outras folhas da Abertura não saem como folhas: o título, os autores e os outros dados ficam no alto do arquivo, e os resumos e os agradecimentos saem como texto.");
  }
  if (doTexto.some((b) => b.tipo === "indice")) avisos.push("O índice remissivo não sai: ele depende das páginas.");
  if (doTexto.some((b) => b.deitada)) avisos.push("A página deitada não vai: o que está nela sai junto com o resto do texto.");
  const tabelas = doTexto.flatMap((b) => (b.tipo === "tabela" ? [b] : []));
  if (tabelas.some((t) => t.juncoes?.length)) avisos.push("As células juntadas de uma tabela saem separadas: o Markdown não junta células.");
  if (tabelas.some((t) => t.cabecalho > 1)) avisos.push("O cabeçalho de uma tabela com mais de uma linha sai com a primeira linha de cabeçalho; as outras saem em negrito, no corpo.");
  if (formaResolvida(modelo, doc.dados.idioma).notas.latinas) avisos.push("As expressões latinas das notas (Ibid., Id.) saem por extenso: elas dependem da página.");
  return [...avisos, ...blocosQueNaoSaem(doc, BLOCOS_DO_MARKDOWN, "Markdown").map((a) => a.mensagem)];
}
