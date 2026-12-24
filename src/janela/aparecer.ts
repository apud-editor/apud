// A janela do programa só aparece pronta (R18b): ela nasce escondida (src-tauri/tauri.conf.json), e a página avisa quando já se
// desenhou, com a cor do fundo dela. Se a página falhar, o programa a mostra sozinho em 2 s (src-tauri/src/aparecer.rs).
import { invoke } from "@tauri-apps/api/core";
import { rodandoNoPrograma } from "../arquivos/armazenamento";

/** "rgb(28, 28, 28)" em números; null se não for uma cor lisa. */
export function corLida(css: string): [number, number, number] | null {
  const m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(css);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** Quanto se espera pelas letras do programa, em ms: sem elas, o texto trocaria de letra à vista. */
const ESPERA_DAS_LETRAS = 300;

/**
 * A tela está desenhada com este tema: a janela fica com a cor do fundo dela e, na primeira vez, aparece. Chame de novo quando
 * o tema mudar: é a cor que se vê nas bordas enquanto a janela muda de tamanho.
 */
export async function mostrarAJanela(): Promise<void> {
  if (!rodandoNoPrograma) return;
  // Escondida, a página só pede as letras quando alguém pergunta uma medida.
  void document.body.offsetHeight;
  await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, ESPERA_DAS_LETRAS))]);
  await invoke("a_tela_esta_pronta", { cor: corLida(getComputedStyle(document.body).backgroundColor) }).catch(() => {});
}
