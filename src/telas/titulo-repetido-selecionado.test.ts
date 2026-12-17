// O título repetido mostra que está selecionado (R0c-12, percepção 9 do Francisco): clicar na linha fina e apertar
// Delete tira o título repetido, mas o clique não mostrava nada. A linha só se acendia com `:focus-visible`, que o
// navegador não liga num clique do mouse (só no Tab). Agora ela se acende como a linha "Página nova" da Abertura e
// a quebra de página do texto: a cor de destaque e o contorno claro. Na R6c, a quebra de página da Abertura deixou de
// ser um botão (é a linha tracejada entre dois cartões), e os dois passaram a acender com o contorno do bloco selecionado.

import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

const css = lerOEstilo();

/** As declarações da regra com este seletor exato, sem espaços de sobra. */
function regra(seletor: string): string | undefined {
  const i = css.split(/\n(?=[^\s}])/).find((r) => r.split("{")[0].trim() === seletor);
  return i?.split("{")[1].split("}")[0].replace(/\s+/g, " ").trim();
}

describe("o título repetido selecionado (percepção 9)", () => {
  it("acende ao ser clicado (com :focus, e não só com :focus-visible), como a linha “Página nova”", () => {
    const daPaginaNova = regra(".ab-pagina-nova:focus");
    expect(daPaginaNova).toBeDefined();
    expect(daPaginaNova).toContain("box-shadow: var(--contorno-selecao)");
    expect(regra("button.ab-titulo-repetido:focus")).toBe(daPaginaNova);
  });
});
