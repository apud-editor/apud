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

/** Um editor com estes blocos, o que se digita no fim deles e a lista que se abre. */
async function digitar(blocos: Parameters<typeof editorDosBlocos>[0], texto: string) {
  const titulos = new TitulosDoTrabalho();
  titulos.mudar(carregarModelo("abnt.txt"), "tcc");
  const controle = new ControleDaReferenciaCruzada();
  const vistos: number[] = [];
  controle.ouvir(() => controle.estado.aberta && vistos.push(controle.estado.itens.length));
  const ed = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, undefined, titulos, undefined, controle),
    content: editorDosBlocos(blocos),
  });
  // O jsdom não mede a letra: o lugar da lista não importa aqui.
  ed.view.coordsAtPos = () => ({ left: 0, right: 0, top: 0, bottom: 0 });
  ed.commands.focus("end");
  ed.view.dispatch(ed.state.tr.insertText(texto));
  await new Promise((r) => setTimeout(r, 50));
  const { estado } = controle;
  ed.destroy();
  return { vistos, aberta: estado.aberta, alvos: estado.itens.flatMap((i) => (i.tipo === "alvo" ? [i.alvo.texto] : [])) };
}

describe("a lista do “#”, ao abrir", () => {
  it("só se mostra com os alvos dentro", async () => {
    const r = await digitar([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Método" }] }, { tipo: "paragrafo", trechos: [{ texto: "Ver " }] }], "#");
    expect(r.aberta).toBe(true);
    expect(r.vistos).not.toContain(0);
  });

  it("dentro de um título, o que se digita depois do “#” não faz o próprio título combinar", async () => {
    const blocos = (ultimo: string): Parameters<typeof editorDosBlocos>[0] => [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: ultimo }] },
    ];
    const comOutro = await digitar([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "O vínculo" }] }, ...blocos("Depois do ")], "#vinc");
    expect(comOutro.alvos).toEqual(["seção 1"]);
    // Sem nada que combine, a lista some: a pessoa está só escrevendo.
    expect((await digitar(blocos("O assunto "), "#saude")).aberta).toBe(false);
    // Pelo título de verdade, ele continua na lista.
    expect((await digitar(blocos("O assunto "), "#assunto")).alvos).toEqual(["seção 1"]);
  });
});
