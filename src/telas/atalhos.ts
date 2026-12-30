// Atalhos de teclado da tela do trabalho, em funções puras (testadas sem navegador).
//
// Alt+R abre e fecha a gaveta de Referências; Alt+P, a Prévia; Alt+O, o painel de opções do bloco. Foram escolhidos
// porque não brigam com o Word nem com o navegador do Windows (Ctrl+R recarrega
// a página, Ctrl+P imprime). Usa o código da tecla (KeyR, KeyP), e não a letra,
// para funcionar em qualquer teclado. Com Ctrl junto (o AltGr do teclado
// brasileiro manda Ctrl+Alt), o atalho não vale.

export type Painel = "previa" | "referencias" | "anotacoes" | "ajustes";

export const ATALHOS_DOS_PAINEIS: Record<Painel, { codigo: string; texto: string }> = {
  referencias: { codigo: "KeyR", texto: "Alt+R" },
  previa: { codigo: "KeyP", texto: "Alt+P" },
  anotacoes: { codigo: "KeyA", texto: "Alt+A" },
  /** O painel completo das opções do bloco (etapa 3e). */
  ajustes: { codigo: "KeyO", texto: "Alt+O" },
};

/** O que importa da tecla apertada. */
export interface Tecla {
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  repeat?: boolean;
}

/** Qual painel a tecla abre ou fecha, ou null se não for um atalho. */
export function painelDoAtalho(t: Tecla): Painel | null {
  if (!t.altKey || t.ctrlKey || t.shiftKey || t.metaKey || t.repeat) return null;
  for (const [painel, atalho] of Object.entries(ATALHOS_DOS_PAINEIS) as [Painel, { codigo: string }][]) {
    if (t.code === atalho.codigo) return painel;
  }
  return null;
}

/** Alt+F abre os ajustes do bloco onde está o cursor (a janelinha do ⚙). Mesmas regras dos outros atalhos. */
export const ATALHO_DOS_AJUSTES = { codigo: "KeyF", texto: "Alt+F" };

export function ehAtalhoDosAjustes(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DOS_AJUSTES.codigo;
}

/** Alt+I marca o termo do cursor (ou o trecho selecionado) no índice remissivo (3n-4c-2). I de "Índice". */
export const ATALHO_DO_TERMO = { codigo: "KeyI", texto: "Alt+I" };

export function ehAtalhoDoTermo(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DO_TERMO.codigo;
}

/** Alt+L marca o idioma do trecho selecionado, ou da palavra do cursor (3n-4d). L de "língua". */
export const ATALHO_DO_IDIOMA = { codigo: "KeyL", texto: "Alt+L" };

export function ehAtalhoDoIdioma(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DO_IDIOMA.codigo;
}

/**
 * Alt+N põe uma nota de rodapé no cursor e Alt+T, uma tabela (R8c, linha 57). N de "nota", T de "tabela". Só agem no texto
 * do trabalho (o foco nele): fazem o mesmo que Inserir › Nota de rodapé e Inserir › Tabela.
 */
export const ATALHO_DA_NOTA = { codigo: "KeyN", texto: "Alt+N" };
export const ATALHO_DA_TABELA = { codigo: "KeyT", texto: "Alt+T" };

export function ehAtalhoDaNota(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DA_NOTA.codigo;
}

export function ehAtalhoDaTabela(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DA_TABELA.codigo;
}

/**
 * Alt+= põe uma equação (R27a-2), o atalho do Word. Vale em qualquer lugar onde se escreve texto com fórmula: o texto, a nota e o
 * resumo. No teclado brasileiro o "=" tem tecla própria; onde ele fica noutra tecla, vale o sinal.
 */
export const ATALHO_DA_EQUACAO = { codigo: "Equal", texto: "Alt+=" };

export function ehAtalhoDaEquacao(t: Tecla & { key: string }): boolean {
  return t.altKey && !t.ctrlKey && !t.metaKey && !t.repeat && (t.key === "=" || (!t.shiftKey && t.code === ATALHO_DA_EQUACAO.codigo));
}

/**
 * Alt+X abre a janela Exportar (6e). X de "eXportar". O Alt+E é da Estrutura (src/editor/estrutura-recolhida.ts):
 * a 6e usou o mesmo E e os dois atalhos disparavam juntos (corrigido na 17c). Ctrl+X recorta no Word; Alt+X não briga com ele.
 */
export const ATALHO_DE_EXPORTAR = { codigo: "KeyX", texto: "Alt+X" };
/** Ctrl+P também (R24): quem quer imprimir exporta o PDF e imprime dele. Imprimir a tela do programa não serve a ninguém. */
export const ATALHO_DE_IMPRIMIR = { codigo: "KeyP", texto: "Ctrl+P" };

export function ehAtalhoDeExportar(t: Tecla): boolean {
  if ((t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && !t.repeat && t.code === ATALHO_DE_IMPRIMIR.codigo) return true;
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DE_EXPORTAR.codigo;
}

/** Alt+M liga e desliga o modo foco (17c). M de "modo". Esc também sai. */
export const ATALHO_DO_FOCO = { codigo: "KeyM", texto: "Alt+M" };

export function ehAtalhoDoFoco(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DO_FOCO.codigo;
}

/** Alt+V liga e desliga o "Ver elementos" (17c). V de "ver". */
export const ATALHO_DE_VER_ELEMENTOS = { codigo: "KeyV", texto: "Alt+V" };

export function ehAtalhoDeVerElementos(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DE_VER_ELEMENTOS.codigo;
}

/**
 * O zoom do texto (R20b), com as teclas do Word e do navegador. O "+" fica junto do "=" (com o Shift, no teclado brasileiro também)
 * e o teclado numérico tem os seus. Segurar a tecla continua.
 */
export const ATALHOS_DO_ZOOM = { aumentar: "Ctrl++", diminuir: "Ctrl+−", normal: "Ctrl+0" };

/** O que a tecla faz com o tamanho do texto: um degrau acima (1), um abaixo (-1), o tamanho normal (0), ou nada (null). */
export function zoomDoAtalho(t: Tecla & { key: string }): 1 | -1 | 0 | null {
  if (!(t.ctrlKey || t.metaKey) || t.altKey) return null;
  if (t.key === "+" || t.key === "=" || t.code === "NumpadAdd") return 1;
  if (t.shiftKey) return null;
  if (t.key === "-" || t.code === "NumpadSubtract") return -1;
  return t.key === "0" ? 0 : null;
}

/**
 * O colar (16a): Ctrl+V traz a estrutura (títulos, itálico, notas, tabelas), Ctrl+Shift+V cola só o texto,
 * como no Google Docs. Quem atende é o editor (editor/colar.ts); aqui ficam só os textos, para o menu Editar.
 */
export const ATALHOS_DO_COLAR = { colar: "Ctrl+V", soOTexto: "Ctrl+Shift+V" };

/** Recortar e copiar (W38): os do sistema, que o editor já trata; o menu Editar só os mostra e os chama. */
export const ATALHOS_DE_COPIAR = { recortar: "Ctrl+X", copiar: "Ctrl+C" };

/**
 * Ctrl+, abre as Configurações do trabalho (17d-1), como o Obsidian e o VS Code abrem as deles. Fica à parte dos atalhos
 * Alt+letra: é um Ctrl, e a vírgula não é a tecla de nenhum comando do Word que o Apud imita. Usa o código da tecla
 * (Comma), que é a mesma no teclado brasileiro. Sem Alt junto (o AltGr manda Ctrl+Alt) nem Shift.
 */
export const ATALHO_DAS_CONFIGURACOES = { codigo: "Comma", texto: "Ctrl+," };

export function ehAtalhoDasConfiguracoes(t: Tecla): boolean {
  return (t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && !t.repeat && t.code === ATALHO_DAS_CONFIGURACOES.codigo;
}

/**
 * Ctrl+S salva o trabalho na hora (R8b, linha 50 da lista final): o ponto do "Salvo" pulsa, sem aviso. O trabalho já
 * salva sozinho; o atalho é para quem tem o hábito do Word. Vale em qualquer teclado (pelo código da tecla) e também
 * repetido (segurar a tecla): quem atende tira a janela de salvar do navegador embutido e só salva na primeira.
 */
export const ATALHO_DE_SALVAR = { codigo: "KeyS", texto: "Ctrl+S" };

export function ehAtalhoDeSalvar(t: Tecla): boolean {
  return (t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && t.code === ATALHO_DE_SALVAR.codigo;
}

/**
 * Alt+, abre as Preferências do programa (R3d; R24): a mesma vírgula do Ctrl+, das configurações do trabalho. Era Ctrl+Shift+, até a
 * R24: ao lado do Ctrl+Shift+. do subscrito, um dedo trocado no meio de uma fórmula abria uma janela.
 */
export const ATALHO_DAS_PREFERENCIAS = { codigo: "Comma", texto: "Alt+," };

export function ehAtalhoDasPreferencias(t: Tecla): boolean {
  return t.altKey && !t.ctrlKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DAS_PREFERENCIAS.codigo;
}

/**
 * Ctrl+O: "Novo trabalho…" (R8f, linha 72), o mesmo do documento novo no Word em português. Até a R24 era Ctrl+N, que no Word em
 * português é o negrito: quem formatava uma palavra abria uma janela por cima do texto. Pelo código da tecla, em qualquer teclado.
 */
export const ATALHO_DE_NOVO_TRABALHO = { codigo: "KeyO", texto: "Ctrl+O" };

export function ehAtalhoDeNovoTrabalho(t: Tecla): boolean {
  return (t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && t.code === ATALHO_DE_NOVO_TRABALHO.codigo;
}

/** Na tela Trabalhos não há texto para pôr em negrito, e o Ctrl+N continua criando, como na maioria dos programas (R3e). */
export function ehAtalhoDeNovoTrabalhoForaDoTexto(t: Tecla): boolean {
  return ehAtalhoDeNovoTrabalho(t) || ((t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && t.code === "KeyN");
}

/** O Localizar (R6d) e, fora do trabalho, a busca da tela (R24). Pela letra escrita, como desde a R6d. */
export const ATALHOS_DO_LOCALIZAR = { localizar: "Ctrl+F", substituir: "Ctrl+H" };

export const ehAtalhoDaBusca = (t: Tecla & { key: string }): boolean => (t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && t.key.toLowerCase() === "f";

/** Andar entre as palavras achadas (R24): o F3 do Word e do navegador, e o Ctrl+G do Google Docs. Com o Shift, a anterior. */
export const ATALHOS_DO_ACHADO = { proximo: ["F3", "Ctrl+G"], anterior: ["Shift+F3", "Ctrl+Shift+G"] };

export function passoDoAchado(t: Tecla): 1 | -1 | null {
  if (t.altKey) return null;
  const comCtrl = t.ctrlKey || t.metaKey;
  if (!(t.code === "F3" && !comCtrl) && !(t.code === "KeyG" && comCtrl)) return null;
  return t.shiftKey ? -1 : 1;
}

/** F1: a janela "Atalhos do teclado" (R8f, linha 71), em todas as telas: o trabalho, Trabalhos, Biblioteca e Modelos. */
export const ATALHO_DOS_ATALHOS = { codigo: "F1", texto: "F1" };

export function ehAtalhoDosAtalhos(t: Tecla): boolean {
  return !t.ctrlKey && !t.altKey && !t.shiftKey && !t.metaKey && !t.repeat && t.code === ATALHO_DOS_ATALHOS.codigo;
}
