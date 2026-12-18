// Para onde vai o Ctrl+Z (e o Ctrl+Y) fora do texto (R6k-2).
//
// No texto, o próprio editor cuida (historico-unico.ts). Fora dele, a tela do trabalho decide:
// - num campo de texto (uma busca, um formulário, o nome), o Ctrl+Z é o do campo;
// - num campo com lista em que a pessoa não escreveu nada desde que ele recebeu o foco (ou desde o último Enter), como o
//   Tamanho da barra ou a Margem das Configurações, o Ctrl+Z desfaz a escolha feita nele: vai para o histórico único;
// - na Abertura, o histórico é o dela (ela já cuidou da tecla, e esta função nem é chamada);
// - com a janela Configurações aberta, só o que foi mudado desde que ela abriu (nunca o texto escondido atrás dela);
// - com outra janela aberta, nada (o que está atrás dela não muda);
// - no resto (um botão, a janelinha do ⚙, a Estrutura, a Prévia), o histórico único.

export type DestinoDoCtrlZ = "campo" | "texto" | "historico" | "janela" | "nada";

/** Um campo em que se escreve (a tecla é dele). */
function ehCampo(el: Element): boolean {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) return !["button", "checkbox", "radio", "range", "color", "submit", "reset"].includes(el.type);
  return false;
}

/**
 * Para onde vai o Ctrl+Z que chegou em `alvo`. `sujo`: a pessoa escreveu no campo com lista desde que ele recebeu o foco.
 * `janela`: a janela aberta agora (a peça Janela, `aria-modal`), se houver.
 */
export function destinoDoCtrlZ(alvo: Element | null, sujo: boolean, janela: Element | null): DestinoDoCtrlZ {
  const noTexto = !!alvo?.closest(".ProseMirror, [contenteditable='true']");
  const campo = !!alvo && ehCampo(alvo);
  const listaLimpa = campo && alvo?.getAttribute("role") === "combobox" && !sujo;
  if (janela) {
    if (noTexto || (campo && !listaLimpa)) return "campo";
    if (!janela.querySelector(".cfg-janela")) return campo ? "campo" : "nada";
    return "janela";
  }
  if (noTexto) return "texto";
  if (campo && !listaLimpa) return "campo";
  return "historico";
}

/**
 * Liga o Ctrl+Z e o Ctrl+Y de fora do texto. `andar` recebe o destino ("historico" ou "janela") e a ação. Devolve a
 * função que desliga.
 */
export function ligarAsTeclasDoHistorico(andar: (destino: "historico" | "janela", acao: "desfazer" | "refazer") => void): () => void {
  // Os campos com lista em que a pessoa escreveu (o Ctrl+Z volta a ser o do campo até o Enter ou até sair dele).
  const sujos = new WeakSet<EventTarget>();
  const aoEscrever = (ev: Event) => {
    if (ev.target) sujos.add(ev.target);
  };
  const aoSair = (ev: Event) => {
    if (ev.target) sujos.delete(ev.target);
  };
  const aoTeclar = (ev: KeyboardEvent) => {
    if (ev.key === "Enter" && ev.target) {
      sujos.delete(ev.target);
      return;
    }
    if (ev.defaultPrevented || !(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const k = ev.key.toLowerCase();
    const acao = k === "z" || k === "я" ? (ev.shiftKey ? "refazer" : "desfazer") : k === "y" ? "refazer" : null;
    if (!acao) return;
    const alvo = ev.target instanceof Element ? ev.target : null;
    const destino = destinoDoCtrlZ(alvo, !!alvo && sujos.has(alvo), document.querySelector('[aria-modal="true"]'));
    if (destino === "campo" || destino === "texto") return;
    // Com outra janela aberta, nada acontece (nem o desfazer do navegador).
    ev.preventDefault();
    if (destino !== "nada") andar(destino, acao);
  };
  document.addEventListener("input", aoEscrever, true);
  document.addEventListener("focusout", aoSair, true);
  document.addEventListener("keydown", aoTeclar);
  return () => {
    document.removeEventListener("input", aoEscrever, true);
    document.removeEventListener("focusout", aoSair, true);
    document.removeEventListener("keydown", aoTeclar);
  };
}
