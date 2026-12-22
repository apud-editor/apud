// A atualização do programa (R12c): quando procurar, quando avisar e a ordem do que acontece no "Atualizar".
//
// - Procura alguns segundos depois de abrir e, com o programa aberto, uma vez por dia. Ao falhar, silêncio: a falha só
//   aparece na janela "Sobre", para quem pediu para procurar.
// - Nada é baixado nem instalado sem o clique.
// - Ao atualizar: baixa (a pessoa continua escrevendo), espera a exportação que anda, para a tela, grava tudo e só então
//   instala. Se algo não gravar, não instala: a pessoa vê o motivo e o programa segue aberto.
//
// Tudo o que vem de fora chega por `MeiosDaAtualizacao`, para os testes; as peças de verdade estão em index.ts.

import type { Canal } from "./canal";

/** Quem fala com o programa (o Rust). Na prévia do navegador não há. */
export interface PecaDeAtualizacao {
  /** O número da versão mais nova, ou nulo. Lança se não deu para procurar. */
  procurar(canal: Canal): Promise<string | null>;
  /** Baixa e confere a assinatura. Lança com o motivo. */
  baixar(versao: string, aoAndar: (porcento: number) => void): Promise<void>;
  /** Abre o instalador; no Windows, o programa se encerra aqui. */
  instalar(versao: string): Promise<void>;
}

export interface MeiosDaAtualizacao {
  peca: PecaDeAtualizacao;
  canal(): Canal;
  esperarOQueAnda(): Promise<void>;
  /** Para a tela; devolve como soltar. */
  parar(): () => void;
  impedimento(): string | null;
  gravarTudo(): Promise<string | null>;
  /** O aviso pode aparecer agora (sem outro aviso na tela e fora do modo foco)? */
  podeMostrar(): boolean;
  ouvirPodeMostrar(f: () => void): () => void;
  /** Os três avisos; os dois primeiros devolvem como tirar. */
  avisarQueHa(atualizar: () => void): () => void;
  avisarQueBaixa(): () => void;
  avisarErro(texto: string, tentar?: () => void): void;
}

export type EstadoDaAtualizacao =
  | { tipo: "parado" }
  | { tipo: "procurando" }
  | { tipo: "em-dia" }
  | { tipo: "falhou" }
  | { tipo: "nova"; versao: string }
  | { tipo: "baixando"; versao: string; porcento: number }
  | { tipo: "fechando"; versao: string };

export const DEPOIS_DE_ABRIR_MS = 8_000;
export const UM_DIA_MS = 24 * 60 * 60 * 1000;
/** De quanto em quanto tempo olha se já passou um dia (o relógio do computador para quando ele dorme). */
const OLHAR_MS = 60 * 60 * 1000;

const PARADO: EstadoDaAtualizacao = { tipo: "parado" };
const motivoDe = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface Atualizador {
  estado(): EstadoDaAtualizacao;
  ouvir(f: () => void): () => void;
  /** Procura. Em silêncio (ao abrir e uma vez por dia), só avisa se houver; senão, a resposta fica no estado. */
  procurar(emSilencio?: boolean): Promise<void>;
  /** A janela "Sobre" abriu de novo: a resposta da última procura não vale mais. */
  esquecerAResposta(): void;
  trocouDeCanal(): Promise<void>;
  atualizar(): Promise<void>;
  /** Começa a procurar sozinho. Devolve como parar. */
  ligar(): () => void;
}

export function criarAtualizador(m: MeiosDaAtualizacao): Atualizador {
  let estado = PARADO;
  const ouvintes = new Set<() => void>();
  const mudar = (e: EstadoDaAtualizacao) => {
    estado = e;
    ouvintes.forEach((f) => f());
  };
  const ocupado = () => estado.tipo === "baixando" || estado.tipo === "fechando";

  // O aviso, uma vez por abertura do programa (e de novo se a pessoa trocar de canal).
  let avisou = false;
  let tirarAviso: (() => void) | null = null;
  let pararDeEsperar: (() => void) | null = null;
  const mostrarOAviso = () => {
    if (avisou || pararDeEsperar) return;
    const mostrar = () => {
      if (avisou || estado.tipo !== "nova" || !m.podeMostrar()) return;
      avisou = true;
      pararDeEsperar?.();
      pararDeEsperar = null;
      tirarAviso = m.avisarQueHa(() => void a.atualizar());
    };
    mostrar();
    if (!avisou) pararDeEsperar = m.ouvirPodeMostrar(mostrar);
  };
  const tirarOAviso = () => {
    pararDeEsperar?.();
    pararDeEsperar = null;
    tirarAviso?.();
    tirarAviso = null;
  };

  // Uma procura por vez: a que chega espera a de antes, e a resposta de um canal que não é mais o de agora não vale.
  let fila: Promise<void> = Promise.resolve();
  let ultima = 0;
  const umaProcura = async (emSilencio: boolean) => {
    if (ocupado()) return;
    const canal = m.canal();
    const antes = estado;
    if (!emSilencio) mudar({ tipo: "procurando" });
    let versao: string | null;
    try {
      versao = await m.peca.procurar(canal);
    } catch {
      if (!ocupado() && !emSilencio) mudar(canal === m.canal() ? { tipo: "falhou" } : PARADO);
      return;
    }
    if (ocupado()) return;
    if (canal !== m.canal()) {
      if (!emSilencio) mudar(PARADO);
      return;
    }
    ultima = Date.now();
    if (versao) {
      mudar({ tipo: "nova", versao });
      if (emSilencio) mostrarOAviso();
    } else if (!emSilencio) mudar({ tipo: "em-dia" });
    else if (antes.tipo === "nova") mudar(PARADO);
  };

  const a: Atualizador = {
    estado: () => estado,
    ouvir(f) {
      ouvintes.add(f);
      return () => void ouvintes.delete(f);
    },
    procurar(emSilencio = false) {
      const p = fila.then(() => umaProcura(emSilencio));
      fila = p;
      return p;
    },
    esquecerAResposta() {
      if (estado.tipo === "em-dia" || estado.tipo === "falhou") mudar(PARADO);
    },
    trocouDeCanal() {
      if (ocupado()) return Promise.resolve();
      tirarOAviso();
      avisou = false;
      mudar(PARADO);
      return a.procurar(true);
    },
    async atualizar() {
      if (estado.tipo !== "nova") return;
      const { versao } = estado;
      tirarOAviso();
      avisou = true;
      mudar({ tipo: "baixando", versao, porcento: 0 });
      const tirarOBaixando = m.avisarQueBaixa();
      let soltar: (() => void) | null = null;
      // A versão continua achada: a pessoa resolve o que falta e clica de novo (o que já baixou não baixa outra vez).
      const desistir = (texto: string) => {
        soltar?.();
        tirarOBaixando();
        mudar({ tipo: "nova", versao });
        m.avisarErro(texto, () => void a.atualizar());
      };
      try {
        await m.peca.baixar(versao, (porcento) => estado.tipo === "baixando" && mudar({ tipo: "baixando", versao, porcento }));
      } catch (e) {
        return desistir(`Não consegui baixar a atualização: ${motivoDe(e)}. O programa continua como estava.`);
      }
      await m.esperarOQueAnda();
      mudar({ tipo: "fechando", versao });
      try {
        soltar = m.parar();
        // Um campo que só entrega o que tem ao perder o foco já entregou, e a tela já sabe.
        await new Promise((pronto) => setTimeout(pronto, 50));
        const falta = m.impedimento();
        if (falta) return desistir(`Ainda não atualizei: ${falta}.`);
        const naoGravou = await m.gravarTudo();
        if (naoGravou) return desistir(`Não atualizei, para não perder nada: ${naoGravou}.`);
        await m.peca.instalar(versao);
      } catch (e) {
        return desistir(`Não consegui atualizar: ${motivoDe(e)}. O programa continua como estava.`);
      }
    },
    ligar() {
      const procurarSozinho = () => {
        ultima = Date.now();
        void a.procurar(true);
      };
      const aoAbrir = setTimeout(procurarSozinho, DEPOIS_DE_ABRIR_MS);
      const deHoraEmHora = setInterval(() => {
        if (ultima && Date.now() - ultima >= UM_DIA_MS) procurarSozinho();
      }, OLHAR_MS);
      return () => {
        clearTimeout(aoAbrir);
        clearInterval(deHoraEmHora);
        tirarOAviso();
      };
    },
  };
  return a;
}
