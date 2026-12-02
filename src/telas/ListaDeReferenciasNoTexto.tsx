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
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { comAsMudancas, type ReferenciaNaLista } from "../citacoes/lista-a-mao";
import type { PedacoDaLista, ReferenciaPronta } from "../citacoes/lista";
import { movendoNaLista, type ParaOnde } from "../citacoes/lista-na-tela";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { ControleDaReferenciaNaLista, ListasNoTexto, VistaDoBloco } from "../editor/listas-no-texto";

/** Um pedaço da referência com as marcas (itálico, negrito, sublinhado…). */
function PedacoNaLista({ p }: { p: PedacoDaLista }) {
  let e: React.ReactNode = p.texto;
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
  return (
    <>
      {pedacos.map((p, i) => (
        <PedacoNaLista key={i} p={p} />
      ))}
    </>
  );
}

/** O que o bloco guarda do que a pessoa mudou à mão. */
export function mudancasDoNo(attrs: Record<string, unknown>) {
  const aMao = attrs.aMao as Parameters<typeof comAsMudancas>[1]["aMao"] | null | undefined;
  const movidas = attrs.movidas as Parameters<typeof comAsMudancas>[1]["movidas"] | null | undefined;
  return { ...(aMao ? { aMao } : {}), ...(movidas ? { movidas } : {}) };
}

/** Guarda no bloco o que a pessoa mudou (o campo vazio sai do bloco). */
export function gravarNoBloco(editor: EditorTipTap, pos: number, parcial: { aMao?: Record<string, unknown> | undefined; movidas?: unknown[] | undefined }) {
  const no = editor.state.doc.nodeAt(pos);
  if (!no) return;
  const atributos = { ...no.attrs };
  if ("aMao" in parcial) atributos.aMao = parcial.aMao && Object.keys(parcial.aMao).length ? parcial.aMao : null;
  if ("movidas" in parcial) atributos.movidas = parcial.movidas && parcial.movidas.length ? parcial.movidas : null;
  editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, atributos));
}

/**
 * As listas do bloco depois do que a pessoa mudou: a principal e, quando o
 * modelo as separa e saem neste bloco, as consultadas.
 */
export function listasDoBloco(
  dados: { estilo: ReferenciaPronta[]; consultadas?: ReferenciaPronta[] } | undefined,
  attrs: Record<string, unknown>,
): { principal: ReturnType<typeof comAsMudancas>; consultadas?: ReturnType<typeof comAsMudancas> } | null {
  if (!dados) return null;
  const mudancas = mudancasDoNo(attrs);
  return { principal: comAsMudancas(dados.estilo, mudancas), ...(dados.consultadas ? { consultadas: comAsMudancas(dados.consultadas, mudancas) } : {}) };
}

interface Props {
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
  controle: ControleDaReferenciaNaLista;
  /** O título da lista das obras consultadas, quando sai à parte. */
  tituloDasConsultadas: string;
}

/** Desenha as referências dentro de cada bloco "Lista de referências" do texto. */
export function ListasDosBlocos({ listas, editor, controle, tituloDasConsultadas }: Props) {
  useSyncExternalStore(listas.ouvir, listas.ler);
  const chaves = chavesDasVistas(listas.blocos());
  return (
    <>
      {listas.blocos().map((vista) => createPortal(<ListaNoBloco key={chaves.get(vista)} vista={vista} listas={listas} editor={editor} controle={controle} tituloDasConsultadas={tituloDasConsultadas} />, vista.dom))}
    </>
  );
}

const numeros = new WeakMap<VistaDoBloco, number>();
let proximo = 1;
function chavesDasVistas(vistas: VistaDoBloco[]) {
  for (const v of vistas) if (!numeros.has(v)) numeros.set(v, proximo++);
  return numeros;
}

function ListaNoBloco({ vista, listas, editor, controle, tituloDasConsultadas }: Props & { vista: VistaDoBloco }) {
  const lido = vista.ler();
  // Enquanto o processador monta, a abelhinha (só depois de uma pausa: nas esperas curtas, nada aparece).
  const espera = useEspera(listas.esperando);
  const dados = lido ? listas.daPosicao(lido.pos) : undefined;
  const prontas = lido ? listasDoBloco(dados, lido.no.attrs) : null;
  const ordem = lido && editor ? ordemDe(editor, lido.pos) : 0;

  const tem = !!prontas && (prontas.principal.referencias.length > 0 || !!prontas.consultadas?.referencias.length);
  const nAvisos = (prontas?.principal.avisos.length ?? 0) + (prontas?.consultadas?.avisos.length ?? 0);

  return (
    <>
      {tem ? (
        <>
          <ListaDeObras lista={prontas!.principal.referencias} avisos={prontas!.principal.avisos.map((a) => a.referencia)} lido={lido} editor={editor} controle={controle} listas={listas} estilo={dados!.estilo} />
          {prontas!.consultadas && prontas!.consultadas.referencias.length > 0 && (
            <>
              <strong className="lr-subtitulo">{tituloDasConsultadas}</strong>
              <ListaDeObras lista={prontas!.consultadas.referencias} avisos={prontas!.consultadas.avisos.map((a) => a.referencia)} lido={lido} editor={editor} controle={controle} listas={listas} estilo={dados!.consultadas!} />
            </>
          )}
          {nAvisos > 0 && (
            <span className="lr-aviso-geral" role="status">
              {nAvisos === 1 ? "Uma referência escrita à mão não acompanha as mudanças." : `${nAvisos} referências escritas à mão não acompanham as mudanças.`} Clique nela para ver o que o Apud escreveria agora.
            </span>
          )}
        </>
      ) : (
        <span className="dica">{mensagemSemObras(listas, dados !== undefined, ordem)}</span>
      )}
      <span className="lr-espera dica" aria-live="polite">
        {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
        {listas.esperando && "Montando a lista"}
        {listas.esperando && !espera.visivel ? "…" : ""}
      </span>
    </>
  );
}

/** O que o bloco diz quando não tem obras para mostrar. */
function mensagemSemObras(listas: ListasNoTexto, montada: boolean, ordem: number): string {
  if (!montada || !listas.pronta) return "As obras citadas entram aqui, na ordem e na forma da norma.";
  if (listas.pronta.porCapitulo) return "Nenhuma obra foi citada neste capítulo.";
  if (ordem > 0) return "A lista de referências sai uma vez só, no primeiro bloco.";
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
  /** Os códigos das referências escritas à mão que não acompanharam as mudanças. */
  avisos: string[];
  lido: { pos: number } | null;
  editor: EditorTipTap | null;
  controle: ControleDaReferenciaNaLista;
  listas: ListasNoTexto;
  /** A lista como o estilo a monta (para saber para onde cada referência pode ir). */
  estilo: ReferenciaPronta[];
}

function ListaDeObras({ lista, avisos, lido, editor, controle, listas, estilo }: ListaProps) {
  const abrir = (ev: { currentTarget: HTMLElement }, id: string) => {
    if (!lido) return;
    const r = ev.currentTarget.getBoundingClientRect();
    controle.abrir(lido.pos, id, { x: r.left, y: r.bottom + 6, acima: r.top - 6 });
  };
  const mover = (id: string, para: ParaOnde) => {
    if (!lido || !editor) return;
    const no = editor.state.doc.nodeAt(lido.pos);
    if (!no) return;
    const novas = movendoNaLista(estilo, mudancasDoNo(no.attrs), id, para);
    if (novas === undefined) return;
    gravarNoBloco(editor, lido.pos, { movidas: novas });
    listas.blocoMudou();
    // O foco acompanha a referência que se moveu.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-referencia="${CSS.escape(id)}"]`)?.focus());
  };
  return (
    <ol className="lr-lista">
      {lista.map((r) => (
        <li
          key={r.id}
          data-referencia={r.id}
          className={`lr-ref ${r.automatica ? "a-mao" : ""} ${r.movida ? "movida" : ""}`.trim()}
          tabIndex={0}
          role="button"
          aria-label="Referência. Enter abre as opções; Alt com seta para cima ou para baixo move."
          onClick={(ev) => abrir(ev, r.id)}
          onKeyDown={(ev) => {
            if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) {
              ev.preventDefault();
              mover(r.id, ev.key === "ArrowUp" ? "cima" : "baixo");
            } else if (ev.key === "Enter" || ev.key === " " || ev.key === "F2") {
              ev.preventDefault();
              abrir(ev, r.id);
            }
          }}
        >
          <span className="lr-texto">
            <PedacosDaLista pedacos={r.pedacos} />
          </span>
          {(r.automatica || r.movida || avisos.includes(r.id)) && (
            <span className="lr-selos">
              {r.automatica && <span className="lr-selo">à mão</span>}
              {r.movida && <span className="lr-selo">movida</span>}
              {avisos.includes(r.id) && <span className="lr-selo lr-selo-aviso">mudou</span>}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
