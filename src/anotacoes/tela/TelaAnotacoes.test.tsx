// @vitest-environment jsdom
// A aba Anotações inteira (R15c), com o editor e as lojas de verdade, gravando num disco de faz de conta.

import type { Editor } from "@tiptap/core";
import { act } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { resumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import { escreverArquivo, lerArquivo } from "../../arquivos/formato";
import { escreverBiblioteca } from "../../biblioteca/arquivo";
import { criarLojaDaBiblioteca } from "../../biblioteca/guardada";
import { LugarDosAvisos } from "../../pecas/Aviso";
import { montagem } from "../../pecas/montar-no-teste";
import { arquivoDaPagina, escreverPagina } from "../arquivo";
import { dizem, disco, paginaDe } from "../editor/para-testes";
import { criarLojaDasAnotacoes, type LojaDasAnotacoes } from "../guardada";
import { canalDeTeste } from "../lendo/canal";
import { abrirOCorreio, type AnotacaoMandada } from "../lendo/conversa";
import { atenderOPopUp } from "../lendo/principal";
import { exemploDeProva, type Exemplo } from "./exemplo-de-prova";
import { esquecerAUltimaPagina, TelaAnotacoes } from "./TelaAnotacoes";
import type { Fontes } from "./dados";

const m = montagem();
const medidas = { rolar: Element.prototype.scrollIntoView, caixas: Range.prototype.getClientRects, caixa: Range.prototype.getBoundingClientRect };
beforeAll(() => {
  // O jsdom não mede o texto.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
  return () => {
    Range.prototype.getClientRects = medidas.caixas;
    Range.prototype.getBoundingClientRect = medidas.caixa;
  };
});
beforeEach(() => esquecerAUltimaPagina());
afterEach(() => vi.restoreAllMocks());

interface Montada {
  e: Exemplo;
  loja: LojaDasAnotacoes;
  arquivos: Map<string, string>;
  fontes: Fontes;
  /** Os textos dos trabalhos, para "Adicionar a um trabalho". */
  guarda: { ler: (a: string) => Promise<string>; salvar: (a: string, t: string) => Promise<void> };
  desenhar: (props?: Partial<React.ComponentProps<typeof TelaAnotacoes>>) => Promise<void>;
}

async function montar({ comAnotacoes = true, arquivos: mais = {} as Record<string, string>, props = {} as Partial<React.ComponentProps<typeof TelaAnotacoes>> } = {}): Promise<Montada> {
  const e = exemploDeProva();
  const d = disco();
  if (comAnotacoes) for (const p of e.paginas) d.arquivos.set(arquivoDaPagina(p.codigo), escreverPagina(p));
  for (const [a, t] of Object.entries(mais)) d.arquivos.set(a, t);
  const loja = await d.abrir();
  let daBiblioteca = escreverBiblioteca(e.biblioteca);
  const biblioteca = criarLojaDaBiblioteca({ ler: async () => daBiblioteca, salvar: async (t) => void (daBiblioteca = t), guardarEstragada: async () => "copia" } as Parameters<typeof criarLojaDaBiblioteca>[0]);
  const textos = new Map(Object.values(e.trabalhos).map((t) => [t.arquivo, escreverArquivo(t.trabalho)]));
  const guarda = { ler: async (a: string) => textos.get(a)!, salvar: async (a: string, t: string) => void textos.set(a, t) };
  const lerTrabalhos = async (): Promise<LinhaDoPainel[]> => [...textos].map(([arquivo, t], i) => ({ arquivo, modificado: 100 - i, trabalho: resumoDoTrabalho((lerArquivo(t) as unknown as { trabalho: never }).trabalho ?? (lerArquivo(t) as never)) }));
  const fontes: Fontes = { loja, biblioteca, lerTrabalhos };
  const desenhar = async (outras = {}) => {
    await m.desenhar(
      <>
        <TelaAnotacoes fontes={fontes} aoAbrirTrabalho={() => {}} aoVerNaBiblioteca={() => {}} guarda={guarda as never} {...props} {...outras} />
        <LugarDosAvisos />
      </>,
    );
    await calma();
  };
  await desenhar();
  return { e, loja, arquivos: d.arquivos, fontes, guarda, desenhar };
}

const calma = () => act(async () => void (await new Promise((r) => setTimeout(r, 0))));
const quadro = () => act(async () => void (await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))));
const todos = <T extends Element = HTMLElement>(s: string) => Array.from(document.body.querySelectorAll<T>(s));
const itensDaLista = () => todos(".an-item").map((i) => i.querySelector("b")!.textContent);
const aberta = () => document.body.querySelector(".an-item[data-marcado] b")?.textContent;
const titulo = () => document.body.querySelector<HTMLTextAreaElement>(".an-titulo")?.value ?? document.body.querySelector(".an-titulo")?.textContent;
const ed = () => (document.body.querySelector(".an-texto") as unknown as { editor: Editor }).editor;
const linhasDoMenu = () => todos("[role=menu] [role^=menuitem], [role=dialog] [role^=menuitem], [role=listbox] [role=option]");
const aviso = () => document.body.querySelector(".ap-aviso")?.textContent;
const botao = (nome: string | RegExp) => todos<HTMLButtonElement>("button").find((b) => [b.getAttribute("aria-label"), b.textContent].some((t) => t && (typeof nome === "string" ? t === nome : nome.test(t))))!;
const abrirPagina = async (nome: string) => m.clicar(todos(".an-item").find((i) => i.querySelector("b")!.textContent === nome)!);
const escolher = async (nome: string | RegExp) => {
  const l = linhasDoMenu().find((x) => (typeof nome === "string" ? x.textContent === nome : nome.test(x.textContent ?? "")));
  if (!l) throw new Error(`não há “${nome}” em: ${linhasDoMenu().map((x) => x.textContent).join(" | ")}`);
  await m.clicar(l);
};
/** Só o teclado: a tecla vai para onde o foco está. */
const teclar = (key: string, com: KeyboardEventInit = {}) =>
  act(async () => void (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...com })));
const escrever = (t: string) =>
  act(async () => {
    for (const letra of t) {
      const alvo = document.activeElement;
      if (alvo instanceof HTMLInputElement || alvo instanceof HTMLTextAreaElement) {
        Object.getOwnPropertyDescriptor(alvo instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, "value")!.set!.call(alvo, alvo.value + letra);
        alvo.dispatchEvent(new Event("input", { bubbles: true }));
        continue;
      }
      const { view } = ed();
      const { from, to } = view.state.selection;
      const feito = view.someProp("handleTextInput", (f) => f(view, from, to, letra, () => view.state.tr.insertText(letra, from, to)));
      if (!feito) view.dispatch(view.state.tr.insertText(letra));
    }
  });
const noFim = () => act(async () => void (ed().commands.setTextSelection(ed().state.doc.content.size), ed().view.focus()));

describe("a lista e as páginas", () => {
  it("abre a primeira da lista, e cada obra aparece uma vez só", async () => {
    await montar();
    expect(itensDaLista()).toEqual(["Almeida", "Barros e Menezes", "Castro", "IEU", "Nunes", "Praças de passagem"]);
    expect(aberta()).toBe("Almeida");
    await abrirPagina("IEU");
    expect(titulo()).toBe("Relatório sobre o uso das praças do centro");
    expect(todos(".an-ligacao").map((x) => x.textContent)).toEqual(["Estudo de caso", "Praças de passagem"]);
    expect(document.body.querySelector(".an-estado")?.textContent).toContain("3 citações · 2 comentários");
  });

  it("o que é zero não aparece na barra de estado", async () => {
    await montar();
    await abrirPagina("Nunes");
    expect(document.body.querySelector(".an-estado > span")?.textContent).toBe("1 citação");
    await abrirPagina("Castro");
    expect(document.body.querySelector(".an-estado > span")?.textContent).toBe("");
  });

  it("escolher uma obra em “Nova página” não grava nada; com a primeira letra a página nasce, e o cursor não sai do lugar", async () => {
    const { loja, arquivos, e } = await montar();
    await m.clicar(botao("Nova página"));
    await escolher(/^Teles/);
    expect(aberta()).toBe("Teles");
    expect(document.activeElement).toBe(ed().view.dom);
    const antes = ed();
    expect(arquivos.size).toBe(6);
    await escrever("O");
    expect(ed()).toBe(antes);
    await escrever(" ouvido.");
    await act(() => loja.gravando());
    expect(dizem(loja, paginaDe(loja, e.obra("teles").codigo)?.codigo)).toEqual(["O ouvido."]);
    expect(arquivos.size).toBe(7);
  });

  it("quem abriu por curiosidade e saiu não deixa página, nem escrevendo e apagando", async () => {
    const { arquivos, loja } = await montar();
    await m.clicar(botao("Nova página"));
    await escolher(/^Teles/);
    await abrirPagina("IEU");
    expect(itensDaLista()).not.toContain("Teles");
    await m.clicar(botao("Nova página"));
    await escolher(/^Vieira/);
    await escrever("x");
    await teclar("Backspace");
    await act(async () => void ed().commands.clearContent());
    await abrirPagina("IEU");
    await act(() => loja.gravando());
    expect(itensDaLista()).not.toContain("Vieira");
    expect(arquivos.size).toBe(6);
  });

  it("a “Página sem obra” nasce com o título, e Enter passa ao texto na hora", async () => {
    const { loja } = await montar();
    await m.clicar(botao("Nova página"));
    await escolher("Página sem obra");
    expect(document.activeElement).toBe(document.body.querySelector(".an-titulo"));
    await escrever("Soltas");
    await teclar("Enter");
    await escrever("Um começo");
    const p = [...loja.atual()!.values()].find((x) => x.dono.tipo === "ninguem")!;
    expect(p.dono).toEqual({ tipo: "ninguem", titulo: "Soltas" });
    expect(dizem(loja, p.codigo)).toEqual(["Um começo"]);
    expect(aberta()).toBe("Soltas");
  });

  it("ligar a uma obra que já tem página leva as anotações para o fim dela, e “Desfazer” traz de volta", async () => {
    const { loja } = await montar();
    await m.clicar(botao("Nova página"));
    await escolher("Página sem obra");
    await escrever("Soltas");
    await teclar("Enter");
    await escrever("Um começo");
    await m.clicar(botao("Mais opções da página"));
    await escolher("Ligar a uma obra…");
    await escolher(/^Castro/);
    expect(aviso()).toContain("As anotações foram para a página de Castro (1990)");
    expect(aberta()).toBe("Castro");
    expect(dizem(loja, "p-castro")).toContain("Um começo");
    await m.clicar(botao("Desfazer"));
    expect(aberta()).toBe("Soltas");
    expect(dizem(loja, "p-castro")).toEqual(["A oposição entre a rua e a casa já está aqui."]);
    // E a uma obra sem página: esta passa a ser a dela.
    await m.clicar(botao("Mais opções da página"));
    await escolher("Ligar a uma obra…");
    await escolher(/^Vieira/);
    expect(aberta()).toBe("Vieira");
    expect(ed().state.doc.textContent).toBe("Um começo");
  });

  it("apagar a página não pergunta: o aviso traz “Desfazer”, e a tela passa à primeira da lista", async () => {
    const { arquivos } = await montar();
    await abrirPagina("Nunes");
    await m.clicar(botao("Mais opções da página"));
    await escolher("Apagar a página");
    expect(aviso()).toContain("A página de Nunes (2023) foi para a Lixeira");
    expect(aberta()).toBe("Almeida");
    expect(arquivos.has(arquivoDaPagina("p-nunes"))).toBe(true);
    await m.clicar(botao("Desfazer"));
    expect(aberta()).toBe("Nunes");
  });

  it("o filtro tira da lista o que não é do trabalho, e o nome dele com o ✕ traz tudo de volta", async () => {
    await montar();
    await m.clicar(botao("Filtrar"));
    await escolher(/^Estudo de caso/);
    expect(itensDaLista()).toEqual(["Castro", "IEU"]);
    await m.clicar(document.body.querySelector(".an-lista__filtro")!);
    expect(itensDaLista()).toHaveLength(6);
  });

  it("adicionar a obra a um trabalho a põe nele, e a página passa a dizer onde é usada", async () => {
    const { guarda } = await montar();
    await abrirPagina("Castro");
    await m.clicar(botao("Mais opções da página"));
    await escolher("Adicionar a um trabalho…");
    await escolher("Praças de passagem");
    await calma();
    expect(todos(".an-ligacao").map((x) => x.textContent)).toEqual(["Estudo de caso", "Praças de passagem"]);
    expect(await guarda.ler("Praças de passagem.apud")).toContain("A rua e a casa");
  });
});

describe("de onde se chega e para onde se vai", () => {
  it("pela Biblioteca, a obra que tem página a abre, e a que não tem abre em branco", async () => {
    const { e, desenhar } = await montar();
    m.desmontar();
    await desenhar({ pedido: { tipo: "obra", codigo: e.obra("nunes").codigo } });
    expect(aberta()).toBe("Nunes");
    m.desmontar();
    await desenhar({ pedido: { tipo: "obra", codigo: e.obra("vieira").codigo } });
    expect(aberta()).toBe("Vieira");
    m.desmontar();
    await desenhar({ pedido: { tipo: "trabalho", arquivo: "Praças de passagem.apud" } });
    expect(titulo()).toBe("Praças de passagem");
  });

  it("trocar de aba e voltar traz à mesma página", async () => {
    const { desenhar } = await montar();
    await abrirPagina("IEU");
    m.desmontar();
    await desenhar();
    expect(aberta()).toBe("IEU");
  });

  it("ir à Biblioteca diz a obra e o nome da página, e voltar traz também a página que ainda não nasceu", async () => {
    const aoVerNaBiblioteca = vi.fn();
    const { e, desenhar } = await montar({ props: { aoVerNaBiblioteca } });
    await m.clicar(botao("Nova página"));
    await escolher(/^Teles/);
    await m.clicar(botao("Ver na Biblioteca"));
    expect(aoVerNaBiblioteca).toHaveBeenCalledWith(e.obra("teles").codigo, "Teles (2019)");
    m.desmontar();
    await desenhar();
    expect(aberta()).toBe("Teles");
  });
});

describe("a página de um trabalho", () => {
  it("só com o teclado: “@” traz uma anotação que já existe, e o Ctrl+Z volta ao que era", async () => {
    const { loja } = await montar();
    await abrirPagina("Praças de passagem");
    const antes = dizem(loja, "p-artigo")!;
    await noFim();
    await escrever("@");
    const lista = () => todos(".ap-menu [role=menuitem], .ap-menu [role=option]").map((x) => x.textContent);
    expect(lista()[0]).toContain("O muro baixo com pontas");
    // As que já estão na página não aparecem.
    expect(lista().join()).not.toContain("bebedouros");
    await escrever("contagem");
    expect(lista()).toHaveLength(2);
    await teclar("Enter");
    expect(dizem(loja, "p-artigo")).toEqual([...antes, "→ “Na contagem da noite, seis em cada dez pessoas estavam de passagem.”"]);
    // Continua uma só na obra.
    expect(dizem(loja, "p-nunes")).toHaveLength(1);
    await teclar("z", { ctrlKey: true });
    expect(dizem(loja, "p-artigo")).toEqual(antes);
    expect(document.activeElement).toBe(ed().view.dom);
    expect(document.body.querySelector(".ap-menu")).toBeNull();
  });

  it("só com o teclado: “@” e uma obra, o trecho, a página e Enter; ela entra na página da obra uma vez só", async () => {
    const { loja, e } = await montar();
    await abrirPagina("Praças de passagem");
    await noFim();
    await escrever("@teles");
    await teclar("Enter");
    // Só na tela: a obra ainda não tem página.
    expect(paginaDe(loja, e.obra("teles").codigo)).toBeUndefined();
    await escrever("A cidade fala baixo.");
    expect(aviso()).toContain("Vai também para a página de Teles (2019)");
    await teclar("Enter");
    await quadro();
    expect(document.activeElement?.tagName).toBe("INPUT");
    await escrever("44");
    await teclar("Enter");
    await escrever("E segue.");
    const daObra = paginaDe(loja, e.obra("teles").codigo)!;
    expect(daObra.blocos).toHaveLength(1);
    expect(daObra.blocos[0]).toMatchObject({ tipo: "citacao", localizador: { tipo: "pagina", valor: "44" } });
    expect(dizem(loja, "p-artigo")!.slice(-2)).toEqual(["→ “A cidade fala baixo.”", "E segue."]);
    expect(document.body.querySelector(".an-dados")?.textContent).toContain("5 com anotações");
  });

  it("“Tirar deste trabalho” deixa a anotação na obra, e “Desfazer” a devolve ao lugar", async () => {
    const { loja } = await montar();
    await abrirPagina("Praças de passagem");
    const antes = dizem(loja, "p-artigo")!;
    await act(async () => void ed().commands.setTextSelection(ed().state.doc.content.size - 60));
    const alvo = () => botao("Opções do bloco");
    await act(async () => alvo().dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
    expect(linhasDoMenu().map((x) => x.textContent)).toContain("Ver na página de IEU (2024)");
    await escolher("Tirar deste trabalho");
    expect(dizem(loja, "p-artigo")).toHaveLength(antes.length - 1);
    expect(dizem(loja, "p-ieu")).toHaveLength(5);
    expect(aviso()).toContain("Tirada daqui. Continua na página de IEU (2024)");
    await m.clicar(botao("Desfazer"));
    expect(dizem(loja, "p-artigo")).toEqual(antes);
  });

  it("“Também em” põe a anotação na página de um trabalho que ainda não tinha uma, e tira dele", async () => {
    const { loja } = await montar();
    await abrirPagina("IEU");
    const doCaso = () => [...loja.atual()!.values()].find((p) => p.dono.tipo === "trabalho" && p.dono.nome === "Estudo de caso");
    await act(async () => void ed().commands.setTextSelection(3));
    const abrir = () => act(async () => void botao("Opções do bloco").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
    await abrir();
    await escolher("Também em Estudo de caso");
    expect(dizem(loja, doCaso()?.codigo)).toHaveLength(1);
    await abrir();
    expect(linhasDoMenu().find((x) => x.textContent?.startsWith("Também em Estudo de caso"))?.getAttribute("aria-checked")).toBe("true");
    await escolher(/^Também em Estudo de caso/);
    expect(doCaso()?.blocos ?? []).toEqual([]);
    expect(dizem(loja, "p-ieu")).toHaveLength(5);
  });

  it("o comentário mudado na página da obra muda na do trabalho", async () => {
    const { loja } = await montar();
    await abrirPagina("IEU");
    await act(async () => {
      let pos = 0;
      ed().state.doc.descendants((no, p) => void (no.type.name === "comentario" && (pos = p + no.nodeSize - 1)));
      ed().commands.setTextSelection(pos);
      ed().view.focus();
    });
    await escrever(" Mesmo.");
    await abrirPagina("Praças de passagem");
    expect(ed().state.doc.textContent).toContain("é o centro do argumento. Mesmo.");
    expect(dizem(loja, "p-artigo")!.join()).toContain("Mesmo.");
  });
});

describe("a primeira vez e o que não abre", () => {
  it("sem nenhuma página: o vazio na tela inteira, e um cartão abre a página da obra com o cursor nela", async () => {
    const aoTerPagina = vi.fn();
    await montar({ comAnotacoes: false, props: { aoTerPagina } });
    await calma();
    expect(document.body.textContent).toContain("Nenhuma anotação ainda");
    expect(document.body.querySelector(".an-lista")).toBeNull();
    expect(aoTerPagina).toHaveBeenLastCalledWith(false);
    const cartoes = todos(".an-cartao");
    expect(cartoes).toHaveLength(4);
    await m.clicar(cartoes[0]);
    expect(document.body.querySelector(".an-lista")).not.toBeNull();
    expect(aoTerPagina).toHaveBeenLastCalledWith(true);
    expect(document.activeElement).toBe(ed().view.dom);
  });

  it("apagar a última página volta ao vazio", async () => {
    const { loja } = await montar();
    for (const c of [...loja.atual()!.keys()].slice(1)) await act(async () => void loja.apagarPagina(c));
    await m.clicar(botao("Mais opções da página"));
    await escolher("Apagar a página");
    expect(document.body.textContent).toContain("Nenhuma anotação ainda");
  });

  it("um arquivo com problema mostra o motivo no lugar da página, e as outras funcionam", async () => {
    await montar({ arquivos: { "ruim.apudanotacoes": "{ nada" } });
    await abrirPagina("Página que não abriu");
    expect(document.body.querySelector(".ob-indisp")?.textContent).toContain("Esta página não abriu");
    await abrirPagina("IEU");
    expect(titulo()).toBe("Relatório sobre o uso das praças do centro");
  });

  it("a pasta inteira que não abre nunca diz “Nenhuma anotação ainda”, e “Tentar de novo” a abre", async () => {
    let preso = true;
    const loja = criarLojaDasAnotacoes({
      ler: async () => {
        if (preso) throw new Error("a pasta está sendo usada por outro programa");
        return [];
      },
      gravar: async () => {},
      mandarParaALixeira: async () => {},
    });
    const biblioteca = criarLojaDaBiblioteca({ ler: async () => null, salvar: async () => {}, guardarEstragada: async () => "" } as Parameters<typeof criarLojaDaBiblioteca>[0]);
    await m.desenhar(<TelaAnotacoes fontes={{ loja, biblioteca, lerTrabalhos: async () => [] }} aoAbrirTrabalho={() => {}} aoVerNaBiblioteca={() => {}} />);
    await calma();
    expect(document.body.textContent).toContain("As anotações não abriram");
    expect(document.body.textContent).toContain("A pasta está sendo usada por outro programa");
    expect(document.body.textContent).not.toContain("Nenhuma anotação ainda");
    preso = false;
    await m.clicar(botao("Tentar de novo"));
    await calma();
    expect(document.body.textContent).toContain("Nenhuma anotação ainda");
  });

  it("se a gravação falha, a barra diz “Não salvo”, com o motivo, e o aviso vem uma vez só", async () => {
    const d = disco();
    const e = exemploDeProva();
    const loja = criarLojaDasAnotacoes({
      ler: async () => e.paginas.map((p) => ({ arquivo: arquivoDaPagina(p.codigo), conteudo: escreverPagina(p) })),
      gravar: async () => {
        throw new Error("o disco está cheio");
      },
      mandarParaALixeira: async () => void d,
    });
    const biblioteca = criarLojaDaBiblioteca({ ler: async () => escreverBiblioteca(e.biblioteca), salvar: async () => {}, guardarEstragada: async () => "" } as Parameters<typeof criarLojaDaBiblioteca>[0]);
    await m.desenhar(
      <>
        <TelaAnotacoes fontes={{ loja, biblioteca, lerTrabalhos: async () => [] }} aoAbrirTrabalho={() => {}} aoVerNaBiblioteca={() => {}} />
        <LugarDosAvisos />
      </>,
    );
    await calma();
    await noFim();
    await escrever("a");
    await act(() => loja.gravando());
    expect(aviso()).toContain("Não consegui salvar as anotações: o disco está cheio");
    expect(document.body.querySelector(".an-estado [data-dica]")?.getAttribute("data-dica")).toBe("O disco está cheio.");
    await m.clicar(todos(".ap-aviso button").at(-1)!);
    await escrever("b");
    await act(() => loja.gravando());
    expect(aviso() ?? "").toBe("");
  });
});

describe("o pop-up “Anotar lendo” (R15e)", () => {
  const nova = (c: Montada, codigo: string, mais: Partial<AnotacaoMandada> = {}): AnotacaoMandada => ({ codigo, alvo: { tipo: "obra", obra: c.e.obra("teles") }, tipo: "citacao", texto: [{ texto: `Trecho ${codigo}` }], tambemEm: null, ...mais });
  const ligado = (c: Montada) => {
    const canais = canalDeTeste();
    const parar = atenderOPopUp(c.fontes, canais.principal);
    const chamadas: string[] = [];
    const correio = abrirOCorreio(canais["pop-up"], { aoSerChamado: () => chamadas.push("chamada") });
    return { correio, chamadas, parar: () => (parar(), correio.desligar()) };
  };
  const salvar = async (l: ReturnType<typeof ligado>, a: AnotacaoMandada, abrir = false) => {
    await act(async () => void (await l.correio.perguntar("salvar", { anotacao: a, abrir })));
    await quadro();
  };

  it("o botão fica antes de “Ver na Biblioteca” e abre o pop-up já na obra; na primeira vez, sem obra, e abrindo a página ao salvar", async () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    let c = await montar();
    let l = ligado(c);
    await abrirPagina("IEU");
    const doAlto = todos<HTMLButtonElement>("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);
    expect(doAlto.indexOf("Ver na Biblioteca")).toBe(doAlto.indexOf("Anotar lendo") + 1);
    await m.clicar(botao("Anotar lendo"));
    expect(l.chamadas).toHaveLength(1);
    expect((await l.correio.perguntar("ola", { rascunhos: [] })).abertura).toMatchObject({ alvo: { tipo: "obra", obra: { codigo: c.e.obra("ieu").codigo } } });
    l.parar();
    m.desmontar();
    esquecerAUltimaPagina();
    c = await montar({ comAnotacoes: false });
    l = ligado(c);
    await m.clicar(botao("Anotar lendo"));
    expect((await l.correio.perguntar("ola", { rascunhos: [] })).abertura).toEqual({ alvo: null, abrirAoSalvar: true });
    l.parar();
  });
  it("a anotação aparece na página aberta na hora, com o contorno", async () => {
    const c = await montar();
    const l = ligado(c);
    await abrirPagina("Praças de passagem");
    await salvar(l, nova(c, "a-nova", { tambemEm: { arquivo: c.e.trabalhos.artigo.arquivo, criadoEm: c.e.trabalhos.artigo.trabalho.criadoEm, nome: c.e.trabalhos.artigo.trabalho.nome } }));
    expect(ed().getText()).toContain("Trecho a-nova");
    expect(document.body.querySelector("[data-chegou]")?.textContent).toContain("Trecho a-nova");
    l.parar();
  });
  it("com a página ainda sem nada aberta, a que nasce pelo pop-up é a mesma: o que se escreve aqui não faz uma segunda, e “Desfazer” a devolve vazia", async () => {
    const c = await montar();
    const l = ligado(c);
    await m.clicar(botao(/^Nova página/));
    await escolher(/^Teles/);
    await calma();
    const antes = c.loja.atual()!.size;
    const editor = ed();
    await salvar(l, nova(c, "a-um"));
    expect(ed()).toBe(editor);
    await noFim();
    await escrever(" mais");
    await calma();
    expect(c.loja.atual()!.size).toBe(antes + 1);
    expect(dizem(c.loja, paginaDe(c.loja, c.e.obra("teles").codigo)!.codigo)!.join()).toContain("mais");
    l.parar();
  });
  it("“Desfazer” tira a página que nasceu; a que se via vazia continua ali", async () => {
    const c = await montar();
    const l = ligado(c);
    await m.clicar(botao(/^Nova página/));
    await escolher(/^Teles/);
    await calma();
    const antes = c.loja.atual()!.size;
    await salvar(l, nova(c, "a-um"));
    await act(async () => void (await l.correio.perguntar("desfazer", { codigo: "a-um" })));
    await calma();
    expect(c.loja.atual()!.size).toBe(antes);
    expect(ed().getText().trim()).toBe("");
    await noFim();
    await escrever("Agora sim");
    await calma();
    expect(dizem(c.loja, paginaDe(c.loja, c.e.obra("teles").codigo)!.codigo)).toEqual(["Agora sim"]);
    l.parar();
  });
  it("“Abrir a página”, com a aba já aberta, troca para ela", async () => {
    const c = await montar();
    expect(aberta()).toBe("Almeida");
    await c.desenhar({ pedido: { tipo: "do-pop-up", alvo: { tipo: "obra", obra: c.e.obra("castro") } } });
    expect(aberta()).toBe("Castro");
  });
});
