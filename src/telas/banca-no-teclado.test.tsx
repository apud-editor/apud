// @vitest-environment jsdom
// "+ Membro" e "+ Orientador" levam o cursor ao nome de quem entrou na banca (R27o-1, item 12), na peça da folha e em Configurações.

import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import type { DadosDoTrabalho } from "../documento/modelo";
import MembrosDaBanca from "./MembrosDaBanca";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Banca({ emTabela }: { emTabela: boolean }) {
  const [dados, setDados] = useState({ tipo: "tcc", idioma: "pt-BR", titulo: "", autores: [], orientador: "Rui Prado", coorientadores: ["", "Carla Mendes"], banca: [{ nome: "Caio Matos" }] } as unknown as DadosDoTrabalho);
  return <MembrosDaBanca dados={dados} aoMudar={setDados} emTabela={emTabela} focarAoAbrir={!emTabela} />;
}

it.each([["na folha", false], ["em Configurações", true]])("%s", async (_, emTabela) => {
  const onde = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(onde);
  await act(async () => raiz.render(<Banca emTabela={emTabela} />));
  const clicar = (rotulo: string) =>
    act(async () => {
      const botao = [...onde.querySelectorAll("button")].find((b) => b.textContent === rotulo)!;
      botao.focus();
      botao.click();
    });
  const nomes = () => [...onde.querySelectorAll<HTMLInputElement>('input[aria-label="Nome"]')];
  await clicar("+ Membro");
  expect(nomes()).toHaveLength(2);
  expect(document.activeElement).toBe(nomes()[1]);
  // O orientador entra no alto da banca.
  await clicar("+ Orientador");
  expect(nomes()[0].value).toBe("Rui Prado");
  expect(document.activeElement).toBe(nomes()[0]);
  // E o coorientador (R27o-4), logo depois dele: o primeiro com nome. O botão some quando todos estão na banca.
  await clicar("+ Coorientador");
  expect(nomes().map((n) => n.value)).toEqual(["Rui Prado", "Carla Mendes", "Caio Matos", ""]);
  expect(document.activeElement).toBe(nomes()[1]);
  expect([...onde.querySelectorAll("button")].some((b) => b.textContent === "+ Coorientador")).toBe(false);
  await act(async () => raiz.unmount());
  onde.remove();
});
