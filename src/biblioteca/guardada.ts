// A biblioteca de referências da pessoa na memória do Apud, e a gravação dela
// (etapa 5e).
//
// - Carrega uma vez (o arquivo, ou a biblioteca vazia se ele ainda não existe).
// - Cada mudança vale na hora, na memória, e o arquivo é gravado em seguida,
//   inteiro, uma gravação por vez, sempre com a biblioteca mais recente.
// - Um arquivo estragado ou de um Apud mais novo deixa a biblioteca
//   "indisponível": o Apud não grava por cima dele, e os trabalhos funcionam
//   como antes (cada um tem a cópia das suas obras). Na gaveta (5e-2), a
//   pessoa pode refazê-la a partir dos trabalhos: o arquivo de antes é
//   guardado com outro nome.
// - Uma gravação que falha fica guardada na memória e é tentada de novo na
//   próxima mudança, e ao fechar o Apud (gravarAoSair; R0c-4, B-D5): se ainda
//   não der, fechar avisa, como o trabalho.
// - Se o arquivo mudou por fora com o programa aberto (o OneDrive trouxe a biblioteca de outro computador; R17a), a
//   gravação não passa por cima: as duas são juntadas (juntar-de-fora.ts), e o resultado é gravado. O de fora vai antes
//   para as cópias de segurança.

import { guardaDaBiblioteca, type GuardaDaBiblioteca } from "../arquivos/armazenamento";
import type { Trabalho } from "../arquivos/formato";
import { novoIdDeReferencia, type Referencia } from "../documento/modelo";
import { ligarAsObrasDoTrabalhoNovo } from "../trazer/biblioteca";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "./arquivo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, ligarAoAbrir, trazerOsTrabalhos, type Biblioteca, type ObraDaBiblioteca, type TrabalhoParaABiblioteca } from "./biblioteca";
import { trocarObrasNoDocumento } from "./trocar-obras";
import { juntarAsBibliotecas } from "./juntar-de-fora";
import { receberObrasColadas, tirarAsObrasColadas, type ObrasRecebidas } from "./levar-ao-colar";

/**
 * "indisponivel": o arquivo estragado, de um Apud mais novo, ou que não abriu. Com `esperaAMudanca`
 * (R3g-2), o arquivo está em ordem, mas ainda no lugar de antes da R3g-3 e numa versão de antes: o
 * Apud não o converte ali, e ele volta na próxima abertura (não há o que refazer).
 */
export type EstadoDaBiblioteca = { tipo: "pronta"; biblioteca: Biblioteca } | { tipo: "indisponivel"; erro: string; esperaAMudanca?: true };

/** O que a tela diz quando a biblioteca espera a mudança de lugar (R3g-2). */
export const ERRO_DA_BIBLIOTECA_NO_LUGAR_DE_ANTES =
  "a biblioteca ainda está no lugar de antes, porque a mudança para a pasta “Arquivos do Apud” não terminou. O programa tenta de novo na próxima vez que abrir";

export interface LojaDaBiblioteca {
  /** Carrega a biblioteca (uma vez só; as chamadas seguintes devolvem o mesmo). */
  carregar(): Promise<EstadoDaBiblioteca>;
  /** A biblioteca de agora, ou nulo se ela ainda não carregou ou está indisponível. */
  atual(): Biblioteca | null;
  /** Em que pé ela está: nulo antes de carregar; "pronta" ou "indisponivel" (com o motivo) depois. */
  estado(): EstadoDaBiblioteca | null;
  /**
   * Muda a biblioteca na memória agora e grava o arquivo em seguida. Devolve o
   * valor de `f`, ou nulo se a biblioteca não está pronta (nada muda).
   */
  mudar<T>(f: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T }): { valor: T } | null;
  /** Espera as gravações que faltam. */
  gravando(): Promise<void>;
  /**
   * Ao fechar o programa (R0c-4, B-D5): espera as gravações que faltam e, se a última falhou, tenta de novo.
   * Devolve o erro, se a biblioteca continua sem gravar, ou nulo.
   */
  gravarAoSair(): Promise<string | null>;
  /** O erro da última gravação, se ela falhou. */
  erroAoGravar(): string | null;
  /** Grava o que falta e deixa uma cópia do arquivo como está nas cópias de segurança (R15f). Lança o motivo, se não deu. */
  guardarCopia(dia: string): Promise<void>;
  /**
   * Avisa a cada mudança da biblioteca e quando uma gravação falha ou volta a
   * dar certo (para as telas). Devolve como parar de ouvir.
   */
  ouvir(f: (b: Biblioteca) => void): () => void;
  /**
   * Refaz a biblioteca a partir dos trabalhos, quando o arquivo dela está
   * estragado ou é de um Apud mais novo (5e-2): guarda o arquivo de antes com
   * outro nome, começa uma biblioteca nova com as obras dos trabalhos (as
   * ligações que eles já têm valem) e a grava. Devolve onde a cópia ficou. Se
   * a cópia não puder ser guardada, nada muda.
   */
  refazer(trabalhos: readonly TrabalhoParaABiblioteca[], agora?: string): Promise<{ copia: string }>;
}

export function criarLojaDaBiblioteca(guarda: GuardaDaBiblioteca): LojaDaBiblioteca {
  let carregando: Promise<EstadoDaBiblioteca> | null = null;
  let estado: EstadoDaBiblioteca | null = null;
  let fila: Promise<void> = Promise.resolve();
  let agendada = false;
  let erro: string | null = null;
  /** A última biblioteca que era igual aqui e no arquivo (R17a): é a partir dela que se sabe quem mudou o quê. */
  let noArquivo: Biblioteca | null = null;
  /** Como cada obra estava na última vez em que passou por aqui: a que foi apagada não volta de um arquivo atrasado. */
  const vistas = new Map<string, ObraDaBiblioteca>();
  const ficouNoArquivo = (b: Biblioteca) => {
    noArquivo = b;
    for (const o of b.obras) vistas.set(o.codigo, o);
  };
  const ouvintes = new Set<(b: Biblioteca) => void>();
  const avisar = (b: Biblioteca) => {
    for (const o of ouvintes) o(b);
  };

  const gravarOuJuntar = async () => {
    for (let vez = 0; vez < 5 && estado?.tipo === "pronta"; vez++) {
      // O texto é montado na hora de gravar: sempre a biblioteca mais recente.
      const { biblioteca } = estado;
      const deFora = await guarda.salvar(escreverBiblioteca(biblioteca), diaDeHoje());
      if (typeof deFora !== "string") {
        ficouNoArquivo(biblioteca);
        return;
      }
      const lida = lerBiblioteca(deFora);
      if (!lida.ok) {
        // De um programa mais novo, em outro computador: este não a conhece, e gravar por cima perderia o que ela tem.
        if (lida.maisNova) {
          estado = { tipo: "indisponivel", erro: lida.erro };
          avisar(biblioteca);
          throw new Error(lida.erro);
        }
        // Estragada: a daqui está inteira, e a de fora já está nas cópias. Grava na próxima volta.
        continue;
      }
      const juntas = juntarAsBibliotecas(noArquivo, estado.biblioteca, lida.biblioteca, vistas);
      ficouNoArquivo(lida.biblioteca);
      estado = { tipo: "pronta", biblioteca: juntas };
      avisar(juntas);
    }
    if (estado?.tipo === "pronta") throw new Error("a biblioteca está mudando fora do programa sem parar");
  };

  const gravar = () => {
    if (agendada) return;
    agendada = true;
    fila = fila.then(async () => {
      agendada = false;
      if (estado?.tipo !== "pronta") return;
      const antes = erro;
      try {
        await gravarOuJuntar();
        erro = null;
      } catch (e) {
        erro = e instanceof Error ? e.message : String(e);
      }
      // A tela só precisa saber quando o estado da gravação mudou (falhou, ou voltou a dar certo).
      if (erro !== antes && estado?.tipo === "pronta") avisar(estado.biblioteca);
    });
  };

  const loja: LojaDaBiblioteca = {
    carregar() {
      carregando ??= (async (): Promise<EstadoDaBiblioteca> => {
        try {
          const texto = await guarda.ler();
          if (texto === null) return (estado = { tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA });
          const lida = lerBiblioteca(texto);
          if (!lida.ok) return (estado = { tipo: "indisponivel", erro: lida.erro });
          // A conversão (gravar na versão de hoje) nunca acontece no lugar de antes da R3g-3: só depois da mudança.
          if (lida.versaoDoArquivo < VERSAO_DA_BIBLIOTECA && (await guarda.noLugarDeAntes?.())) {
            return (estado = { tipo: "indisponivel", erro: ERRO_DA_BIBLIOTECA_NO_LUGAR_DE_ANTES, esperaAMudanca: true });
          }
          ficouNoArquivo(lida.biblioteca);
          return (estado = { tipo: "pronta", biblioteca: lida.biblioteca });
        } catch (e) {
          return (estado = { tipo: "indisponivel", erro: `não consegui abrir a biblioteca: ${e instanceof Error ? e.message : String(e)}` });
        }
      })();
      // Depois de refazer, quem pergunta de novo recebe o estado de agora, e não o da primeira leitura.
      return carregando.then(() => estado as EstadoDaBiblioteca);
    },
    atual: () => (estado?.tipo === "pronta" ? estado.biblioteca : null),
    estado: () => estado,
    mudar(f) {
      if (estado?.tipo !== "pronta") return null;
      const { biblioteca, valor } = f(estado.biblioteca);
      if (biblioteca !== estado.biblioteca) {
        estado = { tipo: "pronta", biblioteca };
        gravar();
        avisar(biblioteca);
      }
      return { valor };
    },
    gravando: () => fila,
    async gravarAoSair() {
      await fila;
      if (erro !== null) {
        gravar();
        await fila;
      }
      return erro;
    },
    erroAoGravar: () => erro,
    async guardarCopia(dia) {
      await fila;
      await guarda.copiar?.(dia);
    },
    ouvir(f) {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    async refazer(trabalhos, agora = agoraEmTexto()) {
      await loja.carregar();
      if (estado?.tipo !== "indisponivel" || estado.esperaAMudanca) throw new Error("a biblioteca está em ordem: não precisa ser refeita");
      // Primeiro a cópia: se ela falhar, o arquivo de antes continua como está e nada muda.
      const copia = await guarda.guardarEstragada();
      const biblioteca = trazerOsTrabalhos(BIBLIOTECA_VAZIA, trabalhos, agora);
      estado = { tipo: "pronta", biblioteca };
      erro = null;
      gravar();
      avisar(biblioteca);
      return { copia };
    },
  };
  return loja;
}

/** A biblioteca da pessoa (no programa, Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca). */
export const bibliotecaDaPessoa: LojaDaBiblioteca = criarLojaDaBiblioteca(guardaDaBiblioteca);

const agoraEmTexto = () => new Date().toISOString();

/** "2026-12-24", no relógio da pessoa. */
const diaDeHoje = () => {
  const d = new Date();
  return `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * A primeira abertura do Apud com a biblioteca (escolha do Francisco): as obras
 * dos trabalhos que já existem entram nela, uma vez só. Os trabalhos não mudam.
 */
export async function trazerOsTrabalhosUmaVez(loja: LojaDaBiblioteca, trabalhos: ReadonlyArray<{ criadoEm: string; referencias: Trabalho["documento"]["referencias"] }>, agora = agoraEmTexto()): Promise<void> {
  if ((await loja.carregar()).tipo !== "pronta") return;
  loja.mudar((b) => ({
    biblioteca: b.trabalhosLidos ? b : trazerOsTrabalhos(b, trabalhos.map((t) => ({ criadoEm: t.criadoEm, referencias: t.referencias })), agora),
    valor: undefined,
  }));
}

/**
 * Ao abrir um trabalho: as obras dele se ligam à biblioteca (na memória; a
 * ligação vai para o arquivo na próxima gravação do trabalho). Desde a R3g-2,
 * a biblioteca manda: as correções chegam sem pergunta, menos nas obras
 * travadas (ligarAoAbrir). Com a biblioteca indisponível, o trabalho abre como está.
 */
export async function ligarOTrabalhoAoAbrir(loja: LojaDaBiblioteca, t: Trabalho, agora = agoraEmTexto()): Promise<Trabalho> {
  return (await ligarAoAbrirComAsJuntadas(loja, t, agora)).trabalho;
}

/** O trabalho aberto, ligado à biblioteca, e as obras dele que saíram porque foram juntadas a outra que ele também usa (R6j). */
export interface TrabalhoLigado {
  trabalho: Trabalho;
  /** Quantas obras saíram do trabalho por uma juntada (as citações delas passaram para a que ficou). */
  juntadas: number;
}

/**
 * Como `ligarOTrabalhoAoAbrir`, e mais (R6j): as obras juntadas na biblioteca que o trabalho usava as duas viram
 * uma só também nele (as citações passam para a que ficou, trocarObrasNoDocumento). Quem abre guarda uma cópia do
 * arquivo antes da primeira gravação, quando `juntadas` não é zero (a regra do Francisco: nada some sem estar
 * copiado antes). Num trabalho ou numa obra travada, nada é trocado até destravar (ligarAoAbrir).
 */
export async function ligarAoAbrirComAsJuntadas(loja: LojaDaBiblioteca, t: Trabalho, agora = agoraEmTexto()): Promise<TrabalhoLigado> {
  if ((await loja.carregar()).tipo !== "pronta") return { trabalho: t, juntadas: 0 };
  const r = loja.mudar((b) => {
    const l = ligarAoAbrir(b, { criadoEm: t.criadoEm, referencias: t.documento.referencias, travado: !!t.documento.obrasTravadasEm }, agora);
    return { biblioteca: l.biblioteca, valor: l };
  });
  if (!r) return { trabalho: t, juntadas: 0 };
  const { referencias, trocas } = r.valor;
  const juntadas = Object.keys(trocas).length;
  if (referencias === t.documento.referencias && !juntadas) return { trabalho: t, juntadas: 0 };
  const documento = trocarObrasNoDocumento({ ...t.documento, referencias: [...referencias] }, trocas);
  return { trabalho: { ...t, documento }, juntadas };
}

/**
 * O trabalho novo que veio de um arquivo (16c) com as obras das citações ligadas: elas entram na biblioteca (sem
 * repetir as que já estão lá) e o trabalho guarda as cópias ligadas. Com a biblioteca indisponível, o trabalho
 * fica como está (as obras se ligam na primeira vez que ele abrir).
 */
export async function ligarOTrabalhoNovo(loja: LojaDaBiblioteca, t: Trabalho, agora = agoraEmTexto()): Promise<Trabalho> {
  if (!t.documento.referencias.length) return t;
  if ((await loja.carregar()).tipo !== "pronta") return t;
  const ligadas = ligarAsObrasDoTrabalhoNovo(loja, t.documento.referencias, agora);
  return ligadas ? { ...t, documento: { ...t.documento, referencias: ligadas } } : t;
}

/**
 * A obra cadastrada ou mudada no trabalho vai para a biblioteca (mudar num
 * trabalho muda a biblioteca), menos a travada, ou num trabalho travado
 * (`travado`; R3g-2): a mudança fica no trabalho. Devolve a obra com a ligação;
 * com a biblioteca ainda não carregada ou indisponível, a obra como veio (ela
 * se liga na próxima vez que o trabalho abrir, e a mudança sobe então).
 */
export function gravarDoTrabalho(loja: LojaDaBiblioteca, r: Referencia, trabalho: string, doTrabalho: readonly Referencia[], agora = agoraEmTexto(), travado = false): Referencia {
  const feito = loja.mudar((b) => {
    const g = gravarNaBiblioteca(b, r, { trabalho, doTrabalho, agora, travado });
    return { biblioteca: g.biblioteca, valor: g.obra };
  });
  return feito?.valor ?? r;
}

/**
 * Colar levando a obra (R6j, M-17): as obras que a citação colada leva entram no trabalho e, as que faltam, na
 * biblioteca (receberObrasColadas). Com a biblioteca indisponível (ou `semBiblioteca`, na edição de um modelo), entram
 * só no trabalho; elas se ligam na próxima vez que ele abrir.
 */
export function receberDoColar(loja: LojaDaBiblioteca | null, levadas: readonly Referencia[], doTrabalho: readonly Referencia[], trabalho: string, agora = agoraEmTexto()): ObrasRecebidas {
  const opcoes = { trabalho, agora, novoId: (ids: string[]) => novoIdDeReferencia(ids) };
  const feito = loja?.mudar((b) => {
    const r = receberObrasColadas(b, levadas, doTrabalho, opcoes);
    return { biblioteca: r.biblioteca ?? b, valor: r };
  });
  return feito?.valor ?? receberObrasColadas(null, levadas, doTrabalho, opcoes);
}

/** O "Desfazer" do colar: as obras que entraram na biblioteca por ele saem de lá. */
export function desfazerDoColar(loja: LojaDaBiblioteca, criadas: readonly string[]): void {
  if (criadas.length) loja.mudar((b) => ({ biblioteca: tirarAsObrasColadas(b, criadas), valor: null }));
}
