// @vitest-environment jsdom
// O "Cadastrar uma obra…" do "@" abre a gaveta no formulário de obra nova (17e-B, item 1 da revisão de usabilidade),
// e o "⋯" de cada obra da gaveta (item 14).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import Gaveta, { type PedidoDeFormulario } from "./Gaveta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;
const nada = () => {};

describe("a gaveta", () => {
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

  const desenhar = async (extra: Partial<React.ComponentProps<typeof Gaveta>> = {}) =>
    act(async () =>
      raiz.render(
        <Gaveta
          referencias={[]}
          escolhas={[]}
          nomeDaNorma="ABNT"
          lerBlocos={() => []}
          mudancas={new EventTarget()}
          aoSalvar={nada}
          aoApagar={nada}
          aoAbrirEscolhas={nada}
          aoFechar={nada}
          {...extra}
        />,
      ),
    );
  const escrever = (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const campo = (rotulo: string) => div.querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
  const botao = (texto: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.trim() === texto) as HTMLButtonElement | undefined;

  describe("“Travada” no formulário (R6j, pendência 12)", () => {
    const ligada = (r: Referencia, travada = false): Referencia => ({ ...r, biblioteca: { codigo: `b-${r.id}`, revisao: 1, ...(travada ? { travada: true } : {}) } }) as Referencia;
    const editar = async (titulo: string) => {
      const linha = Array.from(div.querySelectorAll(".obra-da-gaveta")).find((l) => l.textContent?.includes(titulo))!;
      await act(async () => linha.querySelector<HTMLButtonElement>(".obra-da-gaveta__resumo")!.click());
      await act(async () => botao("Editar")!.click());
    };
    it("a obra travada diz “Travada” no alto do formulário; a outra, não", async () => {
      await desenhar({ referencias: [ligada(livro("a", "Silva", "Travada"), true), ligada(livro("b", "Costa", "Solta"))] });
      await editar("Travada");
      expect(div.querySelector(".form-ref__travada")?.textContent).toContain("Travada");
      await act(async () => botao("Cancelar")!.click());
      await editar("Solta");
      expect(div.querySelector(".form-ref__travada")).toBeNull();
    });
    it("com o trabalho inteiro travado, toda obra ligada à Biblioteca diz “Travada”", async () => {
      const trava = { travado: true, aoTravarTudo: nada, aoDestravarTudo: nada, aoTravarObra: nada, aoPorNaBiblioteca: nada };
      await desenhar({ referencias: [ligada(livro("b", "Costa", "Solta"))], trava } as Partial<React.ComponentProps<typeof Gaveta>>);
      await editar("Solta");
      expect(div.querySelector(".form-ref__travada")?.textContent).toContain("Travada");
    });
  });

  describe("o formulário que o “@” pede", () => {
    const pedido = (sobrenome: string, extra: Partial<PedidoDeFormulario> = {}) =>
      ({ chave: 1, novo: { sobrenome }, aoSalvar: nada, aoCancelar: nada, ...extra }) as PedidoDeFormulario;

    it("abre o formulário de obra nova, com a busca pelo DOI no alto e o sobrenome já escrito", async () => {
      await desenhar({ pedidoDeFormulario: pedido("Silva") });
      expect(div.querySelector("#busca-de-obra")).not.toBeNull();
      expect(div.querySelector('[aria-label="Nova obra"]')).not.toBeNull();
      expect(campo("Sobrenome do autor 1").value).toBe("Silva");
      expect(campo("Prenomes do autor 1").value).toBe("");
      // A lista de fontes cadastradas não aparece por baixo.
      expect(div.textContent).not.toContain("Obras cadastradas");
    });

    it("com o sobrenome escrito, o cursor já vai para os prenomes; sem ele, para o sobrenome", async () => {
      await desenhar({ pedidoDeFormulario: pedido("Silva") });
      expect(document.activeElement).toBe(campo("Prenomes do autor 1"));
      await act(async () => raiz.unmount());
      raiz = createRoot(div);
      await desenhar({ pedidoDeFormulario: pedido("", { chave: 2 } as Partial<PedidoDeFormulario>) });
      expect(document.activeElement).toBe(campo("Sobrenome do autor 1"));
    });

    it("atendido, o pedido sai: a coluna fechada e aberta de novo mostra a lista, e não a obra de antes (R17d)", async () => {
      const aoAtenderOPedido = vi.fn();
      await desenhar({ pedidoDeFormulario: pedido("Silva"), aoAtenderOPedido });
      expect(aoAtenderOPedido).toHaveBeenCalledTimes(1);
      // Quem pediu esquece o pedido, e o formulário continua aberto.
      await desenhar({ pedidoDeFormulario: null, aoAtenderOPedido });
      expect(campo("Sobrenome do autor 1").value).toBe("Silva");
      await act(async () => raiz.unmount());
      raiz = createRoot(div);
      await desenhar({ pedidoDeFormulario: null, aoAtenderOPedido });
      expect(div.querySelector('[aria-label="Nova obra"]')).toBeNull();
    });

    it("Cancelar volta à lista e avisa quem pediu (o cursor volta ao texto), sem salvar nada", async () => {
      const aoSalvar = vi.fn();
      const aoCancelar = vi.fn();
      const aoSalvarDaGaveta = vi.fn();
      await desenhar({ pedidoDeFormulario: pedido("Silva", { aoSalvar, aoCancelar }), aoSalvar: aoSalvarDaGaveta });
      await act(async () => botao("Cancelar")!.click());
      expect(aoCancelar).toHaveBeenCalledTimes(1);
      expect(aoSalvar).not.toHaveBeenCalled();
      expect(aoSalvarDaGaveta).not.toHaveBeenCalled();
      expect(div.querySelector('[aria-label="Nova obra"]')).toBeNull();
      expect(div.querySelector('input[aria-label="Buscar obra ou colar DOI, ISBN ou endereço"]')).not.toBeNull();
    });

    it("Salvar guarda a obra na gaveta e entrega a obra a quem pediu (a citação entra onde o “@” estava)", async () => {
      const aoSalvar = vi.fn();
      const aoCancelar = vi.fn();
      const aoSalvarDaGaveta = vi.fn();
      await desenhar({ pedidoDeFormulario: pedido("Silva", { aoSalvar, aoCancelar }), aoSalvar: aoSalvarDaGaveta });
      await escrever(campo("Prenomes do autor 1"), "Ana");
      // O formulário abre no primeiro tipo (artigo): título, revista e ano bastam.
      await escrever(div.querySelector<HTMLInputElement>('input[id$="-titulo"]')!, "Escuta clínica");
      await escrever(div.querySelector<HTMLInputElement>('input[placeholder="Psicologia em Estudo"]')!, "Psicologia & Sociedade");
      await escrever(div.querySelector<HTMLInputElement>('input[placeholder="2019"]')!, "2021");
      await act(async () => botao("Salvar")!.click());
      expect(aoSalvarDaGaveta).toHaveBeenCalledTimes(1);
      const obra = aoSalvarDaGaveta.mock.calls[0][0] as Referencia;
      expect(obra.autores[0]).toMatchObject({ sobrenome: "Silva", prenomes: "Ana" });
      expect(aoSalvar).toHaveBeenCalledWith(obra);
      expect(aoCancelar).not.toHaveBeenCalled();
    });

    it("a obra achada pela busca do DOI troca o formulário vazio, e Salvar ainda cita", async () => {
      const aoSalvar = vi.fn();
      const doi = { ok: true, json: { message: { type: "book", title: ["Um livro do DOI"], author: [{ family: "Costa", given: "Ana" }], issued: { "date-parts": [[2019]] }, publisher: "Vozes", "publisher-location": "Petrópolis" } } };
      await desenhar({ pedidoDeFormulario: pedido("Silva", { aoSalvar }), consultar: async () => doi as never });
      await escrever(div.querySelector<HTMLInputElement>("#busca-de-obra")!, "10.1234/livro.2019.7");
      await act(async () => botao("Buscar")!.click());
      await act(async () => void (await new Promise((r) => setTimeout(r, 30))));
      // O formulário é o da obra achada, e a busca do alto sai.
      expect(div.querySelector("#busca-de-obra")).toBeNull();
      expect(campo("Sobrenome do autor 1").value).toBe("Costa");
      await act(async () => botao("Salvar")!.click());
      expect(aoSalvar).toHaveBeenCalledTimes(1);
    });
  });

  describe("o ⋯ de cada obra (aberta no lugar, R6i)", () => {
    const obras = [livro("a", "Silva", "Citada"), livro("b", "Souza", "Não citada")];
    const citada = [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "a" }] } }] }] as never;
    const doc = () => document.body;
    const abrirObra = async (titulo: string) => {
      const resumo = Array.from(doc().querySelectorAll<HTMLButtonElement>(".obra-da-gaveta__resumo")).find((b) => b.textContent?.includes(titulo))!;
      await act(async () => resumo.click());
      await act(async () => {});
      return resumo.closest(".obra-da-gaveta") as HTMLElement;
    };
    const abrirMenu = async (titulo: string) => {
      const linha = await abrirObra(titulo);
      await act(async () => linha.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!.click());
      return Array.from(doc().querySelectorAll('[role="menuitem"]')).map((i) => i.textContent?.trim());
    };

    it("à vista, só o Editar (e o Citar, quando a gaveta cita); o resto mora no menu", async () => {
      await desenhar({ referencias: obras, lerBlocos: () => citada, aoMarcar: nada, aoForaDaLista: nada });
      const linha = await abrirObra("Citada");
      const visiveis = Array.from(linha.querySelectorAll(".obra-da-gaveta__acoes button")).map((b) => b.textContent?.trim() || b.getAttribute("aria-label"));
      expect(visiveis).toEqual(["Editar", "Mais ações de Citada"]);
      expect(linha.textContent).not.toContain("Apagar");
    });

    it("a obra citada oferece tirar da lista; a que não é citada, as marcas; o Apagar é sempre o último", async () => {
      await desenhar({ referencias: obras, lerBlocos: () => citada, aoMarcar: nada, aoForaDaLista: nada });
      expect(await abrirMenu("Citada")).toEqual(["Novo capítulo deste livro", "Tirar da lista de referências", "Tirar deste trabalho…"]);
      await act(async () => document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
      expect(await abrirMenu("Não citada")).toEqual(["Novo capítulo deste livro", "Adicionar nas referências", "Marcar como consultada", "Tirar deste trabalho…"]);
    });

    it("o menu abre também pelo teclado e o Esc o fecha devolvendo o foco ao botão", async () => {
      await desenhar({ referencias: obras, lerBlocos: () => citada });
      const linha = await abrirObra("Não citada");
      const mais = linha.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!;
      mais.focus();
      await act(async () => void mais.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })));
      expect(doc().querySelector('[role="menu"]')).not.toBeNull();
      await act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
      expect(doc().querySelector('[role="menu"]')).toBeNull();
      expect(document.activeElement).toBe(mais);
    });

    it("Tirar deste trabalho… (R6j, R3c) pede a confirmação; confirmar tira a obra do trabalho, e ela fica na Biblioteca", async () => {
      const aoApagar = vi.fn();
      await desenhar({ referencias: obras, lerBlocos: () => citada, aoApagar });
      await abrirMenu("Não citada");
      const apagar = Array.from(doc().querySelectorAll<HTMLButtonElement>('[role="menuitem"]')).find((i) => i.textContent?.includes("Tirar deste trabalho"))!;
      await act(async () => apagar.click());
      expect(aoApagar).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("A obra continua na Biblioteca.");
      await act(async () => Array.from(doc().querySelectorAll("button")).find((b) => b.textContent === "Tirar do trabalho")!.click());
      expect(aoApagar).toHaveBeenCalledWith("b");
    });

    it("a obra com marca mostra o selo à vista, e o menu oferece tirar a marca", async () => {
      const aoMarcar = vi.fn();
      await desenhar({ referencias: obras, lerBlocos: () => citada, aoMarcar, marcas: { b: "consultada" } });
      const linha = Array.from(doc().querySelectorAll(".obra-da-gaveta")).find((l) => l.textContent?.includes("Não citada"))!;
      expect(linha.textContent).toContain("consultada");
      expect(await abrirMenu("Não citada")).toEqual(["Novo capítulo deste livro", "Tirar a marca “consultada”", "Tirar deste trabalho…"]);
    });
  });
});
