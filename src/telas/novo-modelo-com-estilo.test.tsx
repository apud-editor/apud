// Parte 4b-4: "Novo modelo…" com o estilo da revista. A conta do .csl que a
// pessoa escolhe, a janela (marcação) e a criação do modelo (a partir do Em
// branco e de uma norma), até o modelo ser gravado e conferido pela loja.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { modelosDoNavegador } from "../arquivos/armazenamento";
import { CatalogoDoZotero, type FonteDoCatalogo, type IndiceDoCatalogo } from "../citacoes/catalogo";
import { comEstiloImportado, modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { brotliDecompressSync } from "node:zlib";
import { AVISO_DO_ESTILO_DA_REVISTA, descricaoDoAchado, estiloDeArquivo, resumoDoEstilo } from "./estilo-da-revista";
import { EscolhaDoEstilo, JanelaDoNovoModelo, NOME_DO_EM_BRANCO } from "./JanelaDoNovoModelo";
import { LojaDeModelos } from "./modelos-disponiveis";

vi.setConfig({ testTimeout: 60_000 });

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const todos = conferirModelos(doApud).map((r) => r.resolvido!);
const emBranco = todos.find((m) => m.identificacao.nome === NOME_DO_EM_BRANCO)!;
const prontos = todos.filter((m) => m.cadeia.length === 2);
const abnt = prontos.find((m) => m.identificacao.nome === "ABNT")!;

const indice = JSON.parse(readFileSync(join(raiz, "public", "catalogo", "indice.json"), "utf8")) as IndiceDoCatalogo;
const pacote = new Uint8Array(readFileSync(join(raiz, "public", "catalogo", "estilos.bin")));
const fonte: FonteDoCatalogo = { indice: async () => "", pacote: async () => pacote, descomprimir: async (b) => new Uint8Array(brotliDecompressSync(b)) };
const catalogo = new CatalogoDoZotero(indice, fonte);
const csl = (nome: string) => readFileSync(join(raiz, "testes", "estilos", nome), "utf8");

describe("o arquivo .csl escolhido na janela (4b-4)", () => {
  it("um estilo completo entra como está", async () => {
    const r = await estiloDeArquivo("apa.csl", csl("apa.csl"), catalogo);
    if (!r.ok) throw new Error(r.erro);
    expect(r.escolhido.origem).toBe("apa.csl");
    expect(r.escolhido.estilo.estilos).toHaveLength(1);
  });

  it("um estilo dependente leva o pai, achado no catálogo pelo endereço", async () => {
    const r = await estiloDeArquivo("rbce.csl", csl("dependentes/revista-brasileira-de-ciencias-do-esporte.csl"), catalogo);
    if (!r.ok) throw new Error(r.erro);
    expect(r.escolhido.estilo.estilos).toHaveLength(2);
    expect(resumoDoEstilo(r.escolhido.estilo)).toContain("Ciências do Esporte");
  });

  it("um dependente sem catálogo diz o que falta, e o que não é estilo é recusado", async () => {
    const sem = await estiloDeArquivo("rbce.csl", csl("dependentes/revista-brasileira-de-ciencias-do-esporte.csl"), null);
    expect(sem.ok).toBe(false);
    if (!sem.ok) expect(sem.erro).toMatch(/depende do estilo .*elsevier-vancouver-author-date/);
    const lixo = await estiloDeArquivo("carta.csl", "<carta>oi</carta>", catalogo);
    expect(lixo.ok).toBe(false);
    if (!lixo.ok) expect(lixo.erro).toContain("carta.csl");
    const grande = await estiloDeArquivo("g.csl", "x".repeat(2 * 1024 * 1024 + 1), catalogo);
    expect(grande.ok).toBe(false);
  });

  it("um estilo de notas é recusado explicando a parte Sistemas", async () => {
    const notas = indice.estilos.find((e) => e.f === "note" && !e.p)!;
    const r = await estiloDeArquivo("chicago-notas.csl", await catalogo.texto(notas), catalogo);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toMatch(/Sistemas/);
  });

  it("descreve o achado: como cita, idioma e sigla", () => {
    expect(descricaoDoAchado({ a: "x", t: "Revista X", f: "author-date", l: "pt-BR", c: "RX", b: 0, o: 0, n: 1 })).toBe("autor e data · pt-BR · RX");
    expect(descricaoDoAchado({ a: "x", t: "Revista X", b: 0, o: 0, n: 1 })).toBe("");
  });
});

describe("a janela Novo modelo (4b-4)", () => {
  const html = (base = abnt) =>
    renderToStaticMarkup(<JanelaDoNovoModelo bases={[...prontos, emBranco]} baseInicial={base} problema={() => undefined} aoCriar={async () => {}} aoCancelar={() => {}} abrirCatalogo={async () => catalogo} />);

  it("pede “Como citar” (14b-2): as formas da base, os estilos prontos e o de uma revista", () => {
    const h = html();
    expect(h).toContain("<legend>Como citar</legend>");
    for (const forma of ["Autor e data (ABNT)", "Numérico (ABNT)", "Vancouver", "IEEE", "O de uma revista"]) expect(h).toContain(`<span>${forma}</span>`);
    expect(h).not.toContain("Estilo das referências");
    expect(h).not.toContain("Importar um arquivo .csl");
  });

  it("na APA, “Como citar” não oferece o numérico da norma", () => {
    const h = html(prontos.find((m) => m.identificacao.nome === "APA")!);
    expect(h).toContain("Autor e data (APA)");
    expect(h).not.toContain("Numérico (APA)");
  });

  it("partindo do Em branco, continua o “Estilo das referências” (o Em branco não tem estilo)", () => {
    const h = html(emBranco);
    expect(h).toContain("Estilo das referências");
    expect(h).toContain("O da base");
    expect(h).toContain("O da revista");
  });

  it("com o Editor de modelo, o botão principal é “Criar e editar”, com “Só criar” ao lado (03/12/2026); sem ele, “Criar o modelo”", () => {
    const com = renderToStaticMarkup(
      <JanelaDoNovoModelo bases={prontos} baseInicial={abnt} problema={() => undefined} aoCriar={async () => {}} aoCancelar={() => {}} comEditar abrirCatalogo={async () => catalogo} />,
    );
    expect(com).toMatch(/Cancelar<\/button><button type="button" class="btn">Só criar<\/button><button type="submit" class="btn primario">Criar e editar<\/button>/);
    expect(html()).toContain('<button type="submit" class="btn primario">Criar o modelo</button>');
    expect(html()).not.toContain("Só criar");
  });

  it("oferece o Em branco como base, avisando que ele não tem estilo", () => {
    expect(html()).toContain("Em branco (sem estilo das referências)");
  });

  it("partindo do Em branco, o estilo da revista é obrigatório e a busca já aparece", () => {
    const h = html(emBranco);
    expect(h).toContain("o Em branco não tem");
    expect(h).toContain("Procurar a revista ou o estilo");
    expect(h).toContain("Importar um arquivo .csl…");
    expect(h).toContain("Só estilos em português");
  });

  it("a escolha de estilo mostra o estilo escolhido com o aviso da revista", () => {
    const r = renderToStaticMarkup(
      <EscolhaDoEstilo
        escolhido={{ origem: "catálogo do Zotero", estilo: { nome: "x.csl", ficha: { id: "i", titulo: "Revista X", formato: "numeric" }, estilos: [] } }}
        aoEscolher={() => {}}
        abrirCatalogo={async () => catalogo}
      />,
    );
    expect(r).toContain("Revista X");
    expect(r).toContain("citação numérico");
    expect(r).toContain(AVISO_DO_ESTILO_DA_REVISTA);
    expect(r).toContain("Tirar");
  });
});

class Memoria {
  private dados = new Map<string, string>();
  getItem = (k: string) => this.dados.get(k) ?? null;
  setItem = (k: string, v: string) => void this.dados.set(k, v);
  removeItem = (k: string) => void this.dados.delete(k);
  keys = () => [...this.dados.keys()];
}

describe("criar o modelo com o estilo da revista (4b-4)", () => {
  let loja: LojaDeModelos;
  beforeEach(() => {
    const m = new Memoria();
    (globalThis as { localStorage?: unknown }).localStorage = new Proxy(m, { ownKeys: () => m.keys(), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
    loja = new LojaDeModelos(modelosDoNavegador(), () => doApud, () => prontos);
  });

  it("a partir da ABNT, com o estilo de uma revista dependente do catálogo", async () => {
    const dep = catalogo.buscar("revista brasileira de ciencias do esporte").achados[0].estilo;
    const r = await catalogo.paraImportar(dep);
    if (!r.ok) throw new Error(r.erro);
    const criado = await loja.criar(comEstiloImportado(modeloAPartirDe(abnt, "RBCE"), r.estilo));
    expect(criado.resolvido).toBeDefined();
    expect(criado.modelo?.estilos?.length).toBe(2);
  });

  it("a partir do Em branco, com um estilo da APA", async () => {
    const r = await catalogo.paraImportar(catalogo.porId("apa")!);
    if (!r.ok) throw new Error(r.erro);
    const criado = await loja.criar(comEstiloImportado(modeloAPartirDe(emBranco, "Só o estilo"), r.estilo));
    expect(criado.resolvido?.cadeia.map((c) => c.nome)).toEqual(["Em branco", "Só o estilo"]);
  });
});
