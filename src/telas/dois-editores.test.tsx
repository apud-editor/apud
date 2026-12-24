// @vitest-environment jsdom
// Dois editores na mesma tela (R15d): a tela do trabalho inteira, com o texto dele e a coluna Anotações, os dois de verdade, e o que a
// prévia do navegador guarda. O que confundir um com o outro estraga o trabalho da pessoa.

import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { act } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Exemplo } from "../anotacoes/tela/exemplo-de-prova";
import type { BlocoDaAnotacao, ObraDaAnotacao } from "../anotacoes/modelo";
import type { LojaDasAnotacoes } from "../anotacoes/guardada";
import type { Bloco } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";

const m = montagem();
const focar = HTMLElement.prototype.focus;
const medidas = { caixas: Range.prototype.getClientRects, caixa: Range.prototype.getBoundingClientRect };
beforeAll(() => {
  // O jsdom não mede o texto.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
  // Nem sabe do `inert`: no navegador, o que está dentro de uma gaveta que se fecha não recebe o foco.
  HTMLElement.prototype.focus = function (o) {
    if (!this.closest("[inert]")) focar.call(this, o);
  };
  return () => {
    HTMLElement.prototype.focus = focar;
    Range.prototype.getClientRects = medidas.caixas;
    Range.prototype.getBoundingClientRect = medidas.caixa;
  };
});

const calma = (ms = 0) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
/** O tempo de uma coluna acabar de fechar. */
const sair = () => calma(400);
/** O tempo de o "No texto" se conferir. */
const depoisDaPausa = () => calma(450);
const todos = <T extends Element = HTMLElement>(s: string) => Array.from(document.body.querySelectorAll<T>(s));
const nome = (e: Element) => e.getAttribute("aria-label") ?? e.textContent ?? "";
const botao = (qual: string | RegExp, onde = "") => todos<HTMLButtonElement>(`${onde} button`).find((b) => (typeof qual === "string" ? nome(b) === qual : qual.test(nome(b))))!;
const coluna = () => document.body.querySelector<HTMLElement>(".an-coluna");
const doTexto = () => (document.body.querySelector(".ProseMirror:not(.an-texto)") as unknown as { editor: Editor }).editor;
const daColuna = () => (document.body.querySelector(".an-coluna .an-texto") as unknown as { editor: Editor }).editor;
const linhas = () => todos(".ap-menu [role^=menuitem], .ap-menu [role=option]");
const linha = (qual: string | RegExp) => linhas().find((l) => (typeof qual === "string" ? l.textContent === qual : qual.test(l.textContent ?? "")))!;
const avisos = () => todos(".ap-aviso").map((a) => a.textContent ?? "");
const texto = () => {
  const saida: string[] = [];
  doTexto().state.doc.forEach((b) => saida.push(b.textBetween(0, b.content.size, "|", (no) => (no.type.name === "citacao" ? "[c]" : ""))));
  return saida;
};
const citacoes = () => {
  const saida: Record<string, unknown>[] = [];
  doTexto().state.doc.descendants((no) => void (no.type.name === "citacao" && saida.push(no.attrs.dados as Record<string, unknown>)));
  return saida;
};

/** Uma tecla de verdade: em quem tem o foco, e o que ninguém tratou sobe até a tela. */
const tecla = (key: string, mais: KeyboardEventInit = {}, alvo: Element = document.activeElement ?? document.body) =>
  act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key, code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key, bubbles: true, cancelable: true, ...mais })));
/** Põe o cursor no fim da frase que contém `depoisDe`, com o foco. */
const cursor = (ed: Editor, depoisDe: string, ate?: string) =>
  act(async () => {
    const achar = (t: string) => {
      let pos = -1;
      ed.state.doc.descendants((no, p) => void (pos < 0 && no.isText && no.text!.includes(t) && (pos = p + no.text!.indexOf(t) + t.length)));
      if (pos < 0) throw new Error(`Não achei “${t}”`);
      return pos;
    };
    ed.view.dispatch(ed.state.tr.setSelection(TextSelection.create(ed.state.doc, achar(depoisDe), ate ? achar(ate) : achar(depoisDe))));
    ed.view.focus();
  });
const escrever = (ed: Editor, t: string) =>
  act(async () => {
    for (const letra of t) {
      const { from, to } = ed.state.selection;
      if (!ed.view.someProp("handleTextInput", (f) => f(ed.view, from, to, letra, () => ed.state.tr.insertText(letra)))) ed.view.dispatch(ed.state.tr.insertText(letra));
    }
  });
const digitar = async (campo: HTMLInputElement | HTMLTextAreaElement, valor: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), "value")!.set!.call(campo, valor);
    campo.setSelectionRange(valor.length, valor.length);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });

const p = (...trechos: Array<string | object>): Bloco => ({ tipo: "paragrafo", trechos: trechos.map((t) => (typeof t === "string" ? { texto: t } : t)) }) as Bloco;
let e: Exemplo;
let loja: LojaDasAnotacoes;
const pagina = (codigo: string) => loja.atual()!.get(codigo)!;
const letras = (b: BlocoDaAnotacao) => (b.tipo === "divisoria" ? "---" : b.tipo === "aparece" ? "→" : (b.tipo === "citacao" ? b.trecho : b.texto).map((t) => t.texto).join(""));

async function abrir({ blocos = [p("A praça organiza quem passa."), p("O fim.")] as Bloco[], mexer = (_: Exemplo) => {} } = {}) {
  e = (await import("../anotacoes/tela/exemplo-de-prova")).exemploDeProva();
  const t = e.trabalhos.artigo.trabalho;
  t.documento.blocos = blocos;
  mexer(e);
  const { guardadoDoExemplo } = await import("../anotacoes/tela/exemplo-de-prova");
  for (const [chave, valor] of Object.entries(guardadoDoExemplo(e))) localStorage.setItem(chave, valor);
  const { anotacoesDaPessoa, ligarAsAnotacoes } = await import("../anotacoes/guardada");
  const { bibliotecaDaPessoa } = await import("../biblioteca/guardada");
  const { LugarDosAvisos } = await import("../pecas/Aviso");
  const { default: TelaDoTrabalho } = await import("./TelaDoTrabalho");
  loja = anotacoesDaPessoa;
  await bibliotecaDaPessoa.carregar();
  ligarAsAnotacoes();
  await m.desenhar(
    <>
      <TelaDoTrabalho arquivo={e.trabalhos.artigo.arquivo} trabalho={t} aoVoltar={() => {}} temaEscolhido="claro" aoEscolherTema={() => {}} />
      <LugarDosAvisos />
    </>,
  );
  await calma(30);
}
const abrirAColuna = async () => {
  await tecla("a", { altKey: true });
  await calma(20);
};
/** Troca de página pelo menu do nome. */
const irPara = async (qual: string | RegExp) => {
  await m.clicar(botao(/^Página: /, ".an-coluna"));
  await m.clicar(linha(qual));
  await calma(20);
};
const usar = async (n = 0) => {
  await m.clicar(todos(".an-coluna .an-marca__usar")[n]);
  await calma(20);
};
const salvo = () => localStorage.getItem(`apud:previa:${e.trabalhos.artigo.arquivo}`);
const TRECHO = "A retirada dos bebedouros, somada ao fechamento dos banheiros, reduz o tempo em que uma pessoa consegue permanecer na praça";

beforeEach(() => {
  // As lojas são do programa inteiro: cada teste começa com elas novas.
  vi.resetModules();
  localStorage.clear();
});
afterEach(() => localStorage.clear());

describe("a coluna Anotações", () => {
  it("o Alt+A a abre em “Neste trabalho” e a fecha; abre na obra da citação do cursor e, sem ela, na última vista", async () => {
    await abrir({ blocos: [p("Um começo.")] });
    await abrirAColuna();
    expect(botao(/^Página: /).textContent).toBe("Neste trabalho");
    expect(coluna()!.querySelector(".gaveta-topo")!.textContent).toBe("Anotações6");
    await irPara(/^Almeida/);
    expect(botao(/^Página: /).textContent).toBe("Almeida (2016)");
    await tecla("a", { altKey: true }, document.body);
    await sair();
    expect(coluna()).toBeNull();
    await abrirAColuna();
    expect(botao(/^Página: /).textContent).toBe("Almeida (2016)");
    await tecla("a", { altKey: true }, document.body);
    await sair();
    // Uma obra que acabou de ser citada ainda não está no arquivo.
    const ieu = e.trabalhos.artigo.trabalho.documento.referencias.find((r) => r.titulo.startsWith("Relatório"))!;
    await act(async () => void doTexto().chain().focus("end").insertContent({ type: "citacao", attrs: { dados: { tipo: "parenteses", obras: [{ referencia: ieu.id }] } } }).run());
    await abrirAColuna();
    expect(botao(/^Página: /).textContent).toBe("IEU (2024)");
  });

  it("a busca do menu acha obras e, embaixo, trechos; escolher um trecho abre a página nele", async () => {
    await abrir();
    await abrirAColuna();
    await m.clicar(botao(/^Página: /, ".an-coluna"));
    expect(document.body.textContent).not.toContain("Trechos");
    await digitar(document.body.querySelector<HTMLInputElement>(".ap-menu input")!, "seis em cada dez");
    expect(linhas().map((l) => l.textContent)).toEqual(["Na contagem da noite, seis em cada dez pessoas estavam de passagem.Nunes, 2023, p. 7"]);
    await m.clicar(linhas()[0]);
    await calma(20);
    expect(botao(/^Página: /).textContent).toBe("Nunes (2023)");
    expect(document.body.querySelector("[data-chegou]")!.textContent).toContain("seis em cada dez");
  });

  it("“+ Anotar”: o digitado é texto e o colado é citação, no fim da página; um Ctrl+Z tira a anotação inteira", async () => {
    await abrir();
    await abrirAColuna();
    await irPara(/^Almeida/);
    const antes = pagina("p-almeida").blocos.length;
    await m.clicar(botao("Anotar em Almeida"));
    const campo = () => document.body.querySelector<HTMLTextAreaElement>(".an-nova textarea")!;
    expect(document.activeElement).toBe(campo());
    await digitar(campo(), "Voltar a este capítulo");
    await tecla("Enter");
    await calma(20);
    expect(campo()).toBeNull();
    expect(pagina("p-almeida").blocos.at(-1)).toMatchObject({ tipo: "texto", texto: [{ texto: "Voltar a este capítulo" }] });
    await m.clicar(botao("Anotar em Almeida"));
    await act(async () => {
      const ev = new Event("paste", { bubbles: true, cancelable: true });
      Object.assign(ev, { clipboardData: { getData: (t: string) => (t === "text/plain" ? "O banco que não deixa deitar" : "") } });
      campo().dispatchEvent(ev);
    });
    await tecla("Enter");
    await calma(20);
    expect(pagina("p-almeida").blocos.at(-1)).toMatchObject({ tipo: "citacao", trecho: [{ texto: "O banco que não deixa deitar" }] });
    // O foco está no botão da coluna: o Ctrl+Z é o da anotação, e o trabalho não muda.
    const t = texto();
    await tecla("z", { ctrlKey: true });
    expect(pagina("p-almeida").blocos).toHaveLength(antes + 1);
    await tecla("z", { ctrlKey: true });
    expect(pagina("p-almeida").blocos).toHaveLength(antes);
    expect(texto()).toEqual(t);
  });

  it("“+ Anotar” fechado com algo escrito avisa e continua de onde parou, também com a coluna já fechada", async () => {
    await abrir();
    await cursor(doTexto(), "passa");
    await abrirAColuna();
    await irPara(/^Almeida/);
    await m.clicar(botao("Anotar em Almeida"));
    await digitar(document.body.querySelector<HTMLTextAreaElement>(".an-nova textarea")!, "Pela metade");
    // O Esc fecha só o bloco; o segundo, a coluna, e o cursor volta ao texto.
    await tecla("Escape");
    await calma(20);
    expect(document.body.querySelector(".an-nova")).toBeNull();
    expect(coluna()).not.toBeNull();
    expect(avisos()).toEqual([expect.stringContaining("Anotação não salva")]);
    await tecla("Escape");
    await sair();
    expect(coluna()).toBeNull();
    expect(document.activeElement).toBe(doTexto().view.dom);
    await m.clicar(todos("button").find((b) => b.textContent === "Continuar")!);
    await calma(20);
    expect(botao(/^Página: /).textContent).toBe("Almeida (2016)");
    expect(document.body.querySelector<HTMLTextAreaElement>(".an-nova textarea")!.value).toBe("Pela metade");
    expect(loja.atual()!.get("p-almeida")!.blocos.map(letras)).not.toContain("Pela metade");
  });

  describe("antes de a pasta terminar de ser lida (R17e)", () => {
    const campo = () => document.body.querySelector<HTMLTextAreaElement>(".an-nova textarea");
    const doTrabalho = () => [...loja.atual()!.values()].find((q) => q.dono.tipo === "trabalho");
    /** "Abrir a página", no pop-up "Anotar lendo". */
    let pedirDeFora: Parameters<(typeof import("../anotacoes/lendo/principal"))["abrirAsPaginasPedidas"]>[0];
    afterEach(() => vi.restoreAllMocks());
    /** A coluna em "Neste trabalho", com "Não me perca" retomado no campo, e a lista dos trabalhos que ainda não chegou. */
    async function comAPastaPorLer(mexer: (x: Exemplo) => void = (x) => void (x.paginas = x.paginas.filter((q) => q.codigo !== "p-artigo"))) {
      const principal = await import("../anotacoes/lendo/principal");
      const deVerdade = principal.abrirAsPaginasPedidas;
      vi.spyOn(principal, "abrirAsPaginasPedidas").mockImplementation((quem) => deVerdade((pedirDeFora = quem)));
      await abrir({ mexer });
      await abrirAColuna();
      if (botao(/^Página: /).textContent !== "Neste trabalho") await irPara("Neste trabalho");
      await m.clicar(botao("Anotar neste trabalho"));
      await digitar(campo()!, "Não me perca");
      await tecla("Escape");
      await calma(20);
      await tecla("Escape");
      await sair();
      expect(coluna()).toBeNull();
      const { listaDosTrabalhos } = await import("../arquivos/lista-dos-trabalhos");
      const linhasDeVerdade = await listaDosTrabalhos.linhas();
      let soltar = () => {};
      const espera = vi.spyOn(listaDosTrabalhos, "linhas").mockImplementation(() => new Promise((r) => (soltar = () => r(linhasDeVerdade))));
      await m.clicar(todos("button").find((b) => b.textContent === "Continuar")!);
      await calma(20);
      expect(document.body.querySelector(".an-coluna .an-texto")).toBeNull();
      return async () => {
        await act(async () => soltar());
        await calma(30);
        espera.mockRestore();
      };
    }

    it("“Salvar” uma anotação retomada: ela entra quando a pasta é lida", async () => {
      const ler = await comAPastaPorLer();
      await m.clicar(botao("Salvar", ".an-nova"));
      // Ainda não há onde pôr: o que se escreveu continua à vista.
      expect(campo()!.value).toBe("Não me perca");
      await ler();
      expect(campo()).toBeNull();
      expect(doTrabalho()!.blocos.map(letras)).toEqual(["Não me perca"]);
    });

    it("apagar o texto depois do “Salvar” desiste dele", async () => {
      const ler = await comAPastaPorLer();
      await m.clicar(botao("Salvar", ".an-nova"));
      await digitar(campo()!, "");
      await ler();
      expect(doTrabalho()?.blocos ?? []).toEqual([]);
    });

    it("outra página pedida de fora, enquanto espera: nada entra nela, e o que se escreveu fica guardado", async () => {
      const ler = await comAPastaPorLer();
      await m.clicar(botao("Salvar", ".an-nova"));
      const antes = pagina("p-almeida").blocos.map(letras);
      await act(async () => pedirDeFora({ tipo: "obra", obra: (pagina("p-almeida").dono as { obra: ObraDaAnotacao }).obra }));
      await ler();
      expect(botao(/^Página: /).textContent).toBe("Almeida (2016)");
      expect(pagina("p-almeida").blocos.map(letras)).toEqual(antes);
      expect(campo()).toBeNull();
      expect(avisos()).toEqual([expect.stringContaining("Anotação não salva")]);
      await m.clicar(todos("button").find((b) => b.textContent === "Continuar")!);
      await calma(20);
      expect(botao(/^Página: /).textContent).toBe("Neste trabalho");
      expect(campo()!.value).toBe("Não me perca");
    });

    it("o “@” não repete o que a página já mostra nem o que já se trouxe", async () => {
      const ler = await comAPastaPorLer();
      for (let i = 0; i < 2; i++) {
        await digitar(campo()!, "Não me perca @muro baixo");
        await tecla("Enter", {}, campo()!);
        await calma(20);
      }
      await ler();
      expect(doTrabalho()!.blocos.filter((b) => b.tipo === "aparece")).toHaveLength(1);
    });
  });

  it("em “Neste trabalho”, o “@” do “+ Anotar” traz uma anotação de uma obra", async () => {
    await abrir();
    await abrirAColuna();
    await m.clicar(botao("Anotar neste trabalho"));
    await digitar(document.body.querySelector<HTMLTextAreaElement>(".an-nova textarea")!, "@muro baixo");
    await tecla("Enter");
    await calma(20);
    expect(pagina("p-artigo").blocos.at(-1)).toMatchObject({ tipo: "aparece", anotacao: "b1" });
  });

  it("a página vazia mostra “Nenhuma anotação ainda”, e a primeira anotação faz a página", async () => {
    await abrir({ mexer: (x) => void (x.paginas = x.paginas.filter((q) => q.codigo !== "p-artigo")) });
    await abrirAColuna();
    expect(coluna()!.textContent).toContain("Nenhuma anotação ainda");
    await m.clicar(botao("Anotar neste trabalho"));
    await digitar(document.body.querySelector<HTMLTextAreaElement>(".an-nova textarea")!, "A primeira");
    await tecla("Enter");
    await calma(30);
    expect(coluna()!.textContent).not.toContain("Nenhuma anotação ainda");
    const nova = [...loja.atual()!.values()].find((q) => q.dono.tipo === "trabalho")!;
    expect(nova.blocos.map(letras)).toEqual(["A primeira"]);
    expect(nova.dono).toMatchObject({ arquivo: e.trabalhos.artigo.arquivo });
  });

  it("“Anotações”, no ⋯ das Referências, abre a página da obra; a que está só no trabalho vai para a Biblioteca, com “Desfazer”", async () => {
    await abrir({
      mexer: (x) => {
        const refs = x.trabalhos.artigo.trabalho.documento.referencias;
        refs.push({ ...refs[0], id: "so-daqui", titulo: "Uma obra só daqui", autores: [{ sobrenome: "Prado", prenomes: "Lia" }], biblioteca: { codigo: "so-daqui", revisao: 1, soNesteTrabalho: true } } as (typeof refs)[number]);
      },
    });
    const { bibliotecaDaPessoa } = await import("../biblioteca/guardada");
    const quantas = bibliotecaDaPessoa.atual()!.obras.length;
    await tecla("r", { altKey: true }, document.body);
    await calma(20);
    await m.clicar(todos(".obra-da-gaveta__resumo").find((b) => b.textContent!.includes("Prado"))!);
    const cartao = todos("button").filter((b) => nome(b) === "Mais ações de Uma obra só daqui")[0];
    await m.clicar(cartao);
    await m.clicar(linha("Anotações"));
    await calma(30);
    expect(botao(/^Página: /).textContent).toMatch(/^Prado/);
    expect(bibliotecaDaPessoa.atual()!.obras).toHaveLength(quantas + 1);
    expect(avisos()[0]).toContain("A obra foi para a Biblioteca");
    await m.clicar(todos("button").find((b) => b.textContent === "Desfazer")!);
    await calma(20);
    expect(bibliotecaDaPessoa.atual()!.obras).toHaveLength(quantas);
  });
});

describe("o pop-up “Anotar lendo” (R15e)", () => {
  const ligar = async () => {
    const { atenderOPopUp } = await import("../anotacoes/lendo/principal");
    const { canalDeTeste } = await import("../anotacoes/lendo/canal");
    const { abrirOCorreio } = await import("../anotacoes/lendo/conversa");
    const canais = canalDeTeste();
    vi.spyOn(window, "open").mockReturnValue(null);
    const parar = atenderOPopUp(undefined, canais.principal);
    const correio = abrirOCorreio(canais["pop-up"], {});
    return { correio, abertura: async () => (await correio.perguntar("ola", { rascunhos: [] })).abertura, parar: () => (parar(), correio.desligar(), vi.restoreAllMocks()) };
  };
  const artigo = () => ({ arquivo: e.trabalhos.artigo.arquivo, criadoEm: e.trabalhos.artigo.trabalho.criadoEm, nome: e.trabalhos.artigo.trabalho.nome });

  it("na coluna, à esquerda do ✕, abre no que ela mostra: o trabalho ou a obra, sempre com o trabalho", async () => {
    await abrir();
    const l = await ligar();
    await abrirAColuna();
    const nomes = todos(".an-coluna button").map(nome);
    expect(nomes.indexOf("Fechar as Anotações")).toBe(nomes.indexOf("Anotar lendo") + 1);
    await m.clicar(botao("Anotar lendo", ".an-coluna"));
    expect(await l.abertura()).toEqual({ alvo: { tipo: "trabalho", trabalho: artigo() }, trabalho: artigo() });
    await irPara(/^IEU/);
    await m.clicar(botao("Anotar lendo", ".an-coluna"));
    expect(await l.abertura()).toMatchObject({ alvo: { tipo: "obra", obra: { codigo: e.obra("ieu").codigo } }, trabalho: artigo() });
    l.parar();
  });
  it("vinte seguidas, com a coluna aberta e alguém escrevendo nela: as vinte entram uma vez, nada some e o trabalho não muda", async () => {
    await abrir();
    const l = await ligar();
    await abrirAColuna();
    await act(async () => void (daColuna().commands.setTextSelection(daColuna().state.doc.content.size), daColuna().view.focus()));
    const [antes, doTrabalho] = [pagina("p-artigo").blocos.map((b) => b.codigo), texto()];
    for (let i = 0; i < 20; i++) {
      const indo = l.correio.perguntar("salvar", { anotacao: { codigo: `a-v${i}`, alvo: { tipo: "obra", obra: e.obra("ieu") }, tipo: "citacao", texto: [{ texto: `Trecho ${i}.` }], tambemEm: artigo() }, abrir: false });
      await escrever(daColuna(), "z");
      await act(async () => void (await indo));
    }
    await calma(20);
    const depois = pagina("p-artigo").blocos;
    expect(antes.filter((c) => !depois.some((b) => b.codigo === c))).toEqual([]);
    expect(depois.filter((b) => b.tipo === "aparece" && b.anotacao.startsWith("a-v"))).toHaveLength(20);
    expect(pagina("p-ieu").blocos.filter((b) => b.codigo.startsWith("a-v"))).toHaveLength(20);
    expect(daColuna().getText()).toContain("z".repeat(20));
    for (let i = 0; i < 20; i++) expect(daColuna().getText().split(`Trecho ${i}.`)).toHaveLength(2);
    expect(texto()).toEqual(doTrabalho);
    l.parar();
  });
});

describe("importar (R15f)", () => {
  it("com a coluna aberta e alguém escrevendo nela: o que entra aparece na hora, nada some, e “Desfazer” deixa o que se escreveu", async () => {
    await abrir();
    await abrirAColuna();
    await irPara(/^IEU/);
    const { importarPaginas } = await import("../anotacoes/importar");
    const { lerParaImportar } = await import("../anotacoes/trazer");
    const { bibliotecaDaPessoa } = await import("../biblioteca/guardada");
    const lidas = await lerParaImportar([{ nome: "x.md", bytes: new TextEncoder().encode("# Relatório\n\n> Trecho que chegou. (p. 9)\n\nTexto que chegou.\n") }]);
    if ("erro" in lidas) throw new Error(lidas.erro);
    await act(async () => void (daColuna().commands.setTextSelection(daColuna().state.doc.content.size), daColuna().view.focus()));
    const [antes, doTrabalho] = [pagina("p-ieu").blocos.map((b) => b.codigo), texto()];
    await escrever(daColuna(), "escrito antes ");
    const indo = importarPaginas({ biblioteca: bibliotecaDaPessoa, anotacoes: loja }, [{ pagina: lidas.paginas[0], destino: { tipo: "obra", obra: e.obra("ieu") } }], []);
    await escrever(daColuna(), "durante ");
    const r = await act(async () => await indo);
    await escrever(daColuna(), "depois");
    await calma(20);
    if (!r.ok) throw new Error(r.erro);
    for (const t of ["Trecho que chegou.", "Texto que chegou.", "escrito antes durante depois"]) expect([t, daColuna().getText().split(t).length]).toEqual([t, 2]);
    expect(antes.filter((c) => !pagina("p-ieu").blocos.some((b) => b.codigo === c))).toEqual([]);
    expect(texto()).toEqual(doTrabalho);
    await act(async () => void (await r.desfazer!()));
    await calma(20);
    expect(daColuna().getText()).not.toContain("que chegou");
    expect(daColuna().getText()).toContain("escrito antes durante depois");
  });
});

describe("“Usar no texto”", () => {
  it("entra onde o cursor estava, com o foco no texto; um Ctrl+Z desfaz, e a anotação não muda; depois, “No texto” e “Usar de novo”", async () => {
    await abrir();
    await cursor(doTexto(), "passa");
    await abrirAColuna();
    const antes = JSON.stringify(pagina("p-ieu"));
    await usar();
    expect(texto()[0]).toBe(`A praça organiza quem passa “${TRECHO}” [c].`);
    expect(citacoes()[0]).toMatchObject({ tipo: "parenteses", obras: [{ localizador: { tipo: "pagina", valor: "31" } }] });
    expect(document.activeElement).toBe(doTexto().view.dom);
    expect(doTexto().state.selection.$from.nodeBefore?.type.name).toBe("citacao");
    await depoisDaPausa();
    expect(todos(".an-coluna .an-marca__no-texto")).toHaveLength(1);
    await tecla("z", { ctrlKey: true });
    expect(texto()[0]).toBe("A praça organiza quem passa.");
    expect(JSON.stringify(pagina("p-ieu"))).toBe(antes);
    await depoisDaPausa();
    expect(todos(".an-coluna .an-marca__no-texto")).toHaveLength(0);
  });

  it("com o cursor da coluna no meio de uma anotação, o lugar continua sendo o do texto; nada selecionado some", async () => {
    await abrir();
    await cursor(doTexto(), "A ", "praça");
    await abrirAColuna();
    await cursor(daColuna(), "Ideia central");
    await usar();
    expect(texto()[0]).toBe(`A praça “${TRECHO}” [c] organiza quem passa.`);
  });

  it("no título do começo do texto (R14h), entra como em qualquer título, e um Ctrl+Z o devolve como era", async () => {
    await abrir({
      mexer: (x) => {
        const d = x.trabalhos.artigo.trabalho.documento;
        d.dados.titulo = "Os bancos da praça";
        d.blocos.unshift({ tipo: "titulo", nivel: 1, trechos: [{ texto: "Os bancos da praça" }], doTrabalho: true } as Bloco);
      },
    });
    const antes = JSON.stringify(doTexto().getJSON());
    expect(antes).toContain('"doTrabalho":true');
    await cursor(doTexto(), "Os bancos");
    await abrirAColuna();
    await usar();
    expect(texto()[0]).toBe(`Os bancos “${TRECHO}” [c] da praça`);
    await tecla("z", { ctrlKey: true });
    expect(JSON.stringify(doTexto().getJSON())).toBe(antes);
  });

  it("no campo de uma nota aberta, entra na nota", async () => {
    await abrir({ blocos: [p("Com nota", { texto: "", nota: { trechos: [{ texto: "Ver" }] } }, ".")] });
    await act(async () => void todos(".ProseMirror [aria-label^='Nota de rodapé']")[0].click());
    await calma(30);
    const daNota = () => document.body.querySelector(".janelinha-da-nota .ProseMirror") as unknown as { editor: Editor };
    expect(daNota()).not.toBeNull();
    await act(async () => void daNota().editor.commands.focus("end"));
    await abrirAColuna();
    await act(async () => void todos(".an-marca__usar")[0].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })));
    await usar();
    expect(daNota().editor.state.doc.textContent).toContain(`Ver “${TRECHO}”`);
    expect(texto()[0]).toBe("Com nota.");
  });

  it("uma obra que só está na Biblioteca entra no trabalho; a que não está em lugar nenhum tem o botão apagado", async () => {
    await abrir({
      mexer: (x) => {
        const doc = x.trabalhos.artigo.trabalho.documento;
        doc.referencias = doc.referencias.filter((r) => !r.titulo.startsWith("Relatório"));
        const minhas = x.paginas.find((q) => q.codigo === "p-artigo")!;
        minhas.blocos.push({ codigo: "s1", tipo: "citacao", obra: { codigo: "sumiu", nome: { autores: "Sumida", ano: "1999", titulo: "Que sumiu" } }, trecho: [{ texto: "Sem a obra." }] } as never);
      },
    });
    await cursor(doTexto(), "O fim");
    await abrirAColuna();
    const apagado = todos(".an-marca__usar").at(-1)!;
    expect(apagado.getAttribute("aria-disabled")).toBe("true");
    expect(apagado.getAttribute("data-dica")).toBe("Esta obra não está mais na Biblioteca");
    const t = texto();
    await m.clicar(apagado);
    expect(texto()).toEqual(t);
    await usar(0);
    expect(texto()[1]).toContain(TRECHO);
    // A referência entrou ligada à da Biblioteca: a coluna Referências a mostra.
    await tecla("r", { altKey: true }, document.body);
    await calma(20);
    expect(document.body.querySelector(".gaveta")!.textContent).toMatch(/Instituto de Estudos Urbanos/);
  });

  it("uma citação ainda aberta fecha antes, com a página já digitada", async () => {
    await abrir();
    await act(async () => void doTexto().chain().focus("end").insertContent(" ").run());
    await escrever(doTexto(), "@almeida");
    await tecla("Enter");
    await escrever(doTexto(), ", 12");
    await abrirAColuna();
    await irPara("Neste trabalho");
    await usar(0);
    expect(citacoes()).toHaveLength(2);
    expect(citacoes()[0]).toMatchObject({ obras: [{ localizador: { tipo: "pagina", valor: "12" } }] });
    expect(citacoes()[1]).toMatchObject({ obras: [{ localizador: { tipo: "pagina", valor: "31" } }] });
  });

  it("o trecho de outra obra: a janelinha guarda de quem ele é, e no texto sai a citação de citação", async () => {
    await abrir();
    await abrirAColuna();
    await irPara(/^IEU/);
    const bloco = () => daColuna().view.dom.querySelectorAll<HTMLElement>(".an-citacao")[1];
    await act(async () => void bloco().dispatchEvent(new MouseEvent("mousemove", { bubbles: true })));
    await act(async () => void daColuna().commands.setTextSelection(daColuna().view.posAtDOM(bloco().querySelector(".an-citacao__trecho")!, 0)));
    await act(async () => daColuna().view.focus());
    await calma(20);
    await m.clicar(botao("Opções do bloco"));
    await m.clicar(linha("De outra obra…"));
    await calma(20);
    const campo = () => document.body.querySelector<HTMLInputElement>("[role=dialog] input[role=combobox]")!;
    expect(botao("Salvar", "[role=dialog]").disabled).toBe(true);
    await digitar(campo(), "CNDH, 2019");
    expect(document.body.querySelector("[role=dialog]")!.textContent).toContain("Na norma · APA");
    await m.clicar(botao("Salvar", "[role=dialog]"));
    await calma(20);
    expect(pagina("p-ieu").blocos.find((b) => b.codigo === "a4")).toMatchObject({ original: "CNDH, 2019", localizador: { valor: "31" } });
    expect(bloco().querySelector(".an-marca__original")!.textContent).toBe("de CNDH (2019)");
    await cursor(doTexto(), "passa");
    await m.clicar(bloco().querySelector<HTMLElement>(".an-marca__usar")!);
    await calma(20);
    expect(citacoes()[0]).toMatchObject({ tipo: "apud", direta: true, original: "CNDH, 2019", obra: { localizador: { valor: "31" } } });
    expect(citacoes()[0].referenciaOriginal).toBeUndefined();
  });
});

describe("os trechos anotados no “@”", () => {
  it("“@ieu” e Enter cita como sempre; com a seta, o Enter usa o trecho no lugar do que foi digitado", async () => {
    await abrir();
    await cursor(doTexto(), "passa");
    await escrever(doTexto(), " @ieu");
    await calma(20);
    expect(linhas().map((l) => l.textContent)).toEqual([
      "Instituto de Estudos Urbanos (2024)Relatório sobre o uso das praças do centro",
      expect.stringMatching(/^Os bancos com divisória.*IEU, 2024, p\. 32$/),
      expect.stringMatching(/^A retirada dos bebedouros.*IEU, 2024, p\. 31$/),
      expect.stringMatching(/^A existência de uma única.*IEU, 2024$/),
      "Nova obra",
    ]);
    await tecla("Enter");
    expect(texto()[0]).toBe("A praça organiza quem passa [c].");
    await tecla("Escape");
    await tecla("z", { ctrlKey: true });
    await tecla("Escape");
    await act(async () => void doTexto().commands.setContent(doTexto().getJSON()));
    await cursor(doTexto(), "O fim");
    await escrever(doTexto(), " @ieu 31");
    await calma(20);
    // Os daquela página vêm antes.
    expect(linhas()[1].textContent).toMatch(/^A retirada/);
    await tecla("ArrowDown");
    expect(document.body.querySelector(".arroba-na-norma")!.textContent).toContain("Entra na frase, entre aspas");
    await tecla("Enter");
    await calma(20);
    expect(texto()[1]).toBe(`O fim “${TRECHO}” [c].`);
    await tecla("z", { ctrlKey: true });
    expect(texto()[1]).toBe("O fim @ieu 31.");
  });

  it("no “;” e em quem não anotou nada, a lista só tem obras", async () => {
    await abrir({ mexer: (x) => void (x.paginas = []) });
    await cursor(doTexto(), "passa");
    await escrever(doTexto(), " @ieu");
    await calma(20);
    expect(linhas()).toHaveLength(2);
    expect(document.body.querySelector(".arroba-na-norma__pilha")).toBeNull();
  });
});

describe("o que é do trabalho e o que é da anotação", () => {
  it("Ctrl+B, Ctrl+I e Ctrl+U na coluna formatam a anotação; o botão da barra continua sendo o do trabalho", async () => {
    await abrir();
    await cursor(doTexto(), "A ", "praça");
    await abrirAColuna();
    await cursor(daColuna(), "Ideia ", "central");
    for (const k of ["b", "i", "u"]) await tecla(k, { ctrlKey: true });
    const f1 = pagina("p-artigo").blocos[0] as unknown as { texto: { texto: string; marcas?: string[] }[] };
    expect(f1.texto.find((t: { texto: string }) => t.texto === "central")!.marcas).toEqual(expect.arrayContaining(["negrito", "italico", "sublinhado"]));
    expect(JSON.stringify(doTexto().getJSON())).not.toContain("marks");
    const guardada = JSON.stringify(pagina("p-artigo"));
    await m.clicar(botao(/^Negrito/));
    expect(JSON.stringify(doTexto().getJSON())).toContain("bold");
    expect(JSON.stringify(pagina("p-artigo"))).toBe(guardada);
  });

  it("os atalhos de escrever do trabalho não mexem na anotação nem no texto quando o cursor está na coluna", async () => {
    await abrir();
    await cursor(doTexto(), "passa");
    await abrirAColuna();
    await cursor(daColuna(), "Ideia central");
    const antes = { texto: JSON.stringify(doTexto().getJSON()), anotacoes: JSON.stringify([...loja.atual()!]) };
    for (const k of ["n", "t", "f", "c", "l", "h"]) await tecla(k, { altKey: true }, daColuna().view.dom);
    for (const k of ["1", "2", "3"]) await tecla(k, { ctrlKey: true, altKey: true, code: `Digit${k}` }, daColuna().view.dom);
    await calma(20);
    expect(JSON.stringify(doTexto().getJSON())).toBe(antes.texto);
    expect(JSON.stringify([...loja.atual()!])).toBe(antes.anotacoes);
  });

  it("Inserir e o tipo do bloco, com o cursor na coluna, são do trabalho", async () => {
    await abrir();
    await cursor(doTexto(), "O fim");
    await abrirAColuna();
    await cursor(daColuna(), "Ideia central");
    const anotacoes = JSON.stringify([...loja.atual()!]);
    await m.clicar(todos("[role=menubar] [role=menuitem]").find((b) => b.textContent === "Inserir")!);
    await m.clicar(linha(/^Quebra de página/));
    expect(doTexto().state.doc.childCount).toBeGreaterThan(2);
    expect(JSON.stringify([...loja.atual()!])).toBe(anotacoes);
  });

  it("Ctrl+Z e Ctrl+Y são de quem tem o cursor; “Editar › Desfazer” e o botão são sempre do trabalho", async () => {
    await abrir();
    await cursor(doTexto(), "O fim");
    await escrever(doTexto(), " da praça");
    await abrirAColuna();
    await cursor(daColuna(), "Ideia central");
    await escrever(daColuna(), " mesmo");
    const f1 = () => letras(pagina("p-artigo").blocos[0]);
    expect(f1()).toMatch(/^Ideia central mesmo/);
    await tecla("z", { ctrlKey: true });
    expect(f1()).toMatch(/^Ideia central:/);
    expect(texto()[1]).toBe("O fim da praça.");
    await tecla("y", { ctrlKey: true });
    expect(f1()).toMatch(/^Ideia central mesmo/);
    // Sem mais nada para desfazer na anotação, o do trabalho também não anda.
    for (let i = 0; i < 4; i++) await tecla("z", { ctrlKey: true });
    expect(texto()[1]).toBe("O fim da praça.");
    await m.clicar(botao(/^Desfazer/, ".md-barra"));
    expect(texto()[1]).toBe("O fim.");
    expect(f1()).toMatch(/^Ideia central:/);
    await cursor(doTexto(), "O fim");
    await tecla("y", { ctrlKey: true });
    expect(texto()[1]).toBe("O fim da praça.");
    expect(f1()).toMatch(/^Ideia central:/);
  });

  it("escrever na coluna não muda o trabalho: ele continua salvo, com as mesmas palavras; salvar espera os dois", async () => {
    await abrir();
    await calma(50);
    const antes = salvo();
    const palavras = () => document.body.querySelector(".md-estado")!.textContent;
    const estado = palavras();
    await abrirAColuna();
    await cursor(daColuna(), "Ideia central");
    await escrever(daColuna(), " e mais dez palavras que não são do trabalho");
    expect(palavras()).toBe(estado);
    expect(palavras()).toContain("Salvo");
    await calma(1500);
    expect(salvo()).toBe(antes);
    await loja.gravando();
    expect(localStorage.getItem("apud:anotacoes-da-previa:p-artigo.apudanotacoes") ?? Object.entries(localStorage).filter(([k]) => k.includes("anotacoes")).map(([, v]) => v).join()).toContain("e mais dez palavras");
  });

  it("Localizar e “Substituir” procuram só no trabalho", async () => {
    await abrir({ blocos: [p("Ideia do texto."), p("Outra ideia.")] });
    await abrirAColuna();
    await cursor(daColuna(), "Ideia central");
    await tecla("f", { ctrlKey: true });
    await calma(20);
    const campo = todos<HTMLInputElement>("input").find((i) => /^Localizar/.test(nome(i)))!;
    await digitar(campo, "ideia");
    await calma(300);
    expect(campo.closest("[role=search], [role=dialog], form, div")!.parentElement!.textContent).toMatch(/2/);
    expect(document.querySelectorAll(".an-coluna [class*=localiz]")).toHaveLength(0);
  });

  it("renomear o trabalho com a coluna aberta não solta a página dele", async () => {
    await abrir();
    await abrirAColuna();
    const campo = document.body.querySelector<HTMLInputElement>("#nome-do-trabalho")!;
    await act(async () => campo.focus());
    await digitar(campo, "Outro nome");
    await tecla("Enter");
    await calma(400);
    expect(pagina("p-artigo").dono).toMatchObject({ nome: "Outro nome", arquivo: "Outro nome.apud" });
    expect(botao(/^Página: /).textContent).toBe("Neste trabalho");
    await cursor(daColuna(), "Ideia central");
    await escrever(daColuna(), " de novo");
    expect(letras(pagina("p-artigo").blocos[0])).toMatch(/^Ideia central de novo/);
    expect([...loja.atual()!.values()].filter((q) => q.dono.tipo === "trabalho")).toHaveLength(1);
  });
});
