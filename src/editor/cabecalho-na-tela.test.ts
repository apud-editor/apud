// @vitest-environment jsdom
// O destaque do cabeçalho da tabela na tela é o do modelo, como no PDF e no Word (R27o-3). Até ali, a tela sempre mostrava negrito.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import type { Excecoes } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { lerOEstilo } from "../estilo/ler-o-estilo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { tabelaNova } from "./ilustracoes";
import { TitulosDoTrabalho } from "./titulos";

const NEGRITO = { "Ilustrações › Tabela › destaque do cabeçalho": "negrito" };
const abnt = (regras: Record<string, string> = {}) => carregarNorma("abnt.txt", regras).modelo;
const tabela = (excecoes?: Excecoes) => ({ ...tabelaNova(3, 3), ...(excecoes ? { excecoes } : {}) });

describe("na tela", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());
  const comNegrito = (t: ReturnType<typeof tabela>, modelo = abnt()) => {
    const titulos = new TitulosDoTrabalho();
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, undefined, titulos), content: editorDosBlocos([t as never]) });
    titulos.mudar(modelo, "tcc");
    return editor.view.dom.querySelector(".tabela")!.hasAttribute("data-cabecalho-em-negrito");
  };

  it("o cabeçalho fica em negrito quando o modelo, ou só esta tabela, pede; senão, não", () => {
    expect(comNegrito(tabela())).toBe(false);
    expect(comNegrito(tabela(), abnt(NEGRITO))).toBe(true);
    expect(comNegrito(tabela({ "destaque do cabeçalho": "negrito" }))).toBe(true);
    const css = lerOEstilo().replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toMatch(/\.texto \.tabela\[data-cabecalho-em-negrito\] th \{\s*font-weight: 600;/);
    expect(css.match(/\n\.texto \.tabela th \{([^}]*)\}/)![1]).not.toContain("font-weight");
  });
});
