// O Ctrl+Z e o Ctrl+Y da Abertura (correção de 02/12/2026, pedido do
// Francisco: "Ctrl+Z / Ctrl+Y não funcionam nos elementos da abertura").
//
// Antes, a Abertura só desfazia a arrumação das peças da capa e da folha de
// rosto. O que a pessoa escrevia numa peça (o título, o autor, a cidade) ou
// num campo (as palavras-chave, o título do resumo) não voltava, porque esses
// campos abrem, gravam e fecham, e depois de fechados o desfazer do campo não
// existe mais.
//
// Agora há um histórico só para a Abertura inteira: cada mudança guarda como
// a Abertura e os dados do trabalho estavam antes (os dados entram porque o
// título, os autores e a cidade da capa são dados do trabalho). Uma rajada de
// digitação no mesmo campo conta como um passo só, como no Word. Dentro de um
// campo aberto, o Ctrl+Z continua sendo o do próprio campo.

import type { Abertura, DadosDoTrabalho } from "../documento/modelo";

export interface EstadoDaAbertura {
  abertura: Abertura;
  dados: DadosDoTrabalho;
}

/** Quanto tempo de pausa separa duas rajadas de digitação no mesmo campo (ms). */
export const PAUSA_ENTRE_PASSOS = 1000;

export class HistoricoDaAbertura {
  private feitos: EstadoDaAbertura[] = [];
  private desfeitos: EstadoDaAbertura[] = [];
  private ultimo: { grupo: string; quando: number } | null = null;

  constructor(
    private readonly limite = 100,
    private readonly agora: () => number = () => Date.now(),
  ) {}

  /**
   * Guarda como a Abertura estava antes de uma mudança. Com `grupo` (o campo
   * em que a pessoa digita), as mudanças seguidas do mesmo grupo, sem uma pausa
   * de PAUSA_ENTRE_PASSOS, ficam num passo só.
   */
  guardar(antes: EstadoDaAbertura, grupo?: string): void {
    const quando = this.agora();
    const continua = grupo !== undefined && this.ultimo?.grupo === grupo && quando - this.ultimo.quando < PAUSA_ENTRE_PASSOS;
    this.ultimo = grupo !== undefined ? { grupo, quando } : null;
    this.desfeitos = [];
    if (continua) return;
    this.feitos.push(antes);
    if (this.feitos.length > this.limite) this.feitos.shift();
  }

  get podeDesfazer() {
    return this.feitos.length > 0;
  }
  get podeRefazer() {
    return this.desfeitos.length > 0;
  }

  /** Como a Abertura estava antes da última mudança, ou null se não há o que desfazer. */
  desfazer(atual: EstadoDaAbertura): EstadoDaAbertura | null {
    return this.andar(atual, this.feitos, this.desfeitos);
  }

  refazer(atual: EstadoDaAbertura): EstadoDaAbertura | null {
    return this.andar(atual, this.desfeitos, this.feitos);
  }

  private andar(atual: EstadoDaAbertura, de: EstadoDaAbertura[], para: EstadoDaAbertura[]): EstadoDaAbertura | null {
    const passo = de.pop();
    if (!passo) return null;
    para.push(atual);
    // Depois de desfazer ou refazer, a próxima digitação começa um passo novo.
    this.ultimo = null;
    return passo;
  }
}

/** O Ctrl+Z ou o Ctrl+Y de um aperto de tecla, ou nada. Ctrl+Shift+Z também refaz. */
export function teclaDoHistorico(ev: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): "desfazer" | "refazer" | null {
  if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return null;
  const k = ev.key.toLowerCase();
  if (k === "z") return ev.shiftKey ? "refazer" : "desfazer";
  if (k === "y") return "refazer";
  return null;
}
