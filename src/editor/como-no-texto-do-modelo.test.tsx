// R6l: no Editor de modelo, "como no texto" (R6k-3) é um valor como outro qualquer. O painel resolve "como no texto" até o valor
// do Texto (o de cima), e a linha parecia não mudada: não acendia o item no índice, nem o "Alterado", nem o valor da lista.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo } from "../../scripts/prova-lib";
import { elementosAlterados } from "../telas/editor-de-modelo";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { EdicaoDoModeloContexto } from "./edicao-do-modelo";
import PainelCompleto from "./PainelCompleto";

const abnt = carregarModelo("abnt.txt");
const copia = () => modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d", data: "01/12/2026" });

function comComoNoTexto(propriedade: string) {
  const r = mudarNoModelo(abnt, copia(), "citacaoLonga", [[propriedade, "como no texto"]]);
  if (!r.ok) throw new Error(r.erro);
  return porCimaDe(abnt, r.modelo);
}

const desenhar = (modelo: ReturnType<typeof comComoNoTexto>) =>
  renderToStaticMarkup(
    <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
      <PainelCompleto alvo={{ chave: "c", elemento: "citacaoLonga", nome: "Citação longa", frase: "esta citação", escreverExcecoes: () => {} }} base={abnt} modelo={modelo} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />
    </EdicaoDoModeloContexto.Provider>,
  );

describe("“como no texto” no Editor de modelo", () => {
  for (const propriedade of ["tamanho", "entrelinha"]) {
    it(`${propriedade}: acende o item no índice (“Só o que mudou”)`, () => {
      expect(elementosAlterados(abnt, comComoNoTexto(propriedade)).has("citacaoLonga")).toBe(true);
    });

    it(`${propriedade}: a linha mostra “como no texto” e o que o modelo de cima dá (R8h: o sinal “na ABNT 2025”, no lugar do “Alterado”)`, () => {
      const html = desenhar(comComoNoTexto(propriedade));
      const linha = new RegExp(`<div class="pc-linha[^>]*data-propriedade="${propriedade}"[\\s\\S]*?</div></div></div>`).exec(html)?.[0] ?? "";
      expect(linha).toContain("data-diferente");
      expect(linha).toContain("pc-fora-na-norma");
      expect(linha).not.toContain("pc-alterado");
      expect(linha).toContain('>como no texto</textarea>');
    });
  }

  it("sem escrever nada, o item não acende e a linha não tem o sinal", () => {
    const sem = porCimaDe(abnt, copia());
    expect(elementosAlterados(abnt, sem).has("citacaoLonga")).toBe(false);
    expect(desenhar(sem)).not.toContain("pc-fora-na-norma");
  });
});
