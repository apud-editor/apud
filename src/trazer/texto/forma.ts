// A porta de entrada do texto (16a): a forma comum do que vem de fora.
//
// O colar e cada formato que o Apud abre (o .html e o .txt nesta parte; o .docx, o Markdown e o .odt
// nas próximas) têm uma peça pequena que lê e entrega ESTA forma. Um tradutor só (tradutor.ts) a
// transforma nos blocos do Apud. Uma melhoria no tradutor vale para todos os formatos, e um formato
// novo é só mais uma peça (decisão 34; item 16 do plano).
//
// A forma diz o que cada pedaço É (título com o nível, parágrafo, citação longa, lista, nota, tabela
// com as junções, figura), e nunca a aparência: a fonte, o tamanho, o espaçamento e a cor vêm do
// modelo do trabalho. O leitor não decide nada sobre o .apud: o que não tem lugar nele vem marcado
// (o subscrito, o nível 6 de título, a imagem que não foi achada) e o tradutor decide e conta.

/** As marcas que o texto de fora pode ter. O subscrito não existe no Apud: o tradutor o deixa como texto e avisa. */
export type MarcaDeFora = "negrito" | "italico" | "sobrescrito" | "subscrito";

/** Um pedaço de texto com as mesmas marcas. */
export interface TextoDeFora {
  tipo: "texto";
  texto: string;
  marcas?: MarcaDeFora[];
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

export type PedacoDeFora = TextoDeFora | NotaDeFora | QuebraDeFora;

/** Um item de lista: os parágrafos dele (o primeiro com o marcador) e as listas de dentro. */
export interface ItemDeFora {
  paragrafos: PedacoDeFora[][];
  subitens?: ItemDeFora[];
}

/** Uma célula da tabela, como no HTML e no Word: só as células que aparecem, com quantas colunas e linhas cobrem. */
export interface CelulaDeFora {
  conteudo: PedacoDeFora[][];
  colunas?: number;
  linhas?: number;
}

/** A imagem lida: os bytes e o formato, já conferidos pelo leitor. */
export interface ImagemDeFora {
  bytes: Uint8Array;
  formato: "png" | "jpeg" | "gif" | "webp" | "svg";
  nome?: string;
  /** O tamanho em pixels, quando o arquivo diz. */
  largura?: number;
  altura?: number;
}

export type BlocoDeFora =
  | { tipo: "titulo"; nivel: number; conteudo: PedacoDeFora[] }
  | { tipo: "paragrafo"; conteudo: PedacoDeFora[] }
  | { tipo: "citacaoLonga"; paragrafos: PedacoDeFora[][] }
  | { tipo: "lista"; numerada: boolean; itens: ItemDeFora[] }
  | {
      tipo: "tabela";
      linhas: CelulaDeFora[][];
      /** Quantas linhas do alto o arquivo marca como cabeçalho (nulo: o arquivo não diz). */
      cabecalho: number | null;
      /** A legenda que o arquivo liga à tabela (o <caption> do HTML). */
      titulo?: PedacoDeFora[];
    }
  | {
      tipo: "figura";
      /** Ausente: a imagem não pôde ser lida (está na internet, no computador de quem copiou, num caminho que não existe). */
      imagem?: ImagemDeFora;
      /** De onde ela vinha, para a conferência dizer qual imagem não veio (o nome do arquivo ou o texto alternativo). */
      descricao?: string;
      /** A legenda que o arquivo liga à figura (o <figcaption> do HTML). */
      titulo?: PedacoDeFora[];
    };

/**
 * O que o leitor achou e não cabe em bloco nenhum, para a conferência: um comentário, o endereço de um
 * link, uma equação. `grupo` diz onde ele aparece: "simples" (o texto veio, mas como texto simples) ou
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

/** O que uma peça de leitura entrega: os blocos, na ordem, e o que ela já sabe que não coube. */
export interface DocumentoDeFora {
  blocos: BlocoDeFora[];
  avisos: AvisoDeFora[];
}

/** O texto corrido de pedaços (sem as notas e com a quebra como espaço), para os avisos e a contagem. */
export function textoCorrido(pedacos: readonly PedacoDeFora[]): string {
  return pedacos
    .map((p) => (p.tipo === "texto" ? p.texto : p.tipo === "quebra" ? " " : ""))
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
