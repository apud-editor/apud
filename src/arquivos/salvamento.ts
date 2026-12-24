// Salvamento automático do trabalho aberto.
//
// - Depois de cada mudança, espera uma pausa curta na digitação e salva.
// - Só uma gravação por vez, sempre do texto mais recente: o texto é lido na
//   hora de gravar, não quando a mudança aconteceu.
// - Se a gravação falhar, avisa e tenta de novo; nada é descartado. A situação diz quantas falharam seguidas (R8b):
//   a tela mostra o aviso que não some sozinho a partir da terceira (aviso-de-nao-salvar.ts).
// - salvarAgora() grava na hora (ao fechar o programa ou voltar ao painel), até não sobrar mudança:
//   uma tecla digitada durante essa gravação também vai (R0c-1, B-S5).
// - Quem monta o texto o lê de volta antes (escreverConferido; R0c-1, A-M3). Se não abriria, nada é gravado:
//   o arquivo anterior fica, o texto continua na tela e a situação vira um erro que diz por quê.

import type { Armazenamento } from "./armazenamento";
import { TextoQueNaoAbre } from "./formato";

export type SituacaoDoSalvamento =
  | { tipo: "salvo"; quando: Date | null }
  | { tipo: "pendente" }
  | { tipo: "salvando" }
  /**
   * `naoAbriria`: o texto montado não abriria de novo, e o arquivo de antes ficou (R0c-1). `falhasSeguidas`: quantas
   * gravações seguidas falharam, contando esta (R8b): a terceira mostra o aviso que não some sozinho.
   */
  | { tipo: "erro"; mensagem: string; naoAbriria?: true; falhasSeguidas: number };


export interface OpcoesDoSalvamento {
  armazenamento: Armazenamento;
  arquivo: string;
  /**
   * Monta o texto do arquivo no momento da gravação. Se o texto montado não abriria de novo, lança
   * `TextoQueNaoAbre` (escreverConferido): nada é gravado (R0c-1).
   */
  conteudo: () => string;
  /** O arquivo tinha mudado por fora (R17a): o daqui foi gravado, e o de fora está em `copia`. */
  aoGuardarODeFora?: (copia: string) => void;
  /** Espera depois da última mudança, em milissegundos. */
  espera?: number;
  /** Espera para tentar de novo depois de um erro. */
  esperaAposErro?: number;
}

export class SalvamentoAutomatico {
  private arquivoAtual: string;
  private sujo = false;
  private relogio: ReturnType<typeof setTimeout> | undefined;
  /** A fila: cada operação começa quando a anterior termina. */
  private fila: Promise<unknown> = Promise.resolve();
  private ouvintes = new Set<(s: SituacaoDoSalvamento) => void>();
  /** As gravações seguidas que falharam (R8b): volta a zero quando uma dá certo. */
  private falhas = 0;
  /** A tela do trabalho saiu (R17a): o que chegar depois não é mais dele, e nada volta a gravar sozinho. */
  private encerrado = false;
  situacao: SituacaoDoSalvamento = { tipo: "salvo", quando: null };

  constructor(private o: OpcoesDoSalvamento) {
    this.arquivoAtual = o.arquivo;
  }

  get arquivo(): string {
    return this.arquivoAtual;
  }

  get temMudancasNaoSalvas(): boolean {
    return this.sujo;
  }

  ouvir(f: (s: SituacaoDoSalvamento) => void): () => void {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  }

  private mudar(s: SituacaoDoSalvamento) {
    this.situacao = s;
    this.ouvintes.forEach((f) => f(s));
  }

  /** Avisa que o texto mudou. */
  houveMudanca() {
    if (this.encerrado) return;
    this.sujo = true;
    if (this.situacao.tipo !== "erro") this.mudar({ tipo: "pendente" });
    this.agendar(this.o.espera ?? 800);
  }

  private agendar(ms: number) {
    clearTimeout(this.relogio);
    if (this.encerrado) return;
    // A gravação da pausa grava uma vez: uma mudança durante ela agenda outra pausa (a digitação continua).
    this.relogio = setTimeout(() => void this.enfileirar(() => this.gravar()).catch(() => {}), ms);
  }

  /**
   * Grava agora, se houver algo para gravar, e de novo enquanto houver: uma mudança feita durante a gravação
   * (a última tecla antes de voltar ao Painel) não fica esperando um relógio que a tela vai parar. Rejeita se a
   * gravação falhar.
   */
  salvarAgora(): Promise<void> {
    clearTimeout(this.relogio);
    return this.enfileirar(async () => {
      do await this.gravar();
      while (this.sujo);
      clearTimeout(this.relogio);
    });
  }

  /**
   * Troca o nome do arquivo, na mesma fila das gravações. Devolve o nome novo. `gravarAntes` falso só ao desfazer uma troca
   * que falhou (R14d): o que não gravou continua por gravar, e não segura a volta do nome.
   */
  renomear(nome: string, gravarAntes = true): Promise<string> {
    return this.enfileirar(async () => {
      if (gravarAntes) await this.gravar();
      this.arquivoAtual = await this.o.armazenamento.renomear(this.arquivoAtual, nome);
      return this.arquivoAtual;
    });
  }

  /**
   * O texto do arquivo como seria gravado agora (R8b): o "Salvar uma cópia em…" do aviso grava este texto, um .apud
   * completo, em outro lugar. Lança `TextoQueNaoAbre` se o texto montado não abriria de novo.
   */
  montar(): string {
    return this.o.conteudo();
  }

  /** A tela do trabalho está de pé (no desenvolvimento, o React a monta duas vezes). */
  comecar() {
    this.encerrado = false;
  }

  /**
   * Para de salvar (ao fechar o trabalho). Não descarta nada: chame salvarAgora antes. Depois disto, uma mudança que chegue
   * (o "Desfazer" de um aviso, uma leitura demorada) não grava mais: o texto que ela tem é velho, e o arquivo pode já ser
   * outro (R17a).
   */
  encerrar() {
    this.encerrado = true;
    clearTimeout(this.relogio);
    this.ouvintes.clear();
  }

  private enfileirar<T>(f: () => Promise<T>): Promise<T> {
    const p = this.fila.then(f, f);
    this.fila = p.catch(() => {});
    return p;
  }

  private async gravar(): Promise<void> {
    if (!this.sujo) return;
    // Marca como limpo ANTES de ler o texto: uma mudança durante a gravação
    // volta a sujar e agenda outra gravação.
    this.sujo = false;
    this.mudar({ tipo: "salvando" });
    try {
      const deFora = await this.o.armazenamento.salvar(this.arquivoAtual, this.o.conteudo());
      if (deFora) this.o.aoGuardarODeFora?.(deFora);
    } catch (e) {
      this.sujo = true;
      this.falhas++;
      const mensagem = e instanceof Error ? e.message : String(e);
      this.mudar({ tipo: "erro", mensagem, ...(e instanceof TextoQueNaoAbre ? { naoAbriria: true as const } : {}), falhasSeguidas: this.falhas });
      this.agendar(this.o.esperaAposErro ?? 5000);
      throw e;
    }
    this.falhas = 0;
    this.mudar(this.sujo ? { tipo: "pendente" } : { tipo: "salvo", quando: new Date() });
  }
}

/**
 * O armazenamento de um trabalho que o Apud converteu ao abrir, de um arquivo de uma versão antiga (R0c-4, B-M4):
 * antes da primeira gravação por cima, guarda uma cópia do arquivo como ele estava (`guardarCopia`), para que um
 * erro numa conversão nunca fique sem volta. Se a cópia não puder ser guardada, nada é gravado: o arquivo de
 * antes fica, o salvamento mostra o erro e tenta de novo, como em qualquer gravação que falha.
 */
export function comCopiaAntesDeGravar(armazenamento: Armazenamento, versao: number): Armazenamento {
  let guardada = false;
  return Object.assign(Object.create(armazenamento) as Armazenamento, {
    salvar: async (arquivo: string, conteudo: string) => {
      if (!guardada) {
        try {
          await armazenamento.guardarCopia(arquivo, versao);
        } catch (e) {
          throw new Error(`não consegui guardar uma cópia do arquivo de antes (${e instanceof Error ? e.message : String(e)}), e só gravo por cima dele depois de guardá-la`);
        }
        guardada = true;
      }
      return armazenamento.salvar(arquivo, conteudo);
    },
  });
}
