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
  private proxima = 1;
  /** As levas que estão indo para a Lixeira agora: quem fecha o programa espera por elas (R12c). */
  private indo = new Set<Promise<{ arquivo: string; erro: string }[]>>();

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

  /** Esconde os trabalhos e devolve o número da leva: `desfazer` ou `mandar` decidem o fim dela. */
  esconder(arquivos: string[]): number {
    const leva = this.proxima++;
    const novos = arquivos.filter((a) => !this.esperando.has(a));
    for (const a of novos) this.esperando.add(a);
    this.levas.set(leva, novos);
    this.mudou();
    return leva;
  }

  /** "Desfazer": os trabalhos voltam para a lista, e nada foi feito no disco. */
  desfazer(leva: number) {
    const arquivos = this.levas.get(leva);
    if (!arquivos) return;
    this.levas.delete(leva);
    for (const a of arquivos) this.esperando.delete(a);
    this.mudou();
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
    const arquivos = this.levas.get(leva);
    if (!arquivos) return [];
    this.levas.delete(leva);
    const falhas: { arquivo: string; erro: string }[] = [];
    for (const a of arquivos) {
      try {
        await this.apagar(a);
        // A prévia é só uma lembrança: se não sair, nada mais acontece (ela fica, como antes).
        await this.apagarPrevia(a).catch(() => {});
      } catch (e) {
        falhas.push({ arquivo: a, erro: e instanceof Error ? e.message : String(e) });
      }
      this.esperando.delete(a);
    }
    this.mudou();
    return falhas;
  }

  /** O Apud vai fechar: tudo o que espera vai para a Lixeira agora, e o que já estava indo termina. Devolve os que não foram. */
  async mandarTudo(): Promise<{ arquivo: string; erro: string }[]> {
    const jaIam = [...this.indo];
    const falhas = (await Promise.all(jaIam)).flat();
    for (const leva of [...this.levas.keys()]) falhas.push(...(await this.mandar(leva)));
    return falhas;
  }
}

/** Uma só enquanto o Apud está aberto: o aviso fica na tela mesmo que a pessoa abra outro trabalho. */
export const apagarDepois = new ApagarDepois();
