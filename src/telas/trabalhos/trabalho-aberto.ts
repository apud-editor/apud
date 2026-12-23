// O trabalho aberto na tela, para quem troca o nome do arquivo dele por fora (R14d): o "Desfazer" de um aviso continua na
// tela depois de a pessoa abrir o trabalho. Trocar o nome direto no disco deixaria o salvamento gravando no nome de antes,
// que pode já ser o arquivo de outro trabalho. Por isso, o trabalho aberto se registra aqui, e a troca passa por ele.

/** As datas da "Última edição" de antes e de depois de uma troca de nome: o "Desfazer" devolve a de antes. */
export interface DatasDaTroca {
  antes: string;
  depois: string;
}

/** Quem sabe trocar o nome de um trabalho: o disco, ou o trabalho aberto. */
export interface QuemRenomeia {
  /** O arquivo de agora. */
  readonly arquivo: string;
  /** Antes de mexer em qualquer arquivo: o trabalho se lê, e um de versão antiga ganha a cópia de segurança. */
  preparar(): Promise<void>;
  /** Troca o nome do arquivo. `voltando`: desfaz uma troca que não terminou, sem gravar nada antes. */
  renomearArquivo(nome: string, voltando?: boolean): Promise<string>;
  /** Grava o nome dentro do trabalho. Se falhar, o de antes fica. `voltar`: se a data ainda é a de depois, volta à de antes. */
  gravarNome(nome: string, voltar?: DatasDaTroca): Promise<DatasDaTroca>;
}

let aberto: QuemRenomeia | null = null;
let abrindo: { pronto: Promise<void>; terminou: () => void } | null = null;

/** O trabalho com este arquivo está aberto na tela? */
export const abertoCom = (arquivo: string): QuemRenomeia | null => (aberto?.arquivo === arquivo ? aberto : null);

export function registrarTrabalhoAberto(t: QuemRenomeia): () => void {
  aberto = t;
  abrindo?.terminou();
  return () => {
    if (aberto === t) aberto = null;
  };
}

/** Quanto se espera por um trabalho que está abrindo, em ms. */
export const ESPERA_DE_ABRIR = 10_000;

/**
 * Um trabalho está sendo lido para abrir: até a tela dele se registrar, ninguém troca nomes (ele abriria com o nome de
 * antes). Devolve como dizer que não abriu.
 */
export function comecouAAbrir(): () => void {
  abrindo?.terminou();
  let resolver = () => {};
  const este = {
    pronto: new Promise<void>((r) => (resolver = r)),
    terminou: () => {
      clearTimeout(relogio);
      if (abrindo === este) abrindo = null;
      resolver();
    },
  };
  const relogio = setTimeout(() => este.terminou(), ESPERA_DE_ABRIR);
  abrindo = este;
  return este.terminou;
}

/** Espera o trabalho que está abrindo, se houver. */
export async function semNadaAbrindo(): Promise<void> {
  while (abrindo) await abrindo.pronto;
}
