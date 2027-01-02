// A página do teste da Abertura pelo teclado (abertura-no-teclado.test.ts): a Abertura do programa, com o estilo dele, e um lugar de
// mentira para o texto, que só diz que o cursor chegou.
import { createElement as h, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Abertura, DadosDoTrabalho } from "../../src/documento/modelo";
import { ImagensNoEditor } from "../../src/editor/imagens";
import type { ModeloResolvido } from "../../src/modelos/tipos";
import AberturaEmBlocos from "../../src/telas/AberturaEmBlocos";
import CamposDosDados from "../../src/telas/CamposDosDados";
import "../../src/estilo/abertura.css";
import "../../src/estilo/campo-do-titulo.css";

const w = window as unknown as Record<string, unknown>;
let raiz: ReturnType<typeof createRoot> | undefined;
let agora: { abertura?: Abertura; dados?: DadosDoTrabalho } = {};

const nova = () => {
  raiz?.unmount();
  agora = {};
  raiz = createRoot(document.getElementById("a") as HTMLElement);
  return raiz;
};
w.por = (modelo: string, abertura: Abertura, dados: DadosDoTrabalho) => {
  const norma = JSON.parse(modelo, (_c, v) => (v && typeof v === "object" && Array.isArray(v.mapa) ? new Map(v.mapa) : v)) as ModeloResolvido;
  const imagens = new ImagensNoEditor(() => [], () => {});
  function Tela() {
    const [a, setA] = useState(abertura);
    const [d, setD] = useState(dados);
    agora = { abertura: a, dados: d };
    return h(AberturaEmBlocos, { abertura: a, dados: d, nomeDaNorma: "", modelo: norma, aoMudar: (f) => setA((x) => f(x)), aoMudarDados: setD, imagens, abertaDeInicio: true, aoSeguirParaOTexto: () => document.getElementById("texto")?.focus() });
  }
  nova().render(h(Tela));
};
w.porDados = (dados: DadosDoTrabalho) => {
  function Tela() {
    const [d, setD] = useState(dados);
    agora = { dados: d };
    return h(CamposDosDados, { dados: d, aoMudar: setD });
  }
  nova().render(h(Tela));
};
w.agora = () => agora;
/** Onde o cursor está: o nome do campo, e "botão" antes dele quando não é um campo. */
w.onde = () => {
  const e = document.activeElement as HTMLElement;
  if (e.id === "texto") return "o texto";
  const nome = e.getAttribute("aria-label") ?? (e as HTMLInputElement).labels?.[0]?.textContent ?? e.closest(".ab-peca")?.querySelector(".ab-peca-rotulo, label")?.textContent ?? e.textContent ?? "";
  return `${e.matches("input, textarea, [contenteditable]") ? "" : "botão "}${nome.trim()}`;
};
w.folego = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 30)));
w.pronto = true;
