// Conversa com o worker do Word (word.worker.ts): manda o trabalho, o modelo e
// o que o processador já montou (as listas e as citações), recebe o .docx.

import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import type { AvisoDoConversor } from "../forma/blocos";
import type { OpcoesDoWord } from "./word";
import type { PedidoDoWord, RespostaDoWord } from "./word.worker";

type Espera = { resolver: (r: { bytes: Uint8Array; avisos: AvisoDoConversor[] }) => void; rejeitar: (e: Error) => void };

class MotorDoWord {
  private worker: Worker | null = null;
  private proximoId = 1;
  private esperando = new Map<number, Espera>();

  private abrir(): Worker {
    if (this.worker) return this.worker;
    const w = new Worker(new URL("./word.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<RespostaDoWord>) => {
      const r = e.data;
      const espera = this.esperando.get(r.id);
      this.esperando.delete(r.id);
      if (r.tipo === "pronto") espera?.resolver({ bytes: r.bytes, avisos: r.avisos });
      else espera?.rejeitar(new Error(r.mensagem));
    };
    w.onerror = (e) => {
      // O worker parou: quem esperava recebe o erro, e o próximo pedido abre outro.
      for (const espera of this.esperando.values()) espera.rejeitar(new Error(e.message || "o conversor do Word parou"));
      this.esperando.clear();
      this.worker = null;
    };
    this.worker = w;
    return w;
  }

  /** O .docx do trabalho (e os avisos dos blocos que não saem). */
  montar(doc: Documento, modelo: ModeloResolvido, opcoes: Omit<OpcoesDoWord, "avisar">): Promise<{ bytes: Uint8Array; avisos: AvisoDoConversor[] }> {
    const id = this.proximoId++;
    return new Promise((resolver, rejeitar) => {
      this.esperando.set(id, { resolver, rejeitar });
      const pedido: PedidoDoWord = { id, doc, modelo, opcoes };
      this.abrir().postMessage(pedido);
    });
  }
}

export const motorDoWord = new MotorDoWord();
