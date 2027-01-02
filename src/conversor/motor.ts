// Conversa com o motor Typst (motor.worker.ts): carrega as fontes uma vez e
// pede a prévia ou o PDF.

import type { NumeroDaFolha, PosicaoDoBloco } from "../telas/acompanhar";
import type { Pedido, Resposta } from "./motor.worker";
import type { PadraoDoPdf } from "./padrao-do-pdf";
import type { ArquivoDoTypst } from "./elementos";
import { AJUDA_DO_CODIGO } from "../codigo/typst";
import { armazenamento } from "../arquivos/armazenamento";

/**
 * As fontes que vêm com o Apud (pasta public/fontes). As de reserva têm as mesmas
 * medidas das fontes do Windows: Liberation Serif (Times New Roman), Liberation
 * Sans (Arial), Carlito (Calibri) e Gelasio (Georgia), todas com licença OFL. A
 * Latin Modern Roman (R22), a letra do LaTeX, e a sem serifa dela (R27o-3) não são
 * reserva de nenhuma: o Windows não as tem, e o PDF sai sempre com estes arquivos
 * (licença GUST). Da Roman vão dois desenhos, o de 10 e o de 12 pontos (letras.ts).
 */
export const FONTES_DO_APUD = [
  "LiberationSerif-Regular.ttf",
  "LiberationSerif-Bold.ttf",
  "LiberationSerif-Italic.ttf",
  "LiberationSerif-BoldItalic.ttf",
  "LiberationSans-Regular.ttf",
  "LiberationSans-Bold.ttf",
  "LiberationSans-Italic.ttf",
  "LiberationSans-BoldItalic.ttf",
  "Carlito-Regular.ttf",
  "Carlito-Bold.ttf",
  "Carlito-Italic.ttf",
  "Carlito-BoldItalic.ttf",
  "Gelasio-Regular.ttf",
  "Gelasio-Bold.ttf",
  "Gelasio-Italic.ttf",
  "Gelasio-BoldItalic.ttf",
  "lmroman10-regular.otf",
  "lmroman10-italic.otf",
  "lmroman10-bold.otf",
  "lmroman10-bolditalic.otf",
  "lmroman12-regular.otf",
  "lmroman12-italic.otf",
  "lmroman12-bold.otf",
  "lmsans10-regular.otf",
  "lmsans10-oblique.otf",
  "lmsans10-bold.otf",
  "lmsans10-boldoblique.otf",
];

/**
 * As letras das equações (R27a-1): a STIX Two Math (licença OFL), a Latin Modern Math e a Latin Modern Mono (licença GUST), esta
 * para o código da fórmula que não se entende. Ficam fora do começo: só o trabalho que tem fórmula as carrega.
 */
export const FONTES_DAS_EQUACOES = ["STIXTwoMath-Regular.otf", "latinmodern-math.otf", "lmmono10-regular.otf"].map((f) => `matematica/${f}`);

/**
 * As letras do código de programação (R27d-1): a Liberation Mono (licença OFL), com as medidas da Courier New, e, para o trabalho em
 * Latin Modern, a letra de largura fixa dela (licença GUST). Também só para o trabalho que tem código.
 */
export const FONTES_DO_CODIGO = [
  ...["LiberationMono-Regular.ttf", "LiberationMono-Bold.ttf", "LiberationMono-Italic.ttf", "LiberationMono-BoldItalic.ttf", "lmmono10-italic.otf", "lmmonolt10-bold.otf"].map((f) => `codigo/${f}`),
  "matematica/lmmono10-regular.otf",
];

/** As letras que não vêm no começo: cada trabalho pede as que usa. */
export interface LetrasAMais {
  equacoes: boolean;
  codigo: boolean;
}

/** As letras a mais que o código do Typst usa: o conversor só escreve estas ajudas no trabalho que tem fórmula, ou código de programação. */
const letrasAMais = (typst: string): LetrasAMais => ({ equacoes: typst.includes("#let apud-formula("), codigo: typst.includes(AJUDA_DO_CODIGO) });
const asDuas = (a: LetrasAMais, b: LetrasAMais): LetrasAMais => ({ equacoes: a.equacoes || b.equacoes, codigo: a.codigo || b.codigo });
const faltaAlguma = (tem: LetrasAMais, quer: LetrasAMais) => (quer.equacoes && !tem.equacoes) || (quer.codigo && !tem.codigo);
const NENHUMA_A_MAIS: LetrasAMais = { equacoes: false, codigo: false };

type Espera = { resolver: (r: Resposta) => void; rejeitar: (erro: Error) => void };

/** O aviso quando o motor para sem dizer por quê. */
const MOTOR_PAROU = "o motor de PDF parou";

/** As fontes que o motor carrega ao começar: as que vêm com o Apud (`reserva`) e as do computador. */
interface FontesDoMotor {
  reserva: Uint8Array[];
  doComputador: { nome: string; dados: Uint8Array }[];
}

/** O que o motor pede de fora: o worker e as fontes (os testes passam os de mentira). */
export interface PecasDoMotor {
  criarWorker: () => Worker;
  /** `aMais`: também as letras de matemática, ou as do código. */
  fontes: (aMais: LetrasAMais) => Promise<FontesDoMotor>;
}

const PECAS_DO_PROGRAMA: PecasDoMotor = {
  criarWorker: () => new Worker(new URL("./motor.worker.ts", import.meta.url), { type: "module" }),
  fontes: async (aMais) => {
    const [reserva, doComputador] = await Promise.all([
      Promise.all(
        [...new Set([...FONTES_DO_APUD, ...(aMais.equacoes ? FONTES_DAS_EQUACOES : []), ...(aMais.codigo ? FONTES_DO_CODIGO : [])])].map(async (nome) => {
          const r = await fetch(`/fontes/${nome}`);
          if (!r.ok) throw new Error(`não encontrei a fonte ${nome}`);
          return new Uint8Array(await r.arrayBuffer());
        }),
      ),
      armazenamento.fontesDoComputador().catch(() => []),
    ]);
    return { reserva, doComputador };
  },
};

export class Motor {
  private worker: Worker | null = null;
  private iniciado: Promise<void> | null = null;
  /** As letras a mais que já estão no motor (ou a caminho), e quando elas chegam. */
  private aMais: LetrasAMais = NENHUMA_A_MAIS;
  private letras: Promise<void> | null = null;
  private aoTrocarAsLetras: Espera | null = null;
  private proximoId = 1;
  private esperando = new Map<number, Espera>();
  /**
   * As imagens que o motor já tem. O caminho leva o código da imagem, que é
   * feito do próprio conteúdo: o mesmo caminho é sempre a mesma imagem.
   */
  private enviadas = new Set<string>();
  /** Fontes que vieram do computador (Times New Roman, Arial), para avisar quando faltar alguma. */
  fontesDoComputador: string[] = [];

  constructor(private readonly pecas: PecasDoMotor = PECAS_DO_PROGRAMA) {}

  private iniciar(aMais: LetrasAMais): Promise<void> {
    if (this.iniciado) return aMais.equacoes || aMais.codigo ? this.levarAsLetras(aMais) : this.iniciado;
    const inicio = (async () => {
      const { reserva, doComputador } = await this.pecas.fontes(aMais);
      this.fontesDoComputador = doComputador.map((f) => f.nome);
      const worker = this.pecas.criarWorker();
      this.worker = worker;
      await new Promise<void>((resolver, rejeitar) => {
        worker.onmessage = (e: MessageEvent<Resposta>) => {
          const r = e.data;
          if (r.tipo === "pronto") return resolver();
          if (r.tipo === "letras") {
            this.aoTrocarAsLetras?.resolver(r);
            this.aoTrocarAsLetras = null;
            return;
          }
          if (r.tipo === "erro" && r.id === null) return rejeitar(new Error(r.mensagem));
          if ("id" in r && r.id !== null) {
            this.esperando.get(r.id)?.resolver(r);
            this.esperando.delete(r.id);
          }
          // O Typst quebrou por dentro (um erro do WebAssembly): o pedido já tem o erro dele; o motor não serve mais.
          if (r.tipo === "erro" && r.quebrou) this.parou(worker, new Error(MOTOR_PAROU));
        };
        // R0c-11 (B-S2): o worker parou, antes ou depois de pronto (falta de memória, por exemplo).
        const parou = (mensagem: string) => {
          const erro = new Error(mensagem || MOTOR_PAROU);
          rejeitar(erro);
          this.parou(worker, erro);
        };
        worker.onerror = (e) => parou(e.message);
        worker.onmessageerror = () => parou(MOTOR_PAROU);
        const pedido: Pedido = { tipo: "iniciar", fontes: [...doComputador.map((f) => f.dados), ...reserva] };
        worker.postMessage(pedido);
      });
    })();
    this.iniciado = inicio;
    this.aMais = aMais;
    this.letras = inicio;
    // Se falhar, deixa tentar de novo na próxima vez.
    inicio.catch(() => {
      this.iniciado = null;
      this.letras = null;
      this.aMais = NENHUMA_A_MAIS;
    });
    return inicio;
  }

  /** O motor já andava sem as letras das equações ou do código, e o trabalho ganhou o primeiro: as letras vão todas de novo, com elas. */
  private levarAsLetras(quer: LetrasAMais): Promise<void> {
    const inicio = this.iniciado!;
    const antes = this.letras!;
    if (!faltaAlguma(this.aMais, quer)) return antes;
    const todas = asDuas(this.aMais, quer);
    // Uma troca por vez: a seguinte espera a de antes, e leva também as dela.
    const levar = (async () => {
      await inicio;
      await antes.catch(() => undefined);
      const { reserva, doComputador } = await this.pecas.fontes(todas);
      const worker = this.worker;
      if (!worker) throw new Error(MOTOR_PAROU);
      const r = await new Promise<Resposta>((resolver, rejeitar) => {
        this.aoTrocarAsLetras = { resolver, rejeitar };
        const pedido: Pedido = { tipo: "letras", fontes: [...doComputador.map((f) => f.dados), ...reserva] };
        worker.postMessage(pedido);
      });
      if (r.tipo === "letras" && r.erro) throw new Error(r.erro);
    })();
    this.aMais = todas;
    this.letras = levar;
    levar.catch(() => {
      if (this.letras !== levar) return;
      // Não chegaram: o próximo que precisar pede tudo de novo.
      this.aMais = NENHUMA_A_MAIS;
      this.letras = this.iniciado;
    });
    return levar;
  }

  /**
   * O worker parou (R0c-11, B-S2): os pedidos que esperavam terminam com o erro (a Prévia e a exportação avisam,
   * e a abelha para), e o pedido seguinte começa um motor novo, que recebe as imagens de novo.
   */
  private parou(worker: Worker, erro: Error) {
    if (this.worker !== worker) return;
    worker.terminate();
    this.worker = null;
    this.iniciado = null;
    this.letras = null;
    this.aMais = NENHUMA_A_MAIS;
    this.enviadas.clear();
    this.aoTrocarAsLetras?.rejeitar(erro);
    this.aoTrocarAsLetras = null;
    const esperando = [...this.esperando.values()];
    this.esperando.clear();
    for (const e of esperando) e.rejeitar(erro);
  }

  private async pedir(tipo: "previa" | "pdf", typst: string, arquivos: ArquivoDoTypst[], padrao?: PadraoDoPdf): Promise<Resposta> {
    await this.iniciar(letrasAMais(typst));
    const id = this.proximoId++;
    const novos = arquivos.filter((a) => !this.enviadas.has(a.caminho));
    novos.forEach((a) => this.enviadas.add(a.caminho));
    return new Promise((resolver, rejeitar) => {
      this.esperando.set(id, { resolver, rejeitar });
      const pedido: Pedido = tipo === "pdf" ? { tipo, id, typst, arquivos: novos, padrao } : { tipo, id, typst, arquivos: novos };
      this.worker!.postMessage(pedido);
    });
  }

  /**
   * As páginas, como imagem SVG, para a prévia, e onde cada bloco ficou (se o
   * texto veio com as marcas da prévia). As imagens das figuras vão em arquivos.
   */
  async previa(typst: string, arquivos: ArquivoDoTypst[] = []): Promise<{ svg: string; posicoes: PosicaoDoBloco[]; numeros: NumeroDaFolha[]; largas: number[] }> {
    const r = await this.pedir("previa", typst, arquivos);
    if (r.tipo === "erro") throw new Error(r.mensagem);
    if (r.tipo !== "previa") throw new Error("resposta inesperada do motor");
    return { svg: tirarEstilos(r.svg), posicoes: r.posicoes, numeros: r.numeros ?? [], largas: r.largas ?? [] };
  }

  /** O PDF; com `padrao`, no padrão pedido (o PDF/A, 6e). Sem ele, o PDF comum. */
  async pdf(typst: string, arquivos: ArquivoDoTypst[] = [], padrao?: PadraoDoPdf): Promise<Uint8Array> {
    return (await this.pdfComAvisos(typst, arquivos, padrao)).pdf;
  }

  /** O PDF e as equações que saíram menores, para caber na linha (R27a-1): o lugar de cada uma no texto. */
  async pdfComAvisos(typst: string, arquivos: ArquivoDoTypst[] = [], padrao?: PadraoDoPdf): Promise<{ pdf: Uint8Array; largas: number[] }> {
    const r = await this.pedir("pdf", typst, arquivos, padrao);
    if (r.tipo === "erro") throw new Error(r.mensagem);
    if (r.tipo !== "pdf") throw new Error("resposta inesperada do motor");
    return { pdf: r.pdf, largas: r.largas ?? [] };
  }
}

export const motor = new Motor();

/**
 * O Typst manda um bloco de estilo (<style>) dentro de cada SVG. Cada vez que
 * um <style> entra na tela, o navegador refaz o estilo da janela inteira
 * (o editor também), e isso trava tudo por quase um segundo num trabalho
 * grande. As mesmas regras ficam fixas em src/estilo/exportacao-e-previa.css (".previa-paginas"), então
 * o bloco é tirado aqui.
 */
export function tirarEstilos(svg: string): string {
  return svg.replace(/<style[\s\S]*?<\/style>/g, "");
}
