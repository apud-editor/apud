import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Botao, BotaoDeIcone } from "./Botao";
import { CampoDeTexto } from "./Campo";
import { EscolhaEntrePoucas } from "./Escolha";
import Icone from "./Icone";
import type { NomeDeIcone } from "./funcoes";
import { useCamadaLeve } from "./useCamadaLeve";
import { useFlutuar, type Ancora } from "./useFlutuar";

export type ItemDoMenu =
  | {
      tipo: "item";
      id: string;
      rotulo: string;
      /** O ícone da função (18 px na linha de menu). */
      icone?: NomeDeIcone;
      /** O atalho, à direita, em `texto-2` ("Alt+T"). */
      atalho?: string;
      /** Uma linha embaixo do nome, em `texto-2` (o título da obra na lista do "@"; R6i). A linha passa a ter duas linhas de altura. */
      detalhe?: string;
      /** A parte do nome em negrito, antes do `rotulo` ("Silva" em "Silva (2019)"; R6i). */
      forte?: string;
      /** Um ícone pequeno à direita, em `texto-2` (a estante: a obra é da biblioteca; R6i). Com `marcaDica`, o que ele quer dizer. */
      marca?: NomeDeIcone;
      marcaDica?: string;
      /** O que a busca do menu procura nesta linha, no lugar do `rotulo` (o autor e o título da obra; R6i). */
      textoDeBusca?: string;
      /** "ir até", à direita, em `destaque`, no lugar do atalho: o que já existe e é único no trabalho. */
      irAte?: boolean;
      /** Uma escolha entre várias: `true` é a linha marcada (fundo `marcado`, letra em `destaque`, peso 600, com o ✓ à
       * direita); `false` é uma das outras. Sem isto, a linha é uma ação. */
      marcado?: boolean;
      /** Com `marcado`: a linha liga e desliga (o menu Exibir), e não é uma entre várias. O leitor de tela a lê como caixa
       * de marcar (R6a). */
      chave?: boolean;
      /** Só para o que apaga ou não tem volta: texto e ícone em `perigo`. */
      perigoso?: boolean;
      desativado?: boolean;
      /** O que se diz ao passar o mouse (por que a linha está apagada, por exemplo), como nos menus de antes (R6a). */
      dica?: string;
      aoEscolher: () => void;
      /** Só para a galeria das peças: força um estado parado ("hover" ou "foco"). */
      forcar?: string;
    }
  /** O nome de um grupo, em maiúsculas pequenas (`letra-etiqueta`). */
  | { tipo: "grupo"; id: string; rotulo: string }
  /** Uma linha fina (`linha`) entre dois grupos. */
  | { tipo: "separador"; id: string };

export type EscopoDoMenu = "todos" | "este";

export type PropsDoMenu = {
  /** O nome do menu para o leitor de tela. */
  rotulo: string;
  /** O id que o campo com lista aponta com aria-controls (só no `papel="lista"`). */
  id?: string;
  itens: ItemDoMenu[];
  /** O botão ou o campo de onde o menu abre, ou o ponto do cursor. */
  ancora: Ancora;
  /** Fechar o menu (quem usa o desmonta). O foco já voltou para onde estava quando isto é chamado. */
  aoFechar: () => void;
  /** A largura do cartão, em px. Sem isto o cartão tem a largura do maior item. */
  largura?: number;
  /** A busca no alto (opcional), com o foco ao abrir. */
  busca?: { rotulo: string; dica?: string };
  /** "Todos os iguais · Só este", no topo, nos campos da barra do modelo. `rotuloDeTodos` troca o primeiro botão ("Todos os parágrafos", "O trabalho
   * todo": o tamanho do parágrafo vale para o texto inteiro, R6k). `soTodos`: só existe "todos" (a lista de referências, o
   * tamanho de um parágrafo ainda sem exceção): o alto diz o que vale, sem escolha. */
  escopo?: { valor: EscopoDoMenu; aoMudar: (valor: EscopoDoMenu) => void; rotuloDeTodos?: string; soTodos?: boolean };
  /** `lista` é o menu do campo com lista: o foco fica no campo, e o ↓ do campo entra na lista (ver Campo.tsx). */
  papel?: "menu" | "lista";
  /** Quem recebe o foco ao fechar. Sem isto, o que tinha o foco quando o menu abriu. */
  devolverFoco?: RefObject<HTMLElement | null>;
  /** O que fica embaixo da lista, parado, fora das linhas (no "@": como a citação sai na norma e a dica das teclas; R6i). */
  rodape?: ReactNode;
  /** Só para a galeria das peças: o menu fica parado no palco, sem calcular a posição. */
  emPalco?: boolean;
  /** Só para a galeria das peças: força um estado parado ("hover" ou "foco"). */
  "data-forcar"?: string;
};

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Os itens que a busca deixa: o nome do grupo e as linhas finas só ficam se sobrar uma linha depois deles. */
export function filtrarItens(itens: ItemDoMenu[], busca: string): ItemDoMenu[] {
  const q = semAcento(busca.trim());
  if (!q) return itens;
  const sobra: ItemDoMenu[] = [];
  let cabecalho: ItemDoMenu | null = null;
  for (const it of itens) {
    if (it.tipo === "grupo" || it.tipo === "separador") {
      cabecalho = it;
      continue;
    }
    if (!semAcento(it.textoDeBusca ?? it.rotulo).includes(q)) continue;
    if (cabecalho) {
      // A linha fina só entra entre dois grupos de linhas; o nome do grupo entra sempre.
      if (cabecalho.tipo === "grupo" || sobra.length) sobra.push(cabecalho);
      cabecalho = null;
    }
    sobra.push(it);
  }
  return sobra;
}

/** O menu: um cartão que abre embaixo do botão (ou do cursor) e não sai da janela. As setas andam, Enter escolhe, Esc
 * fecha e devolve o foco, clicar fora fecha. Quem usa o monta quando abre e o desmonta no `aoFechar`. */
export function Menu({ rotulo, id, itens, ancora, aoFechar, largura, busca, escopo, papel = "menu", devolverFoco, rodape, emPalco, "data-forcar": forcar }: PropsDoMenu) {
  const caixa = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");
  const visiveis = useMemo(() => filtrarItens(itens, texto), [itens, texto]);
  const algumIcone = visiveis.some((i) => i.tipo === "item" && i.icone);

  useFlutuar({ aberta: true, ancora, caixa, folga: 4, largura, igualarAoAncora: papel === "lista" && !escopo, parada: emPalco });

  const linhas = () => Array.from(caixa.current?.querySelectorAll<HTMLElement>("[data-linha]:not([aria-disabled])") ?? []);
  const { origem, fechar } = useCamadaLeve({ ativa: !emPalco, caixa, ancora, aoFechar, devolverFoco });

  // O foco entra: na busca, ou na primeira linha. (O menu do campo com lista deixa o foco no campo.)
  useEffect(() => {
    if (papel === "lista" || emPalco) return;
    if (busca) caixa.current?.querySelector<HTMLElement>("input")?.focus();
    else linhas()[0]?.focus();
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A lista de um campo (a "/") marca a linha pelas setas do campo: a linha marcada fica à vista.
  const marcadaAgora = visiveis.find((i) => i.tipo === "item" && i.marcado)?.id;
  useEffect(() => {
    if (papel !== "lista" || !marcadaAgora) return;
    caixa.current?.querySelector<HTMLElement>("[data-marcado]")?.scrollIntoView?.({ block: "nearest" });
  }, [papel, marcadaAgora]);

  const andar = (de: number, passo: 1 | -1) => {
    const l = linhas();
    if (!l.length) return;
    l[(de + passo + l.length) % l.length]?.focus();
  };

  const aoApertar = (e: KeyboardEvent<HTMLDivElement>) => {
    const alvo = e.target as HTMLElement;
    const l = linhas();
    const nasLinhas = l.indexOf(alvo);
    const naBusca = alvo.tagName === "INPUT";
    const noEscopo = !!alvo.closest("[data-escopo]");
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      fechar(true);
    } else if (e.key === "Tab") {
      // Tab sai do menu e o fecha; só o "Todos os iguais · Só este" fica antes das linhas, na ordem do Tab.
      if (noEscopo && !e.shiftKey && l[0]) {
        e.preventDefault();
        l[0].focus();
      } else if (e.shiftKey && escopo && (nasLinhas === 0 || (nasLinhas < 0 && naBusca))) {
        e.preventDefault();
        caixa.current?.querySelector<HTMLElement>('[data-escopo] [role="radio"][tabindex="0"]')?.focus();
      } else fechar(false);
    } else if (noEscopo) {
      // As setas da escolha entre poucas são dela.
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (naBusca) l[0]?.focus();
      else andar(nasLinhas, 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (naBusca) return;
      if (nasLinhas === 0 && busca) caixa.current?.querySelector<HTMLElement>("input")?.focus();
      else if (nasLinhas === 0 && papel === "lista") (devolverFoco?.current ?? (origem as HTMLElement | null))?.focus();
      else andar(nasLinhas, -1);
    } else if (e.key === "Home" && !naBusca) {
      e.preventDefault();
      l[0]?.focus();
    } else if (e.key === "End" && !naBusca) {
      e.preventDefault();
      l[l.length - 1]?.focus();
    } else if (e.key === "Enter" && naBusca) {
      // Enter na busca escolhe a primeira linha que sobrou.
      e.preventDefault();
      l[0]?.click();
    }
  };

  const escolher = (it: Extract<ItemDoMenu, { tipo: "item" }>) => {
    if (it.desativado) return;
    fechar(true);
    it.aoEscolher();
  };

  const conteudo = (
    <div
      ref={caixa}
      className="ap-menu"
      data-em-palco={emPalco ? "" : undefined}
      data-forcar={forcar}
      onKeyDown={aoApertar}
      // O clique dentro do cartão não chega ao que está atrás dele na árvore (um cartão que abre ao ser clicado).
      onClick={(e) => e.stopPropagation()}
    >
      {escopo?.soTodos ? (
        <div className="ap-menu__escopo ap-menu__escopo--so" role="presentation">
          {escopo.rotuloDeTodos ?? "Todos os iguais"}
        </div>
      ) : escopo ? (
        <div className="ap-menu__escopo" data-escopo>
          <EscolhaEntrePoucas
            rotulo="Vale para"
            opcoes={[
              { valor: "todos", rotulo: escopo.rotuloDeTodos ?? "Todos os iguais" },
              { valor: "este", rotulo: "Só este" },
            ]}
            valor={escopo.valor}
            aoMudar={escopo.aoMudar}
          />
        </div>
      ) : null}
      {busca ? (
        <div className="ap-menu__busca">
          <CampoDeTexto rotulo={busca.rotulo} placeholder={busca.dica ?? busca.rotulo} value={texto} onChange={setTexto} autoComplete="off" />
        </div>
      ) : null}
      <div className="ap-menu__lista" role={papel === "lista" ? "listbox" : "menu"} id={id} aria-label={rotulo}>
        {visiveis.length === 0 ? (
          <div className="ap-menu__nada" role="presentation">
            Nada encontrado
          </div>
        ) : null}
        {visiveis.map((it) => {
          if (it.tipo === "separador") return <div key={it.id} className="ap-menu__separador" role="separator" />;
          if (it.tipo === "grupo")
            return (
              <div key={it.id} className="ap-menu__grupo" role="presentation">
                {it.rotulo}
              </div>
            );
          const papelDaLinha = papel === "lista" ? "option" : it.marcado !== undefined ? (it.chave ? "menuitemcheckbox" : "menuitemradio") : "menuitem";
          return (
            <button
              key={it.id}
              type="button"
              data-linha
              id={id ? `${id}-${it.id}` : undefined}
              className="ap-menu__linha"
              role={papelDaLinha}
              aria-checked={papel !== "lista" && it.marcado !== undefined ? it.marcado : undefined}
              aria-selected={papel === "lista" ? !!it.marcado : undefined}
              aria-disabled={it.desativado || undefined}
              aria-keyshortcuts={it.atalho}
              title={it.dica}
              data-marcado={it.marcado ? "" : undefined}
              data-perigoso={it.perigoso ? "" : undefined}
              data-forcar={it.forcar}
              tabIndex={-1}
              // A lista de um campo não tira o foco dele (o texto continua com o cursor enquanto se escolhe).
              onMouseDown={papel === "lista" ? (e) => e.preventDefault() : undefined}
              onClick={() => escolher(it)}
            >
              {it.icone ? <Icone nome={it.icone} tamanho={18} /> : algumIcone ? <span className="ap-menu__sem-icone" aria-hidden="true" /> : null}
              {it.detalhe || it.forte ? (
                <span className="ap-menu__texto">
                  <span className="ap-menu__rotulo">
                    {it.forte ? <b className="ap-menu__forte">{it.forte}</b> : null}
                    {it.forte ? " " : null}
                    {it.rotulo}
                  </span>
                  {it.detalhe ? <span className="ap-menu__detalhe">{it.detalhe}</span> : null}
                </span>
              ) : (
                <span className="ap-menu__rotulo">{it.rotulo}</span>
              )}
              {it.marca ? (
                <span className="ap-menu__marca-da-linha" title={it.marcaDica}>
                  <Icone nome={it.marca} tamanho={15} />
                </span>
              ) : null}
              {it.irAte ? <span className="ap-menu__ir-ate">ir até</span> : it.atalho ? <span className="ap-menu__atalho">{it.atalho}</span> : null}
              {it.marcado ? <Icone nome="marcado" tamanho={18} className="ap-menu__marca" /> : null}
            </button>
          );
        })}
      </div>
      {rodape ? <div className="ap-menu__rodape">{rodape}</div> : null}
    </div>
  );

  return emPalco || typeof document === "undefined" ? conteudo : createPortal(conteudo, document.body);
}

type PropsDoBotaoDeMenu = Pick<PropsDoMenu, "largura" | "busca" | "escopo"> & {
  /** O texto do botão ("Inserir"): vem com a setinha. Sem texto, o botão é só o ícone e `nome` o descreve. */
  texto?: string;
  /** O nome do menu e do botão para o leitor de tela. */
  nome: string;
  /** O ícone do botão sem texto (o padrão é o ⋯); com texto, o ícone vai antes dele ("+ Inserir ▾", R6a). */
  icone?: NomeDeIcone;
  /** Os itens já prontos, ou uma função que os monta na hora de abrir (a lista pode mudar). */
  itens: ItemDoMenu[] | (() => ItemDoMenu[]);
};

/** O botão que abre um menu, com o menu: o botão fica aceso (fundo `marcado`, letra em `destaque`) enquanto o menu está
 * aberto; Enter, Espaço e ↓ abrem. É o jeito comum de pôr um menu numa barra ou num cartão. */
export function BotaoDeMenu({ texto, nome, icone, itens, ...menu }: PropsDoBotaoDeMenu) {
  const [lista, setLista] = useState<ItemDoMenu[] | null>(null);
  const ancora = useRef<HTMLButtonElement>(null);
  const aberto = lista !== null;
  const alternar = () => setLista(aberto ? null : typeof itens === "function" ? itens() : itens);
  const aoApertar = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!aberto && e.key === "ArrowDown") {
      e.preventDefault();
      setLista(typeof itens === "function" ? itens() : itens);
    }
  };
  const comum = { ref: ancora, onClick: alternar, onKeyDown: aoApertar, "aria-haspopup": "menu" as const, "aria-expanded": aberto, "data-aceso": aberto ? "" : undefined };
  return (
    <>
      {texto ? (
        <Botao variante="quieto" icone={icone} {...comum}>
          {texto}
          <Icone nome="abrir-lista" tamanho={18} />
        </Botao>
      ) : (
        <BotaoDeIcone nome={nome} icone={icone ?? "mais"} {...comum} />
      )}
      {lista ? <Menu {...menu} rotulo={nome} itens={lista} ancora={ancora} aoFechar={() => setLista(null)} /> : null}
    </>
  );
}
