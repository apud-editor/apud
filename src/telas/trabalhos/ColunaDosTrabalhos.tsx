// A coluna da esquerda da tela Trabalhos (R21): "Novo trabalho" e "Importar…" no alto, "Todos os trabalhos" e as pastas,
// uma por linha. É a mesma peça da lista da aba Anotações (`.an-lista`, em anotacoes.css), com 256 px. O que está marcado
// é o lugar onde nasce o trabalho novo. Só a lista das pastas rola.

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import Icone from "../../pecas/Icone";
import { quantosTrabalhos, type PastaComContagem } from "../pastas";
import { corDaPasta, type DadosDasPastas } from "./dados-das-pastas";

interface Props {
  total: number;
  contagem: PastaComContagem[];
  dados: DadosDasPastas;
  /** A pasta marcada, ou `null` para "Todos os trabalhos". */
  lugar: string | null;
  /** A pasta que recebe o que se arrasta; `null` é "Todos os trabalhos". */
  alvo: string | null | undefined;
  arrastando: boolean;
  /** A pasta com o ⋯ da coluna aberto. */
  menuDe: string | null;
  vez: string | null;
  lista: RefObject<HTMLUListElement | null>;
  aoNovoTrabalho: () => void;
  aoImportar: () => void;
  aoIr: (pasta: string | null) => void;
  aoNovaPasta: () => void;
  aoMenu: (pasta: string, el: HTMLElement) => void;
  aoFocarPasta: (pasta: string) => void;
  aoTeclar: (e: KeyboardEvent<HTMLUListElement>) => void;
}

export function ColunaDosTrabalhos({ total, contagem, dados, lugar, alvo, arrastando, menuDe, vez, lista, aoNovoTrabalho, aoImportar, aoIr, aoNovaPasta, aoMenu, aoFocarPasta, aoTeclar }: Props) {
  // "Todos os trabalhos" só recebe (e tira da pasta) quando se está dentro de uma.
  const recebe = lugar !== null;
  // Com a barra de rolagem na tela, as linhas das pastas descontam os 12 px dela, para os números ficarem na mesma linha
  // de "Todos os trabalhos" e do "+". Sem a barra, o lugar dela não é reservado.
  const rolo = useRef<HTMLDivElement>(null);
  const [rolando, setRolando] = useState(false);
  useLayoutEffect(() => {
    const el = rolo.current;
    if (!el) return;
    const medir = () => setRolando(el.scrollHeight > el.clientHeight);
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, [contagem.length]);
  return (
    <nav className="an-lista tt-coluna" aria-label="Trabalhos e pastas">
      <div className="an-lista__alto tt-coluna__alto">
        <Botao altura={36} variante="principal" icone="novo" onClick={aoNovoTrabalho}>
          Novo trabalho
        </Botao>
        <Botao altura={36} variante="quieto" icone="importar" onClick={aoImportar}>
          Importar…
        </Botao>
      </div>
      <div className="tt-lugar" data-marcado={lugar === null ? "" : undefined} data-destino={recebe ? "" : undefined} data-alvo={recebe && arrastando && alvo === null ? "" : undefined}>
        <button type="button" className="tt-lugar__abrir" aria-current={lugar === null ? "page" : undefined} aria-label={`Todos os trabalhos, ${quantosTrabalhos(total).toLowerCase()}`} onClick={() => aoIr(null)}>
          <span className="tt-lugar__icone" aria-hidden="true">
            <Icone nome="trabalho" />
          </span>
          <span className="tt-lugar__nome">Todos os trabalhos</span>
          <span className="tt-lugar__quantos" aria-hidden="true">{total}</span>
        </button>
      </div>
      <div className="tt-coluna__grupo">
        <h2 className="an-lista__grupo">Pastas</h2>
        <BotaoDeIcone nome="Nova pasta" icone="novo" altura={28} onClick={aoNovaPasta} />
      </div>
      <div ref={rolo} className="an-lista__rolo" data-rola="" data-rolando={rolando ? "" : undefined}>
        {contagem.length ? (
          <ul ref={lista} className="tt-pastas" aria-label="Pastas" onKeyDown={aoTeclar}>
            {contagem.map(({ pasta: p, quantos }) => {
              const aceso = menuDe === p;
              return (
                <li key={p} className="tt-lugar tt-pasta" data-cartao="" data-marcado={lugar === p ? "" : undefined} data-alvo={alvo === p ? "" : undefined} data-destino={p}>
                  <button
                    type="button"
                    className="tt-lugar__abrir tt-pasta__abrir"
                    data-item={p}
                    tabIndex={p === vez ? 0 : -1}
                    aria-current={lugar === p ? "page" : undefined}
                    aria-label={`${p}, ${quantosTrabalhos(quantos).toLowerCase()}, pasta`}
                    onClick={() => aoIr(p)}
                    onFocus={() => aoFocarPasta(p)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        aoIr(p);
                      }
                    }}
                  >
                    <span className="tt-pasta__icone" data-cor={corDaPasta(dados, p)} aria-hidden="true">
                      <Icone nome="pasta" />
                    </span>
                    {/* A dica repete o nome: só aparece quando ele está cortado (R14c). */}
                    <span className="tt-lugar__nome tt-pasta__nome" data-dica={p}>{p}</span>
                    <span className="tt-lugar__quantos" aria-hidden="true">{quantos}</span>
                  </button>
                  <span className="tt-mais" data-aceso={aceso ? "" : undefined}>
                    <BotaoDeIcone nome={`Mais opções da pasta ${p}`} icone="mais" altura={28} tabIndex={-1} data-mais="" aria-haspopup="menu" aria-expanded={aceso} data-aceso={aceso ? "" : undefined} onClick={(e) => aoMenu(p, e.currentTarget)} />
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <button type="button" className="tt-lugar__abrir tt-coluna__nova" onClick={aoNovaPasta}>
            <span className="tt-lugar__icone" aria-hidden="true">
              <Icone nome="novo" />
            </span>
            <span className="tt-lugar__nome">Nova pasta</span>
          </button>
        )}
      </div>
    </nav>
  );
}
