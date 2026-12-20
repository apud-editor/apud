// O "@" rápido e a citação escrita à mão, sem navegador: o que a lista mostra,
// como as setas e o Enter se comportam, e onde o editor reconhece "(Silva, 2019)".

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { consultaRapida, criarReconhecedor } from "../citacoes/rapida";
import { identificadorNoTexto } from "../referencias/buscaDeObra";
import type { Bloco, Referencia } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { citacaoDaObraEscolhida, citacoesDoEditor, ControleDoArroba, formaDoNomeDigitado, itensDoArroba, MAXIMO_DA_BIBLIOTECA, MAXIMO_NA_LISTA, obrasDaBibliotecaNoArroba, obrasDoPontoEVirgula, itensDoPontoEVirgula, tracoDoSoOAno } from "./arroba";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { contarCitacoes, vezesDasObras } from "../referencias/lista";
import { citacaoRapida } from "../citacoes/rapida";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ControleDoReconhecimento, reconhecidasNoDoc, transformarEmCitacao, trechoNoCursor } from "./reconhecer";

const referencias = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "testes", "prova", "referencias.json"), "utf8")) as Referencia[];
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const doc = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));
const tecla = (key: string, extra: Partial<KeyboardEvent> = {}) => ({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra }) as KeyboardEvent;

describe("a lista do @", () => {
  it("as obras mais citadas no trabalho vêm primeiro (5e-4), contadas no próprio editor", () => {
    const [a, b] = [referencias[3], referencias[5]];
    const cit = (id: string) => ({ citacao: { tipo: "parenteses" as const, obras: [{ referencia: id }] } });
    const blocos: Bloco[] = [
      { tipo: "paragrafo", trechos: [{ texto: "Um " }, cit(b.id), { texto: " e " }, cit(b.id), { nota: { trechos: [{ texto: "Nota" }] } }] },
      { tipo: "paragrafo", trechos: [cit(a.id)] },
    ];
    const vezes = vezesDasObras(citacoesDoEditor(doc(blocos)));
    // A mesma conta da gaveta (que lê os blocos).
    expect([...vezes]).toEqual([...contarCitacoes(blocos)]);
    expect(vezes.get(b.id)).toBe(2);
    const obras = itensDoArroba(referencias, consultaRapida(""), vezes).flatMap((i) => (i.tipo === "obra" ? [i.referencia.id] : []));
    expect(obras.slice(0, 2)).toEqual([b.id, a.id]);
  });

  it("mostra as obras que combinam e, por último, \"Nova obra\" (R6i: a janela completa saiu da lista)", () => {
    const itens = itensDoArroba(referencias, consultaRapida("costa"));
    expect(itens.filter((i) => i.tipo === "obra").length).toBeGreaterThan(0);
    expect(itens.at(-1)?.tipo).toBe("cadastrar");
    expect(itens.some((i) => i.tipo === "janela")).toBe(false);
  });

  it("com muita obra, mostra algumas e diz quantas faltam (sem ser escolhível)", () => {
    const itens = itensDoArroba(referencias, consultaRapida(""));
    expect(itens.filter((i) => i.tipo === "obra")).toHaveLength(MAXIMO_NA_LISTA);
    const resto = itens.find((i) => i.tipo === "restantes");
    expect(resto).toEqual({ tipo: "restantes", quantas: referencias.length - MAXIMO_NA_LISTA });
  });

  it("sem nenhuma obra que combine, sobra só \"Nova obra\"", () => {
    const itens = itensDoArroba(referencias, consultaRapida("zzzzzz"));
    expect(itens.map((i) => i.tipo)).toEqual(["cadastrar"]);
  });
});

describe("as obras da biblioteca na lista do @ (R6i, M-23)", () => {
  const daBib = (codigo: string, obra: Referencia): ObraDaBiblioteca => ({ codigo, revisao: 1, obra }) as unknown as ObraDaBiblioteca;
  const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano: 2020 } }) as Referencia;

  it("vêm depois das obras do trabalho, e só as que o trabalho ainda não tem", () => {
    const doTrabalho = [livro("t1", "Pavan", "No trabalho")];
    const biblioteca = [daBib("b1", livro("x1", "Pavan", "Só na biblioteca")), daBib("b2", { ...livro("x2", "Pavan", "Já no trabalho"), id: "x2" })];
    // A obra do trabalho ligada ao código b2 conta como "já tida".
    doTrabalho.push({ ...livro("t2", "Pavan", "Já no trabalho"), biblioteca: { codigo: "b2", revisao: 1 } } as Referencia);
    const itens = itensDoArroba(doTrabalho, consultaRapida("pavan"), undefined, null, biblioteca);
    const obras = itens.filter((i) => i.tipo === "obra");
    expect(obras.map((i) => (i.tipo === "obra" ? [i.referencia.id, !!i.daBiblioteca] : null))).toEqual([["t2", false], ["t1", false], ["x1", true]]);
  });

  it("no máximo algumas da biblioteca, e o que sobra entra na conta do “e mais N”", () => {
    const biblioteca = Array.from({ length: MAXIMO_DA_BIBLIOTECA + 3 }, (_, i) => daBib(`b${i}`, livro(`x${i}`, "Lima", `Livro ${i}`)));
    const itens = itensDoArroba([], consultaRapida("lima"), undefined, null, biblioteca);
    expect(itens.filter((i) => i.tipo === "obra")).toHaveLength(MAXIMO_DA_BIBLIOTECA);
    expect(itens.find((i) => i.tipo === "restantes")).toMatchObject({ quantas: 3 });
  });

  it("sem biblioteca, a lista é a de antes", () => {
    expect(obrasDaBibliotecaNoArroba([], referencias, "silva")).toEqual([]);
  });
});

describe("as teclas da lista", () => {
  function aberto(busca: string, modo: "arroba" | "outra-obra" = "arroba") {
    const c = new ControleDoArroba(modo);
    c.lerReferencias = () => referencias;
    let escolhido: unknown = null;
    const editor = { state: { doc: { resolve: () => ({ nodeBefore: null }) } } };
    c.abrir({
      items: itensDoArroba(referencias, consultaRapida(busca)),
      query: busca,
      range: { from: 10, to: 11 + busca.length },
      editor,
      command: (e: unknown) => (escolhido = e),
      clientRect: null,
    } as never);
    return { c, itens: c.ler().itens, escolhido: () => escolhido };
  }

  it("Enter escolhe a primeira obra e insere na hora; Shift+Enter escolhe pondo o autor no texto", () => {
    const a = aberto("costa");
    expect(a.c.tecla(tecla("Enter"))).toBe(true);
    expect((a.escolhido() as { autorNoTexto: boolean; localizador?: unknown })).toMatchObject({ autorNoTexto: false, localizador: undefined });
    const b = aberto("costa");
    b.c.tecla(tecla("Enter", { shiftKey: true }));
    expect((b.escolhido() as { autorNoTexto: boolean }).autorNoTexto).toBe(true);
  });

  it("a página digitada junto entra com a obra, com ou sem vírgula e com ou sem o ponto do tipo", () => {
    for (const [escrito, esperado] of [
      ["costa 15", { tipo: "pagina", valor: "15" }],
      ["costa art 5", { tipo: "outro", rotulo: "art.", valor: "5" }],
      ["costa art. 5", { tipo: "outro", rotulo: "art.", valor: "5" }],
      ["costa 3:20", { tipo: "outro", rotulo: "", valor: "3:20" }],
      ["costa, p. 15", { tipo: "pagina", valor: "15" }],
    ] as const) {
      const a = aberto(escrito);
      expect(a.c.tecla(tecla("Enter"))).toBe(true);
      expect((a.escolhido() as { localizador: unknown }).localizador).toEqual(esperado);
    }
  });

  it("no ';' o Enter acrescenta a obra na hora", () => {
    const a = aberto("costa", "outra-obra");
    expect(a.c.tecla(tecla("Enter"))).toBe(true);
    expect((a.escolhido() as { item: { tipo: string } }).item.tipo).toBe("obra");
  });

  it("sem obra que combine, Enter e Tab não são tomados (Enter continua sendo quebra de parágrafo)", () => {
    const a = aberto("zzzzzz");
    expect(a.c.ler().selecionado).toBe(-1);
    expect(a.c.tecla(tecla("Enter"))).toBe(false);
    expect(a.c.tecla(tecla("Tab"))).toBe(false);
    expect(a.escolhido()).toBeNull();
  });

  it("as setas pulam a linha 'e mais N' e dão a volta", () => {
    const a = aberto("");
    const idx = a.itens.map((i) => i.tipo);
    expect(idx[MAXIMO_NA_LISTA]).toBe("restantes");
    for (let k = 0; k < MAXIMO_NA_LISTA - 1; k++) a.c.tecla(tecla("ArrowDown"));
    expect(a.c.ler().selecionado).toBe(MAXIMO_NA_LISTA - 1);
    a.c.tecla(tecla("ArrowDown"));
    expect(a.itens[a.c.ler().selecionado].tipo).toBe("cadastrar");
    a.c.tecla(tecla("ArrowUp"));
    expect(a.c.ler().selecionado).toBe(MAXIMO_NA_LISTA - 1);
  });

  it("fechada, não toma tecla nenhuma", () => {
    const c = new ControleDoArroba();
    expect(c.tecla(tecla("Enter"))).toBe(false);
  });
});

describe("reconhecer a citação escrita à mão no texto", () => {
  const reconhecer = criarReconhecedor(referencias);

  it("acha o trecho com as posições certas, mesmo depois de uma citação já feita no parágrafo", () => {
    const d = doc([
      {
        tipo: "paragrafo",
        trechos: [
          { texto: "Como visto " },
          { citacao: { tipo: "parenteses", obras: [{ referencia: "costa2021" }] } },
          { texto: " e em (Silva, 2019), a regra vale." },
        ],
      },
    ]);
    const achadas = reconhecidasNoDoc(d, reconhecer);
    expect(achadas).toHaveLength(1);
    expect(d.textBetween(achadas[0].de, achadas[0].ate)).toBe("(Silva, 2019)");
    expect(achadas[0].citacao).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva2019" }] });
  });

  it("não procura em títulos", () => {
    const d = doc([{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Sobre (Silva, 2019)" }] }]);
    expect(reconhecidasNoDoc(d, reconhecer)).toEqual([]);
  });

  it("transformar troca o texto pela citação e o cursor fica depois dela", () => {
    const e = EditorState.create({ schema: esquema, doc: doc([{ tipo: "paragrafo", trechos: [{ texto: "Veja (Silva, 2019)" }] }]) });
    const [t] = reconhecidasNoDoc(e.doc, reconhecer);
    const novo = e.apply(transformarEmCitacao(e, t));
    expect(blocosDoEditor(novo.doc.toJSON())).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Veja " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } }] },
    ]);
    expect(novo.selection.from).toBe(t.de + 1);
  });

  it("o aviso vale com o cursor dentro do trecho ou logo no fim, e some se a pessoa pediu para ignorar", () => {
    const d = doc([{ tipo: "paragrafo", trechos: [{ texto: "Veja (Silva, 2019) agora" }] }]);
    const trechos = reconhecidasNoDoc(d, reconhecer);
    const { de, ate } = trechos[0];
    expect(trechoNoCursor(trechos, ate, [])).not.toBeNull();
    expect(trechoNoCursor(trechos, de + 3, [])).not.toBeNull();
    expect(trechoNoCursor(trechos, ate + 3, [])).toBeNull();
    expect(trechoNoCursor(trechos, ate, [{ de, ate }])).toBeNull();
  });

  it("o reconhecedor só é refeito quando a lista de obras muda", () => {
    const c = new ControleDoReconhecimento();
    let lista = referencias;
    c.lerReferencias = () => lista;
    const a = c.reconhecedor();
    expect(c.reconhecedor()).toBe(a);
    lista = [...referencias];
    expect(c.reconhecedor()).not.toBe(a);
  });
});

describe('o ";" que acrescenta outra obra à citação', () => {
  const sobrenome = (r: Referencia) => (r.autores[0] as { sobrenome?: string; instituicao?: string }).sobrenome ?? (r.autores[0] as { instituicao?: string }).instituicao ?? "";

  it("só abre com o começo do sobrenome do primeiro autor; busca vazia ou solta não abre", () => {
    expect(obrasDoPontoEVirgula(referencias, "")).toEqual([]);
    expect(obrasDoPontoEVirgula(referencias, "   ")).toEqual([]);
    expect(obrasDoPontoEVirgula(referencias, "zzzzzz")).toEqual([]);
    const costa = obrasDoPontoEVirgula(referencias, "cos");
    expect(costa.length).toBeGreaterThan(0);
    for (const r of costa) expect(sobrenome(r).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")).toMatch(/^cos/);
  });

  it("não oferece de novo a obra que já está na citação", () => {
    const todas = obrasDoPontoEVirgula(referencias, "cos");
    const primeira = todas[0].id;
    const sem = obrasDoPontoEVirgula(referencias, "cos", new Set([primeira]));
    expect(sem.map((r) => r.id)).not.toContain(primeira);
    expect(sem).toHaveLength(todas.length - 1);
  });

  it("W13 (R9b): procura também na Biblioteca, com a mesma regra exigente e a marca da biblioteca", () => {
    const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano: 2020 } }) as Referencia;
    const daBib = (codigo: string, obra: Referencia): ObraDaBiblioteca => ({ codigo, revisao: 1, obra }) as unknown as ObraDaBiblioteca;
    const doTrabalho = [livro("t1", "Silva", "No trabalho")];
    const biblioteca = [daBib("b1", livro("x1", "Medeiros", "Só na biblioteca")), daBib("b2", livro("x2", "Lima", "Medicina social"))];
    const med = itensDoPontoEVirgula(doTrabalho, "med", biblioteca);
    // Só a de sobrenome Medeiros: "Medicina", no título, não abre a lista (o ";" também é pontuação).
    expect(med.map((i) => (i.tipo === "obra" ? [i.referencia.id, !!i.daBiblioteca] : i.tipo))).toEqual([["x1", true]]);
    expect(itensDoPontoEVirgula(doTrabalho, "sil", biblioteca).map((i) => (i.tipo === "obra" ? i.referencia.id : i.tipo))).toEqual(["t1"]);
    expect(itensDoPontoEVirgula(doTrabalho, "", biblioteca)).toEqual([]);
  });

  it("o controle do ';' tem o seu modo e o do '@' continua igual", () => {
    expect(new ControleDoArroba("outra-obra").modo).toBe("outra-obra");
    expect(new ControleDoArroba().modo).toBe("arroba");
  });
});

describe("“-@silva”: só o ano (5c-2)", () => {
  const estado = (texto: string) => EditorState.create({ doc: doc([{ tipo: "paragrafo", trechos: [{ texto }] }]) });
  /** A posição do "@" no parágrafo (o parágrafo começa na posição 1). */
  const arroba = (texto: string) => 1 + texto.indexOf("@");

  it("o traço logo antes do @, no começo ou depois de um espaço, pede só o ano", () => {
    for (const texto of ["-@silva", "Segundo Silva -@silva", "Segundo Silva -@silva 15"]) expect(tracoDoSoOAno(estado(texto), arroba(texto))).toBe(true);
  });

  it("sem o traço, ou com o traço colado numa palavra, é o @ de sempre", () => {
    for (const texto of ["@silva", "texto @silva", "fim-@silva", "a--@silva"]) expect(tracoDoSoOAno(estado(texto), arroba(texto))).toBe(false);
  });

  it("a citação entra com o autor no texto e só o ano, com a página junto", () => {
    expect(citacaoRapida("silva", { tipo: "pagina", valor: "15" }, true, "só o ano")).toEqual({
      tipo: "narrativa",
      obra: { referencia: "silva", localizador: { tipo: "pagina", valor: "15" } },
      autor: "só o ano",
    });
    expect(citacaoRapida("silva", undefined, false, "só o ano").tipo).toBe("narrativa");
  });
});

describe("colar um DOI ou ISBN no @ (5f-4c)", () => {
  const livro = { id: "lv", tipo: "livro", autores: [{ sobrenome: "Azevedo", prenomes: "Aluísio" }], titulo: "O cortiço", data: { ano: 2009 }, isbn: "9788535914849" } as unknown as Referencia;

  it("o ISBN com a palavra ISBN e espaços é lido inteiro: os números não viram localizador", () => {
    expect(consultaRapida("ISBN 978-85-359-1484-9")).toEqual({ busca: "ISBN 978-85-359-1484-9" });
    expect(consultaRapida("ISBN 8535914846")).toEqual({ busca: "ISBN 8535914846" });
    // Um nome e a página continuam sendo busca e localizador.
    expect(consultaRapida("silva 15").localizador).toEqual({ tipo: "pagina", valor: "15" });
  });

  it("o DOI colado, com o endereço do doi.org, abre a linha de cadastrar e citar, antes de \"Nova obra\"", () => {
    const colado = identificadorNoTexto("https://doi.org/10.1590/S1517-97022003000100005")!;
    const itens = itensDoArroba([], consultaRapida("https://doi.org/10.1590/S1517-97022003000100005"), undefined, colado);
    expect(itens.map((i) => i.tipo)).toEqual(["identificador", "cadastrar"]);
    expect(itens[0]).toMatchObject({ colado: { tipo: "doi", doi: "10.1590/s1517-97022003000100005" } });
  });

  it("a obra que o trabalho já tem (pelo ISBN) vem em `existente`: é citada na hora, sem buscar", () => {
    const colado = identificadorNoTexto("ISBN 85-359-1484-6")!;
    const itens = itensDoArroba([livro], consultaRapida("ISBN 85-359-1484-6"), undefined, colado);
    expect(itens[0]).toMatchObject({ tipo: "identificador", existente: { id: "lv" } });
  });

  it("a linha do identificador já vem escolhida (Enter cadastra e cita) e Enter não é do texto", () => {
    const controle = new ControleDoArroba();
    controle.lerReferencias = () => [];
    controle.ativo = true;
    let escolhida: unknown;
    const itens = itensDoArroba([], consultaRapida("10.1590/abc"), undefined, identificadorNoTexto("10.1590/abc"));
    controle.abrir({ command: (e: unknown) => (escolhida = e), clientRect: () => null, query: "10.1590/abc", items: itens, range: { from: 1, to: 12 }, editor: { state: { doc: doc([{ tipo: "paragrafo", trechos: [{ texto: "x" }] }]) } } } as never);
    expect(controle.estado.selecionado).toBe(0);
    expect(controle.tecla(tecla("Enter"))).toBe(true);
    expect((escolhida as { item: { tipo: string } }).item.tipo).toBe("identificador");
  });
});

describe("o nome completo no @ e no texto (5g-2)", () => {
  const livro = (id: string, autores: Referencia["autores"], ano: number): Referencia => ({ id, tipo: "livro", autores, titulo: `Escuta e cuidado ${id}`, data: { ano } });
  const pavan = livro("pavan2025", [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }], 2025);
  const semConhecido = livro("pavan2025", [{ sobrenome: "Pavan", prenomes: "Juliana Martins" }], 2025);
  const dupla = livro("dupla2024", [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }, { sobrenome: "Silva", prenomes: "Leonel" }], 2024);
  const escolha = (texto: string, autorNoTexto: boolean) => {
    const q = consultaRapida(texto);
    return { autorNoTexto, localizador: q.localizador, depois: q.depois, busca: q.busca };
  };

  it("Shift+Enter: o nome digitado igual ao conhecido ou ao do cadastro entra como foi escrito", () => {
    expect(citacaoDaObraEscolhida(pavan, escolha("juliana pavan", true), false)).toEqual({ tipo: "narrativa", obra: { referencia: "pavan2025" }, autor: "nome completo" });
    expect(citacaoDaObraEscolhida(pavan, escolha("Juliana Martins Pavan", true), false)).toEqual({ tipo: "narrativa", obra: { referencia: "pavan2025" }, autor: "nome do cadastro" });
    // A página e o texto livre continuam valendo.
    expect(citacaoDaObraEscolhida(pavan, escolha("juliana pavan 15", true), false)).toEqual({ tipo: "narrativa", obra: { referencia: "pavan2025", localizador: { tipo: "pagina", valor: "15" } }, autor: "nome completo" });
    expect(citacaoDaObraEscolhida(pavan, escolha("juliana pavan 15, grifos no original", true), false)).toMatchObject({ autor: "nome completo", obra: { depois: "grifos no original" } });
    // Na obra de duas pessoas, basta o nome da primeira.
    expect(citacaoDaObraEscolhida(dupla, escolha("juliana pavan", true), false)).toMatchObject({ autor: "nome completo" });
  });

  it("o sobrenome, parte do nome, o título ou o ano citam como sempre; Enter é sempre entre parênteses", () => {
    for (const busca of ["pavan", "juliana", "escuta", "pavan 2025", "leonel silva"]) {
      expect(citacaoDaObraEscolhida(dupla, escolha(busca, true), false)).toEqual({ tipo: "narrativa", obra: { referencia: "dupla2024" } });
    }
    expect(citacaoDaObraEscolhida(pavan, escolha("juliana pavan", false), false)).toEqual({ tipo: "parenteses", obras: [{ referencia: "pavan2025" }] });
    expect(citacaoDaObraEscolhida(pavan, escolha("juliana pavan", true), true)).toMatchObject({ autor: "só o ano" });
    // Sem o nome conhecido, "juliana pavan" não é o nome do cadastro "Juliana Martins Pavan": o sobrenome.
    expect(citacaoDaObraEscolhida(semConhecido, escolha("juliana pavan", true), false)).toEqual({ tipo: "narrativa", obra: { referencia: "pavan2025" } });
  });

  it("a dica do rodapé sabe quando a busca é o nome completo", () => {
    expect(formaDoNomeDigitado(pavan, "juliana pavan")).toBe("nome completo");
    expect(formaDoNomeDigitado(pavan, "pavan")).toBeNull();
    expect(formaDoNomeDigitado(semConhecido, "juliana pavan")).toBeNull();
  });

  it("a escolha leva a busca, para o Shift+Enter saber o nome digitado", () => {
    const c = new ControleDoArroba();
    c.lerReferencias = () => [pavan];
    let escolhido: unknown = null;
    c.abrir({ items: itensDoArroba([pavan], consultaRapida("juliana pavan 3")), query: "juliana pavan 3", range: { from: 1, to: 17 }, editor: { state: { doc: { resolve: () => ({ nodeBefore: null }) } } }, command: (e: unknown) => (escolhido = e), clientRect: null } as never);
    c.tecla(tecla("Enter", { shiftKey: true }));
    expect(escolhido).toMatchObject({ autorNoTexto: true, busca: "juliana pavan", localizador: { tipo: "pagina", valor: "3" } });
  });

  it("o Tab troca o nome escrito pela citação com o mesmo nome", () => {
    const reconhecer = criarReconhecedor([pavan, ...referencias]);
    const e = EditorState.create({ schema: esquema, doc: doc([{ tipo: "paragrafo", trechos: [{ texto: "Como diz Juliana Pavan (2025), texto" }] }]) });
    const [t] = reconhecidasNoDoc(e.doc, reconhecer);
    const novo = e.apply(transformarEmCitacao(e, t));
    expect(blocosDoEditor(novo.doc.toJSON())).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Como diz " }, { citacao: { tipo: "narrativa", obra: { referencia: "pavan2025" }, autor: "nome completo" } }, { texto: ", texto" }] },
    ]);
  });
});

describe("achar a lei pelo número no @ e no texto (5g-3)", () => {
  const brasil = [{ instituicao: "Brasil" }];
  const penha: Referencia = { id: "brasil2006", tipo: "lei", autores: brasil, titulo: "Lei nº 11.340, de 7 de agosto de 2006", data: { ano: 2006 } };
  const drogas: Referencia = { id: "brasil2019a", tipo: "lei", autores: brasil, titulo: "Lei nº 13.840, de 5 de junho de 2019", data: { ano: 2019 } };
  const politica: Referencia = { id: "brasil2019b", tipo: "lei", autores: brasil, titulo: "Decreto nº 9.761, de 11 de abril de 2019", data: { ano: 2019 } };
  const sus: Referencia = { id: "brasil2011", tipo: "lei", autores: brasil, titulo: "Decreto nº 7.508, de 28 de junho de 2011", data: { ano: 2011 } };
  const sumula: Referencia = { id: "stj2010", tipo: "jurisprudencia", autores: [{ instituicao: "Superior Tribunal de Justiça", jurisdicao: "Brasil" }], titulo: "Súmula 333", data: { ano: 2010 } };
  const nbr: Referencia = { id: "abnt2018", tipo: "norma-tecnica", autores: [{ instituicao: "Associação Brasileira de Normas Técnicas", sigla: "ABNT" }], numero: "ABNT NBR 6023:2018", titulo: "Informação e documentação", data: { ano: 2018 } };
  const obras = [penha, drogas, politica, sus, sumula, nbr, ...referencias];
  const achadas = (texto: string) => itensDoArroba(obras, consultaRapida(texto)).flatMap((i) => (i.tipo === "obra" ? [i.referencia.id] : []));

  it("a busca acha pelo número, com ou sem o ponto e o “nº”, e pela data do nome", () => {
    for (const t of ["lei 11340", "lei 11.340", "lei nº 11.340", "lei n. 11340", "11340", "lei nº 11.340, de 7 de agosto de 2006"]) expect(achadas(t), t).toEqual(["brasil2006"]);
    expect(achadas("lei 13840")).toEqual(["brasil2019a"]);
    expect(achadas("13840")).toEqual(["brasil2019a"]);
    expect(achadas("nbr 6023")).toEqual(["abnt2018"]);
    expect(achadas("sumula 333")).toEqual(["stj2010"]);
    expect(achadas("decreto 7508")).toEqual(["brasil2011"]);
  });

  it("o número da lei não vira localizador; o artigo depois da vírgula, sim", () => {
    for (const t of ["lei 13840", "nbr 6023", "sumula 333", "decreto 7508"]) expect(consultaRapida(t), t).toEqual({ busca: t });
    expect(consultaRapida("lei 11.340, art. 5")).toEqual({ busca: "lei 11.340", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } });
  });

  it("Enter e Shift+Enter como sempre: (Brasil, 2019) e Brasil (2019)", () => {
    const escolha = (texto: string, autorNoTexto: boolean) => {
      const q = consultaRapida(texto);
      return { autorNoTexto, localizador: q.localizador, depois: q.depois, busca: q.busca };
    };
    expect(citacaoDaObraEscolhida(drogas, escolha("lei 13840", false), false)).toEqual({ tipo: "parenteses", obras: [{ referencia: "brasil2019a" }] });
    expect(citacaoDaObraEscolhida(drogas, escolha("lei 13840", true), false)).toEqual({ tipo: "narrativa", obra: { referencia: "brasil2019a" } });
  });

  it("o Tab troca só a chamada; o nome da lei continua texto", () => {
    const reconhecer = criarReconhecedor(obras);
    const e = EditorState.create({ schema: esquema, doc: doc([{ tipo: "paragrafo", trechos: [{ texto: "De acordo com a Lei nº 13.840, de 5 de junho de 2019, o tratamento é voluntário (Brasil, 2019, art. 5)." }] }]) });
    const [t] = reconhecidasNoDoc(e.doc, reconhecer);
    const novo = e.apply(transformarEmCitacao(e, t));
    expect(blocosDoEditor(novo.doc.toJSON())).toEqual([
      {
        tipo: "paragrafo",
        trechos: [
          { texto: "De acordo com a Lei nº 13.840, de 5 de junho de 2019, o tratamento é voluntário " },
          { citacao: { tipo: "parenteses", obras: [{ referencia: "brasil2019a", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } }] } },
          { texto: "." },
        ],
      },
    ]);
  });

  it("a lei sem chamada, ou que não está cadastrada, não é sublinhada", () => {
    const reconhecer = criarReconhecedor(obras);
    const blocos = (texto: string) => doc([{ tipo: "paragrafo", trechos: [{ texto }] }]);
    expect(reconhecidasNoDoc(blocos("A Lei 13.840 mudou o atendimento."), reconhecer)).toEqual([]);
    expect(reconhecidasNoDoc(blocos("A Lei 13.841 mudou o atendimento (Brasil, 2019)."), reconhecer)).toEqual([]);
  });
});
