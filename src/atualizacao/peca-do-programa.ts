// A atualização pelo programa (src-tauri/src/atualizacao.rs). Daqui só sai o nome do canal e o número da versão que a
// pessoa aceitou: os endereços e a conferência da assinatura moram no Rust.

import { invoke } from "@tauri-apps/api/core";
import type { PecaDeAtualizacao } from "./atualizador";

async function chamar<T>(comando: string, args: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(comando, args);
  } catch (e) {
    throw e instanceof Error ? e : new Error(String(e));
  }
}

export const pecaDoPrograma: PecaDeAtualizacao = {
  procurar: (canal) => chamar("procurar_atualizacao", { canal }),
  baixar: async (versao, aoAndar) => {
    const { listen } = await import("@tauri-apps/api/event");
    const parar = await listen<{ porcento: number }>("apud://baixando-a-atualizacao", (e) => aoAndar(e.payload.porcento));
    try {
      await chamar("baixar_atualizacao", { versao });
    } finally {
      parar();
    }
  },
  instalar: (versao) => chamar("instalar_atualizacao", { versao }),
};
