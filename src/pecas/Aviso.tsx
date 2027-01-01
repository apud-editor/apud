import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { Botao, BotaoDeIcone } from "./Botao";

/** O aviso some sozinho depois de 8 s (um erro só some pelo ✕; o de que um trabalho não abriu, também quando um abre). */
export const TEMPO_DO_AVISO_MS = 8000;

export type AcaoDoAviso = { rotulo: string; aoClicar: () => void };

export type DadosDoAviso = {
  texto: string;
  /** No máximo duas ações. A principal é a primeira. */
  acoes?: AcaoDoAviso[];
  /** Um erro só some pelo ✕ (ou por quem o mostrou). */
  erro?: boolean;
  /** O aviso fica até a pessoa agir (o ✕ ou uma ação) ou quem o mostrou o tirar, por exemplo ao voltar a escrever. Como o
   *  erro, não some em 8 s, mas é um aviso comum: um aviso novo toma o lugar dele (R8g, o aviso de depois de exportar). */
  fica?: boolean;
  /** Algo está andando ("Baixando a versão nova", R12c): o aviso fica, com o carregando pequeno antes do texto, até quem o
   *  mostrou o tirar. O texto vem sem as reticências, como nas outras esperas. */
  espera?: boolean;
  /** Chamado quando o aviso sai da tela (o ✕, os 8 s, uma ação ou um aviso novo no lugar), mas não quando quem o mostrou
   *  o tira. Quem guarda o que o aviso diz (a tela do trabalho, R6a) fica sabendo que ele saiu. */
  aoSumir?: () => void;
  /** As ações deste aviso não dependem do trabalho aberto: ele continua na tela quando a pessoa sai do trabalho (R17a). Os
   *  outros avisos com ações mostrados por um trabalho saem com ele (`tirarOsAvisosDesde`). */
  ficaAoSair?: true;
  /** As ações mexem nestes arquivos direto no disco: abrir um deles tira o aviso (R17a), porque o trabalho aberto gravaria por
   *  cima do que elas fizessem. */
  ateAbrir?: readonly string[];
  /** Diz que um trabalho não abriu (`avisarQueNaoAbriu`): sai quando um trabalho abre (R27n). */
  naoAbriu?: true;
};

type Props = DadosDoAviso & {
  aoFechar: () => void;
  /** Só para a galeria: o cartão fica parado onde o CSS o põe (no palco), sem sumir sozinho. */
  emPalco?: boolean;
};

// W40: onde o aviso está na tela, para o texto não deixar a linha do cursor embaixo dele (src/editor/longe-do-aviso.ts).
export type LugarDoAviso = { top: number; bottom: number; left: number; right: number };
let lugarAgora: LugarDoAviso | null = null;
const ouvintesDoLugar = new Set<(l: LugarDoAviso | null) => void>();
const mudarOLugar = (l: LugarDoAviso | null) => {
  lugarAgora = l;
  ouvintesDoLugar.forEach((o) => o(l));
};
/** O lugar do aviso que está à mostra (null sem aviso). */
export const lugarDoAviso = () => lugarAgora;
/** Avisa quando um aviso aparece, muda de tamanho ou sai. Devolve a função que para de ouvir. */
export function ouvirOLugarDoAviso(ouvir: (l: LugarDoAviso | null) => void): () => void {
  ouvintesDoLugar.add(ouvir);
  return () => void ouvintesDoLugar.delete(ouvir);
}

/** O cartão do aviso, no canto de baixo à direita: o texto, até duas ações e o ✕. Some em 8 s; espera enquanto o mouse
 * ou o foco estão nele. Um erro só some pelo ✕; um aviso que `fica` só some por uma ação, pelo ✕ ou por quem o mostrou. Quem usa os avisos do programa usa `avisar()` e `LugarDosAvisos`. */
export function Aviso({ texto, acoes = [], erro, fica, espera, aoFechar, emPalco }: Props) {
  if (import.meta.env.DEV && acoes.length > 2) throw new Error("Aviso com no máximo duas ações.");
  const [esperando, setEsperando] = useState(false);
  const abelha = useEspera(!!espera);
  const fecharRef = useRef(aoFechar);
  fecharRef.current = aoFechar;
  const cartao = useRef<HTMLDivElement>(null);

  // W40: o aviso do programa diz onde está (a galeria, no palco, não).
  useLayoutEffect(() => {
    const el = cartao.current;
    if (emPalco || !el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      mudarOLugar(r.width ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null);
    };
    medir();
    const observador = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    observador?.observe(el);
    return () => {
      observador?.disconnect();
      mudarOLugar(null);
    };
  }, [emPalco, texto]);

  // Cada vez que a espera termina (o mouse ou o foco saem), os 8 s recomeçam.
  useEffect(() => {
    if (erro || fica || espera || esperando || emPalco) return;
    const relogio = setTimeout(() => fecharRef.current(), TEMPO_DO_AVISO_MS);
    return () => clearTimeout(relogio);
  }, [erro, fica, espera, esperando, emPalco]);

  return (
    <div
      ref={cartao}
      className="ap-aviso"
      role={erro ? "alert" : "status"}
      data-erro={erro ? "" : undefined}
      data-em-palco={emPalco ? "" : undefined}
      onMouseEnter={() => setEsperando(true)}
      onMouseLeave={() => setEsperando(false)}
      onFocus={() => setEsperando(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEsperando(false);
      }}
    >
      <span className="ap-aviso__texto">
        {abelha.visivel ? <AbelhaDaEspera pronto={abelha.pronto} aoTerminar={abelha.terminou} /> : null}
        {texto}
        {espera && !abelha.visivel ? "…" : ""}
      </span>
      {acoes.map((a) => (
        <Botao
          key={a.rotulo}
          variante="quieto"
          altura={28}
          onClick={() => {
            a.aoClicar();
            aoFechar();
          }}
        >
          {a.rotulo}
        </Botao>
      ))}
      <BotaoDeIcone nome="Fechar o aviso" icone="fechar" altura={28} onClick={aoFechar} />
    </div>
  );
}

// O lugar dos avisos do programa: um só aviso por vez. Um aviso novo toma o lugar do anterior, menos de um erro: o erro
// só some pelo ✕ (ou por quem o mostrou), e o aviso comum que chega nessa hora espera atrás dele (só o último espera).
type Atual = (DadosDoAviso & { numero: number }) | null;
let atual: Atual = null;
let esperando: Atual = null;
let contador = 0;
const ouvintes = new Set<() => void>();
const mudou = () => ouvintes.forEach((o) => o());

/**
 * Mostra um aviso no canto de baixo. O que estava ali sai (e o `aoSumir` dele é chamado), salvo um erro, que fica, e o
 * aviso novo espera atrás dele. Devolve a função que tira este aviso; ela não chama o `aoSumir` (quem tira já sabe).
 */
export function avisar(dados: DadosDoAviso): () => void {
  const numero = ++contador;
  const novo = { ...dados, numero };
  if (atual?.erro && !dados.erro) {
    const saiu = esperando;
    esperando = novo;
    saiu?.aoSumir?.();
    return () => dispensar(numero, false);
  }
  const antes = atual;
  atual = novo;
  antes?.aoSumir?.();
  mudou();
  return () => dispensar(numero, false);
}

function dispensar(numero: number, avisarQuemMostrou = true) {
  if (esperando?.numero === numero) {
    const saiu = esperando;
    esperando = null;
    if (avisarQuemMostrou) saiu.aoSumir?.();
    return;
  }
  if (atual?.numero === numero) {
    const saiu = atual;
    atual = esperando;
    esperando = null;
    if (avisarQuemMostrou) saiu.aoSumir?.();
    mudou();
  }
}

/** Quantos avisos já houve: quem vai mostrar os seus guarda este número, para `tirarOsAvisosDesde`. */
export const contagemDosAvisos = (): number => contador;

function tirarOsAvisos(quais: (a: NonNullable<Atual>) => boolean) {
  for (const a of [esperando, atual]) if (a && quais(a)) dispensar(a.numero, false);
}

/** Tira os avisos com ações mostrados depois de `desde`: o trabalho deles saiu da tela, e a ação mexeria nele (R17a). */
export const tirarOsAvisosDesde = (desde: number): void => tirarOsAvisos((a) => a.numero > desde && !!a.acoes?.length && !a.ficaAoSair);

/** O trabalho deste arquivo vai abrir: sai o aviso cuja ação mexeria nele por fora. */
export const tirarOsAvisosDoArquivo = (arquivo: string): void => tirarOsAvisos((a) => !!a.ateAbrir?.includes(arquivo));

/** Um trabalho não abriu. É um erro, e também sai quando um trabalho abre depois (R27n). */
export const avisarQueNaoAbriu = (texto: string): (() => void) => avisar({ texto, erro: true, naoAbriu: true });

/** Um trabalho abriu: sai o aviso de que outro, ou ele mesmo, não tinha aberto. `ate` é a contagem dos avisos de quando este
 *  começou a abrir: a falha de um pedido mais novo continua na tela. */
export const tirarOsAvisosDeQueNaoAbriu = (ate: number): void => tirarOsAvisos((a) => !!a.naoAbriu && a.numero <= ate);

/** Há um aviso na tela agora? */
export const haAvisoNaTela = (): boolean => atual !== null;
/** Avisa quando o aviso da tela muda. Devolve como parar de ouvir. */
export function ouvirOsAvisos(ouvir: () => void): () => void {
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
}

/** Só para os testes: tira o aviso que estiver à mostra. */
export function limparOsAvisos() {
  atual = null;
  esperando = null;
  mudou();
}

/** Onde o programa desenha o aviso: uma vez, perto da raiz da tela. */
export function LugarDosAvisos() {
  const aviso = useSyncExternalStore(
    (ouvir) => {
      ouvintes.add(ouvir);
      return () => ouvintes.delete(ouvir);
    },
    () => atual,
    () => null,
  );
  if (!aviso) return null;
  return <Aviso key={aviso.numero} texto={aviso.texto} acoes={aviso.acoes} erro={aviso.erro} fica={aviso.fica} espera={aviso.espera} aoFechar={() => dispensar(aviso.numero)} />;
}
