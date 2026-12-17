// A barra do alto da tela Trabalhos (R6f): 60 px, em `superficie`, com a `sombra-topo` embaixo. A colmeia (o logo) volta
// para a tela Trabalhos; as três abas (Trabalhos, Modelos, Biblioteca); e, no canto, o ícone das Preferências, discreto,
// sem texto (R3e: três controles deslizantes, que não se confundem com o ⚙ dos blocos).
//
// O que as Preferências abrem é da R6h (a janela de 600 px). Até lá, o ícone abre uma janelinha com o que a barra de
// antes tinha à vista (o tema) e o que estava no pé da tela (a pasta dos trabalhos, "Abrir a pasta" e "Sobre o Apud"):
// nada some sem lugar.

import { useRef, useState } from "react";
import { rodandoNoPrograma } from "../../arquivos/armazenamento";
import { Logo } from "../../marca/Marca";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import { Janelinha } from "../../pecas/Janelinha";
import { ESCOLHAS_DE_TEMA, type EscolhaDeTema } from "../../tema/tema";

export type Aba = "trabalhos" | "modelos" | "biblioteca";

const ABAS: [Aba, string][] = [
  ["trabalhos", "Trabalhos"],
  ["modelos", "Modelos"],
  ["biblioteca", "Biblioteca"],
];

interface Props {
  aba: Aba;
  aoEscolherAba: (aba: Aba) => void;
  /** A colmeia: volta para a tela Trabalhos, fora das pastas. */
  aoIrParaOInicio: () => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** Onde ficam os trabalhos, para mostrar à pessoa. */
  pasta: string;
  aoMostrarAPasta: () => void;
  aoAbrirSobre: () => void;
}

export function BarraDoAlto({ aba, aoEscolherAba, aoIrParaOInicio, temaEscolhido, aoEscolherTema, pasta, aoMostrarAPasta, aoAbrirSobre }: Props) {
  const [preferencias, setPreferencias] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <header className="tt-barra" data-tauri-drag-region>
      <button type="button" className="tt-barra__colmeia" aria-label="Ir para o início" title="Ir para o início" onClick={aoIrParaOInicio}>
        <Logo altura={28} />
      </button>
      <nav className="tt-barra__abas" aria-label="Partes do Apud">
        {ABAS.map(([id, rotulo]) => (
          <button key={id} type="button" className="tt-barra__aba" aria-current={aba === id ? "page" : undefined} onClick={() => aoEscolherAba(id)}>
            {rotulo}
          </button>
        ))}
      </nav>
      <span className="tt-barra__resto" data-tauri-drag-region />
      <BotaoDeIcone ref={botao} nome="Preferências" icone="preferencias" ligado={preferencias} onClick={() => setPreferencias((a) => !a)} />
      {preferencias ? (
        <Janelinha nome="Preferências" titulo="Preferências" ancora={botao} largura={340} aoFechar={() => setPreferencias(false)}>
          <div className="tt-preferencias">
            <div className="tt-preferencias__linha">
              <span className="tt-preferencias__nome">Tema</span>
              <EscolhaEntrePoucas rotulo="Tema do programa" opcoes={ESCOLHAS_DE_TEMA.map((e) => ({ valor: e.valor, rotulo: e.rotulo }))} valor={temaEscolhido} aoMudar={aoEscolherTema} />
            </div>
            <div className="tt-preferencias__bloco">
              <span className="tt-preferencias__nome">Pasta dos trabalhos</span>
              <span className="tt-preferencias__pasta">{pasta}</span>
              {rodandoNoPrograma ? (
                <Botao altura={28} icone="mostrar-na-pasta" onClick={aoMostrarAPasta}>
                  Mostrar na pasta
                </Botao>
              ) : null}
            </div>
            <div className="tt-preferencias__pe">
              <Botao
                variante="quieto"
                altura={28}
                onClick={() => {
                  setPreferencias(false);
                  aoAbrirSobre();
                }}
              >
                Sobre o Apud
              </Botao>
            </div>
          </div>
        </Janelinha>
      ) : null}
    </header>
  );
}
