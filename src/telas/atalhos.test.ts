import { describe, expect, it } from "vitest";
import { ATALHO_DE_SALVAR, ehAtalhoDeSalvar, zoomDoAtalho } from "./atalhos";
import { ATALHO_DAS_CONFIGURACOES, ATALHO_DAS_PREFERENCIAS, ehAtalhoDasConfiguracoes, ehAtalhoDasPreferencias, ATALHO_DE_NOVO_TRABALHO, ehAtalhoDeNovoTrabalho, ehAtalhoDeNovoTrabalhoForaDoTexto, passoDoAchado, ATALHOS_DOS_PAINEIS, ATALHO_DE_EXPORTAR, ATALHO_DE_VER_ELEMENTOS, ATALHO_DO_FOCO, ATALHO_DO_IDIOMA, ATALHO_DO_TERMO, ATALHO_DOS_AJUSTES, ehAtalhoDeExportar, ehAtalhoDeVerElementos, ehAtalhoDoFoco, ehAtalhoDoIdioma, ehAtalhoDoTermo, ehAtalhoDosAjustes, painelDoAtalho, type Tecla } from "./atalhos";
import { ATALHO_DA_ESTRUTURA } from "../editor/estrutura-recolhida";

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

describe("Alt+X abre a janela Exportar (6e)", () => {
  it("vale com Alt e o código da tecla X, em qualquer teclado", () => {
    expect(ehAtalhoDeExportar(tecla("KeyX"))).toBe(true);
    expect(ATALHO_DE_EXPORTAR.texto).toBe("Alt+X");
  });
  it("não vale sem Alt, com Ctrl (que centraliza no Word, e é o AltGr do teclado brasileiro), Shift ou Meta, nem repetindo", () => {
    expect(ehAtalhoDeExportar(tecla("KeyX", { altKey: false }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyX", { ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyX", { shiftKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyX", { metaKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyX", { repeat: true }))).toBe(false);
  });
  it("não vale com o E, que é da Estrutura", () => {
    expect(ehAtalhoDeExportar(tecla("KeyE"))).toBe(false);
  });
});

describe("Alt+M liga o modo foco e Alt+V, o Ver elementos (17c)", () => {
  it("valem com Alt e o código da tecla, em qualquer teclado", () => {
    expect(ehAtalhoDoFoco(tecla("KeyM"))).toBe(true);
    expect(ehAtalhoDeVerElementos(tecla("KeyV"))).toBe(true);
  });
  it("não valem sem Alt, com Ctrl (o AltGr do teclado brasileiro), Shift ou Meta, nem repetindo", () => {
    for (const [ehEle, codigo] of [[ehAtalhoDoFoco, "KeyM"], [ehAtalhoDeVerElementos, "KeyV"]] as const) {
      expect(ehEle(tecla(codigo, { altKey: false }))).toBe(false);
      expect(ehEle(tecla(codigo, { ctrlKey: true }))).toBe(false);
      expect(ehEle(tecla(codigo, { shiftKey: true }))).toBe(false);
      expect(ehEle(tecla(codigo, { metaKey: true }))).toBe(false);
      expect(ehEle(tecla(codigo, { repeat: true }))).toBe(false);
    }
  });
  it("um não é o outro", () => {
    expect(ehAtalhoDoFoco(tecla("KeyV"))).toBe(false);
    expect(ehAtalhoDeVerElementos(tecla("KeyM"))).toBe(false);
  });
});

describe("cada tecla Alt+letra tem um dono só", () => {
  // A 6e deu o Alt+E ao Exportar sem ver que a Estrutura já o tinha: os dois disparavam juntos.
  it("nenhum atalho de letra se repete", () => {
    const todos = [
      ...Object.entries(ATALHOS_DOS_PAINEIS).map(([nome, a]) => [`painel ${nome}`, a] as const),
      ["ajustes do bloco", ATALHO_DOS_AJUSTES],
      ["termo do índice", ATALHO_DO_TERMO],
      ["idioma", ATALHO_DO_IDIOMA],
      ["exportar", ATALHO_DE_EXPORTAR],
      ["estrutura", ATALHO_DA_ESTRUTURA],
      ["modo foco", ATALHO_DO_FOCO],
      ["ver elementos", ATALHO_DE_VER_ELEMENTOS],
    ] as const;
    const donos = new Map<string, string[]>();
    for (const [nome, a] of todos) donos.set(a.codigo, [...(donos.get(a.codigo) ?? []), nome]);
    const repetidos = [...donos].filter(([, nomes]) => nomes.length > 1);
    expect(repetidos).toEqual([]);
    for (const [, a] of todos) expect(a.texto).toBe(`Alt+${a.codigo.replace("Key", "")}`);
  });
});

describe("Ctrl+, abre as Configurações do trabalho (17d-1)", () => {
  it("vale com Ctrl (ou Cmd) e a vírgula, pelo código da tecla", () => {
    expect(ATALHO_DAS_CONFIGURACOES.texto).toBe("Ctrl+,");
    expect(ehAtalhoDasConfiguracoes(tecla("Comma", { altKey: false, ctrlKey: true }))).toBe(true);
    expect(ehAtalhoDasConfiguracoes(tecla("Comma", { altKey: false, metaKey: true }))).toBe(true);
  });
  it("não vale sem Ctrl, com Alt (o AltGr do teclado brasileiro é Ctrl+Alt), com Shift, repetindo, nem em outra tecla", () => {
    expect(ehAtalhoDasConfiguracoes(tecla("Comma", { altKey: false }))).toBe(false);
    expect(ehAtalhoDasConfiguracoes(tecla("Comma", { ctrlKey: true }))).toBe(false); // tecla() põe Alt por padrão
    expect(ehAtalhoDasConfiguracoes(tecla("Comma", { altKey: false, ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(ehAtalhoDasConfiguracoes(tecla("Comma", { altKey: false, ctrlKey: true, repeat: true }))).toBe(false);
    expect(ehAtalhoDasConfiguracoes(tecla("KeyP", { altKey: false, ctrlKey: true }))).toBe(false);
  });

  it("Alt+, abre as Preferências do programa (R24); o Ctrl+Shift+, de antes, vizinho do subscrito, não faz mais nada", () => {
    expect(ATALHO_DAS_PREFERENCIAS.texto).toBe("Alt+,");
    expect(ehAtalhoDasPreferencias(tecla("Comma"))).toBe(true);
    expect(ehAtalhoDasPreferencias(tecla("Comma", { altKey: false, ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(ehAtalhoDasPreferencias(tecla("Comma", { altKey: false, ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDasPreferencias(tecla("Comma", { ctrlKey: true, shiftKey: true }))).toBe(false); // com Alt (AltGr)
    expect(ehAtalhoDasPreferencias(tecla("Comma", { repeat: true }))).toBe(false);
  });
});

describe("as teclas que mudaram na R24", () => {
  const ctrl = { altKey: false, ctrlKey: true };
  it("Ctrl+O é o Novo trabalho; o Ctrl+N só na tela Trabalhos, porque no texto é o negrito", () => {
    expect(ATALHO_DE_NOVO_TRABALHO.texto).toBe("Ctrl+O");
    expect(ehAtalhoDeNovoTrabalho(tecla("KeyO", ctrl))).toBe(true);
    expect(ehAtalhoDeNovoTrabalho(tecla("KeyN", ctrl))).toBe(false);
    expect(ehAtalhoDeNovoTrabalho(tecla("KeyO"))).toBe(false); // Alt+O são as opções do bloco
    for (const t of ["KeyO", "KeyN"]) {
      expect(ehAtalhoDeNovoTrabalhoForaDoTexto(tecla(t, ctrl))).toBe(true);
      expect(ehAtalhoDeNovoTrabalhoForaDoTexto(tecla(t, { ...ctrl, shiftKey: true }))).toBe(false);
      expect(ehAtalhoDeNovoTrabalhoForaDoTexto(tecla(t, { ...ctrl, altKey: true }))).toBe(false);
    }
  });
  it("Ctrl+P abre a janela Exportar, como o Alt+X; o Ctrl+Shift+P continua sendo o Parágrafo", () => {
    expect(ehAtalhoDeExportar(tecla("KeyP", ctrl))).toBe(true);
    expect(ehAtalhoDeExportar(tecla("KeyP", { ...ctrl, shiftKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyP", { ...ctrl, altKey: true }))).toBe(false);
    expect(ehAtalhoDeExportar(tecla("KeyP"))).toBe(false); // Alt+P é a Prévia
  });
  it("F3 e Ctrl+G vão à próxima achada; com o Shift, à anterior", () => {
    const sem = { altKey: false };
    expect([tecla("F3", sem), tecla("KeyG", ctrl)].map(passoDoAchado)).toEqual([1, 1]);
    expect([tecla("F3", { ...sem, shiftKey: true }), tecla("KeyG", { ...ctrl, shiftKey: true })].map(passoDoAchado)).toEqual([-1, -1]);
    expect([tecla("F3"), tecla("KeyG", sem), tecla("F3", ctrl), tecla("KeyG", { ...ctrl, altKey: true })].map(passoDoAchado)).toEqual([null, null, null, null]);
  });
});

describe("Ctrl+S salva na hora (R8b, linha 50)", () => {
  const t = (code: string, mods: Partial<Tecla> = {}): Tecla => ({ code, altKey: false, ctrlKey: false, shiftKey: false, metaKey: false, ...mods });
  it("Ctrl+S (ou Cmd+S), também repetido, em qualquer teclado", () => {
    expect(ATALHO_DE_SALVAR).toEqual({ codigo: "KeyS", texto: "Ctrl+S" });
    expect(ehAtalhoDeSalvar(t("KeyS", { ctrlKey: true }))).toBe(true);
    expect(ehAtalhoDeSalvar(t("KeyS", { metaKey: true }))).toBe(true);
    expect(ehAtalhoDeSalvar(t("KeyS", { ctrlKey: true, repeat: true }))).toBe(true);
  });
  it("sem o Ctrl, com o Shift ou com o Alt (o AltGr do teclado brasileiro), não é o atalho", () => {
    expect(ehAtalhoDeSalvar(t("KeyS"))).toBe(false);
    expect(ehAtalhoDeSalvar(t("KeyS", { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(ehAtalhoDeSalvar(t("KeyS", { ctrlKey: true, altKey: true }))).toBe(false);
    expect(ehAtalhoDeSalvar(t("KeyD", { ctrlKey: true }))).toBe(false);
  });
});

describe("os atalhos do zoom do texto (R20b)", () => {
  const ctrl = (key: string, code: string, extra: Partial<Tecla> = {}) => zoomDoAtalho({ key, code, altKey: false, ctrlKey: true, shiftKey: false, metaKey: false, ...extra });

  it("Ctrl com o +, o − e o 0", () => {
    expect(ctrl("=", "Equal")).toBe(1);
    expect(ctrl("-", "Minus")).toBe(-1);
    expect(ctrl("0", "Digit0")).toBe(0);
  });
  it("no teclado brasileiro, o + pede o Shift", () => {
    expect(ctrl("+", "Equal", { shiftKey: true })).toBe(1);
  });
  it("no teclado numérico", () => {
    expect(ctrl("+", "NumpadAdd")).toBe(1);
    expect(ctrl("-", "NumpadSubtract")).toBe(-1);
    expect(ctrl("0", "Numpad0")).toBe(0);
  });
  it("sem o Ctrl, com o Alt (AltGr) ou em outra tecla, não é atalho", () => {
    expect(ctrl("+", "Equal", { ctrlKey: false })).toBeNull();
    expect(ctrl("=", "Equal", { altKey: true })).toBeNull();
    expect(ctrl(")", "Digit0", { shiftKey: true })).toBeNull();
    expect(ctrl("_", "Minus", { shiftKey: true })).toBeNull();
    expect(ctrl("b", "KeyB")).toBeNull();
  });
});
