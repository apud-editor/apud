// @vitest-environment jsdom
// R8h, linha 79: o aviso "O modelo mudou" tem de aparecer também na prévia do navegador (`npm run dev`), onde o React
// roda cada efeito duas vezes (StrictMode: monta, desmonta e monta de novo). O efeito de antes guardava numa `ref` que
// o aviso já tinha sido dado, então a segunda rodada não o punha de volta e ele sumia.

import { StrictMode, act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { useAvisoDoModeloMudou } from "./aviso-do-modelo-mudou";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Pergunta = { atual: { identificacao: { nome: string } } };
const pergunta = (nome: string): Pergunta => ({ atual: { identificacao: { nome } } });

function montar(estrito: boolean) {
  const aparece = vi.fn();
  const some = vi.fn();
  function Tela({ p, edicao = false }: { p: Pergunta | undefined; edicao?: boolean }) {
    useAvisoDoModeloMudou(p, edicao, (q) => {
      aparece(q.atual.identificacao.nome);
      return some;
    });
    return null;
  }
  const raiz = createRoot(document.createElement("div"));
  const mostrar = (p: Pergunta | undefined, edicao = false) =>
    act(() => raiz.render(estrito ? <StrictMode><Tela p={p} edicao={edicao} /></StrictMode> : <Tela p={p} edicao={edicao} />));
  return { aparece, some, mostrar, desmontar: () => act(() => raiz.unmount()) };
}

describe("o aviso “O modelo mudou” (R8h, linha 79)", () => {
  it.each([false, true])("aparece ao abrir, e fica de pé (StrictMode: %s)", (estrito) => {
    const t = montar(estrito);
    t.mostrar(pergunta("ABNT"));
    // Com o StrictMode o aviso entra, sai e entra de novo: o que importa é que o último fique de pé.
    expect(t.aparece.mock.calls.length - t.some.mock.calls.length).toBe(1);
    t.desmontar();
    expect(t.aparece.mock.calls.length - t.some.mock.calls.length).toBe(0);
  });

  it("não volta sozinho quando a pergunta some e a mesma volta (desfazer uma decisão traz só a marca)", () => {
    const t = montar(false);
    const p = pergunta("ABNT");
    t.mostrar(p);
    t.mostrar(undefined);
    t.mostrar(p);
    expect(t.aparece).toHaveBeenCalledTimes(1);
  });

  it("avisa de novo quando o modelo muda outra vez, e nunca no Editor de modelo", () => {
    const t = montar(false);
    t.mostrar(pergunta("ABNT"));
    t.mostrar(pergunta("ABNT"));
    expect(t.aparece).toHaveBeenCalledTimes(2);
    const e = montar(false);
    e.mostrar(pergunta("ABNT"), true);
    expect(e.aparece).not.toHaveBeenCalled();
  });
});
