// R15b: guardar as anotações. Com arquivos de verdade, numa pasta temporária. O que acontece no disco quando algo falha no
// meio (as cópias do dia, o lote de duas páginas, o desligamento) tem os testes dele no Rust: src-tauri/arquivos/src/anotacoes.rs.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GuardaDasAnotacoes, GuardaDaBiblioteca, LoteDeAnotacoes } from "../arquivos/armazenamento";
import { gravarAntesDeAtualizar } from "../atualizacao/antes-de-fechar";
import { escreverBiblioteca } from "../biblioteca/arquivo";
import { apagarDaBiblioteca, cadastrarNaBiblioteca, juntarNaBiblioteca, mudarNaBiblioteca, obraDaBiblioteca, BIBLIOTECA_VAZIA, type Biblioteca } from "../biblioteca/biblioteca";
import { criarLojaDaBiblioteca, type LojaDaBiblioteca } from "../biblioteca/guardada";
import type { Referencia } from "../documento/referencias";
import { avisoAoFechar, podeFechar, registrarAvisoAoSair } from "../telas/sair";
import { arquivoDaPagina, escreverPagina, lerEtiquetas, lerPagina, obraProvavel, VERSAO_DAS_ANOTACOES } from "./arquivo";
import { ondeAparecem, paginaDoTrabalho, paginasDasObrasDoTrabalho, trabalhoDaPagina, trabalhosDaObra, trabalhosEmQueAparece } from "./contas";
import { apagarEtiqueta, etiquetar, etiquetasDaObra, nomeDeEtiqueta, renomearEtiqueta, tirarEtiqueta } from "./etiquetas";
import { criarLojaDasAnotacoes, ligarAsAnotacoes, type LojaDasAnotacoes, type OpcoesDaLoja } from "./guardada";
import type { AnotacaoQueAparece, BlocoDaAnotacao, BlocoProprio, DonoDaPagina, PaginaDeAnotacoes } from "./modelo";
import { blocoQueAparece, paginaDaObra } from "./mudancas";
import { porNaBibliotecaComPagina } from "./por-na-biblioteca";

// ---- a pasta ---------------------------------------------------------------------------------------------------------

let raiz: string;
let lotes: LoteDeAnotacoes[];
let falhar: (arquivo: string) => boolean;
const pasta = () => join(raiz, "Anotações");

const guarda = (): GuardaDasAnotacoes => ({
  ler: async () => (existsSync(pasta()) ? readdirSync(pasta()) : []).sort().map((arquivo) => ({ arquivo, conteudo: readFileSync(join(pasta(), arquivo), "utf8") })),
  gravar: async (lote) => {
    const ruim = [...lote.gravar.map((g) => g.arquivo), ...lote.tirar].find((a) => falhar(a));
    if (ruim) throw new Error(`não consegui gravar as anotações: ${ruim} está preso`);
    lotes.push(lote);
    mkdirSync(pasta(), { recursive: true });
    for (const g of lote.gravar) {
      writeFileSync(join(raiz, "temporário"), g.conteudo);
      renameSync(join(raiz, "temporário"), join(pasta(), g.arquivo));
    }
    for (const a of lote.tirar) rmSync(join(pasta(), a));
  },
  mandarParaALixeira: async (arquivo) => {
    if (falhar(arquivo)) throw new Error("a Lixeira não respondeu");
    mkdirSync(join(raiz, "Lixeira"), { recursive: true });
    renameSync(join(pasta(), arquivo), join(raiz, "Lixeira", arquivo));
  },
});

beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), "apud-anotacoes-"));
  lotes = [];
  falhar = () => false;
});
afterEach(() => rmSync(raiz, { recursive: true, force: true }));

/** Abre como o programa abre: do disco, sem lembrar de nada. */
const abrir = async (opcoes?: OpcoesDaLoja): Promise<LojaDasAnotacoes> => {
  const loja = criarLojaDasAnotacoes(guarda(), opcoes);
  await loja.carregar();
  return loja;
};

// ---- o que se escreve ------------------------------------------------------------------------------------------------

const obra = (titulo: string, sobrenome = "Silva"): Referencia => ({ id: titulo, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano: 2019 } }) as Referencia;
/** Uma Biblioteca com estas obras: o título é o que os testes usam para achá-las. */
const bibliotecaCom = (...titulos: string[]): Biblioteca => titulos.reduce((b, t) => cadastrarNaBiblioteca(b, obra(t), "2026-12-01T00:00:00.000Z").biblioteca, BIBLIOTECA_VAZIA);
const codigoDe = (b: Biblioteca, titulo: string) => b.obras.find((o) => o.obra.titulo === titulo)!.codigo;
const daObra = (codigo: string, titulo = codigo): DonoDaPagina => ({ tipo: "obra", obra: { codigo, nome: { autores: "Silva", ano: "2019", titulo } } });
const doTrabalho = (nome: string, criadoEm = `2026-12-01T00:00:00.${String(nome.length).padStart(3, "0")}Z`, arquivo = `${nome}.apud`): DonoDaPagina => ({ tipo: "trabalho", criadoEm, arquivo, nome });
const texto = (codigo: string, t: string): BlocoProprio => ({ codigo, tipo: "texto", texto: [{ texto: t }] });
const citacao = (codigo: string, t: string, mais: object = {}): BlocoProprio => ({ codigo, tipo: "citacao", trecho: [{ texto: t }], localizador: { tipo: "pagina", valor: "15" }, ...mais });
const deQueObra = (codigo: string) => ({ codigo, nome: { autores: "Silva", ano: "2019", titulo: codigo } });

/** O que um bloco diz, em poucas palavras: "→" para a anotação que mora em outra página. */
const diz = (b: BlocoDaAnotacao): string => {
  if (b.tipo === "divisoria") return "---";
  const c = b.tipo === "aparece" ? b.copia : b;
  const t = c.tipo === "citacao" ? c.trecho : c.texto;
  return (b.tipo === "aparece" ? "→ " : "") + t.map((x) => x.texto).join("");
};
const pagina = (l: LojaDasAnotacoes, codigo: string): PaginaDeAnotacoes => l.atual()!.get(codigo)!;
const blocos = (l: LojaDasAnotacoes, codigo: string) => pagina(l, codigo).blocos.map(diz);
const mudar = (l: LojaDasAnotacoes, codigo: string, f: (b: BlocoDaAnotacao[]) => BlocoDaAnotacao[]) => l.mudarBlocos(codigo, f(structuredClone(pagina(l, codigo).blocos)));
const noDisco = () => (existsSync(pasta()) ? readdirSync(pasta()).sort() : []);

/** Uma obra anotada, com o mesmo trecho em dois trabalhos. */
async function emTresLugares(l: LojaDasAnotacoes) {
  const o = l.criarPagina(daObra("b1", "Livro"))!.codigo;
  l.mudarBlocos(o, [citacao("a1", "o trecho"), texto("a2", "só na obra")]);
  const [t1, t2] = ["TCC", "Tese de doutorado"].map((n) => l.criarPagina(doTrabalho(n))!.codigo);
  l.mudarBlocos(t1, [texto("a3", "antes"), blocoQueAparece(l.atual()!, "a1")!]);
  l.mudarBlocos(t2, [blocoQueAparece(l.atual()!, "a1")!, texto("a4", "depois")]);
  await l.gravando();
  return { o, t1, t2 };
}
const reescrever = (t: string) => (b: BlocoDaAnotacao): BlocoDaAnotacao => {
  if (b.tipo === "aparece" && b.copia.tipo === "citacao") return { ...b, copia: { ...b.copia, trecho: [{ texto: t }], comentario: [{ texto: "meu comentário" }], localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } } };
  return b.codigo === "a1" && b.tipo === "citacao" ? { ...b, trecho: [{ texto: t }], comentario: [{ texto: "meu comentário" }], localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } } : b;
};

// ----------------------------------------------------------------------------------------------------------------------

describe("o arquivo", () => {
  const completa: PaginaDeAnotacoes = {
    codigo: "p1",
    dono: doTrabalho("TCC"),
    criadaEm: "2026-12-23T10:00:00.000Z",
    mudadaEm: "2026-12-23T11:00:00.000Z",
    blocos: [
      { codigo: "a1", tipo: "titulo", texto: [{ texto: "Um título" }] },
      { codigo: "a2", tipo: "subtitulo", texto: [{ texto: "Um subtítulo" }] },
      { codigo: "a3", tipo: "texto", texto: [{ texto: "tudo ", marcas: ["negrito", "italico", "sublinhado", "riscado"], marcaTexto: "mel" }, { texto: "verde", marcaTexto: "verde" }, { texto: "rosa", marcaTexto: "rosa" }] },
      { codigo: "a4", tipo: "item", texto: [{ texto: "item" }] },
      { codigo: "a5", tipo: "item-numerado", texto: [] },
      { codigo: "a6", tipo: "tarefa", feita: true, texto: [{ texto: "feita" }] },
      { codigo: "a7", tipo: "divisoria" },
      citacao("a8", "trecho", { comentario: [{ texto: "comentário" }], original: "Conama (2005)", referenciaOriginal: "b9", obra: deQueObra("b1"), soltaDe: "a99" }),
      { codigo: "a9", tipo: "citacao", trecho: [{ texto: "sem página" }] },
      { codigo: "a10", tipo: "aparece", anotacao: "a77", obra: deQueObra("b2"), copia: { tipo: "tarefa", feita: false, texto: [{ texto: "da obra" }] } },
    ],
  };

  it("vai e volta inteiro, com todos os blocos e as três formas de dono, em texto legível", () => {
    for (const dono of [doTrabalho("TCC"), daObra("b1", "Livro"), { tipo: "ninguem", titulo: "Ainda sem obra" }] as DonoDaPagina[]) {
      const escrita = escreverPagina({ ...completa, dono });
      const lida = lerPagina(escrita, "p1");
      expect(lida).toEqual({ ok: true, valor: { ...completa, dono }, versaoDoArquivo: VERSAO_DAS_ANOTACOES });
      expect(escrita).toContain('"texto": "Um título"');
    }
  });

  it("recusa, com o motivo, o estragado e o de um programa mais novo; nada é consertado", () => {
    const boa = JSON.parse(escreverPagina(completa));
    const com = (mais: object) => lerPagina(JSON.stringify({ ...boa, ...mais }), "p1");
    const umBloco = (b: object) => com({ blocos: [b] });
    expect(com({ versao: VERSAO_DAS_ANOTACOES + 1, blocos: "outro jeito" })).toMatchObject({ ok: false, motivo: "mais-novo" });
    for (const ruim of [
      com({ formato: "apud" }),
      com({ versao: 0 }),
      com({ versao: undefined }),
      com({ dono: undefined }),
      com({ dono: { tipo: "obra", obra: { codigo: "" } } }),
      com({ dono: { tipo: "trabalho", criadoEm: "x" } }),
      com({ criadaEm: 3 }),
      com({ blocos: undefined }),
      com({ blocos: [texto("a1", "um"), texto("a1", "outro")] }),
      umBloco({ tipo: "texto", texto: [] }),
      umBloco({ codigo: "a1", tipo: "tabela" }),
      umBloco({ codigo: "a1", tipo: "texto", texto: "solto" }),
      umBloco({ codigo: "a1", tipo: "texto", texto: [{ texto: "x", marcas: ["piscando"] }] }),
      umBloco({ codigo: "a1", tipo: "texto", texto: [{ texto: "x", marcaTexto: "azul" }] }),
      umBloco({ codigo: "a1", tipo: "tarefa", texto: [] }),
      umBloco({ codigo: "a1", tipo: "citacao", trecho: [], localizador: { tipo: "pagina" } }),
      umBloco({ codigo: "a1", tipo: "aparece", anotacao: "a2", obra: deQueObra("b1") }),
      lerPagina(escreverPagina(completa).slice(0, 400), "p1"),
      lerPagina(escreverPagina(completa), "p1 - cópia"),
    ]) {
      expect(ruim).toMatchObject({ ok: false, motivo: "estragado" });
    }
  });

  it("o que o programa não abriria de novo não chega ao disco", () => {
    expect(() => escreverPagina({ ...completa, blocos: [{ codigo: "a1", tipo: "tabela" } as never] })).toThrow("não foi gravada");
  });

  it("de um arquivo cortado ainda dá para saber de que obra parece ser", () => {
    const escrita = escreverPagina({ ...completa, dono: daObra("b1", "Livro") });
    expect(obraProvavel(escrita.slice(0, 260))).toBe("b1");
    expect(obraProvavel(escreverPagina(completa))).toBeUndefined();
    expect(obraProvavel(undefined)).toBeUndefined();
  });
});

describe("a loja", () => {
  it("quem nunca anotou nem etiquetou não ganha pasta nem arquivo", async () => {
    const l = await abrir();
    l.acertarComABiblioteca(bibliotecaCom("A", "B"));
    l.acertarComOsTrabalhos([{ arquivo: "A.apud", criadoEm: "x", nome: "A" }]);
    await l.levarOsTrabalhos([{ de: "A.apud", para: "B.apud", criadoEm: "x" }]);
    l.mudarEtiquetas((e) => apagarEtiqueta(tirarEtiqueta(e, ["b1"], "e1"), "e1"));
    // Uma página criada e tirada antes de ir para o disco também não deixa nada.
    const p = l.criarPagina(daObra("b1"))!;
    l.mudar((a) => ({ anotacoes: new Map([...a].filter(([c]) => c !== p.codigo)), valor: null }));
    expect(await l.gravarAoSair()).toBeNull();
    expect(readdirSync(raiz)).toEqual([]);
  });

  it("um arquivo por página, com o código no nome, e tudo volta ao abrir de novo", async () => {
    const l = await abrir();
    const { o, t1, t2 } = await emTresLugares(l);
    expect(noDisco()).toEqual([o, t1, t2].map(arquivoDaPagina).sort());
    expect((await abrir()).atual()).toEqual(l.atual());
  });

  it("uma página estragada e uma de um programa mais novo no meio de vinte: as outras abrem e gravam, e nas duas ninguém mexe", async () => {
    const l = await abrir();
    const codigos = Array.from({ length: 20 }, (_, i) => l.criarPagina(daObra(`b${i}`))!.codigo);
    await l.gravando();
    const [ruim, nova] = [codigos[7], codigos[12]].map((c) => join(pasta(), arquivoDaPagina(c)));
    writeFileSync(ruim, readFileSync(ruim, "utf8").slice(0, 200));
    writeFileSync(nova, readFileSync(nova, "utf8").replace(`"versao": ${VERSAO_DAS_ANOTACOES}`, `"versao": ${VERSAO_DAS_ANOTACOES + 1}`));
    const antes = [ruim, nova].map((a) => readFileSync(a, "utf8"));
    const l2 = await abrir();
    expect(l2.atual()!.size).toBe(18);
    expect(l2.problemas().map((p) => [p.motivo, p.obra]).sort()).toEqual([["estragado", "b7"], ["mais-novo", "b12"]]);
    for (const c of codigos) l2.mudarBlocos(c, [texto(`a${c}`, "mudada")]);
    await l2.gravando();
    expect([...(await abrir()).atual()!.values()].filter((p) => p.blocos.length === 1)).toHaveLength(18);
    expect([ruim, nova].map((a) => readFileSync(a, "utf8"))).toEqual(antes);
  });

  it("um arquivo preso segura só o que muda junto com ele; o resto grava, e ele grava quando solta", async () => {
    const l = await abrir();
    const { o, t1 } = await emTresLugares(l);
    const outra = l.criarPagina(daObra("b2"))!.codigo;
    await l.gravando();
    falhar = (a) => a === arquivoDaPagina(t1);
    mudar(l, o, (b) => b.map(reescrever("corrigido")));
    l.mudarBlocos(outra, [texto("a9", "sem nada a ver")]);
    await l.gravando();
    expect(l.erroAoGravar()).toContain("está preso");
    let agora = await abrir();
    expect(blocos(agora, outra)).toEqual(["sem nada a ver"]);
    // Nem a obra, que não estava presa, foi sozinha.
    expect([blocos(agora, o), blocos(agora, t1)]).toEqual([["o trecho", "só na obra"], ["antes", "→ o trecho"]]);
    expect(await l.gravarAoSair()).toContain("está preso");
    falhar = () => false;
    expect(await l.gravarAoSair()).toBeNull();
    agora = await abrir();
    expect([blocos(agora, o), blocos(agora, t1)]).toEqual([["corrigido", "só na obra"], ["antes", "→ corrigido"]]);
  });

  it("o que muda durante uma gravação vai na seguinte, e as páginas que dependem uma da outra nunca vão separadas", async () => {
    const l = await abrir();
    const { o, t1 } = await emTresLugares(l);
    // A obra espera para ser gravada; antes da vez dela, uma citação nova a liga à página do trabalho.
    mudar(l, o, (b) => [...b, texto("a5", "mais")]);
    lotes = [];
    mudar(l, t1, (b) => [...b, citacao("a6", "nova", { obra: deQueObra("b1") })]);
    await l.gravando();
    expect(lotes.map((x) => x.gravar.length)).toEqual([2]);
  });

  it("uma página de 300 blocos: cada letra custa pouco, e a gravação junta as que vieram no meio", async () => {
    const l = await abrir();
    const p = l.criarPagina(daObra("b1"))!.codigo;
    l.mudarBlocos(p, Array.from({ length: 300 }, (_, i) => citacao(`a${i}`, `trecho ${i} ${"palavra ".repeat(40)}`, { comentario: [{ texto: "comentário ".repeat(10) }] })));
    await l.gravando();
    lotes = [];
    const comeco = performance.now();
    for (let i = 0; i < 20; i++) l.mudarBlocos(p, pagina(l, p).blocos.map((b, j) => (j === 150 ? citacao("a150", `letra ${i}`) : b)));
    expect((performance.now() - comeco) / 20).toBeLessThan(50);
    await l.gravando();
    expect(lotes).toHaveLength(1);
    expect(blocos(await abrir(), p)[150]).toBe("letra 19");
  });

  it("um formato antigo diz a versão de antes na primeira gravação, e só nela", async () => {
    const l = await abrir();
    const p = l.criarPagina(daObra("b1"))!.codigo;
    await l.gravando();
    const novo = await abrir({ versaoDeHoje: VERSAO_DAS_ANOTACOES + 1 });
    lotes = [];
    novo.mudarBlocos(p, [texto("a1", "um")]);
    await novo.gravando();
    novo.mudarBlocos(p, [texto("a1", "dois")]);
    await novo.gravando();
    expect(lotes.map((x) => x.gravar[0].versaoDeAntes)).toEqual([VERSAO_DAS_ANOTACOES, undefined]);
  });

  it("a pasta que não abriu não vira uma pasta vazia, e a vez seguinte tenta de novo", async () => {
    const boa = guarda();
    let vez = 0;
    const l = criarLojaDasAnotacoes({ ...boa, ler: async () => (vez++ ? boa.ler() : Promise.reject(new Error("a pasta não está disponível"))) });
    expect(await l.carregar()).toEqual({ tipo: "indisponivel", erro: "a pasta não está disponível" });
    expect([l.atual(), l.criarPagina(daObra("b1")), l.mudarEtiquetas((e) => etiquetar(e, ["b1"], "x"))]).toEqual([null, null, false]);
    expect(await l.gravarAoSair()).toBeNull();
    expect(await l.carregar()).toEqual({ tipo: "pronta" });
    expect(l.atual()!.size).toBe(0);
  });

  it("a data das cópias é a do relógio da pessoa", async () => {
    const l = await abrir({ agora: () => new Date(2026, 11, 23, 23, 30) });
    l.criarPagina(daObra("b1"));
    await l.gravando();
    expect(lotes[0].dia).toBe("2026-12-23");
  });
});

describe("uma anotação só, que aparece em dois lugares", () => {
  for (const onde of ["o", "t1", "t2"] as const) {
    it(`corrigir ${onde === "o" ? "na obra" : `no trabalho ${onde}`} corrige nos três, também depois de fechar e abrir`, async () => {
      const l = await abrir();
      const p = await emTresLugares(l);
      lotes = [];
      mudar(l, p[onde], (b) => b.map(reescrever("corrigido")));
      await l.gravando();
      expect(lotes.map((x) => x.gravar.length)).toEqual([3]);
      for (const x of [l, await abrir()]) {
        expect([blocos(x, p.o), blocos(x, p.t1), blocos(x, p.t2)]).toEqual([["corrigido", "só na obra"], ["antes", "→ corrigido"], ["→ corrigido", "depois"]]);
        expect((pagina(x, p.t2).blocos[0] as AnotacaoQueAparece).copia).toEqual({ tipo: "citacao", trecho: [{ texto: "corrigido" }], comentario: [{ texto: "meu comentário" }], localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } });
        expect(pagina(x, p.o).blocos[0].codigo).toBe("a1");
      }
    });
  }

  it("uma citação nova na página do trabalho entra na da obra, criada se não existir, na mesma gravação", async () => {
    const l = await abrir();
    const t = l.criarPagina(doTrabalho("TCC"))!.codigo;
    await l.gravando();
    lotes = [];
    l.mudarBlocos(t, [citacao("a1", "um", { obra: deQueObra("b1") }), citacao("a2", "dois", { obra: deQueObra("b1") }), citacao("a3", "sem obra")]);
    await l.gravando();
    expect(lotes.map((x) => x.gravar.length)).toEqual([2]);
    const daObraNova = paginaDaObra(l.atual()!, "b1")!;
    expect(daObraNova.blocos.map(diz)).toEqual(["um", "dois"]);
    expect(blocos(l, t)).toEqual(["→ um", "→ dois", "sem obra"]);
    // Dizer depois de que obra era também vale; escrever de novo o que já está lá não repete.
    mudar(l, t, (b) => b.map((x) => (x.codigo === "a3" ? { ...x, obra: deQueObra("b1") } as BlocoDaAnotacao : x)));
    mudar(l, t, (b) => [...b, texto("a4", "fim")]);
    expect(blocos(l, daObraNova.codigo)).toEqual(["um", "dois", "sem obra"]);
  });

  it("se a página da obra não abriu, a citação fica só no trabalho, e nenhuma outra página nasce para a obra", async () => {
    const l = await abrir();
    const o = l.criarPagina(daObra("b1"))!.codigo;
    const t = l.criarPagina(doTrabalho("TCC"))!.codigo;
    await l.gravando();
    const arquivo = join(pasta(), arquivoDaPagina(o));
    const boa = readFileSync(arquivo, "utf8");
    writeFileSync(arquivo, boa.slice(0, -20));
    const l2 = await abrir();
    l2.mudarBlocos(t, [citacao("a1", "um", { obra: deQueObra("b1") })]);
    await l2.gravando();
    expect(blocos(l2, t)).toEqual(["um"]);
    expect(noDisco()).toHaveLength(2);
    // Quando ela abrir de novo, a próxima mudança a leva para lá.
    writeFileSync(arquivo, boa);
    const l3 = await abrir();
    mudar(l3, t, (b) => [...b, texto("a2", "mais")]);
    expect([blocos(l3, o), blocos(l3, t)]).toEqual([["um"], ["→ um", "mais"]]);
  });

  it("tirar da página do trabalho não mexe na da obra", async () => {
    const l = await abrir();
    const { o, t1, t2 } = await emTresLugares(l);
    lotes = [];
    mudar(l, t1, (b) => b.slice(0, 1));
    await l.gravando();
    expect(lotes.map((x) => x.gravar.length)).toEqual([1]);
    expect([blocos(l, o), blocos(l, t1), blocos(l, t2)]).toEqual([["o trecho", "só na obra"], ["antes"], ["→ o trecho", "depois"]]);
  });

  it("apagar na página da obra: nos trabalhos ela fica, só deles; e se liga de novo se voltar", async () => {
    const l = await abrir();
    const { o, t1, t2 } = await emTresLugares(l);
    const antes = pagina(l, o).blocos;
    mudar(l, o, (b) => b.slice(1));
    await l.gravando();
    expect([blocos(l, o), blocos(l, t1), blocos(l, t2)]).toEqual([["só na obra"], ["antes", "o trecho"], ["o trecho", "depois"]]);
    // Cada um muda a sua, e a obra não a recebe de volta.
    mudar(l, t1, (b) => b.map((x) => (x.tipo === "citacao" ? { ...x, trecho: [{ texto: "só no TCC" }] } : x)));
    expect([blocos(l, o), blocos(l, t2)]).toEqual([["só na obra"], ["o trecho", "depois"]]);
    // O Desfazer do editor devolve o bloco: liga-se quem ainda diz o mesmo.
    l.mudarBlocos(o, antes);
    expect([blocos(l, t1), blocos(l, t2)]).toEqual([["antes", "só no TCC"], ["→ o trecho", "depois"]]);
  });

  it("em que trabalhos esta anotação aparece", async () => {
    const l = await abrir();
    await emTresLugares(l);
    const naPasta = [{ arquivo: "Pasta/TCC final.apud", trabalho: { criadoEm: (doTrabalho("TCC") as { criadoEm: string }).criadoEm, nome: "TCC final" } }];
    expect(trabalhosEmQueAparece(l.atual()!, "a1", naPasta).map(({ nome, arquivo }) => ({ nome, arquivo }))).toEqual([
      { nome: "TCC final", arquivo: "Pasta/TCC final.apud" },
      { nome: "Tese de doutorado", arquivo: undefined },
    ]);
    expect(ondeAparecem(l.atual()!).get("a2")).toBeUndefined();
  });

  it("uma cópia que diz outra coisa (um arquivo trazido de outro computador) se acerta ao abrir: a página da obra manda", async () => {
    const l = await abrir();
    const { o, t1 } = await emTresLugares(l);
    const arquivo = join(pasta(), arquivoDaPagina(o));
    writeFileSync(arquivo, readFileSync(arquivo, "utf8").replace("o trecho", "o trecho de lá"));
    const l2 = await abrir();
    await l2.gravando();
    expect(blocos(l2, t1)).toEqual(["antes", "→ o trecho de lá"]);
    expect(readFileSync(join(pasta(), arquivoDaPagina(t1)), "utf8")).toContain("o trecho de lá");
  });
});

describe("apagar uma página", () => {
  it("as anotações dela continuam nos trabalhos, com a cópia; Desfazer liga de novo", async () => {
    const l = await abrir();
    const { o, t1 } = await emTresLugares(l);
    lotes = [];
    const apagada = l.apagarPagina(o)!;
    expect(l.atual()!.has(o)).toBe(false);
    expect(blocos(l, t1)).toEqual(["antes", "→ o trecho"]);
    expect(apagada.desfazer()).toBe(true);
    expect(blocos(l, o)).toEqual(["o trecho", "só na obra"]);
    await l.gravando();
    expect(lotes).toEqual([]);
    mudar(l, t1, (b) => b.map(reescrever("corrigido")));
    expect(blocos(l, o)).toEqual(["corrigido", "só na obra"]);
  });

  it("quando o aviso sai, vai para a Lixeira com o que tinha por último; mudar a cópia depois a faz só daquele trabalho", async () => {
    const l = await abrir();
    const { o, t1, t2 } = await emTresLugares(l);
    mudar(l, o, (b) => [...b, texto("a7", "a última linha")]);
    const apagada = l.apagarPagina(o)!;
    expect(await apagada.mandar()).toBeNull();
    expect(apagada.desfazer()).toBe(false);
    expect(readFileSync(join(raiz, "Lixeira", arquivoDaPagina(o)), "utf8")).toContain("a última linha");
    mudar(l, t1, (b) => b.map(reescrever("só aqui")));
    await l.gravando();
    // A página volta da Lixeira pelo Windows: o que se escreveu no trabalho não é trocado pelo dela.
    renameSync(join(raiz, "Lixeira", arquivoDaPagina(o)), join(pasta(), arquivoDaPagina(o)));
    const l2 = await abrir();
    expect([blocos(l2, t1), blocos(l2, t2)]).toEqual([["antes", "só aqui"], ["→ o trecho", "depois"]]);
  });

  it("o que não tinha conseguido ir para o disco vai antes de a página ir para a Lixeira", async () => {
    const l = await abrir();
    const { o } = await emTresLugares(l);
    falhar = () => true;
    mudar(l, o, (b) => [...b, texto("a7", "estava presa")]);
    await l.gravando();
    falhar = () => false;
    expect(await l.apagarPagina(o)!.mandar()).toBeNull();
    expect(readFileSync(join(raiz, "Lixeira", arquivoDaPagina(o)), "utf8")).toContain("estava presa");
    expect(l.erroAoGravar()).toBeNull();
  });

  it("a Lixeira que não aceita: a página volta à vista; e fechar o programa manda a que esperava", async () => {
    const l = await abrir();
    const { o, t1 } = await emTresLugares(l);
    falhar = () => true;
    expect(await l.apagarPagina(o)!.mandar()).toBe("a Lixeira não respondeu");
    expect(blocos(l, o)).toEqual(["o trecho", "só na obra"]);
    falhar = () => false;
    l.apagarPagina(t1);
    expect(await l.gravarAoSair()).toBeNull();
    expect(readdirSync(join(raiz, "Lixeira"))).toEqual([arquivoDaPagina(t1)]);
  });

  it("anotar a obra enquanto a página dela espera, e desfazer: as duas viram uma, sem perder nada", async () => {
    const l = await abrir();
    const { o, t1 } = await emTresLugares(l);
    const apagada = l.apagarPagina(o)!;
    mudar(l, t1, (b) => [...b, citacao("a8", "nova", { obra: deQueObra("b1") })]);
    apagada.desfazer();
    await l.gravando();
    const l2 = await abrir();
    expect(blocos(l2, o)).toEqual(["o trecho", "só na obra", "---", "nova"]);
    expect(blocos(l2, t1)).toEqual(["antes", "→ o trecho", "→ nova"]);
    expect(noDisco()).toHaveLength(3);
  });
});

describe("as etiquetas", () => {
  const nomes = (l: LojaDasAnotacoes, o: string) => {
    const e = l.etiquetas();
    return e?.tipo === "pronta" ? etiquetasDaObra(e.etiquetas, o).map((x) => x.nome) : null;
  };
  const codigo = (l: LojaDasAnotacoes, nome: string) => {
    const e = l.etiquetas();
    return e?.tipo === "pronta" ? e.etiquetas.lista.find((x) => x.nome === nome)!.codigo : "";
  };

  it("“Método” e “método” são a mesma; renomear muda em todas as obras, e apagar a tira de todas", async () => {
    const l = await abrir();
    l.mudarEtiquetas((e) => etiquetar(e, ["b1", "b2"], " Método "));
    l.mudarEtiquetas((e) => etiquetar(e, ["b1", "b3"], "método"));
    l.mudarEtiquetas((e) => etiquetar(e, ["b1"], "para ler"));
    expect([nomes(l, "b1"), nomes(l, "b2"), nomes(l, "b3")]).toEqual([["Método", "para ler"], ["Método"], ["Método"]]);
    l.mudarEtiquetas((e) => renomearEtiqueta(e, codigo(l, "Método"), "Metodologia"));
    await l.gravando();
    expect(nomes(await abrir(), "b2")).toEqual(["Metodologia"]);
    // Com o nome de outra, as duas viram uma.
    l.mudarEtiquetas((e) => renomearEtiqueta(e, codigo(l, "Metodologia"), "PARA LER"));
    expect([nomes(l, "b1"), nomes(l, "b2")]).toEqual([["para ler"], ["para ler"]]);
    l.mudarEtiquetas((e) => apagarEtiqueta(e, codigo(l, "para ler")));
    await l.gravando();
    const lidas = lerEtiquetas(readFileSync(join(pasta(), "Etiquetas.apudetiquetas"), "utf8"));
    expect(lidas).toMatchObject({ ok: true, valor: { lista: [], obras: {} } });
    expect([nomeDeEtiqueta("  "), nomeDeEtiqueta("x".repeat(41))]).toEqual([null, null]);
  });

  it("etiquetar 50 obras de uma vez grava uma vez só", async () => {
    const l = await abrir();
    l.mudarEtiquetas((e) => etiquetar(e, Array.from({ length: 50 }, (_, i) => `b${i}`), "para ler"));
    await l.gravando();
    expect(lotes).toHaveLength(1);
    expect(nomes(await abrir(), "b49")).toEqual(["para ler"]);
  });

  it("o arquivo estragado, ou de um programa mais novo, não impede as páginas, e ninguém grava por cima dele", async () => {
    const l = await abrir();
    await emTresLugares(l);
    l.mudarEtiquetas((e) => etiquetar(e, ["b1"], "para ler"));
    await l.gravando();
    const arquivo = join(pasta(), "Etiquetas.apudetiquetas");
    const bom = readFileSync(arquivo, "utf8");
    for (const [ruim, motivo] of [[bom.slice(0, 40), "estragado"], [bom.replace(/"versao": \d+/, '"versao": 99'), "mais-novo"]]) {
      writeFileSync(arquivo, ruim);
      const l2 = await abrir();
      expect(l2.etiquetas()).toMatchObject({ tipo: "indisponivel", motivo });
      expect(l2.atual()!.size).toBe(3);
      expect(l2.mudarEtiquetas((e) => etiquetar(e, ["b2"], "x"))).toBe(false);
      // Juntar obras mexe nas páginas e pula as etiquetas.
      const b = bibliotecaCom("Fica");
      l2.acertarComABiblioteca({ ...b, juntadas: { b1: codigoDe(b, "Fica") } });
      expect(await l2.gravarAoSair()).toBeNull();
      expect(readFileSync(arquivo, "utf8")).toBe(ruim);
    }
  });
});

describe("quando a obra muda na Biblioteca", () => {
  let b: Biblioteca;
  let biblioteca: LojaDaBiblioteca;
  let l: LojaDasAnotacoes;
  let A: string;
  let B: string;
  let parar: () => void;
  let bibliotecaFalha: boolean;
  const etiquetasDe = (o: string) => {
    const e = l.etiquetas();
    return e?.tipo === "pronta" ? etiquetasDaObra(e.etiquetas, o).map((x) => x.nome) : null;
  };
  const semTexto = async () => {
    await l.gravando();
    return Object.fromEntries([...l.atual()!.values()].map((p) => [p.dono.tipo === "obra" ? p.dono.obra.nome.titulo : p.dono.tipo === "trabalho" ? p.dono.nome : "?", p.blocos.map(diz)]));
  };

  const ligar = async () => {
    const texto = join(raiz, "Biblioteca");
    if (!existsSync(texto)) writeFileSync(texto, escreverBiblioteca(b));
    const guardaDela: GuardaDaBiblioteca = {
      ler: async () => readFileSync(texto, "utf8"),
      salvar: async (t) => {
        if (bibliotecaFalha) throw new Error("a biblioteca está presa");
        writeFileSync(texto, t);
      },
      guardarEstragada: async () => (renameSync(texto, `${texto} (estragada)`), "estragada"),
    };
    biblioteca = criarLojaDaBiblioteca(guardaDela);
    l = criarLojaDasAnotacoes(guarda(), {
      depoisDaBiblioteca: async () => {
        await biblioteca.gravando();
        return biblioteca.erroAoGravar();
      },
    });
    parar = ligarAsAnotacoes(l, biblioteca);
    await Promise.all([l.carregar(), biblioteca.carregar()]);
    await Promise.resolve();
  };
  const mudarB = (f: (b: Biblioteca) => Biblioteca) => void biblioteca.mudar((x) => ({ biblioteca: f(x), valor: null }));
  const juntar = () => mudarB((x) => juntarNaBiblioteca(x, A, B, "2026-12-23T00:00:00.000Z"));

  /** A e B anotadas e etiquetadas, com uma anotação de A no TCC. */
  const anotarAsDuas = async () => {
    const pa = l.criarPagina(daObra(A, "A"))!.codigo;
    l.mudarBlocos(pa, [citacao("a1", "de A"), texto("a2", "mais de A")]);
    const pb = l.criarPagina(daObra(B, "B"))!.codigo;
    l.mudarBlocos(pb, [citacao("a3", "de B", { original: "Fulano", referenciaOriginal: A })]);
    const t = l.criarPagina(doTrabalho("TCC"))!.codigo;
    l.mudarBlocos(t, [blocoQueAparece(l.atual()!, "a1")!]);
    l.mudarEtiquetas((e) => etiquetar(etiquetar(etiquetar(e, [A, B], "comum"), [A], "só A"), [B], "só B"));
    await l.gravando();
    return { pa, pb, t };
  };

  beforeEach(async () => {
    bibliotecaFalha = false;
    b = bibliotecaCom("A", "B");
    [A, B] = [codigoDe(b, "A"), codigoDe(b, "B")];
    await ligar();
  });
  afterEach(() => parar());

  it("juntadas: as anotações vão para o fim, depois de uma divisória, com os mesmos códigos; as etiquetas se somam", async () => {
    const { pa, pb, t } = await anotarAsDuas();
    lotes = [];
    juntar();
    expect(await semTexto()).toEqual({ B: ["de B", "---", "de A", "mais de A"], TCC: ["→ de A"] });
    expect(pagina(l, pb).blocos.map((x) => x.codigo).filter((c) => /^a\d$/.test(c))).toEqual(["a3", "a1", "a2"]);
    expect(etiquetasDe(B)).toEqual(["comum", "só A", "só B"]);
    expect(etiquetasDe(A)).toEqual([]);
    // Tudo num lote só; a página de antes sai por ele (e por isso ganha a cópia, nos testes do Rust).
    expect(lotes.map((x) => [x.gravar.length, x.tirar])).toEqual([[3, [arquivoDaPagina(pa)]]]);
    // Continua aparecendo no trabalho, agora como sendo da que ficou; a obra original também.
    expect((pagina(l, t).blocos[0] as AnotacaoQueAparece).obra.codigo).toBe(B);
    expect(pagina(l, pb).blocos[0]).toMatchObject({ referenciaOriginal: B });
    mudar(l, t, (x) => x.map(reescrever("corrigido")));
    expect(blocos(l, pb)[2]).toBe("corrigido");
  });

  it("o Desfazer da Biblioteca desfaz as duas coisas, sem perder o que se escreveu depois", async () => {
    await anotarAsDuas();
    const antes = biblioteca.atual()!;
    juntar();
    const pb = paginaDaObra(l.atual()!, B)!.codigo;
    mudar(l, pb, (x) => [...x.map(reescrever("de A, corrigido")), texto("a9", "escrito depois")]);
    mudarB(() => antes);
    expect(await semTexto()).toEqual({ A: ["de A, corrigido", "mais de A"], B: ["de B", "escrito depois"], TCC: ["→ de A, corrigido"] });
    expect(paginaDaObra(l.atual()!, B)!.blocos[0]).toMatchObject({ referenciaOriginal: A });
    expect([etiquetasDe(A), etiquetasDe(B)]).toEqual([["comum", "só A"], ["comum", "só B"]]);
    expect((await abrir()).atual()).toEqual(l.atual());
  });

  it("juntadas, só a que saiu tinha página: ela passa a ser da que ficou, e o Desfazer a devolve", async () => {
    const p = l.criarPagina(daObra(A, "A"))!.codigo;
    l.mudarBlocos(p, [texto("a1", "de A")]);
    const antes = biblioteca.atual()!;
    juntar();
    expect(await semTexto()).toEqual({ B: ["de A"] });
    mudarB(() => antes);
    expect(await semTexto()).toEqual({ A: ["de A"] });
    expect(paginaDaObra(l.atual()!, A)!.codigo).toBe(p);
  });

  it("juntadas com o programa sem as anotações abertas: acerta na abertura seguinte", async () => {
    await anotarAsDuas();
    parar();
    juntar();
    await biblioteca.gravando();
    await ligar();
    expect(await semTexto()).toEqual({ B: ["de B", "---", "de A", "mais de A"], TCC: ["→ de A"] });
  });

  it("a página da que ficou não abre: a outra espera, sem se misturar, e se juntam quando ela abrir", async () => {
    const { pa, pb } = await anotarAsDuas();
    const arquivo = join(pasta(), arquivoDaPagina(pb));
    const boa = readFileSync(arquivo, "utf8");
    writeFileSync(arquivo, boa.slice(0, -30));
    parar();
    await ligar();
    juntar();
    await l.gravando();
    expect(blocos(l, pa)).toEqual(["de A", "mais de A"]);
    writeFileSync(arquivo, boa);
    parar();
    await ligar();
    expect((await semTexto()).B).toEqual(["de B", "---", "de A", "mais de A"]);
  });

  it("a gravação espera a da Biblioteca: se ela não foi para o disco, as anotações não vão na frente", async () => {
    await anotarAsDuas();
    bibliotecaFalha = true;
    juntar();
    await l.gravando();
    expect(l.erroAoGravar()).toBe("a biblioteca está presa");
    expect((await abrir()).atual()!.size).toBe(3);
    bibliotecaFalha = false;
    expect(await biblioteca.gravarAoSair()).toBeNull();
    expect(await l.gravarAoSair()).toBeNull();
    expect((await abrir()).atual()!.size).toBe(2);
  });

  it("o que muda enquanto se espera a Biblioteca vai junto, e não depois", async () => {
    let soltar = () => {};
    const espera = new Promise<null>((r) => (soltar = () => r(null)));
    const l2 = await abrir({ depoisDaBiblioteca: () => espera });
    const p = l2.criarPagina(daObra(A, "nome de antes"))!.codigo;
    const t = l2.criarPagina(doTrabalho("TCC"))!.codigo;
    await l2.gravando();
    lotes = [];
    l2.acertarComABiblioteca(b);
    await Promise.resolve();
    mudar(l2, t, () => [citacao("a1", "nova", { obra: deQueObra(A) })]);
    soltar();
    await l2.gravando();
    expect(lotes.map((x) => x.gravar.map((g) => g.arquivo).sort())).toEqual([[p, t].map(arquivoDaPagina).sort()]);
  });

  it("apagada: a página continua, com o nome; as etiquetas saem, e voltam com o Desfazer", async () => {
    await anotarAsDuas();
    const antes = biblioteca.atual()!;
    mudarB((x) => apagarDaBiblioteca(x, A));
    expect((await semTexto()).A).toEqual(["de A", "mais de A"]);
    expect([etiquetasDe(A), etiquetasDe(B)]).toEqual([[], ["comum", "só B"]]);
    mudarB(() => antes);
    expect(etiquetasDe(A)).toEqual(["comum", "só A"]);
    await l.gravando();
    expect((await abrir()).etiquetas()).toEqual(l.etiquetas());
  });

  it("corrigida: o nome guardado acompanha, na página e nas citações; o de uma obra que saiu fica", async () => {
    const { pa, t } = await anotarAsDuas();
    const quando = pagina(l, pa).mudadaEm;
    mudarB((x) => mudarNaBiblioteca(x, A, { ...obra("A corrigida", "Souza"), id: A }, "2026-12-23T00:00:00.000Z"));
    expect(pagina(l, pa)).toMatchObject({ mudadaEm: quando, dono: { obra: { nome: { autores: "Souza", ano: "2019", titulo: "A corrigida" } } } });
    expect((pagina(l, t).blocos[0] as AnotacaoQueAparece).obra.nome.titulo).toBe("A corrigida");
    mudarB((x) => apagarDaBiblioteca(x, A));
    expect(pagina(l, pa)).toMatchObject({ dono: { obra: { nome: { titulo: "A corrigida" } } } });
  });

  it("refeita: o que ela ainda tem continua ligado pelo código; o que não tem fica guardado, à espera", async () => {
    const { pa } = await anotarAsDuas();
    parar();
    writeFileSync(join(raiz, "Biblioteca"), "estragada");
    await ligar();
    expect((await semTexto()).A).toEqual(["de A", "mais de A"]);
    const ligada = { ...obra("B"), id: "x", biblioteca: { codigo: B, revisao: 1, dados: "" } } as Referencia;
    await biblioteca.refazer([{ criadoEm: "x", referencias: [ligada] }]);
    await l.gravando();
    expect(obraDaBiblioteca(biblioteca.atual()!, B)).toBeDefined();
    expect(obraDaBiblioteca(biblioteca.atual()!, A)).toBeUndefined();
    expect(paginaDaObra(l.atual()!, B)).toBeDefined();
    expect(pagina(l, pa).dono).toMatchObject({ obra: { codigo: A } });
    expect([etiquetasDe(A), etiquetasDe(B)]).toEqual([["comum", "só A"], ["comum", "só B"]]);
  });

  it("anotar uma obra que está só no trabalho: ela entra na Biblioteca com a página, e uma volta desfaz as duas coisas", async () => {
    mudarB((x) => apagarDaBiblioteca(x, A));
    const antes = biblioteca.atual();
    const so = { ...obra("A"), id: "r1", biblioteca: { codigo: A, revisao: 1, dados: "x", soNesteTrabalho: true } } as Referencia;
    const feito = porNaBibliotecaComPagina(biblioteca, l, so)!;
    expect(feito.obra.biblioteca).toMatchObject({ codigo: A });
    expect(feito.obra.biblioteca!.soNesteTrabalho).toBeUndefined();
    expect(paginaDaObra(l.atual()!, A)!.codigo).toBe(feito.pagina.codigo);
    feito.voltar();
    expect(biblioteca.atual()).toEqual(antes);
    expect(l.atual()!.size).toBe(0);
    await l.gravando();
    expect(noDisco()).toEqual([]);
    // Com a página de antes (a obra tinha sido apagada da Biblioteca), é ela que vale, e a volta não a tira.
    const p = l.criarPagina(daObra(A, "A"))!.codigo;
    const denovo = porNaBibliotecaComPagina(biblioteca, l, so)!;
    expect(denovo.pagina.codigo).toBe(p);
    denovo.voltar();
    expect(l.atual()!.has(p)).toBe(true);
  });

  it("as obras de um trabalho que têm página, e os trabalhos de uma obra (citadas ou não)", async () => {
    const { pa, pb } = await anotarAsDuas();
    const ref = (id: string, codigo: string) => ({ ...obra(id), id, biblioteca: { codigo, revisao: 1, dados: "" } }) as Referencia;
    const trabalho = { arquivo: "TCC.apud", nome: "TCC", criadoEm: "x", referencias: [ref("r1", B), ref("r2", "não existe"), ref("r3", A)] };
    expect(paginasDasObrasDoTrabalho(l.atual()!, biblioteca.atual()!, trabalho).map((p) => p.codigo)).toEqual([pb, pa]);
    expect(trabalhosDaObra(biblioteca.atual()!, A, [trabalho])).toEqual([{ arquivo: "TCC.apud", nome: "TCC" }]);
    juntar();
    expect(paginasDasObrasDoTrabalho(l.atual()!, biblioteca.atual()!, trabalho).map((p) => p.codigo)).toEqual([pb]);
    expect(trabalhosDaObra(biblioteca.atual()!, A, [trabalho])).toHaveLength(1);
  });
});

describe("quando o trabalho muda", () => {
  const naLista = (arquivo: string, criadoEm: string, nome = arquivo) => ({ arquivo, trabalho: { criadoEm, nome } });
  const dono = { tipo: "trabalho", criadoEm: "dia 1", arquivo: "TCC.apud", nome: "TCC" } as DonoDaPagina;
  const acha = (...t: Parameters<typeof trabalhoDaPagina>[1]) => trabalhoDaPagina(dono, t)?.arquivo;

  it("renomeado ou movido no Windows: acha pela data; com dois da mesma data, pelo arquivo; na dúvida, nenhum", () => {
    expect(acha(naLista("TCC.apud", "dia 1"))).toBe("TCC.apud");
    expect(acha(naLista("Pasta/Outro nome.apud", "dia 1"), naLista("X.apud", "dia 2"))).toBe("Pasta/Outro nome.apud");
    expect(acha(naLista("TCC - Cópia.apud", "dia 1"), naLista("TCC.apud", "dia 1"))).toBe("TCC.apud");
    expect(acha(naLista("TCC - Cópia.apud", "dia 1"), naLista("Pasta/TCC.apud", "dia 1"))).toBeUndefined();
    // O arquivo é o dele, mas é outro trabalho; e o do lugar dele não abriu, com uma cópia por perto.
    expect(acha(naLista("TCC.apud", "dia 2"))).toBeUndefined();
    expect(acha({ arquivo: "TCC.apud" }, naLista("TCC - Cópia.apud", "dia 1"))).toBeUndefined();
    expect(acha()).toBeUndefined();
  });

  it("um arquivo muito antigo, sem a data, só se acha pelo lugar", () => {
    const semData = { ...dono, criadoEm: "" } as DonoDaPagina;
    expect(trabalhoDaPagina(semData, [naLista("TCC.apud", "")])?.arquivo).toBe("TCC.apud");
    expect(trabalhoDaPagina(semData, [naLista("Outro.apud", "")])).toBeUndefined();
  });

  it("duplicado, a página fica só com o original; na Lixeira, continua; e se liga de novo quando ele volta", async () => {
    const l = await abrir();
    const p = l.criarPagina(dono)!.codigo;
    const comACopia = [naLista("TCC.apud", "dia 1"), naLista("(cópia) TCC.apud", "dia 9")];
    expect(paginaDoTrabalho(l.atual()!, "TCC.apud", comACopia)!.codigo).toBe(p);
    expect(paginaDoTrabalho(l.atual()!, "(cópia) TCC.apud", comACopia)).toBeUndefined();
    l.acertarComOsTrabalhos([]);
    expect(pagina(l, p).dono).toEqual(dono);
    expect(paginaDoTrabalho(l.atual()!, "TCC.apud", comACopia)!.codigo).toBe(p);
  });

  it("a pasta que muda de nome leva as páginas dos trabalhos dela, e só as dela; o nome guardado acompanha", async () => {
    const l = await abrir();
    const [a, b, c] = ["Mestrado/TCC.apud", "Mestrado 2/TCC.apud", "TCC.apud"].map((arquivo, i) => l.criarPagina(doTrabalho("TCC", `dia ${i}`, arquivo))!.codigo);
    await l.levarAPasta("Mestrado", "Doutorado");
    const arquivos = () => [a, b, c].map((p) => (pagina(l, p).dono as { arquivo: string }).arquivo);
    expect(arquivos()).toEqual(["Doutorado/TCC.apud", "Mestrado 2/TCC.apud", "TCC.apud"]);
    await l.levarAPasta("Doutorado", "Mestrado");
    expect(arquivos()[0]).toBe("Mestrado/TCC.apud");
    l.acertarComOsTrabalhos([{ arquivo: "TCC.apud", criadoEm: "dia 2", nome: "TCC final" }, { arquivo: "Mestrado/TCC.apud", criadoEm: "outro", nome: "Outro" }]);
    expect([a, c].map((p) => (pagina(l, p).dono as { nome: string }).nome)).toEqual(["TCC", "TCC final"]);
  });

  it("o arquivo sozinho nunca liga: a página de outro trabalho, com o mesmo lugar guardado, fica onde está", async () => {
    const l = await abrir();
    const p = l.criarPagina(dono)!.codigo;
    await l.levarOsTrabalhos([{ de: "TCC.apud", para: "Tese.apud", criadoEm: "dia 2" }]);
    expect(pagina(l, p).dono).toEqual(dono);
  });

  it("a página apagada que ainda espera a Lixeira também acompanha", async () => {
    const l = await abrir();
    const p = l.criarPagina(dono)!.codigo;
    const apagada = l.apagarPagina(p)!;
    await l.levarOsTrabalhos([{ de: "TCC.apud", para: "Tese.apud", criadoEm: "dia 1" }]);
    apagada.desfazer();
    expect(pagina(l, p).dono).toMatchObject({ arquivo: "Tese.apud" });
    await l.gravando();
    expect(pagina(await abrir(), p).dono).toMatchObject({ arquivo: "Tese.apud" });
  });
});

describe("fechar e atualizar esperam as anotações", () => {
  const nada = { mandarTudo: async () => [] };
  const semBiblioteca = { gravarAoSair: async () => null } as unknown as LojaDaBiblioteca;

  it("grava o que falta; se não der, avisa, e fechar de novo sai", async () => {
    const l = await abrir();
    falhar = () => true;
    l.criarPagina(daObra("b1"));
    const avisos: string[] = [];
    const parar = registrarAvisoAoSair((m) => avisos.push(m));
    expect(await gravarAntesDeAtualizar(semBiblioteca, nada, l)).toContain("está preso");
    expect(await podeFechar(semBiblioteca, nada, l)).toBe(false);
    expect(avisos[0]).toMatch(/^Não consegui gravar as anotações: .* está preso\. Para sair mesmo assim, perdendo as últimas anotações, feche a janela de novo\.$/);
    falhar = () => false;
    expect(await gravarAntesDeAtualizar(semBiblioteca, nada, l)).toBeNull();
    expect(noDisco()).toHaveLength(1);
    expect(await podeFechar(semBiblioteca, nada, l)).toBe(true);
    parar();
  });

  it("o aviso junta o que não foi gravado, sem repetir o motivo da Biblioteca", () => {
    expect(avisoAoFechar(null, "a biblioteca está presa", "a biblioteca está presa")).toBe(avisoAoFechar(null, "a biblioteca está presa"));
    expect(avisoAoFechar("disco cheio", null, "não consegui gravar as anotações")).toBe(
      "Não consegui salvar antes de fechar: disco cheio. Não consegui gravar as anotações. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo.",
    );
  });
});

describe("as anotações nunca saem com o trabalho", () => {
  /** Tudo o que um módulo usa, por dentro também (só o código: os tipos não vão no programa). */
  const usados = (comeco: string) => {
    const vistos = new Set<string>();
    const fila = [resolve(comeco)];
    for (let m; (m = fila.pop()); ) {
      if (vistos.has(m)) continue;
      vistos.add(m);
      for (const [, de] of readFileSync(m, "utf8").matchAll(/^(?:import|export)\s(?!type\s)[^;]*?from\s+"(\.[^"]+)";/gm)) {
        const base = resolve(dirname(m), de);
        const achado = [`${base}.ts`, `${base}.tsx`, join(base, "index.ts"), base].find((x) => /\.tsx?$/.test(x) && existsSync(x));
        if (achado) fila.push(achado);
      }
    }
    return [...vistos].filter((x) => x.includes(join("src", "anotacoes")));
  };

  it("quem escreve o .apud, o PDF, o Word, o Markdown e a exportação de obras não alcança as anotações", () => {
    const daPasta = (d: string) => readdirSync(d, { recursive: true, encoding: "utf8" }).filter((a) => /\.tsx?$/.test(a) && !/\.test\.tsx?$/.test(a)).map((a) => join(d, a));
    const escrevem = ["src/arquivos/formato.ts", ...["conversor", "word", "markdown", "pdf", "exportar", "trazer"].flatMap((d) => daPasta(`src/${d}`))];
    expect(escrevem.length).toBeGreaterThan(50);
    for (const m of escrevem) expect(usados(m), m).toEqual([]);
    // A conta vê mesmo o que é usado por dentro.
    expect(usados("src/telas/trabalhos/renomear.ts").length).toBeGreaterThan(3);
  });
});

it("as telas ouvem cada mudança, e param de ouvir", async () => {
  const l = await abrir();
  const ouviu = vi.fn();
  const parar = l.ouvir(ouviu);
  const p = l.criarPagina(daObra("b1"))!.codigo;
  l.mudarBlocos(p, [texto("a1", "um")]);
  l.mudarBlocos(p, pagina(l, p).blocos);
  l.mudarEtiquetas((e) => etiquetar(e, ["b1"], "x"));
  expect(ouviu).toHaveBeenCalledTimes(3);
  parar();
  l.mudarEtiquetas((e) => etiquetar(e, ["b1"], "y"));
  expect(ouviu).toHaveBeenCalledTimes(3);
});

describe("escrever não grava a cada tecla (R15c)", () => {
  it("espera a pausa, mas nunca mais de dois segundos, e fechar não perde a última letra", async () => {
    const loja = await abrir({ pausa: 400 });
    const p = loja.criarPagina(daObra("o1"))!.codigo;
    await loja.gravando();
    const antes = lotes.length;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      for (let i = 1; i <= 5; i++) loja.mudarBlocos(p, [texto("a1", "x".repeat(i))]);
      expect(lotes.length).toBe(antes);
      vi.advanceTimersByTime(400);
      vi.useRealTimers();
      await loja.gravando();
      expect(lotes.length).toBe(antes + 1);

      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
      for (let i = 1; i <= 8; i++) {
        loja.mudarBlocos(p, [texto("a1", "y".repeat(i))]);
        vi.advanceTimersByTime(300);
      }
      vi.useRealTimers();
      await new Promise((r) => setTimeout(r, 20));
      expect(lotes.length).toBeGreaterThan(antes + 1);
    } finally {
      vi.useRealTimers();
    }
    loja.mudarBlocos(p, [texto("a1", "a última frase")]);
    expect(await loja.gravarAoSair()).toBeNull();
    expect((await abrir()).atual()!.get(p)!.blocos.map(diz)).toEqual(loja.atual()!.get(p)!.blocos.map(diz));
  });
});
