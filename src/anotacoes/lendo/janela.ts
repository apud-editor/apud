// A janela do pop-up "Anotar lendo" vista de dentro (R15e): o tamanho, o lugar, o arrastar e o "Colar". Quem faz a conta e mexe nela é
// o programa (src-tauri/src/anotar_lendo.rs). No navegador ela fica parada, e o resto é igual.

import { guardarLugar, lerLugar, type LugarNaTela } from "./rascunhos";

export interface JanelaDoPopUp {
  /** Muda o tamanho, com o canto dela parado, e a mostra se ainda não apareceu. Devolve o canto. */
  arrumar(largura: number, altura: number): Promise<Pick<LugarNaTela, "direita" | "baixo">>;
  arrastar(fase: "pegou" | "moveu" | "soltou"): Promise<void>;
  /** O canto que fica parado, de antes de a janela aparecer. */
  canto(): Pick<LugarNaTela, "direita" | "baixo">;
  fechar(): void;
  mostrarOPrograma(): void;
  /** O texto copiado. Só no clique em "Colar". */
  copiado(): Promise<string>;
}

const copiado = () => navigator.clipboard.readText();

export function janelaDoPrograma(): JanelaDoPopUp {
  const nucleo = import("@tauri-apps/api/core");
  const chamar = async <T>(comando: string, dados?: Record<string, unknown>) => (await nucleo).invoke<T>(comando, dados);
  let lugar = lerLugar();
  return {
    canto: () => lugar ?? { direita: true, baixo: true },
    async arrumar(largura, altura) {
      lugar = await chamar<LugarNaTela>("arrumar_anotar_lendo", { largura, altura, lugar });
      guardarLugar(lugar);
      return lugar;
    },
    async arrastar(fase) {
      const novo = await chamar<LugarNaTela | null>("arrastar_anotar_lendo", { fase });
      if (!novo) return;
      lugar = novo;
      guardarLugar(novo);
    },
    fechar: () => void chamar("fechar_anotar_lendo").catch(() => {}),
    mostrarOPrograma: () => void chamar("mostrar_o_programa").catch(() => {}),
    copiado,
  };
}

export const janelaDoNavegador = (): JanelaDoPopUp => ({
  canto: () => ({ direita: false, baixo: false }),
  arrumar: async () => ({ direita: false, baixo: false }),
  arrastar: async () => {},
  fechar: () => window.close(),
  mostrarOPrograma: () => (window.opener as Window | null)?.focus(),
  copiado,
});
