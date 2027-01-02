// Parte 4a-4 (o arquivo para mandar): os dados da instituição no modelo (a
// logo na capa, decisão 5), o arquivo .apudmodelo com os modelos de cima
// (versão 3, decisão 6) e importar com conferência.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { imagemDoDisco } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { arquivosDasImagens } from "../conversor/elementos";
import { faixasDaFolha, faixasDoModelo } from "../forma/pecas";
import { documentoVazio, FIM_DA_ABERTURA, type Imagem } from "../documento/modelo";
import { trabalhoNovo } from "../telas/trabalho";
import { PROPRIEDADES_NOVAS_DA_R27O_7, PROPRIEDADES_NOVAS_DA_R27O_8 } from "./arquivo";
import { comCitacoesDe, comDadosDaInstituicao, escreverArquivoDeModelo, lerArquivoDeModelo, modeloAPartirDe, novaRevisao, VERSAO_DO_ARQUIVO_DE_MODELO } from "./arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "./conferir";
import { arquivoParaMandar, conferirModelosDaPessoa, dadosDaInstituicaoDoTrabalho, modelosDeCima, type ModeloDaPessoa } from "./da-pessoa";
import { propriedade } from "./elementos";
import { importarModelo, planejarImportacao } from "./importar";
import { aplicarMudancas, oQueMudou } from "./mudou";
import { normaDoTrabalho } from "./norma";
import type { Modelo, ValorNoModelo } from "./tipos";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const estilos = ["abnt.csl", "apa.csl"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", "estilos", nome), "utf8") }));
const doApudPeloNome = (nome: string) => conferirModelos(doApud).find((r) => r.resolvido?.identificacao.nome === nome)!.resolvido!;
const abnt = doApudPeloNome("ABNT");
const apa = doApudPeloNome("APA");
const LOGO: Imagem = imagemDoDisco(join(raiz, "testes", "trabalho-de-teste", "logo-universidade.png"), "logo-universidade.png");
const OUTRA_LOGO: Imagem = imagemDoDisco(join(raiz, "testes", "trabalho-de-teste", "fluxo-acolhimento.png"), "fluxo-acolhimento.png");

/** Um valor do modelo, lido pelo tipo da propriedade. */
function valor(elemento: string, nome: string, texto: string, de: string): ValorNoModelo {
  const lido = propriedade(elemento, nome)!.tipo.ler(texto, nome);
  if (!lido.ok) throw new Error(lido.erro);
  return { valor: lido.valor, texto: lido.texto, origem: "Manual da Universidade Y", situacao: { tipo: "confirmada" }, de };
}

/** O modelo de uma universidade, feito a partir da ABNT, com a logo no alto da capa e os dados da instituição. */
function daUniversidade(logo: Imagem = LOGO, codigo = "m-111111111111"): Modelo {
  const nome = "ABNT – Universidade Y";
  const m = modeloAPartirDe(abnt, nome, {
    codigo,
    data: "01/12/2026",
    diferencas: new Map([["abertura.capa", new Map([["peças do topo", valor("abertura.capa", "peças do topo", "logo, instituição, curso, autor", nome)]])]]),
  });
  return comDadosDaInstituicao(m, { instituicao: "Universidade Y", curso: " Psicologia ", cidade: "Itajaí", logo });
}

const arquivoDe = (m: Modelo): Arquivo => ({ nome: `${m.identificacao.nome}.apudmodelo`, conteudo: escreverArquivoDeModelo(m) });
const resolvidoDe = (...modelos: Modelo[]) => {
  const r = conferirModelosDaPessoa(doApud, modelos.map(arquivoDe));
  return (id: string) => {
    const achado = r.find((x) => x.modelo?.identificacao.id === id);
    if (!achado?.resolvido) throw new Error(achado?.mensagens.map((m) => m.texto).join("; ") ?? `não achei ${id}`);
    return achado.resolvido;
  };
};

describe("os dados da instituição no modelo (decisão 5)", () => {
  const m = daUniversidade();

  it("ficam no arquivo do modelo (versão 4), com a logo inteira, e voltam iguais", () => {
    expect(VERSAO_DO_ARQUIVO_DE_MODELO).toBe(31);
    const json = JSON.parse(escreverArquivoDeModelo(m));
    expect(json.modelo.dadosDaInstituicao).toEqual({ instituicao: "Universidade Y", curso: "Psicologia", cidade: "Itajaí", logo: LOGO });
    const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
    expect(lido.ok && lido.modelo.dadosDaInstituicao).toEqual(m.dadosDaInstituicao);
  });

  it("uma logo estragada recusa o arquivo, explicando", () => {
    const json = JSON.parse(escreverArquivoDeModelo(m));
    json.modelo.dadosDaInstituicao.logo.dados = "não é base64";
    expect(lerArquivoDeModelo(JSON.stringify(json))).toEqual({ ok: false, erro: "o modelo está estragado: a logo da instituição está estragada" });
  });

  it("um modelo de baixo herda os dados e muda só o que escreve", () => {
    const deCima = resolvidoDe(m)(m.identificacao.id);
    const curso = comDadosDaInstituicao(modeloAPartirDe(deCima, "Curso de Psicologia", { codigo: "m-222222222222", data: "01/12/2026" }), { curso: "Psicologia Clínica" });
    const somado = resolvidoDe(m, curso)("m-222222222222");
    expect(somado.dadosDaInstituicao).toEqual({ instituicao: "Universidade Y", curso: "Psicologia Clínica", cidade: "Itajaí", logo: LOGO });
  });

  it("a capa do modelo pede a logo: ela sai no alto, com a imagem do modelo", () => {
    const r = resolvidoDe(m)(m.identificacao.id);
    expect(faixasDoModelo(r, "capa").topo[0]).toEqual({ tipo: "logo", imagem: LOGO.id });
    // Sem logo no modelo, a peça não sai (e o resto da faixa fica igual).
    const semLogo = { ...r, dadosDaInstituicao: { instituicao: "Universidade Y" } };
    expect(faixasDoModelo(semLogo, "capa").topo.map((p) => (p.tipo === "dado" ? p.campo : p.tipo))).toEqual(["instituicao", "curso", "autores"]);
    const doc = trabalhoNovo({ dados: { ...documentoVazio().dados, titulo: "Teste", autores: ["Ana"] }, resumo: null }, r).documento;
    const norma = normaDoTrabalho(r, estilos);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { csl: norma.csl });
    expect(typst).toContain(`image("/imagens/0-${LOGO.id}.png", width: 3cm)`);
    expect(arquivosDasImagens(doc, norma.modelo).map((a) => a.caminho)).toEqual([`/imagens/0-${LOGO.id}.png`]);
    // Sem o modelo, a imagem não vai (a logo é do modelo, e não do trabalho).
    expect(arquivosDasImagens(doc)).toEqual([]);
  });

  it("um trabalho novo recebe o nome da instituição, o curso e a cidade, sem trocar o que a pessoa escreveu", () => {
    const r = resolvidoDe(m)(m.identificacao.id);
    const dados = trabalhoNovo({ dados: { ...documentoVazio().dados, titulo: "Teste", autores: ["Ana"], cidade: "Florianópolis" }, resumo: null }, r).documento.dados;
    expect([dados.instituicao, dados.curso, dados.cidade]).toEqual(["Universidade Y", "Psicologia", "Florianópolis"]);
  });

  it("a cópia do modelo no trabalho leva a logo (.apud versão 24): abre igual sem o modelo", () => {
    const r = resolvidoDe(m)(m.identificacao.id);
    const t = trabalhoNovo({ dados: { ...documentoVazio().dados, titulo: "Teste", autores: ["Ana"] }, resumo: null }, r);
    const texto = escreverArquivo(t);
    expect(JSON.parse(texto).versao).toBe(73);
    expect(JSON.parse(texto).modelo.dadosDaInstituicao.logo.id).toBe(LOGO.id);
    expect(JSON.parse(texto).documento.imagens).toEqual([]);
    const lido = lerArquivo(texto, () => undefined);
    if (!lido.ok) throw new Error(lido.erro);
    const antes = normaDoTrabalho(r, estilos);
    const depois = normaDoTrabalho(lido.trabalho.modelo, estilos);
    expect(documentoParaTypstComLista(lido.trabalho.documento, depois.modelo, { csl: depois.csl })).toBe(documentoParaTypstComLista(t.documento, antes.modelo, { csl: antes.csl }));
  });

  it("duas logos (R27o-4): vão no arquivo do modelo e no trabalho, e saem na mesma linha, a segunda com a largura dela", () => {
    const m = comDadosDaInstituicao(daUniversidade(), { logo: LOGO, segundaLogo: OUTRA_LOGO });
    m.diferencas.get("abertura.capa")!.set("peças do topo", valor("abertura.capa", "peças do topo", "logo, segunda logo, instituição", "ABNT – Universidade Y"));
    const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.dadosDaInstituicao).toEqual({ logo: LOGO, segundaLogo: OUTRA_LOGO });
    const r = resolvidoDe(lido.modelo)(m.identificacao.id);
    expect(faixasDoModelo(r, "capa").topo.slice(0, 2)).toEqual([{ tipo: "logo", imagem: LOGO.id }, { tipo: "logo", imagem: OUTRA_LOGO.id, aoLado: true }]);
    const estragado = JSON.parse(escreverArquivoDeModelo(m));
    estragado.modelo.dadosDaInstituicao.segundaLogo.dados = "não é base64";
    expect(lerArquivoDeModelo(JSON.stringify(estragado))).toEqual({ ok: false, erro: "o modelo está estragado: a segunda logo da instituição está estragada" });
  });

  it("a logo nova da instituição não troca a que a pessoa pôs à direita, e cada uma se aceita ou se recusa sozinha (R27o-4)", () => {
    const antes = resolvidoDe(daUniversidade())(daUniversidade().identificacao.id);
    const nova = comDadosDaInstituicao(daUniversidade(OUTRA_LOGO), { logo: OUTRA_LOGO, segundaLogo: LOGO });
    const agora = resolvidoDe(novaRevisao(nova, "as duas logos"))(nova.identificacao.id);
    expect(oQueMudou(antes, agora)!.perguntar.map((m) => m.chave)).toEqual(["logo", "segundaLogo"]);
    const soALogo = aplicarMudancas(antes, agora, ["logo"]);
    expect([soALogo.dadosDaInstituicao?.logo?.id, soALogo.dadosDaInstituicao?.segundaLogo, soALogo.recusadas]).toEqual([OUTRA_LOGO.id, undefined, [{ segundaLogo: LOGO.id }]]);
    // A capa que a pessoa arrumou, com a dela à direita, fica como está: as duas imagens são do trabalho.
    const minhas = { topo: [{ tipo: "logo" as const, imagem: LOGO.id }, { tipo: "logo" as const, imagem: "a-minha", aoLado: true as const }], meio: [], pe: [] };
    expect(faixasDaFolha(soALogo, "capa", minhas).topo).toEqual(minhas.topo);
  });

  it("o \"Salvar como modelo\" acha os dados da instituição no trabalho, com a logo da capa", () => {
    const doc = documentoVazio();
    doc.dados = { ...doc.dados, instituicao: "Universidade Z", cidade: "Blumenau" };
    doc.imagens = [LOGO];
    doc.blocos = [{ tipo: "capa", linhas: [{ tipo: "logo", imagem: LOGO.id, faixa: "topo" }] }, { ...FIM_DA_ABERTURA }, ...doc.blocos.filter((b) => !(b.tipo === "titulo" && "repetido" in b))];
    expect(dadosDaInstituicaoDoTrabalho(doc)).toEqual({ instituicao: "Universidade Z", cidade: "Blumenau", logo: LOGO });
    // R27o-4: com outra ao lado, as duas vão.
    doc.imagens.push(OUTRA_LOGO);
    const capa = doc.blocos[0] as { linhas: object[] };
    capa.linhas.push({ tipo: "logo", imagem: OUTRA_LOGO.id, aoLado: true, faixa: "topo" });
    expect(dadosDaInstituicaoDoTrabalho(doc)).toMatchObject({ logo: LOGO, segundaLogo: OUTRA_LOGO });
    expect(dadosDaInstituicaoDoTrabalho(documentoVazio())).toBeUndefined();
  });

  it("o modelo mudou a logo: a pessoa decide; recusada, a capa fica com a de antes e não pergunta de novo", () => {
    const antes = resolvidoDe(m)(m.identificacao.id);
    const agora = resolvidoDe(novaRevisao(daUniversidade(OUTRA_LOGO), "a logo nova da universidade"))(m.identificacao.id);
    const mudou = oQueMudou(antes, agora)!;
    expect(mudou.perguntar).toEqual([{ tipo: "logo", chave: "logo", antes: { id: LOGO.id, nome: "logo-universidade.png" }, depois: { id: OUTRA_LOGO.id, nome: "fluxo-acolhimento.png" }, quem: "ABNT – Universidade Y" }]);
    const recusada = aplicarMudancas(antes, agora, []);
    expect(recusada.dadosDaInstituicao?.logo?.id).toBe(LOGO.id);
    expect(recusada.recusadas).toEqual([{ logo: OUTRA_LOGO.id }]);
    const t: Trabalho = { nome: "T", modelo: recusada, ajustes: {}, criadoEm: "", modificadoEm: "", documento: documentoVazio() };
    const lido = lerArquivo(escreverArquivo(t), () => undefined);
    expect(lido.ok && oQueMudou(lido.trabalho.modelo, agora)).toBeUndefined();
    expect(aplicarMudancas(antes, agora, ["logo"]).dadosDaInstituicao?.logo?.id).toBe(OUTRA_LOGO.id);
  });
});

describe("a imagem de fundo no modelo (3n-1a, ideia 25)", () => {
  const PAPEL: Imagem = { ...OUTRA_LOGO, nome: "papel-timbrado.png" };
  const comFundo = (fundo?: Imagem) => {
    const m = daUniversidade();
    return comDadosDaInstituicao(m, { ...m.dadosDaInstituicao, ...(fundo ? { imagemDeFundo: fundo } : {}) });
  };

  it("fica no arquivo do modelo (desde a versão 13), inteira como a logo, e volta igual; estragada, o arquivo é recusado", () => {
    const m = comFundo(PAPEL);
    const json = JSON.parse(escreverArquivoDeModelo(m));
    expect(json.versao).toBe(VERSAO_DO_ARQUIVO_DE_MODELO);
    expect(json.modelo.dadosDaInstituicao).toEqual({ instituicao: "Universidade Y", curso: "Psicologia", cidade: "Itajaí", logo: LOGO, imagemDeFundo: PAPEL });
    const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
    expect(lido.ok && lido.modelo.dadosDaInstituicao).toEqual(m.dadosDaInstituicao);
    json.modelo.dadosDaInstituicao.imagemDeFundo.dados = "não é base64";
    expect(lerArquivoDeModelo(JSON.stringify(json))).toEqual({ ok: false, erro: "o modelo está estragado: a imagem de fundo do modelo está estragada" });
  });

  it("a cópia do modelo no trabalho leva a imagem: o PDF sai igual sem o modelo, com a imagem entre as do trabalho", () => {
    const r = resolvidoDe(comFundo(PAPEL))("m-111111111111");
    const t = trabalhoNovo({ dados: { ...documentoVazio().dados, titulo: "Teste", autores: ["Ana"] }, resumo: null }, r);
    const texto = escreverArquivo(t);
    expect(JSON.parse(texto).modelo.dadosDaInstituicao.imagemDeFundo.id).toBe(PAPEL.id);
    const lido = lerArquivo(texto, () => undefined);
    if (!lido.ok) throw new Error(lido.erro);
    const ajustes = { "Página › imagem de fundo": "todas as páginas" };
    const antes = normaDoTrabalho(r, estilos, ajustes);
    const depois = normaDoTrabalho(lido.trabalho.modelo, estilos, ajustes);
    const codigo = documentoParaTypstComLista(lido.trabalho.documento, depois.modelo, { csl: depois.csl });
    expect(codigo).toContain("background: ");
    expect(codigo).toBe(documentoParaTypstComLista(t.documento, antes.modelo, { csl: antes.csl }));
    expect(arquivosDasImagens(lido.trabalho.documento, depois.modelo).map((a) => a.caminho)).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`${PAPEL.id}\\.png$`))]));
  });

  it("o modelo pôs a imagem de fundo: a pessoa decide; recusada, fica sem e não pergunta de novo", () => {
    const antes = resolvidoDe(comFundo())("m-111111111111");
    const agora = resolvidoDe(novaRevisao(comFundo(PAPEL), "o papel timbrado da universidade"))("m-111111111111");
    const mudou = oQueMudou(antes, agora)!;
    expect(mudou.perguntar).toEqual([{ tipo: "logo", chave: "imagemDeFundo", depois: { id: PAPEL.id, nome: "papel-timbrado.png" }, quem: "ABNT – Universidade Y" }]);
    const recusada = aplicarMudancas(antes, agora, []);
    expect(recusada.dadosDaInstituicao?.imagemDeFundo).toBeUndefined();
    expect(recusada.dadosDaInstituicao?.logo?.id).toBe(LOGO.id);
    expect(recusada.recusadas).toEqual([{ imagemDeFundo: PAPEL.id }]);
    const t: Trabalho = { nome: "T", modelo: recusada, ajustes: {}, criadoEm: "", modificadoEm: "", documento: documentoVazio() };
    const lido = lerArquivo(escreverArquivo(t), () => undefined);
    expect(lido.ok && oQueMudou(lido.trabalho.modelo, agora)).toBeUndefined();
    expect(aplicarMudancas(antes, agora, ["imagemDeFundo"]).dadosDaInstituicao?.imagemDeFundo?.id).toBe(PAPEL.id);
  });
});

/** Três níveis da pessoa: Universidade Y (da ABNT) › Curso (de Y) › Revista do curso (de Curso, com as citações de uma APA da pessoa). */
function tresNiveis() {
  const universidade = daUniversidade();
  const curso = modeloAPartirDe(resolvidoDe(universidade)(universidade.identificacao.id), "Curso de Psicologia", { codigo: "m-222222222222", data: "01/12/2026" });
  const apaDaPessoa = modeloAPartirDe(apa, "APA da Ana", { codigo: "m-333333333333", data: "01/12/2026" });
  const r = resolvidoDe(universidade, curso, apaDaPessoa);
  const revista = comCitacoesDe(modeloAPartirDe(r(curso.identificacao.id), "Revista do curso", { codigo: "m-444444444444", data: "01/12/2026" }), r(apaDaPessoa.identificacao.id));
  const todos = [universidade, curso, apaDaPessoa, revista];
  const daPessoa: ModeloDaPessoa[] = conferirModelosDaPessoa(doApud, todos.map(arquivoDe));
  return { universidade, curso, apaDaPessoa, revista, todos, daPessoa };
}

/** Uma pasta de modelos na memória, como a do programa. */
function pastaNaMemoria(inicial: Arquivo[] = []) {
  const arquivos = new Map(inicial.map((a) => [a.nome, a.conteudo]));
  return {
    arquivos,
    lista: (): Arquivo[] => [...arquivos].map(([nome, conteudo]) => ({ nome, conteudo })),
    async criar(nome: string, conteudo: string) {
      let arquivo = `${nome}.apudmodelo`;
      for (let i = 2; arquivos.has(arquivo); i++) arquivo = `${nome} (${i}).apudmodelo`;
      arquivos.set(arquivo, conteudo);
      return arquivo;
    },
    async salvar(arquivo: string, conteudo: string) {
      if (!arquivos.has(arquivo)) throw new Error(`não há ${arquivo}`);
      arquivos.set(arquivo, conteudo);
    },
  };
}

describe("o arquivo para mandar a outra pessoa (decisão 6)", () => {
  it("leva os modelos da pessoa de onde ele vem (também o das citações), de cima para baixo, sem os do Apud", () => {
    const { revista, daPessoa } = tresNiveis();
    expect(modelosDeCima(revista, daPessoa).map((m) => m.identificacao.nome)).toEqual(["ABNT – Universidade Y", "Curso de Psicologia", "APA da Ana"]);
    const json = JSON.parse(arquivoParaMandar(revista, daPessoa));
    expect(json.modelo.id).toBe("m-444444444444");
    expect(json.deCima.map((m: { nome: string }) => m.nome)).toEqual(["ABNT – Universidade Y", "Curso de Psicologia", "APA da Ana"]);
    // A logo vai junto, no modelo que a tem.
    expect(json.deCima[0].dadosDaInstituicao.logo.id).toBe(LOGO.id);
    const lido = lerArquivoDeModelo(JSON.stringify(json));
    expect(lido.ok && lido.deCima.map((m) => m.identificacao.id)).toEqual(["m-111111111111", "m-222222222222", "m-333333333333"]);
  });

  it("um modelo feito direto de um modelo do Apud vai sozinho", () => {
    const u = daUniversidade();
    expect(JSON.parse(arquivoParaMandar(u, conferirModelosDaPessoa(doApud, [arquivoDe(u)]))).deCima).toBeUndefined();
  });
});

describe("importar com conferência", () => {
  it("numa pasta vazia: entram o modelo e os de cima, cada um no próprio arquivo, e o modelo funciona", async () => {
    const { revista, daPessoa } = tresNiveis();
    const r = planejarImportacao(arquivoParaMandar(revista, daPessoa), doApud, []);
    if (!r.ok) throw new Error(r.erro);
    expect([...r.plano.deCima, r.plano.principal].map((d) => d.acao.tipo)).toEqual(["novo", "novo", "novo", "novo"]);
    expect(r.plano.avisos).toEqual([]);
    const pasta = pastaNaMemoria();
    expect(await importarModelo(r.plano, pasta)).toEqual(["ABNT – Universidade Y.apudmodelo", "Curso de Psicologia.apudmodelo", "APA da Ana.apudmodelo", "Revista do curso.apudmodelo"]);
    const conferidos = conferirModelosDaPessoa(doApud, pasta.lista());
    expect(conferidos.map((c) => c.mensagens)).toEqual([[], [], [], []]);
    const final = conferidos.find((c) => c.modelo?.identificacao.id === "m-444444444444")!.resolvido!;
    expect(final.dadosDaInstituicao?.logo?.id).toBe(LOGO.id);
    expect(final.valores.get("citacoes")?.get("estilo csl")?.texto).toBe("apa.csl");
  });

  it("recusa, explicando, o arquivo estragado, de um Apud mais novo, ou que não é um modelo", () => {
    const u = arquivoDe(daUniversidade()).conteudo;
    expect(planejarImportacao("{ quebrado", doApud, [])).toEqual({ ok: false, erro: "não deu para importar o modelo: o arquivo do modelo está estragado (o texto está incompleto ou foi alterado)." });
    const novo = JSON.parse(u);
    novo.versao = VERSAO_DO_ARQUIVO_DE_MODELO + 1;
    expect(planejarImportacao(JSON.stringify(novo), doApud, [])).toEqual({ ok: false, erro: "não deu para importar o modelo: este modelo foi feito numa versão mais nova do Apud Editor. Atualize o programa para usá-lo." });
    expect(planejarImportacao(JSON.stringify({ formato: "apud", versao: 22 }), doApud, [])).toEqual({ ok: false, erro: "não deu para importar o modelo: o arquivo não é um modelo do Apud Editor." });
  });

  it("falta um modelo de cima (um arquivo sem os de cima): recusa, dizendo qual", () => {
    const { curso } = tresNiveis();
    expect(planejarImportacao(escreverArquivoDeModelo(curso), doApud, [])).toEqual({
      ok: false,
      erro: "falta o modelo “ABNT – Universidade Y” (revisão 1), de onde este vem. Peça a quem mandou o arquivo de novo.",
    });
  });

  it("com o nome de um modelo do Apud: recusa, explicando", () => {
    const comNome = { ...daUniversidade(), identificacao: { ...daUniversidade().identificacao, nome: "ABNT" } };
    const r = planejarImportacao(escreverArquivoDeModelo(comNome), doApud, []);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toMatch(/já existe um modelo chamado “ABNT”/);
  });

  it("o mesmo modelo, igual: nada a gravar", async () => {
    const u = daUniversidade();
    const pasta = pastaNaMemoria([arquivoDe(u)]);
    const r = planejarImportacao(escreverArquivoDeModelo(u), doApud, pasta.lista());
    if (!r.ok) throw new Error(r.erro);
    expect(r.plano.principal.acao).toEqual({ tipo: "jaTem", arquivo: "ABNT – Universidade Y.apudmodelo" });
    expect(r.plano.avisos).toEqual(["Você já tem o modelo “ABNT – Universidade Y”, igual a este: nada muda na sua pasta."]);
    await importarModelo(r.plano, pasta);
    expect(pasta.arquivos.size).toBe(1);
  });

  it("o recebido é uma revisão mais nova: oferece atualizar o seu; sem atualizar, entra como cópia", async () => {
    const u = daUniversidade();
    const nova = novaRevisao(daUniversidade(OUTRA_LOGO), "a logo nova");
    const pasta = pastaNaMemoria([arquivoDe(u)]);
    const sim = planejarImportacao(escreverArquivoDeModelo(nova), doApud, pasta.lista());
    if (!sim.ok) throw new Error(sim.erro);
    expect(sim.plano.atualiza).toBe(true);
    expect(sim.plano.principal.acao).toEqual({ tipo: "atualizar", arquivo: "ABNT – Universidade Y.apudmodelo", revisaoNaPasta: 1 });
    expect(sim.plano.avisos).toEqual(["O seu modelo “ABNT – Universidade Y” passa da revisão 1 para a 2. Os trabalhos feitos com ele vão mostrar o que mudou."]);
    const nao = planejarImportacao(escreverArquivoDeModelo(nova), doApud, pasta.lista(), { atualizar: false });
    if (!nao.ok) throw new Error(nao.erro);
    expect(nao.plano.principal.acao.tipo).toBe("copia");
    expect(nao.plano.principal.final.identificacao.nome).toBe("ABNT – Universidade Y (recebido)");
    await importarModelo(sim.plano, pasta);
    const lido = lerArquivoDeModelo(pasta.arquivos.get("ABNT – Universidade Y.apudmodelo")!);
    expect(lido.ok && lido.modelo.identificacao.revisao).toBe(2);
  });

  it("o nome é o de outro modelo da pessoa: entra com “(recebido)” no nome, com aviso, e trazido de novo é o mesmo (R17e)", async () => {
    const meu = daUniversidade();
    const deOutra = daUniversidade(OUTRA_LOGO, "m-999999999999");
    const curso = modeloAPartirDe(resolvidoDe(deOutra)(deOutra.identificacao.id), "Curso", { codigo: "m-888888888888", data: "01/12/2026" });
    const mandado = arquivoParaMandar(curso, conferirModelosDaPessoa(doApud, [deOutra, curso].map(arquivoDe)));
    const pasta = pastaNaMemoria([arquivoDe(meu)]);
    const r = planejarImportacao(mandado, doApud, pasta.lista());
    if (!r.ok) throw new Error(r.erro);
    const novo = "ABNT – Universidade Y (recebido)";
    expect(r.plano.deCima[0].acao).toEqual({ tipo: "novo" });
    expect(r.plano.deCima[0].final.identificacao).toMatchObject({ id: "m-999999999999", nome: novo });
    expect(r.plano.principal.final.identificacao.herdaDe).toMatchObject({ id: "m-999999999999", nome: novo });
    expect(r.plano.avisos).toEqual([`Você já tem outro modelo chamado “ABNT – Universidade Y”: o recebido entra como “${novo}”.`]);
    await importarModelo(r.plano, pasta);
    expect(conferirModelosDaPessoa(doApud, pasta.lista()).every((c) => c.resolvido)).toBe(true);
    const deNovo = planejarImportacao(escreverArquivoDeModelo(deOutra), doApud, pasta.lista());
    expect(deNovo.ok && deNovo.plano.principal.acao.tipo).toBe("jaTem");
    // E o arquivo inteiro, com o que veio junto: o de baixo aponta para o nome que o de cima tem aqui, e continua o mesmo.
    const oArquivo = planejarImportacao(mandado, doApud, pasta.lista());
    expect(oArquivo.ok && [...oArquivo.plano.deCima, oArquivo.plano.principal].map((d) => d.acao.tipo)).toEqual(["jaTem", "jaTem"]);
    // Uma revisão nova dele atualiza o que entrou, com o nome que ele tem aqui.
    const nova = planejarImportacao(escreverArquivoDeModelo(novaRevisao(deOutra, "outra")), doApud, pasta.lista());
    expect(nova.ok && [nova.plano.principal.acao.tipo, nova.plano.principal.final.identificacao.nome]).toEqual(["atualizar", novo]);
    expect(nova.ok && nova.plano.avisos).toEqual([`O seu modelo “${novo}” passa da revisão 1 para a 2. Os trabalhos feitos com ele vão mostrar o que mudou.`]);
  });

  it("o recebido é mais velho: entra como cópia, com outro código, e os que vieram junto passam a apontar para ela", async () => {
    const { revista, daPessoa, universidade } = tresNiveis();
    const mandado = arquivoParaMandar(revista, daPessoa);
    // Quem recebe já tem a Universidade Y, numa revisão mais nova.
    const minha = novaRevisao(universidade, "a minha revisão");
    const pasta = pastaNaMemoria([arquivoDe(minha)]);
    const r = planejarImportacao(mandado, doApud, pasta.lista());
    if (!r.ok) throw new Error(r.erro);
    const [u, curso] = r.plano.deCima;
    expect(u.acao).toEqual({ tipo: "copia", arquivo: "ABNT – Universidade Y.apudmodelo", revisaoNaPasta: 2, motivo: "mais velho" });
    expect(u.final.identificacao.nome).toBe("ABNT – Universidade Y (recebido)");
    expect(u.final.identificacao.id).not.toBe("m-111111111111");
    expect(curso.final.identificacao.herdaDe).toEqual({ id: u.final.identificacao.id, nome: "ABNT – Universidade Y (recebido)", revisao: 1 });
    expect(r.plano.avisos).toEqual(["Você já tem o modelo “ABNT – Universidade Y”, e o seu está numa revisão mais nova (2): o recebido entra como “ABNT – Universidade Y (recebido)”, sem mexer no seu."]);
    await importarModelo(r.plano, pasta);
    expect(pasta.arquivos.size).toBe(5);
    const conferidos = conferirModelosDaPessoa(doApud, pasta.lista());
    expect(conferidos.every((c) => c.resolvido)).toBe(true);
    // O seu continua como estava.
    const seu = lerArquivoDeModelo(pasta.arquivos.get("ABNT – Universidade Y.apudmodelo")!);
    expect(seu.ok && seu.modelo.identificacao.revisao).toBe(2);
  });

  it("feito sobre uma revisão da ABNT mais nova que a deste Apud: entra, com um aviso", () => {
    const u = daUniversidade();
    const maisNova = { ...u, identificacao: { ...u.identificacao, herdaDe: { ...u.identificacao.herdaDe!, revisao: abnt.identificacao.revisao + 2 } } };
    const r = planejarImportacao(escreverArquivoDeModelo(maisNova), doApud, []);
    if (!r.ok) throw new Error(r.erro);
    expect(r.plano.avisos).toEqual([
      `O modelo “ABNT – Universidade Y” foi feito sobre a revisão ${abnt.identificacao.revisao + 2} de ABNT, mais nova que a deste programa (revisão ${abnt.identificacao.revisao}). Atualize o programa; até lá, ele pode sair um pouco diferente.`,
    ]);
  });
});

describe("o modelo de uma revista da versão 7 do .apudmodelo (5g-2)", () => {
  // Gravado pelo escreverArquivoDeModelo do Apud da 5g-1 (main em eaa6228, 06/12/2026), antes de a 5g-2
  // subir a versão do arquivo de modelo: um modelo da pessoa feito a partir da APA, com uma regra de citação mudada.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "apa-revista-versao-7.apudmodelo"), "utf8");

  it("abre como está, com a regra da pessoa e preso à APA de antes", () => {
    expect(JSON.parse(texto).versao).toBe(7);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.identificacao).toMatchObject({ nome: "APA – Revista de Psicologia", herdaDe: { nome: "APA", revisao: 25 } });
    expect(lido.modelo.diferencas.get("citacoes")?.get("citação, sigla da instituição")?.texto).toBe("apresentar na primeira citação");
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO });
  });

  it("resolve sobre a APA de agora", () => {
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).identificacao.nome).toBe("APA – Revista de Psicologia");
  });
});

describe("o modelo da turma, da versão 21 do .apudmodelo (R27a-1)", () => {
  // Gravado pelo escreverArquivoDeModelo do Apud da R26b (main em fc7402b), antes de a R27a-1 ligar as equações: um
  // modelo da pessoa feito a partir da ABNT, com a letra das partes da figura, que é da versão 21.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-21.apudmodelo"), "utf8");

  it("abre como está, com as equações da ABNT de agora, e volta igual", () => {
    expect(JSON.parse(texto).versao).toBe(21);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.diferencas.get("ilustracoes.figura")?.get("letra das partes")?.texto).toBe("A maiúscula");
    expect(resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).valores.get("equacoes")?.get("equação nova")?.texto).toBe("com número");
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO });
  });

  it("um modelo com uma opção das equações volta igual", () => {
    const m = modeloAPartirDe(abnt, "Colchetes", { codigo: "m-222222222222", data: "30/12/2026", diferencas: new Map([["equacoes", new Map([["forma do número", valor("equacoes", "forma do número", "[1]", "Colchetes")]])]]) });
    const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.diferencas.get("equacoes")?.get("forma do número")?.texto).toBe("[1]");
  });
});

describe("o modelo da turma, da versão 22 do .apudmodelo (R27a-2)", () => {
  // O da 21, com as opções das equações da R27a-1 em uso, gravado antes de a R27a-2 subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-22.apudmodelo"), "utf8");

  it("abre como está, com o recuo depois da equação da ABNT de agora, e volta igual", () => {
    expect(JSON.parse(texto).versao).toBe(22);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    const equacoes = resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).valores.get("equacoes");
    expect(["forma do número", "na referência", "parágrafo depois da equação"].map((x) => equacoes?.get(x)?.texto)).toEqual(["[1]", "equação (3)", "sem recuo quando começa com letra minúscula"]);
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO });
  });
});

describe("o modelo da turma, da versão 23 do .apudmodelo (R27c)", () => {
  // O da 22, com o recuo depois da equação em uso, gravado antes de a R27c subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-23.apudmodelo"), "utf8");

  it("abre como está, com as opções dos teoremas da ABNT de agora, e volta igual", () => {
    expect(JSON.parse(texto).versao).toBe(23);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    const enunciados = resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).valores.get("enunciados");
    expect(["contagem", "numeração", "texto do teorema", "depois do número", "fim da demonstração"].map((x) => enunciados?.get(x)?.texto)).toEqual(["uma só para todos", "sequência", "itálico", "ponto", "□"]);
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO });
  });

  it("um modelo com as opções dos teoremas volta igual, também sem nenhum tipo sem número", () => {
    for (const semNumero of ["Exemplo, Observação", "nenhuma"]) {
      const m = modeloAPartirDe(abnt, "Teoremas", { codigo: "m-222222222222", data: "30/12/2026", diferencas: new Map([["enunciados", new Map([["tipos sem número", valor("enunciados", "tipos sem número", semNumero, "Teoremas")], ["fim da demonstração", valor("enunciados", "fim da demonstração", "C.Q.D.", "Teoremas")]])]]) });
      const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
      if (!lido.ok) throw new Error(lido.erro);
      const enunciados = lido.modelo.diferencas.get("enunciados");
      expect([enunciados?.get("tipos sem número")?.texto, enunciados?.get("fim da demonstração")?.texto]).toEqual([semNumero, "C.Q.D."]);
    }
  });
});

describe("o modelo da turma, da versão 24 do .apudmodelo (R27d-1)", () => {
  // O da 23, com as opções dos teoremas em uso, gravado antes de a R27d-1 subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-24.apudmodelo"), "utf8");

  it("abre como está, com as opções do código da ABNT de agora, e volta igual", () => {
    expect(JSON.parse(texto).versao).toBe(24);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    const codigo = resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).valores.get("ilustracoes.codigo");
    expect(["rótulo", "destaque do código"].map((x) => codigo?.get(x)?.texto)).toEqual(["Código", "negrito e itálico"]);
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO });
  });

  it("um modelo com o destaque colorido volta igual", () => {
    const m = modeloAPartirDe(abnt, "Colorido", { codigo: "m-333333333333", data: "31/12/2026", diferencas: new Map([["ilustracoes.codigo", new Map([["destaque do código", valor("ilustracoes.codigo", "destaque do código", "colorido", "Colorido")]])]]) });
    const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.diferencas.get("ilustracoes.codigo")?.get("destaque do código")?.texto).toBe("colorido");
  });
});

describe("o modelo da turma, da versão 25 do .apudmodelo (R27d-2)", () => {
  // O da 24, com o destaque do código em uso, gravado antes de a R27d-2 subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-25.apudmodelo"), "utf8");

  it("abre como está, com as opções do algoritmo da ABNT de agora, e volta igual", () => {
    expect(JSON.parse(texto).versao).toBe(25);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    const algoritmo = resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).valores.get("ilustracoes.algoritmo");
    expect(["rótulo", "fim dos blocos"].map((x) => algoritmo?.get(x)?.texto)).toEqual(["Algoritmo", "só o traço"]);
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO });
  });

  it("um modelo com o fim dos blocos escrito volta igual", () => {
    const m = modeloAPartirDe(abnt, "Com fim", { codigo: "m-333333333333", data: "31/12/2026", diferencas: new Map([["ilustracoes.algoritmo", new Map([["fim dos blocos", valor("ilustracoes.algoritmo", "fim dos blocos", "escrito", "Com fim")]])]]) });
    const lido = lerArquivoDeModelo(escreverArquivoDeModelo(m));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.diferencas.get("ilustracoes.algoritmo")?.get("fim dos blocos")?.texto).toBe("escrito");
  });
});

describe("o modelo da turma, da versão 28 do .apudmodelo (R27o-5)", () => {
  // O da 27, com o título das referências sublinhado, gravado antes de a R27o-5 subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-28.apudmodelo"), "utf8");
  const NOVAS = ["estilo, título do livro", "estilo, nome da revista, destaque"];
  const abrir = (j: unknown) => {
    const lido = lerArquivoDeModelo(JSON.stringify(j));
    if (!lido.ok) throw new Error(lido.erro);
    return lido;
  };

  it("o destaque do título vira a opção do livro e a da revista, e o resto volta igual", () => {
    const antes = JSON.parse(texto);
    expect(antes.versao).toBe(28);
    const { "referências, destaque do título": destaque, ...resto } = antes.modelo.valores.citacoes;
    expect(destaque.valor).toBe("sublinhado");
    const depois = JSON.parse(escreverArquivoDeModelo(abrir(antes).modelo));
    const nova = { ...destaque, origem: `${destaque.origem} (só no estilo da ABNT)`, situacao: "ajustável" };
    expect(depois).toEqual({ ...antes, versao: VERSAO_DO_ARQUIVO_DE_MODELO, modelo: { ...antes.modelo, valores: { ...antes.modelo.valores, citacoes: { ...resto, [NOVAS[0]]: nova, [NOVAS[1]]: nova } } } });
  });

  it("num modelo que vem da APA, ou de outro com a APA, o destaque não mudava nada, e sai", () => {
    const daApa = JSON.parse(texto);
    daApa.modelo.herdaDe = { id: "apa", nome: "APA", versao: "7", revisao: 47 };
    expect([...(abrir(daApa).modelo.diferencas.get("citacoes")?.keys() ?? [])].filter((r) => NOVAS.includes(r))).toEqual([]);
    const meio = { ...structuredClone(daApa.modelo), id: "m-bbbbbbbbbbbb", nome: "APA da turma", valores: {} };
    const neto = JSON.parse(texto);
    neto.modelo.herdaDe = { id: meio.id, nome: meio.nome, revisao: 1 };
    neto.deCima = [meio];
    expect([...(abrir(neto).modelo.diferencas.get("citacoes")?.keys() ?? [])].filter((r) => NOVAS.includes(r))).toEqual([]);
  });

  it("num modelo que só troca o estilo, o destaque do modelo de cima continua sem mudar a lista", () => {
    const filho = JSON.parse(texto);
    const meio = { ...structuredClone(filho.modelo), id: "m-bbbbbbbbbbbb", nome: "ABNT sublinhada" };
    filho.modelo.herdaDe = { id: meio.id, nome: meio.nome, revisao: 1 };
    delete filho.modelo.valores.citacoes["referências, destaque do título"];
    filho.modelo.valores.citacoes["estilo csl"] = { valor: "ieee.csl", origem: "estilo importado: IEEE" };
    filho.deCima = [meio];
    const citacoes = abrir(filho).modelo.diferencas.get("citacoes");
    for (const r of NOVAS) expect(citacoes?.get(r)?.texto).toBe("como no estilo");
  });
});

describe("o modelo de uma revista com estilo numérico, da versão 8 do .apudmodelo (14a)", () => {
  // Gravado pelo escreverArquivoDeModelo do Apud da 5g-3 (main em 6a54a28, 07/12/2026), antes de a 14a
  // subir a versão do arquivo de modelo: um modelo da pessoa feito a partir da ABNT com o estilo IEEE importado.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "revista-ieee-versao-8.apudmodelo"), "utf8");

  it("abre como está, com o estilo guardado, e volta igual", () => {
    expect(JSON.parse(texto).versao).toBe(8);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.modelo.identificacao).toMatchObject({ nome: "Revista numérica de teste", herdaDe: { nome: "ABNT" } });
    expect(lido.modelo.estilos?.map((e) => e.nome)).toEqual(["ieee.csl"]);
    // O destaque do modelo de cima nunca mudou a lista deste estilo: as duas opções que o substituíram não se herdam (R27o-5).
    const esperado = { ...JSON.parse(texto), versao: VERSAO_DO_ARQUIVO_DE_MODELO };
    for (const r of ["estilo, título do livro", "estilo, nome da revista, destaque"]) esperado.modelo.valores.citacoes[r] = { valor: "como no estilo", origem: "estilo importado" };
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual(esperado);
  });

  it("resolve sobre a ABNT de agora", () => {
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(resolvidoDe(lido.modelo)(lido.modelo.identificacao.id).identificacao.nome).toBe("Revista numérica de teste");
  });
});

describe("o modelo da turma, da versão 29 do .apudmodelo (R27o-7)", () => {
  // O da 28, com o rótulo da nota da faculdade, gravado antes de a R27o-7 subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-29.apudmodelo"), "utf8");

  it("abre como está e, gravado, só sobe a versão; as opções novas vêm da ABNT de hoje", () => {
    const antes = JSON.parse(texto);
    expect(antes.versao).toBe(29);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...antes, versao: VERSAO_DO_ARQUIVO_DE_MODELO });
    expect(lido.modelo.diferencas.get("ilustracoes.fonte")?.get("rótulo da nota")?.texto).toBe("Obs.");
    for (const [el, p] of PROPRIEDADES_NOVAS_DA_R27O_7) expect(lido.modelo.diferencas.get(el)?.has(p) ?? false, p).toBe(false);
  });
});

describe("o modelo da turma, da versão 30 do .apudmodelo (R27o-8)", () => {
  // O da 29, com a tabela curta que se parte e o número da página da faculdade, gravado antes de a R27o-8 subir a versão.
  const texto = readFileSync(join(raiz, "src", "arquivos", "exemplos", "abnt-da-turma-versao-30.apudmodelo"), "utf8");

  it("abre como está e, gravado, só sobe a versão; as opções novas vêm da ABNT de hoje", () => {
    const antes = JSON.parse(texto);
    expect(antes.versao).toBe(30);
    const lido = lerArquivoDeModelo(texto);
    if (!lido.ok) throw new Error(lido.erro);
    expect(JSON.parse(escreverArquivoDeModelo(lido.modelo))).toEqual({ ...antes, versao: VERSAO_DO_ARQUIVO_DE_MODELO });
    expect(lido.modelo.diferencas.get("ilustracoes.tabela")?.get("tabela curta")?.texto).toBe("pode se partir");
    for (const [el, p] of PROPRIEDADES_NOVAS_DA_R27O_8) expect(lido.modelo.diferencas.get(el)?.has(p) ?? false, p).toBe(false);
  });
});
