// @vitest-environment jsdom
// A tela Trabalhos (R6f): o comportamento, com a pasta dos trabalhos do navegador (a mesma da prévia). O que se vê é
// conferido no Chrome (documentos/estado/R6f.md); aqui, o clique, o teclado, o foco que volta e o que fica gravado.

import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { anotacoesDaPessoa } from "../../anotacoes/guardada";
import { armazenamento, telaTrabalhosDoNavegador, type GuardaDaTelaTrabalhos } from "../../arquivos/armazenamento";
import { escreverArquivo, lerArquivo, type Trabalho } from "../../arquivos/formato";
import { documentoVazio } from "../../documento/modelo";
import { modeloEmbutido } from "../../modelos/embutidos";
import { LugarDosAvisos, limparOsAvisos } from "../../pecas/Aviso";
import { criarOTrabalho } from "../comecar/criar-o-trabalho";
import { lembrarPasta } from "../pastas";
import TelaTrabalhos from "./TelaTrabalhos";
import { comecouAAbrir } from "./trabalho-aberto";
import Painel from "../Painel";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const trabalho = (nome: string, modificadoEm = "2026-12-01T10:00:00.000Z"): Trabalho => ({
  nome,
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm,
  documento: documentoVazio(),
});

const esperar = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

// Um nome diferente em cada teste: a lista dos trabalhos guarda o que leu entre um teste e outro.
let n = 0;

describe("a tela Trabalhos", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let guarda: GuardaDaTelaTrabalhos;
  const aoAbrir = vi.fn();
  const aoNovoTrabalho = vi.fn();
  const aoImportar = vi.fn();
  let nomes: { solto: string; dentro: string; outro: string; pasta: string };

  const desenhar = async (extra: Partial<React.ComponentProps<typeof TelaTrabalhos>> = {}) => {
    await act(async () =>
      raiz.render(
        <>
          <TelaTrabalhos aoAbrir={aoAbrir} aoNovoTrabalho={aoNovoTrabalho} aoImportar={aoImportar} guarda={guarda} pecasDasPrevias={{ guarda, fazer: async () => undefined, esperaAntes: 0 }} {...extra} />
          <LugarDosAvisos />
        </>,
      ),
    );
    await esperar();
    // Num computador lento, a leitura passa de 0,4 s, e a lista só entra quando o "Procurando…" acaba.
    for (let i = 0; i < 100 && !div.querySelector(".tt-lidos"); i++) await esperar(50);
  };

  const semear = async () => {
    n++;
    nomes = { solto: `Artigo ${n}`, dentro: `Relatório ${n}`, outro: `Diário ${n}`, pasta: `Estágio ${n}` };
    await armazenamento.criarPasta(nomes.pasta);
    await armazenamento.criar(nomes.solto, escreverArquivo(trabalho(nomes.solto, "2026-12-03T10:00:00.000Z")));
    await armazenamento.criar(nomes.dentro, escreverArquivo(trabalho(nomes.dentro, "2026-12-02T10:00:00.000Z")), nomes.pasta);
    await armazenamento.criar(nomes.outro, escreverArquivo(trabalho(nomes.outro)));
  };

  beforeEach(() => {
    localStorage.clear();
    lembrarPasta(null);
    guarda = telaTrabalhosDoNavegador();
    aoAbrir.mockReset();
    aoNovoTrabalho.mockReset();
    aoImportar.mockReset();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    limparOsAvisos();
    localStorage.clear();
    // Aqui o trabalho clicado não abre de verdade: ninguém diz que a tela dele chegou (R14d).
    comecouAAbrir()();
  });

  /** Anota um trabalho (R15b): a conta devolve onde a página dele diz que ele está. */
  const anotar = async (nome: string, arquivo: string) => {
    await anotacoesDaPessoa.carregar();
    const { codigo } = anotacoesDaPessoa.criarPagina({ tipo: "trabalho", criadoEm: "2026-12-01T10:00:00.000Z", arquivo, nome })!;
    return () => (anotacoesDaPessoa.atual()!.get(codigo)!.dono as { arquivo: string }).arquivo;
  };
  const porRotulo = (rotulo: string) => document.querySelector<HTMLElement>(`[aria-label="${rotulo}"]`);
  const linhaDoMenu = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>('[role^="menuitem"]')).find((b) => b.textContent?.includes(texto));
  const itemDoTrabalho = (nome: string) => div.querySelector<HTMLButtonElement>(`.tt-item[aria-label^="${nome},"]`);
  const clicar = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
  const tecla = (el: Element, key: string, mais: KeyboardEventInit = {}) =>
    act(async () => {
      (el as HTMLElement).focus();
      el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...mais }));
    });

  it("as pastas e a lista entram juntas; “Procurando…” só aparece depois de 0,4 s, no lugar da lista (R18b)", async () => {
    await semear();
    let soltar = () => {};
    const pastas = armazenamento.pastas.bind(armazenamento);
    const espera = vi.spyOn(armazenamento, "pastas").mockImplementation(async () => {
      await new Promise<void>((r) => (soltar = r));
      return pastas();
    });
    // Tudo o que esteve à vista em algum momento: nunca a lista sem as pastas, nem o contrário.
    const vistos = new Set<string>();
    const olho = new MutationObserver(() => vistos.add([".tt-pasta", ".tt-item"].filter((c) => div.querySelector(c)).join("+")));
    olho.observe(div, { childList: true, subtree: true });
    // O relógio é o do teste: num computador lento, os 0,4 s não passam sozinhos.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    try {
      await act(async () => raiz.render(<TelaTrabalhos aoAbrir={aoAbrir} aoNovoTrabalho={aoNovoTrabalho} aoImportar={aoImportar} guarda={guarda} pecasDasPrevias={{ guarda, fazer: async () => undefined, esperaAntes: 0 }} />));
      await passar(390);
      expect(div.textContent).not.toContain("Procurando");
      await passar(20);
      expect(div.textContent).toContain("Procurando os trabalhos");
      expect(div.querySelector(".tt-secao")).toBeNull();
    } finally {
      vi.useRealTimers();
      espera.mockRestore();
      soltar();
    }
    // A abelha acaba de escrever antes de sair: aqui basta a tela nova, com a leitura já pronta.
    act(() => raiz.unmount());
    raiz = createRoot(div);
    await desenhar();
    olho.disconnect();
    expect(div.querySelector(".tt-lidos .tt-pasta")).not.toBeNull();
    expect([...vistos].filter((v) => v === ".tt-item" || v === ".tt-pasta")).toEqual([]);
  });

  it("a busca sem resultado tem “Limpar a busca”, que limpa e devolve o foco ao campo (R18c)", async () => {
    await semear();
    await desenhar();
    const campo = div.querySelector<HTMLInputElement>('[aria-label="Buscar trabalho"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, "zzzz");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const limpar = Array.from(div.querySelectorAll<HTMLButtonElement>(".ap-vazio button")).find((b) => b.textContent === "Limpar a busca");
    await clicar(limpar);
    expect(campo.value).toBe("");
    expect(div.querySelector(".ap-vazio")).toBeNull();
    expect(document.activeElement).toBe(campo);
  });

  it("a primeira vez: sem a coluna, os cinco cartões abrem “Novo trabalho” com o tipo de cada um (R21)", async () => {
    await desenhar();
    expect(div.querySelector("h1")?.textContent).toBe("O que você vai escrever?");
    expect(div.querySelector(".tt-coluna")).toBeNull();
    const cartoes = Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-tipo"));
    expect(cartoes.map((b) => b.querySelector(".tt-tipo__nome")?.textContent)).toEqual(["TCC", "Artigo", "Relatório de estágio", "Trabalho de disciplina", "Página em branco"]);
    for (const c of cartoes) await clicar(c);
    expect(aoNovoTrabalho.mock.calls.map((c) => c[0])).toEqual([{ tipo: "tcc" }, { tipo: "artigo" }, { tipo: "estagio" }, { tipo: "disciplina" }, { tipo: "semTipo" }]);
    const botao = (t: string) => Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-primeira__pe button")).find((b) => b.textContent === t);
    await clicar(botao("Outros tipos"));
    expect(aoNovoTrabalho).toHaveBeenLastCalledWith({ escolherTipo: true });
    await clicar(botao("Importar…"));
    expect(aoImportar).toHaveBeenCalledTimes(1);
  });

  it("com pastas e sem trabalhos, a coluna aparece, com “Nenhum trabalho ainda” e um “Novo trabalho” de borda (R21)", async () => {
    await armazenamento.criarPasta(`Vazia ${++n}`);
    await desenhar();
    expect(div.querySelector(".tt-coluna")).not.toBeNull();
    expect(div.querySelector(".ap-vazio__titulo")?.textContent).toBe("Nenhum trabalho ainda");
    expect(div.querySelector(".ap-vazio button")?.getAttribute("data-variante")).not.toBe("principal");
  });

  it("na coluna, a lista de pastas só desconta a barra de rolagem quando rola, sem lugar reservado", async () => {
    await semear();
    const altura = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(0);
    await desenhar();
    const rolo = () => div.querySelector(".tt-coluna > .an-lista__rolo")!;
    expect(rolo().hasAttribute("data-rolando")).toBe(false);
    altura.mockReturnValue(900);
    await act(async () => raiz.unmount());
    raiz = createRoot(div);
    await desenhar();
    expect(rolo().hasAttribute("data-rolando")).toBe(true);
    altura.mockRestore();
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/trabalhos.css", "utf8");
    expect(css).toMatch(/\.tt-coluna > \.an-lista__rolo \{\s*scrollbar-gutter: auto;/);
    expect(css).toMatch(/\.an-lista__rolo\[data-rolando\] \.tt-pasta__abrir \{\s*padding-right: 0;/);
  });

  it("no alto da coluna, um só botão forte: Novo trabalho e, embaixo, Importar… (R21)", async () => {
    await semear();
    await desenhar();
    const doAlto = Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-coluna__alto button"));
    expect(doAlto.map((b) => b.textContent)).toEqual(["Novo trabalho", "Importar…"]);
    expect(doAlto.map((b) => b.getAttribute("data-variante"))).toEqual(["principal", "quieto"]);
    await clicar(doAlto[0]);
    // O clique não passa adiante como se fosse o tipo escolhido.
    expect(aoNovoTrabalho).toHaveBeenCalledWith();
  });

  const escreverNaBusca = async (texto: string) => {
    const campo = div.querySelector<HTMLInputElement>('[aria-label="Buscar trabalho"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, texto);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };
  const marcado = () => div.querySelector(".tt-lugar[data-marcado] .tt-lugar__nome")?.textContent;
  const abrirAPasta = (p: string) => clicar(div.querySelector(`.tt-pasta__abrir[data-item="${p}"]`));
  const nascer = async (nome: string) => (await criarOTrabalho(trabalho(nome))).arquivo;

  it("a busca procura em todas as pastas; limpar volta para a pasta onde se estava (R21)", async () => {
    await semear();
    await desenhar();
    await abrirAPasta(nomes.pasta);
    await esperar();
    await escreverNaBusca(nomes.solto);
    expect(marcado()).toBe("Todos os trabalhos");
    expect(div.querySelector("h1")?.textContent).toBe("1 trabalho encontrado");
    expect(itemDoTrabalho(nomes.solto)!.querySelector(".tt-achado")?.textContent).toBe(nomes.solto);
    await escreverNaBusca("zzzz");
    expect(div.querySelector("h1")?.textContent).toBe("Todos os trabalhos");
    expect(div.querySelector(".ap-vazio__titulo")?.textContent).toBe("Nenhum trabalho com “zzzz”");
    await escreverNaBusca("");
    expect(marcado()).toBe(nomes.pasta);
    expect(itemDoTrabalho(nomes.solto)).toBeNull();
    expect(itemDoTrabalho(nomes.dentro)).not.toBeNull();
  });

  it("“Selecionar todos” com uma busca conta os achados, de todas as pastas (R21)", async () => {
    await semear();
    await desenhar();
    await abrirAPasta(nomes.pasta);
    await esperar();
    await escreverNaBusca(` ${n}`);
    await clicar(Array.from(div.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === "Selecionar"));
    await clicar(Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-selecionar button")).find((b) => b.textContent === "Selecionar todos"));
    expect(div.querySelector(".tt-selecionar__quantos")?.textContent).toBe("3 escolhidos");
  });

  it("o trabalho novo nasce no lugar marcado: na pasta aberta; em “Todos” ou com uma busca escrita, fora das pastas (R21)", async () => {
    await semear();
    await desenhar();
    expect(await nascer(`Em todos ${n}`)).toBe(`Em todos ${n}.apud`);
    await abrirAPasta(nomes.pasta);
    await esperar();
    expect(await nascer(`Na pasta ${n}`)).toBe(`${nomes.pasta}/Na pasta ${n}.apud`);
    await escreverNaBusca("artigo");
    expect(await nascer(`Buscando ${n}`)).toBe(`Buscando ${n}.apud`);
    await escreverNaBusca("");
    expect(await nascer(`De volta ${n}`)).toBe(`${nomes.pasta}/De volta ${n}.apud`);
  });

  it("o ⋯ de uma pasta da coluna abre pelo teclado (R21)", async () => {
    await semear();
    await desenhar();
    await tecla(div.querySelector(`.tt-pasta__abrir[data-item="${nomes.pasta}"]`)!, "ContextMenu");
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe(`Mais opções da pasta ${nomes.pasta}`);
  });

  it("arrastar até “Todos os trabalhos” tira da pasta, e só recebe quando se está dentro de uma (R21)", async () => {
    await semear();
    await desenhar();
    const mouse = async (em: Element, tipo: string, x: number) => {
      await act(async () => void em.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, button: 0, buttons: tipo === "mouseup" ? 0 : 1, clientX: x, clientY: 0 })));
    };
    const todos = () => div.querySelector(".tt-coluna > .tt-lugar")!;
    expect(todos().hasAttribute("data-destino")).toBe(false);
    await abrirAPasta(nomes.pasta);
    await esperar();
    await mouse(itemDoTrabalho(nomes.dentro)!.closest("li")!, "mousedown", 0);
    await mouse(todos(), "mousemove", 40);
    expect(todos().hasAttribute("data-alvo")).toBe(true);
    await mouse(todos(), "mouseup", 40);
    await esperar(60);
    expect((await armazenamento.listar()).map((a) => a.arquivo)).toContain(`${nomes.dentro}.apud`);
  });

  it("os trabalhos de todas as pastas, o mais recente primeiro, com o rótulo da pasta; o rótulo abre a pasta", async () => {
    await semear();
    await desenhar();
    const nomesNaTela = Array.from(div.querySelectorAll(".tt-cartao__nome")).map((e) => e.textContent);
    expect(nomesNaTela.slice(0, 3)).toEqual([nomes.solto, nomes.dentro, nomes.outro]);
    const cartao = itemDoTrabalho(nomes.dentro)!.closest("li")!;
    const rotulo = cartao.querySelector<HTMLButtonElement>(".tt-etiqueta-da-pasta")!;
    expect(rotulo.textContent).toBe(nomes.pasta);
    await clicar(rotulo);
    await esperar();
    expect(div.querySelector("h1")?.textContent).toBe(nomes.pasta);
    expect(div.querySelector(".tt-lugar[data-marcado] .tt-lugar__nome")?.textContent).toBe(nomes.pasta);
    expect(itemDoTrabalho(nomes.solto)).toBeNull();
    expect(itemDoTrabalho(nomes.dentro)).not.toBeNull();
  });

  // Revisão de 31/12/2026, D13: no pé do cartão, "Modelo mudou" tomava o lugar da etiqueta da pasta, que ficava com largura 0.
  it("“Modelo mudou” e “Não abre” ficam na prévia do cartão, e o pé fica com a pasta e a data", async () => {
    await semear();
    // Um trabalho de uma versão antiga: a cópia do modelo dentro dele é mais velha que o modelo de hoje.
    const antigo = `Antigo ${n}`;
    await armazenamento.criar(antigo, readFileSync("src/arquivos/exemplos/artigo-abnt-versao-52.apud", "utf8"), nomes.pasta);
    await armazenamento.criar(`Estragado ${n}`, "{", nomes.pasta);
    await desenhar();
    await esperar();
    for (const [nome, estado] of [[antigo, "Modelo mudou"], [`Estragado ${n}`, "Não abre"]]) {
      const cartao = div.querySelector(`li[data-arquivo="${nomes.pasta}/${nome}.apud"]`)!;
      expect(cartao.querySelector(".tt-cartao__previa .tt-cartao__estado")?.textContent).toBe(estado);
      const pe = cartao.querySelector(".tt-cartao__pe")!;
      expect(pe.textContent).not.toContain(estado);
      expect(pe.querySelector(".tt-etiqueta-da-pasta")?.textContent).toBe(nomes.pasta);
    }
  });

  it("a pasta vazia mostra o vazio, com Novo trabalho", async () => {
    await armazenamento.criarPasta(`Mestrado ${++n}`);
    await armazenamento.criar(`Solto ${n}`, escreverArquivo(trabalho(`Solto ${n}`)));
    await desenhar();
    await clicar(div.querySelector(`.tt-pasta__abrir[data-item="Mestrado ${n}"]`));
    await esperar();
    expect(div.querySelector(".ap-vazio")?.textContent).toContain("Esta pasta está vazia");
    expect(div.querySelector(".ap-vazio button")?.textContent).toBe("Novo trabalho nesta pasta");
  });

  it("clicar num trabalho abre o trabalho", async () => {
    await semear();
    await desenhar();
    await clicar(itemDoTrabalho(nomes.solto));
    await esperar();
    expect(aoAbrir).toHaveBeenCalledTimes(1);
    expect(aoAbrir.mock.calls[0][0]).toBe(`${nomes.solto}.apud`);
  });

  const rotulosDoMenu = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menu"] [role^="menuitem"]')).map((l) => l.querySelector(".ap-menu__rotulo")?.textContent);

  it("o ⋯ de um trabalho (R6h, R6j): Mostrar na pasta, Exportar…, Travar as obras, Renomear…, Duplicar, Mover para… e Apagar, em vermelho; sem “Abrir”; Esc fecha e o foco volta ao ⋯", async () => {
    await semear();
    await desenhar({ noPrograma: true });
    const mais = porRotulo(`Mais opções de ${nomes.solto}`)!;
    await clicar(mais);
    expect(rotulosDoMenu()).toEqual(["Mostrar na pasta", "Exportar…", "Travar as obras", "Renomear…", "Duplicar", "Mover para…", "Apagar"]);
    expect(linhaDoMenu("Apagar")!.hasAttribute("data-perigoso")).toBe(true);
    expect(mais.getAttribute("aria-expanded")).toBe("true");
    await tecla(document.activeElement!, "Escape");
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(mais);
  });

  it("na prévia do navegador não há pasta: o ⋯ não tem “Mostrar na pasta”", async () => {
    await semear();
    await desenhar({ noPrograma: false });
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    expect(rotulosDoMenu()).toEqual(["Exportar…", "Travar as obras", "Renomear…", "Duplicar", "Mover para…", "Apagar"]);
  });

  it("o ⋯ pelo teclado: abre com o foco no primeiro item, e a seta para baixo anda na ordem nova", async () => {
    await semear();
    await desenhar({ noPrograma: true });
    const mais = porRotulo(`Mais opções de ${nomes.solto}`)!;
    await clicar(mais);
    expect(document.activeElement?.textContent).toContain("Mostrar na pasta");
    await tecla(document.activeElement!, "ArrowDown");
    expect(document.activeElement?.textContent).toContain("Exportar…");
    await tecla(document.activeElement!, "ArrowDown");
    expect(document.activeElement?.textContent).toContain("Travar as obras");
    await tecla(document.activeElement!, "ArrowDown");
    expect(document.activeElement?.textContent).toContain("Renomear…");
    await tecla(document.activeElement!, "End");
    expect(document.activeElement?.textContent).toContain("Apagar");
  });

  it("R6j: “Travar as obras” grava a trava no arquivo; depois o ⋯ mostra “Destravar as obras…”, que destrava (nada mudou: sem janela)", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    await clicar(linhaDoMenu("Travar as obras"));
    await esperar();
    const lido = async () => {
      const r = lerArquivo(await armazenamento.ler(`${nomes.solto}.apud`));
      if (!r.ok) throw new Error(r.erro);
      return r.trabalho;
    };
    expect((await lido()).documento.obrasTravadasEm).toBeTruthy();
    expect(document.body.textContent).toContain(`As obras de “${nomes.solto}” ficaram travadas.`);
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    expect(rotulosDoMenu()).toContain("Destravar as obras…");
    expect(rotulosDoMenu()).not.toContain("Travar as obras");
    await clicar(linhaDoMenu("Destravar as obras…"));
    await esperar();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect((await lido()).documento.obrasTravadasEm).toBeUndefined();
    expect(document.body.textContent).toContain(`As obras de “${nomes.solto}” foram destravadas.`);
  });

  it("“Travar as obras” pelo ⋯ avisa com “Desfazer”, como o cadeado, e “Desfazer” destrava (R8f, linha 52)", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    await clicar(linhaDoMenu("Travar as obras"));
    await esperar();
    const travadoEm = async () => {
      const r = lerArquivo(await armazenamento.ler(`${nomes.solto}.apud`));
      if (!r.ok) throw new Error(r.erro);
      return r.trabalho.documento.obrasTravadasEm;
    };
    expect(await travadoEm()).toBeTruthy();
    const desfazer = Array.from(document.querySelectorAll<HTMLButtonElement>(".ap-aviso button")).find((b) => b.textContent === "Desfazer");
    expect(desfazer, "o aviso de travar não tem “Desfazer”").toBeTruthy();
    await clicar(desfazer);
    await esperar();
    expect(await travadoEm()).toBeUndefined();
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    expect(rotulosDoMenu()).toContain("Travar as obras");
  });

  it("“Mostrar na pasta” mostra o arquivo do trabalho, com o caminho inteiro", async () => {
    await semear();
    const mostrar = vi.spyOn(armazenamento, "mostrarArquivo").mockResolvedValue();
    const pasta = vi.spyOn(armazenamento, "pasta").mockResolvedValue("C:\\Users\\Ana\\Documents\\Apud");
    await desenhar({ noPrograma: true });
    await clicar(porRotulo(`Mais opções de ${nomes.dentro}`));
    await clicar(linhaDoMenu("Mostrar na pasta"));
    await esperar();
    expect(mostrar).toHaveBeenCalledWith(`C:\\Users\\Ana\\Documents\\Apud\\${nomes.pasta}\\${nomes.dentro}.apud`);
    mostrar.mockRestore();
    pasta.mockRestore();
  });

  it("“Exportar…” abre a janela Exportar sem abrir o trabalho; salvar monta o arquivo, o Apud lembra, e o foco volta ao ⋯", async () => {
    await semear();
    const carregar = vi.fn(async (arquivo: string) => {
      const r = lerArquivo(await armazenamento.ler(arquivo));
      if (!r.ok) throw new Error(r.erro);
      return r.trabalho;
    });
    const montar = vi.fn(async (_pedido: { formato: string; titulo: string }) => "C:\\Saida\\Artigo.pdf");
    await desenhar({ noPrograma: true, pecasDoExportar: { carregar, montar } });
    const mais = porRotulo(`Mais opções de ${nomes.solto}`)!;
    await clicar(mais);
    await clicar(linhaDoMenu("Exportar…"));
    await esperar();
    expect(carregar).toHaveBeenCalledWith(`${nomes.solto}.apud`);
    expect(aoAbrir).not.toHaveBeenCalled();
    expect(document.querySelector(".ap-janela__titulo")?.textContent).toBe("Exportar");
    await act(async () => void document.querySelector("#ex-formulario")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    await esperar();
    expect(montar).toHaveBeenCalledOnce();
    expect(montar.mock.calls[0][0]).toMatchObject({ formato: "pdf", titulo: nomes.solto });
    expect(document.querySelector(".ap-janela")).toBeNull();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("PDF salvo: Artigo.pdf");
    expect(JSON.parse(localStorage.getItem("apud:exportar-lembrancas") ?? "{}")[`${nomes.solto}.apud`]?.ultimo?.pdf?.caminho).toBe("C:\\Saida\\Artigo.pdf");
    expect(document.activeElement).toBe(mais);
  });

  it("“Exportar…” de um trabalho que não abre fica desativado", async () => {
    await semear();
    await armazenamento.criar(`Quebrado ${n}`, "isto não é um trabalho");
    await desenhar({ noPrograma: true });
    await clicar(porRotulo(`Mais opções de Quebrado ${n}`) ?? porRotulo(`Mais opções de Quebrado ${n}.apud`));
    expect(linhaDoMenu("Exportar…")?.getAttribute("aria-disabled") ?? (linhaDoMenu("Exportar…") as HTMLButtonElement | undefined)?.disabled?.toString()).toMatch(/true/);
  });

  it("apagar não pergunta: o trabalho sai da lista, e o aviso traz “Desfazer”, que o devolve sem tocar no arquivo", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    await clicar(linhaDoMenu("Apagar"));
    await esperar();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(itemDoTrabalho(nomes.solto)).toBeNull();
    const aviso = document.querySelector<HTMLElement>(".ap-aviso")!;
    expect(aviso.textContent).toContain(`“${nomes.solto}” foi para a Lixeira do Windows.`);
    // Enquanto o aviso está na tela, o arquivo continua na pasta.
    expect((await armazenamento.listar()).map((a) => a.arquivo)).toContain(`${nomes.solto}.apud`);
    await clicar(Array.from(aviso.querySelectorAll("button")).find((b) => b.textContent === "Desfazer")!);
    await esperar();
    expect(itemDoTrabalho(nomes.solto)).not.toBeNull();
    expect((await armazenamento.listar()).map((a) => a.arquivo)).toContain(`${nomes.solto}.apud`);
  });

  it("quando o aviso sai sem “Desfazer”, o trabalho vai (na prévia do navegador, sai da memória)", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.outro}`));
    await clicar(linhaDoMenu("Apagar"));
    await esperar();
    await clicar(porRotulo("Fechar o aviso"));
    await esperar();
    expect((await armazenamento.listar()).map((a) => a.arquivo)).not.toContain(`${nomes.outro}.apud`);
    expect(itemDoTrabalho(nomes.outro)).toBeNull();
  });

  it("a cor da pasta: uma de seis, no ⋯ dela; fica gravada fora da pasta da pessoa e acompanha a pasta renomeada", async () => {
    await semear();
    await desenhar();
    const icone = () => div.querySelector<HTMLElement>(`.tt-pasta__abrir[data-item^="Est"] .tt-pasta__icone, .tt-caminho .tt-pasta__icone`);
    expect(icone()?.dataset.cor).toBe("mel");
    await clicar(porRotulo(`Mais opções da pasta ${nomes.pasta}`));
    const cores = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')).map((l) => l.textContent);
    expect(cores).toEqual(["Mel", "Azul", "Verde", "Rosa", "Violeta", "Terra"]);
    // W31: cada linha mostra a amostra da cor (a cor forte da pasta, do tema).
    const amostras = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitemradio"] .ap-menu__amostra')).map((a) => a.dataset.cor);
    expect(amostras).toEqual(["mel", "azul", "verde", "rosa", "violeta", "terra"]);
    await clicar(linhaDoMenu("Verde"));
    await esperar();
    expect(icone()?.dataset.cor).toBe("verde");
    expect(JSON.parse((await guarda.lerDadosDasPastas())!).pastas[nomes.pasta]).toEqual({ cor: "verde" });
    // Renomear a pasta no Apud: a cor vai junto, e as anotações dos trabalhos dela (R15b).
    const anotado = await anotar(nomes.dentro, `${nomes.pasta}/${nomes.dentro}.apud`);
    await clicar(porRotulo(`Mais opções da pasta ${nomes.pasta}`));
    await clicar(linhaDoMenu("Renomear…"));
    await esperar();
    const campo = document.querySelector<HTMLInputElement>("#tt-campo-do-nome")!;
    expect(document.activeElement).toBe(campo);
    await act(async () => {
      const definir = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      definir.call(campo, `Prática ${n}`);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await clicar(Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find((b) => b.textContent === "Renomear")!);
    await esperar(60);
    expect(await armazenamento.pastas()).toContain(`Prática ${n}`);
    expect(anotado()).toBe(`Prática ${n}/${nomes.dentro}.apud`);
    const dados = JSON.parse((await guarda.lerDadosDasPastas())!).pastas;
    expect(dados[`Prática ${n}`]).toEqual({ cor: "verde" });
    expect(dados[nomes.pasta]).toBeUndefined();
  });

  it("Selecionar: o círculo escolhe, o cartão no pé conta e move os escolhidos para uma pasta; as anotações acompanham, também no Desfazer (R15b)", async () => {
    await semear();
    const anotado = await anotar(nomes.solto, `${nomes.solto}.apud`);
    await desenhar();
    await clicar(Array.from(div.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === "Selecionar")!);
    expect(div.querySelector(".tt-selecionar")?.textContent).toContain("Nenhum escolhido");
    await clicar(porRotulo(`Escolher ${nomes.solto}`));
    await clicar(porRotulo(`Escolher ${nomes.outro}`));
    expect(div.querySelector(".tt-selecionar__quantos")?.textContent).toBe("2 escolhidos");
    expect(itemDoTrabalho(nomes.solto)!.closest("li")!.hasAttribute("data-escolhido")).toBe(true);
    await clicar(Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-selecionar button")).find((b) => b.textContent === "Mover para")!);
    await clicar(linhaDoMenu(nomes.pasta));
    await esperar(60);
    const arquivos = (await armazenamento.listar()).map((a) => a.arquivo).sort();
    expect(arquivos).toContain(`${nomes.pasta}/${nomes.solto}.apud`);
    expect(arquivos).toContain(`${nomes.pasta}/${nomes.outro}.apud`);
    expect(div.querySelector(".tt-selecionar")).toBeNull();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("Desfazer");
    expect(anotado()).toBe(`${nomes.pasta}/${nomes.solto}.apud`);
    await clicar(Array.from(document.querySelectorAll<HTMLButtonElement>(".ap-aviso button")).find((b) => b.textContent === "Desfazer")!);
    await esperar(60);
    expect(anotado()).toBe(`${nomes.solto}.apud`);
  });

  // O Menu fecha antes de chamar a escolha: "Mover para…" lia a âncora do menu já fechado, e a lista não abria.
  it("“Mover para…” no ⋯ de um trabalho abre a lista das pastas no mesmo lugar, e mover tira de uma pasta também", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.solto}`));
    await clicar(linhaDoMenu("Mover para…"));
    await esperar();
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe("Mover para");
    await clicar(linhaDoMenu(nomes.pasta));
    await esperar(60);
    expect((await armazenamento.listar()).map((a) => a.arquivo)).toContain(`${nomes.pasta}/${nomes.solto}.apud`);
    await clicar(porRotulo(`Mais opções de ${nomes.dentro}`));
    await clicar(linhaDoMenu("Mover para…"));
    await esperar();
    await clicar(linhaDoMenu("Tirar da pasta"));
    await esperar(60);
    expect((await armazenamento.listar()).map((a) => a.arquivo)).toContain(`${nomes.dentro}.apud`);
  });

  it("“Mover para…” sem nenhuma pasta: só “Nova pasta…”, sem o traço solto em cima dela (R18a)", async () => {
    n++;
    await armazenamento.criar(`Só ${n}`, escreverArquivo(trabalho(`Só ${n}`)));
    await desenhar();
    await clicar(porRotulo(`Mais opções de Só ${n}`));
    await clicar(linhaDoMenu("Mover para…"));
    await esperar();
    const menu = document.querySelector('[role="menu"]')!;
    expect(menu.getAttribute("aria-label")).toBe("Mover para");
    expect(Array.from(menu.querySelectorAll('[role^="menuitem"]')).map((e) => e.textContent)).toEqual(["Nova pasta…"]);
    expect(menu.querySelector('[role="separator"]')).toBeNull();
  });

  it("arrastar um trabalho até o cartão de uma pasta o move para ela; com vários escolhidos, leva todos", async () => {
    await semear();
    await desenhar();
    const mouse = async (em: Element, tipo: string, x: number) => {
      await act(async () => void em.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, button: 0, buttons: tipo === "mouseup" ? 0 : 1, clientX: x, clientY: 0 })));
    };
    const soltar = async (de: Element, para: Element) => {
      await mouse(de, "mousedown", 0);
      await mouse(para, "mousemove", 40);
      expect(para.hasAttribute("data-alvo")).toBe(true);
      expect(document.querySelector(".tt-etiqueta-do-arrasto")?.textContent).toBe("2 trabalhos");
      await mouse(para, "mouseup", 40);
      await esperar(60);
    };
    const pastaAlvo = div.querySelector(`li.tt-pasta:has([data-item="${nomes.pasta}"])`)!;
    await act(async () => itemDoTrabalho(nomes.solto)!.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true })));
    await act(async () => itemDoTrabalho(nomes.outro)!.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true })));
    await soltar(itemDoTrabalho(nomes.solto)!.closest("li")!, pastaAlvo);
    const arquivos = (await armazenamento.listar()).map((a) => a.arquivo);
    expect(arquivos).toContain(`${nomes.pasta}/${nomes.solto}.apud`);
    expect(arquivos).toContain(`${nomes.pasta}/${nomes.outro}.apud`);
  });

  it("Esc no meio do arrastar não leva nada, e o clique que vem depois não abre o trabalho (R14e)", async () => {
    await semear();
    await desenhar();
    const item = itemDoTrabalho(nomes.solto)!;
    const pastaAlvo = div.querySelector(`li.tt-pasta:has([data-item="${nomes.pasta}"])`)!;
    const mouse = async (em: Element, tipo: string, x: number) => {
      await act(async () => void em.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, button: 0, buttons: 1, clientX: x, clientY: 0 })));
    };
    await mouse(item.closest("li")!, "mousedown", 0);
    await mouse(pastaAlvo, "mousemove", 40);
    await tecla(item, "Escape");
    expect(document.querySelector(".tt-etiqueta-do-arrasto")).toBeNull();
    expect(pastaAlvo.hasAttribute("data-alvo")).toBe(false);
    // Como no navegador: o clique vem junto com o soltar.
    await act(async () => {
      item.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
      item.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    });
    await esperar(60);
    expect(aoAbrir).not.toHaveBeenCalled();
    expect((await armazenamento.listar()).map((a) => a.arquivo)).toContain(`${nomes.solto}.apud`);
  });

  it("Ctrl+clique escolhe sem abrir; Esc sai do modo de escolher", async () => {
    await semear();
    await desenhar();
    await act(async () => itemDoTrabalho(nomes.solto)!.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true })));
    expect(aoAbrir).not.toHaveBeenCalled();
    expect(div.querySelector(".tt-selecionar__quantos")?.textContent).toBe("1 escolhido");
    await tecla(itemDoTrabalho(nomes.solto)!, "Escape");
    expect(div.querySelector(".tt-selecionar")).toBeNull();
  });

  it("o teclado: as setas andam pelos trabalhos, F2 renomeia, Delete apaga e o foco fica na lista", async () => {
    await semear();
    await desenhar();
    const primeiro = itemDoTrabalho(nomes.solto)!;
    expect(primeiro.tabIndex).toBe(0);
    await tecla(primeiro, "ArrowRight");
    expect(document.activeElement).toBe(itemDoTrabalho(nomes.dentro));
    await tecla(document.activeElement!, "End");
    expect(document.activeElement).toBe(itemDoTrabalho(nomes.outro));
    await tecla(document.activeElement!, "F2");
    await esperar();
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Renomear o trabalho");
    await tecla(document.querySelector("#tt-campo-do-nome")!, "Escape");
    await esperar();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await tecla(itemDoTrabalho(nomes.outro)!, "Delete");
    await esperar();
    expect(itemDoTrabalho(nomes.outro)).toBeNull();
    expect(document.activeElement?.closest(".tt-cartoes")).not.toBeNull();
  });

  it.each([["n", "KeyN"], ["o", "KeyO"]])("Ctrl+%s abre “Novo trabalho” (o Ctrl+O é o do trabalho aberto, R24)", async (key, code) => {
    await semear();
    await desenhar();
    await act(async () => void window.dispatchEvent(new KeyboardEvent("keydown", { key, code, ctrlKey: true, bubbles: true, cancelable: true })));
    expect(aoNovoTrabalho).toHaveBeenCalledTimes(1);
  });

  it("R10f: ao voltar de um trabalho, ele não fica marcado nem com o foco; o Tab começa por ele", async () => {
    await semear();
    await desenhar({ trabalhoDeOndeVeio: `${nomes.pasta}/${nomes.dentro}.apud` });
    await esperar();
    const item = itemDoTrabalho(nomes.dentro)!;
    expect(item.closest("li")!.hasAttribute("data-de-onde-veio")).toBe(false);
    expect(item.closest("li")!.hasAttribute("data-escolhido")).toBe(false);
    expect(document.activeElement).not.toBe(item);
    expect(item.tabIndex).toBe(0);
  });

  it("renomear um trabalho muda o nome dentro do arquivo e o nome do arquivo, com Desfazer", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.outro}`));
    await clicar(linhaDoMenu("Renomear…"));
    await esperar();
    const campo = document.querySelector<HTMLInputElement>("#tt-campo-do-nome")!;
    expect(campo.value).toBe(nomes.outro);
    await act(async () => {
      const definir = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      definir.call(campo, `Caderno ${n}`);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await clicar(Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find((b) => b.textContent === "Renomear")!);
    await esperar(60);
    const r = lerArquivo(await armazenamento.ler(`Caderno ${n}.apud`));
    expect(r.ok && r.trabalho.nome).toBe(`Caderno ${n}`);
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("Desfazer");
  });

  // ---- R14d: o nome de outro trabalho ----
  const botaoDaJanela = (texto: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find((b) => b.textContent === texto);
  const pedirONome = async (de: string, para: string) => {
    await tecla(itemDoTrabalho(de)!, "F2");
    await esperar();
    const campo = document.querySelector<HTMLInputElement>("#tt-campo-do-nome")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, para);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await clicar(botaoDaJanela("Renomear"));
    await esperar(60);
  };
  const nomeNoArquivo = async (arquivo: string) => {
    const r = lerArquivo(await armazenamento.ler(arquivo));
    return r.ok ? r.trabalho.nome : r.erro;
  };
  const aPergunta = () => Array.from(document.querySelectorAll('[role="dialog"]')).find((j) => j.textContent?.includes("Já existe um trabalho com este nome"));

  it("R14d: com o nome de outro da mesma pasta, pergunta, com o foco em “Manter os dois”; o Esc volta ao campo, com o que se escreveu", async () => {
    await semear();
    await desenhar();
    await pedirONome(nomes.outro, `  ${nomes.solto.toUpperCase()}`);
    expect(aPergunta()?.textContent).toContain(`“${nomes.solto.toUpperCase()}” já está nesta pasta. Se mantiver os dois, este fica “${nomes.solto.toUpperCase()}\u00a0(2)”.`);
    expect(document.activeElement?.textContent).toBe("Manter os dois");
    await tecla(document.activeElement!, "Escape");
    await esperar();
    expect(aPergunta()).toBeUndefined();
    const campo = document.querySelector<HTMLInputElement>("#tt-campo-do-nome")!;
    expect(campo.value).toBe(`  ${nomes.solto.toUpperCase()}`);
    expect(document.activeElement).toBe(campo);
    expect(await nomeNoArquivo(`${nomes.outro}.apud`)).toBe(nomes.outro);
  });

  it("R14d: “Manter os dois” põe o número na tela e no arquivo; em outra pasta, não pergunta", async () => {
    await semear();
    await desenhar();
    await pedirONome(nomes.outro, nomes.solto);
    await clicar(botaoDaJanela("Manter os dois"));
    await esperar(60);
    expect(itemDoTrabalho(`${nomes.solto} (2)`)).not.toBeNull();
    expect(await nomeNoArquivo(`${nomes.solto} (2).apud`)).toBe(`${nomes.solto} (2)`);
    await pedirONome(`${nomes.solto} (2)`, nomes.dentro);
    expect(aPergunta()).toBeUndefined();
    expect(await nomeNoArquivo(`${nomes.dentro}.apud`)).toBe(nomes.dentro);
  });

  it("R14d: “Substituir” deixa um só na lista, com o aviso; “Desfazer” devolve os dois", async () => {
    await semear();
    await desenhar();
    await pedirONome(nomes.outro, nomes.solto);
    await clicar(botaoDaJanela("Substituir"));
    await esperar(60);
    const naTela = () => Array.from(div.querySelectorAll(".tt-cartao__nome")).map((e) => e.textContent);
    expect(naTela().filter((x) => x?.startsWith(nomes.solto))).toEqual([nomes.solto]);
    expect(itemDoTrabalho(nomes.outro)).toBeNull();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain(`Renomeado para “${nomes.solto}”. O outro foi para a Lixeira do Windows.`);
    await clicar(Array.from(document.querySelectorAll(".ap-aviso button")).find((b) => b.textContent === "Desfazer"));
    await esperar(80);
    expect(naTela()).toEqual([nomes.solto, nomes.dentro, nomes.outro]);
    expect(await nomeNoArquivo(`${nomes.outro}.apud`)).toBe(nomes.outro);
  });

  it("R14d: apagar e, com o “Desfazer” na tela, dar o nome dele a outro: não pergunta, e o aviso do apagado sai", async () => {
    await semear();
    await desenhar();
    await tecla(itemDoTrabalho(nomes.solto)!, "Delete");
    await esperar();
    await pedirONome(nomes.outro, nomes.solto);
    expect(aPergunta()).toBeUndefined();
    expect(await nomeNoArquivo(`${nomes.solto}.apud`)).toBe(nomes.solto);
    await expect(armazenamento.ler(`${nomes.outro}.apud`)).rejects.toThrow();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("Renomeado para");
  });

  it("R14d: a prévia que era feita quando o nome passou para outro trabalho não fica nele", async () => {
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:x");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    n++;
    const nome = `Trocado ${n}`;
    const arquivo = await armazenamento.criar(nome, escreverArquivo(trabalho(nome)));
    const PNG = (b: number) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, b]);
    const soltar: ((p: Uint8Array) => void)[] = [];
    const fazer = vi.fn(() => new Promise<Uint8Array>((r) => void soltar.push(r)));
    await desenhar({ pecasDasPrevias: { guarda, fazer, esperaAntes: 0 } });
    expect(fazer).toHaveBeenCalledTimes(1);
    await armazenamento.salvar(arquivo, escreverArquivo({ ...trabalho(nome), criadoEm: "2026-01-01T00:00:00.000Z" }));
    await act(async () => soltar[0](PNG(1)));
    await esperar();
    expect(await guarda.lerPrevia(arquivo)).toBeNull();
    expect(fazer).toHaveBeenCalledTimes(2);
    await act(async () => soltar[1](PNG(2)));
    await esperar();
    expect((await guarda.lerPrevia(arquivo))?.at(-1)).toBe(2);
    vi.restoreAllMocks();
  });

  it("a prévia da primeira página: a folha em branco com o nome até ela ficar pronta; depois, guardada e usada de novo", async () => {
    const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const criar = vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:previa-${Math.random()}`);
    const revogar = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    try {
      n++;
      await armazenamento.criar(`Com prévia ${n}`, escreverArquivo(trabalho(`Com prévia ${n}`)));
      let soltar: () => void = () => {};
      const fazer = vi.fn(() => new Promise<Uint8Array>((r) => (soltar = () => r(PNG))));
      await act(async () => raiz.render(<TelaTrabalhos aoAbrir={aoAbrir} aoNovoTrabalho={aoNovoTrabalho} aoImportar={aoImportar} guarda={guarda} pecasDasPrevias={{ guarda, fazer, esperaAntes: 0 }} />));
      await esperar();
      const cartao = () => itemDoTrabalho(`Com prévia ${n}`)!.closest("li")!;
      // O nome na folha sem prévia é desenhado pelo CSS (data-nome): o botão do cartão não repete o nome em texto, e o axe não
      // acusa o nome lido diferente do texto à vista (R8g, o resto da R8a).
      expect(cartao().querySelector(".tt-folha__nome")?.getAttribute("data-nome")).toBe(`Com prévia ${n}`);
      expect(cartao().querySelector(".tt-folha__nome")?.textContent).toBe("");
      expect(itemDoTrabalho(`Com prévia ${n}`)!.textContent).toBe(`Com prévia ${n}`);
      expect(cartao().querySelector("img")).toBeNull();
      await act(async () => soltar());
      await esperar();
      expect(cartao().querySelector("img.tt-folha__imagem")).not.toBeNull();
      expect((await guarda.previasFeitas()).map((f) => f.arquivo)).toContain(`Com prévia ${n}.apud`);
      // Desenhada de novo (a pessoa voltou à tela): a guardada aparece, e nada é refeito.
      act(() => raiz.unmount());
      raiz = createRoot(div);
      fazer.mockClear();
      await act(async () => raiz.render(<TelaTrabalhos aoAbrir={aoAbrir} aoNovoTrabalho={aoNovoTrabalho} aoImportar={aoImportar} guarda={guarda} pecasDasPrevias={{ guarda, fazer, esperaAntes: 0 }} />));
      await esperar();
      expect(cartao().querySelector("img.tt-folha__imagem")).not.toBeNull();
      expect(fazer).not.toHaveBeenCalled();
    } finally {
      criar.mockRestore();
      revogar.mockRestore();
    }
  });

  it.each([["renomear", true], ["apagar", false]] as const)("R17a: %s a pasta com um trabalho dela à espera da Lixeira: ele vai antes, e não volta à lista", async (_, renomear) => {
    await semear();
    await desenhar();
    const dentro = `${nomes.pasta}/${nomes.dentro}.apud`;
    await clicar(porRotulo(`Mais opções de ${nomes.dentro}`));
    await clicar(linhaDoMenu("Apagar"));
    await clicar(porRotulo(`Mais opções da pasta ${nomes.pasta}`));
    await clicar(linhaDoMenu(renomear ? "Renomear…" : "Apagar a pasta…"));
    const janela = document.querySelector('[role="dialog"], [role="alertdialog"]')!;
    if (renomear) {
      const campo = janela.querySelector("input")!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, `${nomes.pasta} novo`);
        campo.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    await clicar(Array.from(janela.querySelectorAll("button")).find((b) => b.textContent === (renomear ? "Renomear" : "Apagar a pasta")));
    await esperar(60);
    const ficaram = (await armazenamento.listar()).map((a) => a.arquivo);
    expect(ficaram.filter((a) => a.includes(nomes.dentro))).toEqual([]);
    expect(ficaram).not.toContain(dentro);
    expect(itemDoTrabalho(nomes.dentro)).toBeNull();
  });

  it("duplicar faz “(cópia) …” ao lado, na mesma pasta", async () => {
    await semear();
    await desenhar();
    await clicar(porRotulo(`Mais opções de ${nomes.dentro}`));
    await clicar(linhaDoMenu("Duplicar"));
    await esperar(60);
    const arquivos = (await armazenamento.listar()).map((a) => a.arquivo);
    expect(arquivos).toContain(`${nomes.pasta}/(cópia) ${nomes.dentro}.apud`);
  });
});

describe("a colmeia volta para a tela Trabalhos, fora das pastas", () => {
  it("a aba “Trabalhos” clicada de dentro de uma pasta também volta à tela inteira; vinda de Modelos, abre na pasta (R8f, linha 66)", async () => {
    localStorage.clear();
    const pasta = `Gaveta ${++n}`;
    await armazenamento.criarPasta(pasta);
    await armazenamento.criar(`Na gaveta ${n}`, escreverArquivo(trabalho(`Na gaveta ${n}`)), pasta);
    lembrarPasta(pasta);
    const div = document.createElement("div");
    document.body.appendChild(div);
    const raiz = createRoot(div);
    await act(async () => raiz.render(<Painel aoAbrir={() => {}} temaEscolhido="claro" aoEscolherTema={() => {}} />));
    await esperar();
    const aba = (nome: string) => Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-barra__aba")).find((b) => b.textContent === nome)!;
    // De Modelos para Trabalhos: a pasta de antes continua aberta.
    await act(async () => aba("Modelos").click());
    await act(async () => aba("Trabalhos").click());
    await esperar();
    expect(div.querySelector("h1")?.textContent).toBe(pasta);
    // Já em Trabalhos, dentro da pasta: a aba leva à tela inteira.
    await act(async () => aba("Trabalhos").click());
    await esperar();
    expect(div.querySelector("h1")?.textContent).toBe("Todos os trabalhos");
    act(() => raiz.unmount());
    div.remove();
    localStorage.clear();
  });

  it("de dentro de uma pasta, ou de outra aba, a colmeia leva ao início", async () => {
    localStorage.clear();
    const pasta = `Coleção ${++n}`;
    await armazenamento.criarPasta(pasta);
    await armazenamento.criar(`Dentro ${n}`, escreverArquivo(trabalho(`Dentro ${n}`)), pasta);
    lembrarPasta(pasta);
    const div = document.createElement("div");
    document.body.appendChild(div);
    const raiz = createRoot(div);
    await act(async () => raiz.render(<Painel aoAbrir={() => {}} temaEscolhido="claro" aoEscolherTema={() => {}} />));
    await esperar();
    expect(div.querySelector("h1")?.textContent).toBe(pasta);
    await act(async () => Array.from(div.querySelectorAll<HTMLButtonElement>(".tt-barra__aba")).find((b) => b.textContent === "Modelos")!.click());
    await act(async () => div.querySelector<HTMLButtonElement>('[aria-label="Ir para o início"]')!.click());
    await esperar();
    expect(div.querySelector('.tt-barra__aba[aria-current="page"]')?.textContent).toBe("Trabalhos");
    expect(div.querySelector("h1")?.textContent).toBe("Todos os trabalhos");
    act(() => raiz.unmount());
    div.remove();
    localStorage.clear();
  });
});
