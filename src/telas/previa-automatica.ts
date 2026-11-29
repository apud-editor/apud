// A Prévia se atualiza sozinha ou só quando a pessoa aperta "Atualizar".
//
// A escolha é do programa, como o tema: fica só neste computador, não vai para
// o arquivo .apud nem muda de um trabalho para outro. O padrão é atualizar
// sozinha (como sempre foi). Aqui fica só a lógica, sem tela, para ser testada.

export const CHAVE_DA_PREVIA_AUTOMATICA = "apud:previa-automatica";
export const PREVIA_AUTOMATICA_PADRAO = true;

/** Onde a escolha fica guardada (o armazenamento do navegador; os testes trocam). */
export interface ArmazemDaPrevia {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): ArmazemDaPrevia | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** A escolha guardada, ou o padrão (atualizar sozinha) se não há ou se o guardado não faz sentido. */
export function lerPreviaAutomatica(armazem: ArmazemDaPrevia | null = armazemPadrao()): boolean {
  try {
    const guardado = armazem?.getItem(CHAVE_DA_PREVIA_AUTOMATICA);
    if (guardado === "sim") return true;
    if (guardado === "nao") return false;
    return PREVIA_AUTOMATICA_PADRAO;
  } catch {
    return PREVIA_AUTOMATICA_PADRAO;
  }
}

/** Guarda a escolha. Devolve false se o computador recusou (a escolha vale até fechar o programa). */
export function gravarPreviaAutomatica(automatica: boolean, armazem: ArmazemDaPrevia | null = armazemPadrao()): boolean {
  try {
    if (!armazem) return false;
    armazem.setItem(CHAVE_DA_PREVIA_AUTOMATICA, automatica ? "sim" : "nao");
    return true;
  } catch {
    return false;
  }
}

/** O que a Prévia faz quando o texto muda. */
export type AoMudarOTexto = "montar-depois-de-uma-pausa" | "marcar-desatualizada";

export function aoMudarOTexto(automatica: boolean): AoMudarOTexto {
  return automatica ? "montar-depois-de-uma-pausa" : "marcar-desatualizada";
}

/** O que a Prévia mostra no topo, conforme a escolha e o que já aconteceu. */
export interface TopoDaPrevia {
  /** A faixa âmbar "Prévia desatualizada". */
  faixa: boolean;
  /** O botão Atualizar fica azul (chama a atenção). */
  botaoEmDestaque: boolean;
  /** O botão não pode ser apertado (já está montando). */
  botaoDesligado: boolean;
}

export function topoDaPrevia(p: { automatica: boolean; desatualizada: boolean; montando: boolean }): TopoDaPrevia {
  // Com a atualização sozinha ligada, a Prévia nunca fica "desatualizada": ela já vai se refazer.
  const defasada = !p.automatica && p.desatualizada;
  return { faixa: defasada, botaoEmDestaque: defasada, botaoDesligado: p.montando };
}
