// Onde o texto fica na tela de escrita (R6a; reforma-decisoes-ux.md, seção 3.1, e reforma-decisoes-visual.md, seções 6 e 7).
// Aqui só a conta, sem tela, para ser testada.
//
// - A coluna do texto tem 580 px, numa área de 708 px (64 px de cada lado: a alça e o ⚙ moram ali).
// - Com nada aberto à direita, o texto fica no centro da janela; abrir uma coluna o faz deslizar para a esquerda (a "opção C").
//   O deslize em si é do CSS (moldura.css): a área fica no centro da janela, presa entre a Estrutura e a coluna da direita.
// - De 1360 px para cima, a coluna da direita (Referências, Opções do bloco) tem 400 px; abaixo, 340 px, e abrir uma coluna
//   à direita tira a Estrutura (pedir a Estrutura nessa hora a abre por cima do texto, como camada).
// - Quando a área não cabe, o texto ajusta uma vez (580 → 512 px a 1000 px); nunca fica com menos de 500 px.
// - A Prévia nunca cobre o texto (R8d, linha 25 da lista final; escolha do Francisco, 19/12/2026, no lugar da camada da R6e):
//   - de 1536 px para cima, ela fica ao lado do texto e a Estrutura continua (R18c). De 1200 a 1535 px, ela tira a Estrutura
//     (que volta como estava quando ela fecha). Tem 560 px até 1572 px de janela e cresce por igual até 700 px, em 1920; entre
//     1200 e 1359 px, se faltar lugar para o texto ficar com 500 px e a margem com 50, quem encolhe é a Prévia (552 px a
//     1200 px). "Ampliar" mostra a página no tamanho real (834 px) por cima do texto, sem mexer nele;
//   - com ela ao lado, o texto fica no meio do espaço livre dele, entre a Estrutura (ou a borda) e a Prévia (R18c);
//   - abaixo de 1200 px, ela ocupa o lugar do texto, com a troca "Texto | Prévia" no alto da área (40 px, que o texto cede).
// - Abaixo de 904 px (a janela encaixada em meia tela, R9a), a Estrutura não cabe ao lado do texto: sai, e pedi-la a abre por
//   cima dele. Abaixo de 988 px, a coluna da direita (Referências, Opções do bloco) abre por cima do texto, como camada. Abaixo
//   de 648 px, o texto cede o que falta (492 px a 640, a menor janela).
//     Na vista "Texto", a Prévia fica montada (a página não se perde) e só a troca aparece. Aqui não há "Ampliar".
// - Com o zoom do texto (R20b), a coluna cresce e encolhe junto com a letra (580 px a 100%, 725 a 125%), e as linhas quebram no
//   mesmo lugar. As margens não crescem: moram ali a alça, o ⚙ e a etiqueta, que são do programa. Quando a coluna aumentada não
//   cabe, ela para na largura que há, com a margem mínima de cada lado, e o texto se reajusta: nunca há rolagem para o lado.

export const LARGURA_DA_ESTRUTURA = 256;
export const LARGURA_DA_TIRA = 48;
export const LARGURA_DA_COLUNA = 400;
export const LARGURA_DA_COLUNA_ESTREITA = 340;
export const LARGURA_DA_PREVIA = 560;
/** A Prévia cresce com a janela (R18c): 560 px até 1572 px, e dali por igual até 700 px, em 1920 px ou mais. */
export const LARGURA_DA_PREVIA_MAIOR = 700;
export const JANELA_DA_PREVIA_QUE_CRESCE = 1572;
export const JANELA_DA_PREVIA_MAIOR = 1920;
/** De 1536 px para cima, abrir a Prévia não tira a Estrutura (R18c). */
export const JANELA_DA_ESTRUTURA_COM_PREVIA = 1536;
/** A Prévia ampliada na janela larga: a página no tamanho real (794 px) com a moldura em volta. */
export const LARGURA_DA_PREVIA_AMPLIADA = 834;
/** Abaixo desta janela, abrir uma coluna à direita tira a Estrutura, e a coluna fica estreita (vale também para a barra de
 *  ferramentas e a barra da tabela). */
export const JANELA_ESTREITA = 1360;
/** Abaixo desta janela, a Prévia não cabe ao lado do texto: ela ocupa o lugar dele, com a troca "Texto | Prévia" (R8d). */
export const JANELA_DA_PREVIA_AO_LADO = 1200;
/** A altura da faixa da troca "Texto | Prévia" no alto da área, abaixo de 1200 px: a do cabeçalho das gavetas. */
export const ALTURA_DA_TROCA = 40;
/** A página da Prévia no lugar do texto não passa do tamanho real (a A4 tem 794 px de largura; 793 de desenho). */
export const PAGINA_EM_TAMANHO_REAL = 793;

export const COLUNA_DO_TEXTO = 580;
export const TEXTO_MINIMO = 500;
/** A margem de cada lado da coluna: 64 px na área de 708; nunca menos de 50 (512 + 50 + 50 = 612, a 1000 px). */
export const MARGEM_DO_TEXTO = 64;
export const MARGEM_MINIMA = 50;

export type Direita = "previa" | "coluna" | null;

/** Onde a Prévia mostra a página quando está ampliada: "real" (o tamanho de verdade, por cima do texto). Só de 1200 px para cima. */
export type Ampliacao = "real";

/** Abaixo de 1200 px, o que a área mostra com a Prévia aberta: o texto ou a Prévia (a troca "Texto | Prévia"). */
export type VistaDaPrevia = "texto" | "previa";

export interface Situacao {
  /** A largura da janela. */
  janela: number;
  /** A pessoa quer a Estrutura à mostra (não a escondeu e não está no modo foco). */
  estrutura: boolean;
  /** O que está aberto à direita. */
  direita: Direita;
  /** A pessoa pediu a Estrutura com uma coluna aberta, na janela estreita: ela abre por cima do texto. */
  estruturaPorCima?: boolean;
  /** A pessoa apertou "Ampliar" na Prévia (só vale com a Prévia aberta, de 1200 px para cima). */
  previaAmpliada?: boolean;
  /** Abaixo de 1200 px, com a Prévia aberta: o que a área mostra (sem isto, a Prévia). */
  vistaDaPrevia?: VistaDaPrevia;
  /** O zoom do texto, em porcentagem (R20b; sem isto, 100). */
  zoom?: number;
  /** A "Largura do texto" escolhida, a 100% (R20c; sem isto, 580). */
  larguraDaColuna?: number;
}

/** Como a Prévia está desenhada: ao lado do texto, como camada por cima dele (ampliada) ou no lugar dele (abaixo de 1200 px). */
export interface PreviaNoLugar {
  /** Por cima do texto (ampliada, ou no lugar dele): o texto não se mexe. */
  camada: boolean;
  ampliada: boolean;
  /** A largura do desenho da Prévia, em px (a caixa, com a moldura). */
  largura: number;
  /** Abaixo de 1200 px: a Prévia ocupa o lugar do texto, com a troca "Texto | Prévia" no alto. */
  noLugar: boolean;
  /** No lugar do texto, com "Texto" escolhido: a Prévia fica montada, mas só a troca aparece. */
  vista: VistaDaPrevia | null;
}

export interface Lugar {
  /** A Estrutura: ao lado do texto, por cima dele (camada) ou fora. */
  estrutura: "ao-lado" | "por-cima" | "fora";
  /** A largura da coluna da direita (0 sem coluna). */
  direita: number;
  /** A largura da coluna do texto e a margem de cada lado, em px da tela (já com o zoom). */
  coluna: number;
  margem: number;
  /** O zoom do texto, em porcentagem. */
  zoom: number;
  /** A Prévia, quando é ela que está aberta à direita. */
  previa: PreviaNoLugar | null;
  /** A coluna da direita aberta por cima do texto (abaixo de 988 px, R9a): a largura dela; senão, null. */
  colunaPorCima: number | null;
}

export const janelaEstreita = (janela: number) => janela < JANELA_ESTREITA;

/** Abaixo desta janela (904 px), a Estrutura não cabe ao lado do texto de 500 px com as margens de 50 (R9a, W3: a janela
 *  encaixada em meia tela no Windows tem uns 695 px, e o encaixe passa por cima do `minWidth` de 800): ela sai do lado do
 *  texto, e pedi-la a abre por cima dele, como camada (o mesmo jeito da janela estreita com uma coluna aberta). */
export const JANELA_DA_ESTRUTURA_AO_LADO = LARGURA_DA_ESTRUTURA + LARGURA_DA_TIRA + TEXTO_MINIMO + 2 * MARGEM_MINIMA;
/** A menor janela em que o Apud ainda cabe inteiro (R9a, W3). Abaixo de 648 px (o texto de 500 px, as margens e a tira), o
 *  texto cede o que falta, e só ali fica com menos de 500 px (492 px a 640). */
export const MENOR_JANELA = 640;
/** Abaixo desta janela (988 px), a coluna da direita (Referências, Opções do bloco: 340 px) não cabe ao lado do texto de
 *  500 px com as margens: ela abre por cima do texto, presa à tira, como camada, e o texto não se mexe (R9a, W3). */
export const JANELA_DA_COLUNA_AO_LADO = LARGURA_DA_COLUNA_ESTREITA + LARGURA_DA_TIRA + TEXTO_MINIMO + 2 * MARGEM_MINIMA;

/** A coluna da direita abre por cima do texto (abaixo de 988 px), em vez de ao lado dele. */
export const colunaPorCima = (janela: number, direita: Direita): boolean => direita === "coluna" && janela < JANELA_DA_COLUNA_AO_LADO;

/** Abaixo de 1200 px, a Prévia ocupa o lugar do texto (com a troca "Texto | Prévia"), em vez de ficar ao lado dele. */
export const previaNoLugarDoTexto = (janela: number) => janela < JANELA_DA_PREVIA_AO_LADO;

/** A Prévia ao lado do texto: de 560 a 700 px conforme a janela, ou menos de 560, se for preciso para o texto ficar com 500 px
 *  e a margem com 50. */
export const larguraDaPreviaAoLado = (janela: number): number => {
  const cresceu = ((janela - JANELA_DA_PREVIA_QUE_CRESCE) / (JANELA_DA_PREVIA_MAIOR - JANELA_DA_PREVIA_QUE_CRESCE)) * (LARGURA_DA_PREVIA_MAIOR - LARGURA_DA_PREVIA);
  const largura = Math.round(LARGURA_DA_PREVIA + Math.max(0, Math.min(LARGURA_DA_PREVIA_MAIOR - LARGURA_DA_PREVIA, cresceu)));
  return Math.min(largura, janela - LARGURA_DA_TIRA - (TEXTO_MINIMO + 2 * MARGEM_MINIMA));
};

export function larguraDaDireita(janela: number, direita: Direita): number {
  if (!direita) return 0;
  if (direita === "coluna") return colunaPorCima(janela, direita) ? 0 : janelaEstreita(janela) ? LARGURA_DA_COLUNA_ESTREITA : LARGURA_DA_COLUNA;
  // A Prévia fica ao lado do texto de 1200 px para cima; abaixo, ela ocupa o lugar do texto e não ocupa lugar nenhum ao lado.
  return previaNoLugarDoTexto(janela) ? 0 : larguraDaPreviaAoLado(janela);
}

/** Abaixo de 1536 px, a Prévia tira a Estrutura (R3a; R8d; R18c): ao lado do texto, para o texto caber; no lugar dele, porque
 *  ela ocupa a área. A Estrutura volta como estava quando a Prévia fecha. As outras colunas tiram a Estrutura só na janela
 *  estreita. */
export const tiraAEstrutura = (janela: number, direita: Direita): boolean =>
  direita === "previa"
    ? janela < JANELA_DA_ESTRUTURA_COM_PREVIA
    : janela < JANELA_DA_ESTRUTURA_AO_LADO || (janelaEstreita(janela) && direita !== null);

/** O que "Ampliar" faz: a página no tamanho real, por cima do texto. Abaixo de 1200 px não há "Ampliar". */
export const ampliacaoDaPrevia = (janela: number, ampliada: boolean): Ampliacao | null => (ampliada && !previaNoLugarDoTexto(janela) ? "real" : null);

function previaNoLugar(janela: number, ladoDireito: number, ampliada: boolean, vista: VistaDaPrevia): PreviaNoLugar {
  // Abaixo de 1200 px: o lugar do texto inteiro (a Estrutura sai), da tira para a esquerda.
  if (previaNoLugarDoTexto(janela)) return { camada: true, ampliada: false, largura: janela - LARGURA_DA_TIRA, noLugar: true, vista };
  if (!ampliada) return { camada: false, ampliada: false, largura: ladoDireito, noLugar: false, vista: null };
  // Ampliada: a página no tamanho real, por cima do texto.
  return { camada: true, ampliada: true, largura: LARGURA_DA_PREVIA_AMPLIADA, noLugar: false, vista: null };
}

export function lugarDoTexto({ janela, estrutura, direita, estruturaPorCima, previaAmpliada, vistaDaPrevia, zoom = 100, larguraDaColuna = COLUNA_DO_TEXTO }: Situacao): Lugar {
  const lugarDaEstrutura: Lugar["estrutura"] = !tiraAEstrutura(janela, direita) ? (estrutura ? "ao-lado" : "fora") : estruturaPorCima ? "por-cima" : "fora";
  const esquerda = lugarDaEstrutura === "ao-lado" ? LARGURA_DA_ESTRUTURA : 0;
  const larguraDireita = larguraDaDireita(janela, direita);
  const livre = janela - esquerda - larguraDireita - LARGURA_DA_TIRA;
  // A coluna do tamanho do zoom, ou a que cabe. A 100%, isso dá pelo menos 500 px, a não ser que a janela inteira não tenha esse
  // lugar (abaixo de 648 px, R9a, W3).
  const inteira = (larguraDaColuna * zoom) / 100;
  const area = Math.min(inteira + 2 * MARGEM_DO_TEXTO, livre);
  const coluna = Math.min(inteira, area - 2 * MARGEM_MINIMA);
  const margem = Math.max(MARGEM_MINIMA, Math.min(MARGEM_DO_TEXTO, Math.floor((area - coluna) / 2 + 1e-6)));
  const previa = direita === "previa" ? previaNoLugar(janela, larguraDireita, !!previaAmpliada, vistaDaPrevia ?? "previa") : null;
  return { estrutura: lugarDaEstrutura, direita: larguraDireita, coluna, margem, zoom, previa, colunaPorCima: colunaPorCima(janela, direita) ? LARGURA_DA_COLUNA_ESTREITA : null };
}

/**
 * Quanto rolar o texto para a linha do cursor ficar na mesma altura da tela depois de o texto mudar de largura
 * (pendência 7; M-16 e M-42): a diferença entre onde ela está agora e onde estava.
 */
export const rolagemParaManterOCursor = (topoAntes: number, topoDepois: number): number => Math.round(topoDepois - topoAntes);
