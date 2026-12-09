// 17b: a janela "o modelo mudou" mostra "Ver as anteriores" só quando o trabalho pulou revisões.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ModeloMudou } from "../modelos/mudou";
import JanelaOModeloMudou from "./JanelaOModeloMudou";

const mudou = (antes: number, agora: number): ModeloMudou => ({
  cadeia: [{ id: "abnt", nome: "ABNT", antes, agora, nota: "Nota nova. Revisão 39: Nota do meio. Revisão 38: Nota de antes." }],
  perguntar: [],
  sozinhas: 0,
  jaRecusadas: 0,
});
const desenhar = (m: ModeloMudou) => renderToStaticMarkup(<JanelaOModeloMudou nomeDoModelo="ABNT" mudou={m} aoAplicar={() => {}} aoAdiar={() => {}} />);

describe("a janela “o modelo mudou” e as revisões do meio", () => {
  it("pulou revisões: a nota de agora fica à vista e as do meio ficam atrás de “Ver as anteriores”", () => {
    const html = desenhar(mudou(38, 40));
    expect(html).toContain("Nota nova.");
    expect(html).toContain("Ver as anteriores (1)");
    expect(html).toContain("Nota do meio.");
    expect(html).not.toContain("Nota de antes.");
  });

  it("de uma revisão para a seguinte, não tem “Ver as anteriores”", () => {
    expect(desenhar(mudou(39, 40))).not.toContain("Ver as anteriores");
  });
});
