import { useEffect, useRef, useState, type RefObject } from "react";
import { abrirPecaLeve, registrarEsc } from "./camadas";
import type { Ancora } from "./useFlutuar";

type Opcoes = {
  /** Falso na galeria (a peça fica parada no palco): nada se registra. */
  ativa: boolean;
  caixa: RefObject<HTMLElement | null>;
  ancora?: Ancora;
  aoFechar: () => void;
  devolverFoco?: RefObject<HTMLElement | null>;
};

/**
 * O que as peças leves (menu, janelinha, dica, "?") dividem ao abrir e ao fechar, em um lugar só:
 * - "uma peça leve por vez": abrir esta fecha a que estava aberta (camadas.ts);
 * - o Esc de fora vai para a peça da frente (camadas.ts);
 * - clicar fora fecha (o botão de onde ela abriu fica de fora: o clique dele alterna);
 * - ao fechar com Esc, ✕ ou escolha, o foco volta para onde estava.
 * A peça está aberta enquanto está montada: quem a usa a desmonta no `aoFechar`.
 */
export function useCamadaLeve({ ativa, caixa, ancora, aoFechar, devolverFoco }: Opcoes) {
  // Onde o foco estava ao abrir: a ele se volta.
  const [origem] = useState<Element | null>(() => (typeof document === "undefined" ? null : document.activeElement));
  const fecharRef = useRef(aoFechar);
  fecharRef.current = aoFechar;

  const fechar = (devolver: boolean) => {
    if (devolver) {
      // O foco volta para onde estava; se estava no corpo da página (um clique que não deu foco ao botão), para o âncora.
      const antes = origem instanceof HTMLElement && origem !== document.body && document.contains(origem) ? origem : null;
      const alvo = devolverFoco?.current ?? antes ?? (ancora && "current" in ancora ? ancora.current : null);
      // Sem rolar (R8e): o lugar a que se volta já estava à vista. Voltar ao texto inteiro (o editor) rolava a folha até o
      // começo dele, e a referência da lista sumia de vista depois do Esc (e o "Continuar" reabria a janelinha fora da tela).
      if (alvo instanceof HTMLElement) alvo.focus({ preventScroll: true });
    }
    fecharRef.current();
  };
  const fecharAgora = useRef(fechar);
  fecharAgora.current = fechar;

  useEffect(() => {
    if (!ativa) return;
    const soltarLeve = abrirPecaLeve(() => fecharRef.current());
    const soltarEsc = registrarEsc(() => fecharAgora.current(true));
    const fora = (ev: MouseEvent) => {
      const alvo = ev.target as Node;
      if (caixa.current?.contains(alvo)) return;
      const el = ancora && "current" in ancora ? ancora.current : null;
      if (el?.contains(alvo)) return;
      fecharAgora.current(false);
    };
    document.addEventListener("mousedown", fora);
    return () => {
      soltarLeve();
      soltarEsc();
      document.removeEventListener("mousedown", fora);
    };
  }, [ativa, caixa, ancora]);

  return { origem, fechar };
}
