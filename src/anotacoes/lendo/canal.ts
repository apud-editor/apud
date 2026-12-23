// Por onde as duas janelas conversam (R15e): no programa, os avisos do Tauri, cada um só para a janela a que se destina; no
// navegador (a prévia e a conferência no Chrome), um canal entre as abas da mesma página.

import type { Canal, Mensagem } from "./conversa";

export type Lado = "principal" | "pop-up";
/** Os nomes das janelas são os de src-tauri/arquivos/src/janelas.rs. */
const JANELA: Record<Lado, string> = { principal: "main", "pop-up": "anotar-lendo" };
const avisoPara = (l: Lado) => `anotar-lendo:para-${l}`;
const outro = (l: Lado): Lado => (l === "principal" ? "pop-up" : "principal");

/** Só o programa instalado tem isto na página. */
export const noPrograma = () => "__TAURI_INTERNALS__" in globalThis;

function doTauri(daqui: Lado): Canal {
  const eventos = import("@tauri-apps/api/event");
  /** Só se fala depois de já estar ouvindo: a resposta pode voltar antes. */
  let ouvindo: Promise<unknown> = Promise.resolve();
  return {
    mandar: (m) => void Promise.all([eventos, ouvindo]).then(([e]) => e.emitTo(JANELA[outro(daqui)], avisoPara(outro(daqui)), m)).catch(() => {}),
    ouvir(f) {
      let parado = false;
      let parar = () => {};
      ouvindo = eventos
        .then((e) => e.listen<Mensagem>(avisoPara(daqui), (a) => f(a.payload)))
        .then((p) => (parado ? p() : (parar = p)))
        .catch(() => {});
      return () => {
        parado = true;
        parar();
      };
    },
  };
}

function doNavegador(daqui: Lado): Canal {
  if (typeof BroadcastChannel === "undefined") return { mandar: () => {}, ouvir: () => () => {} };
  const [entrada, saida] = [new BroadcastChannel(avisoPara(daqui)), new BroadcastChannel(avisoPara(outro(daqui)))];
  return {
    mandar: (m) => saida.postMessage(m),
    ouvir(f) {
      const ouvinte = (e: MessageEvent<Mensagem>) => f(e.data);
      entrada.addEventListener("message", ouvinte);
      return () => entrada.removeEventListener("message", ouvinte);
    },
  };
}

export const abrirOCanal = (daqui: Lado): Canal => (noPrograma() ? doTauri(daqui) : doNavegador(daqui));

/** Os dois lados na mesma página: só para os testes. */
export function canalDeTeste(): Record<Lado, Canal> {
  const ouvintes: Record<Lado, Set<(m: Mensagem) => void>> = { principal: new Set(), "pop-up": new Set() };
  const lado = (daqui: Lado): Canal => ({
    mandar: (m) => {
      const copia = structuredClone(m);
      queueMicrotask(() => [...ouvintes[outro(daqui)]].forEach((f) => f(copia)));
    },
    ouvir(f) {
      ouvintes[daqui].add(f);
      return () => void ouvintes[daqui].delete(f);
    },
  });
  return { principal: lado("principal"), "pop-up": lado("pop-up") };
}
