// @vitest-environment jsdom
// R8a (linha 13): na coluna Referências, "Editar" leva o foco ao primeiro campo do formulário, o Esc fecha o formulário (e não a
// coluna) e devolve o foco a "Editar"; o mesmo em "Nova obra". Antes, o foco caía no corpo da página e o Esc não fechava nada.

import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";
import Gaveta from "./Gaveta";

const silva = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Obra de Silva", data: { ano: 2019 } } as unknown as Referencia;

const gaveta = (extra: Partial<React.ComponentProps<typeof Gaveta>> = {}) => (
  <Gaveta referencias={[silva]} escolhas={[]} nomeDaNorma="ABNT" lerBlocos={() => []} mudancas={new EventTarget()} aoSalvar={() => {}} aoApagar={() => {}} aoAbrirEscolhas={() => {}} aoFechar={() => {}} {...extra} />
);
const botao = (nome: string) => Array.from(document.body.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === nome)!;
const esc = (alvo: Element) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
const dentroDoFormulario = () => !!document.activeElement?.closest(".form-ref");

describe("o foco no formulário da coluna Referências (R8a, linha 13)", () => {
  const m = montagem();

  it("Editar: o foco vai ao primeiro campo do formulário; o Esc fecha o formulário e devolve o foco a “Editar”, ainda aberta a obra", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(gaveta({ aoFechar }));
    await m.clicar(document.body.querySelector(".obra-da-gaveta__resumo")!);
    await m.clicar(botao("Editar"));
    expect(document.body.querySelector(".form-ref")).not.toBeNull();
    expect(dentroDoFormulario()).toBe(true);
    await esc(document.activeElement!);
    expect(document.body.querySelector(".form-ref")).toBeNull();
    expect(aoFechar).not.toHaveBeenCalled();
    expect(document.activeElement?.textContent?.trim()).toBe("Editar");
  });

  it("Nova obra: o foco vai ao primeiro campo; o Esc fecha o formulário e devolve o foco a “Nova obra”", async () => {
    await m.desenhar(gaveta());
    await m.clicar(botao("Nova obra"));
    expect(dentroDoFormulario()).toBe(true);
    await esc(document.activeElement!);
    expect(document.body.querySelector(".form-ref")).toBeNull();
    expect(document.activeElement?.textContent?.trim()).toBe("Nova obra");
  });

  it("o “Cancelar” do formulário também devolve o foco", async () => {
    await m.desenhar(gaveta());
    await m.clicar(botao("Nova obra"));
    await m.clicar(botao("Cancelar"));
    expect(document.activeElement?.textContent?.trim()).toBe("Nova obra");
  });
});
