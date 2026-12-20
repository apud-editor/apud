// Apagar com "Desfazer" (R6f, M-68, pendência 4): o trabalho espera o aviso sair antes de ir para a Lixeira.

import { describe, expect, it, vi } from "vitest";
import { podeFechar } from "../sair";
import { ApagarDepois } from "./apagar-depois";

describe("apagar depois", () => {
  it("esconder não toca no disco; desfazer devolve e nada vai para a Lixeira", async () => {
    const apagar = vi.fn(async () => {});
    const a = new ApagarDepois(apagar);
    const leva = a.esconder(["A.apud", "TCC/B.apud"]);
    expect([...a.escondidos()]).toEqual(["A.apud", "TCC/B.apud"]);
    a.desfazer(leva);
    expect(a.escondidos().size).toBe(0);
    expect(await a.mandar(leva)).toEqual([]);
    expect(apagar).not.toHaveBeenCalled();
  });

  it("mandar leva os da leva para a Lixeira; o que falha volta para a lista, com o motivo", async () => {
    const apagar = vi.fn(async (arquivo: string) => {
      if (arquivo === "Preso.apud") throw new Error("o arquivo está aberto em outro programa");
    });
    const a = new ApagarDepois(apagar);
    const ouvinte = vi.fn();
    a.ouvir(ouvinte);
    const leva = a.esconder(["A.apud", "Preso.apud"]);
    const falhas = await a.mandar(leva);
    expect(apagar.mock.calls.map((c) => c[0])).toEqual(["A.apud", "Preso.apud"]);
    expect(falhas).toEqual([{ arquivo: "Preso.apud", erro: "o arquivo está aberto em outro programa" }]);
    expect(a.escondidos().size).toBe(0);
    expect(ouvinte).toHaveBeenCalled();
    // Mandar de novo a mesma leva não faz nada.
    expect(await a.mandar(leva)).toEqual([]);
    expect(apagar).toHaveBeenCalledTimes(2);
  });

  it("um trabalho já escondido não entra duas vezes", async () => {
    const apagar = vi.fn(async () => {});
    const a = new ApagarDepois(apagar);
    a.esconder(["A.apud"]);
    const segunda = a.esconder(["A.apud"]);
    await a.mandar(segunda);
    expect(apagar).not.toHaveBeenCalled();
  });

  it("ao fechar o Apud, o que espera vai para a Lixeira na hora (antes de gravar a biblioteca)", async () => {
    const ordem: string[] = [];
    const a = new ApagarDepois(async (arquivo) => void ordem.push(`lixeira ${arquivo}`));
    a.esconder(["A.apud"]);
    a.esconder(["B.apud"]);
    const loja = { gravarAoSair: async () => (ordem.push("biblioteca"), null) };
    expect(await podeFechar(loja as never, a)).toBe(true);
    expect(ordem).toEqual(["lixeira A.apud", "lixeira B.apud", "biblioteca"]);
  });

  it("a prévia (a miniatura) sai junto quando o trabalho vai para a Lixeira, e fica com o Desfazer (R9a, W10)", async () => {
    const apagar = vi.fn(async (arquivo: string) => {
      if (arquivo === "Preso.apud") throw new Error("o arquivo está aberto em outro programa");
    });
    const apagarPrevia = vi.fn(async (_arquivo: string) => {});
    const a = new ApagarDepois(apagar, apagarPrevia);
    const desfeita = a.esconder(["Volta.apud"]);
    a.desfazer(desfeita);
    await a.mandar(desfeita);
    expect(apagarPrevia).not.toHaveBeenCalled();
    await a.mandar(a.esconder(["A.apud", "TCC/B.apud", "Preso.apud"]));
    // A do trabalho que não foi para a Lixeira fica.
    expect(apagarPrevia.mock.calls.map((c) => c[0])).toEqual(["A.apud", "TCC/B.apud"]);
  });

  it("se a prévia não sai, o trabalho foi para a Lixeira do mesmo jeito, sem erro (R9a, W10)", async () => {
    const a = new ApagarDepois(async () => {}, async () => {
      throw new Error("a pasta das prévias não está disponível");
    });
    expect(await a.mandar(a.esconder(["A.apud"]))).toEqual([]);
  });
});
