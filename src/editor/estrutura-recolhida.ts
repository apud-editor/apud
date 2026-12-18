// A Estrutura (a barra da esquerda) pode ser escondida, para dar mais largura ao
// texto (com a Prévia aberta, por exemplo). A escolha é do programa, como o tema:
// fica só neste computador, não vai para o arquivo .apud nem muda de um trabalho
// para outro. O padrão é a Estrutura à mostra. Alt+E esconde e mostra.
// Aqui fica só a lógica, sem tela, para ser testada.

export const CHAVE_DA_ESTRUTURA_RECOLHIDA = "apud:estrutura-recolhida";
export const ESTRUTURA_RECOLHIDA_PADRAO = false;
/** O índice do Editor de modelo (a gaveta da esquerda dele) guarda a escolha dele à parte (R6m-1, pendência 39c): esconder um não esconde o outro. */
export const CHAVE_DO_INDICE_RECOLHIDO = "apud:indice-do-modelo-recolhido";

/** Onde a escolha fica guardada (o armazenamento do navegador; os testes trocam). */
export interface ArmazemDaEstrutura {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): ArmazemDaEstrutura | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** A escolha guardada, ou o padrão (à mostra) se não há ou se o guardado não faz sentido. */
export function lerEstruturaRecolhida(armazem: ArmazemDaEstrutura | null = armazemPadrao(), chave: string = CHAVE_DA_ESTRUTURA_RECOLHIDA): boolean {
  try {
    const guardado = armazem?.getItem(chave);
    if (guardado === "sim") return true;
    if (guardado === "nao") return false;
    return ESTRUTURA_RECOLHIDA_PADRAO;
  } catch {
    return ESTRUTURA_RECOLHIDA_PADRAO;
  }
}

/** Guarda a escolha. Devolve false se o computador recusou (a escolha vale até fechar o programa). */
export function gravarEstruturaRecolhida(recolhida: boolean, armazem: ArmazemDaEstrutura | null = armazemPadrao(), chave: string = CHAVE_DA_ESTRUTURA_RECOLHIDA): boolean {
  try {
    if (!armazem) return false;
    armazem.setItem(chave, recolhida ? "sim" : "nao");
    return true;
  } catch {
    return false;
  }
}

/** Alt+E esconde ou mostra a Estrutura. Mesmas regras dos outros atalhos (sem Ctrl, por causa do AltGr; tecla segurada não vale). */
export const ATALHO_DA_ESTRUTURA = { codigo: "KeyE", texto: "Alt+E" };

export interface TeclaApertada {
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  repeat?: boolean;
}

export function ehAtalhoDaEstrutura(t: TeclaApertada): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DA_ESTRUTURA.codigo;
}
