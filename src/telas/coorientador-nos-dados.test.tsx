// @vitest-environment jsdom
// O campo Coorientador, ao lado do Orientador, em Configurações › Dados (R27o-4, item 36): mais de um, e pode ficar vazio.

import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { documentoVazio, type DadosDoTrabalho } from "../documento/modelo";
import CamposDosDados from "./CamposDosDados";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("escrever, acrescentar e tirar", async () => {
  let agora = { ...documentoVazio().dados, tipo: "tcc", orientador: "Marta Ribeiro" } as DadosDoTrabalho;
  function Tela() {
    const [dados, setDados] = useState(agora);
    agora = dados;
    return <CamposDosDados dados={dados} aoMudar={setDados} completo />;
  }
  const onde = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(onde);
  await act(async () => raiz.render(<Tela />));
  const campos = () => [...onde.querySelectorAll<HTMLInputElement>('input[aria-label^="Coorientador"]')];
  const escrever = (i: number, texto: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campos()[i], texto);
      campos()[i].dispatchEvent(new Event("input", { bubbles: true }));
    });
  const clicar = (nome: string) => act(async () => onde.querySelector<HTMLButtonElement>(`button[aria-label="${nome}"]`)!.click());
  expect(campos().map((c) => c.value)).toEqual([""]);
  expect(onde.querySelector<HTMLButtonElement>('button[aria-label="Mais um coorientador"]')!.disabled).toBe(true);
  await escrever(0, "Carla Mendes");
  await clicar("Mais um coorientador");
  await escrever(1, "Rui Prado");
  expect(agora.coorientadores).toEqual(["Carla Mendes", "Rui Prado"]);
  await clicar("Tirar o coorientador 1");
  expect(agora.coorientadores).toEqual(["Rui Prado"]);
  await act(async () => raiz.unmount());
  onde.remove();
});
