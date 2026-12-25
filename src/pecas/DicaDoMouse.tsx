import { FORA_DA_COPIA } from "../tema/saida";
import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from "react";
import { CartaoFlutuante } from "./CartaoFlutuante";
import { aoMudarDeTamanho } from "./zoom";

/** O tempo entre o mouse chegar e a dica aparecer. (A ficha não diz: valor da sessão; ver estado/R5e-2.md.) */
export const ATRASO_DA_DICA_MS = 500;

type Props = {
  /** A frase curta da dica. */
  texto: string;
  /** O que ganha a dica: um só elemento (um botão, um ícone). */
  children: ReactElement<{ "aria-describedby"?: string }>;
  /** Só para a galeria e os testes: a dica já aparece (parada, no palco). */
  parada?: boolean;
};

/** A dica do mouse: um cartão `superficie` com a frase em `texto-2`, embaixo do que o mouse tocou. Aparece depois de
 * um instante com o mouse, e já com o foco do teclado; some ao sair, ao apertar e com o Esc. Uma peça leve por vez. */
export function DicaDoMouse({ texto, children, parada }: Props) {
  const id = useId();
  const alvo = useRef<HTMLSpanElement>(null);
  const [aberta, setAberta] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parar = () => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = null;
  };
  useEffect(() => parar, []);

  const fechar = () => {
    parar();
    setAberta(false);
  };
  const comAtraso = () => {
    parar();
    relogio.current = setTimeout(() => setAberta(true), ATRASO_DA_DICA_MS);
  };
  const doTeclado = (el: EventTarget) => {
    try {
      return (el as Element).matches(":focus-visible");
    } catch {
      return true;
    }
  };
  const mostrar = aberta || !!parada;

  return (
    <>
      <span
        ref={alvo}
        className="ap-dica-alvo"
        onMouseEnter={comAtraso}
        onMouseLeave={fechar}
        onMouseDown={fechar}
        onFocus={(e) => doTeclado(e.target) && setAberta(true)}
        onBlur={fechar}
      >
        {mostrar ? cloneElement(children, { "aria-describedby": id }) : children}
      </span>
      {mostrar ? (
        <CartaoFlutuante id={id} papel="tooltip" classe="ap-dica" ancora={alvo} aoFechar={fechar} emPalco={parada}>
          {texto}
        </CartaoFlutuante>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// A dica de todas as telas (R6n-2)
//
// A tela marca o que ganha dica com `data-dica="a frase"`, no lugar do `title` (que mostra a dica do navegador, com a cara do
// Windows). Um só ouvinte na raiz (`DicasDoApp`, em App.tsx) olha para onde o mouse e o foco do teclado estão e mostra o
// mesmo cartão da `DicaDoMouse`. Assim a dica serve também ao que não é React: o que o editor põe no texto (a nota, o
// termo do índice, o espaço…) só leva o atributo, sem entrar no documento nem no histórico.

/** O atributo que marca o que ganha dica. */
export const ATRIBUTO_DA_DICA = "data-dica";

/** O nome que o leitor de tela já ouve (o `aria-label` ou o texto), para a dica não repeti-lo como descrição. */
function nomeDoElemento(el: HTMLElement): string {
  return (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
}
const mesmaFrase = (a: string, b: string) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();

/** A barra que leva este atributo tem as dicas à esquerda de cada botão (a tira de ícones da direita, R19a). */
export const ATRIBUTO_DICA_A_ESQUERDA = "data-dica-a-esquerda";

/** A peça aberta (menu ou janelinha) que contém o elemento: a dica dele não pode cobri-la. */
const PECA_QUE_NAO_SE_COBRE = ".ap-menu, .ap-janelinha";
/** Qualquer peça leve aberta que não seja a dica (a peça existe no documento só enquanto está aberta). */
const HA_OUTRA_PECA_ABERTA = `:is(.ap-menu, .ap-janelinha, .ap-ajuda-cartao)${FORA_DA_COPIA}`;

type DicaAberta = { el: HTMLElement; ancora: { current: HTMLElement }; texto: string; id: string; aoLado: Element | null };

/**
 * Mostra a dica de quem tem `data-dica`: com o mouse, depois de 500 ms; com o foco do teclado (Tab e setas), na hora.
 * Não abre com um botão do mouse apertado (um arrasto), some ao apertar, ao rolar, ao sair e com o Esc, e não abre por
 * cima de um menu ou de uma janelinha: se o que ganha a dica está dentro de um, ela vai para o lado dele; se está fora,
 * não abre. Um botão apagado ganha a dica do mesmo jeito (é onde ela diz por que está apagado).
 */
export function DicasDoApp() {
  const [dica, setDica] = useState<DicaAberta | null>(null);
  const aberta = useRef<DicaAberta | null>(null);

  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout> | null = null;
    let sobre: HTMLElement | null = null;
    let teclaDeAndar = false;
    let contador = 0;

    const parar = () => {
      if (relogio) clearTimeout(relogio);
      relogio = null;
    };
    // `soADica`: apertar o botão fecha a dica, mas ela não volta enquanto o mouse não sair dele.
    const fechar = (soADica = false) => {
      parar();
      if (!soADica) sobre = null;
      aberta.current = null;
      setDica(null);
    };
    const dicaDe = (alvo: EventTarget | null): HTMLElement | null => (alvo instanceof Element ? alvo.closest<HTMLElement>(`[${ATRIBUTO_DA_DICA}]`) : null);
    const frase = (el: HTMLElement) => (el.getAttribute(ATRIBUTO_DA_DICA) ?? "").trim();

    const abrir = (el: HTMLElement) => {
      const texto = frase(el);
      if (!texto || !el.isConnected) return;
      // A dica que só repete o texto escrito, inteiro na tela, não diz nada: só entra se o texto está cortado (as reticências).
      if (mesmaFrase(texto, el.textContent ?? "") && el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) return;
      const peca = el.closest(PECA_QUE_NAO_SE_COBRE);
      // Há um menu, uma janelinha ou o "?" aberto: a dica só entra se for de uma linha de dentro de um menu ou de uma janelinha.
      if (!peca && document.querySelector(HA_OUTRA_PECA_ABERTA)) return;
      contador += 1;
      const nova: DicaAberta = { el, ancora: { current: el }, texto, id: `dica-${contador}`, aoLado: peca };
      aberta.current = nova;
      setDica(nova);
    };

    const aoChegar = (ev: MouseEvent) => {
      const el = dicaDe(ev.target);
      if (el === sobre) return;
      fechar();
      if (!el || !frase(el)) return;
      sobre = el;
      // Um botão do mouse apertado é um arrasto: não há dica.
      if (ev.buttons) return;
      relogio = setTimeout(() => abrir(el), ATRASO_DA_DICA_MS);
    };
    const aoSair = (ev: MouseEvent) => {
      if (!ev.relatedTarget) fechar();
    };
    const aoFocar = (ev: FocusEvent) => {
      const el = dicaDe(ev.target);
      if (!el || !teclaDeAndar) return;
      fechar();
      abrir(el);
    };
    const aoTeclar = (ev: KeyboardEvent) => {
      teclaDeAndar = ["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(ev.key);
      // Qualquer tecla que escreve ou apaga (R8a, linha 9): a dica sai de cima do texto e só volta quando o mouse sair e entrar de novo.
      const escreve = (ev.key.length === 1 || ["Backspace", "Delete", "Enter", "Dead", "Process"].includes(ev.key)) && !(ev.altKey && !ev.ctrlKey);
      if (escreve) fechar(true);
    };
    const aoApertar = () => {
      teclaDeAndar = false;
      fechar(true);
    };
    // Enquanto a dica está aberta, confere de vez em quando se o que a abriu continua na tela e com a mesma frase (um botão que sai
    // ou muda de nome sem o mouse sair dele).
    const vigia = setInterval(() => {
      const a = aberta.current;
      if (!a) return;
      if (!a.el.isConnected || !frase(a.el)) return fechar();
      const nova = frase(a.el);
      if (nova !== a.texto) {
        const atual: DicaAberta = { ...a, texto: nova };
        aberta.current = atual;
        setDica(atual);
      }
    }, 250);

    document.addEventListener("mouseover", aoChegar);
    document.addEventListener("mouseout", aoSair);
    document.addEventListener("focusin", aoFocar);
    const aoDesfocar = () => fechar();
    document.addEventListener("focusout", aoDesfocar);
    document.addEventListener("keydown", aoTeclar, true);
    document.addEventListener("mousedown", aoApertar, true);
    const aoRolar = () => fechar(true);
    document.addEventListener("dragstart", aoRolar, true);
    window.addEventListener("scroll", aoRolar, true);
    const pararDeOuvir = aoMudarDeTamanho(aoRolar);
    window.addEventListener("blur", aoDesfocar);
    return () => {
      parar();
      clearInterval(vigia);
      document.removeEventListener("mouseover", aoChegar);
      document.removeEventListener("mouseout", aoSair);
      document.removeEventListener("focusin", aoFocar);
      document.removeEventListener("focusout", aoDesfocar);
      document.removeEventListener("keydown", aoTeclar, true);
      document.removeEventListener("mousedown", aoApertar, true);
      document.removeEventListener("dragstart", aoRolar, true);
      window.removeEventListener("scroll", aoRolar, true);
      pararDeOuvir();
      window.removeEventListener("blur", aoDesfocar);
    };
  }, []);

  // O leitor de tela ouve o nome do botão uma vez: a dica só entra como descrição se diz algo além do nome.
  useEffect(() => {
    if (!dica) return;
    const { el, id, texto } = dica;
    if (mesmaFrase(texto, nomeDoElemento(el))) return;
    const antes = el.getAttribute("aria-describedby");
    el.setAttribute("aria-describedby", antes ? `${antes} ${id}` : id);
    return () => {
      if (antes === null) el.removeAttribute("aria-describedby");
      else el.setAttribute("aria-describedby", antes);
    };
  }, [dica]);

  if (!dica) return null;
  return (
    <CartaoFlutuante
      key={`${dica.id}-${dica.aoLado ? "lado" : "baixo"}`}
      id={dica.id}
      papel="tooltip"
      classe="ap-dica"
      ancora={dica.ancora}
      aoFechar={() => {
        aberta.current = null;
        setDica(null);
      }}
      leve={!dica.aoLado}
      aoLado={dica.aoLado ?? undefined}
      aEsquerda={!!dica.el.closest(`[${ATRIBUTO_DICA_A_ESQUERDA}]`)}
    >
      {dica.texto}
    </CartaoFlutuante>
  );
}
