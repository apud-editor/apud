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
  /** Cada vez que o motor buscou as letras: "e" com as das equações, "c" com as do código. */
  const pedidas: string[] = [];
  const motor = new Motor({
    criarWorker: () => {
      const w = new WorkerDeMentira();
      workers.push(w);
      return w as unknown as Worker;
    },
    fontes: async ({ equacoes, codigo }) => {
      pedidas.push(`${equacoes ? "e" : ""}${codigo ? "c" : ""}`);
      return { reserva: [new Uint8Array([(equacoes ? 2 : 1) + (codigo ? 10 : 0)])], doComputador: [] };
    },
  });
  return { motor, workers, pedidas };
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
    await expect(outra).resolves.toEqual({ svg: "<svg/>", posicoes: [], numeros: [], largas: [] });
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

describe("as letras das equações só entram quando o trabalho tem fórmula (R27a-1)", () => {
  const SEM = "= Título";
  const COM = "#let apud-formula(x) = x\n#apud-formula($x$)";
  const responder = (w: WorkerDeMentira) => {
    for (const p of w.pedidos.splice(0)) {
      if (p.tipo === "letras") w.responder({ tipo: "letras" });
      if (p.tipo === "previa") w.responder({ tipo: "previa", id: p.id, svg: "<svg/>", posicoes: [], numeros: [] });
      if (p.tipo === "pdf") w.responder({ tipo: "pdf", id: p.id, pdf: new Uint8Array(), largas: [3] });
    }
  };

  it("sem fórmula, nunca; com a primeira, vão uma vez, e a montagem espera por elas", async () => {
    const { motor, workers, pedidas } = motorDeMentira();
    const sem = motor.previa(SEM);
    await umPouco();
    responder(workers[0]);
    await sem;
    expect(pedidas).toEqual([""]);

    const duas = [motor.previa(COM), motor.pdfComAvisos(COM)] as const;
    await umPouco();
    expect(workers[0].pedidos.map((p) => p.tipo)).toEqual(["letras"]);
    responder(workers[0]);
    await umPouco();
    expect(workers[0].pedidos.map((p) => p.tipo)).toEqual(["previa", "pdf"]);
    responder(workers[0]);
    await duas[0];
    expect((await duas[1]).largas).toEqual([3]);

    const outra = motor.previa(COM);
    await umPouco();
    responder(workers[0]);
    await outra;
    expect(pedidas).toEqual(["", "e"]);
    expect(workers).toHaveLength(1);
  });

  it("um trabalho que já abre com fórmula busca todas de uma vez", async () => {
    const { motor, workers, pedidas } = motorDeMentira();
    const previa = motor.previa(COM);
    await umPouco();
    expect(workers[0].pedidos.map((p) => p.tipo)).toEqual(["previa"]);
    responder(workers[0]);
    await previa;
    expect(pedidas).toEqual(["e"]);
  });

  it("R27d-1: as do código de programação vão do mesmo jeito, sem tirar as das equações", async () => {
    const CODIGO = "#let apud-codigo(corpo) = corpo\n#apud-codigo[x]";
    const { motor, workers, pedidas } = motorDeMentira();
    const responderTudo = async () => {
      for (let i = 0; i < 6; i++) {
        await umPouco();
        if (workers[0]) responder(workers[0]);
      }
    };
    // Dois trabalhos ao mesmo tempo, cada um com as suas: a segunda troca leva as duas.
    const todas = [motor.previa(SEM), motor.previa(COM), motor.previa(CODIGO)];
    await responderTudo();
    await Promise.all(todas);
    expect(pedidas).toEqual(["", "e", "ec"]);
    const outras = [motor.previa(CODIGO), motor.previa(COM), motor.previa(SEM)];
    await responderTudo();
    await Promise.all(outras);
    expect(pedidas).toHaveLength(3);
  });

  it("R27d-1: a troca que falha não deixa a seguinte presa a ela", async () => {
    const CODIGO = "#let apud-codigo(corpo) = corpo";
    const { motor, workers, pedidas } = motorDeMentira();
    const sem = motor.previa(SEM);
    await umPouco();
    responder(workers[0]);
    await sem;
    const falhas = [motor.previa(COM), motor.previa(CODIGO)].map((p) => p.catch((e: Error) => e.message));
    for (let i = 0; i < 4; i++) {
      await umPouco();
      if (workers[0].pedidos.splice(0).length) workers[0].responder({ tipo: "letras", erro: "não encontrei a fonte" });
    }
    expect(await Promise.all(falhas)).toEqual(["não encontrei a fonte", "não encontrei a fonte"]);
    const outra = motor.previa(COM);
    for (let i = 0; i < 4; i++) {
      await umPouco();
      responder(workers[0]);
    }
    await expect(outra).resolves.toMatchObject({ svg: "<svg/>" });
    expect(pedidas.at(-1)).toBe("e");
  });

  it("se elas não chegam, o pedido termina com o erro, e o seguinte tenta de novo", async () => {
    const { motor, workers, pedidas } = motorDeMentira();
    const sem = motor.previa(SEM);
    await umPouco();
    responder(workers[0]);
    await sem;
    const falhou = motor.previa(COM);
    await umPouco();
    workers[0].pedidos.length = 0;
    workers[0].responder({ tipo: "letras", erro: "não encontrei a fonte" });
    await expect(falhou).rejects.toThrow("não encontrei a fonte");
    const outra = motor.previa(COM);
    await umPouco();
    responder(workers[0]);
    await umPouco();
    responder(workers[0]);
    await expect(outra).resolves.toMatchObject({ svg: "<svg/>" });
    expect(pedidas).toEqual(["", "e", "e"]);
  });
});
