// @vitest-environment jsdom
// O aviso da caixa vazia espera a equação aberta fechar (R27a-2): a caixa que falta preencher está à vista.

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useAvisoDasFormulas } from "./aviso-das-formulas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const tela = vi.hoisted(() => ({ aberta: false, ouvir: [] as Array<() => void> }));
vi.mock("./equacao-aberta", () => ({
  equacaoAberta: () => (tela.aberta ? {} : null),
  ouvirAEquacaoAberta: (f: () => void) => (tela.ouvir.push(f), () => void 0),
}));

it("não avisa enquanto a pessoa preenche; ao fechar, espera a conta nova", () => {
  let mudou = () => {};
  const c = {
    versao: 0,
    avisosDoTexto: [] as Array<{ tipo: "formula-com-erro"; mensagem: string }>,
    ouvir: (f: () => void) => ((mudou = f), () => void 0),
    ler: () => c.versao,
    agendar: vi.fn(),
  };
  const refez = (...m: string[]) =>
    act(() => {
      c.avisosDoTexto = m.map((mensagem) => ({ tipo: "formula-com-erro", mensagem }));
      c.versao++;
      mudou();
    });
  const abre = (sim: boolean) => act(() => ((tela.aberta = sim), tela.ouvir.forEach((f) => f())));
  const result = { current: "" };
  const Aviso = () => ((result.current = useAvisoDasFormulas(c)), null);
  const raiz = createRoot(document.createElement("div"));
  const rerender = () => act(() => raiz.render(<Aviso />));
  rerender();

  abre(true);
  refez("Ficou uma caixa vazia");
  expect(result.current).toBe("");
  // A pessoa preencheu e fechou: a tela que se redesenha antes da conta nova não mostra o aviso velho.
  abre(false);
  rerender();
  expect(result.current).toBe("");
  expect(c.agendar).toHaveBeenCalledTimes(1);
  refez("Ficou uma caixa vazia");
  expect(result.current).toBe("Ficou uma caixa vazia");
  // Abrir e fechar outra não tira nem repete o que já estava avisado.
  abre(true);
  refez("Ficaram caixas vazias em 2 fórmulas");
  expect(result.current).toBe("Ficou uma caixa vazia");
  abre(false);
  refez();
  expect(result.current).toBe("");
  act(() => raiz.unmount());
});
