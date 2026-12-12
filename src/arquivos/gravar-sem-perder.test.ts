// R0c-4, gravar sem perder: os casos em que o Apud gravava por cima do que não devia, ou deixava de gravar sem
// avisar (B-R4 da revisão do motor, a parte dos dados). As duas janelas (B-D4) e o temporário de nome único são
// conferidos no Rust (src-tauri/arquivos); aqui, a biblioteca ao fechar (B-D5), o arquivo estragado que derrubava
// a lista (B-D20), a cópia antes da primeira gravação de um trabalho convertido (B-M4) e as imagens prontas (o
// primeiro passo de B-M3).

import { afterEach, describe, expect, it, vi } from "vitest";
import { escreverArquivo, escreverConferido, lerArquivo, lerArquivoSemDerrubar, VERSAO_DO_ARQUIVO, type Trabalho } from "./formato";
import { comCopiaAntesDeGravar, SalvamentoAutomatico } from "./salvamento";
import type { Armazenamento, GuardaDaBiblioteca } from "./armazenamento";
import { documentoVazio, type Imagem } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { modeloParaArquivo } from "../modelos/arquivo";
import { criarLojaDaBiblioteca, gravarDoTrabalho } from "../biblioteca/guardada";
import { lerOsTrabalhosDaPasta } from "../biblioteca/dos-trabalhos";
import { ListaDosTrabalhos } from "./lista-dos-trabalhos";

/** A lista do Painel (desde a R0c-12, `ListaDosTrabalhos`) sobre uma pasta de mentira: o texto de cada arquivo, ou o erro ao lê-lo. */
const listaDe = (arquivos: Array<{ arquivo: string; modificado: number; conteudo?: string; erro?: string }>, ler?: (texto: string) => ReturnType<typeof lerArquivo>) =>
  new ListaDosTrabalhos(
    {
      listar: async () => arquivos.map((a) => ({ arquivo: a.arquivo, modificado: a.modificado, tamanho: a.conteudo?.length ?? 0 })),
      ler: async (arquivo) => {
        const a = arquivos.find((x) => x.arquivo === arquivo)!;
        if (a.erro !== undefined) throw new Error(a.erro);
        return a.conteudo!;
      },
    },
    ler,
  );
import { podeFechar, registrarAntesDeSair, registrarAvisoAoSair } from "../telas/sair";

const trabalho: Trabalho = {
  nome: "Relato",
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm: "2026-12-01T10:00:00.000Z",
  documento: { ...documentoVazio(), blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] }] },
};

/** O .apud como o Apud o escrevia antes da R0c-4: o objeto inteiro, de uma vez. */
const comoAntes = (t: Trabalho) =>
  JSON.stringify(
    { formato: "apud", versao: VERSAO_DO_ARQUIVO, nome: t.nome, modelo: modeloParaArquivo(t.modelo), ajustes: t.ajustes, criadoEm: t.criadoEm, modificadoEm: t.modificadoEm, documento: t.documento },
    null,
    2,
  ) + "\n";

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DAwPAfAAcAAf9+CLHQAAAAAElFTkSuQmCC";
const comImagens = (imagens: Imagem[]): Trabalho => ({ ...trabalho, documento: { ...trabalho.documento, imagens } });

// ---------------------------------------------------------------------------
// B-D20: a cópia do modelo estragada num arquivo antigo

/** Um arquivo de uma versão antiga com um elemento da cópia do modelo que devia ser um grupo e é outra coisa. */
function antigoComACopiaEstragada(versao: number, elemento: string, valor: unknown): string {
  const j = JSON.parse(escreverArquivo(trabalho));
  j.versao = versao;
  j.modelo.valores[elemento] = valor;
  return JSON.stringify(j);
}

describe("um arquivo estragado não derruba nada (B-D20)", () => {
  it("nas versões 5 a 12, a cópia do modelo estragada dá “arquivo estragado”, e não erro", () => {
    // O relatório achou nas versões 5 a 8 (a conversão da etapa 3c); a da 3h (até a 12) tinha o mesmo jeito.
    for (let versao = 5; versao <= 12; versao++) {
      for (const elemento of ["abertura.capa", "abertura.folhaDeRosto", "abertura.pecas.titulo", "abertura.paginaDeTitulo.pecas"]) {
        for (const valor of ["um texto", 3, true, null, []]) {
          let lido: ReturnType<typeof lerArquivo> | undefined;
          expect(() => (lido = lerArquivo(antigoComACopiaEstragada(versao, elemento, valor))), `versão ${versao}, ${elemento} = ${JSON.stringify(valor)}`).not.toThrow();
          expect(lido).toMatchObject({ ok: false, erro: expect.stringContaining("a cópia do modelo está estragada") });
        }
      }
    }
  });

  it("no Painel, cada arquivo é lido à parte: o que tem erro aparece com o aviso dele, e os outros normalmente", async () => {
    const bom = escreverArquivo(trabalho);
    const lista = [
      { arquivo: "Bom.apud", modificado: 3, conteudo: bom },
      { arquivo: "Antigo.apud", modificado: 2, conteudo: antigoComACopiaEstragada(8, "abertura.capa", "um texto") },
      { arquivo: "Preso.apud", modificado: 1, erro: "o arquivo está sendo usado por outro programa" },
      { arquivo: "Outro.apud", modificado: 0, conteudo: bom },
    ];
    const linhas = await listaDe(lista).linhas();
    expect(linhas.map((l) => [l.arquivo, l.trabalho?.nome ?? null, l.erro ?? null])).toEqual([
      ["Bom.apud", "Relato", null],
      ["Antigo.apud", null, expect.stringContaining("a cópia do modelo está estragada")],
      ["Preso.apud", null, "o arquivo está sendo usado por outro programa"],
      ["Outro.apud", "Relato", null],
    ]);
  });

  it("um erro que a leitura não previu fica no arquivo dele (a rede de segurança)", async () => {
    const quebra = () => {
      throw new TypeError("Cannot create property 'x' on string 'y'");
    };
    expect(lerArquivoSemDerrubar("{}", quebra)).toEqual({ ok: false, erro: "o arquivo não é um .apud válido (o Apud não conseguiu lê-lo)" });
    const lista = [
      { arquivo: "A.apud", modificado: 1, conteudo: "a" },
      { arquivo: "B.apud", modificado: 0, conteudo: "b" },
    ];
    const linhas = await listaDe(lista, (texto) => (texto === "a" ? quebra() : lerArquivo(escreverArquivo(trabalho)))).linhas();
    expect(linhas.map((l) => [l.arquivo, l.erro ?? "abre"])).toEqual([
      ["A.apud", "o arquivo não é um .apud válido (o Apud não conseguiu lê-lo)"],
      ["B.apud", "abre"],
    ]);
  });

  it("a gaveta da biblioteca também lê cada trabalho à parte", async () => {
    const lidos = await lerOsTrabalhosDaPasta(
      listaDe([
        { arquivo: "Antigo.apud", modificado: 1, conteudo: antigoComACopiaEstragada(6, "abertura.folhaDeRosto", 7) },
        { arquivo: "Bom.apud", modificado: 0, conteudo: escreverArquivo(trabalho) },
      ]),
    );
    expect(lidos.map((t) => t.arquivo)).toEqual(["Bom.apud"]);
  });
});

// ---------------------------------------------------------------------------
// B-M4: a cópia antes da primeira gravação de um trabalho convertido

function armazenamentoDeTeste() {
  const feito: string[] = [];
  const estado = { falharACopia: false };
  const arm = {
    salvar: vi.fn(async (arquivo: string, conteudo: string) => {
      feito.push(`salvar ${arquivo}: ${conteudo}`);
    }),
    renomear: vi.fn(async (arquivo: string, nome: string) => {
      feito.push(`renomear ${arquivo}`);
      return `${nome}.apud`;
    }),
    guardarCopia: vi.fn(async (arquivo: string, versao: number) => {
      if (estado.falharACopia) throw new Error("o disco está cheio");
      feito.push(`cópia ${arquivo} ${versao}`);
      return `.cópias de segurança/${arquivo.replace(/\.apud$/, "")} (versão ${versao}).apud`;
    }),
  } as unknown as Armazenamento;
  return { arm, feito, estado };
}

describe("a cópia de um trabalho convertido (B-M4)", () => {
  afterEach(() => vi.useRealTimers());

  it("lerArquivo diz de que versão o arquivo era", () => {
    const j = JSON.parse(escreverArquivo(trabalho));
    expect(lerArquivo(JSON.stringify(j))).toMatchObject({ ok: true, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    j.versao = 40;
    expect(lerArquivo(JSON.stringify(j))).toMatchObject({ ok: true, versaoDoArquivo: 40 });
  });

  it("antes da primeira gravação por cima, uma cópia do arquivo como estava; depois, não mais", async () => {
    vi.useFakeTimers();
    const { arm, feito } = armazenamentoDeTeste();
    let texto = "um";
    const s = new SalvamentoAutomatico({ armazenamento: comCopiaAntesDeGravar(arm, 40), arquivo: "Relato.apud", conteudo: () => texto });
    s.houveMudanca();
    await s.salvarAgora();
    texto = "dois";
    s.houveMudanca();
    await s.salvarAgora();
    expect(feito).toEqual(["cópia Relato.apud 40", "salvar Relato.apud: um", "salvar Relato.apud: dois"]);
  });

  it("se a cópia não pode ser guardada, nada é gravado por cima, e a gravação seguinte tenta de novo", async () => {
    vi.useFakeTimers();
    const { arm, feito, estado } = armazenamentoDeTeste();
    estado.falharACopia = true;
    const s = new SalvamentoAutomatico({ armazenamento: comCopiaAntesDeGravar(arm, 40), arquivo: "Relato.apud", conteudo: () => "um" });
    s.houveMudanca();
    await expect(s.salvarAgora()).rejects.toThrow("não consegui guardar uma cópia do arquivo de antes (o disco está cheio)");
    expect(feito).toEqual([]);
    expect(s.situacao).toMatchObject({ tipo: "erro" });
    expect(s.temMudancasNaoSalvas).toBe(true);
    estado.falharACopia = false;
    await s.salvarAgora();
    expect(feito).toEqual(["cópia Relato.apud 40", "salvar Relato.apud: um"]);
  });

  it("trocar o nome antes da primeira gravação: a cópia sai com o nome de antes, e o resto segue igual", async () => {
    vi.useFakeTimers();
    const { arm, feito } = armazenamentoDeTeste();
    const s = new SalvamentoAutomatico({ armazenamento: comCopiaAntesDeGravar(arm, 40), arquivo: "Relato.apud", conteudo: () => "um" });
    s.houveMudanca();
    expect(await s.renomear("Novo")).toBe("Novo.apud");
    expect(feito).toEqual(["cópia Relato.apud 40", "salvar Relato.apud: um", "renomear Relato.apud"]);
  });
});

// ---------------------------------------------------------------------------
// B-D5: a biblioteca ao fechar

function guardaDeTeste() {
  const g = { falhar: false, gravacoes: 0 };
  const guarda: GuardaDaBiblioteca = {
    ler: async () => null,
    salvar: async () => {
      if (g.falhar) throw new Error("não consegui salvar a biblioteca: o arquivo está sendo usado por outro programa");
      g.gravacoes++;
    },
    guardarEstragada: async () => "",
  };
  return { g, guarda };
}

const silva = { id: "silva2019", tipo: "livro" as const, autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };

describe("a biblioteca ao fechar (B-D5)", () => {
  it("se a última gravação falhou, gravar ao sair tenta de novo e diz se deu certo", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    // Nada falhou: não grava de novo.
    expect(await loja.gravarAoSair()).toBeNull();
    expect(g.gravacoes).toBe(0);
    g.falhar = true;
    gravarDoTrabalho(loja, silva, "Relato", []);
    await loja.gravando();
    expect(loja.erroAoGravar()).toContain("sendo usado");
    // Ainda presa: o erro volta.
    expect(await loja.gravarAoSair()).toContain("sendo usado");
    // Solta: gravar ao sair grava, sem esperar outra mudança.
    g.falhar = false;
    expect(await loja.gravarAoSair()).toBeNull();
    expect(g.gravacoes).toBe(1);
    expect(loja.erroAoGravar()).toBeNull();
  });

  it("fechar com a biblioteca sem gravar avisa e não fecha; fechar de novo sai mesmo assim", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    const avisos: string[] = [];
    const pararDeAvisar = registrarAvisoAoSair((m) => avisos.push(m));
    const desregistrar = registrarAntesDeSair(async () => null);
    try {
      // Tudo gravado: fecha sem aviso.
      expect(await podeFechar(loja)).toBe(true);
      expect(avisos).toEqual([]);
      g.falhar = true;
      gravarDoTrabalho(loja, silva, "Relato", []);
      expect(await podeFechar(loja)).toBe(false);
      expect(avisos).toEqual([
        "Não consegui salvar a biblioteca: o arquivo está sendo usado por outro programa. Para sair mesmo assim, perdendo as últimas mudanças da biblioteca, feche a janela de novo.",
      ]);
      // A pessoa já foi avisada e soltou o arquivo: fechar de novo tenta mais uma vez, grava e sai.
      g.falhar = false;
      expect(await podeFechar(loja)).toBe(true);
      expect(g.gravacoes).toBe(1);
      // Com o arquivo ainda preso, fechar de novo também sai: a pessoa decidiu.
      registrarAntesDeSair(async () => null);
      g.falhar = true;
      gravarDoTrabalho(loja, { ...silva, editora: "Vozes" }, "Relato", []);
      expect(await podeFechar(loja)).toBe(false);
      expect(await podeFechar(loja)).toBe(true);
      expect(avisos).toHaveLength(2);
    } finally {
      pararDeAvisar();
      desregistrar();
    }
  });

  it("o trabalho e a biblioteca sem gravar: um aviso só, com os dois", async () => {
    const { g, guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    const avisos: string[] = [];
    const pararDeAvisar = registrarAvisoAoSair((m) => avisos.push(m));
    const desregistrar = registrarAntesDeSair(async () => "o disco está cheio");
    try {
      g.falhar = true;
      gravarDoTrabalho(loja, silva, "Relato", []);
      expect(await podeFechar(loja)).toBe(false);
      expect(avisos).toEqual([
        "Não consegui salvar antes de fechar: o disco está cheio. Não consegui salvar a biblioteca: o arquivo está sendo usado por outro programa. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo.",
      ]);
    } finally {
      pararDeAvisar();
      desregistrar();
    }
  });

  it("só o trabalho sem gravar: o aviso de antes", async () => {
    const { guarda } = guardaDeTeste();
    const loja = criarLojaDaBiblioteca(guarda);
    await loja.carregar();
    const avisos: string[] = [];
    const pararDeAvisar = registrarAvisoAoSair((m) => avisos.push(m));
    const desregistrar = registrarAntesDeSair(async () => "o disco está cheio");
    try {
      expect(await podeFechar(loja)).toBe(false);
      expect(avisos).toEqual(["Não consegui salvar antes de fechar: o disco está cheio. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo."]);
    } finally {
      pararDeAvisar();
      desregistrar();
    }
  });
});

// ---------------------------------------------------------------------------
// O primeiro passo de B-M3: as imagens prontas

describe("as imagens prontas (o primeiro passo de B-M3)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("o texto do arquivo sai igual, letra por letra, ao de antes", () => {
    const a: Imagem = { id: "a", formato: "png", dados: PNG, largura: 2, altura: 1, nome: "foto \"um\".png" };
    const b: Imagem = { id: "b", formato: "jpeg", dados: PNG };
    // Um nome com o que poderia confundir a montagem: aspas, quebra de linha e o jeito do marcador.
    const c: Imagem = { id: "c", formato: "png", dados: "", nome: '"apud-imagem-0"\n  {' };
    for (const imagens of [[], [a], [a, b], [a, b, a], [c, a]]) {
      const t = comImagens(imagens);
      expect(escreverArquivo(t)).toBe(comoAntes(t));
    }
    // O texto de um parágrafo igual ao marcador das imagens não atrapalha.
    const t = { ...comImagens([a, b]), documento: { ...comImagens([a, b]).documento, blocos: [{ tipo: "paragrafo" as const, trechos: [{ texto: '"apud-imagem-1"' }] }] } };
    expect(escreverArquivo(t)).toBe(comoAntes(t));
  });

  it("o texto das imagens não é refeito a cada gravação, só quando a imagem muda", () => {
    const dados = PNG.repeat(4);
    const imagem: Imagem = { id: "a", formato: "png", dados };
    const t = comImagens([imagem]);
    escreverArquivo(t);
    // Quantas vezes o texto da imagem passa de novo pelo JSON.stringify (que copia o base64 inteiro).
    const espiao = vi.spyOn(JSON, "stringify");
    const levaOsDados = (v: unknown): boolean =>
      v === dados || (typeof v === "object" && v !== null && Object.values(v).some((x) => levaOsDados(x)));
    for (let i = 0; i < 3; i++) escreverConferido({ ...t, modificadoEm: `2026-12-0${i + 2}T10:00:00.000Z` }, new WeakSet([imagem]));
    expect(espiao.mock.calls.filter(([v]) => levaOsDados(v))).toHaveLength(0);
    espiao.mockRestore();
    // A imagem mudou (no mesmo objeto, ou outra no lugar): o texto acompanha.
    imagem.dados = PNG;
    expect(escreverArquivo(t)).toBe(comoAntes(t));
    imagem.nome = "nova.png";
    expect(escreverArquivo(t)).toBe(comoAntes(t));
    const outra = comImagens([{ id: "a", formato: "png", dados: PNG.repeat(2) }]);
    expect(escreverArquivo(outra)).toBe(comoAntes(outra));
  });

  it("a conferência continua: uma imagem estragada nova é pega, e a já conferida não é relida", () => {
    const boa: Imagem = { id: "a", formato: "png", dados: PNG };
    const conferidas = new WeakSet<Imagem>();
    expect(escreverConferido(comImagens([boa]), conferidas)).toBe(comoAntes(comImagens([boa])));
    const estragada: Imagem = { id: "b", formato: "png", dados: "não é base64" };
    expect(() => escreverConferido(comImagens([boa, estragada]), conferidas)).toThrow("o texto não abriria de novo");
    expect(escreverConferido(comImagens([boa]), conferidas)).toBe(comoAntes(comImagens([boa])));
  });
});
