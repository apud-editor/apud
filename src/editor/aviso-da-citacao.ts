// O que a citação mostra enquanto se escreve, lido da tela (R24): quem trata o Esc e o Tab pergunta aqui se eles já têm dono.

/** O ")" desenhado no fim da citação aberta: ele está na tela enquanto ela estiver aberta. */
export const CLASSE_DO_FIM = "citacao-aberta__fim";

/** Há uma citação aberta, ou o aviso "Tab: transformar em citação"? O Esc é deles antes de ser do modo foco, da Prévia ou do Tab. */
export const haAvisoDaCitacao = (doc: Document): boolean => doc.querySelector(`.${CLASSE_DO_FIM}, .citar-dica`) !== null;
