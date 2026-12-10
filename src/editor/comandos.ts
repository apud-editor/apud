// O que a tela do trabalho pode pedir ao editor (os menus do cabeçalho usam isto).
// O editor preenche este "controle remoto" quando fica pronto.

import type { Esqueleto } from "../esqueletos/esqueleto";
import type { ModoDoEsqueleto } from "./dica-da-secao";

export type PedidoDeInsercao = "imagem" | "tabela" | "quadro" | "cronograma" | "nota" | "quebra" | "espaco" | "citacao" | "referencia" | "apendice" | "anexo" | "glossario" | "lista-de-referencias" | "referencia-da-obra" | "epigrafe" | "pagina-em-branco" | "indice-remissivo" | "marcar-no-indice" | "marcar-idioma";

export interface ComandosDoEditor {
  desfazer: () => void;
  refazer: () => void;
  /** Cola o que está na área de transferência (16a): com a estrutura ou só o texto. */
  colar: (soTexto: boolean) => void;
  inserir: (o: PedidoDeInsercao) => void;
  /** Sem referências cadastráveis a tela não tem "Citar @". */
  podeCitar: boolean;
  /** Põe um esqueleto de texto no texto (16d): no lugar do cursor ou no lugar de todo o texto, numa transação só (o Ctrl+Z desfaz). */
  inserirEsqueleto: (esqueleto: Esqueleto, modo: ModoDoEsqueleto) => void;
  /** O texto não tem nada escrito (só parágrafos vazios): trocar o conteúdo não perde nada. */
  textoSemNada: () => boolean;
  /** Leva o cursor ao bloco número `indice` do texto e o põe no meio da tela. */
  irParaBloco: (indice: number) => void;
  /** Devolve o cursor ao texto, onde estava (fechar uma janela: o Esc das Configurações, 17d-1). */
  devolverOCursor: () => void;
}
