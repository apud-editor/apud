// @vitest-environment jsdom
// R14f: a janelinha de ajustar fecha quando a tela rola uns 40 px; a de escrever, só quando o trecho dela sai da vista.
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { Janelinha } from "./Janelinha";
import { montagem } from "./montar-no-teste";
import type { AoRolar } from "./useFecharAoRolar";
import { avisarQueOTextoMudouDeTamanho } from "./zoom";

const janelinha = () => document.body.querySelector<HTMLElement>(".ap-janelinha");

function Tela({ modo, aoFechar }: { modo?: AoRolar; aoFechar: () => void }) {
  const [aberta, setAberta] = useState(true);
  const trecho = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div id="folha">
        <button ref={trecho} id="trecho">
          trecho
        </button>
      </div>
      <div id="outra-coluna" />
      {aberta ? (
        <Janelinha
          nome="Peça"
          ancora={trecho}
          aoRolar={modo}
          aoFechar={() => {
            aoFechar();
            setAberta(false);
          }}
        >
          <div id="miolo">
            <button>Dentro</button>
          </div>
        </Janelinha>
      ) : null}
    </>
  );
}

describe("a janelinha e a rolagem (R14f)", () => {
  const m = montagem();
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const el = (id: string) => document.getElementById(id)!;
  /** Rola `id` até `y`; o trecho sobe junto quando é a folha. */
  const rolar = (id: string, y: number) =>
    act(async () => {
      el(id).scrollTop = y;
      if (id === "folha") el("trecho").getBoundingClientRect = () => ({ top: 300 - y, bottom: 320 - y, left: 10, right: 60, width: 50, height: 20, x: 10, y: 300 - y, toJSON: () => ({}) }) as DOMRect;
      el(id).dispatchEvent(new Event("scroll"));
    });
  const abrir = async (modo?: AoRolar) => {
    const fechou = vi.fn();
    await m.desenhar(<Tela modo={modo} aoFechar={fechou} />);
    return fechou;
  };
  const passarAEspera = () => act(async () => void vi.advanceTimersByTime(400));

  it("a de ajustar fecha depois de 40 px, e não antes", async () => {
    const fechou = await abrir();
    await passarAEspera();
    await rolar("folha", 30);
    expect(janelinha()).not.toBeNull();
    await rolar("folha", 45);
    expect(janelinha()).toBeNull();
    expect(fechou).toHaveBeenCalledTimes(1);
  });
  it("a rolagem dos primeiros 350 ms não conta", async () => {
    await abrir();
    await rolar("folha", 200);
    expect(janelinha()).not.toBeNull();
    await passarAEspera();
    await rolar("folha", 220);
    expect(janelinha()).not.toBeNull();
    await rolar("folha", 250);
    expect(janelinha()).toBeNull();
  });
  it("rolar a própria janelinha, ou outra coluna, não a fecha", async () => {
    await abrir();
    await passarAEspera();
    await rolar("miolo", 200);
    await rolar("outra-coluna", 200);
    expect(janelinha()).not.toBeNull();
  });
  it("a de escrever fica até o trecho sair da vista", async () => {
    const fechou = await abrir("escrever");
    await passarAEspera();
    await rolar("folha", 250);
    expect(janelinha()).not.toBeNull();
    await rolar("folha", 330);
    expect(janelinha()).toBeNull();
    expect(fechou).toHaveBeenCalledTimes(1);
  });
  it("a que não guarda o que foi escrito não fecha ao rolar", async () => {
    await abrir("ficar");
    await passarAEspera();
    await rolar("folha", 900);
    expect(janelinha()).not.toBeNull();
  });
});

describe("a janelinha e o zoom do texto (R20b)", () => {
  const m = montagem();
  const mudar = () => act(async () => avisarQueOTextoMudouDeTamanho());

  it("a de ajustar fecha quando o texto muda de tamanho", async () => {
    const fechou = vi.fn();
    await m.desenhar(<Tela aoFechar={fechou} />);
    await mudar();
    expect(janelinha()).toBeNull();
    expect(fechou).toHaveBeenCalledTimes(1);
  });
  it("a de escrever não fecha, nem com a rolagem que o zoom faz, e acompanha o trecho", async () => {
    vi.useFakeTimers();
    await m.desenhar(<Tela modo="escrever" aoFechar={() => {}} />);
    await act(async () => void vi.advanceTimersByTime(400));
    const trecho = document.getElementById("trecho")!;
    const em = (top: number) => (trecho.getBoundingClientRect = () => ({ top, bottom: top + 20, left: 100, right: 160, width: 60, height: 20, x: 100, y: top, toJSON: () => ({}) }) as DOMRect);
    em(200);
    await mudar();
    expect(janelinha()!.style.left).toBe("100px");
    const antes = parseFloat(janelinha()!.style.top);
    em(260);
    await mudar();
    expect(parseFloat(janelinha()!.style.top) - antes).toBe(60);
    // Por um instante o trecho sai da vista, com a página se refazendo: a rolagem é do zoom, e não da pessoa.
    em(-500);
    await act(async () => void document.getElementById("folha")!.dispatchEvent(new Event("scroll")));
    expect(janelinha()).not.toBeNull();
    vi.useRealTimers();
  });
});
