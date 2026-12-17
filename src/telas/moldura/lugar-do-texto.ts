// Onde o texto fica na tela de escrita (R6a; reforma-decisoes-ux.md, seção 3.1, e reforma-decisoes-visual.md, seções 6 e 7).
// Aqui só a conta, sem tela, para ser testada.
//
// - A coluna do texto tem 580 px, numa área de 708 px (64 px de cada lado: a alça e o ⚙ moram ali).
// - Com nada aberto à direita, o texto fica no centro da janela; abrir uma coluna o faz deslizar para a esquerda (a "opção C").
//   O deslize em si é do CSS (moldura.css): a área fica no centro da janela, presa entre a Estrutura e a coluna da direita.
// - De 1360 px para cima, a coluna da direita (Referências, Opções do bloco) tem 400 px; abaixo, 340 px, e abrir uma coluna
//   à direita tira a Estrutura (pedir a Estrutura nessa hora a abre por cima do texto, como camada).
// - Quando a área não cabe, o texto ajusta uma vez (580 → 512 px a 1000 px); nunca fica com menos de 500 px.
// - A Prévia (R6e): de 1360 px para cima fica ao lado do texto, com 560 px, e tira a Estrutura; "Ampliar" mostra a página no
//   tamanho real (834 px) por cima do texto, sem mexer nele. Abaixo de 1360 px ela abre por cima do texto, como camada
//   (560 px; o texto e a Estrutura não se mexem), e "Ampliar" a põe no lugar do texto, com a página 1,25 vez maior.

export const LARGURA_DA_ESTRUTURA = 256;
export const LARGURA_DA_TIRA = 48;
export const LARGURA_DA_COLUNA = 400;
export const LARGURA_DA_COLUNA_ESTREITA = 340;
export const LARGURA_DA_PREVIA = 560;
/** A Prévia ampliada na janela larga: a página no tamanho real (794 px) com a moldura em volta. */
export const LARGURA_DA_PREVIA_AMPLIADA = 834;
/** Abaixo desta janela, abrir uma coluna à direita tira a Estrutura, e a coluna fica estreita. */
export const JANELA_ESTREITA = 1360;

export const COLUNA_DO_TEXTO = 580;
export const TEXTO_MINIMO = 500;
/** A margem de cada lado da coluna: 64 px na área de 708; nunca menos de 50 (512 + 50 + 50 = 612, a 1000 px). */
export const MARGEM_DO_TEXTO = 64;
export const MARGEM_MINIMA = 50;

export type Direita = "previa" | "coluna" | null;

/** Onde a Prévia mostra a página quando está ampliada: "real" (o tamanho de verdade, por cima do texto) ou "no-lugar" (1,25 vez maior, no lugar do texto). */
export type Ampliacao = "real" | "no-lugar";

/** A página da Prévia ampliada abaixo de 1360 px é 1,25 vez a da Prévia aberta (524 px). */
export const AUMENTO_NO_LUGAR = 1.25;

export interface Situacao {
  /** A largura da janela. */
  janela: number;
  /** A pessoa quer a Estrutura à mostra (não a escondeu e não está no modo foco). */
  estrutura: boolean;
  /** O que está aberto à direita. */
  direita: Direita;
  /** A pessoa pediu a Estrutura com uma coluna aberta, na janela estreita: ela abre por cima do texto. */
  estruturaPorCima?: boolean;
  /** A pessoa apertou "Ampliar" na Prévia (só vale com a Prévia aberta). */
  previaAmpliada?: boolean;
}

/** Como a Prévia está desenhada: ao lado do texto ou como camada por cima dele, e quanto mede o desenho. */
export interface PreviaNoLugar {
  /** Por cima do texto (abaixo de 1360 px, ou ampliada): o texto não se mexe. */
  camada: boolean;
  ampliada: boolean;
  /** A largura do desenho da Prévia, em px (a caixa, com a moldura). */
  largura: number;
}

export interface Lugar {
  /** A Estrutura: ao lado do texto, por cima dele (camada) ou fora. */
  estrutura: "ao-lado" | "por-cima" | "fora";
  /** A largura da coluna da direita (0 sem coluna). */
  direita: number;
  /** A largura da coluna do texto e a margem de cada lado. */
  coluna: number;
  margem: number;
  /** A Prévia, quando é ela que está aberta à direita. */
  previa: PreviaNoLugar | null;
}

export const janelaEstreita = (janela: number) => janela < JANELA_ESTREITA;

export function larguraDaDireita(janela: number, direita: Direita): number {
  if (!direita) return 0;
  if (direita === "coluna") return janelaEstreita(janela) ? LARGURA_DA_COLUNA_ESTREITA : LARGURA_DA_COLUNA;
  // A Prévia tem 560 px ao lado do texto; abaixo de 1360 px ela é uma camada por cima do texto e não ocupa lugar nenhum ao lado.
  return janelaEstreita(janela) ? 0 : LARGURA_DA_PREVIA;
}

/** A Prévia tira a Estrutura quando fica ao lado do texto (de 1360 px para cima; R3a); por cima do texto, a Estrutura fica.
 *  As outras colunas tiram a Estrutura só na janela estreita. */
export const tiraAEstrutura = (janela: number, direita: Direita): boolean => (direita === "previa" ? !janelaEstreita(janela) : janelaEstreita(janela) && direita !== null);

/** O que "Ampliar" faz: a página no tamanho real (janela larga) ou 1,25 vez maior no lugar do texto (janela estreita). */
export const ampliacaoDaPrevia = (janela: number, ampliada: boolean): Ampliacao | null => (!ampliada ? null : janelaEstreita(janela) ? "no-lugar" : "real");

function previaNoLugar(janela: number, esquerda: number, ampliada: boolean): PreviaNoLugar {
  const camada = janelaEstreita(janela);
  if (!ampliada) return { camada, ampliada: false, largura: LARGURA_DA_PREVIA };
  // Janela larga: a página no tamanho real, por cima do texto. Estreita: o lugar do texto, ao lado da Estrutura e da tira.
  const largura = camada ? Math.max(LARGURA_DA_PREVIA, janela - esquerda - LARGURA_DA_TIRA) : LARGURA_DA_PREVIA_AMPLIADA;
  return { camada: true, ampliada: true, largura };
}

export function lugarDoTexto({ janela, estrutura, direita, estruturaPorCima, previaAmpliada }: Situacao): Lugar {
  const lugarDaEstrutura: Lugar["estrutura"] = !tiraAEstrutura(janela, direita) ? (estrutura ? "ao-lado" : "fora") : estruturaPorCima ? "por-cima" : "fora";
  const esquerda = lugarDaEstrutura === "ao-lado" ? LARGURA_DA_ESTRUTURA : 0;
  const larguraDireita = larguraDaDireita(janela, direita);
  const livre = janela - esquerda - larguraDireita - LARGURA_DA_TIRA;
  const area = Math.min(COLUNA_DO_TEXTO + 2 * MARGEM_DO_TEXTO, livre);
  const coluna = Math.max(TEXTO_MINIMO, Math.min(COLUNA_DO_TEXTO, area - 2 * MARGEM_MINIMA));
  const margem = Math.max(MARGEM_MINIMA, Math.min(MARGEM_DO_TEXTO, Math.floor((area - coluna) / 2)));
  const previa = direita === "previa" ? previaNoLugar(janela, esquerda, !!previaAmpliada) : null;
  return { estrutura: lugarDaEstrutura, direita: larguraDireita, coluna, margem, previa };
}

/**
 * Quanto rolar o texto para a linha do cursor ficar na mesma altura da tela depois de o texto mudar de largura
 * (pendência 7; M-16 e M-42): a diferença entre onde ela está agora e onde estava.
 */
export const rolagemParaManterOCursor = (topoAntes: number, topoDepois: number): number => Math.round(topoDepois - topoAntes);
