// A edição da linha embaixo de um trecho, no próprio lugar (R15c): a página, com os localizadores que as citações aceitam, e, na
// página de um trabalho, a obra. Enter guarda e segue para a linha de baixo; Tab guarda e vai para o comentário; Esc desiste.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { lerLocalizador, textoDoLocalizador } from "../../citacoes/leve";
import type { Localizador } from "../../documento/referencias";
import { Botao } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import Icone from "../../pecas/Icone";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import type { ObraDaAnotacao } from "../modelo";

/** O que fazer com o cursor depois. */
export type DepoisDaEdicao = "linha" | "comentario" | "trecho" | "nada";

interface Props {
  lugar: HTMLElement;
  localizador: Localizador | null;
  /** Na página de um trabalho: "CNDH, 2024", ou nulo se ainda não se disse de que obra é. Sem isto, a obra não se edita aqui. */
  obra?: string | null;
  itensDasObras: (aoEscolher: (obra: ObraDaAnotacao) => void) => ItemDoMenu[];
  aoEscolherAObra: (obra: ObraDaAnotacao) => void;
  /** Guarda a página (`undefined` a tira) e fecha. Nulo: fecha como estava. */
  aoTerminar: (localizador: Localizador | undefined | null, depois: DepoisDaEdicao) => void;
}

export function EdicaoDaLinha({ lugar, localizador, obra, itensDasObras, aoEscolherAObra, aoTerminar }: Props) {
  const [valor, setValor] = useState(() => textoDoLocalizador(localizador ?? undefined));
  const [erro, setErro] = useState<string | null>(null);
  const [menu, setMenu] = useState(obra === null);
  const caixa = useRef<HTMLSpanElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const campo = () => caixa.current?.querySelector<HTMLInputElement>("input") ?? null;

  useEffect(() => {
    if (obra === null) return botao.current?.focus({ preventScroll: true });
    campo()?.focus({ preventScroll: true });
    campo()?.select();
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guardar = (depois: DepoisDaEdicao): boolean => {
    const l = lerLocalizador(valor.replace(/^\s*pp?\.\s*/i, ""));
    if (!l.ok) {
      setErro(l.mensagem);
      return false;
    }
    aoTerminar(l.localizador, depois);
    return true;
  };
  const teclar = (e: KeyboardEvent) => {
    if (menu) return;
    const noCampo = e.target === campo();
    if (e.key === "Escape") aoTerminar(null, "trecho");
    else if (e.key === "Enter" && noCampo) guardar("linha");
    else if (e.key === "Tab" && noCampo && !e.shiftKey) guardar("comentario");
    else if (e.key === "Tab" && e.shiftKey && (!noCampo || obra === undefined)) guardar("trecho");
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return createPortal(
    <span
      ref={caixa}
      className="an-marca__campos"
      onKeyDown={teclar}
      onBlur={(e) => {
        if (menu || caixa.current?.contains(e.relatedTarget as Node | null)) return;
        // Clicar fora guarda o que dá para entender; o que não dá, não muda nada.
        const l = lerLocalizador(valor.replace(/^\s*pp?\.\s*/i, ""));
        aoTerminar(l.ok ? l.localizador : null, "nada");
      }}
    >
      {obra === undefined ? null : (
        <Botao ref={botao} variante="quieto" altura={28} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          {obra ?? "De que obra?"}
          <Icone nome="abrir-lista" tamanho={18} />
        </Botao>
      )}
      <span className="an-marca__nome" aria-hidden="true">
        Página
      </span>
      <CampoDeTexto
        rotulo="Página"
        value={valor}
        onChange={(v) => {
          setValor(v);
          setErro(null);
        }}
        autoComplete="off"
        spellCheck={false}
      />
      {erro ? (
        <span className="an-marca__erro" role="alert">
          {erro}
        </span>
      ) : null}
      {menu ? (
        <Menu
          rotulo="De que obra?"
          busca={{ rotulo: "Buscar obra", dica: obra ? "Buscar obra" : "De que obra?" }}
          itens={itensDasObras((o) => {
            aoEscolherAObra(o);
            requestAnimationFrame(() => campo()?.focus({ preventScroll: true }));
          })}
          ancora={botao}
          largura={308}
          alturaMaxima={332}
          aoFechar={() => setMenu(false)}
        />
      ) : null}
    </span>,
    lugar,
  );
}
