// @vitest-environment jsdom
// R14b (item 3): a capa se preenche pelo teclado. Com um campo aberto, Tab e Enter guardam e abrem o de baixo; Shift+Tab, o
// de cima. (R14b, item 8: e o histórico da Abertura diz à barra se há o que desfazer.)

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type DadosDoTrabalho } from "../documento/modelo";
import { focoNaAbertura } from "../editor/foco-na-abertura";
import { ImagensNoEditor } from "../editor/imagens";
import AberturaEmBlocos from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarPerfil("abnt.txt");
const nada = () => {};
const imagens = new ImagensNoEditor(() => [], nada);
let dadosAgora: DadosDoTrabalho;

function Capa() {
  const [dados, setDados] = useState<DadosDoTrabalho>({ ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"] });
  const [abertura, setAbertura] = useState(() => ({ ...aberturaVazia(), blocos: [{ tipo: "capa" as const }] }));
  dadosAgora = dados;
  return <AberturaEmBlocos abertura={abertura} dados={dados} nomeDaNorma="ABNT" modelo={abnt.modelo} aoMudar={(f) => setAbertura((a) => f(a) as typeof a)} aoMudarDados={setDados} imagens={imagens} abertaDeInicio />;
}

describe("a capa pelo teclado", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(async () => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
    await act(async () => raiz.render(<Capa />));
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const pecas = () => Array.from(div.querySelectorAll<HTMLElement>(".ab-faixa .ab-peca:not(.logo)"));
  const rotulo = () => document.activeElement?.closest(".ab-peca")?.querySelector(".ab-peca-rotulo, label")?.textContent;
  const abrir = async (nome: string) => act(async () => pecas().find((p) => p.querySelector(".ab-peca-rotulo")?.textContent === nome)!.click());
  const escrever = async (valor: string) =>
    act(async () => {
      const campo = document.activeElement as HTMLInputElement;
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const tecla = async (key: string, mais: KeyboardEventInit = {}) => {
    const evento = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...mais });
    await act(async () => void document.activeElement!.dispatchEvent(evento));
    return evento;
  };

  it("Tab e Enter guardam e abrem o de baixo; Shift+Tab volta", async () => {
    await abrir("Instituição");
    await escrever("Universidade X");
    await tecla("Tab");
    expect(dadosAgora.instituicao).toBe("Universidade X");
    expect(rotulo()).toBe("Curso");
    await escrever("Psicologia");
    await tecla("Enter");
    expect(dadosAgora.curso).toBe("Psicologia");
    expect(rotulo()).toBe("Autoria");
    // No campo de várias linhas, o Enter quebra a linha (não é nosso) e o Ctrl+Enter passa adiante.
    expect((await tecla("Enter")).defaultPrevented).toBe(false);
    expect(rotulo()).toBe("Autoria");
    await tecla("Tab", { shiftKey: true });
    expect(rotulo()).toBe("Curso");
  });

  it("um valor recusado fica aberto, e o último campo segue o caminho de sempre", async () => {
    await abrir("Ano");
    await escrever("abc");
    await tecla("Tab", { shiftKey: true });
    expect(rotulo()).toBe("Ano");
    expect(div.querySelector('[role="alert"]')).not.toBeNull();
    await escrever("2027");
    // No último, o Tab não é interceptado: o campo guarda ao perder o foco.
    expect((await tecla("Tab")).defaultPrevented).toBe(false);
    await tecla("Enter");
    expect(dadosAgora.ano).toBe(2027);
    expect(pecas().every((p) => !p.classList.contains("editando"))).toBe(true);
  });

  it("o histórico da Abertura diz à barra quando há o que desfazer", async () => {
    await abrir("Curso");
    expect(focoNaAbertura.ler()).toMatchObject({ podeDesfazer: false, podeRefazer: false });
    await escrever("Psicologia");
    await tecla("Enter");
    expect(focoNaAbertura.ler()).toMatchObject({ podeDesfazer: true, podeRefazer: false });
    await act(async () => focoNaAbertura.ler()!.desfazer());
    expect(focoNaAbertura.ler()).toMatchObject({ podeDesfazer: false, podeRefazer: true });
  });
});
