// A janelinha do idioma de um trecho (3n-4d), embaixo do trecho, na peça `Janelinha` (R6m-1): escolher um dos seis idiomas
// marca o trecho na hora; "Tirar a marca" desmarca; Esc, o ✕ ou um clique fora fecham sem mudar nada. Os seis idiomas são
// uma lista (a peça `Menu`, parada dentro da janelinha): o idioma de agora vem marcado (✓) e com o foco.

import { useLayoutEffect, useMemo, useRef } from "react";
import { Botao } from "../pecas/Botao";
import { Janelinha } from "../pecas/Janelinha";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { noPonto } from "../pecas/posicao";
import { IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import type { TrechoDoIdioma } from "./idioma-na-tela";
import { Teclas } from "./Teclas";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";

interface Props {
  estado: EstadoDaMarcaDoIndice<TrechoDoIdioma>;
  /** O trecho no texto: a janelinha abre embaixo dele e anda com ele quando a tela rola. */
  ancora?: () => Element | null;
  aoEscolher: (codigo: string) => void;
  aoTirar: () => void;
  /** Fecha sem mudar nada. */
  aoFechar: () => void;
}

export default function JanelinhaDoIdioma({ estado, ancora, aoEscolher, aoTirar, aoFechar }: Props) {
  const trecho = estado.trecho!;
  const corpo = useRef<HTMLDivElement>(null);
  // Escolher uma linha fecha o menu da peça antes de a escolha chegar aqui: um clique na lista não é um Esc.
  const clicou = useRef(false);
  useUmaJanelinhaPorVez(aoFechar);

  // A janelinha abre embaixo do trecho (o elemento dele); sem ele (os testes), no ponto que a tela deu.
  const elemento = ancora?.() ?? null;
  const ancoraDaPeca = useMemo(() => (elemento ? { current: elemento } : noPonto(estado.posicao?.x ?? 200, (estado.posicao?.y ?? 206) - 6)), [elemento, estado.posicao]);

  // O foco começa no idioma que o trecho já tem; sem marca, no primeiro da lista. (A Janelinha dá o foco a quem leva `data-foco-inicial`.)
  useLayoutEffect(() => {
    const linha = corpo.current?.querySelector<HTMLElement>("[data-marcado]") ?? corpo.current?.querySelector<HTMLElement>("[data-linha]");
    linha?.setAttribute("data-foco-inicial", "");
  }, []);

  const itens = useMemo<ItemDoMenu[]>(
    () => IDIOMAS_DO_APUD.map((i) => ({ tipo: "item", id: i.codigo, rotulo: i.nome, marcado: trecho.idioma === i.codigo, aoEscolher: () => aoEscolher(i.codigo) })),
    // `aoEscolher` muda a cada desenho, mas só importa na hora do clique
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trecho.idioma],
  );

  return (
    <Janelinha nome="Idioma do trecho" titulo="Idioma do trecho" ancora={ancoraDaPeca} largura={300} aoFechar={aoFechar}>
      <div ref={corpo} className="jx-corpo">
        <p className="jx-trecho">
          <span className="jx-rotulo">Trecho</span> “{trecho.texto.length > 60 ? `${trecho.texto.slice(0, 60)}…` : trecho.texto}”
        </p>
        <div onClickCapture={() => (clicou.current = true)}>
          <Menu
            rotulo="Idioma do trecho"
            itens={itens}
            ancora={ancoraDaPeca}
            aoFechar={() => {
              if (!clicou.current) aoFechar();
            }}
            emPalco
          />
        </div>
        {trecho.idioma && (
          <div className="jx-acoes">
            <Botao variante="quieto" altura={28} onClick={aoTirar}>
              Tirar a marca
            </Botao>
          </div>
        )}
        <Teclas className="arroba-teclas" dicas={[["↑ ↓", "escolhe"], ["Enter", "marca"], ["Esc", "fecha"]]} />
      </div>
    </Janelinha>
  );
}
