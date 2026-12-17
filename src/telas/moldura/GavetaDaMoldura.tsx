// A gaveta da moldura (R6a; sistema-de-design.md, seção 5, "Gaveta"): Estrutura, Referências, Opções do bloco e Prévia.
// Branca, reta, da altura toda, separada do texto por uma `linha`, com o cabeçalho de 40 px e o ✕; só o miolo rola. Abre e
// fecha em 0,24 s (--tempo-gaveta, --curva); com "reduzir movimento", só troca. O que vai dentro é de cada parte; o
// cabeçalho e a caixa são daqui.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BotaoDeIcone } from "../../pecas/Botao";
import { MARCA_DO_FECHAR } from "../foco-na-peca";

/** O tempo da gaveta, igual ao --tempo-gaveta do tema (0,24 s). O conteúdo de quem fechou fica até ela acabar de fechar. */
export const TEMPO_DA_GAVETA_MS = 240;

const semMovimento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  lado: "esquerda" | "direita";
  /** A largura aberta, em px. */
  largura: number;
  /** O que mostrar; null fecha a gaveta. */
  children: ReactNode | null;
  /** Por cima do texto, como camada (a Estrutura pedida com uma coluna aberta, na janela estreita). */
  porCima?: boolean;
  /** O nome da área, para o leitor de tela e para o F6. */
  rotulo: string;
}

/** A caixa da gaveta: anima a largura e guarda o conteúdo de quem está fechando até o fim da animação. */
export function GavetaDaMoldura({ lado, largura, children, porCima, rotulo }: Props) {
  const aberta = children !== null && children !== undefined && children !== false;
  const [fechando, setFechando] = useState<ReactNode | null>(null);
  const ultimo = useRef<ReactNode | null>(null);
  if (aberta) ultimo.current = children;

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

  const conteudo = aberta ? children : fechando;
  return (
    <div
      className="md-gaveta"
      data-lado={lado}
      data-aberta={aberta ? "" : undefined}
      data-por-cima={porCima && aberta ? "" : undefined}
      data-area={aberta ? rotulo : undefined}
      style={{ width: aberta && !porCima ? largura : 0 }}
      // Fechando: o conteúdo ainda aparece, mas não recebe o mouse nem o teclado.
      inert={!aberta || undefined}
    >
      {conteudo ? (
        <div className="md-gaveta__dentro" style={{ width: largura }}>
          {conteudo}
        </div>
      ) : null}
    </div>
  );
}

/** O cabeçalho de 40 px da gaveta: o título, o que a gaveta mostra ao lado dele, e o ✕. Fica parado; o resto rola. */
export function CabecalhoDaGaveta({ titulo, apoio, children, aoFechar, nomeDoFechar }: { titulo: ReactNode; apoio?: ReactNode; children?: ReactNode; aoFechar: () => void; nomeDoFechar: string }) {
  return (
    <div className="md-gaveta__cabecalho">
      <h2 className="md-gaveta__titulo">{titulo}</h2>
      {apoio ? <span className="md-gaveta__apoio">{apoio}</span> : null}
      <span className="md-gaveta__resto" />
      {children}
      <BotaoDeIcone nome={nomeDoFechar} icone="fechar" altura={28} onClick={aoFechar} {...{ [MARCA_DO_FECHAR]: "" }} />
    </div>
  );
}
