// A janela do pop-up "Anotar lendo" vista de dentro (R15e): o lugar, o recorte, o arrastar e o "Colar". Quem faz a conta e mexe nela é
// o programa (src-tauri/src/anotar_lendo.rs). No navegador ela fica parada, e o resto é igual.

import type { Area, Posta } from "./lugar";
import { guardarLugar, lerLugar, type LugarNaTela } from "./rascunhos";

export interface JanelaDoPopUp {
  /** Diz onde o cartão está desenhado (a partir do canto parado): só ali a janela recebe o mouse, e com isso ela aparece, se ainda não
   * apareceu. Nulo: só pergunta onde desenhar. Ninguém espera por esta resposta para mover o cartão. */
  arrumar(cartao: Area | null): Promise<Posta>;
  /** Ao soltar, `cartao` vai a partir do canto da janela, e volta o canto que passa a ficar parado. `muda`: a janela ainda vai andar
   * até lá, no próximo `arrumar`. */
  arrastar(fase: "pegou" | "moveu" | "soltou", cartao?: Area): Promise<(Posta & { muda: boolean }) | null>;
  /** O que já se sabe antes de perguntar. */
  posta(): Posta | null;
  fechar(): void;
  mostrarOPrograma(): void;
  /** O texto copiado. Só no clique em "Colar". */
  copiado(): Promise<string>;
}

const copiado = () => navigator.clipboard.readText();

type PostaDoPrograma = Pick<Posta, "ancora" | "livre" | "cabe"> & { lugar: LugarNaTela; muda: boolean };

export function janelaDoPrograma(): JanelaDoPopUp {
  const nucleo = import("@tauri-apps/api/core");
  const chamar = async <T>(comando: string, dados?: Record<string, unknown>) => (await nucleo).invoke<T>(comando, dados);
  let lugar = lerLugar();
  /** Os pedidos podem chegar fora de ordem: o programa fica com o mais novo. */
  let vez = 0;
  const daqui = ({ lugar: novo, ...p }: PostaDoPrograma) => {
    if (JSON.stringify(novo) !== JSON.stringify(lugar)) guardarLugar(novo);
    lugar = novo;
    return { ...p, direita: novo.direita, baixo: novo.baixo };
  };
  return {
    posta: () => null,
    arrumar: async (cartao) => daqui(await chamar<PostaDoPrograma>("arrumar_anotar_lendo", { vez: ++vez, lugar, cartao })),
    async arrastar(fase, cartao) {
      const p = await chamar<PostaDoPrograma | null>("arrastar_anotar_lendo", { fase, cartao });
      return p && daqui(p);
    },
    fechar: () => void chamar("fechar_anotar_lendo").catch(() => {}),
    mostrarOPrograma: () => void chamar("mostrar_o_programa").catch(() => {}),
    copiado,
  };
}

const PARADA: Posta = { direita: false, baixo: false, ancora: [0, 0], livre: null, cabe: null };
export const janelaDoNavegador = (): JanelaDoPopUp => ({
  posta: () => PARADA,
  arrumar: async () => PARADA,
  arrastar: async () => null,
  fechar: () => window.close(),
  mostrarOPrograma: () => (window.opener as Window | null)?.focus(),
  copiado,
});
