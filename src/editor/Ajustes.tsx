// O ⚙ do bloco, a alça de arrastar, a janelinha de ajustes e o quadro de valores da barra (etapas 2c e 2d da v2).
// A conta do que mostrar e do que escrever está em janelinha.ts (testada); aqui só se desenha.
//
// - O ⚙ aparece na margem do bloco sob o mouse (ou do cursor). Clicar nele, clicar no
//   quadro da barra ou apertar Alt+F abre a janelinha.
// - A janelinha escolhe entre "Todos os iguais" (muda o elemento inteiro, nas escolhas do
//   trabalho) e "Só este" (uma exceção neste bloco). Vale no PDF; o editor não imita o PDF.
// - A alça ⋮⋮, ao lado do ⚙, arrasta o bloco para outro lugar (arrastar.ts). A janelinha tem
//   "Mover para cima / para baixo", a saída sem mouse. A conta do movimento está em mover.ts.

import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import { lugarDaJanelinha } from "./lugar-da-janelinha";
import { Selection } from "@tiptap/pm/state";
import { ehAtalhoDosAjustes, ATALHO_DOS_AJUSTES } from "../telas/atalhos";
import { focarNaPeca, MARCA_DO_FECHAR } from "../telas/foco-na-peca";
import { useArrastar } from "./arrastar";
import { destacar } from "./destaque";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import { avisoParaOModelo, useEdicaoDoModelo } from "./edicao-do-modelo";
import { Icone } from "./icones";
import { TransformarEm } from "./MenuDoTipo";
import { ehTransformavel, tipoDoBloco, type TipoDoTransformar } from "./transformar";
import { notaSelecionada } from "./notas";
import { indiceDepoisDeMover, lacunaAoMover, moverBloco, podeMover } from "./mover";
import {
  blocoAjustavel,
  blocoDaNota,
  desteBloco,
  ehFeminino,
  escreverSoEste,
  excecoesDoBloco,
  linhasDaJanelinha,
  nomeDoBloco,
  origemDaJanelinha,
  faixaCurta,
  LARGURA_DA_FAIXA_CURTA,
  quadroDosValores,
  type AplicarA,
  type BlocoAjustavel,
  type Escrita,
  escritaDoPersonalizar,
  type LinhaDaJanelinha,
  type PersonalizarDaLinha,
} from "./janelinha";
import type { TitulosDoTrabalho } from "./titulos";

/** Quem pede para abrir os ajustes de fora (o quadro da barra). */
export class ControleDosAjustes extends EventTarget {
  alternar() {
    this.dispatchEvent(new Event("alternar"));
  }
}

/** O resultado de mudar "todos os iguais", dado pela tela do trabalho (que guarda as escolhas). */
export type MudarTodos = (elemento: string, escrita: Escrita) => { ok: true; avisos: string[] } | { ok: false; erro: string };

// ---------------------------------------------------------------------------
// A janelinha em si (só desenho)

interface PropsDaJanelinha {
  nome: string;
  origem: string;
  linhas: LinhaDaJanelinha[];
  aplicarA: AplicarA;
  /** Propriedades com exceção neste bloco (para o "Voltar ao do modelo"). */
  excecoes: string[];
  avisos: string[];
  erro: string | null;
  aoMudarAplicarA: (a: AplicarA) => void;
  /** `todosEm`: a escolha vale para todos os iguais desse elemento, qualquer que seja o "Aplicar a" (a fonte do trabalho). */
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
  aoVoltar: () => void;
  aoFechar: () => void;
  /** "Mais opções…": abre o painel completo. Sem isto, o botão fica apagado (a Abertura ganha o dela na 3e-3). */
  aoMaisOpcoes?: () => void;
  /** "Transformar em…": o tipo do bloco de agora e o que fazer ao escolher outro. Sem isto (figura, tabela, as peças da capa), a linha não aparece. */
  transformar?: { tipoAtual: TipoDoTransformar | null; aoEscolher: (para: TipoDoTransformar) => void };
  /** Se o bloco tem para onde andar um lugar. */
  podeMover: { cima: boolean; baixo: boolean };
  /** Sem "Mover para cima/baixo" (o ⚙ de uma peça no Editor de modelo). */
  semMover?: boolean;
  aoMover: (sentido: "cima" | "baixo") => void;
  style?: CSSProperties;
  /** O nome do "só este" ("Só esta", nas peças da capa) e a marca na linha com exceção. */
  soEste?: { rotulo: string; marca: string; soNeste: string };
  /** Mais botões de mudar de lugar (as peças da capa: "Mover para o Topo / Meio / Pé"). */
  outrosLugares?: ReactNode;
  /** O que vem antes do pé da janelinha (as peças da capa: escrever só aqui, apagar). */
  extras?: ReactNode;
  /** Uma classe a mais na janelinha (o lugar dela). */
  classe?: string;
}

/** As linhas da janelinha (botões e chaves): a mesma lista serve à janelinha do ⚙ e à janela da nota. */
export function LinhasDaJanelinha({
  linhas,
  aplicarA,
  marca,
  aoEscolher,
}: {
  linhas: LinhaDaJanelinha[];
  aplicarA: AplicarA;
  marca: string;
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
}) {
  return (
    <>
      {linhas.map((l, i) => (
        <Fragment key={l.rotulo}>
          {/* 3n-4c: as linhas seguidas do mesmo grupo ficam sob um subtítulo ("Legenda"). */}
          {l.grupo && l.grupo !== linhas[i - 1]?.grupo && <p className="janelinha-secao janelinha-grupo">{l.grupo}</p>}
          {l.forma === "opcoes" ? (
            <div>
              <p className="janelinha-rotulo">
                {l.rotulo}
                {aplicarA === "este" && l.deExcecao && <span className="janelinha-so-este">{marca}</span>}
              </p>
              <div className={`janelinha-seg ${botoesEmGrade(l.opcoes) ? "janelinha-grade" : ""}`} role="group" aria-label={l.rotulo}>
                {l.opcoes.map((o) => (
                  <button key={o.rotulo} type="button" className={o.ativa ? "on" : ""} aria-pressed={o.ativa} onClick={() => aoEscolher(o.escrita, o.todosEm)}>
                    {o.rotulo}
                  </button>
                ))}
              </div>
              {l.personalizar && <Personalizar linha={l.rotulo} p={l.personalizar} aoEscrever={aoEscolher} />}
            </div>
          ) : (
            <button
              type="button"
              role="switch"
              aria-checked={l.opcoes[0].ativa}
              className={`janelinha-chave ${l.opcoes[0].ativa ? "on" : ""}`}
              onClick={() => aoEscolher(l.opcoes[0].escrita, l.opcoes[0].todosEm)}
            >
              <span>
                {l.rotulo}
                {aplicarA === "este" && l.deExcecao && <span className="janelinha-so-este">{marca}</span>}
              </span>
              <span className="janelinha-tg" aria-hidden="true" />
            </button>
          )}
        </Fragment>
      ))}
    </>
  );
}

/** O erro da janelinha: se caiu fora da tela (a janelinha é alta), rola até ele para a pessoa ver o que o modelo recusou. */
export function ErroDaJanelinha({ texto }: { texto: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [texto]);
  return (
    <p ref={ref} className="janelinha-erro" role="alert">
      {texto}
    </p>
  );
}

/**
 * O "Personalizar…" de uma linha de botões (4b-5, decisão 18): um botão pequeno
 * que abre um campo (ou dois, em "antes e depois") para escrever qualquer valor
 * que o modelo aceite. O botão mostra o valor da pessoa quando nenhum outro
 * acende. Enter escreve; Esc fecha só o campo.
 */
export function Personalizar({ linha, p, aoEscrever }: { linha: string; p: PersonalizarDaLinha; aoEscrever: (escrita: Escrita) => void }) {
  const [aberto, setAberto] = useState(false);
  const valores = p.campos.map((c) => c.valor).join("\u0000");
  const [escritos, setEscritos] = useState(() => p.campos.map((c) => c.valor));
  const [problema, setProblema] = useState<string | null>(null);
  // Depois de escrever, os campos mostram o valor que passou a valer.
  useEffect(() => setEscritos(p.campos.map((c) => c.valor)), [valores]); // eslint-disable-line react-hooks/exhaustive-deps
  const aplicar = () => {
    const r = escritaDoPersonalizar(p, escritos);
    if (!r.ok) return setProblema(r.erro);
    setProblema(null);
    aoEscrever(r.escrita);
  };
  return (
    <div className="janelinha-personalizar">
      <button
        type="button"
        className={`janelinha-personalizar-botao ${p.ativo ? "on" : ""}`}
        aria-expanded={aberto}
        aria-label={`Personalizar: ${linha}`}
        onClick={() => setAberto((a) => !a)}
      >
        Personalizar…
        {p.ativo && <span className="janelinha-personalizar-valor"> · {p.resumo}</span>}
      </button>
      {aberto && (
        <form
          className="janelinha-personalizar-campos"
          onSubmit={(ev) => {
            ev.preventDefault();
            aplicar();
          }}
          onKeyDown={(ev) => {
            if (ev.key === "Escape") {
              ev.preventDefault();
              ev.stopPropagation();
              setAberto(false);
            }
          }}
        >
          {p.campos.map((c, i) => (
            <label key={c.propriedade} className="janelinha-personalizar-campo">
              <span>{p.campos.length > 1 ? c.rotulo : "Valor"}</span>
              <input
                type="text"
                value={escritos[i] ?? ""}
                autoFocus={i === 0}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={problema ? true : undefined}
                onChange={(ev) => setEscritos((v) => v.map((x, k) => (k === i ? ev.target.value : x)))}
              />
            </label>
          ))}
          <p className="janelinha-personalizar-dica">Por exemplo: {p.exemplos}.</p>
          {problema && (
            <p className="janelinha-personalizar-erro" role="alert">
              {problema}
            </p>
          )}
          <button type="submit" className="btn primario janelinha-personalizar-aplicar">
            Aplicar
          </button>
        </form>
      )}
    </div>
  );
}

export function JanelinhaDoBloco(p: PropsDaJanelinha) {
  const soEste = p.soEste ?? { rotulo: "Só este", marca: " · só neste", soNeste: "só este" };
  const edicao = useEdicaoDoModelo();
  return (
    <div
      className={`janelinha janelinha-do-bloco ${p.classe ?? ""}`}
      role="dialog"
      aria-label={`Ajustes: ${p.nome}`}
      data-ajustes=""
      style={p.style}
      onKeyDown={(ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          p.aoFechar();
        }
      }}
    >
      <div className="janelinha-topo">
        {/* De onde vem o valor não ocupa uma linha (17e-B): fica ao passar o mouse no nome. */}
        <strong title={edicao ? undefined : p.origem}>{p.nome}</strong>
        <button type="button" className="fb" aria-label="Fechar os ajustes" title="Fechar (Esc)" {...{ [MARCA_DO_FECHAR]: "" }} onClick={p.aoFechar}>
          <Icone nome="fechar" tamanho={16} />
        </button>
      </div>
      <div className="janelinha-corpo">
      {/* "Transformar em…" e "Mover" numa linha só, de botões pequenos (17e-B). */}
      {(p.transformar || !p.semMover) && (
        <AcoesDoBloco
          transformar={p.transformar}
          mover={p.semMover ? undefined : { podeMover: p.podeMover, aoMover: p.aoMover }}
        >
          {p.outrosLugares}
        </AcoesDoBloco>
      )}
      {edicao ? (
        // No Editor de modelo (4b-6a), tudo muda o modelo: sem "só este".
        <p className="janelinha-origem">Muda o modelo {edicao.nome}: vale para todos os iguais.</p>
      ) : (
        <>
          <p className="janelinha-rotulo">Aplicar a</p>
          <div className="janelinha-seg" role="group" aria-label="Aplicar a">
            <button type="button" className={p.aplicarA === "todos" ? "on" : ""} aria-pressed={p.aplicarA === "todos"} onClick={() => p.aoMudarAplicarA("todos")}>
              Todos os iguais
            </button>
            <button type="button" className={p.aplicarA === "este" ? "on" : ""} aria-pressed={p.aplicarA === "este"} onClick={() => p.aoMudarAplicarA("este")}>
              {soEste.rotulo}
            </button>
          </div>
        </>
      )}

      <LinhasDaJanelinha linhas={p.linhas.filter((l) => !l.doTrabalho)} aplicarA={p.aplicarA} marca={soEste.marca} aoEscolher={(escrita, todosEm) => p.aoEscolher(escrita, todosEm)} />

      {p.linhas.some((l) => l.doTrabalho) && (
        <div className="janelinha-trabalho" role="group" aria-label="O trabalho todo">
          <p className="janelinha-secao">O trabalho todo</p>
          {p.linhas
            .filter((l) => l.doTrabalho)
            .map((l) => (
              <div key={l.rotulo}>
                <p className="janelinha-rotulo">{l.rotulo}</p>
                <div className={`janelinha-seg ${l.opcoes.some((o) => o.rotulo.length > 8) ? "janelinha-grade" : ""}`} role="group" aria-label={l.rotulo}>
                  {l.opcoes.map((o) => (
                    <button key={o.rotulo} type="button" className={o.ativa ? "on" : ""} aria-pressed={o.ativa} onClick={() => p.aoEscolher(o.escrita, o.todosEm)}>
                      {o.rotulo}
                    </button>
                  ))}
                </div>
                {l.personalizar && <Personalizar linha={l.rotulo} p={l.personalizar} aoEscrever={(escrita) => p.aoEscolher(escrita, l.opcoes[0]?.todosEm)} />}
              </div>
            ))}
        </div>
      )}

      {p.erro && <ErroDaJanelinha texto={p.erro} />}
      {p.avisos.map((a) => (
        <p key={a} className="janelinha-aviso" role="status">
          {edicao ? avisoParaOModelo(a) : a}
        </p>
      ))}

      {p.semMover && p.outrosLugares}
      {p.extras}
      </div>

      {/* O pé fica sempre à vista, mesmo quando a janelinha rola (17e-B). */}
      <div className="janelinha-pe">
        {p.excecoes.length > 0 && (
          <button type="button" className="btn" onClick={p.aoVoltar} title={`Tira o “${soEste.soNeste}” (${p.excecoes.join(", ")}): volta a seguir o modelo.`}>
            Voltar ao do modelo
          </button>
        )}
        <button
          type="button"
          className="btn"
          disabled={!p.aoMaisOpcoes}
          onClick={p.aoMaisOpcoes}
          title={p.aoMaisOpcoes ? "Abre o painel completo, com todas as opções deste elemento." : "O painel completo não está disponível aqui."}
        >
          Mais opções…
        </button>
      </div>
    </div>
  );
}

/** "Transformar em…" e os botões de mover o bloco, numa linha só (17e-B). Os de mover só têm o ícone; o nome vem ao passar o mouse. */
function AcoesDoBloco({
  transformar,
  mover,
  children,
}: {
  transformar?: PropsDaJanelinha["transformar"];
  mover?: { podeMover: { cima: boolean; baixo: boolean }; aoMover: (sentido: "cima" | "baixo") => void };
  children?: ReactNode;
}) {
  const botoes = mover && (
    <>
      <button type="button" className="btn quadrado" aria-label="Mover para cima" title="Mover para cima" disabled={!mover.podeMover.cima} onClick={() => mover.aoMover("cima")}>
        <Icone nome="cima" tamanho={15} />
      </button>
      <button type="button" className="btn quadrado" aria-label="Mover para baixo" title="Mover para baixo" disabled={!mover.podeMover.baixo} onClick={() => mover.aoMover("baixo")}>
        <Icone nome="baixo" tamanho={15} />
      </button>
    </>
  );
  if (transformar) {
    return (
      <TransformarEm tipoAtual={transformar.tipoAtual} aoEscolher={transformar.aoEscolher} depois={botoes}>
        {children}
      </TransformarEm>
    );
  }
  return (
    <div className="janelinha-acoes" role="group" aria-label="Mudar de lugar">
      {botoes}
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// O quadro de valores da barra

export function QuadroDosValores({ texto, curto = false, aoAbrir }: { texto: string; /** Numa janela estreita (menos de ~1180 px): sem o "No PDF:", só os dois primeiros valores. */ curto?: boolean; aoAbrir: () => void }) {
  return (
    <button
      type="button"
      className="quadro-valores"
      data-ajustes=""
      aria-label={`Valores do elemento: ${texto}. Abrir os ajustes.`}
      title={curto ? `${texto}. Abre os ajustes deste elemento (${ATALHO_DOS_AJUSTES.texto})` : `Abre os ajustes deste elemento (${ATALHO_DOS_AJUSTES.texto})`}
      aria-keyshortcuts={ATALHO_DOS_AJUSTES.texto}
      // mousedown, e não click: assim o editor não perde a seleção.
      onMouseDown={(ev) => {
        ev.preventDefault();
        aoAbrir();
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          aoAbrir();
        }
      }}
    >
      <span>{curto ? faixaCurta(texto) : texto}</span>
      <Icone nome="engrenagem" tamanho={15} />
    </button>
  );
}

/**
 * Os botões de uma linha da janelinha vão em duas colunas quando não cabem lado a lado: um nome comprido, ou muitas letras
 * no total (os quatro alinhamentos do painel, "À esquerda", "Justificado", "Centralizado" e "À direita", passam de uma linha).
 */
export const botoesEmGrade = (opcoes: ReadonlyArray<{ rotulo: string }>) => opcoes.some((o) => o.rotulo.length > 12) || opcoes.reduce((n, o) => n + o.rotulo.length, 0) > 34;

/** A janela do programa está abaixo de ~1180 px (a faixa "No PDF: …" fica curta). Sem `matchMedia` (testes), nunca. */
function useJanelaEstreita(): boolean {
  const consulta = `(max-width: ${LARGURA_DA_FAIXA_CURTA}px)`;
  const [estreita, setEstreita] = useState(() => typeof matchMedia === "function" && matchMedia(consulta).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const m = matchMedia(consulta);
    const ler = () => setEstreita(m.matches);
    ler();
    m.addEventListener("change", ler);
    return () => m.removeEventListener("change", ler);
  }, [consulta]);
  return estreita;
}

/** O quadro da barra: segue o bloco do cursor e o modelo do trabalho. Some quando o bloco não tem ajustes (ainda). */
export function QuadroNaBarra({
  editor,
  titulos,
  controle,
  aoAbrirPainel,
}: {
  editor: EditorTipTap | null;
  titulos: TitulosDoTrabalho;
  controle: ControleDosAjustes;
  aoAbrirPainel?: (modo: AplicarA) => void;
}) {
  useSyncExternalStore(titulos.ouvir, () => titulos.versao);
  // Nota de rodapé selecionada: ela não tem ⚙ na margem; o quadro abre o painel completo.
  const { bloco, ehNota } = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return { bloco: null, ehNota: false };
      const nota = notaSelecionada(e.state);
      if (nota) return { bloco: blocoDaNota(nota.nota), ehNota: true };
      return { bloco: blocoAjustavel(e.state.doc.maybeChild(e.state.selection.$from.index(0))), ehNota: false };
    },
    equalityFn: (a, b) => !!b && a.ehNota === b.ehNota && JSON.stringify(a.bloco) === JSON.stringify(b.bloco),
  }) ?? { bloco: null, ehNota: false };
  const estreita = useJanelaEstreita();
  const texto = titulos.modelo ? quadroDosValores(titulos.modelo, titulos.tipo, bloco) : null;
  if (!texto) return null;
  return <QuadroDosValores texto={texto} curto={estreita} aoAbrir={() => (ehNota && aoAbrirPainel ? aoAbrirPainel("todos") : controle.alternar())} />;
}

// ---------------------------------------------------------------------------
// O ⚙ na margem e a janelinha, ligados ao editor

interface JanelaAberta {
  indice: number;
  aplicarA: AplicarA;
  avisos: string[];
  erro: string | null;
}

/** A posição de um bloco do topo do texto, dentro da folha que rola. */
function medirBloco(editor: EditorTipTap, folha: HTMLElement, indice: number): { top: number; left: number; altura: number } | null {
  const doc = editor.state.doc;
  if (indice < 0 || indice >= doc.childCount) return null;
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  const el = editor.view.nodeDOM(pos) as HTMLElement | null;
  if (!el?.getBoundingClientRect) return null;
  const r = el.getBoundingClientRect();
  const f = folha.getBoundingClientRect();
  return { top: r.top - f.top + folha.scrollTop, left: r.left - f.left + folha.scrollLeft, altura: r.height };
}

/** A linha onde está o cursor, se ele está dentro do bloco `indice`: o alto e o pé dela, na folha que rola. */
function linhaDoCursorNoBloco(editor: EditorTipTap, folha: HTMLElement, indice: number): { topo: number; base: number } | null {
  const doc = editor.state.doc;
  const no = doc.maybeChild(indice);
  if (!no) return null;
  const inicio = posDoBloco(doc, indice);
  const cursor = editor.state.selection.head;
  if (cursor < inicio || cursor > inicio + no.nodeSize) return null;
  try {
    const c = editor.view.coordsAtPos(cursor);
    const f = folha.getBoundingClientRect();
    return { topo: c.top - f.top + folha.scrollTop, base: c.bottom - f.top + folha.scrollTop };
  } catch {
    return null;
  }
}

/** Qual bloco do topo está na altura `y` (da tela): o primeiro cujo fim, mais meia margem, ainda passa de y. */
function blocoNaAltura(editor: EditorTipTap, y: number): number | null {
  const doc = editor.state.doc;
  let pos = 0;
  for (let i = 0; i < doc.childCount; i++) {
    const el = editor.view.nodeDOM(pos) as HTMLElement | null;
    pos += doc.child(i).nodeSize;
    if (!el?.getBoundingClientRect) continue;
    const r = el.getBoundingClientRect();
    if (y < r.top - 9) return null;
    if (y < r.bottom + 9) return i;
  }
  return null;
}

const posDoBloco = (doc: EditorTipTap["state"]["doc"], indice: number) => {
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  return pos;
};

/** O respiro entre a janelinha do ⚙ e as bordas da folha que se vê. */
const MARGEM_NA_FOLHA = 8;

export function AjustesDoBloco({
  editor,
  folha,
  titulos,
  controle,
  aoMudarTodos,
  aoAbrirPainel,
}: {
  editor: EditorTipTap;
  folha: React.RefObject<HTMLElement | null>;
  titulos: TitulosDoTrabalho;
  controle: ControleDosAjustes;
  aoMudarTodos: MudarTodos;
  /** "Mais opções…" da janelinha: abre o painel completo no modo que estava aberto. */
  aoAbrirPainel?: (modo: AplicarA) => void;
}) {
  useSyncExternalStore(titulos.ouvir, () => titulos.versao);
  const [, refazer] = useReducer((n: number) => n + 1, 0);
  const [passando, setPassando] = useState<number | null>(null);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  // Durante o arrastar, o bloco sob o mouse não vira o alvo (a alça fica no bloco que se arrasta).
  const { arrasto, iniciar, emCurso: emArrasto } = useArrastar(editor, folha);

  // Cada mudança no texto, no tamanho da janela ou no que vem acima do texto (a
  // Abertura, que cresce ao escrever ou ao pôr um bloco) mexe no lugar dos blocos.
  useEffect(() => {
    editor.on("transaction", refazer);
    window.addEventListener("resize", refazer);
    const tamanhos = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => refazer());
    if (tamanhos && folha.current) for (const filho of Array.from(folha.current.children)) tamanhos.observe(filho);
    return () => {
      editor.off("transaction", refazer);
      window.removeEventListener("resize", refazer);
      tamanhos?.disconnect();
    };
  }, [editor, folha]);

  // O bloco sob o mouse. Pela altura, e não pelo alvo do mouse: o ⚙ fica na margem, fora do texto.
  useEffect(() => {
    const el = folha.current;
    if (!el) return;
    let quadro = 0;
    const mover = (ev: MouseEvent) => {
      if (emArrasto.current || (ev.target as Element | null)?.closest?.("[data-ajustes]")) return;
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        if (editor.isDestroyed || emArrasto.current) return;
        const indice = blocoNaAltura(editor, ev.clientY);
        setPassando(indice);
        // O contorno tracejado e a etiqueta do bloco sob o mouse (só desenho).
        destacar(editor.view, { sobre: indice });
      });
    };
    const sair = () => {
      cancelAnimationFrame(quadro);
      if (emArrasto.current) return;
      setPassando(null);
      if (!editor.isDestroyed) destacar(editor.view, { sobre: null });
    };
    el.addEventListener("mousemove", mover);
    el.addEventListener("mouseleave", sair);
    return () => {
      cancelAnimationFrame(quadro);
      el.removeEventListener("mousemove", mover);
      el.removeEventListener("mouseleave", sair);
    };
  }, [editor, folha, emArrasto]);

  const doCursor = () => editor.state.selection.$from.index(0);
  const abrirPara = (indice: number) => {
    const b = blocoAjustavel(editor.state.doc.maybeChild(indice));
    if (b) setJanela({ indice, aplicarA: b.excecoes ? "este" : "todos", avisos: [], erro: null });
  };
  const fechar = () => {
    setJanela(null);
    editor.commands.focus();
  };

  // Alt+F e o quadro da barra abrem (ou fecham) os ajustes do bloco do cursor.
  const alternarRef = useRef(() => {});
  alternarRef.current = () => (janela ? fechar() : abrirPara(doCursor()));
  // Aberta pelo Alt+F, a janelinha recebe o foco (M-39); aberta pelo mouse, o foco fica onde estava.
  // (O pedido vale por meio segundo: um Alt+F num bloco sem ajustes não abre nada e não deixa o pedido esperando.)
  const focoPeloAtalho = useRef(0);
  useEffect(() => {
    const alternar = () => alternarRef.current();
    controle.addEventListener("alternar", alternar);
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDosAjustes(ev) || document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      focoPeloAtalho.current = Date.now();
      alternar();
    };
    document.addEventListener("keydown", aoApertar);
    return () => {
      controle.removeEventListener("alternar", alternar);
      document.removeEventListener("keydown", aoApertar);
    };
  }, [controle]);

  // Um clique fora da janelinha fecha; o Esc também, onde quer que esteja o foco (um botão apagado pela troca de valor o deixa no corpo da página).
  const aberta = janela !== null;
  // Uma janelinha por vez: abrir esta fecha a da citação, a do termo e as outras; e abrir uma delas fecha esta.
  useUmaJanelinhaPorVez(() => setJanela(null), aberta);
  useEffect(() => {
    if (!aberta) return;
    const fora = (ev: MouseEvent) => {
      if (!(ev.target as Element | null)?.closest?.("[data-ajustes]")) setJanela(null);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || ev.defaultPrevented) return;
      setJanela(null);
      editor.commands.focus();
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberta, editor]);

  const doc = editor.state.doc;
  const bloco: BlocoAjustavel | null = janela ? blocoAjustavel(doc.maybeChild(janela.indice)) : null;
  useEffect(() => {
    if (!janela) return;
    const pedido = focoPeloAtalho.current;
    focoPeloAtalho.current = 0;
    if (Date.now() - pedido < 500) focarNaPeca(caixa.current);
    // Só quando a janelinha abre (e não a cada mudança de valor dentro dela).
  }, [janela === null]); // eslint-disable-line react-hooks/exhaustive-deps

  // O bloco da janela sumiu (apagado, ou virou outra coisa): a janelinha fecha.
  useEffect(() => {
    if (janela && !bloco) setJanela(null);
  }, [janela, bloco]);

  const alvo = arrasto?.de ?? (passando !== null && podeMover(doc.maybeChild(passando)) ? passando : doCursor());
  const blocoDoAlvo = blocoAjustavel(doc.maybeChild(alvo));
  const lugarDoAlvo = folha.current && podeMover(doc.maybeChild(alvo)) ? medirBloco(editor, folha.current, alvo) : null;
  const lugarDaJanela = folha.current && janela && bloco ? medirBloco(editor, folha.current, janela.indice) : null;

  // A janelinha inteira à vista e sem cobrir o que a pessoa está ajustando (17e-B): embaixo do bloco; se não couber, em
  // cima dele; se o bloco é mais alto que a tela, embaixo da linha do cursor (ver `lugar-da-janelinha.ts`). Mais alta que a
  // folha, ela rola por dentro (o meio dela; o pé "Mais opções…" fica sempre à vista).
  useLayoutEffect(() => {
    const lugar = caixa.current;
    const f = folha.current;
    const jan = lugar?.firstElementChild as HTMLElement | null | undefined;
    if (!lugar || !f || !jan || !lugarDaJanela || !janela) return;
    jan.style.maxHeight = `${Math.max(f.clientHeight - 2 * MARGEM_NA_FOLHA, 200)}px`;
    // Mede com a altura natural (até a da folha); se ela encolher para caber num vão, o maxHeight vale de novo.
    jan.style.maxHeight = `${Math.max(f.clientHeight - 2 * MARGEM_NA_FOLHA, 200)}px`;
    const { topo, rolar, alturaMaxima } = lugarDaJanelinha({
      blocoTopo: lugarDaJanela.top,
      blocoBase: lugarDaJanela.top + lugarDaJanela.altura,
      linha: linhaDoCursorNoBloco(editor, f, janela.indice),
      altura: jan.offsetHeight,
      visivelDe: f.scrollTop,
      visivelAte: f.scrollTop + f.clientHeight,
      margem: MARGEM_NA_FOLHA,
    });
    if (alturaMaxima) jan.style.maxHeight = `${alturaMaxima}px`;
    if (rolar > 0) f.scrollTop += rolar;
    lugar.style.top = `${topo}px`;
    // Só quando a janelinha abre ou muda (e não quando a pessoa rola a folha para longe dela).
  }, [janela?.indice, lugarDaJanela?.top, lugarDaJanela?.left]); // eslint-disable-line react-hooks/exhaustive-deps
  // Se a janelinha cresceu (um aviso, um erro), a folha rola o mínimo para ela continuar inteira à vista.
  useLayoutEffect(() => {
    if (janela) caixa.current?.scrollIntoView?.({ block: "nearest" });
  }, [janela?.indice, janela?.avisos.length, janela?.erro]); // eslint-disable-line react-hooks/exhaustive-deps
  const modelo = titulos.modelo;

  const escolher = (escrita: Escrita, todosEm?: string) => {
    if (!janela || !bloco || !modelo) return;
    if (todosEm) {
      const r = aoMudarTodos(todosEm, escrita);
      return setJanela({ ...janela, erro: r.ok ? null : r.erro, avisos: r.ok ? r.avisos : [] });
    }
    if (janela.aplicarA === "este") {
      const r = escreverSoEste(modelo, bloco, escrita);
      if (!r.ok) return setJanela({ ...janela, erro: r.erro, avisos: [] });
      const no = editor.state.doc.child(janela.indice);
      editor.view.dispatch(editor.state.tr.setNodeMarkup(posDoBloco(editor.state.doc, janela.indice), undefined, { ...no.attrs, excecoes: r.excecoes ?? null }));
      setJanela({ ...janela, erro: null, avisos: r.avisos });
    } else {
      const r = aoMudarTodos(bloco.elemento, escrita);
      setJanela({ ...janela, erro: r.ok ? null : r.erro, avisos: r.ok ? r.avisos : [] });
    }
  };

  /** Sobe ou desce o bloco um lugar. Devolve onde ele ficou (ou nulo se não pôde andar). */
  const moverUm = (indice: number, sentido: "cima" | "baixo"): number | null => {
    const lacuna = lacunaAoMover(indice, editor.state.doc.childCount, sentido);
    const tr = lacuna === null ? null : moverBloco(editor.state, indice, lacuna);
    if (lacuna === null || !tr) return null;
    editor.view.dispatch(tr);
    // O cursor foi para o bloco movido: ele passa a ser o alvo da alça e do ⚙.
    setPassando(null);
    return indiceDepoisDeMover(indice, lacuna);
  };

  /** "Transformar em…": o cursor vai para o bloco da janelinha (ela segue o bloco sob o mouse) e o tipo muda. */
  const transformarEste = (indice: number, para: TipoDoTransformar) => {
    editor.view.dispatch(editor.state.tr.setSelection(Selection.near(editor.state.doc.resolve(posDoBloco(editor.state.doc, indice) + 1))));
    setJanela(null);
    editor.chain().focus().transformarBloco(para).run();
  };

  const voltar = () => {
    if (!janela || !bloco) return;
    const no = editor.state.doc.child(janela.indice);
    editor.view.dispatch(editor.state.tr.setNodeMarkup(posDoBloco(editor.state.doc, janela.indice), undefined, { ...no.attrs, excecoes: null }));
    setJanela({ ...janela, erro: null, avisos: [] });
  };

  return (
    <>
      {lugarDoAlvo && (
        <button
          type="button"
          className="alca"
          data-ajustes=""
          style={{ top: lugarDoAlvo.top, left: Math.max(4, lugarDoAlvo.left - 58) }}
          aria-label={`Arrastar ${blocoDoAlvo ? `${ehFeminino(blocoDoAlvo) ? "a" : "o"} ${nomeDoBloco(blocoDoAlvo).toLowerCase()}` : "o bloco"} para outro lugar`}
          title="Arraste para mudar de lugar. Com a alça em foco, as setas ↑ e ↓ também movem."
          onMouseDown={(ev) => {
            setJanela(null);
            iniciar(alvo, ev);
          }}
          onKeyDown={(ev) => {
            if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
            ev.preventDefault();
            moverUm(alvo, ev.key === "ArrowUp" ? "cima" : "baixo");
          }}
        >
          <Icone nome="alca" tamanho={16} />
        </button>
      )}
      {lugarDoAlvo && blocoDoAlvo && !arrasto && (
        <button
          type="button"
          className="engrenagem"
          data-ajustes=""
          style={{ top: lugarDoAlvo.top, left: Math.max(4, lugarDoAlvo.left - 34) }}
          aria-label={`Ajustes: ${nomeDoBloco(blocoDoAlvo)} (${ATALHO_DOS_AJUSTES.texto})`}
          title={`Ajustes ${desteBloco(blocoDoAlvo)} (${ATALHO_DOS_AJUSTES.texto})`}
          onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => (janela?.indice === alvo ? fechar() : abrirPara(alvo))}
        >
          <Icone nome="engrenagem" tamanho={16} />
        </button>
      )}
      {arrasto?.linha && <div className="linha-de-soltura" aria-hidden="true" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} />}
      {janela && bloco && modelo && lugarDaJanela && (
        <div ref={caixa} className="janelinha-lugar" data-ajustes="" style={{ top: lugarDaJanela.top + 32, left: Math.max(8, lugarDaJanela.left - 34) }}>
          <JanelinhaDoBloco
            nome={nomeDoBloco(bloco)}
            origem={origemDaJanelinha(modelo, bloco, janela.aplicarA)}
            linhas={linhasDaJanelinha(modelo, titulos.tipo, bloco, janela.aplicarA)}
            aplicarA={janela.aplicarA}
            soEste={ehFeminino(bloco) && (bloco.tipo === "lista" || bloco.tipo === "figura" || bloco.tipo === "tabela") ? { rotulo: "Só esta", marca: " · só nesta", soNeste: "só esta" } : undefined}
            excecoes={excecoesDoBloco(bloco)}
            avisos={janela.avisos}
            erro={janela.erro}
            aoMudarAplicarA={(a) => setJanela({ ...janela, aplicarA: a, avisos: [], erro: null })}
            aoEscolher={escolher}
            aoVoltar={voltar}
            aoFechar={fechar}
            aoMaisOpcoes={
              aoAbrirPainel
                ? () => {
                    // O painel segue o cursor: o cursor vai para o bloco da janelinha antes de abrir.
                    editor.chain().focus().setTextSelection(posDoBloco(editor.state.doc, janela.indice) + 1).run();
                    aoAbrirPainel(janela.aplicarA);
                    setJanela(null);
                  }
                : undefined
            }
            transformar={
              ehTransformavel(doc.maybeChild(janela.indice))
                ? { tipoAtual: tipoDoBloco(doc.child(janela.indice)), aoEscolher: (para) => transformarEste(janela.indice, para) }
                : undefined
            }
            podeMover={{ cima: janela.indice > 0, baixo: janela.indice < doc.childCount - 1 }}
            aoMover={(sentido) => {
              const novo = moverUm(janela.indice, sentido);
              if (novo !== null) setJanela({ ...janela, indice: novo });
            }}
          />
        </div>
      )}
    </>
  );
}
