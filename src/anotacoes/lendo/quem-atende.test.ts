// @vitest-environment jsdom
// O que o pop-up "Anotar lendo" manda à janela principal (R15e): entra uma vez só, na obra e no trabalho, e sai das duas.

import { describe, expect, it, vi } from "vitest";
import { resumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import type { GuardaDasAnotacoes } from "../../arquivos/armazenamento";
import { arquivoDaPagina, escreverPagina } from "../arquivo";
import { dizem, disco, Mesa, paginaDe } from "../editor/para-testes";
import { criarLojaDasAnotacoes } from "../guardada";
import { novoCodigo } from "../modelo";
import { exemploDeProva } from "../tela/exemplo-de-prova";
import { canalDeTeste } from "./canal";
import { abrirOCorreio, responder, SEM_RESPOSTA, type AnotacaoMandada, type TrabalhoDoPopUp } from "./conversa";
import { criarQuemAtende } from "./quem-atende";

async function mesa({ comAnotacoes = true } = {}) {
  const e = exemploDeProva();
  const arquivos = new Map(comAnotacoes ? e.paginas.map((p) => [arquivoDaPagina(p.codigo), escreverPagina(p)]) : []);
  const recusa: { motivo: string | null; vezes: number } = { motivo: null, vezes: 0 };
  const guarda: GuardaDasAnotacoes = {
    ler: async () => [...arquivos].map(([arquivo, conteudo]) => ({ arquivo, conteudo })),
    gravar: async ({ gravar, tirar }) => {
      recusa.vezes++;
      if (recusa.motivo) throw new Error(recusa.motivo);
      for (const g of gravar) arquivos.set(g.arquivo, g.conteudo);
      for (const a of tirar) arquivos.delete(a);
    },
    mandarParaALixeira: async () => {},
  };
  const loja = criarLojaDasAnotacoes(guarda);
  await loja.carregar();
  const linhas = Object.values(e.trabalhos).map((t, i) => ({ arquivo: t.arquivo, modificado: 100 - i, trabalho: resumoDoTrabalho(t.trabalho) }));
  const aoAbrirAPagina = vi.fn();
  const aoChegar = vi.fn();
  const quem = criarQuemAtende({ loja, biblioteca: { carregar: async () => ({}) as never, atual: () => e.biblioteca }, lerTrabalhos: async () => linhas, pegarAAbertura: () => null, aoAbrirAPagina, aoChegar });
  const t = (nome: "artigo" | "caso"): TrabalhoDoPopUp => ({ arquivo: e.trabalhos[nome].arquivo, criadoEm: e.trabalhos[nome].trabalho.criadoEm, nome: e.trabalhos[nome].trabalho.nome });
  const obra = (nome: string) => ({ tipo: "obra" as const, obra: e.obra(nome) });
  const nova = (mais: Partial<AnotacaoMandada> = {}): AnotacaoMandada => ({ codigo: novoCodigo("a"), alvo: obra("ieu"), tipo: "citacao", texto: [{ texto: "Um trecho novo" }], localizador: { tipo: "pagina", valor: "40" }, tambemEm: t("artigo"), ...mais });
  const salvar = (anotacao: AnotacaoMandada, abrir = false) => quem.salvar({ anotacao, abrir });
  /** As páginas como estão no disco. */
  const noDisco = async () => {
    const outra = criarLojaDasAnotacoes(guarda);
    await outra.carregar();
    return outra;
  };
  const retrato = () => JSON.stringify([...loja.atual()!.values()]);
  return { e, loja, quem, t, obra, nova, salvar, noDisco, recusa, arquivos, aoAbrirAPagina, aoChegar, retrato, linhas };
}
const vezes = (loja: Awaited<ReturnType<typeof mesa>>["loja"], codigo: string) => [...loja.atual()!.values()].flatMap((p) => p.blocos).filter((b) => b.codigo === codigo || (b.tipo === "aparece" && b.anotacao === codigo)).length;

describe("salvar", () => {
  it("põe a anotação no fim da página da obra e da do trabalho, numa mudança só, e já no disco", async () => {
    const m = await mesa();
    const a = m.nova({ comentario: [{ texto: "Bom" }] });
    expect(await m.salvar(a)).toEqual({ ok: true, alvo: a.alvo });
    expect(m.recusa.vezes).toBe(1);
    const d = await m.noDisco();
    expect(dizem(d, "p-ieu")!.at(-1)).toBe("“Um trecho novo” (Bom)");
    expect(dizem(d, "p-artigo")!.at(-1)).toBe("→ “Um trecho novo” (Bom)");
    expect(d.atual()!.get("p-ieu")!.blocos.at(-1)).toMatchObject({ codigo: a.codigo, localizador: { valor: "40" } });
    expect(m.aoChegar).toHaveBeenCalledWith(a.codigo);
    expect(m.aoAbrirAPagina).not.toHaveBeenCalled();
  });
  it("sem o “Também em”, só na obra; e escolhido um trabalho, só nele", async () => {
    const m = await mesa();
    const [a, b] = [m.nova({ tambemEm: null }), m.nova({ alvo: { tipo: "trabalho", trabalho: m.t("caso") }, tambemEm: null, tipo: "texto", localizador: undefined })];
    await m.salvar(a);
    await m.salvar(b);
    expect([vezes(m.loja, a.codigo), vezes(m.loja, b.codigo)]).toEqual([1, 1]);
    const doCaso = [...m.loja.atual()!.values()].find((p) => p.dono.tipo === "trabalho" && p.dono.nome === "Estudo de caso")!;
    expect(dizem(m.loja, doCaso.codigo)).toEqual(["Um trecho novo"]);
  });
  it("a página que não existe nasce com a anotação, e a sem obra devolve qual é", async () => {
    const m = await mesa({ comAnotacoes: false });
    await m.salvar(m.nova({ alvo: m.obra("teles") }), true);
    expect(m.aoAbrirAPagina).toHaveBeenCalledTimes(1);
    expect(m.loja.atual()!.size).toBe(2);
    const semObra = await m.salvar(m.nova({ alvo: { tipo: "nova" }, tambemEm: null }));
    if (!semObra.ok || semObra.alvo.tipo !== "pagina") throw new Error("não nasceu");
    await m.salvar(m.nova({ alvo: semObra.alvo, tambemEm: null }));
    expect(m.loja.atual()!.get(semObra.alvo.codigo)!.blocos).toHaveLength(2);
  });
  it("o texto com um comentário leva os dois", async () => {
    const m = await mesa();
    await m.salvar(m.nova({ tipo: "texto", localizador: undefined, comentario: [{ texto: "E mais isto" }] }));
    expect(dizem(m.loja, "p-ieu")!.at(-1)).toBe("Um trecho novo\nE mais isto");
  });
  it("mandada duas vezes, entra uma; mudada no pop-up, a de agora fica no lugar da outra", async () => {
    const m = await mesa();
    const a = m.nova();
    await Promise.all([m.salvar(a), m.salvar(a)]);
    await m.salvar(a);
    expect(vezes(m.loja, a.codigo)).toBe(2);
    await m.salvar({ ...a, texto: [{ texto: "Corrigido" }], tambemEm: null });
    expect(vezes(m.loja, a.codigo)).toBe(1);
    expect(dizem(m.loja, "p-ieu")!.at(-1)).toBe("“Corrigido”");
  });
  it("com o disco falhando e depois voltando, fica uma vez só", async () => {
    const m = await mesa();
    const a = m.nova();
    m.recusa.motivo = "o disco está cheio";
    expect(await m.salvar(a)).toEqual({ ok: false, motivo: "o disco está cheio" });
    expect(await m.salvar(a)).toMatchObject({ ok: false });
    m.recusa.motivo = null;
    expect(await m.salvar(a)).toMatchObject({ ok: true });
    const d = await m.noDisco();
    expect([vezes(m.loja, a.codigo), vezes(d, a.codigo)]).toEqual([2, 2]);
    expect(m.loja.erroAoGravar()).toBeNull();
  });
  it("não grava num trabalho que saiu da pasta, nem numa página que não existe mais", async () => {
    const m = await mesa();
    m.linhas.splice(0, 1);
    expect(await m.salvar(m.nova())).toEqual({ ok: false, motivo: "“Praças de passagem” não está mais na pasta dos trabalhos" });
    expect(await m.salvar(m.nova({ alvo: { tipo: "pagina", codigo: "p-sumiu" }, tambemEm: null }))).toEqual({ ok: false, motivo: "esta página não existe mais" });
    expect(m.recusa.vezes).toBe(0);
  });
  it("vinte seguidas, com as duas páginas abertas e alguém escrevendo nelas: as vinte entram uma vez, e nada some", async () => {
    const m = await mesa();
    const [obra, trabalho] = [new Mesa(m.loja, m.e.paginas[0].dono, "p-ieu"), new Mesa(m.loja, m.e.trabalhos.artigo.dono, "p-artigo")];
    const antes = [obra.diz.length, trabalho.diz.length];
    obra.cursor(0);
    trabalho.cursor(0);
    const mandadas = Array.from({ length: 20 }, (_, i) => m.nova({ texto: [{ texto: `Trecho ${i}` }], tambemEm: i % 4 ? m.t("artigo") : null }));
    for (const [i, a] of mandadas.entries()) {
      obra.escrever("x");
      const indo = m.salvar(a);
      trabalho.escrever("y");
      if (i % 3) await indo;
    }
    await Promise.all(mandadas.map((a) => m.salvar(a)));
    for (const [i, a] of mandadas.entries()) expect(vezes(m.loja, a.codigo)).toBe(i % 4 ? 2 : 1);
    expect(obra.diz[0]).toMatch(/x{20}$/);
    expect(trabalho.diz[0]).toMatch(/y{20}$/);
    expect(obra.diz.filter(Boolean)).toHaveLength(antes[0] + 20);
    expect(trabalho.diz.filter(Boolean)).toHaveLength(antes[1] + 15);
    [obra, trabalho].forEach((x) => x.fechar());
    await m.loja.gravando();
    const d = await m.noDisco();
    expect(dizem(d, "p-ieu")).toEqual(dizem(m.loja, "p-ieu"));
    expect(dizem(d, "p-artigo")).toEqual(dizem(m.loja, "p-artigo"));
  });
});

describe("desfazer", () => {
  it("deixa as duas páginas como estavam", async () => {
    const m = await mesa();
    const antes = m.retrato();
    const a = m.nova();
    await m.salvar(a);
    expect(m.retrato()).not.toBe(antes);
    expect(await m.quem.desfazer({ codigo: a.codigo })).toEqual({ ok: true });
    expect(m.retrato()).toBe(antes);
  });
  it("também se a anotação foi editada na janela principal nesse meio-tempo; o que mais se escreveu fica", async () => {
    const m = await mesa();
    const [a, b] = [m.nova(), m.nova()];
    const antes = m.retrato();
    await m.salvar(a);
    const obra = new Mesa(m.loja, m.e.paginas[0].dono, "p-ieu");
    obra.cursor(obra.diz.length - 1).escrever(" mexido");
    expect(dizem(m.loja, "p-artigo")!.at(-1)).toBe("→ “Um trecho novo mexido”");
    await m.quem.desfazer({ codigo: a.codigo });
    expect(m.retrato()).toBe(antes);
    await m.salvar(b);
    obra.cursor(0).escrever("!");
    await m.quem.desfazer({ codigo: b.codigo });
    expect(vezes(m.loja, b.codigo)).toBe(0);
    expect(obra.diz[0]).toMatch(/!$/);
    obra.fechar();
  });
  it("a página que nasceu com ela sai junto, também do disco; a que ganhou outra coisa fica", async () => {
    const m = await mesa({ comAnotacoes: false });
    const [a, b, c] = [m.nova(), m.nova(), m.nova()];
    await m.salvar(a);
    await m.quem.desfazer({ codigo: a.codigo });
    expect([m.loja.atual()!.size, m.arquivos.size]).toEqual([0, 0]);
    await m.salvar(b);
    await m.salvar(c);
    await m.quem.desfazer({ codigo: b.codigo });
    expect(dizem(m.loja, paginaDe(m.loja, m.e.obra("ieu").codigo)!.codigo)).toHaveLength(1);
  });
});

describe("o que o pop-up pergunta", () => {
  it("a ficha: o nome de hoje, a página da última citação e os trabalhos, os da obra primeiro", async () => {
    const m = await mesa();
    const f = (await m.quem.ficha({ alvo: m.obra("teles") }))!;
    expect(f.trabalhos.map((t) => [t.nome, t.temAObra])).toEqual([["Praças de passagem", true], ["Estudo de caso", false]]);
    expect(await m.quem.ficha({ alvo: m.obra("ieu") })).toMatchObject({ nome: "IEU", ano: "2024", ultimaPagina: { valor: "31" } });
    await m.salvar(m.nova());
    expect(await m.quem.ficha({ alvo: m.obra("ieu") })).toMatchObject({ ultimaPagina: { valor: "40" } });
    expect(await m.quem.ficha({ alvo: { tipo: "trabalho", trabalho: m.t("artigo") } })).toMatchObject({ nome: "Praças de passagem", trabalhos: [] });
    expect(await m.quem.ficha({ alvo: { tipo: "pagina", codigo: "nao-ha" } })).toBeNull();
  });
  it("a lista da troca: as obras anotadas por último na frente, poucas sem busca, e os trabalhos", async () => {
    const m = await mesa();
    await m.salvar(m.nova({ alvo: m.obra("castro"), tambemEm: null }));
    const l = await m.quem.lista({});
    expect(l.obras[0]).toMatchObject({ nome: "Castro", recente: true });
    expect(l.obras.filter((o) => o.recente)).toHaveLength(5);
    expect(l.obras).toHaveLength(m.e.biblioteca.obras.length);
    expect(l.trabalhos.map((t) => t.nome)).toEqual(["Praças de passagem", "Estudo de caso"]);
  });
  it("ao abrir, diz quais dos rascunhos mandados já estão guardados", async () => {
    const m = await mesa();
    const [a, b] = [m.nova(), m.nova()];
    await m.salvar(a);
    expect(await m.quem.ola({ rascunhos: [a, b] })).toEqual({ abertura: null, guardadas: [a.codigo] });
  });
});

describe("a conversa", () => {
  it("cada resposta volta para quem perguntou; sem resposta no prazo, avisa, e a atrasada não se perde", async () => {
    vi.useFakeTimers();
    const c = canalDeTeste();
    const aoAtrasar = vi.fn();
    const correio = abrirOCorreio(c["pop-up"], { prazo: 1000, aoAtrasar });
    let soltar: (v: { ok: boolean }) => void = () => {};
    const parar = responder(c.principal, { desfazer: () => new Promise((r) => (soltar = r)), lista: () => ({ obras: [], trabalhos: [], semObra: [] }) } as never);
    const demorada = correio.perguntar("desfazer", { codigo: "a1" });
    const falha = expect(demorada).rejects.toThrow(SEM_RESPOSTA);
    expect(await correio.perguntar("lista", {})).toEqual({ obras: [], trabalhos: [], semObra: [] });
    await vi.advanceTimersByTimeAsync(1000);
    await falha;
    soltar({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(aoAtrasar).toHaveBeenCalledWith("desfazer", { codigo: "a1" }, { ok: true });
    parar();
    correio.desligar();
    vi.useRealTimers();
  });
});
