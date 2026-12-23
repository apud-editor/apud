// A barra do alto da tela Trabalhos (R6f): 60 px, em `superficie`, com a `sombra-topo` embaixo. A colmeia (o logo) volta
// para a tela Trabalhos; as quatro abas (Trabalhos, Modelos, Biblioteca e, desde a R15c, Anotações); e, no canto, o ícone das Preferências, discreto,
// sem texto (R3e: três controles deslizantes, que não se confundem com o ⚙ dos blocos).
//
// O ícone abre a janela "Preferências" (R6h), que mora no Painel.

import { Logo } from "../../marca/Marca";
import { BotaoDeIcone } from "../../pecas/Botao";

export type Aba = "trabalhos" | "modelos" | "biblioteca" | "anotacoes";

const ABAS: [Aba, string][] = [
  ["trabalhos", "Trabalhos"],
  ["modelos", "Modelos"],
  ["biblioteca", "Biblioteca"],
  ["anotacoes", "Anotações"],
];

interface Props {
  aba: Aba;
  aoEscolherAba: (aba: Aba) => void;
  /** A colmeia: volta para a tela Trabalhos, fora das pastas. */
  aoIrParaOInicio: () => void;
  /** As Preferências estão abertas (o ícone fica ligado). */
  preferencias: boolean;
  aoAbrirPreferencias: () => void;
}

export function BarraDoAlto({ aba, aoEscolherAba, aoIrParaOInicio, preferencias, aoAbrirPreferencias }: Props) {
  return (
    <header className="tt-barra" data-tauri-drag-region>
      <button type="button" className="tt-barra__colmeia" aria-label="Ir para o início" data-dica="Ir para o início" onClick={aoIrParaOInicio}>
        <Logo altura={30} />
      </button>
      <nav className="tt-barra__abas" aria-label="Partes do programa">
        {ABAS.map(([id, rotulo]) => (
          <button key={id} type="button" className="tt-barra__aba" aria-current={aba === id ? "page" : undefined} onClick={() => aoEscolherAba(id)}>
            {rotulo}
            {aba === id && <span className="tt-barra__traco" aria-hidden="true" />}
          </button>
        ))}
      </nav>
      <span className="tt-barra__resto" data-tauri-drag-region />
      <BotaoDeIcone nome="Preferências" icone="preferencias" ligado={preferencias} onClick={aoAbrirPreferencias} />
    </header>
  );
}
