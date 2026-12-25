// @vitest-environment jsdom
// A tela Biblioteca (R6j): o comportamento, com uma biblioteca na memória e trabalhos de mentira. O que se vê é conferido
// no Chrome (documentos/estado/R6j.md); aqui, o clique, o teclado, o que abre e o que fica gravado.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escreverConferido, lerArquivoSemDerrubar, type Trabalho } from "../../arquivos/formato";
import { escreverBiblioteca } from "../../biblioteca/arquivo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import { criarLojaDaBiblioteca, type LojaDaBiblioteca } from "../../biblioteca/guardada";
import { documentoVazio, type Referencia } from "../../documento/modelo";
import { modeloEmbutido } from "../../modelos/embutidos";
import { LugarDosAvisos, limparOsAvisos } from "../../pecas/Aviso";
import type { EstiloDoFormulario } from "../estilo-do-formulario";
import { TEMPO_DA_GAVETA_MS } from "../moldura/GavetaDaMoldura";
import { TelaBiblioteca } from "./TelaBiblioteca";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const T1 = "2026-12-01T10:00:00.000Z";
const T2 = "2026-12-02T10:00:00.000Z";
const AGORA = "2026-12-03T10:00:00.000Z";
const livro = (id: string, sobrenome: string, titulo: string, mais: Partial<Referencia> = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano: 2019 }, ...mais }) as Referencia;

/** Um estilo de mentira: a referência é "SOBRENOME. Título." (o motor de verdade roda num worker). */
const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: `${r.autores[0] && "sobrenome" in r.autores[0] ? r.autores[0].sobrenome.toUpperCase() : ""}. ` }, { texto: r.titulo, negrito: true }, { texto: "." }]),
  camposMostrados: async () => new Set(),
};

let sorteio = 0.05;
const proximo = () => (sorteio = (sorteio + 0.137) % 1);

/** A biblioteca com quatro obras: Silva e Costa (em "Relatório"), Lima (em "Relatório" e "Artigo") e a repetida do Silva (sem trabalho). */
function montar() {
  let b: Biblioteca = BIBLIOTECA_VAZIA;
  const copias: Record<string, Referencia[]> = { [T1]: [], [T2]: [] };
  const gravar = (r: Referencia, trabalho: string) => {
    const g = gravarNaBiblioteca(b, r, { trabalho, doTrabalho: copias[trabalho] ?? [], agora: AGORA, sorteio: proximo });
    b = g.biblioteca;
    copias[trabalho] = [...(copias[trabalho] ?? []), g.obra];
    return g.obra;
  };
  gravar(livro("silva", "Silva", "Clínica e cuidado", { editora: "Ática" }), T1);
  gravar(livro("costa", "Costa", "Escuta no CAPS"), T1);
  const lima = gravar(livro("lima", "Lima", "Psicologia social"), T1);
  copias[T2] = [{ ...lima, id: "lima-no-artigo" }];
  gravar(livro("silva2", "Silva", "Clínica e cuidado.", { editora: "Vozes" }), "solta");
  const trabalhos: TrabalhoDaPasta[] = [
    { arquivo: "Relatório.apud", nome: "Relatório", criadoEm: T1, referencias: copias[T1] },
    { arquivo: "Artigo.apud", nome: "Artigo", criadoEm: T2, referencias: copias[T2] },
  ];
  return { b, trabalhos };
}

describe("a tela Biblioteca (R6j)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let loja: LojaDaBiblioteca;
  let gravada: string | null;
  const aoAbrirTrabalho = vi.fn();
  let arquivos: Record<string, string>;
  let osTrabalhos: TrabalhoDaPasta[];
  const guarda = { ler: async (a: string) => arquivos[a], guardarCopia: async () => "", salvar: async (a: string, t: string) => void (arquivos[a] = t) };

  const desenhar = async (extra: Partial<React.ComponentProps<typeof TelaBiblioteca>> = {}, trabalhos = osTrabalhos) => {
    await act(async () =>
      raiz.render(
        <>
          <TelaBiblioteca loja={loja} lerTrabalhos={async () => trabalhos} aoAbrirTrabalho={aoAbrirTrabalho} estilo={estilo} guarda={guarda} {...extra} />
          <LugarDosAvisos />
        </>,
      ),
    );
    await esperar();
  };
  const esperar = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const clicar = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
  const tecla = (el: Element, key: string) =>
    act(async () => {
      (el as HTMLElement).focus();
      el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  const linhas = () => Array.from(div.querySelectorAll<HTMLElement>(".ob-linha"));
  const item = (titulo: string) => linhas().find((l) => l.querySelector(".ob-titulo-texto")?.textContent === titulo)!;
  const botao = (texto: string, onde: ParentNode = document) => Array.from(onde.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === texto);
  const linhaDoMenu = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>('[role^="menuitem"]')).find((b) => b.textContent?.includes(texto));
  const rotulado = (nome: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${nome}"]`);
  const titulos = () => linhas().map((l) => l.querySelector(".ob-titulo-texto")?.textContent);
  // O que está fechando ainda se vê por 0,24 s (R18b): aberto, só o da gaveta aberta.
  const painel = () => div.querySelector<HTMLElement>(".md-gaveta[data-aberta] .ob-painel");
  const abrirObra = async (titulo: string) => {
    await clicar(item(titulo).querySelector(".ob-item"));
    await esperar();
  };
  /** A tecla de menu na linha: Editar, Juntar, Ignorar e Apagar. */
  const menuDaObra = (titulo: string) => tecla(item(titulo).querySelector(".ob-item")!, "ContextMenu");
  const doAlto = async (texto: string) => {
    await clicar(rotulado("Mais opções da Biblioteca"));
    await clicar(linhaDoMenu(texto));
  };
  const filtrar = async (texto: string) => {
    await clicar(rotulado("Filtrar"));
    await clicar(linhaDoMenu(texto));
  };

  beforeEach(() => {
    localStorage.clear();
    const { b, trabalhos } = montar();
    osTrabalhos = trabalhos;
    gravada = escreverBiblioteca(b);
    loja = criarLojaDaBiblioteca({ ler: async () => gravada, salvar: async (t) => void (gravada = t), guardarEstragada: async () => "" });
    aoAbrirTrabalho.mockReset();
    arquivos = {};
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    limparOsAvisos();
  });

  it("a lista: Autor, Ano, Título, Etiquetas e Anotações; o autor em cima da ordem, e o número de obras no alto", async () => {
    await desenhar();
    expect(Array.from(div.querySelectorAll(".ob-lista__cabeca > span")).map((s) => s.textContent)).toEqual(["Autor", "Ano", "Título", "Etiquetas", "Anotações", ""]);
    expect(div.querySelector("h1")?.textContent).toBe("Biblioteca");
    expect(div.querySelector(".ob-contagem")?.textContent).toBe("4 obras");
    expect(item("Escuta no CAPS").querySelector(".ob-col-autor")?.textContent).toBe("Costa");
    expect(item("Escuta no CAPS").querySelector(".ob-col-ano")?.textContent).toBe("2019");
    expect(painel()).toBeNull();
    expect(botao("Voltar a “Relatório”")).toBeUndefined();
  });

  it("a obra sem autor aparece pelo título, com “Sem autor” na coluna do autor", async () => {
    const g = gravarNaBiblioteca(montar().b, { id: "lei", tipo: "livro", autores: [], titulo: "Manual de redação", data: { ano: 2020 } } as unknown as Referencia, { trabalho: "solta", doTrabalho: [], agora: AGORA, sorteio: proximo });
    gravada = escreverBiblioteca(g.biblioteca);
    await desenhar();
    expect(item("Manual de redação").querySelector(".ob-col-autor")?.textContent).toBe("Sem autor");
    expect(div.textContent).not.toContain("(sem autor)");
  });

  it("clicar numa obra abre a ficha no painel, com a referência, Editar e “Usada em”; clicar de novo fecha", async () => {
    await desenhar();
    await abrirObra("Escuta no CAPS");
    expect(painel()!.textContent).toContain("COSTA. Escuta no CAPS.");
    expect(botao("Editar", painel()!)).toBeTruthy();
    expect(painel()!.textContent).toContain("Usada em");
    await abrirObra("Escuta no CAPS");
    expect(painel()).toBeNull();
    // Com o painel aberto, a coluna das etiquetas sai da tabela, e só volta quando ele acabou de sair (R18b).
    await abrirObra("Escuta no CAPS");
    const colunas = () => div.querySelector(".ob-lista__cabeca")!.textContent;
    expect(colunas()).not.toContain("Etiquetas");
    await abrirObra("Escuta no CAPS");
    expect(div.querySelector(".md-gaveta[inert] .ob-painel")).not.toBeNull();
    expect(colunas()).not.toContain("Etiquetas");
    await act(() => new Promise((r) => setTimeout(r, TEMPO_DA_GAVETA_MS + 30)));
    expect(div.querySelector(".ob-painel")).toBeNull();
    expect(colunas()).toContain("Etiquetas");
  });

  it("o ✕ e o Esc fecham o painel, e o foco volta para a linha", async () => {
    await desenhar();
    await abrirObra("Escuta no CAPS");
    await clicar(rotulado("Fechar o painel"));
    await esperar();
    expect(painel()).toBeNull();
    expect(document.activeElement).toBe(item("Escuta no CAPS").querySelector(".ob-item"));
    await abrirObra("Escuta no CAPS");
    await tecla(item("Escuta no CAPS").querySelector(".ob-item")!, "Escape");
    expect(painel()).toBeNull();
  });

  it("com o painel aberto, ↓ passa para a obra de baixo", async () => {
    await desenhar();
    await abrirObra("Escuta no CAPS");
    const proxima = titulos()[titulos().indexOf("Escuta no CAPS") + 1]!;
    await tecla(item("Escuta no CAPS").querySelector(".ob-item")!, "ArrowDown");
    await esperar();
    expect(painel()!.querySelector("h2")?.textContent).toBe(proxima);
  });

  it("“Usada em” lista os trabalhos, e cada nome abre o seu", async () => {
    await desenhar();
    await abrirObra("Psicologia social");
    expect(Array.from(painel()!.querySelectorAll(".ob-usada")).map((b) => b.textContent)).toEqual(["Artigo", "Relatório"]);
    await clicar(botao("Artigo", painel()!));
    expect(aoAbrirTrabalho).toHaveBeenLastCalledWith("Artigo.apud");
    await abrirObra("Clínica e cuidado.");
    expect(painel()!.textContent).toContain("Adicionar a um trabalho");
  });

  it("a ordem se troca no cabeçalho: Ano começa nas mais novas, e de novo inverte", async () => {
    const g = gravarNaBiblioteca(montar().b, livro("zeta", "Zeta", "A mais nova", { data: { ano: 2024 } }), { trabalho: "solta", doTrabalho: [], agora: AGORA, sorteio: proximo });
    gravada = escreverBiblioteca(g.biblioteca);
    await desenhar();
    expect(titulos().at(-1)).toBe("A mais nova");
    await clicar(rotulado("Ordenar por ano"));
    expect(titulos()[0]).toBe("A mais nova");
    await clicar(div.querySelector('button[aria-label^="Ano, ordenado"]'));
    expect(titulos().at(-1)).toBe("A mais nova");
  });

  it("as setas andam pela lista, Home e End vão às pontas", async () => {
    await desenhar();
    const itens = () => Array.from(div.querySelectorAll<HTMLElement>("[data-item]"));
    await tecla(itens()[0], "ArrowDown");
    expect(document.activeElement).toBe(itens()[1]);
    await tecla(itens()[1], "End");
    expect(document.activeElement).toBe(itens()[3]);
    await tecla(itens()[3], "Home");
    expect(document.activeElement).toBe(itens()[0]);
    // Uma parada só do Tab na lista.
    expect(itens().filter((i) => i.tabIndex === 0)).toHaveLength(1);
  });

  it("o filtro: um trabalho, Sem trabalho e Repetidas, com o número de cada um", async () => {
    await desenhar();
    await filtrar("Artigo");
    expect(titulos()).toEqual(["Psicologia social"]);
    expect(div.querySelector(".ob-filtro")?.textContent).toBe("Artigo");
    await filtrar("Sem trabalho");
    expect(titulos()).toEqual(["Clínica e cuidado."]);
    await filtrar("Repetidas");
    expect(titulos()).toEqual(["Clínica e cuidado", "Clínica e cuidado."]);
    // Na lista das repetidas, o cabeçalho não ordena: as iguais ficam juntas.
    expect(rotulado("Ordenar por ano")?.disabled).toBe(true);
    await clicar(div.querySelector(".ob-filtro"));
    expect(titulos()).toHaveLength(4);
  });

  it("com um filtro ligado, o alto diz quantas obras aparecem de quantas há", async () => {
    await desenhar();
    const contagem = () => div.querySelector(".ob-contagem")?.textContent;
    await filtrar("Artigo");
    expect(contagem()).toBe("1 de 4 obras");
    await clicar(div.querySelector(".ob-filtro"));
    expect(contagem()).toBe("4 obras");
  });

  it("apagar uma obra em uso (M-45): a confirmação diz quem fica com a cópia; o foco começa em Cancelar; apagar tira da biblioteca", async () => {
    await desenhar();
    await menuDaObra("Escuta no CAPS");
    await clicar(linhaDoMenu("Apagar da biblioteca…"));
    const janela = document.querySelector('[role="alertdialog"], [role="dialog"]')!;
    expect(janela.textContent).toContain("Apagar “Escuta no CAPS” da Biblioteca?");
    expect(janela.textContent).toContain("“Relatório” usa esta obra e fica com uma cópia dela, só nele.");
    expect(document.activeElement?.textContent).toBe("Cancelar");
    await clicar(botao("Apagar a obra"));
    await esperar();
    expect(linhas().map((l) => l.querySelector(".ob-titulo-texto")?.textContent)).not.toContain("Escuta no CAPS");
    expect(loja.atual()!.obras).toHaveLength(3);
    expect(loja.atual()!.apagadas).toHaveLength(1);
  });

  it("Juntar (M-46): duas escolhidas, a janela só com os campos diferentes, “Juntar” em vermelho; fica uma obra só", async () => {
    await desenhar();
    await doAlto("Selecionar");
    await clicar(item("Clínica e cuidado").querySelector(".ob-item"));
    await clicar(item("Clínica e cuidado.").querySelector(".ob-item"));
    expect(div.querySelector(".tt-selecionar")?.textContent).toContain("2 escolhidas");
    await clicar(botao("Juntar…"));
    const janela = document.querySelector('[role="dialog"]')!;
    expect(janela.textContent).toContain("Juntar obras");
    expect(Array.from(janela.querySelectorAll(".ob-juntar__campo")).map((c) => c.textContent)).toEqual(["Editora", "Título"]);
    expect(janela.textContent).toContain("O trabalho passa a usar esta obra. Não dá para desfazer.");
    expect(document.activeElement?.textContent).toBe("Cancelar");
    expect(botao("Juntar", janela)?.getAttribute("data-variante")).toBe("perigoso");
    // Fica a mais usada (a do Relatório); a editora da outra.
    await clicar(Array.from(janela.querySelectorAll<HTMLElement>('[role="radio"]')).find((r) => r.textContent?.includes("Vozes")));
    await clicar(botao("Juntar", janela));
    await esperar();
    const b = loja.atual()!;
    expect(b.obras).toHaveLength(3);
    const silva = b.obras.find((o) => o.obra.titulo === "Clínica e cuidado")!;
    expect(silva.obra).toMatchObject({ editora: "Vozes" });
    expect(Object.values(b.juntadas ?? {})).toEqual([silva.codigo]);
  });

  it("Adicionar a um trabalho (M-48): as escolhidas entram no arquivo do trabalho, e o aviso traz “Abrir”", async () => {
    const t: Trabalho = { nome: "Artigo", modelo: modeloEmbutido("ABNT")!, ajustes: {}, criadoEm: T2, modificadoEm: T2, documento: { ...documentoVazio(), referencias: [] } };
    arquivos["Artigo.apud"] = escreverConferido(t);
    await desenhar();
    await doAlto("Selecionar");
    await clicar(item("Escuta no CAPS").querySelector(".ob-item"));
    await clicar(item("Clínica e cuidado").querySelector(".ob-item"));
    await clicar(Array.from(div.querySelectorAll(".tt-selecionar button")).find((b) => b.textContent?.startsWith("Adicionar a um trabalho")));
    await clicar(linhaDoMenu("Artigo"));
    await esperar();
    const r = lerArquivoSemDerrubar(arquivos["Artigo.apud"]);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.referencias.map((x) => x.titulo).sort()).toEqual(["Clínica e cuidado", "Escuta no CAPS"]);
    expect(document.body.textContent).toContain("2 obras entraram em “Artigo”.");
    await clicar(botao("Abrir"));
    expect(aoAbrirTrabalho).toHaveBeenCalledWith("Artigo.apud");
  });

  it("Editar abre a janela com o formulário; Salvar muda a obra na biblioteca", async () => {
    await desenhar();
    await menuDaObra("Escuta no CAPS");
    await clicar(linhaDoMenu("Editar…"));
    const janela = document.querySelector('[role="dialog"]')!;
    expect(janela.querySelector(".ap-janela__titulo, h2")?.textContent).toContain("Editar obra");
    const titulo = Array.from(janela.querySelectorAll<HTMLInputElement>("input")).find((i) => i.value === "Escuta no CAPS")!;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(titulo, "Escuta no CAPS II");
      titulo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => botao("Salvar", janela)!.click());
    await esperar();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(loja.atual()!.obras.map((o) => o.obra.titulo)).toContain("Escuta no CAPS II");
  });

  it("Nova obra abre a janela com a busca no alto e o formulário", async () => {
    await desenhar();
    await clicar(botao("Nova obra"));
    const janela = document.querySelector('[role="dialog"]')!;
    expect(janela.textContent).toContain("Nova obra");
    expect(janela.querySelector("form.form-ref")).not.toBeNull();
  });

  it("vinda de um trabalho, a tela tem “Voltar a …”, que abre o trabalho", async () => {
    await desenhar({ voltarA: { arquivo: "Relatório.apud", nome: "Relatório" } });
    await clicar(botao("Voltar a “Relatório”"));
    expect(aoAbrirTrabalho).toHaveBeenCalledWith("Relatório.apud");
  });

  const soltarUmBib = async () => {
    const bib = "@book{novo, author={Ribeiro, Darcy}, title={O povo brasileiro}, year={1995}, publisher={Companhia das Letras}}";
    const arquivo = new File([bib], "obras.bib", { type: "text/plain" });
    const tela = div.querySelector(".ob-tela")!;
    const evento = new Event("drop", { bubbles: true, cancelable: true }) as Event & { dataTransfer?: unknown };
    evento.dataTransfer = { files: [arquivo], types: ["Files"] };
    await act(async () => void tela.dispatchEvent(evento));
    // Espera a obra lida aparecer na janela, e não um tempo fixo: ler o arquivo leva um tempo que muda, e numa
    // máquina ocupada (o check do GitHub) passava dos 80 ms de antes (linha 78 da lista final da R7c).
    const chegou = () => document.querySelector('[role="dialog"]')?.textContent?.includes("Ribeiro");
    for (let vez = 0; vez < 100 && !chegou(); vez++) await esperar(30);
  };

  it("arrastar um arquivo de obras para a Biblioteca abre a janela Importar obras (R6m-2); Importar fecha a janela e avisa", async () => {
    await desenhar();
    await soltarUmBib();
    const janela = document.querySelector('[role="dialog"]')!;
    expect(janela.querySelector("h2")?.textContent).toBe("Importar obras");
    expect(janela.textContent).toContain("Ribeiro");
    // Na Biblioteca não há trabalho aberto: nada de “Usar neste trabalho”.
    expect(janela.textContent).not.toContain("Usar neste trabalho");
    await act(async () => botao("Importar 1 obra", janela)!.click());
    await esperar();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(loja.atual()!.obras.map((o) => o.obra.titulo)).toContain("O povo brasileiro");
    expect(document.querySelector('[role="status"]')?.textContent).toContain("1 obra entrou na biblioteca.");
  });

  it("o Esc fecha a janela Importar obras sem importar nada", async () => {
    await desenhar();
    await soltarUmBib();
    await tecla(document.activeElement!, "Escape");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(loja.atual()!.obras.map((o) => o.obra.titulo)).not.toContain("O povo brasileiro");
  });

  it("sem obras: o vazio, com Nova obra e Importar…", async () => {
    gravada = escreverBiblioteca(BIBLIOTECA_VAZIA);
    loja = criarLojaDaBiblioteca({ ler: async () => gravada, salvar: async (t) => void (gravada = t), guardarEstragada: async () => "" });
    await desenhar({}, []);
    expect(div.querySelector(".ap-vazio")?.textContent).toContain("Nenhuma obra ainda");
    // Polimento da R6m-2: sem obras, nada de busca, filtros, Importar/Exportar no alto; o vazio traz os dois botões.
    expect(div.querySelector('input[aria-label="Buscar obra ou DOI"]')).toBeNull();
    expect(rotulado("Mais opções da Biblioteca")).toBeNull();
    expect(rotulado("Filtrar")).toBeNull();
    expect(botao("Nova obra", div.querySelector(".ap-vazio")!)).toBeTruthy();
    expect(botao("Importar…", div.querySelector(".ap-vazio")!)).toBeTruthy();
    // R14c (33): "Importar…" antes de "Nova obra", que continua a principal.
    const textos = Array.from(div.querySelectorAll(".ap-vazio button")).map((b) => b.textContent?.trim());
    expect(textos).toEqual(["Importar…", "Nova obra"]);
  });

  it("com obras, o alto tem a busca, o Filtrar e, no ⋯, Importar, Exportar e Selecionar", async () => {
    await desenhar();
    expect(div.querySelector('input[aria-label="Buscar obra ou DOI"]')).not.toBeNull();
    expect(rotulado("Filtrar")).not.toBeNull();
    await clicar(rotulado("Mais opções da Biblioteca"));
    for (const texto of ["Importar…", "Exportar…", "Selecionar", "Cadastradas por último"]) expect(linhaDoMenu(texto), texto).toBeTruthy();
    await clicar(linhaDoMenu("Exportar…"));
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Exportar");
  });

  // R19c: enquanto a Biblioteca ainda conta, o filtro "Faltam dados" não diz "0".
  it("“Faltam dados” só mostra o número quando a conta termina", async () => {
    let chegar: (t: TrabalhoDaPasta[]) => void = () => {};
    await desenhar({ lerTrabalhos: () => new Promise<TrabalhoDaPasta[]>((r) => (chegar = r)) });
    await clicar(rotulado("Filtrar"));
    expect(linhaDoMenu("Faltam dados")?.textContent).toBe("Faltam dados");
    await act(async () => chegar(osTrabalhos));
    await esperar();
    expect(linhaDoMenu("Faltam dados")?.textContent).toMatch(/^Faltam dados\d+$/);
  });

  // R14c (13): a obra salva aparece; a busca que a esconderia se limpa.
  it("salvar uma obra que a busca esconderia limpa a busca", async () => {
    await desenhar();
    const busca = div.querySelector<HTMLInputElement>('input[aria-label="Buscar obra ou DOI"]')!;
    const escrever = async (el: HTMLInputElement, texto: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, texto);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
    await escrever(busca, "Escuta");
    await menuDaObra("Escuta no CAPS");
    await clicar(linhaDoMenu("Editar…"));
    const janela = document.querySelector('[role="dialog"]')!;
    const titulo = Array.from(janela.querySelectorAll("label")).find((l) => /^Título/.test(l.textContent ?? ""))!;
    await escrever(document.getElementById(titulo.htmlFor) as HTMLInputElement, "Outro nome");
    await act(async () => void janela.querySelector<HTMLFormElement>("form")!.requestSubmit());
    await esperar(100);
    expect(busca.value).toBe("");
    expect(item("Outro nome")).toBeTruthy();
  });

  // R11b: "Ignorar os dados que faltam" no ⋯ da obra com a etiqueta; o aviso tem "Desfazer".
  it("“Ignorar os dados que faltam” só na obra com a etiqueta; grava a marca, e o “Desfazer” do aviso a tira", async () => {
    const comEditora: EstiloDoFormulario = { ...estilo, camposMostrados: async () => new Set(["editora"] as never[]) };
    await desenhar({ estilo: comEditora });
    expect(item("Escuta no CAPS").querySelector(".ob-ponto")?.getAttribute("aria-label")).toContain("Faltam dados");
    expect(item("Clínica e cuidado").querySelector(".ob-ponto")).toBeNull();
    await menuDaObra("Clínica e cuidado");
    expect(linhaDoMenu("Ignorar os dados que faltam")).toBeUndefined();
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await menuDaObra("Escuta no CAPS");
    await clicar(linhaDoMenu("Ignorar os dados que faltam"));
    await esperar();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("Editora: ignorado em Costa (2019).");
    expect(item("Escuta no CAPS").querySelector(".ob-ponto")).toBeNull();
    const costa = () => JSON.parse(gravada!).obras.find((o: { obra: Referencia }) => o.obra.titulo === "Escuta no CAPS");
    expect(costa().obra.ignorados).toEqual(["editora"]);
    expect(costa().revisao).toBe(2);
    await clicar(botao("Desfazer", document.querySelector(".ap-aviso")!));
    await esperar();
    expect(costa().obra.ignorados).toBeUndefined();
    expect(item("Escuta no CAPS").querySelector(".ob-ponto")?.getAttribute("aria-label")).toContain("Faltam dados");
  });
});
