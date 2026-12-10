// Etapa 3m-2: o menu de estilo do Apud (decisão 25) e o "Transformar em…" do ⚙.
//
// Uma lista só (`ListaDeTipos`) serve aos dois: o nome do tipo à esquerda e o
// atalho à direita, como o "Turn into" do Notion. Na barra, ela abre embaixo do
// botão do tipo (o lugar e o tamanho da lista do sistema que havia antes); no ⚙,
// abre dentro da janelinha. O desenho segue o protótipo: o seletor é uma pílula
// com o nome e uma seta, e o menu tem as mesmas linhas dos menus do cabeçalho.
//
// Teclado: Enter, Espaço ou Seta para baixo abrem o menu do botão e põem o foco
// no tipo de agora; setas, Home e End andam; Enter escolhe; Esc fecha. Com o
// mouse, o editor não perde a seleção (mousedown sem foco). Depois de escolher
// ou fechar, o foco volta para o texto, para a escrita não parar.

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { TIPOS_DO_MENU } from "./blocos";
import { Icone } from "./icones";
import type { TipoDoTransformar } from "./transformar";

interface PropsDaLista {
  /** O tipo do bloco de agora (marcado na lista), se for um desses. */
  tipoAtual: TipoDoTransformar | null;
  aoEscolher: (para: TipoDoTransformar) => void;
  aoFechar: () => void;
  /** Põe o foco do teclado no tipo de agora ao abrir (quando o menu foi aberto pelo teclado). */
  comFoco: boolean;
  classe?: string;
  rotulo: string;
}

export function ListaDeTipos({ tipoAtual, aoEscolher, aoFechar, comFoco, classe = "", rotulo }: PropsDaLista) {
  const itens = useRef<(HTMLButtonElement | null)[]>([]);
  const inicial = Math.max(0, TIPOS_DO_MENU.findIndex((t) => t.para === tipoAtual));
  const [ativo, setAtivo] = useState(inicial);

  useEffect(() => {
    if (comFoco) itens.current[inicial]?.focus();
    // Só ao abrir.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ir = (i: number) => {
    const n = TIPOS_DO_MENU.length;
    const j = (i + n) % n;
    setAtivo(j);
    itens.current[j]?.focus();
  };

  return (
    <div
      className={`lista-de-tipos ${classe}`.trim()}
      role="menu"
      aria-label={rotulo}
      data-ajustes=""
      onKeyDown={(ev) => {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          ir(ativo + 1);
        } else if (ev.key === "ArrowUp") {
          ev.preventDefault();
          ir(ativo - 1);
        } else if (ev.key === "Home") {
          ev.preventDefault();
          ir(0);
        } else if (ev.key === "End") {
          ev.preventDefault();
          ir(TIPOS_DO_MENU.length - 1);
        } else if (ev.key === "Escape") {
          // Fecha só o menu; a janelinha do ⚙ (que também fecha com o Esc) fica para o próximo Esc.
          ev.preventDefault();
          ev.stopPropagation();
          aoFechar();
        } else if (ev.key === "Tab") {
          aoFechar();
        }
      }}
    >
      {TIPOS_DO_MENU.map((t, i) => (
        <button
          key={t.para}
          type="button"
          ref={(e) => {
            itens.current[i] = e;
          }}
          role="menuitemradio"
          aria-checked={t.para === tipoAtual}
          aria-keyshortcuts={t.atalho}
          className="mn-item"
          tabIndex={-1}
          // mousedown sem foco: assim o editor não perde a seleção.
          onMouseDown={(ev) => ev.preventDefault()}
          onMouseEnter={() => setAtivo(i)}
          onClick={() => aoEscolher(t.para)}
        >
          <span className="mn-marca" aria-hidden="true" />
          <span className="mn-rotulo">{t.rotulo}</span>
          <span className="mn-atalho">{t.atalho}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * O botão do tipo do bloco na barra (no lugar da lista do sistema): mostra o
 * tipo de agora e abre a lista. Apagado quando o bloco do cursor não muda de tipo
 * (figura, tabela, Espaço).
 */
export function MenuDoTipoNaBarra({ editor, rotulo, tipoAtual, podeMudar }: { editor: EditorTipTap; rotulo: string; tipoAtual: TipoDoTransformar | null; podeMudar: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [comFoco, setComFoco] = useState(false);
  const raiz = useRef<HTMLSpanElement>(null);

  // Clicar fora fecha.
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(ev.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  // O bloco do cursor deixou de poder mudar: o menu se fecha.
  useEffect(() => {
    if (!podeMudar) setAberto(false);
  }, [podeMudar]);

  const abrir = (porTeclado: boolean) => {
    setComFoco(porTeclado);
    setAberto(true);
  };
  const fechar = () => {
    setAberto(false);
    editor.commands.focus();
  };

  return (
    <span className="menu-do-tipo" ref={raiz}>
      <button
        type="button"
        id="tipo-de-bloco"
        className="fb-bloco"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label={`Tipo do bloco: ${rotulo}`}
        title={podeMudar ? "Muda o tipo do bloco, sem perder o texto" : "Este bloco não muda de tipo"}
        disabled={!podeMudar}
        // mousedown, e não click: assim o editor não perde a seleção.
        onMouseDown={(ev) => {
          ev.preventDefault();
          if (!podeMudar) return;
          if (aberto) setAberto(false);
          else abrir(false);
        }}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowDown") {
            ev.preventDefault();
            abrir(true);
          }
        }}
      >
        <span className="fb-bloco-nome">{rotulo}</span>
        <Icone nome="chevronBaixo" tamanho={14} />
      </button>
      {aberto && (
        <ListaDeTipos
          rotulo="Tipo do bloco"
          tipoAtual={tipoAtual}
          comFoco={comFoco}
          aoFechar={fechar}
          aoEscolher={(para) => {
            setAberto(false);
            editor.chain().focus().transformarBloco(para).run();
          }}
        />
      )}
    </span>
  );
}

/**
 * O "Transformar em…" da janelinha do ⚙: um botão que abre a lista dentro da janelinha. `depois` são os botões que
 * ficam na mesma linha (mover o bloco, 17e-B); a lista aberta ocupa a linha de baixo.
 */
export function TransformarEm({
  tipoAtual,
  aoEscolher,
  depois,
  children,
}: {
  tipoAtual: TipoDoTransformar | null;
  aoEscolher: (para: TipoDoTransformar) => void;
  depois?: ReactNode;
  children?: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const [comFoco, setComFoco] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <div className="transformar-em janelinha-acoes" role="group" aria-label={depois ? "Transformar e mudar de lugar" : "Transformar em"}>
      <button
        ref={botao}
        type="button"
        className={`btn ${aberto ? "on" : ""}`}
        aria-haspopup="menu"
        aria-expanded={aberto}
        title="Muda o tipo deste bloco, sem perder o texto"
        onClick={(ev) => {
          // Com o teclado (detail 0), o foco entra na lista; com o mouse, fica onde estava.
          setComFoco(ev.detail === 0);
          setAberto((v) => !v);
        }}
      >
        Transformar em…
        <Icone nome="chevronBaixo" tamanho={14} />
      </button>
      {depois}
      {children}
      {aberto && (
        <ListaDeTipos
          rotulo="Transformar em"
          classe="na-janelinha"
          tipoAtual={tipoAtual}
          comFoco={comFoco}
          aoFechar={() => {
            setAberto(false);
            botao.current?.focus();
          }}
          aoEscolher={aoEscolher}
        />
      )}
    </div>
  );
}
