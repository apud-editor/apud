// Levar as obras para outro programa (5f-4b): o botão "Levar…" com os três formatos.
//
// Escolha do Francisco (06/12/2026): um botão só, e o menuzinho pergunta o formato: CSL-JSON ("não perde
// nada"), BibTeX ou RIS. Depois abre a janela "Salvar como" do Windows. Leva todas as obras do lugar: as do
// trabalho (na gaveta) ou as da biblioteca (no Painel). As contas estão em src/trazer; aqui só se liga.

import { useEffect, useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { arquivosDeObras } from "../arquivos/armazenamento";
import { DADOS_DO_FORMATO, FORMATOS_DE_OBRAS, textoParaLevar, type FormatoDeObras } from "../trazer/arquivo";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { primeiroItem, proximoItem, ultimoItem, type ItemDeMenu } from "./menus";

interface Props {
  obras: readonly Referencia[];
  /** O nome do arquivo, sem a extensão ("Biblioteca do Apud", ou o nome do trabalho). */
  nomeDoArquivo: string;
  /** Para onde vai a frase "Levei N obras para …" (quem usa mostra onde quiser). */
  aoAvisar: (aviso: { tipo: "feito" | "erro"; texto: string }) => void;
  /** O botão grande, como os do alto da Biblioteca do Painel (na gaveta, o botão é o pequeno). */
  grande?: boolean;
  /** Só os testes trocam: quem grava o arquivo. */
  levar?: (nomeSugerido: string, texto: string) => Promise<string | null>;
}

/** Os formatos como itens de menu: o teclado anda por eles com as mesmas contas dos outros menus. */
const ITENS: ItemDeMenu[] = FORMATOS_DE_OBRAS.map((f) => ({ tipo: "acao", id: f, rotulo: DADOS_DO_FORMATO[f].nome, aoEscolher: () => {} }));

/**
 * O menuzinho de formatos (separado para os testes desenharem aberto). Como nos outros menus (M-51), os itens ficam fora
 * da ordem do Tab: as setas andam por eles, e quem usa o teclado sai com o Esc ou com o Tab.
 */
export function MenuDeFormatos({ aoEscolher, itensRef }: { aoEscolher: (f: FormatoDeObras) => void; itensRef?: React.MutableRefObject<(HTMLButtonElement | null)[]> }) {
  return (
    <div className="menu-levar" role="menu" aria-label="Formato do arquivo">
      {FORMATOS_DE_OBRAS.map((f, i) => (
        <button
          key={f}
          type="button"
          role="menuitem"
          tabIndex={-1}
          className="menu-levar-item"
          ref={(e) => {
            if (itensRef) itensRef.current[i] = e;
          }}
          onClick={() => aoEscolher(f)}
        >
          <b>{DADOS_DO_FORMATO[f].nome}</b>
          <span className="dica-form">{DADOS_DO_FORMATO[f].frase}</span>
        </button>
      ))}
    </div>
  );
}

const plural = (n: number) => (n === 1 ? "1 obra" : `${n} obras`);

export default function LevarObras({ obras, nomeDoArquivo, aoAvisar, grande, levar = arquivosDeObras.levar }: Props) {
  const [aberto, setAberto] = useState(false);
  const [levando, setLevando] = useState(false);
  const espera = useEspera(levando);
  const raiz = useRef<HTMLSpanElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const itens = useRef<(HTMLButtonElement | null)[]>([]);
  /** O item com o foco (-1: o foco está no botão). */
  const [item, setItem] = useState(-1);

  useEffect(() => {
    if (aberto && item >= 0) itens.current[item]?.focus();
  }, [aberto, item]);

  // Clicar fora fecha, como nos outros menus.
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(ev.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  const abrir = (foco: "primeiro" | "ultimo" | "nenhum") => {
    setAberto(true);
    setItem(foco === "primeiro" ? primeiroItem(ITENS) : foco === "ultimo" ? ultimoItem(ITENS) : -1);
  };
  const fechar = (devolver: boolean) => {
    setAberto(false);
    setItem(-1);
    if (devolver) botao.current?.focus();
  };
  /** O teclado, com o foco no botão ou em qualquer item: as setas andam, o Esc fecha e devolve o foco ao botão. */
  const aoApertar = (ev: React.KeyboardEvent) => {
    if (!aberto) {
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        abrir(ev.key === "ArrowDown" ? "primeiro" : "ultimo");
      }
      return;
    }
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      setItem(proximoItem(ITENS, item, ev.key === "ArrowDown" ? 1 : -1));
    } else if (ev.key === "Home") {
      ev.preventDefault();
      setItem(primeiroItem(ITENS));
    } else if (ev.key === "End") {
      ev.preventDefault();
      setItem(ultimoItem(ITENS));
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      fechar(true);
    } else if (ev.key === "Tab") {
      fechar(false);
    }
  };

  const escolher = async (formato: FormatoDeObras) => {
    fechar(false);
    setLevando(true);
    try {
      const texto = await textoParaLevar(formato, obras);
      const onde = await levar(`${nomeDoArquivo}${DADOS_DO_FORMATO[formato].extensao}`, texto);
      // Cancelou a janela "Salvar como": não houve nada para contar.
      if (onde) aoAvisar({ tipo: "feito", texto: `Levei ${plural(obras.length)} em ${DADOS_DO_FORMATO[formato].nome} para ${onde}.${formato === "csl-json" ? "" : " Alguns dados só o CSL-JSON guarda."}` });
    } catch (e) {
      aoAvisar({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui levar as obras." });
    } finally {
      setLevando(false);
    }
  };

  return (
    <span className="levar-obras" ref={raiz} onKeyDown={aoApertar}>
      <button
        ref={botao}
        type="button"
        className={`btn ${grande ? "grande" : ""}`}
        style={grande ? undefined : { minHeight: 32 }}
        disabled={obras.length === 0 || levando}
        title={obras.length === 0 ? "Ainda não há obras para levar" : "Levar as obras para o Zotero, o Mendeley ou outro programa"}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => (aberto ? fechar(false) : abrir("nenhum"))}
      >
        Levar…
      </button>
      {(levando || espera.visivel) && (
        <span className="dica-form" role="status">
          <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
          Preparando o arquivo
        </span>
      )}
      {aberto && <MenuDeFormatos aoEscolher={escolher} itensRef={itens} />}
    </span>
  );
}
