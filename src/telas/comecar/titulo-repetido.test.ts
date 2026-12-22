// R14b (item 6): o Word importado não repete o título. A sugestão que tira o parágrafo igual ao campo "Título" vem marcada.

import { describe, expect, it } from "vitest";
import type { ArquivoAberto } from "../../trazer/texto/abrir";
import { marcadasDeInicio } from "./JanelaDeImportarArquivo";

const arquivo = (titulo: string, sugestoes: unknown[]) => ({ titulo, trazido: { dados: {}, conferencia: { sugestoes } } }) as unknown as ArquivoAberto;

describe("as sugestões que já vêm marcadas", () => {
  const doTitulo = { id: "t", tipo: "tituloDoTrabalho", texto: "  Um  TRABALHO de teste " };

  it("o parágrafo igual ao título (sem ligar para maiúsculas e espaços) vem marcado; as outras, não", () => {
    expect([...marcadasDeInicio(arquivo("Um trabalho de teste", [doTitulo, { id: "i", tipo: "ignorar" }]))]).toEqual(["t"]);
  });

  it("um título diferente do campo fica desmarcado", () => {
    expect([...marcadasDeInicio(arquivo("relatorio final", [doTitulo]))]).toEqual([]);
  });
});
