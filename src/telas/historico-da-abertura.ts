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
//
// R17b: dos dados, o passo guarda só o que ele mudou. O que a pessoa mudou nos dados por outro lugar (as Configurações)
// não é da Abertura, e o Ctrl+Z daqui não o desfaz.

import type { Abertura, DadosDoTrabalho } from "../documento/modelo";

export interface EstadoDaAbertura {
  abertura: Abertura;
  dados: DadosDoTrabalho;
}

/** Um passo: a Abertura como estava e, dos dados, só os que ele mudou (como estavam). */
interface Passo {
  abertura: Abertura;
  dados: Partial<DadosDoTrabalho>;
}

const TITULO_E_FORMA: (keyof DadosDoTrabalho)[][] = [
  ["titulo", "formaDoTitulo"],
  ["subtitulo", "formaDoSubtitulo"],
];

const chaves = (d: object) => Object.keys(d) as (keyof DadosDoTrabalho)[];

/** Os valores destas chaves (a que falta vai como undefined, para voltar a faltar). */
const valoresDe = (d: DadosDoTrabalho, quais: (keyof DadosDoTrabalho)[]) => Object.fromEntries(quais.map((k) => [k, d[k]])) as Partial<DadosDoTrabalho>;

/** Os dados com estes valores no lugar (o mesmo objeto, se não há nenhum). */
function comEstes(dados: DadosDoTrabalho, valores: Partial<DadosDoTrabalho>): DadosDoTrabalho {
  if (!chaves(valores).length) return dados;
  return Object.fromEntries(Object.entries({ ...dados, ...valores }).filter(([, v]) => v !== undefined)) as unknown as DadosDoTrabalho;
}

/** Quanto tempo de pausa separa duas rajadas de digitação no mesmo campo (ms). */
export const PAUSA_ENTRE_PASSOS = 1000;

export class HistoricoDaAbertura {
  private feitos: Passo[] = [];
  private desfeitos: Passo[] = [];
  private ultimo: { grupo: string; quando: number } | null = null;

  constructor(
    private readonly limite = 100,
    private readonly agora: () => number = () => Date.now(),
  ) {}

  /**
   * Guarda como a Abertura estava antes de uma mudança. Com `grupo` (o campo
   * em que a pessoa digita), as mudanças seguidas do mesmo grupo, sem uma pausa
   * de PAUSA_ENTRE_PASSOS, ficam num passo só. `depois`: os dados novos, quando a mudança é neles.
   */
  guardar(antes: EstadoDaAbertura, grupo?: string, depois?: DadosDoTrabalho): void {
    const quando = this.agora();
    const continua = grupo !== undefined && this.ultimo?.grupo === grupo && quando - this.ultimo.quando < PAUSA_ENTRE_PASSOS;
    this.ultimo = grupo !== undefined ? { grupo, quando } : null;
    this.desfeitos = [];
    const outros = depois ? [...new Set([...chaves(antes.dados), ...chaves(depois)])].filter((k) => antes.dados[k] !== depois[k]) : [];
    // R27e-3: um título e a aparência dele andam juntos.
    const mudaram = [...new Set(outros.flatMap((k) => TITULO_E_FORMA.find((par) => par.includes(k)) ?? [k]))];
    const dados = valoresDe(antes.dados, mudaram);
    const passo = this.feitos.at(-1);
    if (continua && passo) {
      // O que já estava no passo é de antes da rajada, e vale.
      passo.dados = { ...dados, ...passo.dados };
      return;
    }
    this.feitos.push({ abertura: antes.abertura, dados });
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

  /** Os atalhos das fórmulas mudaram (R27e-1): os estados guardados falam deles pelo nome de agora, para o desfazer não trazer o velho. */
  mapear(fazer: <T>(v: T) => T) {
    for (const p of [...this.feitos, ...this.desfeitos]) {
      p.abertura = fazer(p.abertura);
      p.dados = fazer(p.dados);
    }
  }

  private andar(atual: EstadoDaAbertura, de: Passo[], para: Passo[]): EstadoDaAbertura | null {
    const passo = de.pop();
    if (!passo) return null;
    para.push({ abertura: atual.abertura, dados: valoresDe(atual.dados, chaves(passo.dados)) });
    // Depois de desfazer ou refazer, a próxima digitação começa um passo novo.
    this.ultimo = null;
    return { abertura: passo.abertura, dados: comEstes(atual.dados, passo.dados) };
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
