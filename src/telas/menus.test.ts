// Os menus do cabeçalho do editor: o que cada um tem e como o teclado anda
// neles (lógica pura) e como a barra aparece fechada (sem navegador).
// Abrir, escolher e a navegação de verdade são vistos num Chrome real, fora do repositório.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import BarraDeMenus from "./BarraDeMenus";
import { ehEscolhivel, menuVizinho, montarMenus, primeiroItem, proximoItem, ultimoItem, type ContextoDosMenus, type ItemDeMenu } from "./menus";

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
    podeCitar: true,
    exportando: false,
    temEscolhasDoAutor: true,
    aoVoltar: nada,
    aoExportar: nada,
    aoAbrirConfiguracoes: nada,
    aoAdicionarAAbertura: nada,
    aoAbrirPagina: nada,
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
  it("são cinco, na ordem do protótipo", () => {
    expect(montarMenus(contexto()).map((m) => m.rotulo)).toEqual(["Arquivo", "Editar", "Inserir", "Modelo", "Referências"]);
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
    expect(aoAbrirConfiguracoes).toHaveBeenCalledWith("dados");
  });

  it("enquanto um arquivo é montado, o item de exportar fica desativado; ele abre a janela Exportar (Alt+E)", () => {
    const exportar = montarMenus(contexto({ exportando: true }))[0].itens.find((i) => i.id === "exportar");
    expect(exportar).toMatchObject({ tipo: "acao", desativado: true, rotulo: "Exportar…", atalho: "Alt+E" });
  });

  it("Editar: desfazer, refazer, colar e colar só o texto (16a), com os atalhos que já valem", () => {
    const itens = montarMenus(contexto())[1].itens.filter((i) => i.tipo === "acao");
    expect(itens.map((i) => (i as { atalho?: string }).atalho)).toEqual(["Ctrl+Z", "Ctrl+Y", "Ctrl+V", "Ctrl+Shift+V"]);
    expect(rotulos(itens)).toEqual(["Desfazer", "Refazer", "Colar", "Colar só o texto"]);
  });

  it("Editar › Colar só o texto pede o colar sem a estrutura", () => {
    const colar = vi.fn();
    const itens = montarMenus(contexto({ colar }))[1].itens;
    const item = (id: string) => itens.find((i) => i.id === id) as { aoEscolher: () => void };
    item("colar").aoEscolher();
    item("colar-so-o-texto").aoEscolher();
    expect(colar.mock.calls).toEqual([[false], [true]]);
  });

  it("Inserir: figura, tabela, quadro (3l-2), cronograma (3n-4a), nota, referência cruzada, lista de referências, índice remissivo (3n-4c-2), o idioma do trecho (3n-4d), quebra e as partes; a citação só se puder citar", () => {
    const com = rotulos(montarMenus(contexto())[2].itens);
    expect(com).toEqual(["Citação (@)", "Figura…", "Tabela", "Quadro", "Cronograma…", "Nota de rodapé", "Referência cruzada…", "Lista de referências", "Referência da obra…", "Índice remissivo", "Marcar no índice…", "Idioma do trecho…", "Epígrafe", "Quebra de página", "Página em branco", "Espaço", "Apêndice", "Anexo", "Glossário"]);
    const sem = rotulos(montarMenus(contexto({ podeCitar: false }))[2].itens);
    expect(sem).not.toContain("Citação (@)");
  });

  it("Inserir › Idioma do trecho… mostra o atalho Alt+L (3n-4d)", () => {
    const item = montarMenus(contexto())[2].itens.find((i) => i.id === "marcar-idioma");
    expect(item).toMatchObject({ tipo: "acao", rotulo: "Idioma do trecho…", atalho: "Alt+L" });
  });

  it("Inserir chama o pedido certo para cada item", () => {
    const inserir = vi.fn();
    for (const i of montarMenus(contexto({ inserir }))[2].itens) if (i.tipo === "acao") i.aoEscolher();
    expect(inserir.mock.calls.map((c) => c[0])).toEqual(["citacao", "imagem", "tabela", "quadro", "cronograma", "nota", "referencia", "lista-de-referencias", "referencia-da-obra", "indice-remissivo", "marcar-no-indice", "marcar-idioma", "epigrafe", "quebra", "pagina-em-branco", "espaco", "apendice", "anexo", "glossario"]);
  });

  it("Modelo: a norma do trabalho vem marcada e trocar chama a troca", () => {
    const aoTrocarNorma = vi.fn();
    const modelo = montarMenus(contexto({ norma: "apa", aoTrocarNorma }))[3];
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
    const itens = montarMenus(contexto({ norma: "m-aaaaaaaaaaaa", modelos, aoSalvarComoModelo }))[3].itens;
    const rotulos = itens.slice(0, 7).map((i) => (i.tipo === "separador" ? "—" : i.rotulo));
    expect(rotulos).toEqual(["Modelo do trabalho", "ABNT", "APA", "Seus modelos", "Revista X", "Salvar como modelo…", "—"]);
    const revista = itens.find((i) => i.id === "norma-m-aaaaaaaaaaaa");
    expect(revista?.tipo === "opcao" && revista.marcado).toBe(true);
    const salvar = itens.find((i) => i.id === "salvar-como-modelo");
    if (salvar?.tipo === "acao") salvar.aoEscolher();
    expect(aoSalvarComoModelo).toHaveBeenCalled();
  });

  it("Modelo: “O que está fora da norma…” abre as Configurações na aba Trabalho", () => {
    const aoAbrirConfiguracoes = vi.fn();
    const item = montarMenus(contexto({ aoAbrirConfiguracoes }))[3].itens.find((i) => i.id === "fora-da-norma");
    if (item?.tipo !== "acao") throw new Error("o item não existe");
    item.aoEscolher();
    expect(aoAbrirConfiguracoes).toHaveBeenCalledWith("trabalho");
  });

  it("Referências: o texto do item muda conforme o painel está aberto", () => {
    const fechado = montarMenus(contexto())[4].itens;
    const aberto = montarMenus(contexto({ painelAberto: "referencias" }))[4].itens;
    expect(rotulos(fechado)).toContain("Abrir a lista de referências");
    expect(rotulos(aberto)).toContain("Fechar a lista de referências");
    expect(fechado.find((i) => i.id === "lista")).toMatchObject({ atalho: "Alt+R" });
  });

  it("as escolhas do autor só aparecem se a norma tiver", () => {
    expect(rotulos(montarMenus(contexto({ temEscolhasDoAutor: false }))[4].itens)).not.toContain("Escolhas do autor…");
    expect(rotulos(montarMenus(contexto())[4].itens)).toContain("Escolhas do autor…");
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
    expect(menuVizinho(5, 4, 1)).toBe(0);
    expect(menuVizinho(5, 0, -1)).toBe(4);
    expect(menuVizinho(0, 0, 1)).toBe(-1);
  });
});

describe("a barra de menus fechada", () => {
  const html = renderToStaticMarkup(createElement(BarraDeMenus, { menus: montarMenus(contexto()) }));

  it("é uma barra de menus com os cinco botões", () => {
    expect(html).toContain('role="menubar"');
    for (const nome of ["Arquivo", "Editar", "Inserir", "Modelo", "Referências"]) expect(html).toContain(`>${nome}</button>`);
    expect((html.match(/role="menuitem"/g) ?? []).length).toBe(5);
  });

  it("só o primeiro botão entra na ordem do Tab; nenhum menu aparece aberto", () => {
    expect((html.match(/tabindex="0"/g) ?? []).length).toBe(1);
    expect((html.match(/aria-expanded="false"/g) ?? []).length).toBe(5);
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
