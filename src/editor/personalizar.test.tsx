// O "Personalizar…" da janelinha desenhado (4b-5): o botão, o valor da pessoa nele e o campo fechado.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo } from "../../scripts/prova-lib";
import { LinhasDaJanelinha, Personalizar } from "./Ajustes";
import { linhasDaJanelinha, type BlocoAjustavel } from "./janelinha";

const abnt = carregarModelo("abnt.txt");
const citacao = (excecoes?: BlocoAjustavel["excecoes"]): BlocoAjustavel => ({ elemento: "citacaoLonga", tipo: "citação longa", excecoes });
const desenhar = (b: BlocoAjustavel) => renderToStaticMarkup(<LinhasDaJanelinha linhas={linhasDaJanelinha(abnt, "disciplina", b, "este")} aplicarA="este" marca=" · só nesta" aoEscolher={() => {}} />);

describe("o Personalizar… na janelinha", () => {
  it("cada linha de medida e de espaço tem o botão, apagado enquanto um botão da linha vale", () => {
    const html = desenhar(citacao());
    // Recuo à esquerda, recuo dos seguintes, espaço antes e depois e, desde 02/12/2026, o espaçamento entre linhas.
    expect(html.match(/Personalizar…/g)?.length).toBe(4);
    expect(html).not.toContain("janelinha-personalizar-botao on");
    // O campo só aparece depois do clique.
    expect(html).not.toContain("janelinha-personalizar-campos");
  });

  it("um valor da pessoa acende o botão e aparece nele", () => {
    const html = desenhar(citacao({ "recuo à esquerda": "3,5 cm", "espaço antes": "6 pt" }));
    expect(html).toContain("janelinha-personalizar-botao on");
    expect(html).toContain("3,5 cm");
    expect(html).toContain("antes 6 pt, depois 1 linha");
  });

  it("o botão diz qual linha personaliza, para quem usa leitor de tela", () => {
    const p = { campos: [{ rotulo: "Recuo", propriedade: "recuo à esquerda", valor: "4 cm", unidade: "cm" as const }], exemplos: "1,5 cm", ativo: false, resumo: "4 cm" };
    const html = renderToStaticMarkup(<Personalizar linha="Recuo à esquerda" p={p} aoEscrever={() => {}} />);
    expect(html).toContain('aria-label="Personalizar: Recuo à esquerda"');
    expect(html).toContain('aria-expanded="false"');
  });
});
