// As teclas do navegador embutido (WebView2) que fariam algo por trás do programa (R24): o F5 recarrega a página e leva embora o que
// ainda não foi salvo; o Ctrl+P imprime a tela, e não o trabalho; o F7 pergunta sobre a "navegação por cursor"; o F3 e o Ctrl+G abrem
// outra busca; o Ctrl+J abre os downloads; o Ctrl+H, o histórico; o Ctrl+N abre outra janela; o Ctrl+S salva a página.
//
// Elas não se desligam todas de uma vez no Windows: a mesma chave desliga o Ctrl com a roda e a pinça (zoom-do-navegador.ts). A página
// as segura, em todas as telas e nas duas janelas. Quem usa uma delas no programa (exportar, localizar, negrito) a ouve à parte.

type Tecla = Pick<KeyboardEvent, "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">;

/** Com o Ctrl; o AltGr do teclado brasileiro chega como Ctrl e Alt, e escreve. */
const comCtrl = (t: Tecla) => (t.ctrlKey || t.metaKey) && !t.altKey;

/** Ninguém no programa usa: seguradas antes de todos. */
const semDono = (t: Tecla) => t.code === "F5" || t.code === "F7" || (comCtrl(t) && (t.code === "KeyR" || t.code === "KeyJ"));

/** Têm uso no programa: seguradas por último, porque o editor de texto não atende uma tecla que já foi recusada. */
const COM_DONO = new Set(["KeyP", "KeyG", "KeyN"]);
const COM_DONO_SEM_SHIFT = new Set(["KeyF", "KeyH", "KeyO", "KeyS"]);
const comDono = (t: Tecla) => t.code === "F3" || (comCtrl(t) && (COM_DONO.has(t.code) || (!t.shiftKey && COM_DONO_SEM_SHIFT.has(t.code))));

/** Devolve como parar de segurar. */
export function segurarAsTeclasDoNavegador(janela: Window = window): () => void {
  const antes = (ev: KeyboardEvent) => {
    if (semDono(ev)) ev.preventDefault();
  };
  const depois = (ev: KeyboardEvent) => {
    if (comDono(ev)) ev.preventDefault();
  };
  janela.addEventListener("keydown", antes, true);
  janela.addEventListener("keydown", depois);
  return () => {
    janela.removeEventListener("keydown", antes, true);
    janela.removeEventListener("keydown", depois);
  };
}
