import { comOsResumosDeAntes } from "../arquivos/resumos-para-os-testes";
import { describe, expect, it } from "vitest";
import { escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import type { GuardaDaBiblioteca } from "../arquivos/armazenamento";
import type { Referencia } from "../documento/modelo";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "./arquivo";
import { apagarDaBiblioteca, BIBLIOTECA_VAZIA, gravarNaBiblioteca, trazerOsTrabalhos } from "./biblioteca";
import { criarLojaDaBiblioteca, ERRO_DA_BIBLIOTECA_NO_LUGAR_DE_ANTES, gravarDoTrabalho, ligarAoAbrirComAsJuntadas, ligarOTrabalhoAoAbrir, ligarOTrabalhoNovo, trazerOsTrabalhosUmaVez } from "./guardada";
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
    expect(lerBiblioteca(texto)).toEqual({ ok: true, biblioteca: b, versaoDoArquivo: VERSAO_DA_BIBLIOTECA });
    expect(lerBiblioteca(escreverBiblioteca(BIBLIOTECA_VAZIA))).toEqual({ ok: true, biblioteca: BIBLIOTECA_VAZIA, versaoDoArquivo: VERSAO_DA_BIBLIOTECA });
  });

  it("as juntadas e as apagadas (R3g-2): só desde a versão 5; estragadas, recusam a biblioteca", () => {
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [{ criadoEm: AGORA, referencias: [silva] }], AGORA);
    const json = { ...JSON.parse(escreverBiblioteca(b)), juntadas: { bsaiu: b.obras[0].codigo }, apagadas: ["bapagada"] };
    const com = (mudar: (j: typeof json) => void) => {
      const j = structuredClone(json);
      mudar(j);
      return lerBiblioteca(JSON.stringify(j));
    };
    expect(com(() => {})).toMatchObject({ ok: true, biblioteca: { juntadas: { bsaiu: b.obras[0].codigo }, apagadas: ["bapagada"] } });
    expect(com((j) => (j.versao = 4))).toMatchObject({ ok: false, erro: "as obras juntadas da biblioteca estão estragadas" });
    expect(com((j) => ((j.versao = 4), delete j.juntadas))).toMatchObject({ ok: false, erro: "as obras apagadas da biblioteca estão estragadas" });
    expect(com((j) => (j.juntadas = { x: "" }))).toMatchObject({ ok: false });
    expect(com((j) => (j.juntadas = { x: "x" }))).toMatchObject({ ok: false });
    // O código que saiu numa juntada, ou que foi apagado, não é de uma obra que está na biblioteca.
    expect(com((j) => (j.juntadas = { [b.obras[0].codigo]: "boutra" }))).toMatchObject({ ok: false });
    expect(com((j) => (j.apagadas = [b.obras[0].codigo]))).toMatchObject({ ok: false });
    expect(com((j) => (j.apagadas = "bapagada"))).toMatchObject({ ok: false });
  });

  it("as origens das obras apagadas (R8b): só desde a versão 6; estragadas, recusam a biblioteca", () => {
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [{ criadoEm: AGORA, referencias: [silva] }], AGORA);
    const origem = { trabalho: AGORA, obra: "costa2021", dados: "abc", revisao: 1 };
    const json = { ...JSON.parse(escreverBiblioteca(b)), apagadas: ["bapagada"], origensApagadas: { bapagada: [origem] } };
    const com = (mudar: (j: typeof json) => void) => {
      const j = structuredClone(json);
      mudar(j);
      return lerBiblioteca(JSON.stringify(j));
    };
    const lida = com(() => {});
    expect(lida).toMatchObject({ ok: true, biblioteca: { apagadas: ["bapagada"], origensApagadas: { bapagada: [origem] } } });
    if (!lida.ok) throw new Error(lida.erro);
    expect(lerBiblioteca(escreverBiblioteca(lida.biblioteca))).toEqual(lida);
    const estragadas = { ok: false, erro: "as origens das obras apagadas da biblioteca estão estragadas" };
    expect(com((j) => (j.versao = 5))).toMatchObject(estragadas);
    expect(com((j) => (j.origensApagadas = [origem] as never))).toMatchObject(estragadas);
    expect(com((j) => (j.origensApagadas = { bapagada: [] }))).toMatchObject(estragadas);
    expect(com((j) => (j.origensApagadas = { bapagada: [{ ...origem, dados: "" }] }))).toMatchObject(estragadas);
    // O código de uma obra que está na biblioteca não foi apagado.
    expect(com((j) => (j.origensApagadas = { [b.obras[0].codigo]: [origem] }))).toMatchObject(estragadas);
  });

  it("a biblioteca da versão 5 (o exemplo gravado antes da R8b, com uma obra juntada e uma apagada) abre como está, e a próxima gravação a passa para a de hoje", () => {
    const texto = readFileSync(new URL("../arquivos/exemplos/biblioteca-versao-5.apudbiblioteca", import.meta.url), "utf8");
    expect(JSON.parse(texto).versao).toBe(5);
    const lida = lerBiblioteca(texto);
    if (!lida.ok) throw new Error(lida.erro);
    expect(lida.versaoDoArquivo).toBe(5);
    expect(lida.biblioteca.obras).toHaveLength(25);
    expect(lida.biblioteca.apagadas).toEqual(["b0xa7qjbrrjom"]);
    expect(lida.biblioteca.juntadas).toEqual({ bv9ofe6l8wtco: "bv4bx04e0ow67" });
    expect(lida.biblioteca.origensApagadas).toBeUndefined();
    expect(JSON.parse(escreverBiblioteca(lida.biblioteca))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DA_BIBLIOTECA });
    // Apagar agora uma obra dela lembra as origens, e a gravação as leva.
    const outra = lida.biblioteca.obras[0];
    const depois = lerBiblioteca(escreverBiblioteca(apagarDaBiblioteca(lida.biblioteca, outra.codigo)));
    if (!depois.ok) throw new Error(depois.erro);
    expect(depois.biblioteca.origensApagadas).toEqual({ [outra.codigo]: outra.origens });
  });

  it("a biblioteca da versão 4 (o exemplo gravado antes da R3g-2) abre como está, e a próxima gravação a passa para a de hoje", () => {
    const texto = readFileSync(new URL("../arquivos/exemplos/biblioteca-versao-4.apudbiblioteca", import.meta.url), "utf8");
    expect(JSON.parse(texto).versao).toBe(4);
    const lida = lerBiblioteca(texto);
    if (!lida.ok) throw new Error(lida.erro);
    expect(lida.versaoDoArquivo).toBe(4);
    expect(lida.biblioteca.obras).toHaveLength(27);
    expect(JSON.parse(escreverBiblioteca(lida.biblioteca))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DA_BIBLIOTECA });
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
    const lido = lerArquivo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.referencias[0].biblioteca).toEqual({ codigo: "bxyz", revisao: 2 });
    for (const ruim of [{ codigo: "", revisao: 1 }, { codigo: "b1", revisao: 0 }, { codigo: "b1" }, "b1"]) {
      const j = JSON.parse(texto);
      j.documento.referencias[0].biblioteca = ruim;
      expect(lerArquivo(JSON.stringify(j))).toEqual({ ok: false, erro: "a referência 1 da lista está estragada" });
    }
  });

  it("a trava, a impressão dos dados em comum e a obra só neste trabalho (R3g-2) vão e voltam; num arquivo da 49, ou estragadas, estragam a obra", () => {
    const t = trabalho();
    const [primeira, ...resto] = t.documento.referencias;
    const ligacao = { codigo: "bxyz", revisao: 2, dados: "149snydah6r", travada: true as const, soNesteTrabalho: true as const };
    const ligado = { ...t, documento: { ...t.documento, referencias: [{ ...primeira, biblioteca: ligacao }, ...resto], obrasTravadasEm: AGORA } };
    const texto = escreverArquivo(ligado);
    const lido = lerArquivo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.referencias[0].biblioteca).toEqual(ligacao);
    expect(lido.trabalho.documento.obrasTravadasEm).toBe(AGORA);
    const mexido = (mudar: (j: any) => void) => {
      const j = JSON.parse(texto);
      mudar(j);
      return lerArquivo(JSON.stringify(j));
    };
    const estragada = { ok: false, erro: "a referência 1 da lista está estragada" };
    for (const campo of ["dados", "travada", "soNesteTrabalho"]) {
      expect(mexido((j) => ((j.versao = 49), (j.documento = { ...comOsResumosDeAntes(j.documento), versao: 49 }), delete j.documento.obrasTravadasEm, (j.documento.referencias[0].biblioteca = { codigo: "bxyz", revisao: 2, [campo]: ligacao[campo as keyof typeof ligacao] })))).toEqual(estragada);
    }
    expect(mexido((j) => (j.documento.referencias[0].biblioteca.travada = false))).toEqual(estragada);
    expect(mexido((j) => (j.documento.referencias[0].biblioteca.soNesteTrabalho = "sim"))).toEqual(estragada);
    expect(mexido((j) => (j.documento.referencias[0].biblioteca.dados = ""))).toEqual(estragada);
    const travaEstragada = { ok: false, erro: "a trava das obras do trabalho está estragada" };
    expect(mexido((j) => (j.documento.obrasTravadasEm = ""))).toEqual(travaEstragada);
    expect(mexido((j) => (j.documento.obrasTravadasEm = true))).toEqual(travaEstragada);
    expect(mexido((j) => ((j.versao = 49), (j.documento = { ...comOsResumosDeAntes(j.documento), versao: 49 }), (j.documento.referencias[0].biblioteca = { codigo: "bxyz", revisao: 2 })))).toEqual(travaEstragada);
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
      expect(await ligarOTrabalhoAoAbrir(loja, t, AGORA)).toBe(t);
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
    expect(aberto.documento.referencias[0].biblioteca?.codigo).toBe(loja.atual()!.obras[0].codigo);
    expect(t.documento.referencias[0].biblioteca).toBeUndefined();
    await loja.gravando();
    expect(JSON.parse(g.texto!).trabalhosLidos).toBe(true);
    // Uma biblioteca que outro trabalho mudou: a correção chega na abertura, sem pergunta (R3g-2).
    const mudada = gravarNaBiblioteca(loja.atual()!, { ...aberto.documento.referencias[0], id: "r1", editora: "Vozes" }, { trabalho: "B", doTrabalho: [], agora: AGORA });
    loja.mudar(() => ({ biblioteca: mudada.biblioteca, valor: 0 }));
    expect((await ligarOTrabalhoAoAbrir(loja, aberto, AGORA)).documento.referencias[0].editora).toBe("Vozes");
    // Com as obras do trabalho travadas, não chega.
    const travado = { ...aberto, documento: { ...aberto.documento, obrasTravadasEm: AGORA } };
    expect(await ligarOTrabalhoAoAbrir(loja, travado, AGORA)).toBe(travado);
  });

  it("juntar (R6j): o trabalho fechado que cita as duas obras passa a citar só a que ficou, ao abrir", async () => {
    const { juntarNaBiblioteca } = await import("./biblioteca");
    const { guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    // Duas obras repetidas, cadastradas num trabalho e ligadas à biblioteca (uma "Ática", outra "Vozes").
    const a = gravarDoTrabalho(loja, silva, "T", [], AGORA);
    const b = gravarDoTrabalho(loja, { ...silva, id: "silva2019b", editora: "Vozes" }, "T", [a], AGORA);
    const cita = (id: string) => ({ citacao: { tipo: "parenteses", obras: [{ referencia: id }] } });
    const t = {
      nome: "Relato",
      criadoEm: "T",
      documento: { referencias: [a, b], blocos: [{ tipo: "paragrafo", trechos: [cita("silva2019"), { texto: " e " }, cita("silva2019b")] }] },
    } as unknown as Trabalho;
    loja.mudar((bib) => ({ biblioteca: juntarNaBiblioteca(bib, b.biblioteca!.codigo, a.biblioteca!.codigo, AGORA), valor: 0 }));
    const { trabalho, juntadas } = await ligarAoAbrirComAsJuntadas(loja, t, AGORA);
    expect(juntadas).toBe(1);
    expect(trabalho.documento.referencias.map((r) => r.id)).toEqual(["silva2019"]);
    expect(JSON.stringify(trabalho.documento.blocos)).not.toContain("silva2019b");
    // O trabalho de antes não mudou (quem grava é a tela, depois de guardar a cópia).
    expect(t.documento.referencias).toHaveLength(2);
    // Travado, nada é trocado até destravar.
    const travado = { ...t, documento: { ...t.documento, obrasTravadasEm: AGORA } };
    expect((await ligarAoAbrirComAsJuntadas(loja, travado, AGORA)).juntadas).toBe(0);
  });

  it("a biblioteca de uma versão de antes, ainda no lugar de antes da R3g-3: não é convertida ali (fica indisponível nesta abertura, sem \"Refazer\")", async () => {
    const v4 = readFileSync(new URL("../arquivos/exemplos/biblioteca-versao-4.apudbiblioteca", import.meta.url), "utf8");
    for (const [texto, noLugarDeAntes, tipo] of [
      [v4, true, "indisponivel"],
      [v4, false, "pronta"],
      [escreverBiblioteca(BIBLIOTECA_VAZIA), true, "pronta"],
    ] as const) {
      const { g, guarda } = guardaDeTeste(texto);
      const loja = criarLojaDaBiblioteca({ ...guarda, noLugarDeAntes: async () => noLugarDeAntes });
      expect((await loja.carregar()).tipo).toBe(tipo);
      if (tipo === "indisponivel") {
        expect(loja.estado()).toEqual({ tipo: "indisponivel", erro: ERRO_DA_BIBLIOTECA_NO_LUGAR_DE_ANTES, esperaAMudanca: true });
        // Nada é gravado ali: nem a obra de um trabalho, nem a biblioteca refeita.
        gravarDoTrabalho(loja, silva, AGORA, [], AGORA);
        await expect(loja.refazer([], AGORA)).rejects.toThrow();
        await loja.gravando();
        expect(g.texto).toBe(v4);
        expect(g.copias).toEqual([]);
      }
    }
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
    expect(aberto.documento.referencias[0].biblioteca?.codigo).toBe(loja.atual()!.obras[0].codigo);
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
