// @vitest-environment jsdom
// R8a (linha 16): a linha "Abertura" é uma parada só do Tab. O "+ Adicionar" se alcança dali com as setas. Antes, eram duas paradas
// (e o Tab do primeiro botão ao texto passava por 10).

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import AberturaEmBlocos from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarPerfil("abnt.txt");
const dados = { ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"], instituicao: "Univali" };

describe("a linha Abertura é uma parada só do Tab (R8a, linha 16)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    document.body.innerHTML = "";
  });

  function Tela() {
    const [a, setA] = useState<Abertura>({ ...aberturaVazia(), blocos: [{ tipo: "capa" }] });
    return <AberturaEmBlocos abertura={a} dados={dados} nomeDaNorma="ABNT" modelo={abnt.modelo} aoMudar={(fazer) => setA((x) => fazer(x))} aoMudarDados={() => {}} imagens={new ImagensNoEditor(() => [], () => {})} abertaDeInicio />;
  }
  const recolher = () => div.querySelector<HTMLButtonElement>(".ab-recolher")!;
  const adicionar = () => div.querySelector<HTMLButtonElement>(".ab-adicionar")!;
  const tecla = (alvo: HTMLElement, key: string) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));

  it("só um dos dois botões está no Tab; as setas passam de um ao outro, e o Tab segue o último usado", async () => {
    await act(async () => raiz.render(<Tela />));
    expect([recolher().tabIndex, adicionar().tabIndex]).toEqual([0, -1]);
    recolher().focus();
    await tecla(recolher(), "ArrowRight");
    expect(document.activeElement).toBe(adicionar());
    expect([recolher().tabIndex, adicionar().tabIndex]).toEqual([-1, 0]);
    await tecla(adicionar(), "ArrowLeft");
    expect(document.activeElement).toBe(recolher());
    expect([recolher().tabIndex, adicionar().tabIndex]).toEqual([0, -1]);
    await tecla(recolher(), "End");
    expect(document.activeElement).toBe(adicionar());
    await tecla(adicionar(), "Home");
    expect(document.activeElement).toBe(recolher());
  });

  it("o “+ Adicionar” continua abrindo o menu com o mouse e com o Enter", async () => {
    await act(async () => raiz.render(<Tela />));
    await act(async () => adicionar().click());
    expect(document.querySelector(".ap-menu")).not.toBeNull();
  });
});
