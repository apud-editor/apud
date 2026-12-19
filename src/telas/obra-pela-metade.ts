// A obra pela metade na coluna Referências de um trabalho (R8b; o resto da linha 5 da lista final, pendência 43a).
//
// A mesma regra da janela da Biblioteca (R7u-3): fechar a coluna com uma obra começada e não salva guarda o rascunho e
// mostra "Obra não salva", com "Continuar", que reabre a coluna já no formulário, como estava. Vale para o ✕ e o Alt+R,
// para outro painel aberto no lugar da coluna (a Prévia) e para sair do trabalho: nesse caso, o rascunho espera a volta,
// e a volta avisa. O modo foco e as Configurações não fecham a coluna (ela fica montada, escondida ou por baixo), e o
// formulário continua lá. "Cancelar" descarta; salvar apaga o rascunho; sem nada escrito, a coluna fecha sem aviso.
//
// A coluna (Gaveta.tsx) guarda o rascunho a cada mudança e diz qual formulário tem algo escrito (`aoMudar`); aqui fica
// o que a tela do trabalho faz com isso.

import { useEffect, useRef, useState } from "react";
import { avisar } from "../pecas/Aviso";
import { esquecerAoSair, lembrarAoSair, obraQueFicouAoSair, rascunhoDaObra } from "./obras/rascunho-da-obra";

export const AVISO_DA_OBRA_NAO_SALVA = "Obra não salva";

export interface ObraPelaMetade {
  /** De onde é o rascunho (o trabalho, ou o Editor de modelo). */
  lugar: string;
  /** Para a coluna: o formulário com algo escrito (a chave do rascunho), ou nada. */
  aoMudar: (chave: string | null) => void;
  /** Para a coluna: o rascunho que "Continuar" pediu para reabrir. */
  retomar: { chave: string; n: number } | null;
  /** A pessoa está saindo do trabalho: a obra pela metade espera a volta. */
  aoSair: () => void;
}

export function useObraPelaMetade({ lugar, colunaAberta, abrirAColuna }: { lugar: string; colunaAberta: boolean; abrirAColuna: () => void }): ObraPelaMetade {
  const escrita = useRef<string | null>(null);
  const [retomar, setRetomar] = useState<{ chave: string; n: number } | null>(null);
  const abrir = useRef(abrirAColuna);
  abrir.current = abrirAColuna;
  const lugarAgora = useRef(lugar);
  lugarAgora.current = lugar;

  const continuar = (chave: string) => {
    if (!rascunhoDaObra(chave)) return;
    abrir.current();
    setRetomar((antes) => ({ chave, n: (antes?.n ?? 0) + 1 }));
  };
  const avisarQueNaoSalvou = (chave: string, aoSumir?: () => void) =>
    avisar({ texto: AVISO_DA_OBRA_NAO_SALVA, acoes: [{ rotulo: "Continuar", aoClicar: () => continuar(chave) }], aoSumir });

  // A coluna fechou (o ✕, o Alt+R, outro painel no lugar dela) com uma obra pela metade: o aviso.
  const abertaAntes = useRef(colunaAberta);
  useEffect(() => {
    const antes = abertaAntes.current;
    abertaAntes.current = colunaAberta;
    if (!antes || colunaAberta || !escrita.current) return;
    const chave = escrita.current;
    escrita.current = null;
    avisarQueNaoSalvou(chave);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colunaAberta]);

  // A volta ao trabalho, depois de sair com uma obra pela metade: o mesmo aviso. Ele sai da tela com o trabalho; o que
  // ficou lembrado só se esquece quando a pessoa o vê sumir ou continua.
  useEffect(() => {
    const chave = obraQueFicouAoSair(lugar);
    if (!chave) return;
    return avisarQueNaoSalvou(chave, () => esquecerAoSair(lugarAgora.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    lugar,
    aoMudar: (chave) => void (escrita.current = chave),
    retomar,
    aoSair: () => {
      if (escrita.current) lembrarAoSair(lugarAgora.current, escrita.current);
    },
  };
}
