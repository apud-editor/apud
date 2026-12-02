// "As obras mudaram na biblioteca" (5e-2): o texto da faixa, as linhas da
// janela e o aviso depois da resposta.

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, ligarAoAbrir, oQueMudouNaBiblioteca } from "../biblioteca/biblioteca";
import { avisoDepoisDeDecidir, fraseDaFaixa, linhasDasObrasQueMudaram, valorDoCampo } from "./obras-mudaram";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const A = "2026-11-20T18:40:00.000Z";
const B = "2026-11-25T10:00:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";

/** O trabalho A usa o Silva; o B o corrige (editora, páginas e título). Devolve a biblioteca de agora e a cópia do A. */
function umaObraCorrigida() {
  const doA = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA });
  const noB = ligarAoAbrir(doA.biblioteca, { criadoEm: B, referencias: [{ ...silva, id: "r1" }] }, AGORA);
  const corrigida = gravarNaBiblioteca(noB.biblioteca, { ...noB.referencias[0], editora: "Vozes", paginas: "9-30", titulo: "Clínica e cuidado em saúde mental" }, { trabalho: B, doTrabalho: [], agora: AGORA });
  return { biblioteca: corrigida.biblioteca, doA: doA.obra };
}

describe("as linhas da janela das obras que mudaram", () => {
  it("cada obra mostra os campos que mudaram, do que está no trabalho para o que está na biblioteca", () => {
    const { biblioteca, doA } = umaObraCorrigida();
    const mudaram = oQueMudouNaBiblioteca(biblioteca, [doA]);
    const [linha] = linhasDasObrasQueMudaram(mudaram, [doA]);
    expect(linha.obra).toBe("silva2019");
    expect(linha.titulo).toBe("Silva (2019)");
    expect(linha.nome).toBe("Clínica e cuidado");
    expect(linha.mudancas).toEqual(
      expect.arrayContaining([
        { campo: "editora", rotulo: "Editora", antes: "Ática", depois: "Vozes" },
        { campo: "paginas", rotulo: "Páginas", antes: "(vazio)", depois: "9-30" },
        { campo: "titulo", rotulo: "Título", antes: "Clínica e cuidado", depois: "Clínica e cuidado em saúde mental" },
      ]),
    );
    expect(linha.mudancas).toHaveLength(3);
  });

  it("a obra que o trabalho já não tem fica de fora", () => {
    const { biblioteca, doA } = umaObraCorrigida();
    const mudaram = oQueMudouNaBiblioteca(biblioteca, [doA]);
    expect(linhasDasObrasQueMudaram(mudaram, [])).toEqual([]);
  });
});

describe("como os campos aparecem na janela", () => {
  it("autores, data, tipo e campos vazios", () => {
    expect(valorDoCampo(silva, "autores")).toBe("Silva, João");
    expect(valorDoCampo({ ...silva, autores: [{ instituicao: "IBGE" }] }, "autores")).toBe("IBGE");
    expect(valorDoCampo(silva, "data")).toBe("2019");
    expect(valorDoCampo({ ...silva, data: { ano: 2019, mes: 3, dia: 7 } }, "data")).toBe("07/03/2019");
    expect(valorDoCampo(silva, "tipo")).toBe("Livro");
    expect(valorDoCampo(silva, "edicao")).toBe("(vazio)");
    expect(valorDoCampo({ ...silva, editora: "" }, "editora")).toBe("(vazio)");
  });
});

describe("os textos", () => {
  it("a faixa fala no singular e no plural", () => {
    expect(fraseDaFaixa(1)).toBe("1 obra deste trabalho mudou na biblioteca.");
    expect(fraseDaFaixa(3)).toBe("3 obras deste trabalho mudaram na biblioteca.");
  });

  it("o aviso depois da resposta diz o que aconteceu", () => {
    expect(avisoDepoisDeDecidir(1, 1)).toBe("A obra foi atualizada neste trabalho.");
    expect(avisoDepoisDeDecidir(3, 3)).toBe("As obras foram atualizadas neste trabalho.");
    expect(avisoDepoisDeDecidir(0, 1)).toBe("A obra continua como estava neste trabalho.");
    expect(avisoDepoisDeDecidir(0, 2)).toBe("As obras continuam como estavam neste trabalho.");
    expect(avisoDepoisDeDecidir(1, 3)).toBe("1 de 3 obras foram atualizadas. As outras continuam como estavam neste trabalho.");
  });
});
