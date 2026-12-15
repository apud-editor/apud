// A linha fina do título repetido no alto do texto (decisão 19, etapa 3j-2), em
// funções puras: Delete grava o "só este: não repetir", "Repetir aqui" (e o
// Ctrl+Z) volta, e um desfazer pequeno que só vale para essa linha.
//
// A linha não é um bloco do texto: o texto continua sendo só o que a pessoa
// escreveu, e o título é repetido pelo Apud no PDF. O "só este" fica no bloco
// do título repetido, que fecha a Abertura na lista do trabalho (R3g-1, versão
// 49 do .apud; antes, Documento.tituloRepetido, desde a 14).

import type { TituloRepetidoNaTela } from "../forma/abertura-na-lista";
import { ELEMENTO_DO_TITULO_REPETIDO, REPETIR_NO_COMECO } from "../forma/abertura";
import { mudarSoEste } from "../modelos/excecoes";
import type { ModeloResolvido } from "../modelos/tipos";

export type TituloRepetidoDoDocumento = TituloRepetidoNaTela;

/**
 * O "só este" do título repetido com o valor escolhido. Um valor igual ao do
 * modelo não vira exceção: a que havia sai, e o título volta a seguir o modelo
 * (o arquivo fica como se nada tivesse mudado).
 */
function comRepeticao(modelo: ModeloResolvido, atual: TituloRepetidoDoDocumento, repetir: boolean): TituloRepetidoDoDocumento {
  const r = mudarSoEste(modelo, ELEMENTO_DO_TITULO_REPETIDO, atual?.excecoes, REPETIR_NO_COMECO, repetir ? "sim" : "não");
  return r.ok && r.resultado ? { excecoes: r.resultado } : undefined;
}

/** Delete na linha: não repetir o título neste trabalho ("só este"). */
export const naoRepetirAqui = (modelo: ModeloResolvido, atual: TituloRepetidoDoDocumento) => comRepeticao(modelo, atual, false);

/** "Repetir aqui": volta a repetir o título neste trabalho. */
export const repetirAqui = (modelo: ModeloResolvido, atual: TituloRepetidoDoDocumento) => comRepeticao(modelo, atual, true);

/**
 * O desfazer da linha: guarda como estava antes de cada mudança e devolve o
 * que valia. Só tem este assunto (o resto do trabalho tem o desfazer dele).
 */
export class HistoricoDoTituloRepetido {
  private antes: TituloRepetidoDoDocumento[] = [];
  private depois: TituloRepetidoDoDocumento[] = [];

  /** Guarda o valor que vai ser trocado. */
  guardar(atual: TituloRepetidoDoDocumento): void {
    this.antes.push(structuredCloneOuNada(atual));
    this.depois = [];
  }

  /** O valor de antes da última mudança, ou "nada" se não há mais o que desfazer. */
  desfazer(atual: TituloRepetidoDoDocumento): { valor: TituloRepetidoDoDocumento } | null {
    if (!this.antes.length) return null;
    this.depois.push(structuredCloneOuNada(atual));
    return { valor: this.antes.pop() };
  }

  /** O valor que o desfazer tirou. */
  refazer(atual: TituloRepetidoDoDocumento): { valor: TituloRepetidoDoDocumento } | null {
    if (!this.depois.length) return null;
    this.antes.push(structuredCloneOuNada(atual));
    return { valor: this.depois.pop() };
  }
}

function structuredCloneOuNada<T>(v: T): T {
  return v === undefined ? v : structuredClone(v);
}
