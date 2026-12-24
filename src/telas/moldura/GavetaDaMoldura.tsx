// A gaveta da moldura (R6a; sistema-de-design.md, seção 5, "Gaveta"): Estrutura, Referências, Opções do bloco e Prévia.
// Branca, reta, da altura toda, separada do texto por uma `linha`, com o cabeçalho de 40 px e o ✕; só o miolo rola. Abre e
// fecha em 0,24 s (--tempo-gaveta, --curva); com "reduzir movimento", só troca. O que vai dentro é de cada parte; o
// cabeçalho e a caixa são daqui.

import { isValidElement, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AntesDeMudar } from "../../tema/AntesDeMudar";
import { BotaoDeIcone } from "../../pecas/Botao";
import { semMovimento } from "../../tema/movimento";
import { animar, deixarSair, podeAnimar } from "../../tema/saida";
import { MARCA_DO_FECHAR } from "../foco-na-peca";

/** O tempo da gaveta, igual ao --tempo-gaveta do tema (0,24 s). O conteúdo de quem fechou fica até ela acabar de fechar. */
export const TEMPO_DA_GAVETA_MS = 240;

/** Verdadeiro enquanto está aberta e até acabar de fechar: o que fecha fica na tela durante o movimento. */
export function useAteAcabarDeFechar(aberta: boolean): boolean {
  const [fechando, setFechando] = useState(false);
  const estavaAberta = useRef(aberta);
  // Vale já neste desenho: um quadro sem o conteúdo o tiraria da página, e ele voltaria do zero (R18b, o piscar da Estrutura).
  const acabouDeFechar = !aberta && estavaAberta.current && !semMovimento();
  useLayoutEffect(() => {
    const fechou = estavaAberta.current && !aberta && !semMovimento();
    estavaAberta.current = aberta;
    if (!fechou) {
      if (aberta) setFechando(false);
      return;
    }
    setFechando(true);
  }, [aberta]);
  useEffect(() => {
    if (!fechando || aberta) return;
    const relogio = window.setTimeout(() => setFechando(false), TEMPO_DA_GAVETA_MS);
    return () => window.clearTimeout(relogio);
  }, [fechando, aberta]);
  return aberta || fechando || acabouDeFechar;
}

/** Trocar o que a coluna mostra, sem mudar a largura (R18b): o de antes some em 0,09 s, e o novo sobe 10 px, a partir de 0,07 s. */
const SOME_MS = 90;
const ENTRA_MS = 220;
const ENTRA_DEPOIS_DE_MS = 70;

/** Trocar mudando a largura junto (a Prévia pelas Referências, e de volta): a coluna anda, e os dois conteúdos andam com ela,
 *  um sumindo enquanto o outro aparece. */
const SOME_ANDANDO_MS = 150;
const ENTRA_ANDANDO_DEPOIS_DE_MS = 40;
/** O mais que o conteúdo de antes fica montado, se o movimento não acabar. */
export const ESPERA_DA_TROCA_MS = 3 * TEMPO_DA_GAVETA_MS;

/** Um conteúdo da gaveta. `vez` é a chave dele: o que está saindo continua o mesmo, montado, até acabar de andar. */
interface Mostrado {
  vez: number;
  mostra: unknown;
}

interface Props {
  lado: "esquerda" | "direita";
  /** A largura aberta, em px: o que a gaveta ocupa ao lado do texto. */
  largura: number;
  /** A largura do que a gaveta mostra, se for maior que a dela (R6e): o conteúdo vira uma camada por cima do texto, presa à
   *  borda direita da gaveta e crescendo para a esquerda (a Prévia abaixo de 1360 px, e a Prévia ampliada). Com `largura` 0, a
   *  gaveta não ocupa lugar nenhum: o texto não se mexe. */
  larguraDaCamada?: number;
  /** O que mostrar; null fecha a gaveta. */
  children: ReactNode | null;
  /** Por cima do texto, como camada (a Estrutura pedida com uma coluna aberta, na janela estreita). */
  porCima?: boolean;
  /** Só o alto da camada aparece (R8d: a Prévia no lugar do texto, com "Texto" escolhido na troca). O resto fica montado. */
  soOAlto?: boolean;
  /** O nome da área, para o leitor de tela e para o F6 (sem ele, o conteúdo já traz o seu). */
  rotulo?: string;
}

/** A caixa da gaveta: anima a largura e guarda o conteúdo de quem está fechando até o fim da animação. Na tela de escrita,
 *  quem a anima é o useColunasQueAndam.ts. */
export function GavetaDaMoldura({ lado, largura, larguraDaCamada, children, porCima, soOAlto, rotulo }: Props) {
  const aberta = children !== null && children !== undefined && children !== false;
  const naTela = useAteAcabarDeFechar(aberta);
  // O que ela mostra: cada coluna é uma peça diferente.
  const mostra = aberta && isValidElement(children) ? children.type : null;
  const larguraDeAgora = larguraDaCamada ?? largura;
  const ultimo = useRef<ReactNode>(null);
  const ultimaLargura = useRef(larguraDeAgora);
  const eraCamada = useRef(false);

  // Trocando com a largura junto, o de antes continua montado até acabar de andar: tirar da página, no primeiro quadro, a Prévia de
  // um trabalho comprido segurava o movimento. Voltando a ele no meio, é o mesmo que volta, sem se montar de novo.
  const atual = useRef<Mostrado>({ vez: 0, mostra: null });
  const saindo = useRef<(Mostrado & { conteudo: ReactNode; largura: number }) | null>(null);
  const vezes = useRef(0);
  const [, redesenhar] = useState(0);
  if (mostra && mostra !== atual.current.mostra) {
    const de = atual.current;
    const volta = saindo.current?.mostra === mostra ? saindo.current : null;
    const andaJunto = de.mostra && larguraDeAgora !== ultimaLargura.current && larguraDeAgora <= largura && !eraCamada.current && podeAnimar();
    saindo.current = andaJunto ? { ...de, conteudo: ultimo.current, largura: ultimaLargura.current } : null;
    atual.current = { vez: volta ? volta.vez : ++vezes.current, mostra };
  } else if (!naTela) {
    atual.current = { vez: atual.current.vez, mostra: null };
    saindo.current = null;
  }
  const vezQueSai = saindo.current?.vez;
  const jaSaiu = useCallback(() => {
    saindo.current = null;
    redesenhar((n) => n + 1);
  }, []);
  // Quem diz que acabou é o próprio movimento, que num computador lento começa depois; o relógio é para a janela escondida, onde nada anda.
  useEffect(() => {
    if (vezQueSai === undefined) return;
    const relogio = window.setTimeout(jaSaiu, ESPERA_DA_TROCA_MS);
    return () => window.clearTimeout(relogio);
  }, [vezQueSai, jaSaiu]);

  // Quem está fechando fica como estava (o conteúdo, a largura e se era camada) até a animação acabar.
  if (aberta) {
    ultimo.current = children;
    ultimaLargura.current = larguraDeAgora;
    eraCamada.current = larguraDeAgora > largura;
  } else if (!naTela) ultimo.current = null;
  const camada = aberta ? larguraDeAgora > largura : eraCamada.current && naTela;

  const dentro = useRef<HTMLDivElement>(null);
  const deAntes = useRef<HTMLDivElement>(null);
  const antes = useRef<{ mostra: unknown; largura: number } | null>(null);
  const entrar = useRef<"no lugar" | "andando" | null>(null);
  /** O quanto cada um dos dois aparecia logo antes da troca, e o que está sumindo ou aparecendo agora. */
  const via = useRef({ dentro: "1", deAntes: "0" });
  const aparecendo = useRef<(Animation | null)[]>([]);
  useLayoutEffect(() => {
    antes.current = mostra ? { mostra, largura: larguraDeAgora } : null;
    if (entrar.current === "no lugar") animar(dentro.current, { opacity: [0, 1], translate: ["0 10px", "0 0"] }, ENTRA_MS, undefined, { delay: ENTRA_DEPOIS_DE_MS, fill: "backwards" });
    if (entrar.current === "andando") {
      for (const a of aparecendo.current) a?.cancel();
      const sumir = animar(deAntes.current, { opacity: [via.current.dentro, 0] }, SOME_ANDANDO_MS, "linear", { fill: "forwards" });
      const aparecer = animar(dentro.current, { opacity: [via.current.deAntes, 1] }, TEMPO_DA_GAVETA_MS - ENTRA_ANDANDO_DEPOIS_DE_MS, "linear", { delay: ENTRA_ANDANDO_DEPOIS_DE_MS, fill: "backwards" });
      if (aparecer) aparecer.onfinish = jaSaiu;
      aparecendo.current = [sumir, aparecer];
    }
    entrar.current = null;
  });
  const trocar = () => {
    const el = dentro.current;
    if (!el || !mostra || !antes.current) return;
    const { opacity } = getComputedStyle(el);
    if (saindo.current) {
      // Voltando no meio, o que saía parte de onde estava; um novo começa sem aparecer.
      via.current = { dentro: opacity, deAntes: deAntes.current && Number(deAntes.current.dataset.vez) === atual.current.vez ? getComputedStyle(deAntes.current).opacity : "0" };
      entrar.current = "andando";
      return;
    }
    // Na camada (a Prévia por cima do texto), quem anda é ela, e o conteúdo só troca.
    if (antes.current.largura !== larguraDeAgora) return;
    entrar.current = "no lugar";
    deixarSair(
      el,
      SOME_MS,
      (copia) => {
        copia.classList.add("md-gaveta__saindo");
        animar(copia, { opacity: [opacity, 0] }, SOME_MS, "linear", { fill: "forwards" });
      },
      el.parentElement!,
    );
  };

  /** Os conteúdos na ordem em que chegaram: assim nenhum muda de lugar na página, o que lhe tiraria a rolagem. */
  const conteudos = [
    ...(saindo.current ? [{ ...saindo.current, sai: true }] : []),
    ...(naTela ? [{ vez: atual.current.vez, conteudo: aberta ? children : ultimo.current, largura: ultimaLargura.current, sai: false }] : []),
  ].sort((x, y) => x.vez - y.vez);

  return (
    <div
      className="md-gaveta"
      data-lado={lado}
      data-aberta={aberta ? "" : undefined}
      data-por-cima={porCima && aberta ? "" : undefined}
      data-camada={camada ? "" : undefined}
      // A camada que não ocupa lugar ao lado do texto (a Prévia abaixo de 1360 px): é ela que entra deslizando.
      data-solta={camada && (aberta ? largura : 0) === 0 ? "" : undefined}
      data-so-o-alto={soOAlto && aberta ? "" : undefined}
      data-area={aberta ? rotulo : undefined}
      style={{ width: aberta ? largura : 0 }}
      // Fechando: o conteúdo ainda aparece, mas não recebe o mouse nem o teclado.
      inert={!aberta || undefined}
    >
      <AntesDeMudar chave={mostra} fazer={trocar} />
      {conteudos.map((c) =>
        c.sai ? (
          <div key={c.vez} ref={deAntes} className="md-gaveta__dentro" data-saindo="" data-vez={c.vez} aria-hidden inert style={{ width: c.largura }}>
            {c.conteudo}
          </div>
        ) : (
          <div key={c.vez} ref={dentro} className="md-gaveta__dentro" style={{ width: c.largura }}>
            {c.conteudo}
          </div>
        ),
      )}
    </div>
  );
}

/** O cabeçalho de 40 px da gaveta: o título, o que a gaveta mostra ao lado dele, e o ✕. Fica parado; o resto rola.
 *  `inicio` toma o lugar do título à vista (a troca "Texto | Prévia", R8d); o título fica para o leitor de tela. */
export function CabecalhoDaGaveta({ titulo, inicio, apoio, children, aoFechar, nomeDoFechar }: { titulo: ReactNode; inicio?: ReactNode; apoio?: ReactNode; children?: ReactNode; aoFechar: () => void; nomeDoFechar: string }) {
  return (
    <div className="md-gaveta__cabecalho">
      <h2 className={inicio ? "ap-so-leitor" : "md-gaveta__titulo"}>{titulo}</h2>
      {inicio}
      {apoio ? <span className="md-gaveta__apoio">{apoio}</span> : null}
      <span className="md-gaveta__resto" />
      {children}
      <BotaoDeIcone nome={nomeDoFechar} icone="fechar" altura={28} onClick={aoFechar} {...{ [MARCA_DO_FECHAR]: "" }} />
    </div>
  );
}
