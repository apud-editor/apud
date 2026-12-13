// M-27 (R2d-2): na Estrutura, clicar em "Referências" levava ao FIM da lista (o começo ficava 3.404 px acima): o bloco da lista é
// mais alto que a folha, e centrá-lo mostrava o meio dele, e o cursor, o fim. Um bloco mais alto que a folha começa no alto dela.

import { describe, expect, it } from "vitest";
import { alinhamentoAoIrAoBloco } from "./ir-ao-titulo-da-estrutura";

describe("alinhamentoAoIrAoBloco (onde o bloco para na folha ao clicar na Estrutura)", () => {
  it("um bloco que cabe na folha fica no meio dela, como sempre", () => {
    expect(alinhamentoAoIrAoBloco(60, 700)).toEqual({ bloco: "center", rolarAoCursor: true });
    expect(alinhamentoAoIrAoBloco(700, 700)).toEqual({ bloco: "center", rolarAoCursor: true });
  });
  it("um bloco mais alto que a folha (a lista de referências) começa no alto, pelo título, e o cursor não o arrasta para o fim", () => {
    expect(alinhamentoAoIrAoBloco(1500, 700)).toEqual({ bloco: "start", rolarAoCursor: false });
  });
});
