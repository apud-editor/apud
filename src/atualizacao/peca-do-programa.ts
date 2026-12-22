// A atualização pelo programa (src-tauri/src/atualizacao.rs). Daqui só sai o número da versão que a pessoa
// aceitou: de onde ela vem e a conferência da assinatura moram no Rust.

import { invoke } from "@tauri-apps/api/core";
import type { PecaDeAtualizacao } from "./atualizador";

async function chamar<T>(comando: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(comando, args);
  } catch (e) {
    throw e instanceof Error ? e : new Error(String(e));
  }
}

export const pecaDoPrograma: PecaDeAtualizacao = {
  procurar: () => chamar("procurar_atualizacao"),
  recebeTestes: () => chamar("recebe_versoes_de_teste"),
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
