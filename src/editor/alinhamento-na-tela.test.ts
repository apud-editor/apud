// @vitest-environment jsdom
// O alinhamento das células aparece no texto (depois da R6c, pedido do Francisco em 17/12/2026). Até aqui, o editor não
// mostrava o alinhamento escolhido numa célula (só a Prévia e o PDF), pela regra de que o editor não imita o PDF. Com o
// botão de alinhar à vista na barra da tabela, escolher "Ao centro" e não ver nada mudar confundia; o Francisco decidiu
// que é "talvez o único ponto em que mostrar a formatação ajuda a entender quais configurações foram aplicadas".
// A célula leva o alinhamento em `data-alinhamento` (nos.ts), e o estilo (tabela-e-figura.css) alinha o texto dela.
// Sem alinhamento escolhido ("Como o modelo"), a célula fica como antes.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { ALINHAMENTOS_DA_CELULA, type Tabela } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { lerOEstilo } from "../estilo/ler-o-estilo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

const css = lerOEstilo().replace(/\/\*[\s\S]*?\*\//g, "");

/** O text-align que o estilo dá à célula do texto com este alinhamento (td e th), ou undefined. */
function alinhamentoNoEstilo(valor: string): string | undefined {
  const achados = new Set<string>();
  for (const [, sel, corpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const seletores = sel.split(",").map((s) => s.trim().replace(/\s+/g, " "));
    const td = seletores.includes(`.texto .tabela td[data-alinhamento="${valor}"]`);
    const th = seletores.includes(`.texto .tabela th[data-alinhamento="${valor}"]`);
    const ta = corpo.match(/text-align:\s*([^;]+);/)?.[1].trim();
    // "Pela vírgula" não vale no cabeçalho (R27e-2): ali fica o alinhamento do modelo.
    if (td && th !== (valor === "pela vírgula") && ta) achados.add(ta);
  }
  return achados.size === 1 ? [...achados][0] : undefined;
}

describe("o alinhamento das células no texto", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  it("o estilo alinha cada célula como foi escolhido, no cabeçalho e no corpo", () => {
    expect(ALINHAMENTOS_DA_CELULA.map(alinhamentoNoEstilo)).toEqual(["left", "center", "right", "center"]);
  });

  it("a célula leva o alinhamento escolhido; a do modelo, nenhum", () => {
    const tabela: Tabela = {
      tipo: "tabela",
      linhas: [
        [[{ texto: "Mês" }], [{ texto: "Novos" }]],
        [[{ texto: "Março" }], [{ texto: "32" }]],
      ],
      cabecalho: 1,
      alinhamentos: [
        { linha: 0, coluna: 1, alinhamento: "centralizado" },
        { linha: 1, coluna: 1, alinhamento: "à direita" },
      ],
      titulo: [],
      fonte: [],
    };
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([tabela]) });
    const celulas = Array.from(editor.view.dom.querySelectorAll(".tabela th, .tabela td"));
    expect(celulas.map((c) => c.getAttribute("data-alinhamento"))).toEqual([null, "centralizado", null, "à direita"]);
  });
});
