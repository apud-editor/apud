// @vitest-environment jsdom
// A tela Modelos (R6h; M-65, M-66, M-67): o comportamento, com a pasta dos modelos do navegador (a mesma da prévia). O
// que se vê é conferido no Chrome (documentos/estado/R6h.md); aqui, as listas, o clique, o ⋯, o teclado, o foco que
// volta, apagar com a confirmação de perda e duplicar com "Desfazer".

import { readFileSync } from "node:fs";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escreverArquivoDeModelo, modeloAPartirDe } from "../../modelos/arquivo-de-modelo";
import { modeloEmbutido } from "../../modelos/embutidos";
import { LugarDosAvisos, limparOsAvisos } from "../../pecas/Aviso";
import { montagem } from "../../pecas/montar-no-teste";
import { lojaDeModelos } from "../modelos-disponiveis";
import { TelaModelos } from "./TelaModelos";

const esperar = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

const abnt = modeloEmbutido("ABNT")!;
const apa = modeloEmbutido("APA")!;
const revista = modeloAPartirDe(apa, "Revista X", { codigo: "m-333333333333", data: "01/12/2026" });
const curso = modeloAPartirDe(abnt, "Curso de Letras", { codigo: "m-444444444444", data: "01/12/2026" });

const guardar = (arquivo: string, conteudo: string, modificado: number) => localStorage.setItem(`apud:modelo:${arquivo}`, JSON.stringify({ conteudo, modificado }));
const textos = (els: ArrayLike<Element>) => Array.from(els).map((e) => e.textContent?.trim());

describe("a tela Modelos", () => {
  const m = montagem();
  const aoUsar = vi.fn();
  const aoEditar = vi.fn();
  const aoAbrirTrabalho = vi.fn();
  // "Curso de Letras" está em dois trabalhos; "Revista X", em nenhum.
  const lerTrabalhos = async () => [
    { arquivo: "Monografia.apud", nome: "Monografia", modelo: { identificacao: { id: curso.identificacao.id } } },
    { arquivo: "Artigo.apud", nome: "Artigo", modelo: { identificacao: { id: curso.identificacao.id } } },
    { arquivo: "Resenha.apud", nome: "Resenha", modelo: { identificacao: { id: abnt.identificacao.id } } },
  ];

  const desenhar = async () => {
    await m.desenhar(
      <>
        <TelaModelos aoUsar={aoUsar} aoEditar={aoEditar} aoAbrirTrabalho={aoAbrirTrabalho} lerTrabalhos={lerTrabalhos} />
        <LugarDosAvisos />
      </>,
    );
    await esperar();
  };
  const lista = (rotulo: string) => m.div.querySelector<HTMLElement>(`ul[aria-label="${rotulo}"]`)!;
  const linha = (nome: string) => Array.from(m.div.querySelectorAll<HTMLElement>(".tm-linha")).find((l) => l.querySelector(".tm-linha__nome")?.textContent === nome)!;
  const item = (nome: string) => linha(nome).querySelector<HTMLElement>("[data-item]")!;
  const mais = (nome: string) => linha(nome).querySelector<HTMLElement>("[data-mais]")!;
  const menu = () => document.querySelector<HTMLElement>('[role="menu"]');
  const dialogo = () => document.querySelector<HTMLElement>('[role="dialog"]');

  beforeEach(async () => {
    localStorage.clear();
    guardar("Revista X.apudmodelo", escreverArquivoDeModelo(revista), 2);
    guardar("Curso de Letras.apudmodelo", escreverArquivoDeModelo(curso), 1);
    await lojaDeModelos().recarregar();
    aoUsar.mockClear();
    aoEditar.mockClear();
    aoAbrirTrabalho.mockClear();
  });
  afterEach(() => act(() => limparOsAvisos()));

  it("mostra \"Seus modelos\" primeiro e \"Do Apud\" embaixo, sem o Em branco (só como base, na janela) e sem frases de explicação", async () => {
    await desenhar();
    expect(textos(m.div.querySelectorAll("h1, h2"))).toEqual(["Modelos", "Seus modelos", "Do Apud"]);
    expect(textos(lista("Seus modelos").querySelectorAll(".tm-linha__nome"))).toEqual(["Revista X", "Curso de Letras"]);
    const doApud = textos(lista("Modelos do Apud").querySelectorAll(".tm-linha__nome"));
    expect(doApud).toContain("ABNT");
    expect(doApud).toContain("APA");
    expect(m.div.textContent).not.toContain("Em branco");
    expect(textos(m.div.querySelector(".tm-lista__cabeca")!.children)).toEqual(["Nome", "Vem de", "Estilo de citação", "Usado em", ""]);
  });

  it("cada linha diz de onde vem, o estilo de citação e em quantos trabalhos é usado", async () => {
    await desenhar();
    expect(linha("Revista X").querySelector(".tm-col-vem")?.textContent).toBe("APA");
    expect(linha("Curso de Letras").querySelector(".tm-col-vem")?.textContent).toBe("ABNT");
    expect(linha("Revista X").querySelector(".tm-col-estilo")?.textContent).not.toBe("");
    expect(linha("Revista X").querySelector(".tm-col-usado")?.textContent).toBe("Nenhum");
    expect(linha("Curso de Letras").querySelector(".tm-col-usado")?.textContent).toBe("2 trabalhos");
    expect(linha("ABNT").querySelector(".tm-col-usado")?.textContent).toBe("1 trabalho");
  });

  it("\"Usado em\" abre a lista dos trabalhos", async () => {
    await desenhar();
    await m.clicar(linha("Curso de Letras").querySelector(".tm-usado")!);
    expect(textos(document.querySelectorAll(".tm-usado-lista li"))).toEqual(["Artigo", "Monografia"]);
  });

  // R19c: cada nome é uma ligação que abre o arquivo dele, também quando dois trabalhos de pastas diferentes têm o mesmo nome.
  it("\"Usado em\": clicar num nome abre aquele arquivo, e não o de mesmo nome de outra pasta", async () => {
    const id = { identificacao: { id: curso.identificacao.id } };
    await m.desenhar(
      <TelaModelos
        aoUsar={aoUsar}
        aoEditar={aoEditar}
        aoAbrirTrabalho={aoAbrirTrabalho}
        lerTrabalhos={async () => [
          { arquivo: "Projeto.apud", nome: "Projeto", modelo: id },
          { arquivo: "Antigos/Projeto.apud", nome: "Projeto", modelo: id },
        ]}
      />,
    );
    await esperar();
    await m.clicar(linha("Curso de Letras").querySelector(".tm-usado")!);
    const links = document.querySelectorAll<HTMLButtonElement>(".tm-usado-lista button");
    expect(textos(links)).toEqual(["Projeto", "Projeto"]);
    await m.clicar(links[1]);
    expect(aoAbrirTrabalho).toHaveBeenCalledWith("Antigos/Projeto.apud");
    expect(document.querySelector(".tm-usado-lista")).toBeNull();
  });

  it("sem modelos da pessoa: o vazio, sem lista", async () => {
    localStorage.clear();
    await lojaDeModelos().recarregar();
    await desenhar();
    expect(m.div.textContent).toContain("Nenhum modelo seu ainda");
    expect(lista("Seus modelos")).toBeNull();
  });

  // R11a: "Novo modelo…" volta a abrir a janela (decisão do Francisco, 21/12/2026), e nada é criado antes de confirmar.
  const marcada = (grupo: string) => dialogo()!.querySelector(`[role="radiogroup"][aria-label="${grupo}"] [aria-checked="true"]`)?.textContent;
  const botaoDaJanela = (nome: string) => Array.from(dialogo()!.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === nome)!;
  const escrever = (campo: HTMLInputElement, valor: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const campoDoNome = () => dialogo()!.querySelector<HTMLInputElement>('input[aria-label="Nome do modelo"]')!;
  const quantosSeus = () => lojaDeModelos().agora()?.daPessoa.length;
  const botaoNovo = () => Array.from(m.div.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === "Novo modelo…")!;

  it("\"Novo modelo…\" abre a janela com a ABNT marcada, e nada é criado antes de confirmar", async () => {
    await desenhar();
    const antes = quantosSeus();
    expect(botaoNovo()).toBeTruthy();
    await m.clicar(botaoNovo());
    expect(dialogo()?.querySelector("h2")?.textContent).toBe("Novo modelo");
    expect(marcada("Vem de")).toBe("ABNT");
    expect(document.activeElement).toBe(campoDoNome());
    expect(aoEditar).not.toHaveBeenCalled();
    expect(quantosSeus()).toBe(antes);
  });

  it("o clique (e o Enter) num modelo do Apud, e o ⋯ › \"Novo modelo a partir deste…\", abrem a janela com ele marcado", async () => {
    await desenhar();
    await m.clicar(item("APA"));
    expect(marcada("Vem de")).toBe("APA");
    await m.clicar(botaoDaJanela("Cancelar"));
    await m.clicar(mais("ABNT"));
    await m.clicar(Array.from(menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((i) => i.textContent?.includes("Novo modelo a partir deste…"))!);
    expect(marcada("Vem de")).toBe("ABNT");
    await m.tecla(document.activeElement!, "Escape");
    expect(dialogo()).toBeNull();
    await m.tecla(item("APA"), "Enter");
    // O Enter num botão vira clique no navegador; aqui, o clique direto faz o mesmo.
    await m.clicar(item("APA"));
    expect(marcada("Vem de")).toBe("APA");
    expect(aoEditar).not.toHaveBeenCalled();
  });

  it("o clique num modelo seu continua a abrir o Editor nele", async () => {
    await desenhar();
    await m.clicar(item("Revista X"));
    expect(aoEditar.mock.calls[0][0].daPessoa.modelo.identificacao.nome).toBe("Revista X");
    expect(dialogo()).toBeNull();
  });

  it("\"Só criar\" grava em Seus modelos, fecha a janela, não abre o Editor e avisa", async () => {
    await desenhar();
    await m.clicar(botaoNovo());
    await escrever(campoDoNome(), "Faculdade Z");
    await m.clicar(botaoDaJanela("Só criar"));
    await esperar();
    expect(dialogo()).toBeNull();
    expect(aoEditar).not.toHaveBeenCalled();
    expect(textos(lista("Seus modelos").querySelectorAll(".tm-linha__nome"))).toContain("Faculdade Z");
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("“Faculdade Z” foi criado.");
    const criado = lojaDeModelos().agora()!.daPessoa.find((x) => x.modelo?.identificacao.nome === "Faculdade Z")!;
    expect(criado.resolvido?.cadeia.map((c) => c.nome)).toEqual(["Em branco", "ABNT", "Faculdade Z"]);
  });

  it("\"Criar e editar\" e o Enter no nome gravam e abrem o Editor no modelo criado", async () => {
    await desenhar();
    await m.clicar(item("APA"));
    await escrever(campoDoNome(), "Revista da APA");
    await m.clicar(botaoDaJanela("Criar e editar"));
    await esperar();
    expect(dialogo()).toBeNull();
    expect(aoEditar).toHaveBeenCalledTimes(1);
    const criado = aoEditar.mock.calls[0][0].daPessoa;
    expect(criado.modelo.identificacao.nome).toBe("Revista da APA");
    expect(criado.resolvido.cadeia.map((c: { nome: string }) => c.nome)).toEqual(["Em branco", "APA", "Revista da APA"]);

    await m.clicar(botaoNovo());
    await escrever(campoDoNome(), "Pelo Enter");
    await act(async () => {
      campoDoNome().focus();
      campoDoNome().form!.requestSubmit();
    });
    await esperar();
    expect(aoEditar).toHaveBeenCalledTimes(2);
    expect(aoEditar.mock.calls[1][0].daPessoa.modelo.identificacao.nome).toBe("Pelo Enter");
  });

  it("um modelo seu também é base: o modelo novo vem dele", async () => {
    await desenhar();
    await m.clicar(botaoNovo());
    const opcoes = textos(dialogo()!.querySelectorAll('[role="radiogroup"][aria-label="Vem de"] .ap-escolha-descrita__nome'));
    expect(opcoes.slice(0, 3)).toEqual(["ABNT", "APA", "Em branco"]);
    // Os modelos da pessoa, pelo nome.
    expect(opcoes.slice(3)).toEqual(["Curso de Letras", "Revista X"]);
    await m.clicar(Array.from(dialogo()!.querySelectorAll<HTMLElement>('[role="radio"]')).find((r) => r.textContent === "Curso de Letras")!);
    await escrever(campoDoNome(), "Letras 2027");
    await m.clicar(botaoDaJanela("Só criar"));
    await esperar();
    const criado = lojaDeModelos().agora()!.daPessoa.find((x) => x.modelo?.identificacao.nome === "Letras 2027")!;
    expect(criado.resolvido?.cadeia.map((c) => c.nome)).toEqual(["Em branco", "ABNT", "Curso de Letras", "Letras 2027"]);
  });

  it("o nome vazio e o repetido mostram o erro embaixo do campo, e nada é criado", async () => {
    await desenhar();
    const antes = quantosSeus();
    await m.clicar(botaoNovo());
    await m.clicar(botaoDaJanela("Criar e editar"));
    expect(dialogo()?.querySelector('[role="alert"]')?.textContent).toBe("Escreva um nome para o modelo.");
    expect(campoDoNome().getAttribute("aria-invalid")).toBe("true");
    await escrever(campoDoNome(), "Revista X");
    expect(dialogo()?.querySelector('[role="alert"]')).toBeNull();
    await m.clicar(botaoDaJanela("Só criar"));
    expect(dialogo()?.querySelector('[role="alert"]')?.textContent).toContain("Revista X");
    await escrever(campoDoNome(), "abnt");
    await m.clicar(botaoDaJanela("Só criar"));
    expect(dialogo()?.querySelector('[role="alert"]')?.textContent).toContain("modelo que vem pronto");
    await esperar();
    expect(quantosSeus()).toBe(antes);
    expect(aoEditar).not.toHaveBeenCalled();
  });

  it("Cancelar e Esc fecham sem criar nada, e o foco volta para onde estava", async () => {
    await desenhar();
    const antes = quantosSeus();
    botaoNovo().focus();
    await m.clicar(botaoNovo());
    await escrever(campoDoNome(), "Não fica");
    await m.clicar(botaoDaJanela("Cancelar"));
    expect(dialogo()).toBeNull();
    expect(document.activeElement).toBe(botaoNovo());
    await m.clicar(botaoNovo());
    await escrever(campoDoNome(), "Também não");
    await m.tecla(campoDoNome(), "Escape");
    expect(dialogo()).toBeNull();
    await esperar();
    expect(quantosSeus()).toBe(antes);
    expect(aoEditar).not.toHaveBeenCalled();
  });

  it("um erro ao gravar fica escrito na janela, que continua aberta com o que a pessoa preencheu", async () => {
    await desenhar();
    const criar = vi.spyOn(lojaDeModelos(), "criar").mockRejectedValueOnce(new Error("A pasta dos modelos não deixou gravar."));
    await m.clicar(botaoNovo());
    await escrever(campoDoNome(), "Sem lugar");
    await m.clicar(botaoDaJanela("Só criar"));
    await esperar();
    expect(dialogo()?.textContent).toContain("A pasta dos modelos não deixou gravar.");
    expect(campoDoNome().value).toBe("Sem lugar");
    criar.mockRestore();
  });

  it("o ⋯ de um modelo seu, na ordem; o Apagar em vermelho", async () => {
    await desenhar();
    await m.clicar(mais("Revista X"));
    const itens = Array.from(menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    expect(itens.map((i) => i.textContent)).toEqual([
      expect.stringContaining("Novo trabalho com este modelo"),
      expect.stringContaining("Editar…"),
      expect.stringContaining("Duplicar"),
      expect.stringContaining("Renomear…"),
      expect.stringContaining("Exportar…"),
      expect.stringContaining("Apagar…"),
    ]);
    expect(itens[5].hasAttribute("data-perigoso")).toBe(true);
    expect(itens.slice(0, 5).some((i) => i.hasAttribute("data-perigoso"))).toBe(false);
  });

  it("o ⋯ de um modelo do Apud: novo trabalho ou novo modelo a partir dele", async () => {
    await desenhar();
    await m.clicar(mais("ABNT"));
    expect(Array.from(menu()!.querySelectorAll('[role="menuitem"]')).map((i) => i.textContent)).toEqual(["Novo trabalho com este modelo", "Novo modelo a partir deste…"]);
    await m.clicar(menu()!.querySelector('[role="menuitem"]')!);
    expect(aoUsar.mock.calls[0][0].identificacao.nome).toBe("ABNT");
  });

  it("o teclado: as setas andam, Enter abre, a tecla de menu abre o ⋯ e Esc devolve o foco à linha", async () => {
    await desenhar();
    const l = lista("Seus modelos");
    expect(item("Revista X").tabIndex).toBe(0);
    expect(item("Curso de Letras").tabIndex).toBe(-1);
    await m.tecla(item("Revista X"), "ArrowDown");
    expect(document.activeElement).toBe(item("Curso de Letras"));
    expect(item("Curso de Letras").tabIndex).toBe(0);
    await m.tecla(item("Curso de Letras"), "Home");
    expect(document.activeElement).toBe(item("Revista X"));
    await m.tecla(item("Revista X"), "ContextMenu");
    expect(menu()).not.toBeNull();
    expect(menu()!.getAttribute("aria-label")).toBe("Mais opções de Revista X");
    await m.tecla(document.activeElement!, "Escape");
    expect(menu()).toBeNull();
    expect(l.contains(document.activeElement) || document.activeElement === mais("Revista X")).toBe(true);
  });

  it("Delete abre a confirmação de perda; o foco começa em Cancelar, e Cancelar não apaga", async () => {
    await desenhar();
    await m.tecla(item("Revista X"), "Delete");
    expect(dialogo()?.textContent).toContain("Apagar o modelo “Revista X”?");
    expect(dialogo()?.textContent).toContain("Não dá para desfazer.");
    expect(dialogo()?.textContent).toContain("Nenhum trabalho usa este modelo.");
    expect(document.activeElement?.textContent).toBe("Cancelar");
    await m.clicar(document.activeElement!);
    expect(dialogo()).toBeNull();
    expect(localStorage.getItem("apud:modelo:Revista X.apudmodelo")).not.toBeNull();
  });

  it("apagar pelo ⋯: o botão vermelho apaga, a lista some com ele e um aviso diz o que foi feito", async () => {
    await desenhar();
    await m.clicar(mais("Curso de Letras"));
    await m.clicar(Array.from(menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((i) => i.textContent?.includes("Apagar…"))!);
    expect(dialogo()?.textContent).toContain("Os 2 trabalhos feitos com ele continuam iguais: cada trabalho leva uma cópia do modelo.");
    const perigo = Array.from(dialogo()!.querySelectorAll("button")).find((b) => b.textContent === "Apagar o modelo")!;
    expect(perigo.getAttribute("data-variante")).toBe("perigoso");
    await m.clicar(perigo);
    await esperar();
    expect(localStorage.getItem("apud:modelo:Curso de Letras.apudmodelo")).toBeNull();
    expect(textos(lista("Seus modelos").querySelectorAll(".tm-linha__nome"))).toEqual(["Revista X"]);
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("O modelo “Curso de Letras” foi apagado.");
  });

  it("Duplicar faz a cópia sem perguntar o nome, e \"Desfazer\" no aviso a apaga", async () => {
    await desenhar();
    await m.clicar(mais("Revista X"));
    await m.clicar(Array.from(menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((i) => i.textContent?.includes("Duplicar"))!);
    await esperar();
    expect(textos(lista("Seus modelos").querySelectorAll(".tm-linha__nome"))).toContain("Revista X (cópia)");
    const aviso = document.querySelector<HTMLElement>(".ap-aviso")!;
    expect(aviso.textContent).toContain("“Revista X (cópia)” foi criado.");
    await m.clicar(Array.from(aviso.querySelectorAll("button")).find((b) => b.textContent === "Desfazer")!);
    await esperar();
    expect(textos(lista("Seus modelos").querySelectorAll(".tm-linha__nome"))).not.toContain("Revista X (cópia)");
  });

  it("F2 abre a janela do nome; o nome novo vale na lista", async () => {
    await desenhar();
    await m.tecla(item("Revista X"), "F2");
    const campo = dialogo()!.querySelector<HTMLInputElement>("input")!;
    expect(campo.value).toBe("Revista X");
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(campo, "Revista Y");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await m.clicar(Array.from(dialogo()!.querySelectorAll("button")).find((b) => b.textContent === "Renomear")!);
    await esperar();
    expect(textos(lista("Seus modelos").querySelectorAll(".tm-linha__nome"))).toContain("Revista Y");
  });

  it("um arquivo que não abre fica na lista com a etiqueta, e o clique diz o porquê", async () => {
    guardar("Estragado.apudmodelo", "{", 3);
    await lojaDeModelos().recarregar();
    await desenhar();
    expect(linha("Estragado.apudmodelo").textContent).toContain("Não abre");
    await m.clicar(item("Estragado.apudmodelo"));
    expect(aoEditar).not.toHaveBeenCalled();
    expect(document.querySelector('.ap-aviso[data-erro]')?.textContent).toContain("Não dá para usar o modelo “Estragado.apudmodelo”");
  });

  it("na cabeça da lista, \"Usado em\" fica na 4ª coluna (antes ia para a 1ª, e os títulos saíam trocados)", () => {
    const css = readFileSync("src/estilo/modelos.css", "utf-8");
    const regra = /\.tm-lista__cabeca > \.tm-col-usado \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(regra).toMatch(/grid-column:\s*4;/);
    expect(regra).toMatch(/grid-row:\s*auto;/);
  });
});
