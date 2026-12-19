// O bloco "Referência da obra" como texto dentro do editor (parte 5f-3b): mostra
// a referência da obra, montada pela mesma conta do PDF (a lista de referências
// e o bloco saem do mesmo processador), na forma da lista. Clicar nela abre a
// janelinha do bloco (trocar a obra, "também na lista", escrever à mão).
//
// O bloco é do editor (extensoes.ts); o React desenha a referência dentro dele
// (um "portal"), para a abelhinha da espera ser a mesma das outras telas.
// As contas estão em citacoes/lista-a-mao.ts (referenciaDoBloco).

import type { Editor as EditorTipTap } from "@tiptap/react";
import { useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { ReferenciaAMao, ReferenciaDaObra } from "../documento/modelo";
import { referenciaDoBloco } from "../citacoes/lista-a-mao";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { ControleDaObraNoBloco, ListasNoTexto, VistaDoBloco } from "../editor/listas-no-texto";
import { andarPelasReferencias } from "../editor/entrar-nas-referencias";
import { PedacosDaLista } from "./ListaDeReferenciasNoTexto";

/** O que o nó do bloco guarda, como o bloco do arquivo (a obra, a marca e o texto à mão). */
export function blocoDoNo(attrs: Record<string, unknown>): Pick<ReferenciaDaObra, "obra" | "naLista" | "aMao"> {
  return {
    obra: typeof attrs.obra === "string" ? attrs.obra : "",
    ...(attrs.naLista ? { naLista: true as const } : {}),
    ...(attrs.aMao ? { aMao: attrs.aMao as ReferenciaAMao } : {}),
  };
}

/** Guarda no nó do bloco o que a pessoa mudou (o campo vazio sai do nó). */
export function gravarNoBlocoDaObra(editor: EditorTipTap, pos: number, parcial: { obra?: string; naLista?: boolean; aMao?: ReferenciaAMao | null }) {
  const no = editor.state.doc.nodeAt(pos);
  if (!no) return;
  const atributos = { ...no.attrs, ...parcial };
  editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, atributos));
}

interface Props {
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
  controle: ControleDaObraNoBloco;
}

/** Desenha a referência dentro de cada bloco "Referência da obra" do texto. */
export function BlocosDaObra({ listas, editor, controle }: Props) {
  useSyncExternalStore(listas.ouvir, listas.ler);
  const chaves = chavesDasVistas(listas.blocosDaObra());
  return (
    <>
      {listas.blocosDaObra().map((vista) => createPortal(<ReferenciaNoBloco key={chaves.get(vista)} vista={vista} listas={listas} editor={editor} controle={controle} />, vista.dom))}
    </>
  );
}

const numeros = new WeakMap<VistaDoBloco, number>();
let proximo = 1;
function chavesDasVistas(vistas: VistaDoBloco[]) {
  for (const v of vistas) if (!numeros.has(v)) numeros.set(v, proximo++);
  return numeros;
}

export function ReferenciaNoBloco({ vista, listas, editor, controle }: Props & { vista: VistaDoBloco }) {
  const lido = vista.ler();
  // Enquanto o processador monta, a abelhinha (só depois de uma pausa: nas esperas curtas, nada aparece).
  const espera = useEspera(listas.esperando);
  const bloco = lido ? blocoDoNo(lido.no.attrs) : null;
  const pronta = bloco ? listas.pronta?.daObra[bloco.obra] : undefined;
  const { referencia, avisos } = bloco ? referenciaDoBloco(pronta, bloco, listas.pronta?.ordem) : { referencia: undefined, avisos: [] };
  const montada = !!listas.pronta;

  const abrir = (ev: { currentTarget: HTMLElement }) => {
    if (!lido) return;
    const r = ev.currentTarget.getBoundingClientRect();
    controle.abrir("bloco", lido.pos, { x: r.left, y: r.bottom + 6, acima: r.top - 6 });
  };

  const base = useId();
  const selos = [
    ...(bloco?.aMao ? ["à mão"] : []),
    ...(avisos.some((a) => a.tipo === "a-mao-mudou") ? ["mudou"] : []),
    ...(avisos.some((a) => a.tipo === "letra-do-ano") ? ["letra do ano"] : []),
    ...(bloco?.naLista ? ["na lista"] : []),
  ];

  return (
    <>
      <div
        className={`ro-ref ${referencia ? "" : "sem-obra"}`.trim()}
        data-obra-ref=""
        // Não é parada do Tab (R8a, linha 11): chega-se a ela pelo bloco selecionado, com o Enter.
        tabIndex={-1}
        role="button"
        aria-labelledby={`${base}-texto`}
        aria-describedby={`${base}-descricao`}
        onClick={abrir}
        onKeyDown={(ev) => {
          if (andarPelasReferencias(ev, editor?.view ?? null, lido?.pos ?? null)) return;
          if (ev.key === "Enter" || ev.key === " " || ev.key === "F2") {
            ev.preventDefault();
            abrir(ev);
          }
        }}
      >
        <span className="ro-texto" id={`${base}-texto`}>
          {referencia ? <PedacosDaLista pedacos={referencia.pedacos} /> : <span className="lr-dica">{montada && !listas.esperando ? "A obra foi apagada. Clique para escolher outra." : "A referência da obra entra aqui, na forma da norma."}</span>}
        </span>
        {/* O nome do botão é o texto da referência (M-71); as marcas e o que o teclado faz vão na descrição. */}
        <span className="oculto" id={`${base}-descricao`}>
          {selos.length ? `${selos.join(", ")}. ` : ""}Enter abre as opções; Esc volta ao texto.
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
      <span className="lr-espera lr-dica" aria-live="polite">
        {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
        {listas.esperando && "Montando a referência"}
        {listas.esperando && !espera.visivel ? "…" : ""}
      </span>
    </>
  );
}
