// A lista de referências como texto dentro do editor (parte 5d-2): o bloco
// "Lista de referências" mostra as referências montadas, pela mesma conta do PDF,
// na ordem e na forma da norma. Clicar numa referência abre a janelinha dela
// (escrever à mão, mover, voltar ao automático). Alt+↑ e Alt+↓ movem a
// referência com o teclado.
//
// O bloco é do editor (extensoes.ts); o React desenha as referências dentro
// dele (um "portal"), para a abelhinha da espera ser a mesma das outras telas.
// As contas estão em citacoes/lista-no-editor.ts, lista-a-mao.ts e lista-na-tela.ts.

import type { Editor as EditorTipTap } from "@tiptap/react";
import { useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { comAsMudancas, mudancasDoBloco, type AvisoDaLista, type ReferenciaNaLista } from "../citacoes/lista-a-mao";
import type { OrdemDasListas } from "../citacoes/ordem-da-lista";
import type { PedacoDaLista, ReferenciaPronta } from "../citacoes/lista";
import { movendoNaLista, type ParaOnde } from "../citacoes/lista-na-tela";
import { Botao } from "../pecas/Botao";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { ControleDaReferenciaNaLista, ListasNoTexto, VistaDoBloco } from "../editor/listas-no-texto";
import { FormulaDesenhada } from "../editor/DesenhoDaFormula";
import { usePecaDasFormulas } from "../editor/TituloDesenhado";
import { andarPelasReferencias } from "../editor/entrar-nas-referencias";

/** Um pedaço da referência com as marcas (itálico, negrito, sublinhado…). */
function PedacoNaLista({ p }: { p: PedacoDaLista }) {
  let e: React.ReactNode = p.formula === undefined ? p.texto : <FormulaDesenhada codigo={p.formula} />;
  if (p.italico) e = <i>{e}</i>;
  if (p.negrito) e = <b>{e}</b>;
  if (p.sublinhado) e = <u>{e}</u>;
  if (p.versalete) e = <span style={{ fontVariant: "small-caps" }}>{e}</span>;
  if (p.sobrescrito) e = <sup>{e}</sup>;
  if (p.subscrito) e = <sub>{e}</sub>;
  return <>{e}</>;
}

/** Os pedaços de uma referência na tela. */
export function PedacosDaLista({ pedacos }: { pedacos: PedacoDaLista[] }) {
  usePecaDasFormulas(pedacos.some((p) => p.formula !== undefined));
  return (
    <>
      {pedacos.map((p, i) => (
        <PedacoNaLista key={i} p={p} />
      ))}
    </>
  );
}

/** O que a pessoa mudou à mão e vale no bloco. `todos`: o que os blocos guardam, com uma lista em cada um (ListasNoTexto.mudancasDeTodos). */
export function mudancasDoNo(attrs: Record<string, unknown>, todos?: ReturnType<ListasNoTexto["mudancasDeTodos"]>) {
  const aMao = attrs.aMao as Parameters<typeof comAsMudancas>[1]["aMao"] | null | undefined;
  const movidas = attrs.movidas as Parameters<typeof comAsMudancas>[1]["movidas"] | null | undefined;
  return mudancasDoBloco({ ...(aMao ? { aMao } : {}), ...(movidas ? { movidas } : {}) }, todos ?? [], !!todos);
}

/**
 * Guarda no bloco o que a pessoa mudou (o campo vazio sai do bloco). `emTodos`, com uma lista em cada bloco (R27o-8): as escritas à mão
 * são do trabalho. Ficam no bloco e no primeiro, que é o que sai se a pessoa voltar a uma lista só, e os outros as largam.
 */
export function gravarNoBloco(editor: EditorTipTap, pos: number, parcial: { aMao?: Record<string, unknown> | undefined; movidas?: unknown[] | undefined }, emTodos = false) {
  const no = editor.state.doc.nodeAt(pos);
  if (!no) return;
  const atributos = { ...no.attrs };
  if ("aMao" in parcial) atributos.aMao = parcial.aMao && Object.keys(parcial.aMao).length ? parcial.aMao : null;
  if ("movidas" in parcial) atributos.movidas = parcial.movidas && parcial.movidas.length ? parcial.movidas : null;
  const tr = editor.state.tr.setNodeMarkup(pos, undefined, atributos);
  if (emTodos && "aMao" in parcial) {
    let primeiro = true;
    editor.state.doc.forEach((outro, onde) => {
      if (outro.type !== no.type) return;
      const aMao = primeiro ? atributos.aMao : null;
      primeiro = false;
      if (onde !== pos && (aMao || outro.attrs.aMao)) tr.setNodeMarkup(onde, undefined, { ...outro.attrs, aMao });
    });
  }
  editor.view.dispatch(tr);
}

/**
 * As listas do bloco depois do que a pessoa mudou: a principal e, quando o
 * modelo as separa e saem neste bloco, as consultadas.
 */
export function listasDoBloco(
  dados: { estilo: ReferenciaPronta[]; consultadas?: ReferenciaPronta[]; ordem?: OrdemDasListas } | undefined,
  attrs: Record<string, unknown>,
  todos?: ReturnType<ListasNoTexto["mudancasDeTodos"]>,
): { principal: ReturnType<typeof comAsMudancas>; consultadas?: ReturnType<typeof comAsMudancas> } | null {
  if (!dados) return null;
  const mudancas = mudancasDoNo(attrs, todos);
  return { principal: comAsMudancas(dados.estilo, mudancas, dados.ordem), ...(dados.consultadas ? { consultadas: comAsMudancas(dados.consultadas, mudancas, dados.ordem) } : {}) };
}

/** O aviso embaixo da lista: quantas referências escritas à mão pedem atenção, e por quê. */
export function avisoGeralDaLista(avisos: AvisoDaLista[]): string {
  const contar = (tipo: AvisoDaLista["tipo"]) => new Set(avisos.filter((a) => a.tipo === tipo).map((a) => a.referencia)).size;
  const mudou = contar("a-mao-mudou");
  const letra = contar("letra-do-ano");
  const frases: string[] = [];
  if (mudou) frases.push(mudou === 1 ? "Uma referência escrita à mão não acompanha as mudanças." : `${mudou} referências escritas à mão não acompanham as mudanças.`);
  if (letra) frases.push(letra === 1 ? "Uma referência escrita à mão não traz a letra do ano das citações." : `${letra} referências escritas à mão não trazem a letra do ano das citações.`);
  if (!frases.length) return "";
  return `${frases.join(" ")} ${letra ? "Clique na referência para ver o aviso." : "Clique nela para ver o que o programa escreveria agora."}`;
}

interface Props {
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
  controle: ControleDaReferenciaNaLista;
  /** O título da lista das obras consultadas, quando sai à parte. */
  tituloDasConsultadas: string;
  /** Liga "uma em cada bloco de lista" neste trabalho (R27o-8). Sem isto, o segundo bloco só diz que a lista já saiu. */
  aoFazerUmaEmCadaBloco?: () => void;
}

/** Desenha as referências dentro de cada bloco "Lista de referências" do texto. */
export function ListasDosBlocos({ listas, editor, ...resto }: Props) {
  useSyncExternalStore(listas.ouvir, listas.ler);
  const chaves = chavesDasVistas(listas.blocos());
  return (
    <>
      {listas.blocos().map((vista) => createPortal(<ListaNoBloco key={chaves.get(vista)} vista={vista} listas={listas} editor={editor} {...resto} />, vista.dom))}
    </>
  );
}

const numeros = new WeakMap<VistaDoBloco, number>();
let proximo = 1;
function chavesDasVistas(vistas: VistaDoBloco[]) {
  for (const v of vistas) if (!numeros.has(v)) numeros.set(v, proximo++);
  return numeros;
}

function ListaNoBloco({ vista, listas, editor, controle, tituloDasConsultadas, aoFazerUmaEmCadaBloco }: Props & { vista: VistaDoBloco }) {
  const lido = vista.ler();
  // Enquanto o processador monta, a abelhinha (só depois de uma pausa: nas esperas curtas, nada aparece).
  const espera = useEspera(listas.esperando);
  const dados = lido ? listas.daPosicao(lido.pos) : undefined;
  const prontas = lido ? listasDoBloco(dados, lido.no.attrs, listas.mudancasDeTodos()) : null;
  const ordem = lido && editor ? ordemDe(editor, lido.pos) : 0;

  const tem = !!prontas && (prontas.principal.referencias.length > 0 || !!prontas.consultadas?.referencias.length);
  const avisoGeral = avisoGeralDaLista([...(prontas?.principal.avisos ?? []), ...(prontas?.consultadas?.avisos ?? [])]);

  return (
    <>
      {tem ? (
        <>
          <ListaDeObras lista={prontas!.principal.referencias} avisos={prontas!.principal.avisos} lido={lido} editor={editor} controle={controle} listas={listas} estilo={dados!.estilo} ordem={dados!.ordem} />
          {prontas!.consultadas && prontas!.consultadas.referencias.length > 0 && (
            <>
              <strong className="lr-subtitulo">{tituloDasConsultadas}</strong>
              <ListaDeObras lista={prontas!.consultadas.referencias} avisos={prontas!.consultadas.avisos} lido={lido} editor={editor} controle={controle} listas={listas} estilo={dados!.consultadas!} ordem={dados!.ordem} />
            </>
          )}
          {avisoGeral && (
            <span className="lr-aviso-geral" role="status">
              {avisoGeral}
            </span>
          )}
        </>
      ) : (
        <>
          <span className="lr-dica">{mensagemSemObras(listas, dados !== undefined, ordem)}</span>
          {aoFazerUmaEmCadaBloco && jaSaiuNoutroBloco(listas, dados !== undefined, ordem) && (
            <span className="lr-acao" data-lista-acao="">
              <Botao altura={24} onMouseDown={(ev) => ev.preventDefault()} onClick={aoFazerUmaEmCadaBloco}>
                Fazer uma lista em cada bloco
              </Botao>
            </span>
          )}
        </>
      )}
      <span className="lr-espera lr-dica" aria-live="polite">
        {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
        {listas.esperando && "Montando a lista"}
        {listas.esperando && !espera.visivel ? "…" : ""}
      </span>
    </>
  );
}

/** A lista do trabalho é uma só, e saiu num bloco de antes: este fica vazio. */
const jaSaiuNoutroBloco = (listas: ListasNoTexto, montada: boolean, ordem: number): boolean => montada && !!listas.pronta && !listas.pronta.porCapitulo && !listas.pronta.umaPorBloco && ordem > 0;

/** O que o bloco diz quando não tem obras para mostrar. */
function mensagemSemObras(listas: ListasNoTexto, montada: boolean, ordem: number): string {
  if (!montada || !listas.pronta) return "As obras citadas entram aqui, na ordem e na forma da norma.";
  if (listas.pronta.porCapitulo) return "Nenhuma obra foi citada neste capítulo.";
  if (listas.pronta.umaPorBloco) return ordem > 0 ? "Nenhuma obra nova foi citada desde a lista anterior." : "Nenhuma obra foi citada antes desta lista.";
  if (ordem > 0) return "A lista de referências já saiu, no primeiro bloco.";
  return "As obras citadas entram aqui, na ordem e na forma da norma.";
}

function ordemDe(editor: EditorTipTap, pos: number): number {
  let n = 0;
  editor.state.doc.forEach((no, deslocamento) => {
    if (deslocamento < pos && no.type.name === "listaDeReferencias") n++;
  });
  return n;
}

interface ListaProps {
  lista: ReferenciaNaLista[];
  /** Os avisos das referências escritas à mão (o texto não acompanhou as mudanças, ou não traz a letra do ano). */
  avisos: AvisoDaLista[];
  lido: { pos: number } | null;
  editor: EditorTipTap | null;
  controle: ControleDaReferenciaNaLista;
  listas: ListasNoTexto;
  /** A lista como o estilo a monta (para saber para onde cada referência pode ir). */
  estilo: ReferenciaPronta[];
  /** A ordem das listas (5d-3). */
  ordem?: OrdemDasListas;
}

export function ListaDeObras({ lista, avisos, lido, editor, controle, listas, estilo, ordem }: ListaProps) {
  const abrir = (ev: { currentTarget: HTMLElement }, id: string) => {
    if (!lido) return;
    const r = ev.currentTarget.getBoundingClientRect();
    controle.abrir(lido.pos, id, { x: r.left, y: r.bottom + 6, acima: r.top - 6 });
  };
  const mover = (id: string, para: ParaOnde) => {
    if (!lido || !editor) return;
    const no = editor.state.doc.nodeAt(lido.pos);
    if (!no) return;
    const novas = movendoNaLista(estilo, mudancasDoNo(no.attrs, listas.mudancasDeTodos()), id, para, ordem);
    if (novas === undefined) return;
    gravarNoBloco(editor, lido.pos, { movidas: novas });
    listas.blocoMudou();
    // O foco acompanha a referência que se moveu.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-referencia="${CSS.escape(id)}"]`)?.focus());
  };
  return (
    <ol className="lr-lista">
      {lista.map((r) => {
        const selos = [
          ...(r.automatica ? ["à mão"] : []),
          ...(r.movida ? ["movida"] : []),
          ...(avisos.some((a) => a.referencia === r.id && a.tipo === "a-mao-mudou") ? ["mudou"] : []),
          ...(avisos.some((a) => a.referencia === r.id && a.tipo === "letra-do-ano") ? ["letra do ano"] : []),
        ];
        return (
          <li key={r.id}>
            <ReferenciaDaLista r={r} selos={selos} abrir={abrir} mover={mover} andar={(ev) => andarPelasReferencias(ev, editor?.view ?? null, lido?.pos ?? null)} />
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Uma referência da lista: um botão que se lê pelo próprio texto da referência (M-71). O nome é o texto; as marcas
 * (à mão, movida, mudou) e o que o teclado faz vão na descrição, que o leitor de tela lê depois do nome.
 */
function ReferenciaDaLista({ r, selos, abrir, mover, andar }: { r: ReferenciaNaLista; selos: string[]; abrir: (ev: { currentTarget: HTMLElement }, id: string) => void; mover: (id: string, para: ParaOnde) => void; andar: (ev: React.KeyboardEvent<HTMLElement>) => boolean }) {
  const base = useId();
  const instrucao = r.automatica ? "Enter abre as opções; Alt com seta para cima ou para baixo move; Esc volta ao texto." : "Enter abre as opções; Esc volta ao texto.";
  const descricao = `${selos.length ? `${selos.join(", ")}. ` : ""}${instrucao}`;
  return (
    <div
      data-referencia={r.id}
      className={`lr-ref ${r.automatica ? "a-mao" : ""} ${r.movida ? "movida" : ""}`.trim()}
      // Nenhuma referência é parada do Tab (R8a, linha 11): o Tab de um parágrafo seguia para a primeira, no fim do trabalho.
      // Chega-se a elas pelas setas, a partir do texto (o bloco selecionado + Enter), e as setas andam entre elas.
      tabIndex={-1}
      role="button"
      aria-labelledby={`${base}-texto`}
      aria-describedby={`${base}-descricao`}
      onClick={(ev) => abrir(ev, r.id)}
      onKeyDown={(ev) => {
        if (andar(ev)) return;
        if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && r.automatica) {
          ev.preventDefault();
          mover(r.id, ev.key === "ArrowUp" ? "cima" : "baixo");
        } else if (ev.key === "Enter" || ev.key === " " || ev.key === "F2") {
          ev.preventDefault();
          abrir(ev, r.id);
        }
      }}
    >
      <span className="lr-texto" id={`${base}-texto`}>
        <PedacosDaLista pedacos={r.pedacos} />
      </span>
      <span className="oculto" id={`${base}-descricao`}>
        {descricao}
      </span>
      {selos.length > 0 && (
        <span className="lr-selos" aria-hidden="true">
          {selos.map((s) => (
            <span key={s} className={`lr-selo ${s === "mudou" || s === "letra do ano" ? "lr-selo-aviso" : ""}`.trim()}>
              {s}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
