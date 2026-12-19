// R0c-11 (B-S2): o processo paralelo do Typst (o worker) que morre depois de
// pronto. Os pedidos que esperavam terminam com o aviso (a abelha da Prévia ou
// da exportação para), e o pedido seguinte começa um motor novo. O worker aqui
// é de mentira: responde como o motor.worker.ts, e o teste decide quando ele
// para.

import { describe, expect, it } from "vitest";
import { Motor } from "./motor";
import type { Pedido, Resposta } from "./motor.worker";

/** Um worker que responde "pronto" ao iniciar e guarda os pedidos, para o teste responder ou parar. */
class WorkerDeMentira {
  onmessage: ((e: MessageEvent<Resposta>) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  onmessageerror: ((e: MessageEvent) => void) | null = null;
  pedidos: Pedido[] = [];
  terminado = false;

  postMessage(p: Pedido) {
    if (p.tipo === "iniciar") queueMicrotask(() => this.responder({ tipo: "pronto" }));
    else this.pedidos.push(p);
  }
  terminate() {
    this.terminado = true;
  }
  responder(r: Resposta) {
    this.onmessage?.({ data: r } as MessageEvent<Resposta>);
  }
  /** O worker para (falta de memória, por exemplo): o navegador avisa pelo evento de erro. */
  parar(mensagem = "") {
    this.onerror?.({ message: mensagem } as ErrorEvent);
  }
}

function motorDeMentira() {
  const workers: WorkerDeMentira[] = [];
  const motor = new Motor({
    criarWorker: () => {
      const w = new WorkerDeMentira();
      workers.push(w);
      return w as unknown as Worker;
    },
    fontes: async () => ({ reserva: [], doComputador: [] }),
  });
  return { motor, workers };
}

/** Espera os pedidos chegarem ao worker (a partida é assíncrona). */
const umPouco = () => new Promise((r) => setTimeout(r, 0));

describe("o motor do Typst que para (R0c-11, B-S2)", () => {
  it("os pedidos que esperavam terminam com o aviso, e o seguinte começa um motor novo", async () => {
    const { motor, workers } = motorDeMentira();
    const previa = motor.previa("= Título");
    const pdf = motor.pdf("= Título");
    await umPouco();
    expect(workers).toHaveLength(1);
    expect(workers[0].pedidos).toHaveLength(2);
    workers[0].parar();
    await expect(previa).rejects.toThrow("o motor de PDF parou");
    await expect(pdf).rejects.toThrow("o motor de PDF parou");
    expect(workers[0].terminado).toBe(true);

    // O pedido seguinte: um worker novo, que responde.
    const outra = motor.previa("= Outro", [{ caminho: "/imagens/a.png", dados: new Uint8Array([1]) }]);
    await umPouco();
    expect(workers).toHaveLength(2);
    const pedido = workers[1].pedidos[0];
    if (pedido.tipo !== "previa") throw new Error("pedido inesperado");
    // As imagens vão de novo: o motor novo não as tem.
    expect(pedido.arquivos).toHaveLength(1);
    workers[1].responder({ tipo: "previa", id: pedido.id, svg: "<svg/>", posicoes: [], numeros: [] });
    await expect(outra).resolves.toEqual({ svg: "<svg/>", posicoes: [], numeros: [] });
  });

  it("com a mensagem do navegador, quando há uma", async () => {
    const { motor, workers } = motorDeMentira();
    const pdf = motor.pdf("= Título");
    await umPouco();
    workers[0].parar("Out of memory");
    await expect(pdf).rejects.toThrow("Out of memory");
  });

  it("o Typst que quebra por dentro (um erro do WebAssembly): o pedido termina com o erro, e o motor é trocado", async () => {
    const { motor, workers } = motorDeMentira();
    const um = motor.previa("= Um");
    const dois = motor.previa("= Dois");
    await umPouco();
    const [p1] = workers[0].pedidos as Array<Extract<Pedido, { id: number }>>;
    workers[0].responder({ tipo: "erro", id: p1.id, mensagem: "unreachable", quebrou: true });
    await expect(um).rejects.toThrow("unreachable");
    await expect(dois).rejects.toThrow("o motor de PDF parou");
    expect(workers[0].terminado).toBe(true);
    void motor.previa("= Três");
    await umPouco();
    expect(workers).toHaveLength(2);
  });

  it("um erro comum do Typst não troca o motor", async () => {
    const { motor, workers } = motorDeMentira();
    const um = motor.previa("= Um");
    await umPouco();
    const [p1] = workers[0].pedidos as Array<Extract<Pedido, { id: number }>>;
    workers[0].responder({ tipo: "erro", id: p1.id, mensagem: "unknown variable" });
    await expect(um).rejects.toThrow("unknown variable");
    void motor.previa("= Dois");
    await umPouco();
    expect(workers).toHaveLength(1);
    expect(workers[0].terminado).toBe(false);
  });
});
