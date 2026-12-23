// A barra que aparece em cima do que se selecionou (R15c): negrito, itálico, sublinhado, riscado, os três marca-textos e "tirar".
// Fica logo depois do texto na ordem da tela: o Tab entra nela, e o Esc volta ao texto.

import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { useEffect, useLayoutEffect, useReducer, useRef, useState, type RefObject } from "react";
import { BotaoDeIcone } from "../../pecas/Botao";
import type { NomeDeIcone } from "../../pecas/funcoes";
import type { CorDoMarcaTexto, MarcaDaAnotacao } from "../modelo";

const MARCAS: [MarcaDaAnotacao, string, NomeDeIcone, string?][] = [
  ["negrito", "Negrito", "negrito", "Ctrl+B"],
  ["italico", "Itálico", "italico", "Ctrl+I"],
  ["sublinhado", "Sublinhado", "sublinhado", "Ctrl+U"],
  ["riscado", "Riscado", "riscado"],
];
const CORES: [CorDoMarcaTexto, string][] = [
  ["mel", "Marca-texto mel"],
  ["verde", "Marca-texto verde"],
  ["rosa", "Marca-texto rosa"],
];

/** O que há dentro da barra, sem saber do texto: é o que a galeria mostra parado. */
export function BotoesDaSelecao({ ligada, aoMarcar, aoPintar }: { ligada: (m: MarcaDaAnotacao | CorDoMarcaTexto) => boolean; aoMarcar: (m: MarcaDaAnotacao) => void; aoPintar: (cor: CorDoMarcaTexto | null) => void }) {
  return (
    <>
      {MARCAS.map(([marca, nome, icone, atalho]) => (
        <BotaoDeIcone key={marca} nome={nome} icone={icone} altura={28} ligado={ligada(marca)} data-dica={atalho ? `${nome} (${atalho})` : nome} onClick={() => aoMarcar(marca)} />
      ))}
      <span className="an-selecao__fio" aria-hidden="true" />
      {CORES.map(([cor, nome]) => (
        <button key={cor} type="button" className="an-selecao__cor" data-cor={cor} aria-label={nome} data-dica={nome} aria-pressed={ligada(cor)} onClick={() => aoPintar(cor)} />
      ))}
      <button type="button" className="an-selecao__cor" data-cor="nenhuma" aria-label="Tirar o marca-texto" data-dica="Tirar o marca-texto" onClick={() => aoPintar(null)} />
    </>
  );
}

/** `folha`: quem envolve o texto, e em relação a quem a barra se põe. `teto`: onde a barra do alto termina, na tela. */
export function BarraDeSelecao({ editor, folha, teto }: { editor: Editor; folha: RefObject<HTMLElement | null>; teto: () => number }) {
  const [, refazer] = useReducer((n: number) => n + 1, 0);
  const caixa = useRef<HTMLDivElement>(null);
  /** Com o botão do mouse apertado, a pessoa ainda está escolhendo. */
  const [escolhendo, setEscolhendo] = useState(false);
  const [calada, setCalada] = useState(false);
  useEffect(() => {
    const dom = editor.view.dom;
    const apertar = () => setEscolhendo(true);
    const soltar = () => setEscolhendo(false);
    const aoSelecionar = () => setCalada(false);
    editor.on("transaction", refazer);
    editor.on("selectionUpdate", aoSelecionar);
    editor.on("focus", refazer);
    editor.on("blur", refazer);
    dom.addEventListener("mousedown", apertar);
    window.addEventListener("mouseup", soltar);
    window.addEventListener("resize", refazer);
    return () => {
      editor.off("transaction", refazer);
      editor.off("selectionUpdate", aoSelecionar);
      editor.off("focus", refazer);
      editor.off("blur", refazer);
      dom.removeEventListener("mousedown", apertar);
      window.removeEventListener("mouseup", soltar);
      window.removeEventListener("resize", refazer);
    };
  }, [editor]);

  const { selection, doc } = editor.state;
  const comTexto = !selection.empty && !(selection instanceof NodeSelection) && doc.textBetween(selection.from, selection.to, " ").trim() !== "";
  const aqui = editor.view.hasFocus() || !!caixa.current?.contains(document.activeElement);
  const aberta = comTexto && aqui && !escolhendo && !calada;

  useLayoutEffect(() => {
    const el = caixa.current;
    const pai = folha.current;
    if (!aberta || !el || !pai) return;
    const c = editor.view.coordsAtPos(selection.from, 1);
    const fim = editor.view.coordsAtPos(selection.to, -1);
    const r = pai.getBoundingClientRect();
    const mesma = Math.abs(c.top - fim.top) < 4;
    const meio = mesma ? (c.left + fim.left) / 2 : c.left + el.offsetWidth / 2;
    const left = Math.max(0, Math.min(meio - r.left - el.offsetWidth / 2, r.width - el.offsetWidth));
    // Sem lugar em cima (a seleção começa debaixo da barra do alto), vai para baixo do fim dela.
    const emCima = c.top - el.offsetHeight - 6;
    el.style.left = `${left}px`;
    el.style.top = `${(emCima < teto() ? fim.bottom + 6 : emCima) - r.top}px`;
  });

  if (!aberta) return null;
  return (
    <div
      ref={caixa}
      className="an-selecao"
      role="toolbar"
      aria-label="Aparência do que está selecionado"
      // O clique não tira a seleção do texto.
      onMouseDown={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setCalada(true);
          editor.view.focus();
        } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const botoes = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button"));
          const i = botoes.indexOf(e.target as HTMLElement);
          if (i < 0) return;
          e.preventDefault();
          botoes[(i + (e.key === "ArrowRight" ? 1 : -1) + botoes.length) % botoes.length].focus();
        }
      }}
      onBlur={() => requestAnimationFrame(refazer)}
    >
      <BotoesDaSelecao
        ligada={(m) => (m === "mel" || m === "verde" || m === "rosa" ? editor.isActive("marcaTexto", { cor: m }) : editor.isActive(m))}
        aoMarcar={(marca) => {
          editor.commands.toggleMark(marca);
          refazer();
        }}
        aoPintar={(cor) => {
          if (cor) editor.commands.setMark("marcaTexto", { cor });
          else editor.commands.unsetMark("marcaTexto");
          refazer();
        }}
      />
    </div>
  );
}
