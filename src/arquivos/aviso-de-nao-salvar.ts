// O aviso de que o trabalho não está sendo salvo (R8b, linha 49 da lista final).
//
// A primeira falha continua discreta ("Não salvo: tentando de novo", no pé), porque muitas passam sozinhas (o OneDrive
// ou o antivírus segurando o arquivo por um instante). Se a terceira tentativa seguida falhar, aparece um aviso de erro
// que não some sozinho: "O trabalho não está sendo salvo", o motivo em palavras simples quando se sabe qual é, e
// "Tentar agora" e "Salvar uma cópia em…". Quando volta a salvar, o aviso sai sozinho. Um aviso só, mesmo que falhe cem
// vezes; fechado no ✕, ele só volta se parar de novo depois de ter salvado. A gravação que a pessoa pediu (Ctrl+S,
// "Tentar agora") mostra o aviso já na primeira falha.
//
// O texto que não abriria de novo (`naoAbriria`, R0c-1) tem a faixa própria: este aviso não aparece junto dela, e a
// cópia, que sairia com o mesmo defeito, não é oferecida.
//
// Aqui só a conta do que fazer: quem mostra é a tela do trabalho (TelaDoTrabalho.tsx), com `avisar`.

import { nomeEntreAspas } from "../percurso/aspas";
import type { SituacaoDoSalvamento } from "./salvamento";

/** Quantas gravações seguidas falham antes do aviso que não some. */
export const FALHAS_ANTES_DO_AVISO = 3;

export const TITULO_DO_AVISO_DE_NAO_SALVAR = "O trabalho não está sendo salvo.";

/** O que a tela faz com o aviso: mostrar (com o texto) ou tirar. Nada, quando continua como está. */
export type OQueFazerComOAviso = { tipo: "mostrar"; texto: string } | { tipo: "tirar" } | null;

/**
 * Os motivos que o Apud sabe dizer em palavras simples, pelo pedaço da mensagem de erro que os identifica (as mensagens
 * vêm de `traduzir` e de `salvar_bytes`, em src-tauri/arquivos/src/lib.rs, da cópia de antes da conversão, em
 * salvamento.ts, e da memória do navegador, na prévia).
 */
const MOTIVOS: Array<[RegExp, string]> = [
  // A primeira: a mensagem dela traz dentro a de outro erro.
  [/cópia do arquivo de antes/i, "O programa não conseguiu guardar a cópia do arquivo de antes da conversão, e só grava por cima dele depois de guardá-la."],
  [/mudou fora do programa/i, "O arquivo mudou fora do programa, e não consegui guardar a cópia dele: só gravo por cima depois de guardá-la."],
  [/somente leitura/i, "O arquivo está marcado como “Somente leitura”."],
  [/não está mais na pasta|não foi encontrado|não está mais lá/i, "O arquivo não está mais na pasta: ele, ou a pasta, foi apagado, renomeado ou levado para outro lugar."],
  [/não deu permissão/i, "O Windows não deu permissão para gravar o arquivo."],
  [/aberto em outro programa/i, "O arquivo está aberto em outro programa."],
  [/disco está cheio|quota|cota/i, "O disco está cheio."],
];

/** O motivo da falha em palavras simples, ou nada quando a mensagem não diz um motivo que o Apud conheça. */
export function motivoDaFalha(mensagem: string): string | null {
  return MOTIVOS.find(([re]) => re.test(mensagem))?.[1] ?? null;
}

/** O texto do aviso: o título e, quando se sabe, o motivo. */
export function textoDoAvisoDeNaoSalvar(mensagem: string): string {
  const motivo = motivoDaFalha(mensagem);
  return motivo ? `${TITULO_DO_AVISO_DE_NAO_SALVAR} ${motivo}` : TITULO_DO_AVISO_DE_NAO_SALVAR;
}

/**
 * O arquivo mudou fora do programa e a outra versão foi guardada. O aviso fica até a pessoa o fechar, também na lista de
 * trabalhos e com outro trabalho aberto: por isso diz de qual trabalho fala (R18a).
 */
export const textoDoQueMudouPorFora = (nome: string): string =>
  `O trabalho ${nomeEntreAspas(nome)} mudou fora do programa (em outro computador, por exemplo). Ficou a versão que estava aberta aqui, e a outra foi guardada nas cópias de segurança.`;

const SO_DO_TRABALHO = /^Não consegui salvar(?: antes de fechar)?: /u;
/** Ao fechar, um aviso só junta o que não foi gravado (telas/sair.ts). */
const DE_OUTROS_ARQUIVOS = /biblioteca|anotaç/iu;
/** O nome do arquivo do trabalho, que pode ter essas palavras ("Anotações de aula.apud"). */
const O_NOME_DO_ARQUIVO = /^.*?\.apud(?=[:\s])/u;

/**
 * O problema que a faixa da tela do trabalho mostra, depois que a situação do salvamento muda. O texto que não abriria de novo
 * (R0c-1) entra nela, porque tentar de novo sozinho não resolve. Quando o trabalho salva de novo, sai o aviso de que ele não
 * tinha salvado (R27o-1: ficava na tela), e só ele: o da biblioteca, o do nome e o do modelo são de outra coisa.
 */
export function problemaDepoisDe(s: SituacaoDoSalvamento, antes: string | null): string | null {
  if (s.tipo === "erro" && s.naoAbriria) return antes ?? `Não consegui salvar: ${s.mensagem}. O arquivo de antes continua como estava.`;
  return s.tipo === "salvo" && antes && SO_DO_TRABALHO.test(antes) && !DE_OUTROS_ARQUIVOS.test(antes.replace(O_NOME_DO_ARQUIVO, "")) ? null : antes;
}

/** Quando mostrar e quando tirar o aviso. Uma por trabalho aberto. */
export class AvisoDeNaoSalvar {
  private mostrado = false;
  /** Fechado no ✕ (ou a pessoa já salvou uma cópia): só volta depois de o trabalho ter salvado de novo. */
  private dispensado = false;

  get estaMostrado(): boolean {
    return this.mostrado;
  }

  /** A situação do salvamento mudou. */
  aoMudar(s: SituacaoDoSalvamento): OQueFazerComOAviso {
    if (s.tipo === "salvo") {
      this.dispensado = false;
      return this.tirar();
    }
    if (s.tipo !== "erro") return null;
    if (s.naoAbriria) return this.tirar();
    if (s.falhasSeguidas < FALHAS_ANTES_DO_AVISO || this.mostrado || this.dispensado) return null;
    return this.mostrar(s.mensagem);
  }

  /** Uma gravação que a pessoa pediu (Ctrl+S, "Tentar agora") falhou: o aviso aparece já, mesmo que tenha sido fechado. */
  aoFalharAPedido(s: SituacaoDoSalvamento): OQueFazerComOAviso {
    if (s.tipo !== "erro" || s.naoAbriria) return null;
    this.dispensado = false;
    return this.mostrado ? null : this.mostrar(s.mensagem);
  }

  /**
   * O aviso saiu da tela. `dispensado`: a pessoa o fechou no ✕, ou salvou uma cópia (ele só volta se parar de novo
   * depois de ter salvado); sem isso ("Tentar agora"), ele volta na próxima falha.
   */
  aoSair(dispensado: boolean): void {
    this.mostrado = false;
    if (dispensado) this.dispensado = true;
  }

  private mostrar(mensagem: string): OQueFazerComOAviso {
    this.mostrado = true;
    return { tipo: "mostrar", texto: textoDoAvisoDeNaoSalvar(mensagem) };
  }

  private tirar(): OQueFazerComOAviso {
    if (!this.mostrado) return null;
    this.mostrado = false;
    return { tipo: "tirar" };
  }
}
