import { describe, expect, it } from "vitest";
import { ehAtalhoDeExportar, ehAtalhoDoIdioma, ehAtalhoDoTermo, ehAtalhoDosAjustes, painelDoAtalho, type Tecla } from "./atalhos";

const tecla = (code: string, extra: Partial<Tecla> = {}): Tecla => ({ code, altKey: true, ctrlKey: false, shiftKey: false, metaKey: false, ...extra });

describe("atalhos dos painéis", () => {
  it("Alt+R abre ou fecha as Referências; Alt+P, a Prévia", () => {
    expect(painelDoAtalho(tecla("KeyR"))).toBe("referencias");
    expect(painelDoAtalho(tecla("KeyP"))).toBe("previa");
  });

  it("sem Alt, ou com Ctrl (AltGr), Shift ou a tecla do Windows junto, não é atalho", () => {
    expect(painelDoAtalho(tecla("KeyR", { altKey: false }))).toBeNull();
    expect(painelDoAtalho(tecla("KeyR", { ctrlKey: true }))).toBeNull();
    expect(painelDoAtalho(tecla("KeyR", { shiftKey: true }))).toBeNull();
    expect(painelDoAtalho(tecla("KeyR", { metaKey: true }))).toBeNull();
  });

  it("tecla segurada não fica abrindo e fechando", () => {
    expect(painelDoAtalho(tecla("KeyR", { repeat: true }))).toBeNull();
  });

  it("outras letras com Alt não fazem nada", () => {
    expect(painelDoAtalho(tecla("KeyQ"))).toBeNull();
  });
});

describe("atalho dos ajustes do bloco", () => {
  it("Alt+F abre os ajustes", () => {
    expect(ehAtalhoDosAjustes(tecla("KeyF"))).toBe(true);
  });

  it("sem Alt, com Ctrl (AltGr), Shift ou a tecla do Windows junto, ou segurada, não vale", () => {
    expect(ehAtalhoDosAjustes(tecla("KeyF", { altKey: false }))).toBe(false);
    expect(ehAtalhoDosAjustes(tecla("KeyF", { ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDosAjustes(tecla("KeyF", { shiftKey: true }))).toBe(false);
    expect(ehAtalhoDosAjustes(tecla("KeyF", { metaKey: true }))).toBe(false);
    expect(ehAtalhoDosAjustes(tecla("KeyF", { repeat: true }))).toBe(false);
  });

  it("não briga com Alt+R nem Alt+P", () => {
    expect(ehAtalhoDosAjustes(tecla("KeyR"))).toBe(false);
    expect(ehAtalhoDosAjustes(tecla("KeyP"))).toBe(false);
    expect(painelDoAtalho(tecla("KeyF"))).toBeNull();
  });
});

describe("Alt+I marca o termo no índice (3n-4c-2)", () => {
  it("vale com Alt e o código da tecla I, em qualquer teclado", () => {
    expect(ehAtalhoDoTermo(tecla("KeyI"))).toBe(true);
  });
  it("não vale sem Alt, com Ctrl (o AltGr do teclado brasileiro), Shift ou Meta, nem repetindo", () => {
    expect(ehAtalhoDoTermo(tecla("KeyI", { altKey: false }))).toBe(false);
    expect(ehAtalhoDoTermo(tecla("KeyI", { ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDoTermo(tecla("KeyI", { shiftKey: true }))).toBe(false);
    expect(ehAtalhoDoTermo(tecla("KeyI", { metaKey: true }))).toBe(false);
    expect(ehAtalhoDoTermo(tecla("KeyI", { repeat: true }))).toBe(false);
  });
  it("não é o atalho de nenhum painel nem dos ajustes", () => {
    expect(painelDoAtalho(tecla("KeyI"))).toBeNull();
    expect(ehAtalhoDosAjustes(tecla("KeyI"))).toBe(false);
  });
});

describe("Alt+L marca o idioma do trecho (3n-4d)", () => {
  it("vale com Alt e o código da tecla L, em qualquer teclado", () => {
    expect(ehAtalhoDoIdioma(tecla("KeyL"))).toBe(true);
  });
  it("não vale sem Alt, com Ctrl (o AltGr do teclado brasileiro), Shift (que no Windows pode trocar o idioma) ou Meta, nem repetindo", () => {
    expect(ehAtalhoDoIdioma(tecla("KeyL", { altKey: false }))).toBe(false);
    expect(ehAtalhoDoIdioma(tecla("KeyL", { ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDoIdioma(tecla("KeyL", { shiftKey: true }))).toBe(false);
    expect(ehAtalhoDoIdioma(tecla("KeyL", { metaKey: true }))).toBe(false);
    expect(ehAtalhoDoIdioma(tecla("KeyL", { repeat: true }))).toBe(false);
  });
  it("não é o atalho de nenhum painel, dos ajustes nem do índice", () => {
    expect(painelDoAtalho(tecla("KeyL"))).toBeNull();
    expect(ehAtalhoDosAjustes(tecla("KeyL"))).toBe(false);
    expect(ehAtalhoDoTermo(tecla("KeyL"))).toBe(false);
    expect(ehAtalhoDoIdioma(tecla("KeyI"))).toBe(false);
  });
});

describe("Alt+E abre a janela Exportar (6e)", () => {
  it("vale com Alt e o código da tecla E, em qualquer teclado", () => {
    expect(ehAtalhoDeExportar(tecla("KeyE"))).toBe(true);
  });
  it("não vale sem Alt, com Ctrl (que centraliza no Word, e é o AltGr do teclado brasileiro), Shift ou Meta, nem repetindo", () => {
    expect(ehAtalhoDeExportar(tecla("KeyE", { altKey: false }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyE", { ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyE", { shiftKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyE", { metaKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyE", { repeat: true }))).toBe(false);
  });
  it("não briga com nenhum outro atalho do Apud", () => {
    expect(painelDoAtalho(tecla("KeyE"))).toBeNull();
    expect(ehAtalhoDosAjustes(tecla("KeyE"))).toBe(false);
    expect(ehAtalhoDoTermo(tecla("KeyE"))).toBe(false);
    expect(ehAtalhoDoIdioma(tecla("KeyE"))).toBe(false);
    for (const codigo of ["KeyR", "KeyP", "KeyO", "KeyF", "KeyI", "KeyL"]) expect(ehAtalhoDeExportar(tecla(codigo))).toBe(false);
  });
});
