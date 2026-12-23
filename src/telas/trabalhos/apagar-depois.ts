// Apagar um trabalho, com "Desfazer" (R3e, M-68; pendência 4 do grupo "Etapa 6").
//
// O Apud manda o trabalho para a Lixeira do Windows, de onde ele volta. Tirar um arquivo da Lixeira pelo programa
// (para o "Desfazer") depende de achar o arquivo certo lá pelo nome e pela hora, e não dá para conferir daqui no
// Windows; por isso, o caminho seguro que a R6f escolheu: **o trabalho espera o aviso sair antes de ir para a Lixeira.**
// Enquanto o aviso com "Desfazer" está na tela (8 s, ou mais com o mouse em cima), o arquivo continua na pasta, só
// escondido da lista; "Desfazer" o devolve à lista sem tocar no disco. Quando o aviso sai (os 8 s, o ✕ ou outro aviso no
// lugar), o trabalho vai para a Lixeira. Se o Apud for fechado antes, ele vai na hora (src/telas/sair.ts).
//
// Nada aqui apaga um arquivo de vez: o fim de tudo é a Lixeira (armazenamento.apagar). A prévia da primeira página (a
// miniatura em "Arquivos do Apud\Prévias") sai junto quando o trabalho vai para a Lixeira (R9a, W10): enquanto o "Desfazer"
// está na tela ela fica, e o "Desfazer" a devolve com o trabalho. Se ele voltar da Lixeira pelo Windows, a tela a faz de novo.

import { armazenamento, guardaDaTelaTrabalhos, type Armazenamento, type GuardaDaTelaTrabalhos } from "../../arquivos/armazenamento";

type Ouvinte = () => void;

export class ApagarDepois {
  /** Os trabalhos que esperam a vez de ir para a Lixeira (escondidos da lista). */
  private esperando = new Set<string>();
  private ouvintes = new Set<Ouvinte>();
  /** Cada leva (um apagar, de um ou de vários) e o que ainda falta mandar. */
  private levas = new Map<number, string[]>();
  /** O que cada leva faz com um trabalho que a Lixeira não aceitou, antes de ele voltar para a lista (R14d). */
  private aoFicar = new Map<number, (arquivo: string) => Promise<void>>();
  /** Como tirar da tela o aviso com "Desfazer" de cada leva (R14d). */
  private avisos = new Map<number, () => void>();
  private proxima = 1;
  /** As levas que estão indo para a Lixeira agora: quem fecha o programa espera por elas (R12c). */
  private indo = new Set<Promise<{ arquivo: string; erro: string }[]>>();
  private segurando = new Set<Promise<void>>();

  constructor(
    private readonly apagar: Pick<Armazenamento, "apagar">["apagar"] = (a) => armazenamento.apagar(a),
    private readonly apagarPrevia: GuardaDaTelaTrabalhos["apagarPrevia"] = (a) => guardaDaTelaTrabalhos.apagarPrevia(a),
  ) {}

  /** Os trabalhos escondidos agora. */
  escondidos(): ReadonlySet<string> {
    return this.esperando;
  }

  ouvir(o: Ouvinte): () => void {
    this.ouvintes.add(o);
    return () => this.ouvintes.delete(o);
  }

  private mudou() {
    for (const o of this.ouvintes) o();
  }

  /**
   * Esconde os trabalhos e devolve o número da leva: `desfazer` ou `mandar` decidem o fim dela. `aoFicar`: o que fazer com o
   * que a Lixeira não aceitar, antes de ele voltar para a lista.
   */
  esconder(arquivos: string[], aoFicar?: (arquivo: string) => Promise<void>): number {
    const leva = this.proxima++;
    const novos = arquivos.filter((a) => !this.esperando.has(a));
    for (const a of novos) this.esperando.add(a);
    this.levas.set(leva, novos);
    if (aoFicar) this.aoFicar.set(leva, aoFicar);
    this.mudou();
    return leva;
  }

  /** O aviso com "Desfazer" desta leva, para `mandarJa` o tirar. */
  comAviso(leva: number, tirar: () => void) {
    if (this.levas.has(leva)) this.avisos.set(leva, tirar);
  }

  /** Tira a leva da espera, com o que se guardava dela. */
  private pegar(leva: number) {
    const arquivos = this.levas.get(leva);
    const aoFicar = this.aoFicar.get(leva);
    this.levas.delete(leva);
    this.aoFicar.delete(leva);
    this.avisos.delete(leva);
    return { arquivos, aoFicar };
  }

  /** "Desfazer": os trabalhos voltam para a lista, e nada foi feito no disco. Falso se a leva já foi (ou está indo). */
  desfazer(leva: number): boolean {
    const { arquivos } = this.pegar(leva);
    if (!arquivos) return false;
    for (const a of arquivos) this.esperando.delete(a);
    this.mudou();
    return true;
  }

  /**
   * O lugar de um trabalho escondido é preciso agora (R14d: outro vai ter o nome dele): a leva dele vai para a Lixeira na hora,
   * como quando outro aviso toma o lugar do dele, e o "Desfazer" sai da tela. Espera também a que já estava indo.
   */
  async mandarJa(arquivo: string): Promise<{ arquivo: string; erro: string }[]> {
    for (const [leva, arquivos] of this.levas) {
      if (!arquivos.includes(arquivo)) continue;
      this.avisos.get(leva)?.();
      return this.mandar(leva);
    }
    await Promise.all([...this.indo]);
    return [];
  }

  /** Algo que quem fecha o programa precisa esperar, antes de mandar o que falta: uma troca de nome (R14d). */
  segurar(p: Promise<unknown>) {
    const espera = p.then(
      () => undefined,
      () => undefined,
    );
    this.segurando.add(espera);
    void espera.then(() => this.segurando.delete(espera));
  }

  /**
   * O aviso saiu: os trabalhos da leva vão para a Lixeira, um por um. Devolve os que não foram (com o motivo): esses
   * voltam para a lista.
   */
  mandar(leva: number): Promise<{ arquivo: string; erro: string }[]> {
    const ida = this.mandarUmaLeva(leva);
    this.indo.add(ida);
    void ida.finally(() => this.indo.delete(ida));
    return ida;
  }

  private async mandarUmaLeva(leva: number): Promise<{ arquivo: string; erro: string }[]> {
    const { arquivos, aoFicar } = this.pegar(leva);
    if (!arquivos) return [];
    const falhas: { arquivo: string; erro: string }[] = [];
    for (const a of arquivos) {
      try {
        await this.apagar(a);
        // A prévia é só uma lembrança: se não sair, nada mais acontece (ela fica, como antes).
        await this.apagarPrevia(a).catch(() => {});
      } catch (e) {
        falhas.push({ arquivo: a, erro: e instanceof Error ? e.message : String(e) });
        await aoFicar?.(a).catch(() => {});
      }
      this.esperando.delete(a);
    }
    this.mudou();
    return falhas;
  }

  /** O Apud vai fechar: tudo o que espera vai para a Lixeira agora, e o que já estava indo termina. Devolve os que não foram. */
  async mandarTudo(): Promise<{ arquivo: string; erro: string }[]> {
    while (this.segurando.size) await Promise.all([...this.segurando]);
    const jaIam = [...this.indo];
    const falhas = (await Promise.all(jaIam)).flat();
    for (const leva of [...this.levas.keys()]) falhas.push(...(await this.mandar(leva)));
    return falhas;
  }
}

/** Uma só enquanto o Apud está aberto: o aviso fica na tela mesmo que a pessoa abra outro trabalho. */
export const apagarDepois = new ApagarDepois();
