// @vitest-environment jsdom
// A janela "Novo trabalho" (R6g): a lista única de tipos com "Página em branco" (R3g-4), as seções do tipo como títulos (17e-C),
// vários autores, só o título obrigatório, tudo pelo teclado, e o que ela lembra do último trabalho.

import { act } from "react";
import { describe, expect, it } from "vitest";
import type { Trabalho } from "../../arquivos/formato";
import { textoDe } from "../../documento/lista";
import { modeloEmbutido } from "../../modelos/embutidos";
import { montagem } from "../../pecas/montar-no-teste";
import JanelaNovoTrabalho from "./JanelaNovoTrabalho";
import { CHAVE_DO_NOVO_TRABALHO, lerLembrancaDoNovoTrabalho, lerNomesDeAutor, type Armazem } from "./lembrancas";

const armazemVazio = (): Armazem & { dados: Map<string, string> } => {
  const dados = new Map<string, string>();
  return { dados, getItem: (c) => dados.get(c) ?? null, setItem: (c, v) => void dados.set(c, v) };
};

describe("a janela Novo trabalho", () => {
  const m = montagem();
  const doc = () => document.body;
  const botao = (nome: string) => Array.from(doc().querySelectorAll("button")).find((b) => b.textContent?.trim() === nome || b.getAttribute("aria-label") === nome) as HTMLButtonElement | undefined;
  const campo = (id: string) => doc().querySelector<HTMLInputElement>(`#${id}`)!;
  const escrever = async (el: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const autores = () => Array.from(doc().querySelectorAll<HTMLInputElement>("input[data-autor]"));
  const tecla = (alvo: Element, key: string) => m.tecla(alvo, key);
  const itensDaLista = () => Array.from(doc().querySelectorAll('[role="option"], [role="menuitemradio"], [role="menuitem"]')).map((i) => i.textContent?.trim());
  const escolherNaLista = async (idDoCampo: string, nome: string) => {
    await tecla(campo(idDoCampo), "ArrowDown");
    const item = Array.from(doc().querySelectorAll<HTMLElement>('[role="option"], [role="menuitemradio"], [role="menuitem"]')).find((i) => i.textContent?.trim() === nome);
    expect(item, `a opção ${nome}`).toBeTruthy();
    await m.clicar(item!);
  };
  const abrir = async (props: Partial<Parameters<typeof JanelaNovoTrabalho>[0]> = {}) => {
    const armazem = props.armazem ?? armazemVazio();
    const criados: Trabalho[] = [];
    const cancelados: number[] = [];
    await m.desenhar(<JanelaNovoTrabalho aoCriar={(t) => criados.push(t)} aoCancelar={() => cancelados.push(1)} armazem={armazem} {...props} />);
    return { armazem: armazem as ReturnType<typeof armazemVazio>, criados, cancelados };
  };

  it("o tipo é a lista única, na ordem, com “Página em branco” primeiro e marcada", async () => {
    await abrir();
    expect(campo("cm-tipo").value).toBe("Página em branco");
    await tecla(campo("cm-tipo"), "ArrowDown");
    expect(itensDaLista()).toEqual(["Página em branco", "Artigo", "Trabalho de disciplina", "Estudo de caso", "Relato de experiência", "Relatório de estágio", "Projeto de pesquisa", "Resenha", "Fichamento", "TCC (monografia)"]);
  });

  it("a folha mostra as seções do tipo escolhido, e a “Página em branco” não mostra nenhuma", async () => {
    await abrir();
    const nomes = () => Array.from(doc().querySelectorAll(".cm-folha__nome")).map((n) => n.textContent);
    expect(nomes()).toEqual([]);
    await escolherNaLista("cm-tipo", "Resenha");
    expect(nomes()).toEqual(["Referência da obra", "Apresentação", "Resumo do conteúdo", "Análise crítica", "Indicação"]);
    expect(doc().querySelector(".cm-folha")?.getAttribute("aria-label")).toContain("Referência da obra");
  });

  it("o título que se escreve aparece na folha", async () => {
    await abrir();
    expect(doc().querySelector(".cm-folha__titulo")?.textContent).toBe("Título do trabalho");
    await escrever(campo("cm-titulo"), "Meu trabalho");
    expect(doc().querySelector(".cm-folha__titulo")?.textContent).toBe("Meu trabalho");
  });

  // R8f: o artigo em ABNT começa com o título e os autores no alto do texto; a folha mostra os autores, como sai no PDF.
  it("no artigo em ABNT, a folha mostra os autores embaixo do título; no TCC e na APA, não", async () => {
    await abrir({ modeloInicial: modeloEmbutido("ABNT") });
    const autoresNaFolha = () => doc().querySelector(".cm-folha__autores")?.textContent ?? null;
    await escolherNaLista("cm-tipo", "Artigo");
    expect(autoresNaFolha()).toBe("Autor");
    await escrever(autores()[0], "Maria da Silva");
    expect(autoresNaFolha()).toBe("Maria da Silva");
    expect(doc().querySelector(".cm-folha")?.getAttribute("aria-label")).toContain("o título e os autores no alto da página");
    await escolherNaLista("cm-tipo", "TCC (monografia)");
    expect(autoresNaFolha()).toBeNull();
    m.desmontar();
    await abrir({ modeloInicial: modeloEmbutido("APA") });
    await escolherNaLista("cm-tipo", "Artigo");
    expect(autoresNaFolha()).toBeNull();
  });

  it("o trabalho criado traz as seções do tipo como títulos, sem as dicas", async () => {
    const { criados } = await abrir();
    await escolherNaLista("cm-tipo", "Resenha");
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await m.clicar(botao("Criar")!);
    expect(criados).toHaveLength(1);
    expect(criados[0].documento.dados.tipo).toBe("resenha");
    const titulos = textoDe(criados[0].documento).flatMap((b) => (b.tipo === "titulo" ? [b] : []));
    expect(titulos.map((t) => t.trechos.map((x) => ("texto" in x ? x.texto : "")).join(""))).toEqual(["Referência da obra", "Apresentação", "Resumo do conteúdo", "Análise crítica", "Indicação"]);
    expect(titulos.every((t) => !("dica" in t))).toBe(true);
  });

  it("a “Página em branco” cria um trabalho sem tipo e sem seções", async () => {
    const { criados } = await abrir();
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await m.clicar(botao("Criar")!);
    expect(criados[0].documento.dados.tipo).toBe("semTipo");
    expect(textoDe(criados[0].documento).filter((b) => b.tipo === "titulo")).toEqual([]);
  });

  it("só o título é obrigatório: sem ele não cria, diz o que falta e põe o cursor nele; sem autor cria", async () => {
    const { criados } = await abrir();
    await m.clicar(botao("Criar")!);
    expect(criados).toHaveLength(0);
    expect(doc().querySelector("#cm-erro-do-titulo")?.textContent).toBe("Escreva o título do trabalho.");
    expect(document.activeElement).toBe(campo("cm-titulo"));
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await m.clicar(botao("Criar")!);
    expect(criados).toHaveLength(1);
    expect(criados[0].documento.dados.autores).toEqual([]);
  });

  it("vários autores: “+ Autor” põe o cursor no campo novo, e o ✕ tira o autor", async () => {
    const { criados } = await abrir();
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await escrever(autores()[0], "Maria Silva");
    await m.clicar(botao("Autor")!);
    expect(autores()).toHaveLength(2);
    expect(document.activeElement).toBe(autores()[1]);
    await escrever(autores()[1], "João Souza");
    await m.clicar(botao("Autor")!);
    await escrever(autores()[2], "Ana Lima");
    await m.clicar(botao("Tirar o autor 2")!);
    expect(autores().map((a) => a.value)).toEqual(["Maria Silva", "Ana Lima"]);
    await m.clicar(botao("Criar")!);
    expect(criados[0].documento.dados.autores).toEqual(["Maria Silva", "Ana Lima"]);
  });

  it("um campo de autor vazio não vira autor", async () => {
    const { criados } = await abrir();
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await escrever(autores()[0], "Maria Silva");
    await m.clicar(botao("Autor")!);
    await m.clicar(botao("Criar")!);
    expect(criados[0].documento.dados.autores).toEqual(["Maria Silva"]);
  });

  it("pelo teclado: Enter no título cria, e Enter num campo de lista fechada também", async () => {
    const { criados } = await abrir();
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await act(async () => {
      campo("cm-titulo").focus();
      campo("cm-titulo").form!.requestSubmit();
    });
    expect(criados).toHaveLength(1);
  });

  it("Enter no campo do tipo, com a lista fechada, cria; com a lista aberta, escolhe e fecha", async () => {
    const { criados } = await abrir();
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await tecla(campo("cm-tipo"), "ArrowDown");
    expect(doc().querySelector('[role="listbox"], [role="menu"]')).toBeTruthy();
    await tecla(campo("cm-tipo"), "Enter");
    expect(criados).toHaveLength(0);
    await tecla(campo("cm-tipo"), "Enter");
    expect(criados).toHaveLength(1);
  });

  it("Cancelar fecha a janela sem criar nada", async () => {
    const { criados, cancelados } = await abrir();
    await m.clicar(botao("Cancelar")!);
    expect(cancelados).toHaveLength(1);
    expect(criados).toHaveLength(0);
  });

  it("abre com o foco no título", async () => {
    await abrir();
    expect(document.activeElement).toBe(campo("cm-titulo"));
  });

  it("lembra o tipo, o modelo e o idioma do último trabalho; o autor vem vazio, e os nomes viram sugestões (R18a)", async () => {
    const armazem = armazemVazio();
    const primeira = await abrir({ armazem });
    await escolherNaLista("cm-tipo", "Resenha");
    await escolherNaLista("cm-idioma", "Inglês");
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await escrever(autores()[0], "Maria Silva");
    await m.clicar(botao("Autor")!);
    await escrever(autores()[1], "João Souza");
    await m.clicar(botao("Criar")!);
    expect(primeira.criados).toHaveLength(1);
    expect(lerLembrancaDoNovoTrabalho(armazem)).toMatchObject({ tipo: "resenha", idioma: "en", modelo: "abnt" });
    expect(lerNomesDeAutor(armazem)).toEqual(["Maria Silva", "João Souza"]);
    expect(armazem.dados.has(CHAVE_DO_NOVO_TRABALHO)).toBe(true);

    await m.desenhar(<div />);
    await abrir({ armazem });
    expect(campo("cm-tipo").value).toBe("Resenha");
    expect(campo("cm-idioma").value).toBe("Inglês");
    expect(autores().map((a) => a.value)).toEqual([""]);
    expect(campo("cm-titulo").value).toBe("");
  });

  // R18a: o campo do autor vazio, com os nomes já usados.
  const sugeridos = () => Array.from(doc().querySelectorAll('[role="option"]')).map((o) => o.textContent);
  const comNomes = async (nomes: string[], props: Parameters<typeof abrir>[0] = {}) => {
    const armazem = armazemVazio();
    armazem.setItem(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ nomes }));
    const r = await abrir({ armazem, ...props });
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await act(async () => autores()[0].focus());
    return { ...r, armazem };
  };
  /** O Enter do navegador: se ninguém o segurou, ele envia o formulário. */
  const enter = async (el: HTMLInputElement) =>
    act(async () => {
      if (el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))) el.form!.requestSubmit();
    });

  it("ao entrar no campo do autor, os nomes aparecem e nenhum vem marcado: o Enter cria o trabalho com o que está escrito", async () => {
    const { criados } = await comNomes(["Maria Silva", "João Souza"]);
    expect(sugeridos()).toEqual(["Maria Silva", "João Souza"]);
    expect(doc().querySelector('[role="option"][aria-selected="true"]')).toBeNull();
    await escrever(autores()[0], "Mar");
    expect(sugeridos()).toEqual(["Maria Silva"]);
    await enter(autores()[0]);
    expect(criados).toHaveLength(1);
    expect(criados[0].documento.dados.autores).toEqual(["Mar"]);
  });

  it("a ↓ marca um nome, e aí o Enter o escolhe sem criar; o Enter seguinte cria", async () => {
    const { criados, armazem } = await comNomes(["Maria Silva", "João Souza"]);
    await tecla(autores()[0], "ArrowDown");
    await tecla(autores()[0], "ArrowDown");
    const marcada = doc().querySelector('[role="option"][aria-selected="true"]')!;
    expect(marcada.textContent).toBe("João Souza");
    expect(autores()[0].getAttribute("aria-activedescendant")).toBe(marcada.id);
    await enter(autores()[0]);
    expect(criados).toHaveLength(0);
    expect(autores()[0].value).toBe("João Souza");
    expect(sugeridos()).toEqual([]);
    expect(document.activeElement).toBe(autores()[0]);
    await enter(autores()[0]);
    expect(criados[0].documento.dados.autores).toEqual(["João Souza"]);
    expect(lerNomesDeAutor(armazem)).toEqual(["João Souza", "Maria Silva"]);
  });

  it("o Esc fecha só a lista; o seguinte, a janela", async () => {
    const { cancelados } = await comNomes(["Maria Silva"]);
    await tecla(autores()[0], "Escape");
    expect(sugeridos()).toEqual([]);
    expect(cancelados).toHaveLength(0);
    await tecla(autores()[0], "Escape");
    expect(cancelados).toHaveLength(1);
  });

  it("o nome que já está em outro campo não é sugerido, e o × esquece um nome sem fechar a lista", async () => {
    const { armazem } = await comNomes(["Maria Silva", "João Souza", "Ana Reis"]);
    await escrever(autores()[0], "Maria Silva");
    await m.clicar(botao("Autor")!);
    expect(document.activeElement).toBe(autores()[1]);
    expect(sugeridos()).toEqual(["João Souza", "Ana Reis"]);
    const x = botao("Esquecer João Souza")!;
    const mouse = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    await act(async () => void x.dispatchEvent(mouse));
    expect(mouse.defaultPrevented).toBe(true);
    await m.clicar(x);
    expect(sugeridos()).toEqual(["Ana Reis"]);
    expect(autores()[1].value).toBe("");
    expect(lerNomesDeAutor(armazem)).toEqual(["Maria Silva", "Ana Reis"]);
    await m.clicar(doc().querySelector('[role="option"]')!);
    expect(autores().map((a) => a.value)).toEqual(["Maria Silva", "Ana Reis"]);
  });

  it("“Criar fichamento…” (R15f): o tipo e o título já escritos, o que ele traz, e o tipo e o modelo lembrados ficam", async () => {
    const armazem = armazemVazio();
    armazem.setItem(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ tipo: "artigo", modelo: modeloEmbutido("APA").identificacao.id, autores: ["Ana Silva"] }));
    const comeco = { tipo: "fichamento" as const, titulo: "Fichamento: Ética", completar: (t: Trabalho): Trabalho => ({ ...t, nome: `${t.nome} (com as anotações)` }) };
    const { criados } = await abrir({ armazem, comeco });
    expect([campo("cm-tipo").value, campo("cm-titulo").value]).toEqual(["Fichamento", "Fichamento: Ética"]);
    await escrever(autores()[0], "Bruno Costa");
    await m.clicar(botao("Criar")!);
    expect(criados).toHaveLength(1);
    expect(criados[0].nome).toBe("Fichamento: Ética (com as anotações)");
    expect(criados[0].documento.dados.tipo).toBe("fichamento");
    expect(lerLembrancaDoNovoTrabalho(armazem)).toMatchObject({ tipo: "artigo", modelo: modeloEmbutido("APA").identificacao.id });
    expect(lerNomesDeAutor(armazem)).toEqual(["Bruno Costa", "Ana Silva"]);
  });

  it("o modelo que veio da galeria (“Usar este modelo”) vale mais que o lembrado", async () => {
    const armazem = armazemVazio();
    armazem.setItem(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ modelo: "abnt" }));
    const apa = modeloEmbutido("APA");
    const { criados } = await abrir({ armazem, modeloInicial: apa });
    expect(campo("cm-modelo").value).toBe(apa.identificacao.nome);
    await escrever(campo("cm-titulo"), "Meu trabalho");
    await m.clicar(botao("Criar")!);
    expect(criados[0].modelo.identificacao.id).toBe(apa.identificacao.id);
  });
});

// R21: os cartões da primeira vez abrem a janela com o tipo; "Outros tipos", com a lista aberta.
describe("a janela Novo trabalho vinda da primeira vez (R21)", () => {
  const m = montagem();
  const campo = (id: string) => document.querySelector<HTMLInputElement>(`#${id}`)!;

  it.each([
    ["tcc", "TCC (monografia)"],
    ["artigo", "Artigo"],
    ["estagio", "Relatório de estágio"],
    ["disciplina", "Trabalho de disciplina"],
    ["semTipo", "Página em branco"],
  ] as const)("com o tipo %s, abre em “%s” (e não no último usado), com o cursor no título", async (tipo, nome) => {
    const armazem = armazemVazio();
    armazem.setItem(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ tipo: "resenha" }));
    await m.desenhar(<JanelaNovoTrabalho aoCriar={() => {}} aoCancelar={() => {}} armazem={armazem} tipoInicial={tipo} />);
    expect(campo("cm-tipo").value).toBe(nome);
    expect(document.activeElement).toBe(campo("cm-titulo"));
  });

  it("“Outros tipos” abre a janela com a lista de tipos aberta", async () => {
    await m.desenhar(<JanelaNovoTrabalho aoCriar={() => {}} aoCancelar={() => {}} armazem={armazemVazio()} escolherTipo />);
    await act(async () => void (await new Promise((r) => setTimeout(r, 450))));
    expect(campo("cm-tipo").getAttribute("aria-expanded")).toBe("true");
    expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(5);
  });
});
