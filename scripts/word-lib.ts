// O gabarito do Word (6a-2): o que o conversor do Word escreve para uma lista
// de trabalhos fica gravado em testes/prova/word/<caso>.xml, e o teste
// (src/word/gabarito.test.ts) confere que continua igual. Qualquer mudança no
// .docx aparece como a primeira linha diferente.
//
// Os trabalhos são os mesmos do gabarito do Typst (scripts/codigo-lib.ts): o
// caso roda com o conversor trocado por um que guarda o documento, o modelo e
// as opções; o Word é montado com eles. Ficam só os casos que mostram algo do
// Word que já sai: o texto (6a-2a), as notas (6a-2b), a página (6b-1a), a
// Abertura (6b-1b), as páginas que vêm de um PDF e o sumário (6b-1c), as
// figuras, as tabelas e as listas de ilustrações e de tabelas (6b-2a), as partes
// depois do texto e o índice remissivo (6b-2b).
//
// O gabarito junta, num arquivo só, as partes do .docx que o conversor decide
// (word/document.xml, styles.xml, numbering.xml, as notas de rodapé e de fim,
// as configurações e, desde a 6b-1a, os cabeçalhos e os rodapés), com uma
// marca por linha para a diferença ser legível. As imagens entram pelo nome e
// pelo tamanho; as que o Apud desenhou de um PDF (ou passou de WEBP para PNG),
// pela largura e pela altura (os bytes do desenho podem variar com a máquina).
// Antes de montar, os PDFs são desenhados como no Word do programa (6b-1c).

import { aberturaNaTela, comAberturaDaTela } from "../src/forma/abertura-na-lista";
import { pecasDe } from "../src/documento/lista";
import { ordenarAbertura, type BlocoDaAbertura } from "../src/documento/modelo";
import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import type { Documento } from "../src/documento/modelo";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import type { ModeloResolvido } from "../src/modelos/tipos";
import type { OpcoesComEstilo } from "../src/conversor/com-lista";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { paraBase64 } from "../src/conversor/elementos";
import { comOsPdfsDesenhados } from "../src/exportar/pdfs-desenhados";
import type { Desenhista, PaginaDesenhada } from "../src/pdf/desenho";
import { desenhistaDoNode } from "../src/pdf/desenho-no-node";
import { pdfDeProva } from "../src/pdf/pdf-de-prova";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { formaResolvida } from "../src/forma";
import { cronogramaNovo } from "../src/editor/ilustracoes";
import { elementosQueSaem, paginasDaAbertura } from "../src/forma/folhas-da-abertura";
import { CASOS, conversorDosCasos, primeiraDiferenca } from "./codigo-lib";
import { comApendicesEAnexos, noTexto } from "./abertura-de-prova";
import { comIndiceRemissivo } from "./indice-de-prova";
import { carregarNorma, comoNaNorma, documentoDeProva, documentoDoArtigo, estilosDoApud, naLista, normaDoArtigo, PASTA_PROVA, PASTA_TESTES } from "./prova-lib";
import { lerArquivo } from "../src/arquivos/formato";
import { normaDoTrabalho, type NormaDoTrabalho } from "../src/modelos/norma";
import type { TipoDeTrabalho } from "../src/documento/modelo";

export const PASTA_DO_WORD = join(PASTA_PROVA, "word");

/** O document.xml do texto em diante: depois do fim das seções da Abertura (uma por folha; 6b-1a). */
export function depoisDaAbertura(xml: string, doc: Documento, modelo: ModeloResolvido): string {
  const forma = formaResolvida(modelo, doc.dados.idioma);
  const folhas = paginasDaAbertura(elementosQueSaem(doc, modelo), forma, doc.dados.tipo).folhas;
  const secoes = folhas.filter((f, k) => k === 0 || !f.naMesmaPagina).length;
  let fim = 0;
  for (let k = 0; k < secoes; k++) fim = xml.indexOf("</w:p>", xml.indexOf("</w:sectPr>", fim)) + "</w:p>".length;
  return xml.slice(fim);
}


/** As partes do .docx que vão para o gabarito, na ordem. */
const PARTES = ["word/document.xml", "word/styles.xml", "word/numbering.xml", "word/footnotes.xml", "word/endnotes.xml", "word/settings.xml"];

/** Os casos do gabarito do Typst que valem para o Word desta parte. */
const DO_TYPST = [
  "prova-abnt",
  "prova-apa",
  "artigo-univali-abnt",
  "artigo-revista-apa",
  "tcc-abnt-faculdade",
  "excecoes-abnt",
  "excecoes-apa",
  "excecoes-dos-blocos-abnt",
  "carta-e-hifenizacao-apa",
  "titulos-romanos-e-figuras-por-capitulo-abnt",
  "citacao-longa-tamanho-apa",
  "numeracao-em-partes-abnt",
  "partes-do-trabalho-abnt",
  "prova-estilo-importado-dependente",
  "prova-estilo-importado-numerico",
  "texto-livre-apud-cadastrado-e-a-mao-abnt",
  "formas-do-autor-e-forma-da-lista-abnt",
  "lista-por-capitulo-abnt",
  "obras-sem-citacao-e-lista-a-mao-abnt",
  "epigrafe-no-texto-abnt",
  "titulos-tamanho-por-nivel-abnt",
  "titulos-tamanho-por-nivel-apa",
  "espaco-entre-paragrafos-abnt",
  "sub-lista-sob-o-texto-abnt",
  "idioma-ingles-abnt",
  "idioma-ingles-apa",
  "trecho-em-outro-idioma-abnt",
  // 6a-2b: as notas.
  "nota-com-citacao-abnt",
  "nota-com-citacao-numerica-sobrescrita-abnt",
  "nota-automatica-abnt",
  "original-do-apud-em-nota-abnt",
  "nota-automatica-latinas-abnt",
  "notas-por-capitulo-abnt",
  "notas-por-pagina",
  "notas-de-fim-capitulo-abnt",
  "notas-de-fim-trabalho-abnt",
  // 6b-1a: a página.
  "frente-e-verso-abnt",
  "apa-profissional",
  "marcas-do-mla-apa",
  "numeracao-das-linhas-abnt",
  "titulo-da-secao-no-cabecalho-apa",
  "imagem-de-fundo-abnt",
  "imagem-de-fundo-so-na-capa-abnt",
  "duas-colunas-artigo-abnt",
  // 6b-1b: a Abertura.
  "capa-arrumada-abnt",
  "capa-com-logo-abnt",
  "logo-do-modelo-abnt",
  "ficha-pagina-inteira-abnt",
  "folha-de-aprovacao-abnt",
  "folha-de-aprovacao-sem-data-abnt",
  "folha-de-aprovacao-univali-abnt",
  "errata-abnt",
  "listas-de-siglas-e-simbolos-abnt",
  "resumo-em-outro-idioma-apa",
  "afiliacoes-apa-profissional",
  "afiliacoes-em-nota-abnt",
  "artigo-apa-sem-identificacao",
  "posicao-da-dedicatoria-abnt",
  "pagina-em-branco-abnt",
  "artigo-abnt-6022",
  // 6b-1c: o sumário.
  "sumario-com-destaque-e-recuo-abnt",
  // 6b-2a: as figuras, as tabelas e as listas.
  "tabela-com-juncoes-abnt",
  "tabela-com-juncoes-apa",
  "tabela-longa-com-juncoes-abnt",
  "tabelas-por-dentro-abnt",
  "tabelas-por-dentro-apa",
  "tabelas-por-dentro-a-esquerda-apa",
  "ilustracoes-identificacao-embaixo-abnt",
  "especies-do-modelo-abnt",
  "listas-por-especie-abnt",
  // 6b-2b: as partes depois do texto e o índice remissivo.
  "partes-do-trabalho-abnt",
  "partes-do-trabalho-apa",
  "folha-dos-apendices-abnt",
  "apendice-so-no-rotulo-abnt",
  "indice-remissivo-abnt",
  "indice-de-assuntos-abnt",
];

export interface CasoDoWord {
  nome: string;
  descricao: string;
  /** O gabarito do caso: as partes do .docx, formatadas, e os avisos dos blocos que não saem. */
  gabarito: () => Promise<string>;
}

export interface Pedido {
  doc: Documento;
  modelo: ModeloResolvido;
  opcoes: OpcoesComEstilo;
}

/** O documento, o modelo e as opções que um caso do Typst passaria ao conversor. */
export function pedidoDoCaso(nome: string): Pedido {
  const caso = CASOS.find((c) => c.nome === nome);
  if (!caso) throw new Error(`o caso “${nome}” não existe no gabarito do Typst`);
  let pedido: Pedido | undefined;
  const antes = conversorDosCasos.converter;
  conversorDosCasos.converter = (doc, modelo, opcoes = {}) => {
    pedido = { doc, modelo, opcoes };
    return "";
  };
  try {
    caso.codigo();
  } finally {
    conversorDosCasos.converter = antes;
  }
  if (!pedido) throw new Error(`o caso “${nome}” não chamou o conversor`);
  return pedido;
}

/** O artigo de testes/artigos com a norma (e o estilo) do trabalho.json dele. */
export function pedidoDoArtigo(pasta: string): Pedido {
  const dir = join(PASTA_TESTES, "artigos", pasta);
  const trabalho = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8")) as Parameters<typeof normaDoArtigo>[0] & { nome: string; tipo?: TipoDeTrabalho };
  const { documento } = documentoDoArtigo(dir);
  const { norma } = normaDoArtigo(trabalho);
  return { doc: naLista(documento, norma.modelo), modelo: norma.modelo, opcoes: { titulo: trabalho.nome, csl: norma.csl } };
}

/**
 * Um trabalho de testes/artigos lido do .apud gravado (6c), como a pessoa o
 * abre no Apud e exporta: o documento, a cópia do modelo e as escolhas que o
 * arquivo guarda.
 */
export function pedidoDoApud(pasta: string): Pedido {
  const dir = join(PASTA_TESTES, "artigos", pasta);
  const { arquivo } = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8")) as { arquivo: string };
  const lido = lerArquivo(readFileSync(join(dir, arquivo), "utf8"));
  if (!lido.ok) throw new Error(`o .apud de ${pasta} não abriu: ${lido.erro}`);
  const t = lido.trabalho;
  const norma = normaDoTrabalho(t.modelo, estilosDoApud(), t.ajustes[t.modelo.identificacao.nome] ?? {});
  if (norma.problemas.length) throw new Error(`a norma do .apud de ${pasta} tem problemas`);
  return { doc: t.documento, modelo: norma.modelo, opcoes: { titulo: t.nome, csl: norma.csl } };
}

/** O documento de prova num modelo com ajustes (os casos só do Word). */
export function pedidoDaProva(arquivo: string, ajustes: Record<string, string>): Pedido {
  const n = carregarNorma(arquivo, ajustes);
  return { doc: comoNaNorma(documentoDeProva().documento, n.modelo), modelo: n.modelo, opcoes: { titulo: "Documento de prova", csl: n.csl } };
}

/** O .docx de um trabalho, com os PDFs, os SVGs e os WEBPs desenhados, como o programa o monta. */
export async function documentoParaWordNoNode(doc: Documento, norma: Pick<NormaDoTrabalho, "modelo" | "csl">, titulo: string): Promise<Uint8Array> {
  const d = await comOsPdfsDesenhados(doc, norma.modelo, desenhistaDoNode);
  return documentoParaWordComLista(d.doc, d.modelo, { titulo, csl: norma.csl });
}

export async function gabaritoDo(p: Pedido): Promise<string> {
  const avisos: string[] = [];
  const { csl, titulo, listas, citacoes } = p.opcoes;
  // Os desenhos (6b-1c), anotados pelo tamanho do PNG.
  const desenhos = new Map<number, string>();
  const anotar = (pagina: PaginaDesenhada | undefined) => {
    if (pagina) desenhos.set(pagina.png.length, `desenhada, ${pagina.largura} × ${pagina.altura} px`);
    return pagina;
  };
  const desenhista: Desenhista = {
    pdf: async (pdf) => anotar(await desenhistaDoNode.pdf(pdf)),
    webp: async (webp) => anotar(await desenhistaDoNode.webp(webp)),
    svg: async (svg, largura) => anotar(await desenhistaDoNode.svg(svg, largura)),
  };
  const d = await comOsPdfsDesenhados(p.doc, p.modelo, desenhista);
  const bytes = await documentoParaWordComLista(d.doc, d.modelo, { csl, titulo, listas, citacoes, avisar: (a) => avisos.push(a.mensagem) });
  const arquivos = unzipSync(bytes);
  // Os cabeçalhos e os rodapés (6b-1a), pela ordem do número; as imagens, pelo tamanho.
  const numero = (n: string) => Number(n.match(/(\d+)\.xml$/)?.[1] ?? 0);
  const cabecalhos = Object.keys(arquivos)
    .filter((n) => /^word\/(header|footer)\d+\.xml$/.test(n))
    .sort((a, b) => a.localeCompare(b.replace(/\d+\.xml$/, "")) || numero(a) - numero(b))
    .sort((a, b) => (a.includes("header") === b.includes("header") ? numero(a) - numero(b) : a.includes("header") ? -1 : 1));
  const partes = [...PARTES, ...cabecalhos].map((nome) => {
    const xml = arquivos[nome];
    return `<!-- ${nome} -->\n${xml ? formatarXml(strFromU8(xml)) : "(não há)"}`;
  });
  const imagens = Object.keys(arquivos)
    .filter((n) => n.startsWith("word/media/"))
    .map((n) => desenhos.get(arquivos[n].length) ?? `${arquivos[n].length} bytes`)
    .sort();
  if (imagens.length) partes.push(`<!-- imagens: ${imagens.join(", ")} -->`);
  return semOsNumerosDosLinks([`<!-- avisos: ${avisos.length ? avisos.join(" | ") : "nenhum"} -->`, ...partes].join("\n") + "\n");
}

/** A biblioteca dá a cada link um número sorteado (r:id="rId…"); no gabarito, eles viram o número da ordem. */
function semOsNumerosDosLinks(texto: string): string {
  const vistos = new Map<string, string>();
  return texto.replace(/(r:id|r:embed)="(rId[A-Za-z0-9_-]{21}|[a-f0-9]{32,})"/g, (_, atributo: string, id: string) => {
    if (!vistos.has(id)) vistos.set(id, `rIdLink${vistos.size + 1}`);
    return `${atributo}="${vistos.get(id)}"`;
  });
}

export const CASOS_DO_WORD: CasoDoWord[] = [
  ...DO_TYPST.map((nome) => ({
    nome,
    descricao: CASOS.find((c) => c.nome === nome)?.descricao ?? "",
    gabarito: () => gabaritoDo(pedidoDoCaso(nome)),
  })),
  {
    nome: "artigo-tcc-saude-vancouver",
    descricao: "o TCC de saúde em ABNT com o estilo Vancouver (numérico, com o número sobrescrito colado), lido do .apud gravado (6c): a capa, a folha de rosto, os resumos, as listas de ilustrações e de tabelas, o sumário, uma tabela com a fonte e uma figura sem largura escolhida",
    gabarito: () => gabaritoDo(pedidoDoApud("tcc-saude-vancouver")),
  },
  // 6b-1c: as páginas que vêm de um PDF, desenhadas numa imagem, e o sumário.
  {
    nome: "ficha-em-pdf-abnt",
    descricao: "o caso ficha-pagina-inteira-abnt com a ficha catalográfica num PDF: a primeira página desenhada numa imagem do tamanho do papel (300 ppp), na página inteira",
    gabarito: () => gabaritoDo(comAFichaEmPdf(pedidoDoCaso("ficha-pagina-inteira-abnt"))),
  },
  {
    nome: "capa-e-rosto-em-pdf-abnt",
    descricao: "o caso capa-em-pdf-abnt com PDFs de verdade: a capa e a folha de rosto desenhadas numa imagem cada, na página inteira, no lugar das faixas",
    gabarito: () => gabaritoDo(comPdfsDeVerdade(pedidoDoCaso("capa-em-pdf-abnt"))),
  },
  {
    nome: "imagem-de-fundo-em-pdf-abnt",
    descricao: "o caso imagem-de-fundo-abnt com o papel timbrado num PDF: desenhado numa imagem, atrás do texto em todas as páginas",
    gabarito: () => gabaritoDo(comOFundoEmPdf(pedidoDoCaso("imagem-de-fundo-abnt"))),
  },
  {
    nome: "logo-em-webp-abnt",
    descricao: "o caso logo-do-modelo-abnt com a logo em WEBP: passada para PNG, no alto da capa",
    gabarito: async () => gabaritoDo(await comALogoEmWebp(pedidoDoCaso("logo-do-modelo-abnt"))),
  },
  {
    nome: "sumario-apa",
    descricao: "o documento de prova em APA com o sumário: os títulos 4 e 5, que correm no parágrafo, sem o ponto do fim; o nível 4 sozinho (seguido do 5) leva o ponto no texto",
    gabarito: () => gabaritoDo(comOSumario(pedidoDaProva("apa.txt", {}))),
  },
  {
    nome: "sumario-sem-os-titulos-dos-apendices-abnt",
    descricao: "o documento de prova em ABNT com um título dentro do apêndice: no texto ele sai, e no sumário não (como no PDF)",
    gabarito: () => gabaritoDo(comTituloNoApendice(pedidoDaProva("abnt.txt", {}))),
  },
  // 6b-2a: as figuras, as tabelas e as listas.
  {
    nome: "listas-de-ilustracoes-e-de-tabelas-abnt",
    descricao: "o documento de prova em ABNT com as listas de ilustrações e de tabelas: cada lista um campo do Word pelo estilo da legenda, com o prefixo numa coluna e a página",
    gabarito: () => gabaritoDo(comAsListas(pedidoDaProva("abnt.txt", {}))),
  },
  {
    nome: "cronograma-abnt",
    descricao: "o documento de prova em ABNT com um cronograma (um Quadro feito como tabela, 3n-4a): todos os fios, os meses centralizados e a fonte própria",
    gabarito: () => gabaritoDo(comCronograma(pedidoDaProva("abnt.txt", {}))),
  },
  {
    nome: "sumario-com-destaque-proprio-abnt",
    descricao: "o documento de prova em ABNT com o título 1 em itálico “só este” (pendência 19): a entrada dele no sumário com o itálico, e as outras com o destaque do nível",
    gabarito: () => gabaritoDo(comDestaqueProprio(pedidoDaProva("abnt.txt", {}))),
  },
  // 6b-2b: a nota no apêndice e o índice de nomes.
  {
    nome: "nota-no-apendice-abnt",
    descricao:
      "o documento de prova na ABNT em notas, com a numeração que recomeça a cada capítulo, a folha que separa e uma nota no primeiro apêndice (pendência 17): a folha abre uma seção nova, e a seção do apêndice continua a conta do último capítulo, como no PDF; só o capítulo recomeça",
    gabarito: () => gabaritoDo(comNotaNoApendice(pedidoDaProva("abnt.txt", NOTA_NO_APENDICE))),
  },
  {
    nome: "indice-de-nomes-abnt",
    descricao: "o documento de prova em ABNT com o índice de nomes (3n-2b): só os nomes (Freud, Sigmund), sem subtítulo, com o título ÍNDICE ONOMÁSTICO; os assuntos ficam com os XE deles, de outro tipo",
    gabarito: () => {
      const p = pedidoDaProva("abnt.txt", {});
      return gabaritoDo({ ...p, doc: comIndiceRemissivo("nomes")(p.doc) });
    },
  },
  {
    nome: "numerica-sobrescrita-abnt",
    descricao: "o documento de prova na ABNT numérica com o número sobrescrito: o número colado na palavra de antes, sem o espaço",
    gabarito: () => gabaritoDo(pedidoDaProva("abnt.txt", { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" })),
  },
];

/** Um PDF de prova de uma página (A4) com as linhas dadas, no formato do .apud (a largura e a altura em pontos). */
function imagemEmPdf(id: string, linhas: string[]): DocumentoDeAntes["imagens"][number] {
  const pdf = pdfDeProva({ paginas: [linhas.map((texto, k) => ({ texto, tamanho: k === 0 ? 20 : 12 }))] });
  return { id, formato: "pdf", dados: paraBase64(pdf), largura: 595, altura: 842, nome: `${id}.pdf` };
}

/** A ficha catalográfica do pedido num PDF. */
export function comAFichaEmPdf(p: Pedido): Pedido {
  const ids = new Set(pecasDe(p.doc).flatMap((b) => (b.tipo === "fichaCatalografica" && b.imagem ? [b.imagem] : [])));
  const imagens = p.doc.imagens.map((i) => (ids.has(i.id) ? { ...imagemEmPdf(i.id, ["Ficha catalografica", "Silva, Maria. Documento de prova. 2026. 80 f."]) } : i));
  return { ...p, doc: { ...p.doc, imagens } };
}

/** Os PDFs de mentira do pedido trocados por PDFs de verdade, com o nome da folha escrito. */
export function comPdfsDeVerdade(p: Pedido): Pedido {
  const imagens = p.doc.imagens.map((i) => (i.formato === "pdf" ? imagemEmPdf(i.id, [`Folha pronta: ${i.id}`, "Universidade de prova"]) : i));
  return { ...p, doc: { ...p.doc, imagens } };
}

/** A imagem de fundo do modelo num PDF. */
export function comOFundoEmPdf(p: Pedido): Pedido {
  const dados = p.modelo.dadosDaInstituicao!;
  const fundo = { ...dados.imagemDeFundo!, ...imagemEmPdf(dados.imagemDeFundo!.id, ["Papel timbrado de prova"]) };
  return { ...p, modelo: { ...p.modelo, dadosDaInstituicao: { ...dados, imagemDeFundo: fundo } } };
}

/** A logo do modelo em WEBP (sem perda: o PNG de volta tem os mesmos pontos). */
async function comALogoEmWebp(p: Pedido): Promise<Pedido> {
  const dados = p.modelo.dadosDaInstituicao!;
  const logo = dados.logo!;
  const img = await loadImage(Buffer.from(logo.dados, "base64"));
  const tela = createCanvas(img.width, img.height);
  tela.getContext("2d").drawImage(img, 0, 0);
  const webp = await tela.encode("webp", 100);
  return { ...p, modelo: { ...p.modelo, dadosDaInstituicao: { ...dados, logo: { ...logo, formato: "webp", dados: paraBase64(webp) } } } };
}

/** O pedido com o sumário na Abertura (a APA não o pede; a pessoa pode pôr). */
export function comOSumario(p: Pedido): Pedido {
  const { documento } = documentoDeProva();
  const sumario = documento.abertura.blocos.find((b) => b.tipo === "sumario")!;
  return comAAberturaMudada(p, (blocos) => [...blocos, sumario]);
}

/**
 * O pedido com a Abertura mudada como as telas de hoje a mudam (a visão; R3g-1):
 * as peças voltam à lista na ordem da norma, com as quebras pelo modelo do pedido.
 */
function comAAberturaMudada(p: Pedido, mudar: (blocos: BlocoDaAbertura[]) => BlocoDaAbertura[]): Pedido {
  const abertura = aberturaNaTela(p.doc, p.modelo);
  return { ...p, doc: comAberturaDaTela(p.doc, { ...abertura, blocos: ordenarAbertura(mudar(abertura.blocos)) }, p.modelo) };
}

/** O pedido com as listas de ilustrações e de tabelas na Abertura. */
export function comAsListas(p: Pedido): Pedido {
  return comAAberturaMudada(p, (blocos) => [...blocos, { tipo: "listaDeIlustracoes" }, { tipo: "listaDeTabelas" }]);
}

/** O pedido com um cronograma de três etapas em seis meses depois do primeiro parágrafo. */
export function comCronograma(p: Pedido): Pedido {
  const cronograma = { ...cronogramaNovo([{ nome: "Revisão da literatura", de: 1, ate: 2 }, { nome: "Coleta", de: 3, ate: 4 }, { nome: "Escrita", de: 4, ate: 6 }], 6), id: "cronograma" };
  return { ...p, doc: noTexto(p.doc, (texto) => {
    const k = texto.findIndex((b) => b.tipo === "paragrafo") + 1;
    return [...texto.slice(0, k), cronograma, ...texto.slice(k)];
  }) };
}

/** O pedido com o primeiro título 1 em itálico "só este". */
export function comDestaqueProprio(p: Pedido): Pedido {
  const doc = noTexto(p.doc, (texto) => texto.map((b, k) => (k === texto.findIndex((x) => x.tipo === "titulo" && x.nivel === 1) && b.tipo === "titulo" ? { ...b, excecoes: { ...b.excecoes, destaque: "itálico" } } : b)));
  return { ...p, doc };
}

/** Os ajustes do caso da nota no apêndice: as notas por capítulo e a folha que separa. */
export const NOTA_NO_APENDICE = {
  "sistema de chamada": "notas",
  "Nota de rodapé › numeração das notas": "recomeça a cada capítulo",
  "Depois do texto › Apêndice › folha que separa": "sim",
};

/** O pedido com dois apêndices e um anexo, e uma nota no texto do primeiro apêndice. */
export function comNotaNoApendice(p: Pedido): Pedido {
  const d = comApendicesEAnexos(p.doc);
  const doc = noTexto(d, (texto) =>
    texto.map((b) =>
      b.tipo === "paragrafo" && b.trechos.some((t) => "texto" in t && t.texto === "Primeira pergunta do roteiro.")
        ? { ...b, trechos: [...b.trechos, { nota: { trechos: [{ texto: "A nota do apêndice continua a conta do último capítulo." }] } }] }
        : b,
    ),
  );
  return { ...p, doc };
}

/** O pedido com um apêndice que tem um título de nível 2 dentro. */
export function comTituloNoApendice(p: Pedido): Pedido {
  const doc = noTexto(p.doc, (texto) => [
    ...texto,
    { tipo: "apendice", trechos: [{ texto: "Roteiro da entrevista" }] },
    { tipo: "titulo", nivel: 2, trechos: [{ texto: "Perguntas iniciais" }] },
    { tipo: "paragrafo", trechos: [{ texto: "Primeira pergunta do roteiro." }] },
  ]);
  return { ...p, doc };
}

/**
 * O XML com uma marca por linha, recuada pela profundidade; um elemento só com
 * texto fica numa linha (`<w:t>texto</w:t>`).
 */
export function formatarXml(xml: string): string {
  const pedacos = xml.match(/<[^>]+>|[^<]+/g) ?? [];
  const linhas: string[] = [];
  let nivel = 0;
  for (let i = 0; i < pedacos.length; i++) {
    const p = pedacos[i];
    if (p.startsWith("<?")) {
      linhas.push(p);
    } else if (p.startsWith("</")) {
      nivel--;
      linhas.push("  ".repeat(nivel) + p);
    } else if (p.startsWith("<")) {
      const sozinho = p.endsWith("/>");
      // <w:t>texto</w:t> numa linha só.
      if (!sozinho && pedacos[i + 1] !== undefined && !pedacos[i + 1].startsWith("<") && pedacos[i + 2]?.startsWith("</")) {
        linhas.push("  ".repeat(nivel) + p + pedacos[i + 1] + pedacos[i + 2]);
        i += 2;
        continue;
      }
      if (!sozinho && pedacos[i + 1]?.startsWith("</")) {
        linhas.push("  ".repeat(nivel) + p + pedacos[i + 1]);
        i += 1;
        continue;
      }
      linhas.push("  ".repeat(nivel) + p);
      if (!sozinho) nivel++;
    } else if (p.trim()) {
      linhas.push("  ".repeat(nivel) + p);
    }
  }
  return linhas.join("\n");
}

/** O gabarito gravado de um caso, ou undefined se ainda não foi gravado. */
export function lerWordGravado(nome: string): string | undefined {
  try {
    return readFileSync(join(PASTA_DO_WORD, `${nome}.xml`), "utf8");
  } catch {
    return undefined;
  }
}

export { primeiraDiferenca };
