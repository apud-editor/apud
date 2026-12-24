import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { BotaoDeIcone } from "./Botao";
import { useEntrarESairDoMenu } from "./movimento-das-pecas";
import { primeiraParada } from "./foco";
import { DentroDeUmaPecaLeve } from "./camadas";
import { useCamadaLeve } from "./useCamadaLeve";
import { useFecharAoRolar, type AoRolar } from "./useFecharAoRolar";
import { useFlutuar, type Ancora } from "./useFlutuar";

/** As beiras de baixo e de cima do que está à vista: a janelinha não passa delas. */
const BARRA_DE_ESTADO = ".md-estado";
const CABECALHO_E_BARRA = ".md-cabecalho, .md-barra";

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
  /** O que ela faz quando a tela rola (R14f). Sem isto, é de ajustar: fecha depois de uns 40 px. */
  aoRolar?: AoRolar;
  /** Só para a galeria das peças: parada no palco, sem calcular a posição nem pegar o foco. */
  emPalco?: boolean;
  /** O pé (os botões "OK", "Remover…"; R7u-2): fica parado embaixo, fora do miolo que rola, sempre à vista. */
  pe?: ReactNode;
  children: ReactNode;
};

/** A janelinha: um cartão que abre embaixo do que foi clicado, sem ponta. Há dois tipos (R8e, decisão do Francisco de
 * 19/12/2026): a de ajustar (o ⚙, as Propriedades da tabela, o idioma, "O modelo mudou") não tem botão de confirmar, e
 * toda mudança vale na hora; a de escrever (a nota, a citação, o termo, a referência à mão) tem "Cancelar" e "Salvar", e
 * só eles gravam (quem a usa decide o que o `aoFechar` faz: fechar sem gravar, com o aviso "… não salva").
 * Fecha com Esc, ✕ ou clique fora; o foco entra nela e volta para onde estava. Uma peça leve por vez. A altura nunca passa
 * do espaço da tela: só o miolo rola, e o título e o pé (`pe`) ficam sempre à vista (R7u-2). Não passa do cabeçalho nem da
 * barra, e, quando o conteúdo cresce depois de aberta, se recoloca (R8e). Quando a tela rola, a de ajustar fecha, e a de
 * escrever só fecha quando o trecho dela sai da vista (`aoRolar`, R14f). */
export function Janelinha({ nome, titulo, apoio, ancora, aoFechar, largura, devolverFoco, aoRolar = "ajustar", emPalco, pe, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const idDoTitulo = useId();
  useFlutuar({ aberta: true, ancora, caixa, folga: 8, largura, acimaDe: BARRA_DE_ESTADO, abaixoDe: CABECALHO_E_BARRA, parada: emPalco });
  useEntrarESairDoMenu(caixa, emPalco);
  const { fechar } = useCamadaLeve({ ativa: !emPalco, caixa, ancora, aoFechar, devolverFoco });
  // O foco volta (sem rolar a tela) para onde estava: a janelinha some debaixo dele.
  useFecharAoRolar({ modo: emPalco ? "ficar" : aoRolar, caixa, ancora, aoFechar: () => fechar(true), acimaDe: BARRA_DE_ESTADO, abaixoDe: CABECALHO_E_BARRA });

  // O foco entra: no primeiro controle do conteúdo; se não há, no ✕.
  useEffect(() => {
    if (emPalco) return;
    const dentro = corpo.current?.querySelector<HTMLElement>("[data-foco-inicial]") ?? primeiraParada(corpo.current);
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
  // O que abre de dentro dela (uma janela de confirmar) sabe que está dentro, e não a fecha (W7).
  const dentro = <DentroDeUmaPecaLeve.Provider value={true}>{peca}</DentroDeUmaPecaLeve.Provider>;
  return emPalco || typeof document === "undefined" ? dentro : createPortal(dentro, document.body);
}
