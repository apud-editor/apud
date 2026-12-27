// @vitest-environment jsdom
// O pop-up "Anotar lendo" na tela (R15e), falando com uma janela principal de verdade (quem-atende.ts) por um canal de teste.

import { act } from "react";
import type { Editor } from "@tiptap/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import { arquivoDaPagina, escreverPagina } from "../arquivo";
import { dizem } from "../editor/para-testes";
import { criarLojaDasAnotacoes } from "../guardada";
import { exemploDeProva } from "../tela/exemplo-de-prova";
import { montagem } from "../../pecas/montar-no-teste";
import { canalDeTeste } from "./canal";
import { responder, type Abertura, type Perguntas } from "./conversa";
import type { JanelaDoPopUp } from "./janela";
import { VOLTA } from "../../marca/MarcaDoPopUp";
import { TITULO_PROVISORIO } from "../tela/lista";
import { ABRE_MS, DESCARTADA_MS, DESFAZER_ESPERA_MS, ENCOLHE_MS, PAGINA_NOVA, PopUp, SALVO_MS, TROCOU_AGORA_MS } from "./PopUp";
import { tempoDoCartao, type Cena, type Modo } from "./movimentos";
import { criarQuemAtende } from "./quem-atende";

const m = montagem();
const e = exemploDeProva();
const obra = (nome: string) => ({ tipo: "obra" as const, obra: e.obra(nome) });
const artigo = { arquivo: e.trabalhos.artigo.arquivo, criadoEm: e.trabalhos.artigo.trabalho.criadoEm, nome: e.trabalhos.artigo.trabalho.nome };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "Date"] });
  localStorage.clear();
  document.documentElement.dataset.movimento = "reduzido";
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  document.elementFromPoint ??= () => null;
});
afterEach(() => {
  vi.useRealTimers();
  delete document.documentElement.dataset.movimento;
});

const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** A janela principal, com a loja e um disco que pode falhar, e o pop-up. */
async function cena(abertura: Partial<Abertura> | null = {}, { calada = false, prazo = 1000 } = {}) {
  const disco = new Map(e.paginas.map((p) => [arquivoDaPagina(p.codigo), escreverPagina(p)]));
  const recusa = { motivo: null as string | null };
  const loja = criarLojaDasAnotacoes({
    ler: async () => [...disco].map(([arquivo, conteudo]) => ({ arquivo, conteudo })),
    gravar: async ({ gravar, tirar }) => {
      if (recusa.motivo) throw new Error(recusa.motivo);
      for (const g of gravar) disco.set(g.arquivo, g.conteudo);
      for (const a of tirar) disco.delete(a);
    },
    mandarParaALixeira: async () => {},
  });
  await loja.carregar();
  const linhas = Object.values(e.trabalhos).map((t, i) => ({ arquivo: t.arquivo, modificado: 100 - i, trabalho: resumoDoTrabalho(t.trabalho) }));
  let vez: Abertura | null = abertura && { alvo: obra("ieu"), abrirAoSalvar: false, ...abertura };
  const aoAbrirAPagina = vi.fn();
  const canais = canalDeTeste();
  const quem = criarQuemAtende({
    loja,
    biblioteca: { carregar: async () => ({}) as never, atual: () => e.biblioteca },
    lerTrabalhos: async () => linhas,
    pegarAAbertura: () => {
      const era = vez;
      vez = null;
      return era;
    },
    aoAbrirAPagina,
    aoChegar: () => {},
  });
  const ouvidas: (keyof Perguntas)[] = [];
  /** Os pedidos que esperam uma ordem para serem atendidos. */
  const segurar = { nomes: [] as (keyof Perguntas)[], soltar: [] as (() => void)[] };
  const espiado = Object.fromEntries(Object.entries(quem).map(([n, f]) => [n, (d: never) => (ouvidas.push(n as keyof Perguntas), calada ? new Promise(() => {}) : segurar.nomes.includes(n as keyof Perguntas) ? new Promise<void>((r) => segurar.soltar.push(r)).then(() => (f as (d: never) => unknown)(d)) : (f as (d: never) => unknown)(d))])) as unknown as typeof quem;
  responder(canais.principal, espiado);
  const copiado = { texto: "" };
  const posta = { direita: true, baixo: true, ancora: [360, 640], livre: null, cabe: null } as const;
  const janela: JanelaDoPopUp = { arrumar: async () => posta, arrastar: async () => null, posta: () => posta, fechar: () => {}, mostrarOPrograma: () => {}, copiado: vi.fn(async () => copiado.texto) };
  const montar = async () => {
    await m.desenhar(<PopUp canal={canais["pop-up"]} janela={janela} prazo={prazo} />);
    await passar(calada ? 3000 : 0);
  };
  await montar();
  const achar = <T extends HTMLElement>(s: string) => m.div.querySelector<T>(s) ?? document.querySelector<T>(s);
  const botao = (nome: string | RegExp) =>
    Array.from(document.querySelectorAll<HTMLElement>("button, [role^='menuitem'], [role='checkbox'], [role='radio']")).find((b) => {
      const n = (b.getAttribute("aria-label") ?? b.textContent ?? "").trim();
      return typeof nome === "string" ? n === nome : nome.test(n);
    })!;
  const editor = (rotulo = "Trecho ou anotação") => (achar(`[role="textbox"][aria-label="${rotulo}"]`) as unknown as { editor: Editor }).editor;
  const clicar = async (nome: string | RegExp) => {
    await m.clicar(botao(nome));
    await passar(0);
  };
  const tecla = async (key: string, mais: KeyboardEventInit = {}) => {
    await act(async () => void (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...mais })));
    await passar(0);
  };
  const colar = async (texto: string) => {
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    Object.assign(ev, { clipboardData: { getData: (t: string) => (t === "text/plain" ? texto : ""), files: [], items: [] } });
    await act(async () => void (document.activeElement ?? m.div).dispatchEvent(ev));
    await passar(0);
  };
  const escrever = async (rotulo: string, texto: string) => {
    await act(async () => void editor(rotulo).commands.insertContentAt(editor(rotulo).state.doc.content.size - 1, texto));
    await passar(0);
  };
  const mouse = async (tipo: "pointermove" | "pointerleave" | "pointerenter", x = 10) => {
    const raiz = m.div.querySelector(".al-raiz")!;
    await act(async () => void raiz.dispatchEvent(new MouseEvent(tipo, { bubbles: tipo === "pointermove", screenX: x, screenY: 10 })));
  };
  const dizFora = () => achar(".al-pastilha")?.textContent;
  const pagina = () => achar<HTMLInputElement>(".al-pagina input");
  const soltar = async () => {
    segurar.nomes = [];
    await act(async () => segurar.soltar.splice(0).forEach((f) => f()));
    await passar(0);
  };
  return { loja, disco, recusa, ouvidas, segurar, soltar, aoAbrirAPagina, canais, copiado, janela, montar, achar, botao, editor, clicar, tecla, colar, escrever, mouse, dizFora, pagina, chamar: (a: Partial<Abertura>) => ((vez = { alvo: obra("ieu"), abrirAoSalvar: false, ...a }), act(async () => canais.principal.mandar({ tipo: "chamada" }))) };
}
const ultima = (c: Awaited<ReturnType<typeof cena>>, pagina: string) => dizem(c.loja, pagina)!.at(-1);

describe("os quatro estados", () => {
  it("solto depressa, com o mouse já fora dele, o cartão encolhe como sempre", async () => {
    const c = await cena();
    let acabar = () => {};
    c.janela.arrastar = (fase) => (fase === "soltou" ? new Promise((r) => (acabar = () => r(null))) : Promise.resolve(null));
    const ponteiro = (tipo: string, x: number, onde: EventTarget = window) => act(async () => void onde.dispatchEvent(new MouseEvent(tipo, { bubbles: true, button: 0, screenX: x, screenY: 10 })));
    const arrastarESair = async (volta: boolean) => {
      await c.mouse("pointermove");
      await ponteiro("pointerdown", 10, c.achar(".al-alto")!);
      await ponteiro("pointermove", 60);
      await ponteiro("pointerup", 60);
      // O programa ainda está pondo a janela no lugar quando o mouse sai.
      await c.mouse("pointerleave");
      if (volta) await c.mouse("pointerenter");
      await act(async () => acabar());
      await passar(ENCOLHE_MS + 10);
    };
    await arrastarESair(true);
    expect(c.achar(".al-cartao")).toBeTruthy();
    await arrastarESair(false);
    expect(c.achar(".al-cartao")).toBeNull();
    expect(c.achar(".al-pastilha")).toBeTruthy();
  });
  it("abre já aberto, com o cursor no campo, e fica até o mouse entrar uma vez; depois encolhe 400 ms depois de ele sair", async () => {
    const c = await cena();
    expect(c.achar(".al-nome")!.textContent).toBe("IEU(2024)");
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Trecho ou anotação");
    await passar(60_000);
    expect(c.dizFora()).toBeUndefined();
    await c.mouse("pointermove");
    await c.mouse("pointerleave");
    await passar(ENCOLHE_MS - 10);
    expect(c.dizFora()).toBeUndefined();
    await passar(10);
    expect(c.dizFora()).toBe("IEU");
  });
  it("com o mouse em cima, abre depois de 120 ms; só de passar, não", async () => {
    const c = await cena();
    await c.tecla("Escape");
    await c.mouse("pointermove", 10);
    await c.mouse("pointermove", 20);
    await passar(ABRE_MS - 20);
    await c.mouse("pointerleave");
    await passar(500);
    expect(c.dizFora()).toBe("IEU");
    await c.mouse("pointermove", 10);
    await passar(ABRE_MS);
    expect(c.dizFora()).toBeUndefined();
    // Abrir com o mouse não leva o cursor para o campo.
    expect(document.activeElement!.getAttribute("aria-label")).not.toBe("Trecho ou anotação");
  });
  it("com algo escrito, não encolhe sozinho; recolhido, avisa que não foi salva; Esc não perde nada", async () => {
    const c = await cena();
    await c.escrever("Trecho ou anotação", "Uma ideia");
    await c.mouse("pointermove");
    await c.mouse("pointerleave");
    await passar(5000);
    expect(c.dizFora()).toBeUndefined();
    await c.tecla("Escape");
    expect(c.dizFora()).toBe("IEU· não salva");
    expect(c.botao("Anotar: IEU, não salva")).toBe(document.activeElement);
    await c.clicar("Anotar: IEU, não salva");
    expect(c.editor().getText()).toBe("Uma ideia");
  });
  it("Ctrl+N e Ctrl+B são o negrito no cartão (R24)", async () => {
    const c = await cena();
    for (const t of ["n", "b"]) {
      await c.tecla(t, { ctrlKey: true });
      expect(c.editor().isActive("negrito"), t).toBe(true);
      await c.tecla(t, { ctrlKey: true });
      expect(c.editor().isActive("negrito"), t).toBe(false);
    }
  });
  it("sem uma obra, pergunta de que obra, e a primeira anotação abre a página dela", async () => {
    const c = await cena({ alvo: null, abrirAoSalvar: true });
    expect(c.achar(".al-nome")!.textContent).toBe("De que obra?");
    expect(document.activeElement!.tagName).toBe("INPUT");
    await c.clicar(/^Castro/);
    await c.colar("Um trecho");
    await c.tecla("Enter", { ctrlKey: true });
    expect(c.aoAbrirAPagina).toHaveBeenCalledTimes(1);
    expect(c.dizFora()).toMatch(/^Salvo/);
  });
  it("troca de obra levando o que está escrito; sem resultado, diz", async () => {
    const c = await cena();
    await c.escrever("Trecho ou anotação", "Levar comigo");
    await c.clicar("IEU. Trocar de obra");
    const busca = document.activeElement as HTMLInputElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(busca, "zzz");
      busca.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(m.div.textContent).toContain("Nenhuma obra ou trabalho com essa busca");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(busca, "");
      busca.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await c.clicar(/^Castro/);
    expect(c.editor().getText()).toBe("Levar comigo");
    await c.tecla("Enter", { ctrlKey: true });
    expect(JSON.stringify([...c.loja.atual()!.values()].find((p) => p.dono.tipo === "obra" && p.dono.obra.nome.autores === "Castro")!.blocos)).toContain("Levar comigo");
  });
  it("escolhido um trabalho no alto, o “Também em” some e o que se escreve é só dele", async () => {
    const c = await cena({ alvo: { tipo: "trabalho", trabalho: artigo } });
    await c.escrever("Trecho ou anotação", "Só daqui");
    expect(c.achar(".al-tambem")).toBeNull();
    await c.clicar("Salvar");
    expect(ultima(c, "p-artigo")).toBe("Só daqui");
  });
});

describe("colar, conferir a página e salvar", () => {
  it("o que se cola é citação, remendada, com a página da última e o número selecionado; Enter vai para o comentário; Ctrl+Enter salva nas duas", async () => {
    const c = await cena();
    await c.colar("As cida-\ndes se\nmovem");
    expect(c.editor().getText()).toBe("As cidades se movem");
    const p = c.pagina()!;
    expect([p.value, document.activeElement === p, p.selectionStart, p.selectionEnd]).toEqual(["31", true, 0, 2]);
    await c.tecla("Enter");
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Comentário");
    await c.escrever("Comentário", "Bom");
    await c.tecla("Enter", { ctrlKey: true });
    expect(ultima(c, "p-ieu")).toBe("“As cidades se movem” (Bom)");
    expect(ultima(c, "p-artigo")).toBe("→ “As cidades se movem” (Bom)");
    expect(c.dizFora()).toBe("Salvo, p. 31Desfazer");
    expect(m.div.querySelector("[role=status]")!.textContent).toBe("Salvo, p. 31");
    await passar(SALVO_MS);
    expect(c.dizFora()).toBe("IEU");
  });
  it("o botão “Colar” só lê o que foi copiado no clique", async () => {
    const c = await cena();
    c.copiado.texto = "Do PDF";
    expect(c.janela.copiado).not.toHaveBeenCalled();
    await c.clicar("Colar");
    expect(c.editor().getText()).toBe("Do PDF");
    expect(document.activeElement).toBe(c.pagina());
  });
  it("o que se digita é texto, sem página; um clique troca", async () => {
    const c = await cena();
    await c.escrever("Trecho ou anotação", "Minha ideia");
    expect(c.pagina()).toBeNull();
    await c.clicar("Citação");
    expect(c.pagina()!.value).toBe("31");
    await c.clicar("Texto");
    expect(c.pagina()).toBeNull();
    await c.clicar("Salvar");
    expect(ultima(c, "p-ieu")).toBe("Minha ideia");
    expect(c.dizFora()).toBe("SalvoDesfazer");
  });
  it("desmarcado uma vez, continua desmarcado nos próximos trechos daquela obra", async () => {
    const c = await cena({ trabalho: artigo });
    const antes = dizem(c.loja, "p-artigo");
    for (const t of ["Um", "Dois"]) {
      await c.colar(t);
      const caixa = c.botao("Também em Praças de passagem");
      expect(caixa.getAttribute("aria-checked") ?? String((caixa as HTMLInputElement).checked)).toBe(String(t === "Um"));
      if (t === "Um") await c.clicar("Também em Praças de passagem");
      await c.clicar("Salvar");
      await c.clicar(/Anotar de novo$/);
    }
    expect(dizem(c.loja, "p-ieu")!.slice(-2)).toEqual(["“Um”", "“Dois”"]);
    expect(dizem(c.loja, "p-artigo")).toEqual(antes);
  });
  it("quem anota rápido não espera: passar o mouse no “Salvo” já abre", async () => {
    const c = await cena();
    await c.colar("Um");
    await c.clicar("Salvar");
    await c.mouse("pointermove", 10);
    await c.mouse("pointermove", 30);
    await passar(ABRE_MS);
    expect(c.dizFora()).toBeUndefined();
    expect(c.editor().getText()).toBe("");
  });
});

describe("voltar atrás e falhar", () => {
  it("“Desfazer” tira das duas páginas e volta ao que estava escrito; um clique duplo em “Salvar” não chega nele", async () => {
    const c = await cena();
    const antes = JSON.stringify([...c.loja.atual()!.values()]);
    await c.colar("Um trecho");
    await c.clicar("Salvar");
    await passar(DESFAZER_ESPERA_MS - 50);
    await c.clicar("Desfazer");
    expect(ultima(c, "p-ieu")).toBe("“Um trecho”");
    await passar(50);
    await c.clicar("Desfazer");
    expect(JSON.stringify([...c.loja.atual()!.values()])).toBe(antes);
    expect([c.editor().getText(), c.pagina()!.value]).toEqual(["Um trecho", "31"]);
    await c.clicar("Salvar");
    expect(ultima(c, "p-artigo")).toBe("→ “Um trecho”");
  });
  it("“Desfazer” a primeira de uma página nova volta à página nova, com o que estava escrito; salva de novo, nasce outra", async () => {
    const c = await cena({ alvo: { tipo: "nova" } });
    const antes = c.loja.atual()!.size;
    await c.colar("Um trecho");
    await c.clicar("Salvar");
    expect(c.loja.atual()!.size).toBe(antes + 1);
    await passar(DESFAZER_ESPERA_MS);
    await c.clicar("Desfazer");
    expect([c.loja.atual()!.size, c.achar(".al-nome")!.textContent, c.editor().getText()]).toEqual([antes, PAGINA_NOVA.nome, "Um trecho"]);
    await c.clicar("Salvar");
    expect(c.loja.atual()!.size).toBe(antes + 1);
    expect(localStorage.getItem("apud:anotar-lendo:rascunhos")).toBe("[]");
  });
  it("aberto no meio do “Desfazer” de uma página nova, também volta com o que estava escrito", async () => {
    const c = await cena({ alvo: { tipo: "nova" } });
    await c.colar("Um trecho");
    await c.clicar("Salvar");
    await passar(DESFAZER_ESPERA_MS);
    c.segurar.nomes = ["desfazer"];
    await c.clicar("Desfazer");
    await c.clicar(/Anotar de novo$/);
    await c.soltar();
    expect([c.achar(".al-nome")!.textContent, c.editor().getText()]).toEqual([PAGINA_NOVA.nome, "Um trecho"]);
  });
  it("quem foi a outra obra no meio do “Desfazer” não leva a anotação para lá: ela espera onde estava", async () => {
    const c = await cena();
    await c.colar("Da IEU");
    await c.clicar("Salvar");
    await passar(DESFAZER_ESPERA_MS);
    c.segurar.nomes = ["desfazer"];
    await c.clicar("Desfazer");
    await c.clicar(/Anotar de novo$/);
    await c.clicar("IEU. Trocar de obra");
    await c.clicar(/^Castro/);
    await c.soltar();
    expect([c.achar(".al-nome")!.textContent, c.editor().getText()]).toEqual([expect.stringMatching(/^Castro/), ""]);
    await c.clicar(/^Castro.*Trocar de obra$/);
    await c.clicar(/^IEU \(2024\)/);
    expect(c.editor().getText()).toBe("Da IEU");
  });
  /** Salva "Um", manda desfazer e segura a resposta. */
  const desfazendo = async (abertura: Partial<Abertura> = {}, mais = {}) => {
    const c = await cena(abertura, mais);
    await c.colar("Um");
    await c.clicar("Salvar");
    await passar(DESFAZER_ESPERA_MS);
    c.segurar.nomes = ["desfazer"];
    await c.clicar("Desfazer");
    return c;
  };
  const guardados = () => JSON.parse(localStorage.getItem("apud:anotar-lendo:rascunhos")!).map((r: { texto: { texto: string }[] }) => r.texto.map((t) => t.texto).join(""));
  it.each(["Salvar", "Descartar"])("com outra no “%s” antes da resposta, a desfeita não some: fica como “não salva”", async (botao) => {
    const c = await desfazendo();
    await c.clicar(/Anotar de novo$/);
    await c.escrever("Trecho ou anotação", "Dois");
    await c.clicar(botao);
    await c.soltar();
    expect(guardados()).toEqual(["Um"]);
    await passar(DESCARTADA_MS + SALVO_MS);
    expect(c.dizFora()).toBe("IEU· não salva");
    await c.clicar("Anotar: IEU, não salva");
    expect(c.editor().getText()).toBe("Um");
  });
  it("fechado antes da resposta do “Desfazer”, o texto está guardado", async () => {
    await desfazendo();
    expect(guardados()).toEqual(["Um"]);
  });
  it("fechado antes de o “Desfazer” ser atendido, a que continua na página não volta como outra", async () => {
    const c = await desfazendo();
    c.segurar.nomes = [];
    m.desmontar();
    await c.montar();
    expect([guardados(), c.editor().getText(), dizem(c.loja, "p-ieu")!.filter((t) => t === "“Um”")]).toEqual([[], "", ["“Um”"]]);
  });
  it("quem foi a outra obra e voltou, antes da resposta do “Desfazer”, vê o texto voltar", async () => {
    const c = await desfazendo();
    await c.clicar(/Anotar de novo$/);
    await c.clicar("IEU. Trocar de obra");
    await c.clicar(/^Castro/);
    await c.clicar(/^Castro.*Trocar de obra$/);
    await c.clicar(/^IEU \(2024\)/);
    await c.tecla("Escape");
    await c.soltar();
    expect(c.editor().getText()).toBe("Um");
  });
  it("a que ia para a página que saiu com o “Desfazer” volta numa página nova, e salva", async () => {
    const c = await desfazendo({ alvo: { tipo: "nova" } });
    const antes = c.loja.atual()!.size;
    await c.clicar(/Anotar de novo$/);
    await c.escrever("Trecho ou anotação", "Dois");
    c.segurar.nomes = ["desfazer", "salvar"];
    await c.clicar("Salvar");
    await c.soltar();
    const alvos = JSON.parse(localStorage.getItem("apud:anotar-lendo:rascunhos")!).map((r: { alvo: unknown }) => r.alvo);
    expect([guardados().sort(), alvos]).toEqual([["Dois", "Um"], [{ tipo: "nova" }, { tipo: "nova" }]]);
    await c.clicar("Salvar");
    expect([c.loja.atual()!.size, guardados()]).toEqual([antes, ["Um"]]);
  });
  it("dois cliques em “Desfazer” desfazem uma vez, e volta um texto só", async () => {
    const c = await desfazendo();
    await c.clicar("Desfazer");
    await c.soltar();
    expect([c.ouvidas.filter((n) => n === "desfazer").length, guardados()]).toEqual([1, ["Um"]]);
  });
  it("a resposta do “Desfazer” que chega depois do prazo ainda traz o texto de volta", async () => {
    const c = await desfazendo();
    await passar(1000);
    expect(c.achar(".al-erro")!.textContent).toBe("Não consegui desfazer: a anotação continua na página.");
    await c.soltar();
    expect([c.editor().getText(), c.achar(".al-erro"), guardados()]).toEqual(["Um", null, ["Um"]]);
  });
  it("o que se escreveu na página que saiu com o “Desfazer” passa para a página nova", async () => {
    const c = await desfazendo({ alvo: { tipo: "nova" } });
    await c.clicar(/Anotar de novo$/);
    await c.escrever("Trecho ou anotação", "Dois");
    await c.tecla("Escape");
    await c.soltar();
    const alvos = JSON.parse(localStorage.getItem("apud:anotar-lendo:rascunhos")!).map((r: { alvo: unknown }) => r.alvo);
    expect([guardados().sort(), alvos]).toEqual([["Dois", "Um"], [{ tipo: "nova" }, { tipo: "nova" }]]);
  });
  it("a página que foi ligada a uma obra no meio do “Desfazer” não perde o texto", async () => {
    const c = await cena({ alvo: { tipo: "nova" } });
    await c.colar("Zero");
    await c.clicar("Salvar");
    await passar(SALVO_MS);
    await c.clicar(/^Anotar: /);
    await c.colar("Um");
    await c.clicar("Salvar");
    await passar(DESFAZER_ESPERA_MS);
    const nova = [...c.loja.atual()!.values()].find((p) => JSON.stringify(p.blocos).includes("Zero"))!;
    await act(async () => void c.loja.mudar((a) => ({ anotacoes: new Map(a).set(nova.codigo, { ...nova, dono: obra("teles") as never }), valor: null })));
    c.segurar.nomes = ["desfazer"];
    await c.clicar("Desfazer");
    await c.clicar(/Anotar de novo$/);
    await c.soltar();
    expect(c.editor().getText()).toBe("Um");
  });
  it("“Desfazer” a segunda de uma página nova continua na página que nasceu", async () => {
    const c = await cena({ alvo: { tipo: "nova" } });
    const antes = c.loja.atual()!.size;
    await c.colar("Um");
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await c.clicar(/Anotar de novo$/);
    await c.escrever("Trecho ou anotação", "Dois");
    await c.clicar("Salvar");
    await c.soltar();
    await passar(DESFAZER_ESPERA_MS);
    await c.clicar("Desfazer");
    expect(c.editor().getText()).toBe("Dois");
    await c.clicar("Salvar");
    expect(c.loja.atual()!.size).toBe(antes + 1);
    const nova = [...c.loja.atual()!.values()].find((p) => JSON.stringify(p.blocos).includes("Dois"))!;
    expect(dizem(c.loja, nova.codigo)).toEqual(["“Um”", "Dois"]);
  });
  it("com o movimento ligado, “Desfazer” só aceita depois do pouso da abelha", async () => {
    document.documentElement.dataset.movimento = "normal";
    const c = await cena();
    await c.colar("Um");
    await c.clicar("Salvar");
    await passar(VOLTA.palavras - 10);
    await c.clicar("Desfazer");
    expect(ultima(c, "p-ieu")).toBe("“Um”");
    await passar(60);
    await c.clicar("Desfazer");
    expect(ultima(c, "p-ieu")).not.toBe("“Um”");
  });
  it("“Descartar” tem volta por 5 segundos", async () => {
    const c = await cena();
    await c.colar("Um trecho");
    await c.clicar("Descartar");
    expect(c.dizFora()).toBe("DescartadaDesfazer");
    await c.clicar("Desfazer");
    expect(c.editor().getText()).toBe("Um trecho");
    await c.clicar("Descartar");
    await passar(DESCARTADA_MS);
    expect(c.dizFora()).toBe("IEU");
  });
  it("se a gravação falha, o texto continua ali com o motivo, e salvar de novo não põe outra igual", async () => {
    const c = await cena();
    await c.colar("Um trecho");
    c.recusa.motivo = "o disco está cheio";
    await c.clicar("Salvar");
    expect(c.achar(".al-erro")!.textContent).toBe("Não foi salva: o disco está cheio.");
    expect(c.editor().getText()).toBe("Um trecho");
    await c.clicar("Salvar");
    c.recusa.motivo = null;
    await c.clicar("Salvar");
    expect(c.dizFora()).toBe("Salvo, p. 31Desfazer");
    expect(dizem(c.loja, "p-ieu")!.filter((t) => t === "“Um trecho”")).toHaveLength(1);
  });
  it("se a janela principal não responde, o texto fica, com o motivo", async () => {
    const c = await cena(null, { calada: true });
    expect(c.achar(".al-raiz")).not.toBeNull();
    expect(m.div.textContent).toContain("o programa não respondeu");
  });
  it("fechado com algo escrito, volta como estava; o que já foi guardado não volta", async () => {
    const c = await cena();
    await c.colar("Não salvo");
    m.desmontar();
    await c.montar();
    expect([c.achar(".al-nome")!.textContent, c.editor().getText()]).toEqual(["IEU(2024)", "Não salvo"]);
    // A resposta de um "Salvar" que se perdeu: ao abrir, a janela principal diz que já guardou.
    await c.clicar("Salvar");
    const guardado = c.loja.atual()!.get("p-ieu")!.blocos.at(-1)!.codigo;
    m.desmontar();
    localStorage.setItem("apud:anotar-lendo:rascunhos", JSON.stringify([{ codigo: guardado, alvo: obra("ieu"), tipo: "citacao", texto: [{ texto: "Não salvo" }], comentario: [], pagina: "31", mandado: { codigo: guardado, alvo: obra("ieu"), tipo: "citacao", texto: [{ texto: "Não salvo" }], localizador: { tipo: "pagina", valor: "31" }, tambemEm: null }, mexido: false }]));
    await c.montar();
    expect(c.editor().getText()).toBe("");
  });
  it("abrir de outra obra troca a obra e guarda o que estava escrito na de antes", async () => {
    const c = await cena();
    await c.escrever("Trecho ou anotação", "Da IEU");
    await c.chamar({ alvo: obra("castro") });
    await passar(0);
    expect([c.achar(".al-nome")!.textContent, c.editor().getText()]).toEqual([expect.stringMatching(/^Castro/), ""]);
    await c.chamar({ alvo: obra("ieu") });
    await passar(0);
    expect(c.editor().getText()).toBe("Da IEU");
  });
  it("em outra obra, o Ctrl+Z não traz o texto da obra de antes; na mesma, ele continua valendo (R17e)", async () => {
    const c = await cena();
    await c.escrever("Trecho ou anotação", "Da IEU");
    await c.chamar({ alvo: obra("castro") });
    await passar(0);
    const antes = c.editor();
    await act(async () => void c.editor().commands.undo());
    expect(c.editor().getText()).toBe("");
    await c.escrever("Trecho ou anotação", "Da Castro");
    await act(async () => void c.editor().commands.undo());
    expect(c.editor().getText()).toBe("");
    await act(async () => void c.editor().commands.redo());
    expect(c.editor().getText()).toBe("Da Castro");
    expect(c.editor()).toBe(antes);
    await c.chamar({ alvo: obra("ieu") });
    await passar(0);
    expect(c.editor().getText()).toBe("Da IEU");
  });
});

describe("“Salvar” responde no clique, e a gravação continua atrás (R15h)", () => {
  const leitor = () => m.div.querySelector("[role=status]")!.textContent;
  it("recolhe já; “Salvo” e “Desfazer” só quando está no disco; o rascunho fica até lá", async () => {
    const c = await cena({}, { prazo: 60_000 });
    await c.colar("Um trecho");
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    expect([c.dizFora(), leitor()]).toEqual(["Salvando…", "Salvando…"]);
    expect(c.botao("Desfazer")).toBeUndefined();
    expect(localStorage.getItem("apud:anotar-lendo:rascunhos")).toContain("Um trecho");
    expect(ultima(c, "p-ieu")).not.toBe("“Um trecho”");
    await passar(SALVO_MS * 2);
    expect(c.dizFora()).toBe("Salvando…");
    await c.soltar();
    expect([c.dizFora(), leitor()]).toEqual(["Salvo, p. 31Desfazer", "Salvo, p. 31"]);
    expect(localStorage.getItem("apud:anotar-lendo:rascunhos")).toBe("[]");
    expect(ultima(c, "p-ieu")).toBe("“Um trecho”");
    await passar(SALVO_MS);
    expect(c.dizFora()).toBe("IEU");
  });
  it("com o movimento, as palavras esperam o pouso; “Desfazer” não se aperta antes de “Salvo”", async () => {
    document.documentElement.dataset.movimento = "normal";
    const c = await cena({}, { prazo: 60_000 });
    await c.colar("Um");
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    // O lugar das palavras já está guardado, escondido (anotar-lendo.css), e o leitor de tela ainda não ouve nada.
    expect([c.achar(".al-pastilha")!.dataset.aviso, leitor()]).toEqual(["salvando", ""]);
    await c.clicar("Desfazer");
    await passar(VOLTA.palavras);
    expect([c.dizFora(), leitor()]).toEqual(["Salvando…", "Salvando…"]);
    await c.soltar();
    expect(c.dizFora()).toBe("Salvo, p. 31Desfazer");
    // Apareceu agora, talvez embaixo do mouse.
    await c.clicar("Desfazer");
    expect(ultima(c, "p-ieu")).toBe("“Um”");
    await passar(TROCOU_AGORA_MS);
    await c.clicar("Desfazer");
    expect(ultima(c, "p-ieu")).not.toBe("“Um”");
  });
  it("dois cliques em “Salvar” salvam uma vez", async () => {
    const c = await cena();
    await c.colar("Um trecho");
    c.segurar.nomes = ["salvar"];
    const salvar = c.botao("Salvar");
    await act(async () => (salvar.click(), salvar.click()));
    await c.soltar();
    expect(c.ouvidas.filter((n) => n === "salvar")).toHaveLength(1);
  });
  it("falhou: abre de novo com tudo e o motivo", async () => {
    const c = await cena();
    await c.colar("Um trecho");
    await c.escrever("Comentário", "Bom");
    c.recusa.motivo = "o disco está cheio";
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    expect(c.dizFora()).toBe("Salvando…");
    await c.soltar();
    expect([c.editor().getText(), c.editor("Comentário").getText(), c.pagina()!.value]).toEqual(["Um trecho", "Bom", "31"]);
    expect(c.achar(".al-erro")!.textContent).toBe("Não foi salva: o disco está cheio.");
  });
  it("salva de novo depois de falhar, a abelha voa outra vez, e as palavras esperam o novo pouso", async () => {
    document.documentElement.dataset.movimento = "normal";
    const c = await cena({}, { prazo: 60_000 });
    await c.colar("Um trecho");
    c.recusa.motivo = "o disco está cheio";
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await passar(VOLTA.palavras);
    expect(c.dizFora()).toBe("Salvando…");
    await c.soltar();
    c.recusa.motivo = null;
    await c.clicar("Salvar");
    expect([c.achar(".al-pastilha")!.querySelector(".al-nome__rotulo")!.hasAttribute("data-escondido"), leitor()]).toEqual([true, "Salvo, p. 31"]);
    await passar(VOLTA.palavras);
    expect(c.achar(".al-nome__rotulo")!.hasAttribute("data-escondido")).toBe(false);
  });
  it("anotar outra antes da resposta: as duas entram, na ordem", async () => {
    const c = await cena();
    await c.colar("Um");
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await c.clicar(/Anotar de novo$/);
    expect(c.editor().getText()).toBe("");
    await c.escrever("Trecho ou anotação", "Dois");
    await c.soltar();
    // A resposta da primeira não mexe no que se escreve.
    expect(c.editor().getText()).toBe("Dois");
    await c.clicar("Salvar");
    expect(dizem(c.loja, "p-ieu")!.slice(-2)).toEqual(["“Um”", "Dois"]);
    expect(localStorage.getItem("apud:anotar-lendo:rascunhos")).toBe("[]");
  });
  it("a de trás falhou enquanto se escreve outra: aparece como “não salva”, com o texto e o motivo, e nenhuma se perde", async () => {
    const c = await cena();
    await c.colar("Um");
    c.recusa.motivo = "o disco está cheio";
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await c.clicar(/Anotar de novo$/);
    await c.escrever("Trecho ou anotação", "Dois");
    await c.soltar();
    expect([c.editor().getText(), c.achar(".al-erro")!.textContent]).toEqual(["Dois", "A anterior não foi salva: o disco está cheio."]);
    // Fechado agora, as duas estão no computador.
    expect(JSON.parse(localStorage.getItem("apud:anotar-lendo:rascunhos")!)).toHaveLength(2);
    c.recusa.motivo = null;
    await c.clicar("Salvar");
    await passar(SALVO_MS);
    expect(c.dizFora()).toBe("IEU· não salva");
    await c.clicar("Anotar: IEU, não salva");
    expect([c.editor().getText(), c.achar(".al-erro")!.textContent]).toEqual(["Um", "Não foi salva: o disco está cheio."]);
    await c.clicar("Salvar");
    expect(dizem(c.loja, "p-ieu")!.filter((t) => ["“Um”", "Dois"].includes(t))).toHaveLength(2);
  });
  it("com o cartão novo ainda vazio, a que falhou volta quando ele se recolhe", async () => {
    const c = await cena();
    await c.colar("Um");
    c.recusa.motivo = "o disco está cheio";
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await c.clicar(/Anotar de novo$/);
    await c.soltar();
    expect([c.editor().getText(), c.achar(".al-erro")!.textContent]).toEqual(["", "A anterior não foi salva: o disco está cheio."]);
    await c.tecla("Escape");
    expect(c.dizFora()).toBe("IEU· não salva");
  });
  it("na lista, a que está indo não é “não salva”; a que falhou, é", async () => {
    const c = await cena();
    await c.colar("Um");
    c.recusa.motivo = "o disco está cheio";
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await c.clicar(/Anotar de novo$/);
    await c.clicar("IEU. Trocar de obra");
    expect(m.div.querySelector(".al-lista")!.textContent).not.toContain("não salva");
    await c.clicar(/^Castro/);
    await c.soltar();
    await c.clicar(/^Castro.*Trocar de obra$/);
    expect(m.div.querySelector(".al-lista")!.textContent).toMatch(/IEU \(2024\)não salva/);
    await c.clicar(/^IEU \(2024\)/);
    expect([c.editor().getText(), c.achar(".al-erro")!.textContent]).toEqual(["Um", "Não foi salva: o disco está cheio."]);
  });
  it("duas seguidas numa página nova, sem esperar: a página é uma só", async () => {
    const c = await cena({ alvo: { tipo: "nova" } });
    const antes = c.loja.atual()!.size;
    await c.colar("Um");
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await c.clicar(/Anotar de novo$/);
    await c.escrever("Trecho ou anotação", "Dois");
    await c.clicar("Salvar");
    await c.soltar();
    expect(c.loja.atual()!.size).toBe(antes + 1);
    const nova = [...c.loja.atual()!.values()].find((p) => JSON.stringify(p.blocos).includes("Dois"))!;
    expect(dizem(c.loja, nova.codigo)).toEqual(["“Um”", "Dois"]);
  });
  it("se a principal não responde, volta com o motivo; se a resposta chega depois, vale", async () => {
    const c = await cena();
    await c.colar("Um trecho");
    c.segurar.nomes = ["salvar"];
    await c.clicar("Salvar");
    await passar(1000);
    expect([c.editor().getText(), c.achar(".al-erro")!.textContent]).toEqual(["Um trecho", "Não foi salva: o programa não respondeu."]);
    await c.soltar();
    expect(c.dizFora()).toBe("Salvo, p. 31Desfazer");
    expect(localStorage.getItem("apud:anotar-lendo:rascunhos")).toBe("[]");
  });
});

describe("o desenho (R15i)", () => {
  const abelhaFora = () => m.div.querySelectorAll(".mk-volta__abelha[data-fora]").length;
  it("“Citação” e “Texto” ficam à vista no pé, com “Descartar” e “Salvar”, e o comentário continua ao trocar", async () => {
    const c = await cena();
    expect(c.achar("[role=radiogroup]")).toBeNull();
    await c.colar("Um trecho");
    const grupo = c.achar(".al-pe [role=radiogroup]")!;
    expect([grupo.getAttribute("aria-label"), ...Array.from(grupo.querySelectorAll("[role=radio]"), (x) => `${x.textContent} ${x.getAttribute("aria-checked")}`)]).toEqual(["Citação ou texto", "Citação true", "Texto false"]);
    await c.escrever("Comentário", "Bom");
    await c.clicar("Texto");
    // A linha da página some inteira; o que já se comentou, não.
    expect([c.pagina(), c.editor("Comentário").getText()]).toEqual([null, "Bom"]);
  });
  it("em “Texto”, apagar o comentário inteiro não tira o campo de quem escreve; ao sair dele, some", async () => {
    const c = await cena();
    await c.colar("Um trecho");
    await c.escrever("Comentário", "B");
    await c.clicar("Texto");
    act(() => c.editor("Comentário").view.dom.focus());
    await act(async () => void c.editor("Comentário").commands.clearContent(true));
    await passar(0);
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Comentário");
    act(() => c.botao("Salvar").focus());
    await passar(0);
    expect(c.achar('[aria-label="Comentário"]')).toBeNull();
  });
  it("a abelha só está fora com o cartão aberto e vazio", async () => {
    const c = await cena();
    expect(abelhaFora()).toBe(1);
    await c.colar("Um");
    expect(abelhaFora()).toBe(0);
    await c.clicar("IEU. Trocar de obra");
    expect(abelhaFora()).toBe(0);
    await c.tecla("Escape");
    await c.clicar("Descartar");
    expect(abelhaFora()).toBe(0);
    await c.clicar(/Anotar de novo$/);
    expect(abelhaFora()).toBe(1);
    await c.tecla("Escape");
    expect(abelhaFora()).toBe(0);
    expect(m.div.querySelectorAll(".mk-volta__abelha")).toHaveLength(1);
  });
  it("cada mudança tem o seu tempo", () => {
    const de = (modo: Modo, tipo: Cena["tipo"] = ""): Cena => ({ modo, tipo, nome: "IEU", desfazer: false, dobras: "" });
    const [pastilha, vazio, citacao, texto, obras] = [de("pastilha"), de("vazio"), de("escrito", "citacao"), de("escrito", "texto"), de("obras")];
    const tempos: [string, Cena, Cena, number][] = [
      ["abrir", pastilha, vazio, 280],
      ["fechar", vazio, pastilha, 230],
      ["colar", vazio, citacao, 300],
      ["digitar", vazio, texto, 300],
      ["para texto", citacao, texto, 240],
      ["para citação", texto, citacao, 240],
      ["a lista", citacao, obras, 300],
      ["fechar a lista", obras, citacao, 240],
      ["outra obra", obras, { ...citacao, nome: "Castro" }, 260],
      ["salvar", citacao, { ...de("voando"), nome: "" }, 260],
      ["salvo", { ...de("voando"), nome: "" }, { ...de("salva"), nome: "Salvo" }, 220],
      ["o nome volta", { ...de("salva"), nome: "Salvo" }, pastilha, 240],
      ["demorou", { ...de("voando"), nome: "" }, { ...de("demorou"), nome: "Salvando…" }, 200],
      ["falhou", { ...de("demorou"), nome: "Salvando…" }, citacao, 280],
      ["desfazer", { ...de("salva"), nome: "Salvo" }, citacao, 280],
      ["descartar", citacao, { ...de("descartada"), nome: "Descartada" }, 240],
    ];
    expect(tempos.map(([n, era, e]) => [n, tempoDoCartao(era, e)])).toEqual(tempos.map(([n, , , ms]) => [n, ms]));
  });
});

describe("a troca de conteúdo (R15h)", () => {
  it("escolhida uma obra, o nome dela aparece no clique, e o lugar do “Também em” já está guardado", async () => {
    const c = await cena();
    await c.colar("Levar comigo");
    await c.clicar("IEU. Trocar de obra");
    c.segurar.nomes = ["ficha"];
    await c.clicar(/^Castro/);
    expect(c.achar(".al-nome")!.textContent).toMatch(/^Castro\(\d+\)$/);
    expect(c.achar(".al-tambem")!.dataset.esperando).toBe("");
    expect(document.activeElement).toBe(c.pagina());
    await c.soltar();
    expect(c.achar(".al-tambem")!.dataset.esperando).toBeUndefined();
    expect(c.achar(".al-nome")!.textContent).toMatch(/^Castro\(\d+\)$/);
  });
  it("a página nova tem o mesmo nome dos dois lados", () => expect(PAGINA_NOVA.nome).toBe(TITULO_PROVISORIO));
  it("trocado por um clique do mouse, “Salvar” e “Descartar” esperam 0,3 s; pelo teclado, não", async () => {
    const c = await cena();
    const espera = () => "trocouAgora" in c.achar(".al-raiz")!.dataset;
    const mouse = () => act(async () => void c.achar(".al-corpo")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 })));
    await c.colar("Um trecho");
    expect(espera()).toBe(false);
    await mouse();
    await c.clicar("Texto");
    expect(espera()).toBe(true);
    await passar(TROCOU_AGORA_MS);
    expect(espera()).toBe(false);
    act(() => c.botao("Texto").focus());
    await c.tecla("ArrowLeft");
    expect([c.botao("Citação").getAttribute("aria-checked"), document.activeElement === c.botao("Citação"), espera()]).toEqual(["true", true, false]);
  });
  it("o que sai se apaga por cima do que entra, fora da vista do teclado e do leitor de tela", async () => {
    document.documentElement.dataset.movimento = "normal";
    const animar = vi.fn(() => ({ cancel() {} }) as Animation);
    Element.prototype.animate = animar;
    Element.prototype.getAnimations = () => [];
    try {
      const c = await cena();
      await c.colar("Um trecho");
      const saiu = Array.from(m.div.querySelectorAll<HTMLElement>(".al-saindo")).find((x) => x.textContent!.includes("Colar"))!;
      expect([saiu.textContent, saiu.getAttribute("aria-hidden"), saiu.querySelectorAll("[id]").length]).toEqual([expect.stringContaining("Colar"), "true", 0]);
      // A linha do alto não se troca: a colmeia e o nome são os mesmos, e só deslizam.
      expect(m.div.querySelectorAll(".al-alto")).toHaveLength(1);
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
      delete (Element.prototype as { getAnimations?: unknown }).getAnimations;
    }
  });
  it("solto onde a janela tem de andar, a cópia sai da tela antes de o recorte abrir de novo", async () => {
    const c = await cena();
    const caixas = () => document.querySelectorAll(".al-caixa").length;
    let quadro = 0;
    let saiu = 0;
    const contar = () => {
      quadro++;
      if (caixas() > 1) saiu = quadro + 1;
      conta = requestAnimationFrame(contar);
    };
    let conta = requestAnimationFrame(contar);
    const pedidos: [caixas: number, quadrosDepoisDaCopia: number][] = [];
    const nova = { ...(await c.janela.arrumar(null)), ancora: [360, 630] as const };
    c.janela.arrumar = async () => (pedidos.push([caixas(), quadro - saiu]), nova);
    c.janela.arrastar = async (fase) => (fase === "soltou" ? { ...nova, muda: true } : null);
    const ponteiro = (tipo: string, x: number, onde: EventTarget = window) => act(async () => void onde.dispatchEvent(new MouseEvent(tipo, { bubbles: true, button: 0, screenX: x, screenY: 10 })));
    await ponteiro("pointerdown", 10, c.achar(".al-alto")!);
    await ponteiro("pointermove", 60);
    await ponteiro("pointerup", 60);
    await act(async () => void (await vi.waitFor(() => expect(pedidos.length).toBeGreaterThan(1))));
    cancelAnimationFrame(conta);
    expect(pedidos.map(([n]) => n)).toEqual([2, 1]);
    expect(pedidos[1][1]).toBeGreaterThanOrEqual(1);
  });
});
