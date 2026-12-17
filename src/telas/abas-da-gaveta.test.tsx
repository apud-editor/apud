// R2d-1, item M-77: cada aba da gaveta aponta para o seu painel, e o painel existe quando a aba está escolhida.
// Antes, as duas abas diziam controlar "painel-da-gaveta", que só existia com a aba Biblioteca.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import Gaveta from "./Gaveta";

const silva = { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "A." }], titulo: "Um livro", data: { ano: 2020 } } as unknown as Referencia;
const loja = {
  estado: () => ({ tipo: "pronta", biblioteca: { obras: [], versao: 0 } }),
  atual: () => ({ obras: [] }),
  erroAoGravar: () => null,
  carregar: async () => ({ tipo: "pronta", biblioteca: { obras: [] } }),
  ouvir: () => () => {},
} as unknown as LojaDaBiblioteca;

const gaveta = () =>
  renderToStaticMarkup(
    <Gaveta
      referencias={[silva]}
      escolhas={[]}
      nomeDaNorma="ABNT"
      lerBlocos={() => []}
      mudancas={new EventTarget()}
      aoSalvar={() => {}}
      aoApagar={() => {}}
      aoAbrirEscolhas={() => {}}
      aoFechar={() => {}}
      biblioteca={{ loja, arquivo: "B.apud", nome: "Relato", criadoEm: "2026-12-01T10:00:00Z", lerTrabalhos: async () => [], aoTrazer: () => {}, aoTrazerVarias: () => {} }}
    />,
  );

describe("as abas da gaveta e os painéis delas (M-77)", () => {
  const html = gaveta();
  const aba = (id: string) => html.match(new RegExp(`<button[^>]*id="aba-da-gaveta-${id}"[^>]*>`))![0];
  const atributo = (tag: string, nome: string) => tag.match(new RegExp(`${nome}="([^"]*)"`))?.[1];

  it("a aba escolhida (Neste trabalho) controla um painel que existe na página, e o painel diz de quem é", () => {
    const controla = atributo(aba("trabalho"), "aria-controls")!;
    expect(controla).toBeTruthy();
    const painel = html.match(new RegExp(`<div[^>]*id="${controla}"[^>]*>`))?.[0];
    expect(painel, `não há um painel com id="${controla}"`).toBeDefined();
    expect(painel).toContain('role="tabpanel"');
    expect(painel).toContain('aria-labelledby="aba-da-gaveta-trabalho"');
    // Só um painel por vez: o da outra aba só existe quando ela é a escolhida.
    expect(html.match(/role="tabpanel"/g)).toHaveLength(1);
  });

  it("cada aba aponta para o seu painel: os dois nomes são diferentes", () => {
    expect(atributo(aba("trabalho"), "aria-controls")).not.toBe(atributo(aba("biblioteca"), "aria-controls"));
  });

  it("a aba que não está escolhida não aponta para um painel que não existe na página (R6a)", () => {
    expect(atributo(aba("biblioteca"), "aria-controls")).toBeUndefined();
  });

  it("o nome antigo, que só existia com a aba Biblioteca, não é mais usado", () => {
    expect(html).not.toContain('"painel-da-gaveta"');
  });
});
