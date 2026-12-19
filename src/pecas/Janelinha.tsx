import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { BotaoDeIcone } from "./Botao";
import { SELETOR_DE_FOCO } from "./foco";
import { useCamadaLeve } from "./useCamadaLeve";
import { useFlutuar, type Ancora } from "./useFlutuar";

type Props = {
  /** O nome da janelinha para o leitor de tela. */
  nome: string;
  /** O título à vista, no alto, ao lado do ✕ ("O modelo APA mudou"). Sem ele, só o ✕ fica no canto. */
  titulo?: string;
  /** O que vai ao lado do título, em `texto-2` ("4 mudanças"). */
  apoio?: string;
  /** O que foi clicado (o ⚙, a citação, a marca de estado): a janelinha abre embaixo dele. */
  ancora: Ancora;
  aoFechar: () => void;
  /** A largura, em px. Sem isto vale a do conteúdo. */
  largura?: number;
  /** Quem recebe o foco ao fechar. Sem isto, o que tinha o foco quando a janelinha abriu. */
  devolverFoco?: RefObject<HTMLElement | null>;
  /** Só para a galeria das peças: parada no palco, sem calcular a posição nem pegar o foco. */
  emPalco?: boolean;
  /** O pé (os botões "OK", "Remover…"; R7u-2): fica parado embaixo, fora do miolo que rola, sempre à vista. */
  pe?: ReactNode;
  children: ReactNode;
};

/** A janelinha: um cartão que abre embaixo do que foi clicado, sem ponta e sem "OK". Toda mudança vale na hora.
 * Fecha com Esc, ✕ ou clique fora; o foco entra nela e volta para onde estava. Uma peça leve por vez. A altura nunca passa
 * do espaço da tela: só o miolo rola, e o título e o pé (`pe`) ficam sempre à vista (R7u-2). */
export function Janelinha({ nome, titulo, apoio, ancora, aoFechar, largura, devolverFoco, emPalco, pe, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const idDoTitulo = useId();
  useFlutuar({ aberta: true, ancora, caixa, folga: 8, largura, acimaDe: ".md-estado", parada: emPalco });
  const { fechar } = useCamadaLeve({ ativa: !emPalco, caixa, ancora, aoFechar, devolverFoco });

  // O foco entra: no primeiro controle do conteúdo; se não há, no ✕.
  useEffect(() => {
    if (emPalco) return;
    const dentro = corpo.current?.querySelector<HTMLElement>("[data-foco-inicial]") ?? corpo.current?.querySelector<HTMLElement>(SELETOR_DE_FOCO);
    (dentro ?? caixa.current?.querySelector<HTMLElement>(".ap-janelinha__fechar button"))?.focus();
    // só ao abrir
  }, [emPalco]);

  const peca = (
    <div
      ref={caixa}
      className="ap-janelinha"
      role="dialog"
      aria-label={titulo ? undefined : nome}
      aria-labelledby={titulo ? idDoTitulo : undefined}
      data-em-palco={emPalco ? "" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          fechar(true);
        }
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="ap-janelinha__topo" data-sem-titulo={titulo ? undefined : ""}>
        {titulo ? (
          <>
            <h2 id={idDoTitulo} className="ap-janelinha__titulo">
              {titulo}
            </h2>
            {apoio ? <span className="ap-janelinha__apoio">{apoio}</span> : null}
          </>
        ) : null}
        <span className="ap-janelinha__fechar">
          <BotaoDeIcone nome="Fechar" icone="fechar" altura={28} onClick={() => fechar(true)} />
        </span>
      </div>
      <div ref={corpo} className="ap-janelinha__corpo">
        {children}
      </div>
      {pe ? <div className="ap-janelinha__pe">{pe}</div> : null}
    </div>
  );
  return emPalco || typeof document === "undefined" ? peca : createPortal(peca, document.body);
}
