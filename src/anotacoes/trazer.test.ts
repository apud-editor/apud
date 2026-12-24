// Importar .md e .zip para as anotações (R15f): o que o Notion exporta, a obra sugerida, o que já foi trazido e o "Desfazer".

import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/referencias";
import { abrirArquivo } from "../trazer/texto/abrir";
import { cadastrarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import { codigoDeHoje } from "./contas";
import { cadastrar, comoEsta, computador, doTrabalho, obra, obraNaBiblioteca, type Computador } from "./dois-computadores";
import { importarPaginas, type Importacao } from "./importar";
import type { PaginaDeAnotacoes } from "./modelo";
import { fraseDoQueNaoVeio, jaEstaNasAnotacoes, lerParaImportar, obraSugerida, type Destino, type PaginasLidas } from "./trazer";

const TITULO = "CONSELHO NACIONAL DE DIREITOS HUMANOS. Relatório da missão do CNDH a Santa Catarina. Brasília, 2024.";
const DO_NOTION = `# ${TITULO}

> Primeiro trecho citado, num parágrafo só.
> 

> […] segundo trecho, com as linhas
quebradas que vieram do PDF e que
o Notion guardou assim
> 
`;
const ARQUIVO = "CONSELHO NACIONAL DE DIREITOS HUMANOS Relatório da 1f2e3d4c5b6a79881f2e3d4c5b6a7988.md";
const AS_DUAS = ["Primeiro trecho citado, num parágrafo só.", "[…] segundo trecho, com as linhas quebradas que vieram do PDF e que o Notion guardou assim"];

const ler = async (...arquivos: Array<[string, string | Uint8Array]>): Promise<PaginasLidas> => {
  const lido = await lerParaImportar(arquivos.map(([nome, x]) => ({ nome, bytes: typeof x === "string" ? strToU8(x) : x })));
  if ("erro" in lido) throw new Error(lido.erro);
  return lido;
};
const blocos = async (md: string) => (await ler(["x.md", md])).paginas[0].blocos;
const zip = (dentro: Record<string, string | Uint8Array>) => zipSync(Object.fromEntries(Object.entries(dentro).map(([n, x]) => [n, typeof x === "string" ? strToU8(x) : x])));

const cndh = { id: "r", tipo: "relatorio", titulo: "Relatório da missão do CNDH a Santa Catarina", autores: [{ instituicao: "Conselho Nacional de Direitos Humanos", sigla: "CNDH" }], data: { ano: 2024 } } as Referencia;
const comObras = (...obras: Referencia[]): Biblioteca => obras.reduce((b, o) => cadastrarNaBiblioteca(b, o, "2026-12-01T00:00:00.000Z").biblioteca, { obras: [] } as Biblioteca);

describe("ler o que o Notion exporta", () => {
  it("o exemplo do Francisco: uma página com duas citações, em .md e em .zip", async () => {
    const pacotes: Array<[string, string | Uint8Array]> = [
      [ARQUIVO, DO_NOTION],
      ["Export.zip", zip({ [ARQUIVO]: DO_NOTION })],
      ["Export.zip", zip({ "ExportBlock-1-Part-1.zip": zip({ [`Particular e compartilhado/${ARQUIVO}`]: DO_NOTION }) })],
      ["windows.md", DO_NOTION.replace(/\n/g, "\r\n")],
    ];
    for (const p of pacotes) {
      const { paginas, naoVeio } = await ler(p);
      expect(paginas).toHaveLength(1);
      expect(paginas[0].titulo).toBe(TITULO);
      expect(paginas[0].blocos).toEqual(AS_DUAS.map((texto) => ({ tipo: "citacao-lida", trecho: [{ texto }] })));
      expect(fraseDoQueNaoVeio(naoVeio)).toBeNull();
    }
  });

  it("títulos, listas, tarefas, marcas e texto viram os blocos de mesmo nome", async () => {
    expect(await blocos("# T\n\n## Um\n\n### Dois\n\ntexto com ~~risco~~ e ==cor==\noutra linha\n\n- a\n    - b\n\n        > dentro\n- [ ] fazer\n- [x] feita\n\n1. um\n2. dois\n\n---\n\nfim")).toEqual([
      { tipo: "titulo", texto: [{ texto: "Um" }] },
      { tipo: "subtitulo", texto: [{ texto: "Dois" }] },
      { tipo: "texto", texto: [{ texto: "texto com " }, { texto: "risco", marcas: ["riscado"] }, { texto: " e " }, { texto: "cor", marcaTexto: "mel" }, { texto: " outra linha" }] },
      { tipo: "item", texto: [{ texto: "a" }] },
      { tipo: "item", texto: [{ texto: "b" }] },
      { tipo: "citacao-lida", trecho: [{ texto: "dentro" }] },
      { tipo: "tarefa", feita: false, texto: [{ texto: "fazer" }] },
      { tipo: "tarefa", feita: true, texto: [{ texto: "feita" }] },
      { tipo: "item-numerado", texto: [{ texto: "um" }] },
      { tipo: "item-numerado", texto: [{ texto: "dois" }] },
      { tipo: "divisoria" },
      { tipo: "texto", texto: [{ texto: "fim" }] },
    ]);
  });

  it("a página vai para o lugar dela, só quando é claro", async () => {
    const onde = async (fim: string) => {
      const [b] = await blocos(`> O trecho${fim}`);
      if (b.tipo !== "citacao-lida") throw new Error(b.tipo);
      const l = b.onde?.localizador;
      return [b.trecho.map((t) => t.texto).join(""), l && (l.tipo === "pagina" ? l.valor : `${l.rotulo} ${l.valor}`)];
    };
    expect(await onde(" (p. 31)")).toEqual(["O trecho", "31"]);
    expect(await onde(" (p. 31).")).toEqual(["O trecho.", "31"]);
    expect(await onde(". p. 31")).toEqual(["O trecho.", "31"]);
    expect(await onde("” p. 31-32")).toEqual(["O trecho”", "31-32"]);
    expect(await onde(" (pp. 31-32)")).toEqual(["O trecho", "31-32"]);
    expect(await onde(" (página 31)")).toEqual(["O trecho", "31"]);
    expect(await onde("\n> \n> p. 31")).toEqual(["O trecho", "31"]);
    // Pode ser do próprio trecho.
    for (const fim of [", como se lê na p. 31", " (31)", " (Silva, 2019, p. 31)", " (art. 5º)", " (ver p. 31 e seguintes)"]) expect((await onde(fim))[1]).toBeUndefined();
    expect((await onde(" (Silva, 2019, p. 31)"))[0]).toBe("O trecho (Silva, 2019, p. 31)");
  });

  it("um .zip com várias páginas, e o que não vem dito numa frase", async () => {
    const lido = await ler([
      "Export.zip",
      zip({
        "Leituras 1f2e3d4c5b6a79881f2e3d4c5b6a7988.md": "# Leituras\n\n[A obra](Leituras/A%20obra%201f2e3d4c5b6a79881f2e3d4c5b6a7989.md)\n\n[Outra](Leituras/Outra%201f2e3d4c5b6a79881f2e3d4c5b6a7980.md)\n\n![foto](foto.png)\n\n| a | b |\n| --- | --- |\n| c | **d** |\n",
        "Leituras/A obra 1f2e3d4c5b6a79881f2e3d4c5b6a7989.md": "# A obra\n\n> Trecho\n",
        "Leituras/Vazia 1f2e3d4c5b6a79881f2e3d4c5b6a7981.md": "# Vazia\n",
        "Leituras/foto.png": new Uint8Array([1, 2, 3]),
        "Leituras/Base 1f2e3d4c5b6a79881f2e3d4c5b6a7982.csv": "a,b",
        "Leituras/Base 1f2e3d4c5b6a79881f2e3d4c5b6a7982_all.csv": "a,b",
        "__MACOSX/x.md": "lixo",
      }),
    ]);
    expect(lido.paginas.map((p) => p.titulo)).toEqual(["Leituras", "A obra"]);
    expect(lido.paginas[0].blocos).toEqual(["A obra", "Outra", "a | b", "c | d"].map((texto) => ({ tipo: "texto", texto: [{ texto }] })));
    expect(fraseDoQueNaoVeio(lido.naoVeio)).toBe("Não vêm 1 imagem, 2 tabelas (só o texto delas), 1 página de dentro e 1 página sem texto.");
  });

  it("um .zip estragado, sem .md ou vazio diz o motivo", async () => {
    await expect(ler(["x.zip", "isto não é um zip"])).rejects.toThrow("Não consegui abrir “x.zip”: o arquivo não parece um .zip inteiro.");
    await expect(ler(["x.zip", zip({ "a.txt": "oi" })])).rejects.toThrow("Não achei um arquivo .md dentro de “x.zip”.");
    await expect(ler(["x.zip", zip({ "a.zip": zip({ "a.txt": "oi" }) })])).rejects.toThrow("Não achei um arquivo .md dentro de “x.zip”.");
    await expect(ler(["x.zip", zip({ "a.zip": "quebrado" })])).rejects.toThrow("Não consegui abrir “a.zip”");
    await expect(ler(["x.md", ""])).rejects.toThrow("“x.md” está vazio.");
    await expect(ler(["x.md", "# Só o título\n"])).rejects.toThrow("Não achei nada escrito em “x.md”.");
  });

  it("os dados do alto de um arquivo do Obsidian e os endereços dos links não somem", async () => {
    const { paginas } = await ler(["Nota.md", "---\ntitle: Minha nota\ntags: [a, b]\n---\n\nver [aqui](https://exemplo.org/x) %%lembrete%%"]);
    expect(paginas[0].titulo).toBe("Minha nota");
    expect(paginas[0].blocos).toEqual(["tags: [a, b]", "ver aqui (https://exemplo.org/x) %%lembrete%%"].map((texto) => ({ tipo: "texto", texto: [{ texto }] })));
  });

  it("o mesmo arquivo, aberto como trabalho, dá o mesmo de antes", async () => {
    const aberto = await abrirArquivo("x.md", strToU8("# T\n\n- [ ] fazer\n- [x] feita\n\n~~risco~~ e ==cor==\n\n---\n\n> trecho (p. 31)\n> \n\nComentário: meu %%fora%%\n"));
    if ("erro" in aberto) throw new Error(aberto.erro);
    const texto = JSON.stringify(aberto.trazido.blocos);
    for (const x of ["fazer", "feita", "risco e cor", "trecho (p. 31)", "Comentário: meu"]) expect(texto).toContain(x);
    for (const x of ["fora", "tarefa", "riscado", "marcaTexto", "divisoria", "\uE010"]) expect(texto).not.toContain(x);
  });
});

describe("a obra sugerida", () => {
  const b = comObras(
    cndh,
    obra("Ética", "Spinoza", 2008),
    obra("Vigiar e punir", "Foucault", 1987),
    obra("O corpo no espaço da rua", "Silva", 2019),
    obra("A escuta", "Lima", 2020),
    obra("Manual de clínica ampliada", "Costa", 2019),
    obra("História da loucura", "Foucault", 1972),
    { ...obra("História da loucura", "Foucault", 1978), edicao: "2" } as Referencia,
  );
  const sugerida = (titulo: string, referencia?: string) => obraSugerida({ titulo, ...(referencia ? { referencia: [{ texto: referencia }] } : {}) }, b)?.nome.titulo ?? null;

  it("a referência inteira, escrita à mão no título da página", () => {
    expect(sugerida(TITULO)).toBe(cndh.titulo);
    expect(sugerida("SILVA, Ana. **O corpo no espaço da rua**. São Paulo: Cortez, 2019.")).toBe("O corpo no espaço da rua");
    expect(sugerida("O corpo no espaço da rua")).toBe("O corpo no espaço da rua");
    expect(sugerida("Fichamento: o corpo no espaço da rua")).toBe("O corpo no espaço da rua");
    expect(sugerida("Vigiar e punir (Foucault)")).toBe("Vigiar e punir");
    expect(sugerida("SPINOZA. Ética. 2008")).toBe("Ética");
    expect(sugerida("Ética", "SPINOZA, Baruch. Ética. 2008.")).toBe("Ética");
  });
  it("na dúvida, nenhuma", () => {
    // Uma ou duas palavras não bastam sozinhas.
    expect(sugerida("Ética")).toBeNull();
    // Dentro de outro título, de outro autor, de outro ano, ou livro de onde o capítulo é.
    expect(sugerida("Notas sobre a ética, Spinoza")).toBeNull();
    expect(sugerida("O corpo no espaço da rua de Lisboa")).toBeNull();
    expect(sugerida("PEREIRA. O corpo no espaço da rua. 2019")).toBeNull();
    expect(sugerida("SILVA. O corpo no espaço da rua. 2021")).toBeNull();
    expect(sugerida("LIMA, B. Outro capítulo. In: COSTA. Manual de clínica ampliada. 2019")).toBeNull();
    // Duas edições na Biblioteca, sem o ano para dizer qual.
    expect(sugerida("FOUCAULT, M. História da loucura")).toBeNull();
    expect(sugerida("FOUCAULT, M. História da loucura. 1978")).toBe("História da loucura");
    expect(sugerida("")).toBeNull();
  });
});

describe("pôr nas anotações", () => {
  const paginas = (c: Computador) => [...c.anotacoes.atual()!.values()];
  const texto = (p: PaginaDeAnotacoes) => p.blocos.map((b) => (b.tipo === "divisoria" ? "—" : ((x) => (x.tipo === "citacao" ? x.trecho : x.texto).map((t) => t.texto).join(""))(b.tipo === "aparece" ? b.copia : b)));
  const trazer = async (c: Computador, md: string, destino: Destino) => {
    const { paginas: lidas } = await ler(["x.md", md]);
    const r = await importarPaginas(c, [{ pagina: lidas[0], destino }], c.trabalhos);
    if (!r.ok) throw new Error(r.erro);
    return { r, pagina: lidas[0] };
  };
  const desfazer = async (r: Importacao) => {
    if (!r.ok || !r.desfazer) throw new Error("não há o que desfazer");
    expect(await r.desfazer()).toBeNull();
  };
  const deHoje = (c: Computador) => codigoDeHoje(c.biblioteca.atual());

  it("a página nova nasce; a que existe recebe no fim, depois de uma divisória; de novo, a janela sabe", async () => {
    const c = await computador();
    const daObra: Destino = { tipo: "obra", obra: cadastrar(c, "Ética") };
    const { pagina, r } = await trazer(c, DO_NOTION, daObra);
    expect(r.entrou).toMatchObject({ paginas: 1, anotacoes: 0, deFora: [] });
    expect(texto(paginas(c)[0])).toEqual(AS_DUAS);
    expect(jaEstaNasAnotacoes(pagina, daObra, c.anotacoes.atual()!, [], deHoje(c))).toBe(true);
    expect(jaEstaNasAnotacoes(pagina, { tipo: "obra", obra: cadastrar(c, "Vigiar e punir") }, c.anotacoes.atual()!, [], deHoje(c))).toBe(false);

    const antes = comoEsta(c);
    const segunda = await trazer(c, "# x\n\n> Terceiro (p. 9)\n\nComentário: meu", daObra);
    expect(segunda.r.entrou).toMatchObject({ paginas: 0, anotacoes: 1 });
    expect(paginas(c)).toHaveLength(1);
    expect(texto(paginas(c)[0])).toEqual([...AS_DUAS, "—", "Terceiro"]);
    expect(jaEstaNasAnotacoes(segunda.pagina, daObra, c.anotacoes.atual()!, [], deHoje(c))).toBe(true);
    await desfazer(segunda.r);
    expect(comoEsta(c)).toEqual(antes);
    await desfazer(r);
    expect(paginas(c)).toEqual([]);
  });

  it("“Desfazer” deixa o que a pessoa escreveu depois", async () => {
    const c = await computador();
    const { r } = await trazer(c, DO_NOTION, { tipo: "obra", obra: cadastrar(c, "Ética") });
    const [p] = paginas(c);
    c.anotacoes.mudarBlocos(p.codigo, [...p.blocos, { codigo: "adepois000000000", tipo: "texto", texto: [{ texto: "minha" }] }]);
    await desfazer(r);
    expect(texto(paginas(c)[0])).toEqual(["minha"]);
  });

  it("sem obra, a página guarda o título do Notion; e a mesma, trazida de novo, é reconhecida até depois de ganhar uma obra", async () => {
    const c = await computador();
    const { pagina } = await trazer(c, DO_NOTION, { tipo: "ninguem" });
    expect(paginas(c)[0].dono).toEqual({ tipo: "ninguem", titulo: TITULO });
    expect(jaEstaNasAnotacoes(pagina, { tipo: "ninguem" }, c.anotacoes.atual()!, [], deHoje(c))).toBe(true);
  });

  it("para um trabalho: o trecho de uma obra vai para a página dela e aparece aqui; o que já está lá não se repete", async () => {
    const dono = doTrabalho("TCC") as Extract<Destino, { tipo: "trabalho" }>["dono"];
    const c = await computador(new Map(), [{ arquivo: dono.arquivo, trabalho: { criadoEm: dono.criadoEm, nome: dono.nome } }]);
    cadastrar(c, "Ética");
    const md = "# TCC\n\n> Trecho dela (Silva, 2019, *Ética*, p. 3)\n\n> De ninguém\n";
    const { r } = await trazer(c, md, { tipo: "trabalho", dono });
    const daObra = () => paginas(c).find((p) => p.dono.tipo === "obra")!;
    expect(daObra().dono).toEqual({ tipo: "obra", obra: obraNaBiblioteca(c, "Ética") });
    expect(texto(daObra())).toEqual(["Trecho dela"]);
    expect(paginas(c).find((p) => p.dono.tipo === "trabalho")!.blocos.map((b) => b.tipo)).toEqual(["aparece", "citacao"]);
    await trazer(c, md, { tipo: "trabalho", dono });
    expect(texto(daObra())).toEqual(["Trecho dela"]);
    expect(r.ok).toBe(true);
  });

  it("a página da obra que não abriu fica de fora, e não nasce uma segunda", async () => {
    const c = await computador();
    const obraDela = cadastrar(c, "Ética");
    await trazer(c, DO_NOTION, { tipo: "obra", obra: obraDela });
    const outra = await computador(new Map([...c.disco].map(([a, t]) => [a, a.endsWith(".apudanotacoes") ? t.replace(/"versao": ?\d+/, '"versao": 999') : t])));
    expect(outra.anotacoes.problemas()).toHaveLength(1);
    const { r } = await trazer(outra, DO_NOTION, { tipo: "obra", obra: obraDela });
    expect(r.entrou).toMatchObject({ paginas: 0, anotacoes: 0, deFora: ["Ética"] });
    expect(paginas(outra)).toEqual([]);
  });
});
