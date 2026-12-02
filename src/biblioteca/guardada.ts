// A biblioteca de referências da pessoa na memória do Apud, e a gravação dela
// (etapa 5e).
//
// - Carrega uma vez (o arquivo, ou a biblioteca vazia se ele ainda não existe).
// - Cada mudança vale na hora, na memória, e o arquivo é gravado em seguida,
//   inteiro, uma gravação por vez, sempre com a biblioteca mais recente.
// - Um arquivo estragado ou de um Apud mais novo deixa a biblioteca
//   "indisponível": o Apud não grava por cima dele, e os trabalhos funcionam
//   como antes (cada um tem a cópia das suas obras). A tela de refazer a
//   biblioteca a partir dos trabalhos fica para as telas da 5e.
// - Uma gravação que falha fica guardada na memória e é tentada de novo na
//   próxima mudança.

import { guardaDaBiblioteca, type GuardaDaBiblioteca } from "../arquivos/armazenamento";
import type { Trabalho } from "../arquivos/formato";
import type { Referencia } from "../documento/modelo";
import { escreverBiblioteca, lerBiblioteca } from "./arquivo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, ligarAoAbrir, trazerOsTrabalhos, type Biblioteca, type ObraQueMudou } from "./biblioteca";

export type EstadoDaBiblioteca = { tipo: "pronta"; biblioteca: Biblioteca } | { tipo: "indisponivel"; erro: string };

export interface LojaDaBiblioteca {
  /** Carrega a biblioteca (uma vez só; as chamadas seguintes devolvem o mesmo). */
  carregar(): Promise<EstadoDaBiblioteca>;
  /** A biblioteca de agora, ou nulo se ela ainda não carregou ou está indisponível. */
  atual(): Biblioteca | null;
  /**
   * Muda a biblioteca na memória agora e grava o arquivo em seguida. Devolve o
   * valor de `f`, ou nulo se a biblioteca não está pronta (nada muda).
   */
  mudar<T>(f: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T }): { valor: T } | null;
  /** Espera as gravações que faltam (ao fechar o programa). */
  gravando(): Promise<void>;
  /** O erro da última gravação, se ela falhou. */
  erroAoGravar(): string | null;
  /** Avisa a cada mudança (para as telas). Devolve como parar de ouvir. */
  ouvir(f: (b: Biblioteca) => void): () => void;
}

export function criarLojaDaBiblioteca(guarda: GuardaDaBiblioteca): LojaDaBiblioteca {
  let carregando: Promise<EstadoDaBiblioteca> | null = null;
  let estado: EstadoDaBiblioteca | null = null;
  let fila: Promise<void> = Promise.resolve();
  let agendada = false;
  let erro: string | null = null;
  const ouvintes = new Set<(b: Biblioteca) => void>();

  const gravar = () => {
    if (agendada) return;
    agendada = true;
    fila = fila.then(async () => {
      agendada = false;
      if (estado?.tipo !== "pronta") return;
      try {
        // O texto é montado na hora de gravar: sempre a biblioteca mais recente.
        await guarda.salvar(escreverBiblioteca(estado.biblioteca));
        erro = null;
      } catch (e) {
        erro = e instanceof Error ? e.message : String(e);
      }
    });
  };

  return {
    carregar() {
      carregando ??= (async (): Promise<EstadoDaBiblioteca> => {
        try {
          const texto = await guarda.ler();
          if (texto === null) return (estado = { tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA });
          const lida = lerBiblioteca(texto);
          return (estado = lida.ok ? { tipo: "pronta", biblioteca: lida.biblioteca } : { tipo: "indisponivel", erro: lida.erro });
        } catch (e) {
          return (estado = { tipo: "indisponivel", erro: `não consegui abrir a biblioteca: ${e instanceof Error ? e.message : String(e)}` });
        }
      })();
      return carregando;
    },
    atual: () => (estado?.tipo === "pronta" ? estado.biblioteca : null),
    mudar(f) {
      if (estado?.tipo !== "pronta") return null;
      const { biblioteca, valor } = f(estado.biblioteca);
      if (biblioteca !== estado.biblioteca) {
        estado = { tipo: "pronta", biblioteca };
        gravar();
        for (const o of ouvintes) o(biblioteca);
      }
      return { valor };
    },
    gravando: () => fila,
    erroAoGravar: () => erro,
    ouvir(f) {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
  };
}

/** A biblioteca da pessoa (no programa, Documentos\Apud\Biblioteca.apudbiblioteca). */
export const bibliotecaDaPessoa: LojaDaBiblioteca = criarLojaDaBiblioteca(guardaDaBiblioteca);

const agoraEmTexto = () => new Date().toISOString();

/**
 * A primeira abertura do Apud com a biblioteca (escolha do Francisco): as obras
 * dos trabalhos que já existem entram nela, uma vez só. Os trabalhos não mudam.
 */
export async function trazerOsTrabalhosUmaVez(loja: LojaDaBiblioteca, trabalhos: readonly Trabalho[], agora = agoraEmTexto()): Promise<void> {
  if ((await loja.carregar()).tipo !== "pronta") return;
  loja.mudar((b) => ({
    biblioteca: b.trabalhosLidos ? b : trazerOsTrabalhos(b, trabalhos.map((t) => ({ criadoEm: t.criadoEm, referencias: t.documento.referencias })), agora),
    valor: undefined,
  }));
}

/**
 * Ao abrir um trabalho: as obras dele se ligam à biblioteca (na memória; a
 * ligação vai para o arquivo na próxima gravação do trabalho) e as que
 * mudaram na biblioteca são devolvidas, para o trabalho perguntar. Com a
 * biblioteca indisponível, o trabalho abre como está.
 */
export async function ligarOTrabalhoAoAbrir(loja: LojaDaBiblioteca, t: Trabalho, agora = agoraEmTexto()): Promise<{ trabalho: Trabalho; mudaram: ObraQueMudou[] }> {
  if ((await loja.carregar()).tipo !== "pronta") return { trabalho: t, mudaram: [] };
  const r = loja.mudar((b) => {
    const l = ligarAoAbrir(b, { criadoEm: t.criadoEm, referencias: t.documento.referencias }, agora);
    return { biblioteca: l.biblioteca, valor: l };
  });
  if (!r) return { trabalho: t, mudaram: [] };
  const { referencias, mudaram } = r.valor;
  const trabalho = referencias === t.documento.referencias ? t : { ...t, documento: { ...t.documento, referencias: [...referencias] } };
  return { trabalho, mudaram };
}

/**
 * A obra cadastrada ou mudada no trabalho vai para a biblioteca (mudar num
 * trabalho muda a biblioteca). Devolve a obra com a ligação; com a biblioteca
 * ainda não carregada ou indisponível, a obra como veio (ela se liga na
 * próxima vez que o trabalho abrir).
 */
export function gravarDoTrabalho(loja: LojaDaBiblioteca, r: Referencia, trabalho: string, doTrabalho: readonly Referencia[], agora = agoraEmTexto()): Referencia {
  const feito = loja.mudar((b) => {
    const g = gravarNaBiblioteca(b, r, { trabalho, doTrabalho, agora });
    return { biblioteca: g.biblioteca, valor: g.obra };
  });
  return feito?.valor ?? r;
}
