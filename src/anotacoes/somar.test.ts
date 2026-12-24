// R15f: levar as anotações de um computador para o outro. O arquivo do "Exportar tudo…", a soma e o "Desfazer".

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerTudo, nomeDoArquivoDeTudo, tudoParaExportar } from "./arquivo-de-tudo";
import { cadastrar, comoEsta, computador, doTrabalho, exportado, importar, obraNaBiblioteca, umNoOutro, type Computador } from "./dois-computadores";
import { etiquetar, etiquetasDaObra } from "./etiquetas";
import type { BlocoDaAnotacao, BlocoProprio } from "./modelo";
import { blocoQueAparece, paginaDaObra } from "./mudancas";

const texto = (codigo: string, t: string): BlocoProprio => ({ codigo, tipo: "texto", texto: [{ texto: t }] });
const citacao = (codigo: string, t: string): BlocoProprio => ({ codigo, tipo: "citacao", trecho: [{ texto: t }], localizador: { tipo: "pagina", valor: "15" } });
const diz = (b: BlocoDaAnotacao): string => {
  if (b.tipo === "divisoria") return "---";
  const c = b.tipo === "aparece" ? b.copia : b;
  return (b.tipo === "aparece" ? "→ " : "") + (c.tipo === "citacao" ? c.trecho : c.texto).map((x) => x.texto).join("");
};
const daObra = (c: Computador, titulo: string) => paginaDaObra(c.anotacoes.atual()!, obraNaBiblioteca(c, titulo)!.codigo);
const doTcc = (c: Computador) => [...c.anotacoes.atual()!.values()].find((p) => p.dono.tipo === "trabalho");
const nada = { ok: true, paginas: [], entrou: { paginas: 0, anotacoes: 0, obras: 0, etiquetas: 0, deFora: [] }, desfazer: null };

/** Uma obra com página, um trecho dela num trabalho, uma obra só com etiqueta e uma página sem obra. */
async function comAnotacoes(marca: string): Promise<Computador> {
  const c = await computador();
  const ethica = cadastrar(c, "Ética");
  const rua = cadastrar(c, "O corpo no espaço da rua");
  c.anotacoes.criarPagina({ tipo: "obra", obra: ethica }, [texto(`${marca}1`, `uma ideia de ${marca}`), citacao(`${marca}2`, "o mesmo trecho nos dois"), citacao(`${marca}3`, `um trecho só de ${marca}`)]);
  c.anotacoes.criarPagina(doTrabalho("TCC"), [texto(`${marca}4`, `o plano de ${marca}`), blocoQueAparece(c.anotacoes.atual()!, `${marca}3`)!]);
  c.anotacoes.criarPagina({ tipo: "ninguem", titulo: `Solta de ${marca}` }, [texto(`${marca}5`, "sem obra")]);
  c.anotacoes.mudarEtiquetas((e) => etiquetar(etiquetar(e, [ethica.codigo], marca === "a" ? "Método" : "método"), [rua.codigo], `Ler (${marca})`));
  await c.anotacoes.gravando();
  return c;
}

describe("dois computadores", () => {
  it("as páginas da mesma obra se somam, o trabalho continua ligado à da obra, e as etiquetas se somam pelo nome", async () => {
    const [a, b] = [await comAnotacoes("a"), await comAnotacoes("b")];
    expect(obraNaBiblioteca(a, "Ética")!.codigo).not.toBe(obraNaBiblioteca(b, "Ética")!.codigo);
    const antes = structuredClone(comoEsta(b));
    const r = await importar(b, exportado(a));
    expect(r).toMatchObject({ ok: true, entrou: { paginas: 1, anotacoes: 3, obras: 0, etiquetas: 1, deFora: [] } });

    expect(daObra(b, "Ética")!.blocos.map(diz)).toEqual(["uma ideia de b", "o mesmo trecho nos dois", "um trecho só de b", "---", "uma ideia de a", "um trecho só de a"]);
    expect(doTcc(b)!.blocos.map(diz)).toEqual(["o plano de b", "→ um trecho só de b", "---", "o plano de a", "→ um trecho só de a"]);
    // Uma só: mudar na obra muda no trabalho.
    const ethica = daObra(b, "Ética")!;
    b.anotacoes.mudarBlocos(ethica.codigo, ethica.blocos.map((x) => (diz(x) === "um trecho só de a" ? citacao(x.codigo, "corrigido") : x)));
    expect(doTcc(b)!.blocos.map(diz).at(-1)).toBe("→ corrigido");
    const e = b.anotacoes.etiquetas()!;
    if (e.tipo !== "pronta") throw new Error("não abriram");
    expect(e.etiquetas.lista.map((x) => x.nome)).toEqual(["método", "Ler (b)", "Ler (a)"]);
    expect(etiquetasDaObra(e.etiquetas, obraNaBiblioteca(b, "O corpo no espaço da rua")!.codigo).map((x) => x.nome)).toEqual(["Ler (a)", "Ler (b)"]);

    // O que se corrigiu depois fica; o resto volta.
    if (!r.ok) throw new Error(r.erro);
    expect(await r.desfazer!()).toBeNull();
    expect(daObra(b, "Ética")!.blocos.map(diz)).toEqual(["uma ideia de b", "o mesmo trecho nos dois", "um trecho só de b", "---", "corrigido"]);
    expect(comoEsta(b).etiquetas).toEqual(antes.etiquetas);
    expect(comoEsta(b).biblioteca).toEqual(antes.biblioteca);
  });

  it("a pasta copiada: a mesma página, mudada nos dois lados, fica com o que os dois escreveram, e só uma vez", async () => {
    const a = await comAnotacoes("a");
    const b = await computador(new Map(a.disco));
    const mudar = (c: Computador, t: string) => {
      const p = daObra(c, "Ética")!;
      c.anotacoes.mudarBlocos(p.codigo, [texto("a1", t), ...p.blocos.slice(1)]);
    };
    mudar(a, "a ideia, revista em casa");
    mudar(b, "a ideia, revista na universidade");
    const deA = exportado(a);
    const r = await importar(b, deA);
    expect(r).toMatchObject({ ok: true, entrou: { paginas: 0, anotacoes: 1, obras: 0, etiquetas: 0 } });
    expect(daObra(b, "Ética")!.blocos.map(diz)).toEqual(["a ideia, revista na universidade", "o mesmo trecho nos dois", "um trecho só de a", "---", "a ideia, revista em casa"]);
    // O que entrou tem outro código aqui, e na segunda vez é reconhecido pelo que diz.
    expect(await importar(b, deA)).toEqual(nada);
  });

  it("a página de um trabalho que não está aqui fica com o nome guardado; a de um que está vai para o lugar dele", async () => {
    const a = await comAnotacoes("a");
    const b = await computador();
    await importar(b, exportado(a));
    expect(doTcc(b)!.dono).toEqual(doTrabalho("TCC"));
    const c = await computador(new Map(), [{ arquivo: "Mestrado/TCC final.apud", trabalho: { criadoEm: (doTrabalho("TCC") as { criadoEm: string }).criadoEm, nome: "TCC final" } }]);
    await importar(c, exportado(a));
    expect(doTcc(c)!.dono).toMatchObject({ arquivo: "Mestrado/TCC final.apud", nome: "TCC final" });
  });

  it("uma página daqui que não abriu não ganha outra no lugar: a de lá fica de fora, e o resto entra", async () => {
    const a = await comAnotacoes("a");
    const deA = exportado(a);
    const disco = new Map(a.disco);
    const arquivo = `${daObra(a, "Ética")!.codigo}.apudanotacoes`;
    const estragado = disco.get(arquivo)!.slice(0, -40);
    disco.set(arquivo, estragado);
    disco.delete(`${doTcc(a)!.codigo}.apudanotacoes`);
    const b = await computador(disco);
    const r = await importar(b, deA);
    expect(r).toMatchObject({ ok: true, entrou: { paginas: 1, deFora: ["Ética"] } });
    expect(daObra(b, "Ética")).toBeUndefined();
    expect(b.disco.get(arquivo)).toBe(estragado);
    // O trecho que aparece no trabalho espera a página da obra.
    expect(doTcc(b)!.blocos.map(diz)).toEqual(["o plano de a", "→ um trecho só de a"]);
  });
});

describe("tudo ou nada", () => {
  it("se o disco não aceita uma parte, nada entra: nem as obras, nem as páginas, nem as etiquetas", async () => {
    const a = await comAnotacoes("a");
    const b = await comAnotacoes("b");
    b.biblioteca.mudar((x) => ({ biblioteca: { ...x, obras: x.obras.filter((o) => o.obra.titulo !== "Ética") }, valor: undefined }));
    await b.biblioteca.gravando();
    await b.anotacoes.gravando();
    const antes = structuredClone(comoEsta(b));
    for (const arquivo of ["Etiquetas.apudetiquetas", `${doTcc(b)!.codigo}.apudanotacoes`, "Biblioteca.apudbiblioteca"]) {
      b.preso.arquivo = arquivo;
      expect(await importar(b, exportado(a))).toMatchObject({ ok: false, erro: expect.stringMatching(/^Nada entrou: .*pres[ao]/) });
      expect(comoEsta(b)).toEqual(antes);
      // Enquanto o que já havia não é salvo, nada mais entra; solto o arquivo, tudo volta ao normal.
      b.preso.arquivo = null;
      await b.biblioteca.gravarAoSair();
      await b.anotacoes.gravarAoSair();
      expect(comoEsta(await computador(new Map(b.disco)))).toEqual(antes);
    }
  });

  it("com a Biblioteca, as anotações ou as etiquetas sem abrir, nada entra, e o motivo é dito", async () => {
    const a = await comAnotacoes("a");
    for (const [arquivo, erro] of [
      ["Biblioteca.apudbiblioteca", /^A Biblioteca não abriu/],
      ["Etiquetas.apudetiquetas", /^As etiquetas não abriram/],
    ] as const) {
      const b = await comAnotacoes("b");
      const c = await computador(new Map(b.disco).set(arquivo, "{ estragado"));
      const disco = new Map(c.disco);
      expect(await importar(c, exportado(a))).toMatchObject({ ok: false, erro: expect.stringMatching(erro) });
      expect(c.disco).toEqual(disco);
    }
  });
});

describe("o arquivo do Exportar tudo", () => {
  it("abre o da versão 1, gravado na R15f, com tudo o que uma página pode ter", async () => {
    const lido = lerTudo(readFileSync(new URL("../arquivos/exemplos/anotacoes-versao-1.apudnotas", import.meta.url), "utf8"));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.versaoDoArquivo).toBe(1);
    expect(lido.valor.paginas.map((p) => p.dono.tipo).sort()).toEqual(["ninguem", "obra", "trabalho"]);
    const tipos = new Set(lido.valor.paginas.flatMap((p) => p.blocos.map((b) => b.tipo)));
    expect([...tipos].sort()).toEqual(["aparece", "citacao", "divisoria", "item", "item-numerado", "subtitulo", "tarefa", "texto", "titulo"]);
    const c = await computador();
    expect(await importar(c, readFileSync(new URL("../arquivos/exemplos/anotacoes-versao-1.apudnotas", import.meta.url), "utf8"))).toMatchObject({ ok: true, entrou: { paginas: 3, obras: 2, etiquetas: 2 } });
  });

  it("recusa, com o motivo, o estragado e o de um programa mais novo, até no que está dentro", async () => {
    const bom = JSON.parse(exportado(await comAnotacoes("a")));
    const com = (mais: object) => lerTudo(JSON.stringify({ ...bom, ...mais }));
    expect(com({})).toMatchObject({ ok: true });
    for (const novo of [com({ versao: 2 }), com({ versoes: { ...bom.versoes, anotacoes: 99 } }), com({ versoes: { ...bom.versoes, etiquetas: 99 } }), com({ versoes: { ...bom.versoes, biblioteca: 99 } })]) expect(novo).toMatchObject({ ok: false, motivo: "mais-novo" });
    for (const ruim of [lerTudo(JSON.stringify(bom).slice(0, -30)), com({ formato: "apud" }), com({ versoes: undefined }), com({ paginas: [{ ...bom.paginas[0], blocos: [{ tipo: "outro" }] }] }), com({ paginas: [bom.paginas[0], bom.paginas[0]] }), com({ etiquetas: { etiquetas: [] } }), com({ obras: [{}] })]) {
      expect(ruim).toMatchObject({ ok: false, motivo: "estragado" });
    }
  });

  it("leva só as obras com página, etiqueta ou citação, sem dizer de que trabalhos vieram, e a data no nome", async () => {
    const c = await comAnotacoes("a");
    cadastrar(c, "Sem nada");
    const e = c.anotacoes.etiquetas()!;
    const tudo = tudoParaExportar(c.anotacoes.atual()!, e.tipo === "pronta" ? e.etiquetas : { lista: [], obras: {} }, c.biblioteca.atual()!);
    expect(tudo.obras.map((o) => o.obra.titulo)).toEqual(["Ética", "O corpo no espaço da rua"]);
    expect(exportado(c)).not.toContain("origens");
    expect(nomeDoArquivoDeTudo("2026-12-24")).toBe("Anotações do Apud (2026-12-24).apudnotas");
  });
});

/** Para rodar mais sorteios, antes de um PR: APUD_SORTEIOS="0 500" npx vitest run src/anotacoes/somar.test.ts */
const [DE, QUANTOS] = (process.env.APUD_SORTEIOS ?? "0 20").split(" ").map(Number);

describe("ao acaso", () => {
  it.each(Array.from({ length: QUANTOS }, (_, i) => DE + i))("um computador no outro: sorteio %i", umNoOutro);
});
