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
    temaEscolhido: "sistema",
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
    aoAdicionarAAbertura: nada,
    aoEscolherTema: nada,
    aoTrocarNorma: nada,
    aoAlternarPainel: nada,
    desfazer: nada,
    refazer: nada,
    colar: nada,
    inserir: nada,
    ...p,
  };
}

const rotulos = (itens: ItemDeMenu[]) => itens.filter((i) => i.tipo !== "separador" && i.tipo !== "titulo").map((i) => (i as { rotulo: string }).rotulo);

describe("menus do cabeçalho", () => {
  it("são seis, com o Exibir depois do Editar (17c)", () => {
    expect(montarMenus(contexto()).map((m) => m.rotulo)).toEqual(["Arquivo", "Editar", "Exibir", "Inserir", "Modelo", "Referências"]);
  });

  it("o tema mora em Arquivo › Preferências e marca o escolhido", () => {
    const arquivo = montarMenus(contexto({ temaEscolhido: "escuro" }))[0];
    const temas = arquivo.itens.filter((i) => i.id.startsWith("tema-"));
    expect(temas.map((t) => (t as { rotulo: string }).rotulo)).toEqual(["Claro", "Escuro", "Sistema"]);
    expect(temas.map((t) => (t as { marcado: boolean }).marcado)).toEqual([false, true, false]);
    expect(arquivo.itens.some((i) => i.tipo === "titulo" && i.rotulo.includes("Preferências"))).toBe(true);
  });

  it("escolher um tema chama a troca com o valor certo", () => {
    const aoEscolherTema = vi.fn();
    const tema = montarMenus(contexto({ aoEscolherTema }))[0].itens.find((i) => i.id === "tema-claro");
    if (tema?.tipo !== "opcao") throw new Error("falta o item de tema");
    tema.aoEscolher();
    expect(aoEscolherTema).toHaveBeenCalledWith("claro");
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

  it("enquanto um arquivo é montado, o item de exportar fica desativado; ele abre a janela Exportar (Alt+X)", () => {
    const exportar = montarMenus(contexto({ exportando: true }))[0].itens.find((i) => i.id === "exportar");
    expect(exportar).toMatchObject({ tipo: "acao", desativado: true, rotulo: "Exportar…", atalho: "Alt+X" });
  });

  it("Editar: desfazer, refazer, colar e colar só o texto (16a), com os atalhos que já valem", () => {
    const itens = menu("editar").itens.filter((i) => i.tipo === "acao");
    expect(itens.map((i) => (i as { atalho?: string }).atalho)).toEqual(["Ctrl+Z", "Ctrl+Y", "Ctrl+V", "Ctrl+Shift+V"]);
    expect(rotulos(itens)).toEqual(["Desfazer", "Refazer", "Colar", "Colar só o texto"]);
  });

  it("Editar › Colar só o texto pede o colar sem a estrutura", () => {
    const colar = vi.fn();
    const itens = menu("editar", { colar }).itens;
    const item = (id: string) => itens.find((i) => i.id === id) as { aoEscolher: () => void };
    item("colar").aoEscolher();
    item("colar-so-o-texto").aoEscolher();
    expect(colar.mock.calls).toEqual([[false], [true]]);
  });

  it("Inserir: figura, tabela, quadro (3l-2), cronograma (3n-4a), nota, referência cruzada, lista de referências, índice remissivo (3n-4c-2), o idioma do trecho (3n-4d), quebra e as partes; a citação só se puder citar", () => {
    const com = rotulos(menu("inserir").itens);
    expect(com).toEqual(["Figura…", "Tabela", "Quadro", "Cronograma…", "Nota de rodapé", "Epígrafe", "Citação (@)", "Referência cruzada…", "Referência da obra…", "Lista de referências", "Marcar no índice…", "Idioma do trecho…", "Índice remissivo", "Quebra de página", "Página em branco", "Espaço", "Apêndice", "Anexo", "Glossário"]);
    const sem = rotulos(menu("inserir", { podeCitar: false }).itens);
    expect(sem).not.toContain("Citação (@)");
  });

  it("Inserir em grupos (17e-C, item 9): cada grupo com o seu título pequeno, na ordem de quem escreve, e o Esqueleto no fim", () => {
    const grupos = (itens: ItemDeMenu[]) => {
      const feito: Array<[string, string[]]> = [];
      for (const i of itens) {
        if (i.tipo === "titulo") feito.push([i.rotulo, []]);
        else if (i.tipo === "separador") feito.push(["—", []]);
        else if (i.tipo === "acao") feito[feito.length - 1]?.[1].push(i.rotulo);
      }
      return feito;
    };
    expect(grupos(menu("inserir", { aoEscolherEsqueleto: () => {}, aoSalvarComoEsqueleto: () => {} }).itens)).toEqual([
      ["No texto", ["Figura…", "Tabela", "Quadro", "Cronograma…", "Nota de rodapé", "Epígrafe"]],
      ["Citações", ["Citação (@)", "Referência cruzada…", "Referência da obra…", "Lista de referências"]],
      ["Índice e idioma", ["Marcar no índice…", "Idioma do trecho…", "Índice remissivo"]],
      ["Página", ["Quebra de página", "Página em branco", "Espaço"]],
      ["Depois do texto", ["Apêndice", "Anexo", "Glossário"]],
      ["—", ["Esqueleto…", "Salvar como esqueleto…"]],
    ]);
    // O Esqueleto fica depois de um separador, no fim, e não dentro do grupo anterior.
    const itens = menu("inserir", { aoEscolherEsqueleto: () => {} }).itens;
    const i = itens.findIndex((x) => x.id === "esqueleto");
    expect(itens[i - 1]).toMatchObject({ tipo: "separador" });
    expect(i).toBe(itens.length - 1);
    // Sem poder citar, o grupo "Citações" continua (com a referência cruzada), só sem a citação.
    expect(grupos(menu("inserir", { podeCitar: false }).itens)[1]).toEqual(["Citações", ["Referência cruzada…", "Referência da obra…", "Lista de referências"]]);
  });

  it("Inserir › Idioma do trecho… mostra o atalho Alt+L (3n-4d)", () => {
    const item = menu("inserir").itens.find((i) => i.id === "marcar-idioma");
    expect(item).toMatchObject({ tipo: "acao", rotulo: "Idioma do trecho…", atalho: "Alt+L" });
  });

  it("Inserir chama o pedido certo para cada item", () => {
    const inserir = vi.fn();
    for (const i of menu("inserir", { inserir }).itens) if (i.tipo === "acao") i.aoEscolher();
    expect(inserir.mock.calls.map((c) => c[0])).toEqual(["imagem", "tabela", "quadro", "cronograma", "nota", "epigrafe", "citacao", "referencia", "referencia-da-obra", "lista-de-referencias", "marcar-no-indice", "marcar-idioma", "indice-remissivo", "quebra", "pagina-em-branco", "espaco", "apendice", "anexo", "glossario"]);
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
    expect(rotulos(fechado)).toContain("Abrir a lista de referências");
    expect(rotulos(aberto)).toContain("Fechar a lista de referências");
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
    expect(visitados.slice(0, 4)).toEqual(["voltar", "exportar", "configuracoes", "tema-claro"]);
    expect(visitados.slice(0, 8)).toContain("tema-sistema");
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

describe("o corretor ortográfico no menu Arquivo (02/12/2026)", () => {
  it("aparece nas Preferências, marcado quando está ligado", () => {
    const arquivo = (ligado: boolean) => montarMenus(contexto({ corretorLigado: ligado, aoAlternarCorretor: () => {} })).find((m) => m.id === "arquivo")!;
    const item = (ligado: boolean) => arquivo(ligado).itens.find((i) => i.id === "corretor");
    expect(item(true)).toMatchObject({ tipo: "opcao", rotulo: "Corretor ortográfico", marcado: true });
    expect(item(false)).toMatchObject({ marcado: false });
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
