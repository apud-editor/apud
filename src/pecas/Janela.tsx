import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Botao, BotaoDeIcone } from "./Botao";
import { engolirCliqueDuplo, PRAZO_DO_CLIQUE_DUPLO } from "./clique-duplo";
import { DentroDeUmaPecaLeve, fecharAPecaLeve, haPecaLeveAberta, registrarEsc } from "./camadas";
import { useEntrarESairDaJanela } from "./movimento-das-pecas";
import { paradasDoTab, prenderTab, primeiraParada } from "./foco";
import { useAlturaDaJanela } from "./useAlturaDaJanela";
import { useRola } from "./useRola";

type Props = {
  /** O título, na faixa do alto, ao lado do ✕. */
  titulo: string;
  aoFechar: () => void;
  /** A largura, em px (680 em Juntar e Destravar). A janela nunca passa da tela. */
  largura?: number;
  /** O que fica à esquerda no pé: um recado curto ("3 marcadas") ou um botão. A consequência de uma confirmação não vai aqui: vai no miolo (R19a). */
  frase?: ReactNode;
  /** Os botões do pé, à direita (`altura` 36): o principal por último. */
  acoes?: ReactNode;
  /** Só para a galeria das peças: a janela fica parada no palco (o véu cobre só o palco), sem pegar o foco. */
  emPalco?: boolean;
  /** Onde o foco entra, quando não é o primeiro controle (um seletor CSS dentro da janela): o formato marcado, em Exportar. */
  focoInicial?: string;
  /** Sem o ✕ (e o Esc não faz nada): uma espera que não dá para interromper, como a troca da pasta dos trabalhos (R6h). */
  semFechar?: boolean;
  /** O miolo sem a folga de 24 px: quem usa desenha até a borda (a folha de "Novo trabalho", à direita do formulário). */
  semFolga?: boolean;
  /** Quanto ela ainda pode crescer com o que tem dentro, em px (Exportar): ela já nasce num alto em que a maior versão cabe, para não
   *  subir depois. Sem isto, nasce no centro. */
  vaiCrescer?: number;
  /** O id do que o leitor de tela lê ao abrir, além do título (a frase da consequência de uma confirmação). */
  descritaPor?: string;
  children: ReactNode;
};

/** A janela: no meio da tela, sobre o véu. Clicar fora não fecha. O foco fica preso dentro dela, e volta para onde estava
 * ao fechar. A faixa do título (com o ✕) e o pé (com os botões) ficam parados; só o miolo rola. */
export function Janela({ titulo, aoFechar, largura, frase, acoes, emPalco, semFolga, semFechar, focoInicial, vaiCrescer, descritaPor, children }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const miolo = useRef<HTMLDivElement>(null);
  const idDoTitulo = useId();
  // O miolo que rola recebe o foco do Tab, e as setas o rolam (R8a, linha 15). Se cabe inteiro, não ganha parada a mais.
  const rola = useRola(miolo, !!children);
  const fecharRef = useRef(aoFechar);
  fecharRef.current = semFechar ? () => {} : aoFechar;
  const [origem] = useState<Element | null>(() => (typeof document === "undefined" ? null : document.activeElement));
  const dentroDeUmaPecaLeve = useContext(DentroDeUmaPecaLeve);
  const fechouUmaPecaLeve = useRef(false);

  // A largura é dado de cada janela (680 em Juntar e Destravar), por isso não está no CSS.
  useLayoutEffect(() => {
    if (largura) raiz.current?.style.setProperty("width", `${largura}px`);
  }, [largura]);
  // O movimento (R18b): ela entra, sai e muda de altura com o alto parado.
  useAlturaDaJanela(raiz, emPalco, vaiCrescer);
  useEntrarESairDaJanela(raiz, emPalco);

  useEffect(() => {
    if (emPalco || !raiz.current) return;
    const el = raiz.current;
    // O foco entra: no que o conteúdo marcou (data-foco-inicial: o "Cancelar" da confirmação), senão no primeiro
    // controle do miolo, do pé ou, por fim, o ✕.
    const inicial = el.querySelector<HTMLElement>("[data-foco-inicial]") ?? (focoInicial ? miolo.current?.querySelector<HTMLElement>(focoInicial) : null) ?? primeiraParada(miolo.current) ?? paradasDoTab(el).find((p) => !!p.closest(".ap-janela__pe")) ?? el.querySelector<HTMLElement>(".ap-janela__fechar button");
    inicial?.focus();
    // A peça leve aberta (a janelinha da citação, da nota, da tabela; um menu) fecha: ficaria por cima da janela (W7). Ao
    // fechar, ela devolve o foco ao texto, depois de a janela abrir: o foco volta para a janela, e o texto passa a ser
    // para onde ele volta quando a janela fechar (o campo da janelinha, de onde ela abriu, não existe mais).
    let voltarPara: Element | null = origem;
    let pararDeVigiar = () => {};
    // (A conta fica numa ref: no modo de desenvolvimento do React o efeito roda duas vezes, e na segunda a peça já fechou.)
    if (!dentroDeUmaPecaLeve && haPecaLeveAberta()) fechouUmaPecaLeve.current = true;
    if (fechouUmaPecaLeve.current) {
      // Por um instante (a peça fecha num quadro seguinte): o foco que sai da janela volta para ela.
      const vigiar = (ev: FocusEvent) => {
        const alvo = ev.target as Element | null;
        if (!alvo || el.contains(alvo)) return;
        if (!(voltarPara && document.contains(voltarPara) && voltarPara !== alvo)) voltarPara = alvo;
        // Fora do próprio evento de foco: dentro dele, o navegador nem sempre aceita trocar o foco de novo.
        window.setTimeout(() => {
          if (document.contains(el) && !el.contains(document.activeElement)) inicial?.focus();
        });
      };
      document.addEventListener("focusin", vigiar);
      const prazo = window.setTimeout(() => pararDeVigiar(), 400);
      pararDeVigiar = () => {
        window.clearTimeout(prazo);
        document.removeEventListener("focusin", vigiar);
      };
      fecharAPecaLeve();
    }
    // R14b: a janela que fecha por um clique engole o segundo clique do mesmo clique duplo.
    let clicouEm = -Infinity;
    const aoClicar = (ev: MouseEvent) => {
      if (ev.detail > 0) clicouEm = performance.now();
    };
    el.addEventListener("click", aoClicar, true);
    const soltarEsc = registrarEsc(() => fecharRef.current());
    const aoTab = (ev: KeyboardEvent) => {
      if (ev.key !== "Tab" || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const ativo = document.activeElement;
      // Foco numa peça leve aberta de dentro da janela (um menu): quem a trata é ela.
      if (ativo && ativo !== document.body && !el.contains(ativo)) return;
      if (prenderTab(el, ev.shiftKey)) ev.preventDefault();
    };
    document.addEventListener("keydown", aoTab, true);
    return () => {
      soltarEsc();
      el.removeEventListener("click", aoClicar, true);
      if (performance.now() - clicouEm < PRAZO_DO_CLIQUE_DUPLO) engolirCliqueDuplo();
      document.removeEventListener("keydown", aoTab, true);
      pararDeVigiar();
      // Sem rolar (R18a): com o foco de volta ao texto, o navegador ia até o começo do trabalho.
      if (voltarPara instanceof HTMLElement && document.contains(voltarPara)) voltarPara.focus({ preventScroll: true });
    };
    // só ao abrir e ao fechar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emPalco]);

  const janela = (
    <div
      className="ap-janela-veu"
      data-em-palco={emPalco ? "" : undefined}
      // Clicar fora não fecha. E o clique no véu não tira o foco de dentro da janela.
      onMouseDown={(e) => e.target === e.currentTarget && e.preventDefault()}
    >
      <div
        ref={raiz}
        className="ap-janela"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idDoTitulo}
        aria-describedby={descritaPor}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            fecharRef.current();
          }
        }}
      >
        <div className="ap-janela__topo">
          <h2 id={idDoTitulo} className="ap-janela__titulo">
            {titulo}
          </h2>
          {semFechar ? null : (
            <span className="ap-janela__fechar">
              <BotaoDeIcone nome="Fechar" icone="fechar" onClick={aoFechar} />
            </span>
          )}
        </div>
        {children ? (
          <div
            ref={miolo}
            className="ap-janela__miolo"
            data-sem-folga={semFolga ? "" : undefined}
            {...(rola ? { tabIndex: 0, role: "region", "aria-labelledby": idDoTitulo } : {})}
          >
            {children}
          </div>
        ) : null}
        {frase || acoes ? (
          <div className="ap-janela__pe">
            {frase ? <p className="ap-janela__frase">{frase}</p> : null}
            {acoes ? <div className="ap-janela__acoes">{acoes}</div> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
  return emPalco || typeof document === "undefined" ? janela : createPortal(janela, document.body);
}

type PropsDaConfirmacao = {
  titulo: string;
  /** A frase diz a consequência: "Os 3 trabalhos passam a usar esta obra. Não dá para desfazer." */
  frase: string;
  /** O nome do botão perigoso ("Juntar", "Apagar"). */
  rotuloDoPerigo: string;
  aoConfirmar: () => void;
  aoCancelar: () => void;
  emPalco?: boolean;
  children?: ReactNode;
};

/** A confirmação de perda: só para o que não tem volta. O foco começa em "Cancelar", e só o botão perigoso age
 * (Enter e Espaço agem no botão que tem o foco; o Esc cancela). */
export function ConfirmacaoDePerda({ titulo, frase, rotuloDoPerigo, aoConfirmar, aoCancelar, emPalco, children }: PropsDaConfirmacao) {
  const idDaFrase = useId();
  return (
    <Janela
      titulo={titulo}
      aoFechar={aoCancelar}
      largura={480}
      emPalco={emPalco}
      descritaPor={idDaFrase}
      acoes={
        <>
          <Botao altura={36} data-foco-inicial onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="perigoso" onClick={aoConfirmar}>
            {rotuloDoPerigo}
          </Botao>
        </>
      }
    >
      {children}
      <p id={idDaFrase} className="ap-janela__consequencia">
        {frase}
      </p>
    </Janela>
  );
}
