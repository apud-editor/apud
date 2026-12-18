// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cuidarDoArrastar } from "./arrastar-arquivos";

/** Um "dragover" de mentira (o jsdom não tem DataTransfer). */
function arrasto(tipos: string[], jaAceito = false) {
  const e = { dataTransfer: { types: tipos, dropEffect: "copy" }, defaultPrevented: jaAceito, preventDefault() { this.defaultPrevented = true; } };
  return e as unknown as DragEvent & { dataTransfer: { dropEffect: string } };
}
const semNada = { querySelector: () => null };
const comBiblioteca = { querySelector: (s: string) => (s.includes(".ob-tela") ? ({} as Element) : null) };

describe("onde um arquivo arrastado pode cair", () => {
  it("fora de quem recebe arquivos: o navegador não abre o arquivo (dropEffect none)", () => {
    const e = arrasto(["Files"]);
    cuidarDoArrastar(e, semNada);
    expect(e.defaultPrevented).toBe(true);
    expect(e.dataTransfer.dropEffect).toBe("none");
  });

  it("a tela que já aceitou o arquivo no onDragOver dela (Modelos, Trabalhos) fica com o “copy” (R6j)", () => {
    const e = arrasto(["Files"], true);
    cuidarDoArrastar(e, semNada);
    expect(e.dataTransfer.dropEffect).toBe("copy");
  });

  it("na tela Biblioteca (R6j), o arquivo pode cair", () => {
    const e = arrasto(["Files"]);
    cuidarDoArrastar(e, comBiblioteca);
    expect(e.dataTransfer.dropEffect).toBe("copy");
  });

  it("arrastar texto não é com ele", () => {
    const e = arrasto(["text/plain"]);
    cuidarDoArrastar(e, semNada);
    expect(e.defaultPrevented).toBe(false);
  });
});
