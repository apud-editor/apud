// O conversor do Word rodando separado da tela (um "worker"), como o motor do
// PDF e o da lista: montar e compactar o .docx de um trabalho grande leva um
// tempo, e a tela não pode parar enquanto isso (6a-2).

import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import type { AvisoDoConversor } from "../forma/blocos";
import { documentoParaWord, type OpcoesDoWord } from "./word";

export interface PedidoDoWord {
  id: number;
  doc: Documento;
  modelo: ModeloResolvido;
  opcoes: Omit<OpcoesDoWord, "avisar">;
}

export type RespostaDoWord = { id: number; tipo: "pronto"; bytes: Uint8Array; avisos: AvisoDoConversor[] } | { id: number; tipo: "erro"; mensagem: string };

self.onmessage = async (e: MessageEvent<PedidoDoWord>) => {
  const { id, doc, modelo, opcoes } = e.data;
  const responder = (r: RespostaDoWord, transferir: Transferable[] = []) => (self as unknown as Worker).postMessage(r, transferir);
  try {
    const avisos: AvisoDoConversor[] = [];
    const bytes = await documentoParaWord(doc, modelo, { ...opcoes, avisar: (a) => avisos.push(a) });
    responder({ id, tipo: "pronto", bytes, avisos }, [bytes.buffer]);
  } catch (erro) {
    responder({ id, tipo: "erro", mensagem: erro instanceof Error ? erro.message : String(erro) });
  }
};
