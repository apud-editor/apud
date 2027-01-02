// O que a tela do trabalho pode pedir ao editor (os menus do cabeçalho usam isto).
// O editor preenche este "controle remoto" quando fica pronto.

import type { Transaction } from "@tiptap/pm/state";
import type { SituacaoDaLista, OpcaoDeInserir } from "./lista-de-inserir";
import type { GeracaoDosPassos } from "./historico-unico";
import type { OpcoesDoBloco } from "./opcoes-do-bloco";
import type { TrechoAnotado } from "./usar-trecho";

/** O que a lista de inserir pede ao editor (R6b: a mesma para a "/", o "Inserir ▾" e o menu Inserir). */
export type PedidoDeInsercao = OpcaoDeInserir;

export interface ComandosDoEditor {
  /** O Ctrl+Z e o Ctrl+Y dos menus e da barra: um histórico só, de texto e de configuração (R6k-2). */
  desfazer: (comFoco?: boolean) => void;
  refazer: (comFoco?: boolean) => void;
  /**
   * Uma mudança de configuração entra no histórico (R6k-2): `fazer` a aplica e devolve como ela ficou (null se não deu
   * certo). Devolve a marca do passo, para o "Desfazer" do aviso. `geracao`: a do Editor de modelo, que "Salvar"
   * zera. `junto` acrescenta ao mesmo passo o que muda no texto (R6k-4: o "só este" de vários blocos).
   */
  mudarConfiguracao: (antes: unknown, fazer: () => unknown, geracao?: GeracaoDosPassos, junto?: (tr: Transaction) => void) => number | null;
  /** O "Desfazer" de um aviso: só se a mudança da marca for a última (senão, devolve false e não desfaz nada). */
  desfazerOPasso: (marca: number) => boolean;
  /** Com a janela Configurações aberta: anda só pelas mudanças feitas desde que ela abriu (marcas a partir de `desde`). */
  andarNaJanela: (acao: "desfazer" | "refazer", desde: number) => boolean;
  /** Cola o que está na área de transferência (16a): com a estrutura ou só o texto. */
  colar: (soTexto: boolean) => void;
  /** Recorta ou copia o que está selecionado (W38), pelo mesmo caminho do Ctrl+X e do Ctrl+C. */
  copiar: (recortar: boolean) => void;
  /** Abre o Localizar: a barrinha (Ctrl+F) ou o cartão com o Substituir (Ctrl+H), R6d. */
  localizar: (modo: "barra" | "cartao") => void;
  inserir: (o: PedidoDeInsercao) => void;
  /** "Citar" na gaveta Referências (R6i): a citação das obras entra onde está o cursor; com várias, uma citação só. */
  citarObras: (ids: string[]) => void;
  /** "Usar no texto" (R15d): o trecho anotado entra onde está o cursor do texto (ou no campo da nota aberta). False se não deu. */
  usarTrecho: (t: TrechoAnotado) => boolean;
  /** Mostra onde o trecho vai cair, com o mouse em "Usar no texto"; null apaga. */
  mostrarOndeCai: (texto: TrechoAnotado["texto"] | null) => void;
  /** A obra da citação em que o cursor está. */
  obraNoCursor: () => string | null;
  /** O campo de uma nota está aberto por cima do texto. */
  escrevendoNaNota: () => boolean;
  /** O que, entre os itens únicos da lista de inserir, já existe no trabalho (para mostrar "ir até"). */
  jaExistem: () => SituacaoDaLista;
  /** Quantas páginas cada página deitada ocupou na última montagem da Prévia, na ordem delas (R26a): vai no nome da folha. */
  contarAsDeitadas: (paginas: number[]) => void;
  /** Marca as equações destes lugares do texto, que não cabem na linha da página (R27o-6), e desmarca as outras. */
  marcarAsEquacoesLargas: (lugares: number[]) => void;
  /** Sem referências cadastráveis a tela não tem "Citar @". */
  podeCitar: boolean;
  /** Leva o cursor ao bloco número `indice` do texto e o põe no meio da tela. */
  irParaBloco: (indice: number) => void;
  /** Quantas citações do texto apontam para uma obra que não está entre `existem` (W6: a linha da janela Exportar). */
  citacoesApagadas: (existem: ReadonlySet<string>) => number;
  /** Leva o cursor à primeira dessas citações e a põe no meio da tela (o "Ver" da linha, W6). */
  irParaCitacaoApagada: (existem: ReadonlySet<string>) => void;
  /** Uma mudança no texto pedida pela tela, num passo só do Ctrl+Z (o título no começo do texto, na troca de norma; R14h). */
  mudarTexto: (fazer: (tr: Transaction) => void) => void;
  /** "Voltar ao modelo" de Fora da norma: tira uma exceção do bloco `bloco` do texto (ou da nota `nota` dele). False se não havia. */
  tirarExcecao: (bloco: number, nota: number | undefined, propriedade: string) => boolean;
  /** Devolve o cursor ao texto, onde estava (fechar uma janela: o Esc das Configurações, 17d-1). */
  devolverOCursor: () => void;
  /** O bloco do cursor para as opções avançadas (R6k): o alvo e a amostra da página. Null quando o bloco não tem opções. */
  opcoesDoCursor: () => OpcoesDoBloco | null;
  /** Troca o código das obras no texto (R6j: a juntada que esperava o destravar), sem entrar no Ctrl+Z. */
  trocarObras: (trocas: Record<string, string>) => void;
}

/** O que a tela do trabalho devolve quando uma citação colada leva obras (R6j, M-17). */
export interface ObrasDoColar {
  /** O código de cada obra levada que mudou neste trabalho. */
  trocas: Record<string, string>;
  /** O aviso do que entrou; sem ele, nada entrou. */
  aviso?: string | null;
  /** Tira as obras que entraram (o "Desfazer" do aviso; o editor desfaz o colar antes). */
  desfazer?: () => void;
}
