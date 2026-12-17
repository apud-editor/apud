// Onde o texto fica na tela de escrita (R6a; reforma-decisoes-ux.md, seção 3.1, e reforma-decisoes-visual.md, seções 6 e 7).
// Aqui só a conta, sem tela, para ser testada.
//
// - A coluna do texto tem 580 px, numa área de 708 px (64 px de cada lado: a alça e o ⚙ moram ali).
// - Com nada aberto à direita, o texto fica no centro da janela; abrir uma coluna o faz deslizar para a esquerda (a "opção C").
//   O deslize em si é do CSS (moldura.css): a área fica no centro da janela, presa entre a Estrutura e a coluna da direita.
// - De 1360 px para cima, a coluna da direita (Referências, Opções do bloco) tem 400 px; abaixo, 340 px, e abrir uma coluna
//   à direita tira a Estrutura (pedir a Estrutura nessa hora a abre por cima do texto, como camada).
// - Quando a área não cabe, o texto ajusta uma vez (580 → 512 px a 1000 px); nunca fica com menos de 500 px.

export const LARGURA_DA_ESTRUTURA = 256;
export const LARGURA_DA_TIRA = 48;
export const LARGURA_DA_COLUNA = 400;
export const LARGURA_DA_COLUNA_ESTREITA = 340;
export const LARGURA_DA_PREVIA = 560;
/** Abaixo desta janela, abrir uma coluna à direita tira a Estrutura, e a coluna fica estreita. */
export const JANELA_ESTREITA = 1360;

export const COLUNA_DO_TEXTO = 580;
export const TEXTO_MINIMO = 500;
/** A margem de cada lado da coluna: 64 px na área de 708; nunca menos de 50 (512 + 50 + 50 = 612, a 1000 px). */
export const MARGEM_DO_TEXTO = 64;
export const MARGEM_MINIMA = 50;

export type Direita = "previa" | "coluna" | null;

export interface Situacao {
  /** A largura da janela. */
  janela: number;
  /** A pessoa quer a Estrutura à mostra (não a escondeu e não está no modo foco). */
  estrutura: boolean;
  /** O que está aberto à direita. */
  direita: Direita;
  /** A pessoa pediu a Estrutura com uma coluna aberta, na janela estreita: ela abre por cima do texto. */
  estruturaPorCima?: boolean;
}

export interface Lugar {
  /** A Estrutura: ao lado do texto, por cima dele (camada) ou fora. */
  estrutura: "ao-lado" | "por-cima" | "fora";
  /** A largura da coluna da direita (0 sem coluna). */
  direita: number;
  /** A largura da coluna do texto e a margem de cada lado. */
  coluna: number;
  margem: number;
}

export const janelaEstreita = (janela: number) => janela < JANELA_ESTREITA;

export function larguraDaDireita(janela: number, direita: Direita, esquerda: number): number {
  if (!direita) return 0;
  if (direita === "coluna") return janelaEstreita(janela) ? LARGURA_DA_COLUNA_ESTREITA : LARGURA_DA_COLUNA;
  // A Prévia tem 560 px; na janela estreita (até a R6e a pôr por cima do texto) ela cede o que falta para o texto ter 500 px.
  const sobra = janela - esquerda - LARGURA_DA_TIRA - (TEXTO_MINIMO + 2 * MARGEM_MINIMA);
  return Math.max(0, Math.min(LARGURA_DA_PREVIA, sobra));
}

/** A Prévia tira a Estrutura sempre (R3a: "a Prévia tira a Estrutura e fica com 560 px"); as outras colunas, só na janela estreita. */
export const tiraAEstrutura = (janela: number, direita: Direita): boolean => direita === "previa" || (janelaEstreita(janela) && direita !== null);

export function lugarDoTexto({ janela, estrutura, direita, estruturaPorCima }: Situacao): Lugar {
  const lugarDaEstrutura: Lugar["estrutura"] = !tiraAEstrutura(janela, direita) ? (estrutura ? "ao-lado" : "fora") : estruturaPorCima ? "por-cima" : "fora";
  const esquerda = lugarDaEstrutura === "ao-lado" ? LARGURA_DA_ESTRUTURA : 0;
  const larguraDireita = larguraDaDireita(janela, direita, esquerda);
  const livre = janela - esquerda - larguraDireita - LARGURA_DA_TIRA;
  const area = Math.min(COLUNA_DO_TEXTO + 2 * MARGEM_DO_TEXTO, livre);
  const coluna = Math.max(TEXTO_MINIMO, Math.min(COLUNA_DO_TEXTO, area - 2 * MARGEM_MINIMA));
  const margem = Math.max(MARGEM_MINIMA, Math.min(MARGEM_DO_TEXTO, Math.floor((area - coluna) / 2)));
  return { estrutura: lugarDaEstrutura, direita: larguraDireita, coluna, margem };
}

/**
 * Quanto rolar o texto para a linha do cursor ficar na mesma altura da tela depois de o texto mudar de largura
 * (pendência 7; M-16 e M-42): a diferença entre onde ela está agora e onde estava.
 */
export const rolagemParaManterOCursor = (topoAntes: number, topoDepois: number): number => Math.round(topoDepois - topoAntes);
