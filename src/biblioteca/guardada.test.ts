import { describe, expect, it } from "vitest";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import type { GuardaDaBiblioteca } from "../arquivos/armazenamento";
import type { Referencia } from "../documento/modelo";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "./arquivo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, trazerOsTrabalhos } from "./biblioteca";
import { criarLojaDaBiblioteca, gravarDoTrabalho, ligarOTrabalhoAoAbrir, ligarOTrabalhoNovo, trazerOsTrabalhosUmaVez } from "./guardada";
import { readFileSync } from "node:fs";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const AGORA = "2026-12-02T12:00:00.000Z";

/** Um arquivo na memória, que conta as gravações e pode falhar. */
function guardaDeTeste(inicial: string | null = null) {
  const g = { texto: inicial, gravacoes: 0, falhar: false, copias: [] as string[], falharACopia: false };
  const guarda: GuardaDaBiblioteca = {
    ler: async () => g.texto,
    salvar: async (conteudo) => {
      if (g.falhar) throw new Error("o disco está cheio");
      g.texto = conteudo;
      g.gravacoes++;
    },
    guardarEstragada: async () => {
      if (g.falharACopia) throw new Error("não consegui guardar a cópia");
      if (g.texto === null) throw new Error("não há biblioteca para guardar");
      g.copias.push(g.texto);
      return `Biblioteca (estragada${g.copias.length > 1 ? ` ${g.copias.length}` : ""}).apudbiblioteca`;
    },
  };
  return { g, guarda };
}

describe("o arquivo da biblioteca", () => {
  it("vai e volta igual", () => {
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [{ criadoEm: AGORA, referencias: [silva] }], AGORA);
    const texto = escreverBiblioteca(b);
    expect(JSON.parse(texto)).toMatchObject({ formato: "apud-biblioteca", versao: VERSAO_DA_BIBLIOTECA, trabalhosLidos: true });
    expect(lerBiblioteca(texto)).toEqual({ ok: true, biblioteca: b });
    expect(lerBiblioteca(escreverBiblioteca(BIBLIOTECA_VAZIA))).toEqual({ ok: true, biblioteca: BIBLIOTECA_VAZIA });
  });

  it("recusa, com o motivo, o arquivo estragado, de um Apud mais novo ou com uma obra estragada", () => {
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [{ criadoEm: AGORA, referencias: [silva] }], AGORA);
    const json = JSON.parse(escreverBiblioteca(b));
    const com = (mudar: (j: typeof json) => void) => {
      const j = structuredClone(json);
      mudar(j);
      return lerBiblioteca(JSON.stringify(j));
    };
    expect(lerBiblioteca("{ pela metade")).toMatchObject({ ok: false, erro: expect.stringContaining("não é válido") });
    expect(com((j) => (j.formato = "apud"))).toMatchObject({ ok: false, erro: expect.stringContaining("não é uma biblioteca") });
    expect(com((j) => (j.versao = VERSAO_DA_BIBLIOTECA + 1))).toMatchObject({ ok: false, erro: expect.stringContaining("mais nova") });
    expect(com((j) => (j.obras[0].obra.titulo = 3))).toMatchObject({ ok: false, erro: "a obra 1 da biblioteca está estragada" });
    expect(com((j) => (j.obras[0].obra.id = "outro"))).toMatchObject({ ok: false, erro: "a obra 1 da biblioteca está estragada" });
    expect(com((j) => (j.obras[0].revisao = 0))).toMatchObject({ ok: false });
    expect(com((j) => (j.obras[0].origens[0].dados = ""))).toMatchObject({ ok: false });
    expect(com((j) => j.obras.push(j.obras[0]))).toMatchObject({ ok: false, erro: expect.stringContaining("mesmo código") });
  });
});

describe("a ligação no arquivo .apud (versão 29)", () => {
  const trabalho = (): Trabalho => {
    const r = lerArquivo(readFileSync(new URL("../../testes/artigos/univali-abnt/aqui-na-rua-nao-abnt.apud", import.meta.url), "utf8"));
    if (!r.ok) throw new Error(r.erro);
    return r.trabalho;
  };

  it("vai e volta com o arquivo, e uma ligação estragada estraga a obra", () => {
    const t = trabalho();
    const [primeira, ...resto] = t.documento.referencias;
    const ligado = { ...t, documento: { ...t.documento, referencias: [{ ...primeira, biblioteca: { codigo: "bxyz", revisao: 2 } }, ...resto] } };
    const texto = escreverArquivo(ligado);
    expect(JSON.parse(texto).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(VERSAO_DO_ARQUIVO).toBe(49);
    const lido = lerArquivo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.referencias[0].biblioteca).toEqual({ codigo: "bxyz", revisao: 2 });
    for (const ruim of [{ codigo: "", revisao: 1 }, { codigo: "b1", revisao: 0 }, { codigo: "b1" }, "b1"]) {
      const j = JSON.parse(texto);
      j.documento.referencias[0].biblioteca = ruim;
      expect(lerArquivo(JSON.stringify(j))).toEqual({ ok: false, erro: "a referência 1 da lista está estragada" });
    }
  });

  it("um Apud que só conhece a 28 recusaria o arquivo, em vez de jogar fora as ligações", () => {
    const j = JSON.parse(escreverArquivo(trabalho()));
    j.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(j))).toMatchObject({ ok: false, erro: expect.stringContaining("versão mais nova") });
  });
});

describe("a biblioteca na memória e no arquivo", () => {
  it("sem o arquivo, começa vazia; cada mudança vale na hora e é gravada, sempre a mais recente", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    expect(loja.atual()).toBeNull();
    expect(loja.mudar((b) => ({ biblioteca: b, valor: 1 }))).toBeNull(); // antes de carregar, nada
    expect(await loja.carregar()).toEqual({ tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA });
    const ouvidas: number[] = [];
    loja.ouvir((b) => ouvidas.push(b.obras.length));
    const obra = gravarDoTrabalho(loja, silva, AGORA, [], AGORA);
    expect(obra.biblioteca?.revisao).toBe(1);
    gravarDoTrabalho(loja, { ...obra, editora: "Vozes" }, AGORA, [], AGORA);
    expect(loja.atual()!.obras[0].revisao).toBe(2);
    await loja.gravando();
    expect(g.gravacoes).toBeLessThanOrEqual(2);
    const lido = lerBiblioteca(g.texto!);
    expect(lido.ok && lido.biblioteca.obras[0].obra.editora).toBe("Vozes");
    expect(ouvidas).toEqual([1, 1]);
    // Mudar sem mudar nada não grava.
    const antes = g.gravacoes;
    loja.mudar((b) => ({ biblioteca: b, valor: 0 }));
    await loja.gravando();
    expect(g.gravacoes).toBe(antes);
  });

  it("um arquivo estragado ou de um Apud mais novo deixa a biblioteca indisponível, e ela nunca grava por cima", async () => {
    for (const texto of ["{ pela metade", JSON.stringify({ formato: "apud-biblioteca", versao: 99, obras: [] })]) {
      const { g, guarda } = guardaDeTeste(texto);
      const loja = criarLojaDaBiblioteca(guarda);
      expect((await loja.carregar()).tipo).toBe("indisponivel");
      // O trabalho grava a obra como veio, e abre como está.
      expect(gravarDoTrabalho(loja, silva, AGORA, [], AGORA)).toBe(silva);
      const t = { criadoEm: AGORA, documento: { referencias: [silva] } } as unknown as Trabalho;
      expect(await ligarOTrabalhoAoAbrir(loja, t, AGORA)).toEqual({ trabalho: t, mudaram: [] });
      await trazerOsTrabalhosUmaVez(loja, [{ criadoEm: AGORA, referencias: [silva] }], AGORA);
      await loja.gravando();
      expect(g.gravacoes).toBe(0);
      expect(g.texto).toBe(texto);
    }
  });

  it("uma gravação que falha fica na memória e é tentada de novo na próxima mudança", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    g.falhar = true;
    const obra = gravarDoTrabalho(loja, silva, AGORA, [], AGORA);
    await loja.gravando();
    expect(loja.erroAoGravar()).toBe("o disco está cheio");
    g.falhar = false;
    gravarDoTrabalho(loja, { ...obra, editora: "Vozes" }, AGORA, [], AGORA);
    await loja.gravando();
    expect(loja.erroAoGravar()).toBeNull();
    expect(JSON.parse(g.texto!).obras).toHaveLength(1);
  });

  it("os trabalhos que já existem entram uma vez só; abrir liga as obras sem mudar o arquivo do trabalho", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    const t = { nome: "Relato", criadoEm: "2026-11-20T18:40:00.000Z", documento: { referencias: [silva] } } as unknown as Trabalho;
    // O Painel passa o resumo de cada trabalho da lista (R0c-12): a data de criação e as obras.
    const resumo = { criadoEm: t.criadoEm, referencias: t.documento.referencias };
    await trazerOsTrabalhosUmaVez(loja, [resumo], AGORA);
    await trazerOsTrabalhosUmaVez(loja, [resumo, { criadoEm: "outro", referencias: [{ ...silva, titulo: "Outro" }] }], AGORA);
    expect(loja.atual()!.obras).toHaveLength(1);
    expect(loja.atual()!.trabalhosLidos).toBe(true);
    const aberto = await ligarOTrabalhoAoAbrir(loja, t, AGORA);
    expect(aberto.trabalho.documento.referencias[0].biblioteca?.codigo).toBe(loja.atual()!.obras[0].codigo);
    expect(t.documento.referencias[0].biblioteca).toBeUndefined();
    await loja.gravando();
    expect(JSON.parse(g.texto!).trabalhosLidos).toBe(true);
    // Uma biblioteca que outro trabalho mudou: a pergunta vem na abertura.
    const mudada = gravarNaBiblioteca(loja.atual()!, { ...aberto.trabalho.documento.referencias[0], id: "r1", editora: "Vozes" }, { trabalho: "B", doTrabalho: [], agora: AGORA });
    loja.mudar(() => ({ biblioteca: mudada.biblioteca, valor: 0 }));
    expect((await ligarOTrabalhoAoAbrir(loja, aberto.trabalho, AGORA)).mudaram).toHaveLength(1);
  });

  it("a tela é avisada quando a gravação falha e quando volta a dar certo, e não a cada gravação que dá certo", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    const avisos: Array<string | null> = [];
    loja.ouvir(() => avisos.push(loja.erroAoGravar()));
    g.falhar = true;
    const obra = gravarDoTrabalho(loja, silva, AGORA, [], AGORA);
    await loja.gravando();
    g.falhar = false;
    gravarDoTrabalho(loja, { ...obra, editora: "Vozes" }, AGORA, [], AGORA);
    await loja.gravando();
    gravarDoTrabalho(loja, { ...obra, editora: "Outra" }, AGORA, [], AGORA);
    await loja.gravando();
    // Cada mudança avisa (com o estado de gravação que havia na hora); a falha e a volta ao normal avisam de novo.
    expect(avisos).toEqual([null, "o disco está cheio", "o disco está cheio", null, null]);
  });
});

describe("refazer a biblioteca a partir dos trabalhos (5e-2)", () => {
  const trabalho = { nome: "Relato", criadoEm: "2026-11-20T18:40:00.000Z", documento: { referencias: [silva] } } as unknown as Trabalho;

  it("guarda o arquivo estragado com outro nome, começa uma biblioteca nova com as obras dos trabalhos e a grava", async () => {
    const { g, guarda } = guardaDeTeste("{ pela metade");
    const loja = criarLojaDaBiblioteca(guarda);
    expect((await loja.carregar()).tipo).toBe("indisponivel");
    expect(loja.estado()).toMatchObject({ tipo: "indisponivel", erro: expect.stringContaining("não é válido") });
    let avisos = 0;
    loja.ouvir(() => avisos++);
    const { copia } = await loja.refazer([{ criadoEm: trabalho.criadoEm, referencias: trabalho.documento.referencias }], AGORA);
    expect(copia).toBe("Biblioteca (estragada).apudbiblioteca");
    expect(g.copias).toEqual(["{ pela metade"]);
    expect(loja.estado()?.tipo).toBe("pronta");
    expect(loja.atual()!.obras).toHaveLength(1);
    expect(loja.atual()!.trabalhosLidos).toBe(true);
    await loja.gravando();
    expect(lerBiblioteca(g.texto!)).toMatchObject({ ok: true });
    expect(avisos).toBeGreaterThan(0);
    // O trabalho abre ligado à biblioteca nova.
    const aberto = await ligarOTrabalhoAoAbrir(loja, trabalho, AGORA);
    expect(aberto.trabalho.documento.referencias[0].biblioteca?.codigo).toBe(loja.atual()!.obras[0].codigo);
  });

  it("as ligações que os trabalhos já têm valem: a obra volta com o mesmo código", async () => {
    const { guarda } = guardaDeTeste(JSON.stringify({ formato: "apud-biblioteca", versao: 99, obras: [] }));
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    const ligada = { ...silva, biblioteca: { codigo: "bfixo0000001", revisao: 3 } };
    await loja.refazer([{ criadoEm: trabalho.criadoEm, referencias: [ligada] }], AGORA);
    expect(loja.atual()!.obras[0]).toMatchObject({ codigo: "bfixo0000001", revisao: 3 });
  });

  it("se a cópia não puder ser guardada, nada muda; e uma biblioteca em ordem não se refaz", async () => {
    const { g, guarda } = guardaDeTeste("{ pela metade");
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    g.falharACopia = true;
    await expect(loja.refazer([], AGORA)).rejects.toThrow("não consegui guardar a cópia");
    expect(loja.estado()?.tipo).toBe("indisponivel");
    await loja.gravando();
    expect(g.gravacoes).toBe(0);
    expect(g.texto).toBe("{ pela metade");
    const { guarda: boa } = guardaDeTeste();
    const lojaBoa = criarLojaDaBiblioteca(boa);
    await lojaBoa.carregar();
    await expect(lojaBoa.refazer([], AGORA)).rejects.toThrow("em ordem");
  });
});

describe("o trabalho novo aberto de um arquivo com citações ligadas (16b, 16c)", () => {
  it("as obras das citações entram na biblioteca e o trabalho fica com elas ligadas; com a biblioteca fechada, fica como veio", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    const t = { criadoEm: AGORA, documento: { referencias: [silva] } } as unknown as Trabalho;
    const ligado = await ligarOTrabalhoNovo(loja, t, AGORA);
    await loja.gravando();
    expect(loja.atual()!.obras).toHaveLength(1);
    expect(ligado.documento.referencias[0]).toMatchObject({ id: "silva2019", biblioteca: { codigo: loja.atual()!.obras[0].codigo } });
    expect(JSON.parse(g.texto!).obras).toHaveLength(1);
    // De novo (outro trabalho com a mesma obra): a obra não se repete na biblioteca.
    await ligarOTrabalhoNovo(loja, t, AGORA);
    expect(loja.atual()!.obras).toHaveLength(1);

    const fechada = criarLojaDaBiblioteca({ ...guardaDeTeste().guarda, ler: async () => { throw new Error("sem acesso"); } });
    expect(await ligarOTrabalhoNovo(fechada, t, AGORA)).toBe(t);
  });
});
