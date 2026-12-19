// A gaveta da moldura (R6a; sistema-de-design.md, seção 5, "Gaveta"): Estrutura, Referências, Opções do bloco e Prévia.
// Branca, reta, da altura toda, separada do texto por uma `linha`, com o cabeçalho de 40 px e o ✕; só o miolo rola. Abre e
// fecha em 0,24 s (--tempo-gaveta, --curva); com "reduzir movimento", só troca. O que vai dentro é de cada parte; o
// cabeçalho e a caixa são daqui.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BotaoDeIcone } from "../../pecas/Botao";
import { semMovimento } from "../../tema/movimento";
import { MARCA_DO_FECHAR } from "../foco-na-peca";

/** O tempo da gaveta, igual ao --tempo-gaveta do tema (0,24 s). O conteúdo de quem fechou fica até ela acabar de fechar. */
export const TEMPO_DA_GAVETA_MS = 240;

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
  /** O nome da área, para o leitor de tela e para o F6. */
  rotulo: string;
}

/** A caixa da gaveta: anima a largura e guarda o conteúdo de quem está fechando até o fim da animação. */
export function GavetaDaMoldura({ lado, largura, larguraDaCamada, children, porCima, soOAlto, rotulo }: Props) {
  const aberta = children !== null && children !== undefined && children !== false;
  const [fechando, setFechando] = useState<ReactNode | null>(null);
  const ultimo = useRef<ReactNode | null>(null);
  if (aberta) ultimo.current = children;
  // Quem está fechando fica como estava (a largura e se era camada) até a animação acabar.
  const larguraDeAgora = larguraDaCamada ?? largura;
  const ultimaLargura = useRef(larguraDeAgora);
  const eraCamada = useRef(false);
  if (aberta) {
    ultimaLargura.current = larguraDeAgora;
    eraCamada.current = larguraDeAgora > largura;
  }
  const camada = aberta ? larguraDeAgora > largura : eraCamada.current && !!fechando;

  useEffect(() => {
    if (aberta) {
      setFechando(null);
      return;
    }
    if (!ultimo.current || semMovimento()) {
      ultimo.current = null;
      return;
    }
    setFechando(ultimo.current);
    ultimo.current = null;
    const relogio = window.setTimeout(() => setFechando(null), TEMPO_DA_GAVETA_MS);
    return () => window.clearTimeout(relogio);
  }, [aberta]);

  const vista = aberta ? children : fechando;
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
      {vista ? (
        <div className="md-gaveta__dentro" style={{ width: aberta ? larguraDeAgora : ultimaLargura.current }}>
          {vista}
        </div>
      ) : null}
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
