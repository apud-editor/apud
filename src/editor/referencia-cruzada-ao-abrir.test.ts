// @vitest-environment jsdom
// R23: a lista do "#" abre já com os alvos. O TipTap avisa primeiro sem eles; aberta vazia, ela escolhia o lado pelo
// tamanho errado, e perto do pé da janela ficava embaixo da linha, com três linhas à vista.

import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { carregarModelo } from "../../scripts/prova-lib";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ControleDaReferenciaCruzada } from "./referencia-cruzada";
import { TitulosDoTrabalho } from "./titulos";

describe("a lista do “#”, ao abrir", () => {
  it("só se mostra com os alvos dentro", async () => {
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "tcc");
    const controle = new ControleDaReferenciaCruzada();
    const vistos: number[] = [];
    controle.ouvir(() => controle.estado.aberta && vistos.push(controle.estado.itens.length));
    const ed = new Editor({
      element: document.body.appendChild(document.createElement("div")),
      extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, undefined, titulos, undefined, controle),
      content: editorDosBlocos([
        { tipo: "titulo", nivel: 1, trechos: [{ texto: "Método" }] },
        { tipo: "paragrafo", trechos: [{ texto: "Ver " }] },
      ]),
    });
    // O jsdom não mede a letra: o lugar da lista não importa aqui.
    ed.view.coordsAtPos = () => ({ left: 0, right: 0, top: 0, bottom: 0 });
    ed.commands.focus("end");
    ed.view.dispatch(ed.state.tr.insertText("#"));
    await new Promise((r) => setTimeout(r, 50));
    expect(controle.estado.aberta).toBe(true);
    expect(vistos).not.toContain(0);
    ed.destroy();
  });
});
