// O gabarito do Word (6a-2): o que o conversor do Word escreve para uma lista
// de trabalhos fica gravado em testes/prova/word/<caso>.xml, e o teste
// (src/word/gabarito.test.ts) confere que continua igual. Qualquer mudança no
// .docx aparece como a primeira linha diferente.
//
// Os trabalhos são os mesmos do gabarito do Typst (scripts/codigo-lib.ts): o
// caso roda com o conversor trocado por um que guarda o documento, o modelo e
// as opções; o Word é montado com eles. Ficam só os casos que mostram algo do
// Word que já sai: o texto (6a-2a), as notas (6a-2b), a página (6b-1a) e a
// Abertura (6b-1b).
//
// O gabarito junta, num arquivo só, as partes do .docx que o conversor decide
// (word/document.xml, styles.xml, numbering.xml, as notas de rodapé e de fim,
// as configurações e, desde a 6b-1a, os cabeçalhos e os rodapés), com uma
// marca por linha para a diferença ser legível. As imagens entram pelo nome e
// pelo tamanho.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import type { Documento } from "../src/documento/modelo";
import type { ModeloResolvido } from "../src/modelos/tipos";
import type { OpcoesComEstilo } from "../src/conversor/com-lista";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { formaResolvida } from "../src/forma";
import { elementosQueSaem, paginasDaAbertura } from "../src/forma/folhas-da-abertura";
import { CASOS, conversorDosCasos, primeiraDiferenca } from "./codigo-lib";
import { carregarNorma, comoNaNorma, documentoDeProva, documentoDoTexto, normaDoArtigo, PASTA_PROVA, PASTA_TESTES } from "./prova-lib";
import type { Referencia, TipoDeTrabalho } from "../src/documento/modelo";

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
  const referencias = JSON.parse(readFileSync(join(dir, "referencias.json"), "utf8")) as Referencia[];
  const { documento } = documentoDoTexto(readFileSync(join(dir, "artigo.md"), "utf8"), referencias, dir);
  if (trabalho.tipo) documento.dados.tipo = trabalho.tipo;
  const { norma } = normaDoArtigo(trabalho);
  return { doc: documento, modelo: norma.modelo, opcoes: { titulo: trabalho.nome, csl: norma.csl } };
}

/** O documento de prova num modelo com ajustes (os casos só do Word). */
export function pedidoDaProva(arquivo: string, ajustes: Record<string, string>): Pedido {
  const n = carregarNorma(arquivo, ajustes);
  return { doc: comoNaNorma(documentoDeProva().documento, n.modelo), modelo: n.modelo, opcoes: { titulo: "Documento de prova", csl: n.csl } };
}

async function gabaritoDo(p: Pedido): Promise<string> {
  const avisos: string[] = [];
  const { csl, titulo, listas, citacoes } = p.opcoes;
  const bytes = await documentoParaWordComLista(p.doc, p.modelo, { csl, titulo, listas, citacoes, avisar: (a) => avisos.push(a.mensagem) });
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
    .map((n) => `${arquivos[n].length} bytes`)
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
    descricao: "o TCC de saúde em ABNT com o estilo Vancouver (numérico, com o número sobrescrito colado)",
    gabarito: () => gabaritoDo(pedidoDoArtigo("tcc-saude-vancouver")),
  },
  {
    nome: "numerica-sobrescrita-abnt",
    descricao: "o documento de prova na ABNT numérica com o número sobrescrito: o número colado na palavra de antes, sem o espaço",
    gabarito: () => gabaritoDo(pedidoDaProva("abnt.txt", { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" })),
  },
];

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
