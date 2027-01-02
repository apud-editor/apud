// A porta de entrada do texto (16a): a forma comum do que vem de fora.
//
// O colar e cada formato que o Apud abre (o .html e o .txt desde a 16a, o .docx desde a 16b, o Markdown
// desde a 16c, o .odt desde a 16e) têm uma peça pequena que lê e entrega ESTA forma. Um tradutor só (tradutor.ts) a
// transforma nos blocos do Apud. Uma melhoria no tradutor vale para todos os formatos, e um formato
// novo é só mais uma peça (decisão 34; item 16 do plano).
//
// A forma diz o que cada pedaço É (título com o nível, parágrafo, citação longa, lista, nota, tabela
// com as junções, figura), e nunca a aparência: a fonte, o tamanho, o espaçamento e a cor vêm do
// modelo do trabalho. O leitor não decide nada sobre o .apud: o que não tem lugar nele vem marcado
// (o nível 6 de título, a imagem que não foi achada) e o tradutor decide e conta.

import { strFromU8 } from "fflate";
import type { DadosDoTrabalho, EspecieDeEnunciado, Localizador, Referencia } from "../../documento/modelo";
import type { EquacaoDeFora } from "../../equacoes/de-fora";
import { codigoEmTexto } from "../../equacoes/texto";

/** As marcas que o texto de fora pode ter. O sublinhado (R15a) é o que a pessoa pôs: o leitor de cada formato não conta o de um link. */
export type MarcaDeFora = "negrito" | "italico" | "sublinhado" | "sobrescrito" | "subscrito" | "codigo";

/** Um pedaço de texto com as mesmas marcas. */
export interface TextoDeFora {
  tipo: "texto";
  texto: string;
  marcas?: MarcaDeFora[];
  /**
   * O tamanho da letra, em pontos, quando o arquivo diz (16f). É só uma pista para o reconhecimento achar o
   * título feito à mão com a letra maior: a aparência vem do modelo, e o tamanho nunca entra no .apud.
   */
  tamanho?: number;
  /** Só para as anotações (R15f): o riscado e o marca-texto, que num trabalho são aparência e não entram. */
  riscado?: true;
  marcaTexto?: "mel" | "verde" | "rosa";
}

/** Uma nota de rodapé (ou de fim), no ponto do texto onde fica o número dela. Nota dentro de nota não existe. */
export interface NotaDeFora {
  tipo: "nota";
  conteudo: PedacoDeFora[];
}

/** Uma quebra de linha dentro do bloco (o <br> do HTML, o Shift+Enter do Word). O tradutor decide o que ela vira. */
export interface QuebraDeFora {
  tipo: "quebra";
}

/** Uma obra dentro de uma citação de fora, pela chave que o arquivo usa para ela (`silva2020`). */
export interface ObraCitadaDeFora {
  chave: string;
  localizador?: Localizador;
  /** O texto livre antes da obra ("cf.") e depois dela ("grifos no original"). */
  antes?: string;
  depois?: string;
}

/**
 * Uma citação que o arquivo guarda ligada a uma obra (as do Pandoc, `[@silva2020, p. 15]`; no .docx, as do
 * Zotero). `obras` do documento (DocumentoDeFora.obras) diz quais chaves o Apud sabe cadastrar: a citação
 * que aponta para uma obra desconhecida vira texto (o `textoOriginal`), e a conferência avisa.
 */
export interface CitacaoDeFora {
  tipo: "citacao";
  /** parenteses: (Silva, 2020, p. 15); narrativa: Silva (2020, p. 15); soAno: (2020); apud: citação de citação. */
  forma: "parenteses" | "narrativa" | "soAno" | "apud";
  obras: ObraCitadaDeFora[];
  /** Na citação de citação, a obra que a pessoa não leu, como ela escreveu ("Freud, 1915"). */
  original?: string;
  /** O texto como estava no arquivo, para a citação que não dá para ligar. */
  textoOriginal: string;
}

/**
 * Uma fórmula (R27b), já no código que o Apud guarda. A que está numa linha só dela vira um bloco (equacoes.ts); onde só cabe
 * texto (o título, a célula, a nota, a lista), ela corre na frase.
 */
export interface FormulaDeFora extends EquacaoDeFora {
  tipo: "formula";
  /** O arquivo a põe numa linha só dela, mesmo no meio de um parágrafo. */
  propria?: true;
  /** Os marcadores do Word em volta dela e do número: por eles se acha quem a aponta. */
  marcadores?: string[];
  /** Os de cada linha, na equação com um número por linha. */
  marcadoresDasLinhas?: string[][];
}

/** Um campo do Word que mostra o número de uma equação, de um enunciado ou de um item (R27c): vira referência cruzada, ou fica como está escrito (`escrito`). */
export interface ReferenciaDeFora {
  tipo: "referencia";
  marcador: string;
  escrito: PedacoDeFora[];
}

export type PedacoDeFora = TextoDeFora | NotaDeFora | QuebraDeFora | CitacaoDeFora | FormulaDeFora | ReferenciaDeFora;

/** Um item de lista: os parágrafos dele (o primeiro com o marcador) e as listas de dentro. */
export interface ItemDeFora {
  paragrafos: PedacoDeFora[][];
  subitens?: ItemDeFora[];
  /** O marcador do Word do item que alguém aponta (R27c). */
  marcador?: string;
  /** Só para as anotações (R15f): `- [x]` é uma tarefa, feita ou não, e o que o item tem embaixo dele continua sendo o que é. */
  tarefa?: "feita" | "por fazer";
  blocos?: BlocoDeFora[];
}

/** Uma célula da tabela, como no HTML e no Word: só as células que aparecem, com quantas colunas e linhas cobrem. */
export interface CelulaDeFora {
  conteudo: PedacoDeFora[][];
  colunas?: number;
  linhas?: number;
  /** A célula estava "Pela vírgula" no .docx do próprio programa (R27e-2). Os alinhamentos de outros programas não se leem. */
  pelaVirgula?: true;
}

/** A imagem lida: os bytes e o formato, já conferidos pelo leitor. */
export interface ImagemDeFora {
  bytes: Uint8Array;
  formato: "png" | "jpeg" | "gif" | "webp" | "svg" | "pdf";
  /** A página de um PDF, quando o arquivo diz (R27e-2). */
  pagina?: number;
  nome?: string;
  /** O tamanho em pixels, quando o arquivo diz. */
  largura?: number;
  altura?: number;
}

/** O bloco está dentro do enunciado que vem antes dele (R27c). */
interface NoEnunciado {
  noEnunciado?: true;
}

export type BlocoDeFora = (
  /** O rótulo de um teorema, de uma definição, de uma demonstração (R27c); os blocos dele vêm depois, com `noEnunciado`. */
  | EnunciadoDeFora
  | { tipo: "titulo"; nivel: number; conteudo: PedacoDeFora[] }
  | {
      tipo: "paragrafo";
      conteudo: PedacoDeFora[];
      /** As propriedades que o Notion põe logo abaixo do título ("Created: …", "Tags: …"; 16f-2): o reconhecimento sugere tirá-las. */
      propriedades?: true;
      /** Só para as anotações (R15f): uma linha horizontal (`---`), sem conteúdo. Num trabalho ela não entra. */
      divisoria?: true;
    }
  /** Onde o arquivo manda a lista de referências (o `{#refs}` do Pandoc): vira o bloco da lista do Apud, montada das citações. */
  | { tipo: "listaDeReferencias" }
  | { tipo: "citacaoLonga"; paragrafos: PedacoDeFora[][] }
  | { tipo: "lista"; numerada: boolean; itens: ItemDeFora[] }
  | {
      tipo: "tabela";
      linhas: CelulaDeFora[][];
      /** Quantas linhas do alto o arquivo marca como cabeçalho (nulo: o arquivo não diz). */
      cabecalho: number | null;
      /** A legenda que o arquivo liga à tabela (o <caption> do HTML; no Word, o estilo de legenda). */
      titulo?: PedacoDeFora[];
      /** A fonte que o arquivo liga à tabela (16b: o estilo "Fonte da ilustração" que o Apud escreve no Word). */
      fonte?: PedacoDeFora[];
    }
  | {
      tipo: "figura";
      /** Ausente: a imagem não pôde ser lida (está na internet, no computador de quem copiou, num caminho que não existe). */
      imagem?: ImagemDeFora;
      /** De onde ela vinha, para a conferência dizer qual imagem não veio (o nome do arquivo ou o texto alternativo). */
      descricao?: string;
      /** A legenda que o arquivo liga à figura (o <figcaption> do HTML; no Word, o estilo de legenda). */
      titulo?: PedacoDeFora[];
      /** A fonte que o arquivo liga à figura (16b, como na tabela). */
      fonte?: PedacoDeFora[];
      /**
       * O arquivo da imagem no computador de quem copiou (16b: o `file:///…/clip_image002.png` que o Word põe
       * na área de transferência). O programa instalado o lê logo depois do colar (OpcoesDoTradutor.lerCaminho).
       */
      caminho?: string;
    }
  | CodigoDeFora
  | AlgoritmoDeFora
) &
  NoEnunciado;

/** Um código de programação (R27d-1), linha por linha como estava, com os espaços, as tabulações e as linhas em branco. */
export interface CodigoDeFora {
  tipo: "codigo";
  codigo: string;
  /** O nome da linguagem, já como o programa o guarda (codigo/linguagens.ts). */
  linguagem?: string;
  numerarLinhas?: true;
  /** A legenda e a fonte que o arquivo liga ao código, como na tabela. */
  titulo?: PedacoDeFora[];
  fonte?: PedacoDeFora[];
  /** Os marcadores do Word das linhas que alguém aponta, com a linha de cada um (a primeira é a 0). */
  marcadores?: { linha: number; marcador: string }[];
}

/** Um algoritmo (R27d-2). Só o .docx do programa o traz, sem o "fim" que o programa escreve. */
export interface AlgoritmoDeFora {
  tipo: "algoritmo";
  linhas: { nivel: number; conteudo: PedacoDeFora[]; /** O marcador da linha que alguém aponta. */ marcador?: string }[];
  semNumeros?: true;
  /** A legenda e a fonte que o arquivo liga a ele, como na tabela. */
  titulo?: PedacoDeFora[];
  fonte?: PedacoDeFora[];
}

/** Só o .docx do programa o traz: um "Teorema 1." escrito à mão é texto. */
export interface EnunciadoDeFora {
  tipo: "enunciado";
  especie: EspecieDeEnunciado;
  /** Com "outro", o nome do tipo. */
  outro?: string;
  comNumero: boolean;
  nome: PedacoDeFora[];
  /** O tipo como o rótulo o escreve ("Teorema", "Satz"), e o marcador do número dele, que as referências leem. */
  palavra: string;
  marcador: string;
}

/**
 * O que o leitor achou e não cabe em bloco nenhum, para a conferência: um comentário, o endereço de um
 * link, uma equação que não deu para ler. `grupo` diz onde ele aparece: "simples" (o texto veio, mas como texto simples) ou
 * "naoVeio" (não entrou no trabalho).
 */
export interface AvisoDeFora {
  grupo: "simples" | "naoVeio";
  /** O que é, como a conferência mostra ("Comentário", "Caixa de texto"). Avisos com o mesmo rótulo se juntam. */
  rotulo: string;
  /** O próprio conteúdo, quando ajuda a pessoa a refazer (o texto do comentário, o endereço). */
  detalhe?: string;
  /** O começo do texto perto de onde estava, para a pessoa achar o lugar. */
  perto?: string;
}

/** Uma obra que o arquivo traz (as do .bib), com a chave que as citações dele usam. */
export interface ObraDeFora {
  chave: string;
  /** A obra no Apud, já com o código; só as que alguma citação usa entram no trabalho. */
  referencia: Referencia;
}

/** Os dados do trabalho que o arquivo declara (o bloco YAML do alto de um Markdown): preenchem o assistente. */
export type DadosDeFora = Partial<Pick<DadosDoTrabalho, "titulo" | "subtitulo" | "formaDoTitulo" | "formaDoSubtitulo" | "autores" | "ano" | "dataDeEntrega" | "idioma" | "instituicao" | "curso" | "disciplina" | "orientador" | "coorientadores" | "cidade">>;

/**
 * Um texto da Abertura que o arquivo traz com o título que o Apud escreve (o resumo, os agradecimentos, a errata e
 * as listas de siglas e de símbolos). Vira o bloco da Abertura; o que não tem título conhecido fica no texto.
 */
export type TextoDaAberturaDeFora =
  | { tipo: "resumo"; idioma: string; titulo?: PedacoDeFora[]; paragrafos: PedacoDeFora[][]; palavrasChave: string[] }
  | { tipo: "agradecimentos"; paragrafos: PedacoDeFora[][] }
  | { tipo: "errata"; referencia: PedacoDeFora[]; linhas: Array<{ folha: string; linha: string; ondeSeLe: PedacoDeFora[]; leiaSe: PedacoDeFora[] }> }
  | { tipo: "listaDeSiglas" | "listaDeSimbolos"; itens: Array<{ termo: PedacoDeFora[]; significado: PedacoDeFora[] }> };

/** O que uma peça de leitura entrega: os blocos, na ordem, e o que ela já sabe que não coube. */
export interface DocumentoDeFora {
  blocos: BlocoDeFora[];
  avisos: AvisoDeFora[];
  /** As obras do arquivo, para as citações ligadas (CitacaoDeFora). */
  obras?: ObraDeFora[];
  dados?: DadosDeFora;
  abertura?: TextoDaAberturaDeFora[];
}

/** O formato de uma imagem pelos primeiros bytes; nulo para o que o Apud não abre (o EMF, o WMF, o TIFF). */
export function formatoPelosBytes(b: Uint8Array): ImagemDeFora["formato"] | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "gif";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  const comeco = strFromU8(b.subarray(0, 256)).trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(comeco) || (/^<\?xml/i.test(comeco) && /<svg[\s>]/i.test(strFromU8(b.subarray(0, 2048))))) return "svg";
  return null;
}

/** O texto corrido de pedaços (sem as notas e com a quebra como espaço), para os avisos e a contagem. */
export function textoCorrido(pedacos: readonly PedacoDeFora[]): string {
  return pedacos
    .map((p) => (p.tipo === "texto" ? p.texto : p.tipo === "quebra" ? " " : p.tipo === "citacao" ? p.textoOriginal : p.tipo === "formula" ? codigoEmTexto(p.codigo) : p.tipo === "referencia" ? textoCorrido(p.escrito) : ""))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** O começo de um texto, para dizer "perto de …" na conferência (umas oito palavras). */
export function comecoDoTexto(texto: string, palavras = 8): string {
  const todas = texto.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (todas.length <= palavras) return todas.join(" ");
  return `${todas.slice(0, palavras).join(" ")}…`;
}

/** Os autores do campo "Autores" das propriedades do arquivo: o Word e o LibreOffice os separam por ponto e vírgula (R18a). */
export const autoresDasPropriedades = (autores: string | undefined): string[] =>
  (autores ?? "")
    .split(";")
    .map((a) => a.trim())
    .filter(Boolean);
