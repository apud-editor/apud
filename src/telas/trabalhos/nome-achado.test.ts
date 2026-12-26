import { describe, expect, it } from "vitest";
import { casaComABusca, pedacoAchado } from "./nome-achado";

describe("o pedaço achado pela busca (R21)", () => {
  const trecho = (nome: string, termo: string) => {
    const a = pedacoAchado(nome, termo);
    return a ? nome.slice(...a) : null;
  };
  it("acha sem ligar para acento nem maiúsculas, e marca o que está escrito", () => {
    expect(trecho("Saúde do trabalhador", "saude")).toBe("Saúde");
    expect(trecho("O acolhimento em saúde mental", "SAÚDE MENTAL")).toBe("saúde mental");
  });
  it("com o acento escrito à parte, o acento vai junto", () => {
    expect(trecho("Sau\u0301de", "saú")).toBe("Sau\u0301");
  });
  it("sem termo ou sem casar, nada é marcado", () => {
    expect(pedacoAchado("Resenha", "  ")).toBeNull();
    expect(casaComABusca("Resenha", "")).toBe(true);
    expect(casaComABusca("Resenha", "memorial")).toBe(false);
  });
});
