// @vitest-environment jsdom
// O grupo "Notas" das Escolhas do autor na tela (14e): aparece com "Notas (ABNT)", some no autor e data, e cada
// escolha grava e desgrava só o que difere do modelo.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import { ajustesComEscolha, type EscolhaDoAutor } from "../referencias/escolhas";
import EscolhasDoAutor from "./EscolhasDoAutor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const emNotas = { "sistema de chamada": "notas" };
const html = (ajustes: Record<string, string>) => renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhasDoTrabalho(abnt, ajustes)} nomeDaNorma="ABNT" aoEscolher={() => {}} />);

describe("o grupo “Notas” na tela", () => {
  it("aparece com “Notas (ABNT)”, com as sete linhas dentro dele, e some nas outras formas", () => {
    const h = html(emNotas);
    expect(h).toContain('aria-label="Notas"');
    const grupo = h.slice(h.indexOf('aria-label="Notas"'), h.indexOf("Sobrenome entre parênteses"));
    for (const nome of ["Notas da mesma obra, depois da primeira", "Autor na nota curta", "Expressões latinas nas notas", "Destaque das expressões latinas", "Numeração das notas", "Lugar das notas"]) expect(grupo).toContain(nome);
    expect(grupo).not.toContain("Título das notas de fim");
    expect(html({})).not.toContain('aria-label="Notas"');
    expect(html({ "sistema de chamada": "numérico" })).not.toContain("Lugar das notas");
  });

  it("o título das notas de fim aparece, como campo de texto, só com as notas no fim", () => {
    const h = html({ ...emNotas, "Nota de rodapé › lugar das notas": "no fim do trabalho" });
    expect(h).toContain("Título das notas de fim");
    expect(h).toContain('value="Notas"');
  });

  it("a nota da numeração diz quando vale (“a cada página” só no pé da página), no “?” da linha", () => {
    // R6m-1, polimento: a explicação e a nota moram no “?” do nome (nenhuma linha de explicação embaixo).
    const numeracao = escolhasDoTrabalho(abnt, emNotas).find((e) => e.nome === "Numeração das notas")!;
    expect(`${numeracao.explicacao ?? ""} ${numeracao.nota ?? ""}`).toContain("Recomeça a cada página");
    expect(html(emNotas)).toContain('aria-label="Sobre Numeração das notas"');
    expect(html(emNotas)).not.toContain("Recomeça a cada página");
  });
});

describe("o título das notas de fim grava ao sair do campo", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  it("escrever não grava a cada tecla; sair grava; vazio volta ao valor do modelo", async () => {
    const gravados: [string, string][] = [];
    const ajustes = { ...emNotas, "Nota de rodapé › lugar das notas": "no fim do trabalho" };
    const desenhar = (a: Record<string, string>) =>
      raiz.render(<EscolhasDoAutor escolhas={escolhasDoTrabalho(abnt, a)} nomeDaNorma="ABNT" aoEscolher={(e: EscolhaDoAutor, v: string) => gravados.push([ajustesComEscolha({ ABNT: a }, "ABNT", e.chave, v, e.padrao).ABNT?.[e.chave] ?? "", v])} />);
    await act(async () => desenhar(ajustes));
    const campo = div.querySelector<HTMLInputElement>('input[aria-label="Título das notas de fim"]')!;
    const escreverNo = (c: HTMLInputElement, valor: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(c, valor);
      c.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const escrever = (valor: string) => escreverNo(campo, valor);
    const escrever2 = (valor: string) => escreverNo(div.querySelector<HTMLInputElement>('input[aria-label="Título das notas de fim"]')!, valor);
    await act(async () => escrever("Anotações"));
    expect(gravados).toEqual([]);
    await act(async () => campo.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(gravados).toEqual([["Anotações", "Anotações"]]);
    await act(async () => desenhar({ ...ajustes, "Nota de rodapé › título das notas de fim": "Anotações" }));
    // vazio: volta ao valor do modelo ("Notas"), que não grava nada
    const campo2 = div.querySelector<HTMLInputElement>('input[aria-label="Título das notas de fim"]')!;
    expect(campo2.value).toBe("Anotações");
    await act(async () => escrever2("   "));
    await act(async () => campo2.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(gravados[1]).toEqual(["", "Notas"]);
  });
});
