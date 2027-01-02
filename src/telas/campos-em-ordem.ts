// Uma regra só para andar pelos campos da Abertura e dos dados do trabalho (R27o-6, item 44): o Tab vai ao campo seguinte, o
// Shift+Tab volta, e o Enter também avança onde o campo é de uma linha. Os botões do caminho (a alça, o ⚙, o "+", o "?", subir e
// descer) ficam de fora: antes, entre a capa e a folha de rosto, eram seis paradas.
//
// Como chegar aos botões pelo teclado: na Abertura, Esc e depois Tab (a regra do texto, R24). Subir e descer uma linha da banca, das
// afiliações e dos autores é o Alt+↑ e o Alt+↓, como nos blocos do texto. Os botões que põem ou abrem alguma coisa ("+ Membro", a linha
// "Folha de aprovação" das Configurações) são paradas: levam `data-parada`.

import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import { flushSync } from "react-dom";

const CAMPO = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), [contenteditable="true"], .ab-celula-estatica';
/** O dado fechado de uma folha (abre ao chegar nele) e os botões que são paradas. */
const PARADA = `${CAMPO}, button.ab-peca:not(.logo), [data-parada]:not([disabled])`;
const LINHA_QUE_SE_MOVE = ".mb-membro, .mb-linha, .linha-afiliacao, .dd-autor";
const AVANCAR = "apud:avancar";

interface Pedido {
  sentido: 1 | -1;
  /** Guarda o que está aberto antes de sair. `false`: foi recusado, e ninguém sai do lugar. */
  guardar?: () => boolean;
}

/** As paradas de uma área, na ordem da tela. */
export function paradasDosCampos(area: HTMLElement): HTMLElement[] {
  return Array.from(area.querySelectorAll<HTMLElement>(PARADA)).filter((el) => !el.closest("[hidden], [inert]") && !el.parentElement?.closest('[contenteditable="true"]'));
}

/** A parada vizinha de `de` (um campo, ou a caixa com todos os de um dado). Null: não há. */
export function paradaVizinha(area: HTMLElement, de: HTMLElement, sentido: 1 | -1): HTMLElement | null {
  const todas = paradasDosCampos(area);
  const daqui = todas.flatMap((el, i) => (de.contains(el) ? [i] : []));
  if (!daqui.length) return null;
  return todas[sentido > 0 ? daqui[daqui.length - 1] + 1 : daqui[0] - 1] ?? null;
}

/** Põe o cursor na parada: um dado fechado abre, e de trás para a frente se entra pelo último campo dele. */
export function entrarNaParada(alvo: HTMLElement, sentido: 1 | -1): void {
  if (alvo.matches("button.ab-peca")) {
    const caixa = alvo.parentElement;
    const lugar = caixa ? Array.from(caixa.children).indexOf(alvo) : -1;
    flushSync(() => alvo.click());
    const aberto = caixa?.children[lugar] as HTMLElement | undefined;
    if (!aberto) return;
    if (sentido < 0) Array.from(aberto.querySelectorAll<HTMLElement>(CAMPO)).at(-1)?.focus();
    // Uma banca sem ninguém não tem campo: o cursor fica no "+ Membro". (O campo do título só aparece um instante depois.)
    else if (!aberto.querySelector(".area-do-titulo") && !aberto.contains(document.activeElement)) paradasDosCampos(aberto)[0]?.focus();
    return;
  }
  alvo.focus();
  if (alvo instanceof HTMLTextAreaElement || (alvo instanceof HTMLInputElement && alvo.type === "text")) alvo.setSelectionRange(alvo.value.length, alvo.value.length);
  else (alvo as HTMLElement & { editor?: { commands: { focus: (onde: "end") => void } } }).editor?.commands.focus("end");
}

/** Um campo pede para seguir (o Enter dos campos de uma linha, a folha que acabou). `false`: ninguém em volta dele anda pelos campos. */
export function pedirParaAvancar(de: HTMLElement, sentido: 1 | -1 = 1, guardar?: () => boolean): boolean {
  return !de.dispatchEvent(new CustomEvent<Pedido>(AVANCAR, { bubbles: true, cancelable: true, detail: { sentido, guardar } }));
}

/** Alt+↑ e Alt+↓ na linha de uma pessoa ou de uma afiliação: ela sobe ou desce, e o cursor vai com ela. */
function moverALinha(de: HTMLElement, para: "cima" | "baixo"): boolean {
  const linha = de.closest<HTMLElement>(LINHA_QUE_SE_MOVE);
  const botao = linha?.querySelector<HTMLButtonElement>(`[data-mover="${para}"]`);
  if (!linha || !botao) return false;
  if (botao.disabled) return true;
  const qual = Array.from(linha.querySelectorAll(CAMPO)).indexOf(de);
  const classe = `.${linha.classList[0]}:not(.mb-linha--cabeca)`;
  const lista = linha.parentElement;
  const linhas = () => Array.from(lista?.querySelectorAll<HTMLElement>(classe) ?? []);
  const lugar = linhas().indexOf(linha) + (para === "cima" ? -1 : 1);
  flushSync(() => botao.click());
  linhas()[lugar]?.querySelectorAll<HTMLElement>(CAMPO)[qual]?.focus();
  return true;
}

/**
 * Liga a regra numa área. Devolve o `onKeyDown` dela. `aoAcabar`: depois do último campo, para onde o cursor vai; sem isto, o Tab
 * segue o caminho do navegador.
 */
export function useCamposEmOrdem(area: RefObject<HTMLElement | null>, aoAcabar?: () => void): (ev: KeyboardEvent<HTMLElement>) => void {
  const acabou = useRef(aoAcabar);
  acabou.current = aoAcabar;
  // O Esc que não fechou nada deixa o próximo Tab ir aos botões.
  const sair = useRef(false);

  const andar = (de: HTMLElement, { sentido, guardar }: Pedido): boolean => {
    const el = area.current;
    if (!el) return false;
    const alvo = paradaVizinha(el, de, sentido);
    if (!alvo && !(sentido > 0 && acabou.current)) return false;
    if (guardar) {
      // Contada a partir da ponta para onde se vai, a parada não muda de número quando o campo de agora fecha.
      const conta = (todas: HTMLElement[]) => (sentido > 0 ? [...todas].reverse() : todas);
      const lugar = alvo ? conta(paradasDosCampos(el)).indexOf(alvo) : -1;
      let guardou = false;
      flushSync(() => {
        guardou = guardar();
      });
      if (!guardou) return true;
      const agora = conta(paradasDosCampos(el))[lugar];
      if (agora) {
        entrarNaParada(agora, sentido);
        return true;
      }
    } else if (alvo) {
      entrarNaParada(alvo, sentido);
      return true;
    }
    acabou.current?.();
    return true;
  };
  const andarAgora = useRef(andar);
  andarAgora.current = andar;

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const aoPedir = (ev: Event) => {
      if (!ev.defaultPrevented && andarAgora.current(ev.target as HTMLElement, (ev as CustomEvent<Pedido>).detail)) ev.preventDefault();
    };
    el.addEventListener(AVANCAR, aoPedir);
    return () => el.removeEventListener(AVANCAR, aoPedir);
  }, [area]);

  return (ev) => {
    const alvo = ev.target as HTMLElement;
    // As janelinhas e os menus que a área abre ficam fora dela na tela, mas as teclas deles passam por aqui.
    if (!ev.currentTarget.contains(alvo) || ev.nativeEvent.isComposing) return;
    const saindo = sair.current;
    if (ev.key !== "Shift") sair.current = ev.key === "Escape" && (!ev.defaultPrevented || alvo.isContentEditable);
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || alvo.closest("math-field")) return;
    const campo = alvo.closest<HTMLElement>(`${CAMPO}, [data-parada]`);
    if (!campo) return;
    if (ev.altKey) {
      if ((ev.key === "ArrowUp" || ev.key === "ArrowDown") && moverALinha(campo, ev.key === "ArrowUp" ? "cima" : "baixo")) ev.preventDefault();
      return;
    }
    const avanca = ev.key === "Tab" ? !saindo : ev.key === "Enter" && !ev.shiftKey && campo instanceof HTMLInputElement;
    if (avanca && andar(campo, { sentido: ev.shiftKey ? -1 : 1 })) ev.preventDefault();
  };
}
