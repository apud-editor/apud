// Os menus do cabeçalho do editor: o que cada um tem e como o teclado anda
// neles (lógica pura) e como a barra aparece fechada (sem navegador).
// Abrir, escolher e a navegação de verdade são vistos num Chrome real, fora do repositório.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import BarraDeMenus from "./BarraDeMenus";
import { ehEscolhivel, menuVizinho, montarMenus, primeiroItem, proximoItem, ultimoItem, type ContextoDosMenus, type ItemDeMenu } from "./menus";

const menu = (id: string, p: Partial<ContextoDosMenus> = {}) => montarMenus(contexto(p)).find((m) => m.id === id)!;

function contexto(p: Partial<ContextoDosMenus> = {}): ContextoDosMenus {
  const nada = () => {};
  return {
    norma: "abnt",
    modelos: [
      { id: "abnt", nome: "ABNT", grupo: "apud" },
      { id: "apa", nome: "APA", grupo: "apud" },
    ],
    painelAberto: null,
    estruturaRecolhida: false,
    verElementos: false,
    modoFoco: false,
    aoAlternarEstrutura: nada,
    aoAlternarVerElementos: nada,
    aoAlternarModoFoco: nada,
    podeCitar: true,
    exportando: false,
    temEscolhasDoAutor: true,
    aoVoltar: nada,
    aoExportar: nada,
    aoAbrirConfiguracoes: nada,
    aoAbrirPreferencias: nada,
    aoTrocarNorma: nada,
    aoAlternarPainel: nada,
    desfazer: nada,
    refazer: nada,
    colar: nada,
    copiar: nada,
    inserir: nada,
    ...p,
  };
}

const rotulos = (itens: ItemDeMenu[]) => itens.filter((i) => i.tipo !== "separador" && i.tipo !== "titulo").map((i) => (i as { rotulo: string }).rotulo);

describe("menus do cabeçalho", () => {
  it("são seis, com o Exibir depois do Editar (17c)", () => {
    expect(montarMenus(contexto()).map((m) => m.rotulo)).toEqual(["Arquivo", "Editar", "Exibir", "Inserir", "Modelo", "Referências"]);
  });

  it("Arquivo › Preferências… abre a janela do programa, com Alt+, ao lado (R6h; R24); o tema e o corretor saíram do menu", () => {
    const aoAbrirPreferencias = vi.fn();
    const arquivo = montarMenus(contexto({ aoAbrirPreferencias }))[0];
    const item = arquivo.itens.find((i) => i.id === "preferencias");
    if (item?.tipo !== "acao") throw new Error("falta o item Preferências…");
    expect(item.rotulo).toBe("Preferências…");
    expect(item.atalho).toBe("Alt+,");
    item.aoEscolher();
    expect(aoAbrirPreferencias).toHaveBeenCalledOnce();
    expect(arquivo.itens.some((i) => i.id.startsWith("tema-") || i.id === "corretor")).toBe(false);
  });

  it("Arquivo: voltar, exportar e as configurações do trabalho", () => {
    const aoAbrirConfiguracoes = vi.fn();
    const itens = montarMenus(contexto({ aoAbrirConfiguracoes }))[0].itens;
    expect(rotulos(itens)).toEqual(expect.arrayContaining(["Voltar para a lista de trabalhos", "Exportar…", "Configurações do trabalho…"]));
    const cfg = itens.find((i) => i.id === "configuracoes");
    if (cfg?.tipo !== "acao") throw new Error("falta o item");
    cfg.aoEscolher();
    expect(aoAbrirConfiguracoes).toHaveBeenCalledWith("mais-usadas", true);
    expect(cfg.atalho).toBe("Ctrl+,");
  });

  it("Arquivo (R6j): “Travar as obras deste trabalho” ou “Destravar as obras deste trabalho…”, conforme o caso, antes das configurações", () => {
    const aoTravar = vi.fn();
    const aoDestravar = vi.fn();
    const ids = (travadas: boolean) => montarMenus(contexto({ obras: { travadas, aoTravar, aoDestravar } }))[0].itens.map((i) => i.id);
    expect(ids(false)).toEqual(expect.arrayContaining(["travar-obras"]));
    expect(ids(false)).not.toContain("destravar-obras");
    expect(ids(true)).not.toContain("travar-obras");
    expect(ids(true).indexOf("destravar-obras")).toBeLessThan(ids(true).indexOf("configuracoes"));
    const item = montarMenus(contexto({ obras: { travadas: true, aoTravar, aoDestravar } }))[0].itens.find((i) => i.id === "destravar-obras");
    if (item?.tipo !== "acao") throw new Error("falta o item");
    expect(item.rotulo).toBe("Destravar as obras deste trabalho…");
    item.aoEscolher();
    expect(aoDestravar).toHaveBeenCalledTimes(1);
    expect(montarMenus(contexto())[0].itens.map((i) => i.id)).not.toContain("sep-obras");
  });

  it("enquanto um arquivo é montado, o item de exportar fica desativado; ele abre a janela Exportar (Alt+X)", () => {
    const exportar = montarMenus(contexto({ exportando: true }))[0].itens.find((i) => i.id === "exportar");
    expect(exportar).toMatchObject({ tipo: "acao", desativado: true, rotulo: "Exportar…", atalho: "Alt+X" });
  });

  it("R15e: “Anotar lendo” fica no menu Referências, e só no trabalho", () => {
    const aoAnotarLendo = vi.fn();
    const item = menu("referencias", { aoAnotarLendo }).itens.find((i) => i.id === "anotar-lendo");
    expect(item).toMatchObject({ rotulo: "Anotar lendo" });
    (item as { aoEscolher: () => void }).aoEscolher();
    expect(aoAnotarLendo).toHaveBeenCalledTimes(1);
    expect(menu("referencias").itens.map((i) => i.id)).not.toContain("anotar-lendo");
  });

  it("Editar: desfazer, refazer, recortar, copiar (W38), colar e colar só o texto (16a), com os atalhos que já valem", () => {
    const itens = menu("editar").itens.filter((i) => i.tipo === "acao");
    expect(itens.map((i) => (i as { atalho?: string }).atalho)).toEqual(["Ctrl+Z", "Ctrl+Y", "Ctrl+X", "Ctrl+C", "Ctrl+V", "Ctrl+Shift+V"]);
    expect(rotulos(itens)).toEqual(["Desfazer", "Refazer", "Recortar", "Copiar", "Colar", "Colar só o texto"]);
  });

  it("W38: Editar › Recortar e Copiar pedem ao editor", () => {
    const copiar = vi.fn();
    const itens = menu("editar", { copiar }).itens;
    const item = (id: string) => itens.find((i) => i.id === id) as { aoEscolher: () => void };
    item("recortar").aoEscolher();
    item("copiar").aoEscolher();
    expect(copiar.mock.calls).toEqual([[true], [false]]);
  });

  it("Editar › Colar só o texto pede o colar sem a estrutura", () => {
    const colar = vi.fn();
    const itens = menu("editar", { colar }).itens;
    const item = (id: string) => itens.find((i) => i.id === id) as { aoEscolher: () => void };
    item("colar").aoEscolher();
    item("colar-so-o-texto").aoEscolher();
    expect(colar.mock.calls).toEqual([[false], [true]]);
  });

  it("Inserir (R6b): a mesma lista da “/” e do “Inserir ▾”, em grupos pequenos (Texto, Tabelas e figuras, Notas e remissões, Página, Partes do trabalho); a citação só se puder citar", () => {
    const grupos = (itens: ItemDeMenu[]) => {
      const feito: Array<[string, string[]]> = [];
      for (const i of itens) {
        if (i.tipo === "titulo") feito.push([i.rotulo, []]);
        else if (i.tipo === "acao") feito[feito.length - 1]?.[1].push(i.rotulo);
      }
      return feito;
    };
    const itens = menu("inserir").itens;
    expect(grupos(itens)).toEqual([
      ["Texto", ["Lista", "Lista em sequência", "Citação longa", "Citação (@)", "Equação", "Teorema, definição…", "Epígrafe"]],
      ["Tabelas e figuras", ["Tabela", "Quadro", "Figura", "Código", "Algoritmo", "Cronograma…"]],
      ["Notas e remissões", ["Nota de rodapé", "Referência cruzada…", "Referência da obra…", "Marcar no índice…", "Idioma do trecho…"]],
      ["Página", ["Quebra de página", "Página em branco", "Página deitada", "Espaço"]],
      ["Partes do trabalho", ["Lista de referências", "Glossário", "Apêndice", "Anexo", "Índice remissivo"]],
    ]);
    // Sem poder citar, só a citação sai.
    expect(rotulos(menu("inserir", { podeCitar: false }).itens)).not.toContain("Citação (@)");
    // O menu do cabeçalho tem a busca no alto, como o “Inserir ▾”.
    expect(montarMenus(contexto()).find((m) => m.id === "inserir")?.busca?.rotulo).toBe("Buscar o que inserir");
    // R3g-4 (Francisco, 14/12/2026, à noite: a leitura B): as seções de um tipo só entram ao criar o trabalho.
    expect(JSON.stringify(montarMenus(contexto()))).not.toMatch(/squeleto|Seções de um tipo/);
  });

  it("Inserir (R8c, linha 58): o grupo Abertura vem no fim, com “ir até” no que já existe; o menu Modelo deixou de ter “Adicionar à abertura…”", () => {
    const escolhidas: string[] = [];
    const pecas = [
      { id: "abertura:capa", rotulo: "Capa", buscas: [], pedido: { acao: "ir" as const, indice: 0 }, irAte: true, onde: "menu" as const },
      { id: "abertura:dedicatoria", rotulo: "Dedicatória", buscas: [], pedido: { acao: "adicionar" as const, tipo: "dedicatoria" as const }, onde: "menu" as const },
      { id: "abertura:resumo:en", rotulo: "Resumo (Inglês)", buscas: [], pedido: { acao: "adicionar" as const, tipo: "resumo" as const }, onde: "barra" as const },
    ];
    const itens = menu("inserir", { pecasDaAbertura: () => pecas, aoEscolherPecaDaAbertura: (p) => void escolhidas.push(p.id) }).itens;
    const i = itens.findIndex((x) => x.tipo === "titulo" && x.rotulo === "Abertura");
    expect(i).toBeGreaterThan(0);
    const depois = itens.slice(i + 1);
    // Só o que é do menu (a linha por idioma é da “/”).
    expect(depois.map((x) => (x as { rotulo: string }).rotulo)).toEqual(["Capa", "Dedicatória"]);
    expect(depois[0]).toMatchObject({ irAte: true });
    expect(depois[1]).not.toHaveProperty("irAte");
    if (depois[1].tipo !== "acao") throw new Error();
    depois[1].aoEscolher();
    expect(escolhidas).toEqual(["abertura:dedicatoria"]);
    expect(rotulos(menu("modelo").itens)).not.toContain("Adicionar à abertura…");
    // Sem trabalho em volta, o grupo não aparece.
    expect(menu("inserir").itens.some((x) => x.tipo === "titulo" && x.rotulo === "Abertura")).toBe(false);
  });

  it("Inserir: o que já existe e é único mostra “ir até” no lugar do atalho; os outros itens, o ícone e o atalho de sempre", () => {
    const sem = menu("inserir").itens;
    expect(sem.find((i) => i.id === "referencias")).not.toHaveProperty("irAte");
    const com = montarMenus(contexto({ jaExistem: () => new Set(["lista-de-referencias", "glossario"] as const) })).find((m) => m.id === "inserir")!.itens;
    expect(com.find((i) => i.id === "referencias")).toMatchObject({ irAte: true });
    expect(com.find((i) => i.id === "glossario")).toMatchObject({ irAte: true });
    expect(com.find((i) => i.id === "apendice")).not.toHaveProperty("irAte");
    expect(com.find((i) => i.id === "quebra")).toMatchObject({ icone: "quebra-de-pagina", atalho: "Ctrl+Enter" });
  });

  it("Inserir › Idioma do trecho… mostra o atalho Alt+L (3n-4d)", () => {
    const item = menu("inserir").itens.find((i) => i.id === "marcar-idioma");
    expect(item).toMatchObject({ tipo: "acao", rotulo: "Idioma do trecho…", atalho: "Alt+L" });
  });

  it("Inserir chama o pedido certo para cada item", () => {
    const inserir = vi.fn();
    for (const i of menu("inserir", { inserir }).itens) if (i.tipo === "acao") i.aoEscolher();
    expect(inserir.mock.calls.map((c) => c[0])).toEqual([
      "lista", "lista-em-sequencia", "citacao-longa", "citacao", "equacao", "enunciado", "epigrafe",
      "tabela", "quadro", "imagem", "codigo", "algoritmo", "cronograma",
      "nota", "referencia", "referencia-da-obra", "marcar-no-indice", "marcar-idioma",
      "quebra", "pagina-em-branco", "pagina-deitada", "espaco",
      "lista-de-referencias", "glossario", "apendice", "anexo", "indice-remissivo",
    ]);
  });

  it("Modelo: a norma do trabalho vem marcada e trocar chama a troca", () => {
    const aoTrocarNorma = vi.fn();
    const modelo = menu("modelo", { norma: "apa", aoTrocarNorma });
    const normas = modelo.itens.filter((i) => i.tipo === "opcao");
    expect(normas.map((n) => [(n as { rotulo: string }).rotulo, (n as { marcado: boolean }).marcado])).toEqual([
      ["ABNT", false],
      ["APA", true],
    ]);
    if (normas[0].tipo !== "opcao") throw new Error();
    normas[0].aoEscolher();
    expect(aoTrocarNorma).toHaveBeenCalledWith("abnt");
  });

  it("Modelo: os modelos da pessoa vêm sob \"Seus modelos\", e há \"Salvar como modelo…\" (4b-1)", () => {
    const aoSalvarComoModelo = vi.fn();
    const modelos = [...contexto().modelos, { id: "m-aaaaaaaaaaaa", nome: "Revista X", grupo: "pessoa" as const }];
    const itens = menu("modelo", { norma: "m-aaaaaaaaaaaa", modelos, aoSalvarComoModelo }).itens;
    const rotulos = itens.slice(0, 7).map((i) => (i.tipo === "separador" ? "—" : i.rotulo));
    expect(rotulos).toEqual(["Modelo do trabalho", "ABNT", "APA", "Seus modelos", "Revista X", "Salvar como modelo…", "—"]);
    const revista = itens.find((i) => i.id === "norma-m-aaaaaaaaaaaa");
    expect(revista?.tipo === "opcao" && revista.marcado).toBe(true);
    const salvar = itens.find((i) => i.id === "salvar-como-modelo");
    if (salvar?.tipo === "acao") salvar.aoEscolher();
    expect(aoSalvarComoModelo).toHaveBeenCalled();
  });

  it("Modelo: “Página e numeração…” abre as Configurações em Página e texto (a página saiu do painel, 17d-2)", () => {
    const aoAbrirConfiguracoes = vi.fn();
    const item = menu("modelo", { aoAbrirConfiguracoes }).itens.find((i) => i.id === "pagina");
    if (item?.tipo !== "acao") throw new Error("o item não existe");
    expect(item.rotulo).toBe("Página e numeração…");
    item.aoEscolher();
    expect(aoAbrirConfiguracoes).toHaveBeenCalledWith("pagina-e-texto");
  });

  it("Modelo: “O que está fora da norma…” abre as Configurações em Fora da norma", () => {
    const aoAbrirConfiguracoes = vi.fn();
    const item = menu("modelo", { aoAbrirConfiguracoes }).itens.find((i) => i.id === "fora-da-norma");
    if (item?.tipo !== "acao") throw new Error("o item não existe");
    item.aoEscolher();
    expect(aoAbrirConfiguracoes).toHaveBeenCalledWith("fora-da-norma");
  });

  it("Referências: o texto do item muda conforme o painel está aberto", () => {
    const fechado = menu("referencias").itens;
    const aberto = menu("referencias", { painelAberto: "referencias" }).itens;
    expect(rotulos(fechado)).toContain("Abrir Referências");
    expect(rotulos(aberto)).toContain("Fechar Referências");
    expect(fechado.find((i) => i.id === "lista")).toMatchObject({ atalho: "Alt+R" });
  });

  it("Referências: “Escolhas do autor…” abre as Configurações em Citações (17d-1)", () => {
    const aoAbrirConfiguracoes = vi.fn();
    const item = menu("referencias", { aoAbrirConfiguracoes }).itens.find((i) => i.id === "escolhas");
    if (item?.tipo !== "acao") throw new Error("o item não existe");
    item.aoEscolher();
    expect(aoAbrirConfiguracoes).toHaveBeenCalledWith("citacoes");
  });

  it("as escolhas do autor só aparecem se a norma tiver", () => {
    expect(rotulos(menu("referencias", { temEscolhasDoAutor: false }).itens)).not.toContain("Escolhas do autor…");
    expect(rotulos(menu("referencias").itens)).toContain("Escolhas do autor…");
  });

  it("Arquivo: “Novo trabalho…” (Ctrl+O), “Duplicar” e “Mostrar na pasta” logo depois de Voltar, só com quem os faça (R8f)", () => {
    const aoNovoTrabalho = vi.fn();
    const aoDuplicar = vi.fn();
    const aoMostrarNaPasta = vi.fn();
    const arquivo = montarMenus(contexto({ aoNovoTrabalho, aoDuplicar, aoMostrarNaPasta }))[0].itens;
    expect(arquivo.slice(0, 4).map((i) => i.id)).toEqual(["voltar", "novo-trabalho", "duplicar", "mostrar-na-pasta"]);
    expect(arquivo[1]).toMatchObject({ rotulo: "Novo trabalho…", atalho: "Ctrl+O" });
    for (const [i, f] of [[1, aoNovoTrabalho], [2, aoDuplicar], [3, aoMostrarNaPasta]] as const) {
      const item = arquivo[i];
      if (item.tipo === "acao") item.aoEscolher();
      expect(f).toHaveBeenCalledOnce();
    }
    // No navegador (sem o programa instalado), "Mostrar na pasta" não aparece.
    expect(montarMenus(contexto({ aoNovoTrabalho, aoDuplicar }))[0].itens.map((i) => i.id)).not.toContain("mostrar-na-pasta");
  });

  it("Ajuda é o último menu, com “Atalhos do teclado” (F1) e “Sobre o Apud” (R8f)", () => {
    const aoPedirAjuda = vi.fn();
    const menus = montarMenus(contexto({ aoPedirAjuda }));
    expect(menus.map((m) => m.rotulo)).toEqual(["Arquivo", "Editar", "Exibir", "Inserir", "Modelo", "Referências", "Ajuda"]);
    const ajuda = menus[menus.length - 1].itens;
    expect(rotulos(ajuda)).toEqual(["Atalhos do teclado", "Sobre o Apud Editor"]);
    expect(ajuda[0]).toMatchObject({ atalho: "F1" });
    for (const item of ajuda) if (item.tipo === "acao") item.aoEscolher();
    expect(aoPedirAjuda.mock.calls).toEqual([["atalhos"], ["sobre"]]);
  });

  it("os ids dos itens não se repetem dentro de um menu", () => {
    for (const m of montarMenus(contexto())) expect(new Set(m.itens.map((i) => i.id)).size).toBe(m.itens.length);
  });
});

describe("andar pelos itens com o teclado", () => {
  const itens = montarMenus(contexto())[0].itens; // tem separadores, título e uma ação desativável

  it("só ações e opções recebem o foco", () => {
    expect(itens.filter(ehEscolhivel).every((i) => i.tipo === "acao" || i.tipo === "opcao")).toBe(true);
    expect(ehEscolhivel({ tipo: "separador", id: "s" })).toBe(false);
    expect(ehEscolhivel({ tipo: "titulo", id: "t", rotulo: "x" })).toBe(false);
    expect(ehEscolhivel({ tipo: "acao", id: "a", rotulo: "x", desativado: true, aoEscolher: () => {} })).toBe(false);
  });

  it("para baixo pula separador e título, e dá a volta", () => {
    let i = primeiroItem(itens);
    const visitados: string[] = [];
    for (let k = 0; k < itens.length; k++) {
      visitados.push(itens[i].id);
      i = proximoItem(itens, i, 1);
    }
    expect(visitados.slice(0, 4)).toEqual(["voltar", "exportar", "configuracoes", "preferencias"]);
    expect(proximoItem(itens, ultimoItem(itens), 1)).toBe(primeiroItem(itens));
  });

  it("para cima a partir de nenhum vai ao último, e do primeiro dá a volta", () => {
    expect(proximoItem(itens, -1, -1)).toBe(ultimoItem(itens));
    expect(proximoItem(itens, primeiroItem(itens), -1)).toBe(ultimoItem(itens));
  });

  it("pula o item desativado", () => {
    const com = montarMenus(contexto({ exportando: true }))[0].itens;
    expect(com[proximoItem(com, primeiroItem(com), 1)].id).toBe("configuracoes");
  });

  it("menu sem itens escolhíveis não prende o teclado", () => {
    expect(proximoItem([], -1, 1)).toBe(-1);
    expect(proximoItem([{ tipo: "separador", id: "s" }], -1, 1)).toBe(-1);
    expect(primeiroItem([])).toBe(-1);
    expect(ultimoItem([])).toBe(-1);
  });

  it("entre os menus da barra, dá a volta nos dois sentidos", () => {
    expect(menuVizinho(6, 5, 1)).toBe(0);
    expect(menuVizinho(6, 0, -1)).toBe(5);
    expect(menuVizinho(0, 0, 1)).toBe(-1);
  });
});

describe("a barra de menus fechada", () => {
  const html = renderToStaticMarkup(createElement(BarraDeMenus, { menus: montarMenus(contexto()) }));

  it("é uma barra de menus com os seis botões", () => {
    expect(html).toContain('role="menubar"');
    for (const nome of ["Arquivo", "Editar", "Exibir", "Inserir", "Modelo", "Referências"]) expect(html).toContain(`>${nome}</button>`);
    expect((html.match(/role="menuitem"/g) ?? []).length).toBe(6);
  });

  it("só o primeiro botão entra na ordem do Tab; nenhum menu aparece aberto", () => {
    expect((html.match(/tabindex="0"/g) ?? []).length).toBe(1);
    expect((html.match(/aria-expanded="false"/g) ?? []).length).toBe(6);
    expect(html).not.toContain('role="menu"');
  });
});

describe("o menu Exibir (17c)", () => {
  it("tem Estrutura, Prévia, Referências, Opções do bloco, Ver elementos e Modo foco, cada um com a tecla ao lado", () => {
    const itens = menu("exibir").itens.filter((i) => i.tipo === "opcao") as Array<{ id: string; rotulo: string; atalho?: string }>;
    expect(itens.map((i) => [i.rotulo, i.atalho])).toEqual([
      ["Estrutura", "Alt+E"],
      ["Prévia", "Alt+P"],
      ["Referências", "Alt+R"],
      ["Opções do bloco", "Alt+O"],
      ["Ver elementos", "Alt+V"],
      ["Modo foco", "Alt+M"],
    ]);
  });

  it("a Prévia e as Opções do bloco saíram dos menus Referências e Modelo", () => {
    expect(rotulos(menu("referencias").itens).join("|")).not.toMatch(/prévia/i);
    expect(menu("referencias").itens.some((i) => i.id === "previa")).toBe(false);
    expect(menu("modelo").itens.some((i) => i.id === "opcoes-do-bloco")).toBe(false);
  });

  it("os itens são chaves que se marcam: o painel aberto, a Estrutura à mostra, o Ver elementos e o modo foco", () => {
    const marcados = (c: Partial<ContextoDosMenus>) => menu("exibir", c).itens.filter((i) => i.tipo === "opcao" && i.marcado).map((i) => i.id);
    expect(marcados({})).toEqual(["estrutura"]);
    expect(marcados({ estruturaRecolhida: true, painelAberto: "previa", verElementos: true })).toEqual(["previa", "ver-elementos"]);
    expect(marcados({ painelAberto: "ajustes" })).toEqual(["estrutura", "opcoes-do-bloco"]);
    // No modo foco a Estrutura e os painéis estão escondidos: só o foco aparece marcado.
    expect(marcados({ modoFoco: true, painelAberto: "previa" })).toEqual(["modo-foco"]);
    expect(menu("exibir").itens.filter((i) => i.tipo === "opcao").every((i) => i.tipo === "opcao" && i.chave)).toBe(true);
  });

  it("cada item chama a ação certa", () => {
    const c = { aoAlternarEstrutura: vi.fn(), aoAlternarVerElementos: vi.fn(), aoAlternarModoFoco: vi.fn(), aoAlternarPainel: vi.fn() };
    for (const i of menu("exibir", c).itens) if (i.tipo === "opcao") i.aoEscolher();
    expect(c.aoAlternarEstrutura).toHaveBeenCalledTimes(1);
    expect(c.aoAlternarVerElementos).toHaveBeenCalledTimes(1);
    expect(c.aoAlternarModoFoco).toHaveBeenCalledTimes(1);
    expect(c.aoAlternarPainel.mock.calls).toEqual([["previa"], ["referencias"], ["ajustes"]]);
  });
});

describe("o zoom do texto no menu Exibir (R20b)", () => {
  const acoes = { aumentar: () => {}, diminuir: () => {}, normal: () => {}, ajustar: () => {} };
  const doZoom = (limite: -1 | 0 | 1) => menu("exibir", { zoom: { limite, ...acoes } }).itens.filter((i) => ["aumentar-o-texto", "diminuir-o-texto", "tamanho-normal"].includes(i.id)) as { rotulo: string; atalho: string; desativado?: boolean }[];

  it("três itens, com os atalhos", () => {
    expect(doZoom(0).map((i) => [i.rotulo, i.atalho, !!i.desativado])).toEqual([
      ["Aumentar o texto na tela", "Ctrl++", false],
      ["Diminuir o texto na tela", "Ctrl+−", false],
      ["Tamanho normal", "Ctrl+0", false],
    ]);
  });
  it("“Texto na tela…” fica depois deles e abre o ajuste (R20c)", () => {
    const ajustar = vi.fn();
    const { itens } = menu("exibir", { zoom: { limite: 0, ...acoes, ajustar } });
    const i = itens.findIndex((x) => x.id === "texto-na-tela");
    expect(itens[i - 1].id).toBe("tamanho-normal");
    const item = itens[i] as { rotulo: string; aoEscolher: () => void };
    expect(item.rotulo).toBe("Texto na tela…");
    item.aoEscolher();
    expect(ajustar).toHaveBeenCalledOnce();
  });
  it("no limite, o item daquela direção se apaga", () => {
    expect(doZoom(1).map((i) => !!i.desativado)).toEqual([true, false, false]);
    expect(doZoom(-1).map((i) => !!i.desativado)).toEqual([false, true, false]);
  });
  it("no Editor de modelo, não aparecem", () => {
    expect(menu("exibir").itens.some((i) => i.id === "tamanho-normal")).toBe(false);
  });
});
