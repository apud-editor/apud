// O zoom do navegador de dentro do programa (WebView2) aumentaria o programa inteiro: a barra, os menus, as janelas. Quem cresce é só
// o texto (R20b, telas/moldura/useGestosDoZoom.ts).
//
// Ele não pode ser desligado no Windows: com ele desligado, a pinça do touchpad é jogada fora antes de chegar aqui, e o texto não
// cresce. Por isso fica ligado (`zoomHotkeysEnabled`, em tauri.conf.json), e a página recusa o que ele faria, em qualquer tela. O gesto
// e a tecla continuam chegando a quem os usa. A pinça na tela de toque é recusada pelo estilo (`touch-action`, em moldura.css).

const TECLAS = new Set(["+", "=", "-", "_", "0"]);

/** A pinça do touchpad chega como a roda com o Ctrl. */
const naRoda = (ev: WheelEvent) => {
  if (ev.ctrlKey) ev.preventDefault();
};

const naTecla = (ev: KeyboardEvent) => {
  // O AltGr do teclado brasileiro chega como Ctrl e Alt: ele escreve, e não muda o tamanho.
  if (ev.ctrlKey && !ev.altKey && TECLAS.has(ev.key)) ev.preventDefault();
};

/** Antes de todos (`capture`): quem parar o evento no caminho não deixa o zoom passar. Devolve como parar de recusar. */
export function recusarOZoomDoNavegador(janela: Window = window): () => void {
  janela.addEventListener("wheel", naRoda, { capture: true, passive: false });
  janela.addEventListener("keydown", naTecla, true);
  return () => {
    janela.removeEventListener("wheel", naRoda, true);
    janela.removeEventListener("keydown", naTecla, true);
  };
}
