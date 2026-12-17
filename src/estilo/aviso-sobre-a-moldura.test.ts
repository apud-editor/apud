import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// R6g: o aviso do canto de baixo (o ✕ é a única saída do aviso de erro, como o do arquivo aberto no Word) ficava por baixo da
// tira de ícones da direita da tela de escrita (z-index 6 contra 5), com o ✕ escondido. Ele precisa ficar acima da moldura
// que divide o canto com ele, e abaixo da janela (o véu cobre o aviso).

const css = (arquivo: string) => readFileSync(`src/estilo/${arquivo}`, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
const zDe = (arquivo: string, seletor: string) => {
  const m = new RegExp(`(?:^|\\n)${seletor.replace(/[.[\]]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css(arquivo));
  const z = m && /z-index:\s*(\d+)/.exec(m[1]);
  if (!z) throw new Error(`sem z-index em ${seletor}`);
  return Number(z[1]);
};

describe("o aviso e a moldura da tela de escrita", () => {
  it("o aviso fica acima da tira de ícones e da gaveta, e abaixo da janela", () => {
    const aviso = zDe("pecas-aviso.css", ".ap-aviso");
    expect(aviso).toBeGreaterThan(zDe("moldura.css", ".md-tira"));
    expect(aviso).toBeGreaterThan(zDe("moldura.css", ".md-gaveta"));
    expect(aviso).toBeLessThan(zDe("pecas-janela.css", ".ap-janela-veu"));
  });

  it("a barra do alto da tela Trabalhos fica abaixo do véu das janelas: uma janela alta (Novo trabalho) não some por baixo dela", () => {
    expect(zDe("trabalhos.css", ".tt-barra")).toBeLessThan(zDe("pecas-janela.css", ".ap-janela-veu"));
    expect(zDe("trabalhos.css", ".tt-barra")).toBeGreaterThan(zDe("trabalhos.css", ".tt-selecionar"));
  });
});
