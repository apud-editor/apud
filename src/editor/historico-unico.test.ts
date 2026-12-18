// @vitest-environment jsdom
// Um desfazer só (R6k-2): o texto e a configuração andam no mesmo histórico, na ordem em que foram feitos.

import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import {
  aplicandoConfiguracao,
  andarNaJanela,
  desfazer,
  desfazerOPasso,
  despacharComoPasso,
  ligarAConfiguracao,
  mudarConfiguracao,
  oTopoEPassoDoApud,
  podeDesfazer,
  podeRefazer,
  refazer,
  ultimaMarca,
  zerarGeracao,
  type GeracaoDosPassos,
} from "./historico-unico";

const paragrafo = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });

let editor: Editor | undefined;
afterEach(() => {
  editor?.destroy();
  editor = undefined;
});

/** Um editor do Apud com uma "configuração" de mentira: o tamanho do texto, que o histórico devolve. */
function montar(blocos: Bloco[] = [paragrafo("")]) {
  editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  const ed = editor;
  const tela = { tamanho: "12", vezes: 0 };
  ligarAConfiguracao(ed, (estado) => {
    tela.tamanho = estado as string;
    tela.vezes++;
  });
  // A digitação: cada letra é uma transação, como no teclado (o histórico junta as seguidas num passo).
  let relogio = 1_000_000;
  const escrever = (texto: string) => {
    for (const letra of texto) {
      const tr = ed.state.tr.insertText(letra);
      tr.time = relogio += 50;
      ed.view.dispatch(tr);
    }
  };
  const mudarTamanho = (novo: string, geracao?: GeracaoDosPassos) =>
    mudarConfiguracao(
      ed.view,
      tela.tamanho,
      () => {
        tela.tamanho = novo;
        return novo;
      },
      geracao ? { geracao } : {},
    );
  const texto = () => ed.state.doc.textContent;
  ed.commands.setTextSelection(1);
  return { ed, tela, escrever, mudarTamanho, texto };
}

/** O Ctrl+Z e o Ctrl+Y como a pessoa aperta, no texto. */
function teclar(ed: Editor, tecla: "z" | "y", shift = false) {
  const ev = new KeyboardEvent("keydown", { key: tecla, ctrlKey: true, shiftKey: shift, bubbles: true, cancelable: true });
  ed.view.dom.dispatchEvent(ev);
  return ev.defaultPrevented;
}

describe("a ordem é uma só", () => {
  it("escrever “abc”, mudar o tamanho, escrever “def”: o Ctrl+Z volta na ordem, e o Ctrl+Y refaz na mesma ordem", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    escrever("abc");
    mudarTamanho("14");
    escrever("def");
    expect([texto(), tela.tamanho]).toEqual(["abcdef", "14"]);

    teclar(ed, "z");
    expect([texto(), tela.tamanho]).toEqual(["abc", "14"]);
    teclar(ed, "z");
    expect([texto(), tela.tamanho]).toEqual(["abc", "12"]);
    teclar(ed, "z");
    expect([texto(), tela.tamanho]).toEqual(["", "12"]);
    expect(podeDesfazer(ed.state)).toBe(false);

    teclar(ed, "y");
    expect([texto(), tela.tamanho]).toEqual(["abc", "12"]);
    teclar(ed, "y");
    expect([texto(), tela.tamanho]).toEqual(["abc", "14"]);
    teclar(ed, "z", false);
    teclar(ed, "z", true); // Ctrl+Shift+Z também refaz
    teclar(ed, "y");
    expect([texto(), tela.tamanho]).toEqual(["abcdef", "14"]);
    expect(podeRefazer(ed.state)).toBe(false);
  });

  it("três passos de cada tipo, misturados: ida e volta", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    const fotos: Array<[string, string]> = [[texto(), tela.tamanho]];
    for (const [letras, tamanho] of [["um ", "13"], ["dois ", "14"], ["tres", "16"]] as const) {
      escrever(letras);
      fotos.push([texto(), tela.tamanho]);
      mudarTamanho(tamanho);
      fotos.push([texto(), tela.tamanho]);
    }
    for (let i = fotos.length - 2; i >= 0; i--) {
      desfazer(ed.view);
      expect([texto(), tela.tamanho]).toEqual(fotos[i]);
    }
    expect(desfazer(ed.view)).toBe(false);
    for (let i = 1; i < fotos.length; i++) {
      refazer(ed.view);
      expect([texto(), tela.tamanho]).toEqual(fotos[i]);
    }
  });

  it("uma mudança nova depois de desfazer apaga o que havia para refazer (de texto ou de configuração)", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    escrever("abc");
    mudarTamanho("14");
    desfazer(ed.view);
    expect(podeRefazer(ed.state)).toBe(true);
    escrever("x");
    expect(podeRefazer(ed.state)).toBe(false);
    expect([texto(), tela.tamanho]).toEqual(["abcx", "12"]);

    desfazer(ed.view);
    expect(podeRefazer(ed.state)).toBe(true);
    mudarTamanho("16");
    expect(podeRefazer(ed.state)).toBe(false);
    expect(refazer(ed.view)).toBe(false);
    expect([texto(), tela.tamanho]).toEqual(["abc", "16"]);
  });

  it("cada escolha é um passo, e uma mudança de configuração fecha o grupo da digitação (antes e depois)", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    escrever("ab");
    mudarTamanho("13");
    mudarTamanho("14");
    escrever("cd");
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["ab", "14"]);
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["ab", "13"]);
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["ab", "12"]);
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["", "12"]);
  });

  it("uma mudança que não deu certo não entra no histórico", () => {
    const { ed, escrever, texto } = montar();
    escrever("ab");
    expect(mudarConfiguracao(ed.view, "12", () => null)).toBeNull();
    desfazer(ed.view);
    expect(texto()).toBe("");
  });
});

describe("ao desfazer uma configuração", () => {
  it("o cursor e a seleção não se mexem", () => {
    const { ed, tela, escrever, mudarTamanho } = montar([paragrafo("Primeiro parágrafo."), paragrafo("Segundo parágrafo.")]);
    escrever("x");
    mudarTamanho("14");
    // A pessoa seleciona um trecho do segundo parágrafo e aperta Ctrl+Z.
    const de = 25;
    ed.view.dispatch(ed.state.tr.setSelection(TextSelection.create(ed.state.doc, de, de + 5)));
    desfazer(ed.view);
    expect(tela.tamanho).toBe("12");
    expect([ed.state.selection.from, ed.state.selection.to]).toEqual([de, de + 5]);
    refazer(ed.view);
    expect(tela.tamanho).toBe("14");
    expect([ed.state.selection.from, ed.state.selection.to]).toEqual([de, de + 5]);
  });

  it("a tela recebe a configuração uma vez por passo, sabendo que é o histórico que a põe", () => {
    const { ed, tela, mudarTamanho } = montar();
    let durante = false;
    ligarAConfiguracao(ed, () => {
      durante = aplicandoConfiguracao(ed.view);
    });
    mudarTamanho("14");
    expect(tela.vezes).toBe(0);
    desfazer(ed.view);
    expect(tela.vezes).toBe(1);
    expect(durante).toBe(true);
    expect(aplicandoConfiguracao(ed.view)).toBe(false);
  });

  it("o que o texto precisa junto (o número escrito no título) entra no mesmo passo", () => {
    const { ed, tela, texto } = montar([paragrafo("1 Introdução")]);
    mudarConfiguracao(
      ed.view,
      tela.tamanho,
      () => {
        tela.tamanho = "14";
        return "14";
      },
      { junto: (tr) => void tr.delete(1, 3) },
    );
    expect(texto()).toBe("Introdução");
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["1 Introdução", "12"]);
    refazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["Introdução", "14"]);
  });
});

describe("o “Desfazer” dos avisos", () => {
  it("desfaz a mudança do aviso, e só ela; depois dele, o Ctrl+Z não a desfaz de novo", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    escrever("abc");
    const marca = mudarTamanho("14")!;
    expect(desfazerOPasso(ed.view, marca)).toBe(true);
    expect([texto(), tela.tamanho]).toEqual(["abc", "12"]);
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["", "12"]);
  });

  it("se a pessoa já fez outra coisa depois, ele não desfaz a outra", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    const marca = mudarTamanho("14")!;
    escrever("abc");
    expect(desfazerOPasso(ed.view, marca)).toBe(false);
    expect([texto(), tela.tamanho]).toEqual(["abc", "14"]);
    const outra = mudarTamanho("16")!;
    expect(desfazerOPasso(ed.view, marca)).toBe(false);
    expect(desfazerOPasso(ed.view, outra)).toBe(true);
    expect(tela.tamanho).toBe("14");
  });

  it("o “só este” (uma mudança do texto com marca) também é um passo sozinho", () => {
    const { ed, escrever } = montar([paragrafo("Texto.")]);
    escrever("ab");
    const no = ed.state.doc.child(0);
    const marca = despacharComoPasso(ed.view, ed.state.tr.setNodeMarkup(0, undefined, { ...no.attrs, excecoes: { alinhamento: "centralizado" } }));
    escrever("cd");
    expect(oTopoEPassoDoApud(ed.state)).toBe(false);
    desfazer(ed.view);
    expect(oTopoEPassoDoApud(ed.state)).toBe(true);
    expect(desfazerOPasso(ed.view, marca)).toBe(true);
    expect(ed.state.doc.child(0).attrs.excecoes).toBeNull();
    expect(ed.state.doc.textContent).toBe("abTexto.");
  });
});

describe("com a janela Configurações aberta", () => {
  it("o Ctrl+Z desfaz só o que foi mudado desde que ela abriu, nunca o texto atrás dela", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    escrever("abc");
    mudarTamanho("13");
    const desde = ultimaMarca() + 1;
    mudarTamanho("14");
    mudarTamanho("16");
    expect(andarNaJanela(ed.view, "desfazer", desde)).toBe(true);
    expect(tela.tamanho).toBe("14");
    expect(andarNaJanela(ed.view, "desfazer", desde)).toBe(true);
    expect(tela.tamanho).toBe("13");
    // O 13 foi mudado antes de a janela abrir: fica, e o texto também.
    expect(andarNaJanela(ed.view, "desfazer", desde)).toBe(false);
    expect([texto(), tela.tamanho]).toEqual(["abc", "13"]);
    expect(andarNaJanela(ed.view, "refazer", desde)).toBe(true);
    expect(tela.tamanho).toBe("14");
  });

  it("o Ctrl+Y da janela não refaz o texto que foi desfeito antes de ela abrir", () => {
    const { ed, escrever, texto } = montar();
    escrever("abc");
    desfazer(ed.view);
    const desde = ultimaMarca() + 1;
    expect(andarNaJanela(ed.view, "refazer", desde)).toBe(false);
    expect(texto()).toBe("");
  });
});

describe("no Editor de modelo, “Descartar” e “Salvar” zeram o histórico das regras", () => {
  it("as regras de antes deixam de voltar; o texto de exemplo continua desfazendo na ordem", () => {
    const { ed, tela, escrever, mudarTamanho, texto } = montar();
    let geracao: GeracaoDosPassos = { valida: true };
    escrever("ab");
    mudarTamanho("14", geracao);
    escrever("cd");
    mudarTamanho("16", geracao);
    geracao = zerarGeracao(geracao); // Salvar
    tela.tamanho = "16";
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["ab", "16"]);
    desfazer(ed.view);
    expect([texto(), tela.tamanho]).toEqual(["", "16"]);
    expect(podeDesfazer(ed.state)).toBe(false);
    mudarTamanho("18", geracao);
    desfazer(ed.view);
    expect(tela.tamanho).toBe("16");
  });
});

describe("o botão Desfazer", () => {
  it("fica apagado só quando não há nada dos dois tipos", () => {
    const { ed, mudarTamanho } = montar();
    expect(podeDesfazer(ed.state)).toBe(false);
    mudarTamanho("14");
    expect(podeDesfazer(ed.state)).toBe(true);
    desfazer(ed.view);
    expect(podeDesfazer(ed.state)).toBe(false);
    expect(podeRefazer(ed.state)).toBe(true);
  });
});
