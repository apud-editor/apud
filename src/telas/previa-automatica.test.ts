import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CHAVE_DA_PREVIA_AUTOMATICA,
  PREVIA_AUTOMATICA_PADRAO,
  aoMudarOTexto,
  gravarPreviaAutomatica,
  lerPreviaAutomatica,
  topoDaPrevia,
  type ArmazemDaPrevia,
} from "./previa-automatica";

function armazem(inicial: Record<string, string> = {}): ArmazemDaPrevia & { dados: Record<string, string> } {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k) => (k in dados ? dados[k] : null),
    setItem: (k, v) => {
      dados[k] = v;
    },
  };
}

describe("Prévia: atualizar sozinha (escolha do programa)", () => {
  it("o padrão é atualizar sozinha, como sempre foi", () => {
    expect(PREVIA_AUTOMATICA_PADRAO).toBe(true);
    expect(lerPreviaAutomatica(armazem())).toBe(true);
    expect(lerPreviaAutomatica(null)).toBe(true);
  });

  it("guarda a escolha só neste computador (chave própria, não vai para o .apud)", () => {
    const a = armazem();
    expect(gravarPreviaAutomatica(false, a)).toBe(true);
    expect(a.dados[CHAVE_DA_PREVIA_AUTOMATICA]).toBe("nao");
    expect(lerPreviaAutomatica(a)).toBe(false);
    gravarPreviaAutomatica(true, a);
    expect(lerPreviaAutomatica(a)).toBe(true);
    expect(Object.keys(a.dados)).toEqual([CHAVE_DA_PREVIA_AUTOMATICA]);
  });

  it("um valor guardado que não faz sentido volta ao padrão", () => {
    expect(lerPreviaAutomatica(armazem({ [CHAVE_DA_PREVIA_AUTOMATICA]: "talvez" }))).toBe(true);
  });

  it("se o computador recusa guardar ou ler, não quebra", () => {
    const quebrado: ArmazemDaPrevia = {
      getItem: () => {
        throw new Error("recusou");
      },
      setItem: () => {
        throw new Error("recusou");
      },
    };
    expect(lerPreviaAutomatica(quebrado)).toBe(true);
    expect(gravarPreviaAutomatica(false, quebrado)).toBe(false);
    expect(gravarPreviaAutomatica(false, null)).toBe(false);
  });
});

describe("Prévia: o que acontece quando o texto muda", () => {
  it("ligada, monta de novo depois de uma pausa; desligada, só marca como desatualizada", () => {
    expect(aoMudarOTexto(true)).toBe("montar-depois-de-uma-pausa");
    expect(aoMudarOTexto(false)).toBe("marcar-desatualizada");
  });

  it("com a atualização sozinha desligada e o texto mudado: faixa e botão em destaque", () => {
    expect(topoDaPrevia({ automatica: false, desatualizada: true, montando: false })).toEqual({
      faixa: true,
      botaoEmDestaque: true,
      botaoDesligado: false,
    });
  });

  it("em dia, ou com a atualização sozinha ligada, não há faixa nem destaque", () => {
    expect(topoDaPrevia({ automatica: false, desatualizada: false, montando: false }).faixa).toBe(false);
    expect(topoDaPrevia({ automatica: true, desatualizada: true, montando: false })).toEqual({
      faixa: false,
      botaoEmDestaque: false,
      botaoDesligado: false,
    });
  });

  it("enquanto monta, o botão Atualizar não pode ser apertado", () => {
    expect(topoDaPrevia({ automatica: true, desatualizada: false, montando: true }).botaoDesligado).toBe(true);
  });
});

describe("Barra de ferramentas a 1000 px", () => {
  const css = readFileSync("src/App.css", "utf8");
  const regra = (seletor: string) => {
    const i = css.indexOf(`${seletor} {`);
    return css.slice(i, css.indexOf("}", i));
  };

  it("o quadro \"No PDF\" encolhe (com reticências) em vez de empurrar o \"Ver elementos\" para a segunda linha", () => {
    const quadro = regra(".quadro-valores");
    expect(quadro).toMatch(/flex:\s*100 1 120px/);
    expect(quadro).toMatch(/max-width:\s*max-content/);
    expect(regra(".quadro-valores span")).toMatch(/text-overflow:\s*ellipsis/);
  });
});
