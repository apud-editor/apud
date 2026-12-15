// O que a tela do trabalho pode pedir ao editor (os menus do cabeçalho usam isto).
// O editor preenche este "controle remoto" quando fica pronto.

export type PedidoDeInsercao = "imagem" | "tabela" | "quadro" | "cronograma" | "nota" | "quebra" | "espaco" | "citacao" | "referencia" | "apendice" | "anexo" | "glossario" | "lista-de-referencias" | "referencia-da-obra" | "epigrafe" | "pagina-em-branco" | "indice-remissivo" | "marcar-no-indice" | "marcar-idioma";

export interface ComandosDoEditor {
  desfazer: () => void;
  refazer: () => void;
  /** Cola o que está na área de transferência (16a): com a estrutura ou só o texto. */
  colar: (soTexto: boolean) => void;
  inserir: (o: PedidoDeInsercao) => void;
  /** Sem referências cadastráveis a tela não tem "Citar @". */
  podeCitar: boolean;
  /** Leva o cursor ao bloco número `indice` do texto e o põe no meio da tela. */
  irParaBloco: (indice: number) => void;
  /** Devolve o cursor ao texto, onde estava (fechar uma janela: o Esc das Configurações, 17d-1). */
  devolverOCursor: () => void;
}
