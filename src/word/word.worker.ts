// O conversor do Word rodando separado da tela (um "worker"), como o motor do
// PDF e o da lista: montar e compactar o .docx de um trabalho grande leva um
// tempo, e a tela não pode parar enquanto isso (6a-2). Antes de montar, as
// imagens em PDF (a capa, a ficha, o fundo…) viram o desenho da primeira página
// delas, e as em WEBP viram PNG, aqui mesmo (6b-1c, exportar/pdfs-desenhados.ts).

import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import type { AvisoDoConversor } from "../forma/blocos";
import { documentoParaWord, type OpcoesDoWord } from "./word";
import { comOsPdfsDesenhados } from "../exportar/pdfs-desenhados";
import { desenhistaDoNavegador } from "../pdf/desenho-no-navegador";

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
    const desenhado = await comOsPdfsDesenhados(doc, modelo, desenhistaDoNavegador);
    const bytes = await documentoParaWord(desenhado.doc, desenhado.modelo, { ...opcoes, avisar: (a) => avisos.push(a) });
    responder({ id, tipo: "pronto", bytes, avisos }, [bytes.buffer]);
  } catch (erro) {
    responder({ id, tipo: "erro", mensagem: erro instanceof Error ? erro.message : String(erro) });
  }
};
