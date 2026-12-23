// @vitest-environment jsdom
// R7u-3: a janela "Nova obra" (e "Editar obra") da Biblioteca não perde o que foi escrito. Fechar com o Esc ou o ✕, com
// algo escrito e não salvo, guarda o rascunho e mostra "Obra não salva" com "Continuar"; "Cancelar" descarta; sem nada
// escrito, a janela fecha como antes, sem aviso. O rascunho vive só enquanto o programa está aberto (na memória).
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escreverBiblioteca } from "../../biblioteca/arquivo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import { criarLojaDaBiblioteca, type LojaDaBiblioteca } from "../../biblioteca/guardada";
import type { Referencia } from "../../documento/modelo";
import { LugarDosAvisos, limparOsAvisos } from "../../pecas/Aviso";
import type { EstiloDoFormulario } from "../estilo-do-formulario";
import { chaveDoRascunho, esquecerOsRascunhosDasObras, guardarORascunho, lugarDoTrabalho, rascunhoDaObra } from "./rascunho-da-obra";
import { formularioComSobrenome } from "../../referencias/formulario";
import { TelaBiblioteca } from "./TelaBiblioteca";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const AGORA = "2026-12-03T10:00:00.000Z";
const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano: 2019 } }) as Referencia;
/** O que o Crossref devolve para o DOI da busca (o teste não sai para a internet). */
const DOI = { ok: true, json: { message: { type: "book", title: ["Um livro do DOI"], author: [{ family: "Costa", given: "Ana" }], issued: { "date-parts": [[2019]] }, publisher: "Vozes", "publisher-location": "Petrópolis" } } };
const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: r.titulo }]),
  camposMostrados: async () => new Set(),
};

describe("o rascunho da janela da obra na Biblioteca (R7u-3)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let loja: LojaDaBiblioteca;
  let gravada: string | null;

  const esperar = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const clicar = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
  const botao = (texto: string, onde: ParentNode = document) => Array.from(onde.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === texto || b.getAttribute("aria-label") === texto);
  const janela = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const campoDoTitulo = () => janela()!.querySelector<HTMLInputElement>('input[id$="-titulo"]')!;
  const escrever = (campo: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const esc = () => act(async () => void (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
  const aviso = () => document.querySelector('[role="status"]')?.textContent ?? "";
  const abrirNova = async () => {
    await clicar(botao("Nova obra", div));
    await esperar();
  };
  const abrirEditar = async (titulo: string) => {
    const linha = Array.from(div.querySelectorAll<HTMLElement>(".ob-linha")).find((l) => l.querySelector(".ob-titulo-texto")?.textContent === titulo)!;
    const item = linha.querySelector<HTMLElement>(".ob-item")!;
    await act(async () => {
      item.focus();
      item.dispatchEvent(new KeyboardEvent("keydown", { key: "ContextMenu", bubbles: true, cancelable: true }));
    });
    await clicar(Array.from(document.querySelectorAll<HTMLElement>('[role^="menuitem"]')).find((b) => b.textContent?.includes("Editar…")));
    await esperar();
  };

  beforeEach(async () => {
    localStorage.clear();
    esquecerOsRascunhosDasObras();
    let b: Biblioteca = BIBLIOTECA_VAZIA;
    let sorteio = 0.05;
    const proximo = () => (sorteio = (sorteio + 0.137) % 1);
    for (const r of [livro("silva", "Silva", "Clínica e cuidado"), livro("costa", "Costa", "Escuta no CAPS")]) b = gravarNaBiblioteca(b, r, { trabalho: "t", doTrabalho: [], agora: AGORA, sorteio: proximo }).biblioteca;
    gravada = escreverBiblioteca(b);
    loja = criarLojaDaBiblioteca({ ler: async () => gravada, salvar: async (t) => void (gravada = t), guardarEstragada: async () => "" });
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    const trabalhos: TrabalhoDaPasta[] = [];
    await act(async () =>
      raiz.render(
        <>
          <TelaBiblioteca loja={loja} lerTrabalhos={async () => trabalhos} aoAbrirTrabalho={vi.fn()} estilo={estilo} consultar={async () => DOI as never} />
          <LugarDosAvisos />
        </>,
      ),
    );
    await esperar();
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    limparOsAvisos();
    esquecerOsRascunhosDasObras();
  });

  it("Nova obra com algo escrito: o Esc fecha, avisa “Obra não salva”, e “Continuar” volta com o que foi escrito", async () => {
    await abrirNova();
    await escrever(campoDoTitulo(), "Uma obra pela metade");
    await esc();
    expect(janela()).toBeNull();
    expect(aviso()).toContain("Obra não salva");
    await clicar(botao("Continuar", document.querySelector('[role="status"]')!));
    await esperar();
    expect(janela()?.querySelector("h2")?.textContent).toBe("Nova obra");
    expect(campoDoTitulo().value).toBe("Uma obra pela metade");
  });

  it("o ✕ faz o mesmo que o Esc", async () => {
    await abrirNova();
    await escrever(campoDoTitulo(), "Outra obra");
    await clicar(botao("Fechar", janela()!));
    expect(janela()).toBeNull();
    expect(aviso()).toContain("Obra não salva");
  });

  it("sem nada escrito, fecha como antes, sem aviso e sem guardar nada", async () => {
    await abrirNova();
    await esc();
    expect(janela()).toBeNull();
    expect(aviso()).not.toContain("Obra não salva");
    await abrirNova();
    expect(botao("Limpar", janela()!)).toBeUndefined();
  });

  it("“Cancelar” descarta o rascunho: sem aviso, e a janela abre vazia", async () => {
    await abrirNova();
    await escrever(campoDoTitulo(), "Para descartar");
    await clicar(botao("Cancelar", janela()!));
    expect(janela()).toBeNull();
    expect(aviso()).not.toContain("Obra não salva");
    await abrirNova();
    expect(campoDoTitulo().value).toBe("");
  });

  it("“Nova obra” também volta com o rascunho, e ganha “Limpar”, que esvazia a janela e descarta o rascunho", async () => {
    await abrirNova();
    await escrever(campoDoTitulo(), "Ainda não terminei");
    await esc();
    await abrirNova();
    expect(campoDoTitulo().value).toBe("Ainda não terminei");
    await clicar(botao("Limpar", janela()!));
    await esperar();
    expect(campoDoTitulo().value).toBe("");
    // Descartado: fechar sem escrever mais nada não avisa, e a próxima abertura vem vazia.
    limparOsAvisos();
    await esc();
    expect(aviso()).not.toContain("Obra não salva");
    await abrirNova();
    expect(campoDoTitulo().value).toBe("");
  });

  it("Editar obra: o rascunho é daquela obra, e só conta se algo mudou", async () => {
    await abrirEditar("Escuta no CAPS");
    await esc();
    expect(aviso()).not.toContain("Obra não salva");
    await abrirEditar("Escuta no CAPS");
    await escrever(campoDoTitulo(), "Escuta no CAPS II");
    await esc();
    expect(aviso()).toContain("Obra não salva");
    // Outra obra abre com os dados dela.
    await abrirEditar("Clínica e cuidado");
    expect(campoDoTitulo().value).toBe("Clínica e cuidado");
    await esc();
    // A obra do rascunho volta com a mudança, que ainda não foi gravada na biblioteca.
    await abrirEditar("Escuta no CAPS");
    expect(janela()?.querySelector("h2")?.textContent).toBe("Editar obra");
    expect(campoDoTitulo().value).toBe("Escuta no CAPS II");
    expect(loja.atual()!.obras.map((o) => o.obra.titulo)).not.toContain("Escuta no CAPS II");
  });

  it("Salvar apaga o rascunho", async () => {
    await abrirEditar("Escuta no CAPS");
    await escrever(campoDoTitulo(), "Escuta no CAPS II");
    await esc();
    await abrirEditar("Escuta no CAPS");
    await clicar(botao("Salvar", janela()!));
    await esperar();
    expect(loja.atual()!.obras.map((o) => o.obra.titulo)).toContain("Escuta no CAPS II");
    await abrirEditar("Escuta no CAPS II");
    expect(campoDoTitulo().value).toBe("Escuta no CAPS II");
    limparOsAvisos();
    await esc();
    expect(aviso()).not.toContain("Obra não salva");
  });
  it("a obra achada pela busca do DOI volta com a faixa “de onde vieram os dados” (R8b, pendência 43b)", async () => {
    await abrirNova();
    await escrever(janela()!.querySelector<HTMLInputElement>("#busca-de-obra")!, "10.1234/livro.2019.7");
    await clicar(botao("Buscar", janela()!));
    await esperar();
    expect(campoDoTitulo().value).toBe("Um livro do DOI");
    const faixa = janela()!.querySelector(".fr-aviso")?.textContent ?? "";
    expect(faixa).toContain("Confira cada campo");
    await escrever(campoDoTitulo(), "Um livro do DOI, corrigido");
    await esc();
    expect(aviso()).toContain("Obra não salva");
    await clicar(botao("Continuar", document.querySelector('[role="status"]')!));
    await esperar();
    expect(campoDoTitulo().value).toBe("Um livro do DOI, corrigido");
    expect(janela()!.querySelector(".fr-aviso")?.textContent).toBe(faixa);
  });

  it("o rascunho começado num trabalho não aparece na Biblioteca (R8b: a chave diz de onde ele é)", async () => {
    const doTrabalho = chaveDoRascunho(lugarDoTrabalho("2026-12-01T10:00:00.000Z", "Relato.apud"));
    guardarORascunho(doTrabalho, { formulario: { ...formularioComSobrenome("Lima"), texto: { ...formularioComSobrenome("Lima").texto, titulo: "Do trabalho" } } });
    await abrirNova();
    expect(campoDoTitulo().value).toBe("");
    await escrever(campoDoTitulo(), "Da Biblioteca");
    await esc();
    // Cada um no seu lugar.
    expect(rascunhoDaObra(doTrabalho)?.formulario.texto.titulo).toBe("Do trabalho");
    await abrirNova();
    expect(campoDoTitulo().value).toBe("Da Biblioteca");
  });
});
