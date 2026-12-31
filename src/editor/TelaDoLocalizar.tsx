// O Localizar e substituir (R6d; o jeito do Google Docs, decidido na R4b-6):
// - Ctrl+F: uma barrinha no alto do texto, à direita: o campo "Localizar no texto" (com "1 de 6" dentro), as setas de
//   anterior e próximo, o ⋯ (substituir e mais opções) e o ✕;
// - Ctrl+H (ou o ⋯): o cartão "Localizar e substituir", com o campo "Substituir por", dois interruptores e os botões
//   "Substituir" e "Substituir todos".
// As palavras achadas ficam marcadas no texto pela extensão de `localizar.ts`. Esc fecha e devolve o cursor ao texto.

import { useEffect, useLayoutEffect, useReducer, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { desfazerOPasso, despacharComoPasso, FRASE_DO_DESFAZER_RECUSADO } from "./historico-unico";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Interruptor } from "../pecas/Interruptor";
import { avisar } from "../pecas/Aviso";
import { registrarEsc } from "../pecas/camadas";
import { voltarAoTexto } from "./voltar-ao-texto";
import { andarNosAchados, contarOsDeFora, irParaOAchado, fraseDosDeFora, fraseDosNoCodigo, limparABusca, localizarAgora, podeTrocar, procurar, substituirTodos, substituirUm, type Achado } from "./localizar";
import { zoomDe } from "../pecas/zoom";

export type ModoDoLocalizar = "barra" | "cartao";

type Props = {
  editor: EditorTipTap;
  modo: ModoDoLocalizar;
  /** Sobe a cada pedido de abrir (Ctrl+F de novo com ele já aberto): o campo volta a ter o foco e o texto marcado. */
  vez: number;
  /** O que estava selecionado no texto ao abrir (uma palavra, um trecho curto): já vai para o campo. */
  textoInicial: string;
  /** Recebe a função que anda entre as achadas, enquanto o Localizar está aberto: o F3 e o Ctrl+G valem com o cursor no texto (R24). */
  aoPedirParaAndar?: RefObject<((passo: 1 | -1) => void) | null>;
  aoMudarModo: (modo: ModoDoLocalizar) => void;
  aoFechar: () => void;
};

/** Leva a palavra achada para uma parte visível da folha, sem mexer no cursor (ele só vai para ela ao fechar). */
export function mostrarOAchado(editor: EditorTipTap, achado: Achado) {
  try {
    const folha = editor.view.dom.closest<HTMLElement>(".folha");
    if (!folha) return;
    const c = editor.view.coordsAtPos(achado.de);
    const r = folha.getBoundingClientRect();
    const margem = Math.min(96, r.height / 4);
    if (c.top < r.top + margem || c.bottom > r.bottom - margem) folha.scrollTop += (c.top + c.bottom) / 2 - (r.top + r.bottom) / 2;
  } catch {
    /* sem medidas (nos testes): nada a rolar */
  }
}

/** Texto selecionado que serve de busca: numa linha só e curto. */
export function buscaDaSelecao(editor: EditorTipTap): string {
  const { from, to, empty } = editor.state.selection;
  if (empty || to - from > 80) return "";
  const t = editor.state.doc.textBetween(from, to, "\n", "");
  return /\n|\uFFFC/.test(t) ? "" : t;
}

/** W37: as larguras do cartão do Ctrl+H: a de sempre e a menor em que o que ele tem ainda cabe. */
export const LARGURA_DO_CARTAO = 312;
export const LARGURA_MENOR_DO_CARTAO = 256;
/** O espaço que fica entre a ponta das linhas do texto e o cartão. */
const FOLGA_DO_TEXTO = 8;

/** A pausa na digitação antes de procurar; uma letra só acha quase o texto todo, e espera mais (R17b). */
const PAUSA_DA_BUSCA_MS = 150;
const PAUSA_DA_PRIMEIRA_LETRA_MS = 500;

/**
 * W37: a largura do cartão do Ctrl+H para não cobrir a ponta das linhas: o espaço livre entre o fim das linhas e a borda
 * direita do cartão (menos a folga), entre a menor e a de sempre. Quando nem a menor cabe (a janela muito estreita), fica a
 * menor, e o cartão cobre o mínimo.
 */
export function larguraDoCartao(livre: number): number {
  return Math.round(Math.min(LARGURA_DO_CARTAO, Math.max(LARGURA_MENOR_DO_CARTAO, livre - FOLGA_DO_TEXTO)));
}

export function Localizar({ editor, modo, vez, textoInicial, aoPedirParaAndar, aoMudarModo, aoFechar }: Props) {
  const [consulta, setConsulta] = useState(textoInicial);
  const [substituir, setSubstituir] = useState("");
  const [diferenciar, setDiferenciar] = useState(false);
  const [ignorarAcentos, setIgnorarAcentos] = useState(false);
  const [, refazer] = useReducer((n: number) => n + 1, 0);
  const campo = useRef<HTMLDivElement>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(LARGURA_DO_CARTAO);

  // W37: o cartão mede o espaço entre a ponta das linhas do texto e a borda direita dele, de novo quando a janela muda.
  useLayoutEffect(() => {
    if (modo !== "cartao") return;
    const medir = () => {
      const el = cartao.current;
      if (!el || editor.isDestroyed) return;
      const texto = editor.view.dom as HTMLElement;
      // A ponta das linhas: a borda direita de um parágrafo do texto (sem parágrafo, a do texto menos o recuo dele).
      const paragrafo = texto.querySelector<HTMLElement>(":scope > p");
      const r = (paragrafo ?? texto).getBoundingClientRect();
      if (!r.width) return;
      const fimDasLinhas = paragrafo ? r.right : r.right - (parseFloat(getComputedStyle(texto).paddingRight) || 0) * zoomDe(texto);
      setLargura(larguraDoCartao(el.getBoundingClientRect().right - fimDasLinhas));
    };
    medir();
    window.addEventListener("resize", medir);
    const observador = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    observador?.observe(editor.view.dom);
    return () => {
      window.removeEventListener("resize", medir);
      observador?.disconnect();
    };
  }, [editor, modo]);

  // O número "1 de 6" acompanha o texto: a cada mudança do documento.
  useEffect(() => {
    editor.on("transaction", refazer);
    return () => void editor.off("transaction", refazer);
  }, [editor]);

  // A busca nova (ou as opções) pede as palavras achadas e leva a primeira à vista. Enquanto a pessoa digita, ela espera uma
  // pausa curta (R17b): numa tese, procurar a cada letra travava a digitação. As teclas e os botões procuram na hora.
  const porProcurar = useRef<{ buscar: () => void; relogio: ReturnType<typeof setTimeout> } | null>(null);
  const procurarJa = () => {
    const p = porProcurar.current;
    if (!p) return;
    clearTimeout(p.relogio);
    porProcurar.current = null;
    p.buscar();
  };
  const opcoesDeAntes = useRef({ diferenciar, ignorarAcentos });
  useEffect(() => {
    const buscar = () => {
      if (editor.isDestroyed) return;
      procurar(editor.view, { consulta, diferenciar, ignorarAcentos });
      const e = localizarAgora(editor.state);
      if (e.atual !== null) mostrarOAchado(editor, e.achados[e.atual]!);
    };
    const mudouAOpcao = opcoesDeAntes.current.diferenciar !== diferenciar || opcoesDeAntes.current.ignorarAcentos !== ignorarAcentos;
    opcoesDeAntes.current = { diferenciar, ignorarAcentos };
    if (!consulta || mudouAOpcao || consulta === textoInicial) return buscar();
    const relogio = setTimeout(procurarJa, [...consulta].length === 1 ? PAUSA_DA_PRIMEIRA_LETRA_MS : PAUSA_DA_BUSCA_MS);
    porProcurar.current = { buscar, relogio };
    return () => {
      clearTimeout(relogio);
      porProcurar.current = null;
    };
    // só quando o que se procura muda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, consulta, diferenciar, ignorarAcentos]);

  // Abrir (ou pedir de novo): o foco vai para o campo e o que estava nele fica marcado.
  useEffect(() => {
    const entrada = campo.current?.querySelector<HTMLInputElement>("input");
    entrada?.focus();
    entrada?.select();
  }, [vez, modo]);

  // Ao sair (fechar ou desmontar), as palavras param de aparecer.
  useEffect(
    () => () => {
      if (!editor.isDestroyed) limparABusca(editor.view);
    },
    [editor],
  );

  const fecharRef = useRef<() => void>(() => {});
  // O Esc vale também quando o foco caiu no corpo da página (um botão que ficou parado some do foco): a pilha do Esc das peças.
  useEffect(() => registrarEsc(() => fecharRef.current()), []);

  const estado = localizarAgora(editor.state);
  const total = estado.achados.length;
  // O "Substituir" só troca no texto corrido e no das notas (R8d): o que está nas citações e nas referências fica de fora.
  const trocaveis = estado.achados.filter(podeTrocar).length;
  const deFora = fraseDosDeFora(contarOsDeFora(estado.achados));
  const noCodigo = fraseDosNoCodigo(estado.achados);
  // Na pausa da digitação, a conta da busca de antes não vale para o que está escrito.
  const conta = !consulta || estado.consulta !== consulta ? "" : total === 0 ? "0 de 0" : `${(estado.atual ?? 0) + 1} de ${total}`;

  const andar = (passo: 1 | -1) => {
    procurarJa();
    const a = andarNosAchados(editor.view, passo);
    if (a) mostrarOAchado(editor, a);
  };

  const andarRef = useRef(andar);
  andarRef.current = andar;
  useEffect(() => {
    if (!aoPedirParaAndar) return;
    aoPedirParaAndar.current = (passo) => andarRef.current(passo);
    return () => void (aoPedirParaAndar.current = null);
  }, [aoPedirParaAndar]);

  /** Esc: o cursor vai para a palavra atual (selecionada) e o foco volta ao texto. */
  const fechar = () => {
    procurarJa();
    const e = localizarAgora(editor.state);
    const atual = e.atual !== null ? e.achados[e.atual] : null;
    if (atual && !editor.isDestroyed) {
      const { doc } = editor.state;
      // Numa peça (a citação, a referência, a nota), a peça inteira fica selecionada.
      const selecao = atual.onde && atual.onde !== "texto" ? NodeSelection.create(doc, atual.de) : TextSelection.create(doc, atual.de, atual.ate);
      editor.view.dispatch(editor.state.tr.setSelection(selecao).setMeta("addToHistory", false));
    }
    aoFechar();
    // Sem um achado, a folha fica onde está (R18a); com um, ela já está nele.
    voltarAoTexto(editor);
  };

  fecharRef.current = fechar;

  /** O foco volta ao campo de busca (o botão que acabou de ser apertado pode ter parado de valer e perdido o foco). */
  const voltarAoCampo = () => campo.current?.querySelector<HTMLInputElement>("input")?.focus();

  const substituirAtual = () => {
    procurarJa();
    const e = localizarAgora(editor.state);
    if (e.atual === null) return;
    const tr = substituirUm(editor.state, e.achados[e.atual]!, substituir, { diferenciar });
    if (!tr) {
      // A atual está numa citação ou referência, que não muda: vai para a próxima que pode ser trocada.
      const n = e.achados.length;
      for (let k = 1; k < n; k++) {
        const i = (e.atual + k) % n;
        if (!podeTrocar(e.achados[i]!)) continue;
        const a = irParaOAchado(editor.view, i);
        if (a) mostrarOAchado(editor, a);
        break;
      }
      return;
    }
    editor.view.dispatch(tr);
    const depois = localizarAgora(editor.state);
    if (depois.atual !== null) mostrarOAchado(editor, depois.achados[depois.atual]!);
    voltarAoCampo();
  };

  const substituirTudo = () => {
    procurarJa();
    const r = substituirTodos(editor.state, consulta, { diferenciar, ignorarAcentos }, substituir);
    if (!r) {
      avisar({ texto: "Nada para trocar: essa palavra não está no texto." });
      return;
    }
    if (!r.tr) {
      avisar({ texto: "Nada para trocar: essa palavra só está em citações ou referências cruzadas, que não mudam." });
      return;
    }
    // Uma troca só no histórico: um Ctrl+Z desfaz todas, mesmo logo depois de a pessoa ter escrito. O "Desfazer" do aviso
    // desfaz só elas (R6k-2): se a pessoa já mudou outra coisa (o texto ou a configuração), ele não desfaz a outra.
    const marca = despacharComoPasso(editor.view, r.tr);
    avisar({
      texto: r.quantas === 1 ? "1 troca feita." : `${r.quantas} trocas feitas.`,
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            if (editor.isDestroyed) return;
            if (!desfazerOPasso(editor.view, marca)) return void avisar({ texto: FRASE_DO_DESFAZER_RECUSADO });
            editor.commands.focus();
          },
        },
      ],
    });
    voltarAoCampo();
  };

  const aoTeclar = (ev: KeyboardEvent<HTMLElement>) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      fechar();
    } else if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === "h") {
      ev.preventDefault();
      aoMudarModo("cartao");
    }
  };

  const aoTeclarNoCampo = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      andar(ev.shiftKey ? -1 : 1);
    }
  };
  const aoTeclarNoSubstituir = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      substituirAtual();
    }
  };

  const campoDeBusca = (rotulo: string) => (
    <div className="localizar__campo" ref={campo}>
      <CampoDeTexto rotulo={rotulo} placeholder={rotulo} value={consulta} onChange={setConsulta} onKeyDown={aoTeclarNoCampo} spellCheck={false} autoComplete="off" />
      <span className="localizar__conta" aria-live="polite">
        {conta}
      </span>
    </div>
  );
  const setas = (
    <>
      <BotaoDeIcone nome="Anterior (Shift+Enter)" icone="seta-esquerda" altura={28} disabled={total === 0} onClick={() => andar(-1)} />
      <BotaoDeIcone nome="Próximo (Enter)" icone="seta-direita" altura={28} disabled={total === 0} onClick={() => andar(1)} />
    </>
  );

  if (modo === "barra") {
    return (
      <div className="localizar localizar--barra" role="search" aria-label="Localizar no texto" onKeyDown={aoTeclar}>
        {campoDeBusca("Localizar no texto")}
        {setas}
        <BotaoDeIcone nome="Substituir e mais opções (Ctrl+H)" icone="mais" altura={28} onClick={() => aoMudarModo("cartao")} />
        <BotaoDeIcone nome="Fechar (Esc)" icone="fechar" altura={28} onClick={fechar} />
      </div>
    );
  }
  return (
    <div ref={cartao} className="localizar localizar--cartao" role="search" aria-label="Localizar e substituir" onKeyDown={aoTeclar} style={largura < LARGURA_DO_CARTAO ? { width: largura } : undefined}>
      <div className="localizar__topo">
        <h2 className="localizar__titulo">Localizar e substituir</h2>
        <BotaoDeIcone nome="Fechar (Esc)" icone="fechar" altura={28} onClick={fechar} />
      </div>
      <div className="localizar__linha">
        {campoDeBusca("Localizar")}
        {setas}
      </div>
      <CampoDeTexto rotulo="Substituir por" placeholder="Substituir por" value={substituir} onChange={setSubstituir} onKeyDown={aoTeclarNoSubstituir} spellCheck={false} autoComplete="off" />
      {deFora || noCodigo ? <p className="localizar__apoio">{[deFora, noCodigo].filter(Boolean).join(". ")}</p> : null}
      <div className="localizar__opcoes">
        <Interruptor ligado={diferenciar} aoMudar={setDiferenciar}>
          Diferenciar maiúsculas e minúsculas
        </Interruptor>
        <Interruptor ligado={ignorarAcentos} aoMudar={setIgnorarAcentos}>
          Ignorar acentos
        </Interruptor>
      </div>
      <div className="localizar__pe">
        <Botao altura={32} onClick={substituirAtual} disabled={trocaveis === 0}>
          Substituir
        </Botao>
        <Botao altura={32} variante="principal" onClick={substituirTudo} disabled={trocaveis === 0}>
          Substituir todos
        </Botao>
      </div>
    </div>
  );
}
