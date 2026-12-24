// @vitest-environment jsdom
// R17a: um trabalho renomeado deixa o nome livre, e outro pode abrir com ele. A tela do primeiro, com o texto dele, não pode
// servir ao segundo: gravaria um por cima do outro.
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

vi.mock("./telas/Painel", () => ({ default: ({ aoAbrir }: { aoAbrir: (a: string, t: unknown, novo: boolean) => void }) => <button onClick={() => aoAbrir("Relato.apud", "o primeiro", false)}>abrir</button> }));
vi.mock("./telas/EditorDeModelo", () => ({ default: () => null }));
vi.mock("./telas/TelaDoTrabalho", () => ({
  default: ({ trabalho, aoAbrirOutro }: { trabalho: string; aoAbrirOutro: (a: string, t: unknown, novo: boolean) => void }) => {
    const [aberto] = useState(trabalho);
    return <button onClick={() => aoAbrirOutro("Relato.apud", "o segundo", true)}>{aberto}</button>;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("outro trabalho com o nome de arquivo do que estava aberto abre numa tela nova", async () => {
  const { default: App } = await import("./App");
  const div = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(div);
  await act(async () => raiz.render(<App />));
  const botao = (texto: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent === texto);
  await act(async () => botao("abrir")!.click());
  await act(async () => botao("o primeiro")!.click());
  expect(botao("o segundo")).toBeDefined();
  act(() => raiz.unmount());
});
