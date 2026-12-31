// @vitest-environment jsdom
// R27e-2: dois PDFs de várias páginas soltos um atrás do outro: cada um tem a sua pergunta, e nenhum se perde.

import { act } from "react";
import { describe, expect, it } from "vitest";
import { montagem } from "../pecas/montar-no-teste";
import { usePerguntaDaPagina, type PerguntaDaPagina } from "./pergunta-da-pagina";

const pdf = (nome: string) => ({ nome, bytes: new Uint8Array([1]), paginas: 4 });

describe("a pergunta da página", () => {
  const m = montagem();
  let p: PerguntaDaPagina;
  const Peca = () => ((p = usePerguntaDaPagina()), (<i>{p.pedido?.pdf.nome}</i>));
  const naTela = () => document.querySelector("i")?.textContent;

  it("a segunda espera a primeira, e cada arquivo recebe a sua resposta", async () => {
    await m.desenhar(<Peca />);
    const respostas: (number | null)[] = [];
    await act(async () => {
      void p.perguntar(pdf("a.pdf")).then((r) => respostas.push(r));
      void p.perguntar(pdf("b.pdf")).then((r) => respostas.push(r));
    });
    expect(naTela()).toBe("a.pdf");
    const primeira = p.pedido!.vez;
    await act(async () => p.responder(3));
    expect(respostas).toEqual([3]);
    expect(p.haPergunta()).toBe(true);
    expect(naTela()).toBe("b.pdf");
    // Outra vez: a janela recomeça na primeira página, e não na que se escolheu no arquivo de antes.
    expect(p.pedido!.vez).not.toBe(primeira);
    await act(async () => p.responder(null));
    expect(respostas).toEqual([3, null]);
    expect(p.haPergunta()).toBe(false);
    expect(naTela()).toBe("");
  });

  it("ao sair da tela, o que esperava uma resposta é como se a pessoa desistisse", async () => {
    await m.desenhar(<Peca />);
    const respostas: (number | null)[] = [];
    await act(async () => {
      void p.perguntar(pdf("a.pdf")).then((r) => respostas.push(r));
      void p.perguntar(pdf("b.pdf")).then((r) => respostas.push(r));
    });
    await m.desenhar(<b />);
    await act(async () => {});
    expect(respostas).toEqual([null, null]);
  });
});
