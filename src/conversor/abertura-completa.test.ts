// A Abertura completa (etapa 3j-1): folha de aprovação com a banca, errata,
// listas de siglas e de símbolos, o Resumo em "Outro idioma…", o título
// repetido da APA com o "só este" e a citação longa da APA em "Todos os iguais".

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import {
  adicionarAAbertura,
  aberturaVazia,
  documentoVazio,
  paresEmOrdem,
  temTextoNaAbertura,
  tirarDaAbertura,
  type Abertura,
  type DadosDoTrabalho,
  type Documento,
  type Errata,
  type ListaDeSiglas,
  type Resumo,
} from "../documento/modelo";
import { aplicarAjustes } from "../modelos/ajustes";
import { foraDaNormaNasEscolhas, foraDaNormaNoTrabalho } from "../modelos/fora-da-norma";
import { valorEfetivo } from "../modelos/herdar";
import { limparDados } from "../telas/trabalho";
import { descreverLugar, paraOndeIr } from "../telas/fora-da-norma-lista";
import { elementosDaAbertura, pedidoNoModelo, rotulosDoResumo, tituloRepetido } from "../forma/abertura";
import { idiomaParaTypst } from "./typst";
import { faixasDoModelo, linhasDoDado, membrosDaBanca, textoDaPeca } from "../forma/pecas";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";
import { textoDe } from "../documento/lista";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const branco = carregarModelo("em-branco.txt");

const dados = (mais: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...documentoVazio().dados, tipo: "tcc", titulo: "O acolhimento", autores: ["Ana Souza"], ...mais });
const tx = (texto: string) => [{ texto }];
/** Um documento da forma de antes, na lista do trabalho (como na conversão dos arquivos). */
const naLista = (mais: Partial<DocumentoDeAntes>, modelo = abnt): Documento =>
  naListaDoTrabalho({ ...documentoVazio(), abertura: aberturaVazia(), ...mais, blocos: mais.blocos ?? textoDe(documentoVazio()) } as DocumentoDeAntes, modelo);

describe("a folha de aprovação e a banca", () => {
  it("o modelo põe o autor no Topo, o título, a natureza e a data no Meio e a banca no Pé; a ABNT pede, a APA não", () => {
    expect(faixasDoModelo(abnt, "folhaDeAprovacao")).toEqual({
      topo: [{ tipo: "dado", campo: "autores" }],
      meio: [
        { tipo: "dado", campo: "titulo" },
        { tipo: "dado", campo: "subtitulo" },
        { tipo: "dado", campo: "natureza" },
        { tipo: "dado", campo: "dataDeAprovacao" },
      ],
      pe: [{ tipo: "dado", campo: "banca" }],
    });
    expect(pedidoNoModelo(abnt)("folhaDeAprovacao")).toBe(true);
    expect(pedidoNoModelo(apa)("folhaDeAprovacao")).toBe(false);
    expect([pedidoNoModelo(abnt)("errata"), pedidoNoModelo(abnt)("listaDeSiglas"), pedidoNoModelo(abnt)("listaDeSimbolos")]).toEqual([true, true, true]);
  });

  it("a data da aprovação sai por extenso depois do rótulo; sem a data, sai o espaço para preencher à mão", () => {
    expect(linhasDoDado("dataDeAprovacao", dados({ dataDeAprovacao: { ano: 2026, mes: 12, dia: 10 } }), abnt, "folhaDeAprovacao")).toEqual(["Aprovado em: 10 de dezembro de 2026"]);
    expect(linhasDoDado("dataDeAprovacao", dados(), abnt, "folhaDeAprovacao")).toEqual(["Aprovado em: ____/____/______"]);
  });

  it("cada membro: titulação, nome e função numa linha, a instituição na de baixo; o orientador vem do campo Orientador", () => {
    const d = dados({
      orientador: "Marta Ribeiro",
      banca: [
        { orientador: true, titulacao: "Profa. Dra.", instituicao: "Univali" },
        { nome: "Carla Mendes", titulacao: "Profa. Ma.", funcao: "Coorientadora" },
        { nome: "  ", titulacao: "" },
        { nome: "Rafael Prado", instituicao: "UFSC" },
      ],
    });
    expect(membrosDaBanca(d, abnt)).toEqual([
      { nome: "Profa. Dra. Marta Ribeiro – Orientador(a)", deBaixo: ["Univali"] },
      { nome: "Profa. Ma. Carla Mendes – Coorientadora", deBaixo: [] },
      { nome: "Rafael Prado", deBaixo: ["UFSC"] },
    ]);
    // Mudar o campo Orientador muda a banca (um dado só); a titulação que já está no campo não sai duas vezes.
    expect(membrosDaBanca({ ...d, orientador: "Profa. Dra. Marta Ribeiro" }, abnt)[0].nome).toBe("Profa. Dra. Marta Ribeiro – Orientador(a)");
    // A função do modelo e o separador são ajustáveis na ABNT.
    const ajustado = aplicarAjustes(abnt, { "Abertura › Peças › Banca › separador da função": "entre parênteses", "Abertura › Peças › Banca › função do orientador": "Orientadora" });
    expect(ajustado.mensagens).toEqual([]);
    expect(membrosDaBanca(d, ajustado.modelo!)[0].nome).toBe("Profa. Dra. Marta Ribeiro (Orientadora)");
  });

  it("3n-1b (decisão 38, item 6): a função na linha de baixo e a instituição na linha do nome (a Univali)", () => {
    const d = dados({ orientador: "Pedro Alves", banca: [{ orientador: true, titulacao: "Prof. Dr.", instituicao: "UNIVALI" }, { nome: "Ana Lima", funcao: "Membro" }] });
    const univali = carregarNorma("abnt.txt", { "Abertura › Peças › Banca › função": "na linha de baixo", "Abertura › Peças › Banca › instituição": "na linha do nome" });
    expect(membrosDaBanca(d, univali.modelo)).toEqual([
      { nome: "Prof. Dr. Pedro Alves – UNIVALI", deBaixo: ["Orientador(a)"] },
      { nome: "Ana Lima", deBaixo: ["Membro"] },
    ]);
    // As duas na linha do nome: a função e depois a instituição, com o mesmo separador.
    const juntas = carregarNorma("abnt.txt", { "Abertura › Peças › Banca › instituição": "na linha do nome" });
    expect(membrosDaBanca(d, juntas.modelo)[0]).toEqual({ nome: "Prof. Dr. Pedro Alves – Orientador(a) – UNIVALI", deBaixo: [] });
  });

  it("na versão sem identificação, a banca fica escondida (tem o orientador)", () => {
    const d = dados({ orientador: "Marta Ribeiro", banca: [{ orientador: true }] });
    expect(textoDaPeca({ tipo: "dado", campo: "banca" }, d, abnt, true, "folhaDeAprovacao")).toMatchObject({ escondida: true, linhas: [] });
    expect(textoDaPeca({ tipo: "dado", campo: "banca" }, d, abnt, false, "folhaDeAprovacao").linhas).toEqual(["Marta Ribeiro – Orientador(a)"]);
  });

  it("no PDF: a linha da assinatura de cada membro, com a largura do modelo, e o rótulo da banca", () => {
    const doc: Documento = naLista({
      dados: dados({ orientador: "Marta Ribeiro", banca: [{ orientador: true, titulacao: "Profa. Dra." }, { nome: "Rafael Prado" }] }),
      abertura: { ...aberturaVazia(), blocos: [{ tipo: "folhaDeAprovacao" }] },
    });
    const typst = documentoParaTypst(doc, abnt);
    expect(typst.match(/line\(length: 100%, stroke: 0\.5pt\)/g)).toHaveLength(2);
    expect(typst).toContain("block(width: 10cm");
    expect(typst).toContain("#strong[Banca examinadora]");
    expect(typst).toContain("Profa\\. Dra\\. Marta Ribeiro – Orientador\\(a\\)");
    expect(typst).toContain("[Aprovado em\\: \\_\\_\\_\\_\\/");
  });

  it("limparDados guarda a data e a banca; um membro vazio sai, o orientador fica", () => {
    const d = limparDados(dados({ dataDeAprovacao: { ano: 2026, mes: 12, dia: 1 }, banca: [{ orientador: true }, { nome: "  " }, { nome: " João  Reis ", funcao: "Membro externo" }] }));
    expect(d.dataDeAprovacao).toEqual({ ano: 2026, mes: 12, dia: 1 });
    expect(d.banca).toEqual([{ orientador: true }, { nome: "João Reis", funcao: "Membro externo" }]);
    expect(limparDados(dados({ banca: [{ nome: "" }] })).banca).toBeUndefined();
  });
});

describe("a errata e as listas de siglas e de símbolos", () => {
  const errata: Errata = {
    tipo: "errata",
    referencia: [],
    linhas: [
      { folha: "12", linha: "8", ondeSeLe: tx("acolhimeto"), leiaSe: tx("acolhimento") },
      { folha: " ", linha: "", ondeSeLe: [], leiaSe: [] },
    ],
  };

  it("bloco vazio não sai; linhas em branco não saem; as colunas vêm do modelo", () => {
    const abertura = (...blocos: Abertura["blocos"]): Abertura => ({ ...aberturaVazia(), blocos });
    expect(elementosDaAbertura(naLista({ abertura: abertura({ tipo: "errata", referencia: [], linhas: [] }) }), abnt)).toEqual([]);
    expect(elementosDaAbertura(naLista({ abertura: abertura({ tipo: "listaDeSiglas", itens: [{ termo: tx(" "), significado: [] }] }) }), abnt)).toEqual([]);
    const doc: Documento = naLista({ abertura: abertura(errata) });
    const typst = documentoParaTypst(doc, abnt);
    expect(typst).toContain("table.header([Folha], [Linha], [Onde se lê], [Leia\\-se])");
    expect(typst).toContain("[12], [8], [acolhimeto], [acolhimento]");
    expect(typst.match(/\[12\]/g)).toHaveLength(1);
    expect(typst).toContain("[ERRATA]");
  });

  it("as siglas saem em ordem alfabética; os símbolos, na ordem em que a pessoa escreveu", () => {
    const pares = (...termos: string[]) => termos.map((t) => ({ termo: tx(t), significado: tx(t ? `de ${t}` : "") }));
    const siglas: ListaDeSiglas = { tipo: "listaDeSiglas", itens: pares("SUS", "caps", "", "ABNT") };
    expect(paresEmOrdem(siglas, true).map((p) => p.termo[0].texto)).toEqual(["ABNT", "caps", "SUS"]);
    expect(paresEmOrdem(siglas, false).map((p) => p.termo[0].texto)).toEqual(["SUS", "caps", "ABNT"]);
    expect(valorEfetivo(abnt, "abertura.listas.siglas", "ordem")?.texto).toBe("alfabética");
    expect(valorEfetivo(abnt, "abertura.listas.simbolos", "ordem")?.texto).toBe("como a pessoa escreveu");
    const doc: Documento = naLista({ abertura: { ...aberturaVazia(), blocos: [siglas, { tipo: "listaDeSimbolos", itens: pares("%", "§"), excecoes: { "página nova": "não" } }] } });
    const typst = documentoParaTypst(doc, abnt);
    expect(typst.indexOf("[ABNT]")).toBeLessThan(typst.indexOf("[SUS]"));
    expect(typst).toContain("[LISTA DE ABREVIATURAS E SIGLAS]");
    expect(typst).toContain("[LISTA DE SÍMBOLOS]");
    // A lista de símbolos na mesma página da de siglas ("só esta"): uma quebra a menos.
    const comPagina = documentoParaTypst(naLista({ abertura: { ...aberturaVazia(), blocos: [siglas, { tipo: "listaDeSimbolos", itens: pares("%") }] } }), abnt);
    expect(comPagina.match(/#pagebreak\(\)/g)!.length).toBe(typst.match(/#pagebreak\(\)/g)!.length + 1);
  });

  it("tirar da abertura guarda a errata e as listas com o que foi escrito; adicionar traz de volta", () => {
    const lista: ListaDeSiglas = { tipo: "listaDeSimbolos", itens: [{ termo: tx("%"), significado: tx("Porcentagem") }] };
    expect([temTextoNaAbertura(errata), temTextoNaAbertura(lista), temTextoNaAbertura({ tipo: "errata", referencia: [], linhas: [] })]).toEqual([true, true, false]);
    let a: Abertura = { ...aberturaVazia(), blocos: [errata, lista] };
    a = tirarDaAbertura(tirarDaAbertura(a, 1), 0);
    expect(a.blocos).toEqual([]);
    expect(a.guardados.map((g) => g.tipo)).toEqual(["listaDeSimbolos", "errata"]);
    a = adicionarAAbertura(adicionarAAbertura(a, "listaDeSimbolos"), "errata");
    expect(a.blocos).toEqual([errata, lista]);
    expect(a.guardados).toEqual([]);
  });
});

describe("o Resumo em “Outro idioma…”", () => {
  const russo: Resumo = { tipo: "resumo", idioma: "outro", rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:", trechos: tx("Текст."), palavrasChave: ["психология"] };

  it("os rótulos escritos pela pessoa valem; sem eles, os do modelo para o idioma", () => {
    expect(rotulosDoResumo(abnt, russo)).toEqual({ rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:" });
    expect(rotulosDoResumo(abnt, { ...russo, idioma: "en", rotulo: undefined, rotuloDasPalavrasChave: undefined })).toEqual({ rotulo: "Abstract", rotuloDasPalavrasChave: "Keywords:" });
    expect(rotulosDoResumo(branco, { ...russo, idioma: "es", rotulo: undefined, rotuloDasPalavrasChave: undefined })).toEqual({ rotulo: "Resumen", rotuloDasPalavrasChave: "Palabras clave:" });
  });

  it("no PDF, o rótulo (em maiúsculas na ABNT) e as palavras-chave; o idioma do Typst fica o do trabalho", () => {
    expect(idiomaParaTypst("outro")).toBeUndefined();
    expect(idiomaParaTypst("pt-BR")).toEqual({ lang: "pt", region: "BR" });
    const typst = documentoParaTypst(naLista({ abertura: { ...aberturaVazia(), blocos: [russo] } }), abnt);
    expect(typst).toContain("[РЕЗЮМЕ]");
    expect(typst).toContain("Ключевые слова\\:");
    expect(typst).not.toContain('lang: "outro"');
  });

  it("dois resumos em outros idiomas ficam guardados cada um no seu lugar, e voltam com os rótulos", () => {
    const japones: Resumo = { ...russo, rotulo: "要旨", rotuloDasPalavrasChave: "キーワード:" };
    let a: Abertura = { ...aberturaVazia(), blocos: [russo, japones] };
    a = tirarDaAbertura(tirarDaAbertura(a, 1), 0);
    expect(a.guardados).toHaveLength(2);
    a = adicionarAAbertura(a, "resumo", "outro", { rotulo: "要旨" });
    expect(a.blocos).toEqual([japones]);
    expect(a.guardados).toEqual([russo]);
    // Um resumo novo em outro idioma leva os rótulos.
    expect(adicionarAAbertura(aberturaVazia(), "resumo", "outro", { rotulo: " Sammanfattning ", rotuloDasPalavrasChave: "Nyckelord:" }).blocos).toEqual([
      { tipo: "resumo", idioma: "outro", rotulo: "Sammanfattning", rotuloDasPalavrasChave: "Nyckelord:", trechos: [], palavrasChave: [] },
    ]);
  });
});

describe("o título repetido no começo do texto (decisão 19)", () => {
  const doc = (mais: Partial<DocumentoDeAntes> = {}, modelo = apa): Documento =>
    naLista({ dados: dados({ subtitulo: "um relato" }), blocos: [{ tipo: "titulo", nivel: 1, trechos: tx("Introdução") }], ...mais }, modelo);

  it("na APA, sai; com o “só este: não repetir”, não sai, mas a linha continua (para voltar)", () => {
    expect(tituloRepetido(apa, doc())).toEqual({ texto: "O acolhimento: um relato", sai: true });
    const tirado = doc({ tituloRepetido: { excecoes: { "repetir no começo do texto": "não" } } });
    expect(tituloRepetido(apa, tirado)).toEqual({ texto: "O acolhimento: um relato", sai: false, motivo: "só este" });
    expect(documentoParaTypst(doc(), apa)).toContain("#heading(level: 1, numbering: none, outlined: false)[O acolhimento: um relato]");
    expect(documentoParaTypst(tirado, apa)).not.toContain("outlined: false)[O acolhimento");
  });

  it("quando o texto já começa pelo título, não sai (como antes); na ABNT não há linha, a não ser com o “só este: repetir”", () => {
    expect(tituloRepetido(apa, doc({ blocos: [{ tipo: "titulo", nivel: 1, trechos: tx("O acolhimento") }] }))).toMatchObject({ sai: false, motivo: "o texto já começa pelo título" });
    expect(tituloRepetido(abnt, doc({}, abnt))).toBeNull();
    expect(tituloRepetido(abnt, doc({ tituloRepetido: { excecoes: { "repetir no começo do texto": "sim" } } }, abnt))).toEqual({ texto: "O acolhimento: um relato", sai: true });
    expect(tituloRepetido(apa, doc({ dados: dados({ titulo: " " }) }))).toBeNull();
  });

  it("“não repetir” na APA sai da norma e aparece na lista do trabalho, no começo do texto", () => {
    const tirado = doc({ tituloRepetido: { excecoes: { "repetir no começo do texto": "não" } } });
    const f = foraDaNormaNoTrabalho(apa, apa, tirado);
    expect(f.blocos).toEqual([expect.objectContaining({ lugar: { parte: "tituloRepetido", bloco: 0 }, elemento: "titulos.repetido" })]);
    expect(descreverLugar(f.blocos[0].lugar, tirado)).toBe("Título repetido no começo do texto");
    expect(paraOndeIr(f.blocos[0].lugar)).toEqual({ onde: "texto", bloco: 0 });
    expect(foraDaNormaNoTrabalho(apa, apa, doc()).blocos).toEqual([]);
  });
});

describe("a citação longa da APA em “Todos os iguais” (pendência de 30/11/2026)", () => {
  it("o tamanho muda, com o aviso de que sai da norma; vale também para a tabela, a fonte e nota, os títulos e o número da página", () => {
    const r = aplicarAjustes(apa, { "Citação longa › tamanho": "9 pt" });
    expect(r.mensagens).toEqual([
      { gravidade: "aviso", texto: "“Citação longa › tamanho”: A APA pede “12 pt” (APA 7). Com “9 pt”, o trabalho sai da norma neste ponto." },
    ]);
    expect(valorEfetivo(r.modelo!, "citacaoLonga", "tamanho")?.texto).toBe("9 pt");
    // O Texto continua com o par da APA.
    expect(valorEfetivo(r.modelo!, "texto", "tamanho")?.texto).toBe("12 pt");
    expect(r.modelo!.atalhos.get("texto")?.get("fonte e tamanho")?.texto).toBe("Times New Roman 12 pt");
    for (const chave of ["Ilustrações › Tabela › tamanho", "Ilustrações › Fonte e nota › tamanho", "Títulos › tamanho", "Página › Número da página › tamanho"]) {
      const x = aplicarAjustes(apa, { [chave]: "10 pt" });
      expect(x.modelo, chave).toBeDefined();
      expect(x.mensagens.map((m) => m.gravidade), chave).toEqual(["aviso"]);
    }
    // A conta do "fora da norma" mostra a escolha uma vez.
    expect(foraDaNormaNasEscolhas(apa, r.modelo!)).toEqual([expect.objectContaining({ elemento: "citacaoLonga", propriedade: "tamanho", valor: "9 pt", pedido: "12 pt", norma: "APA" })]);
  });

  it("o tamanho e a fonte do próprio Texto continuam se trocando pelo par (fonte e tamanho); a ABNT continua igual", () => {
    for (const chave of ["Texto › tamanho", "Texto › fonte"]) {
      expect(aplicarAjustes(apa, { [chave]: chave.endsWith("fonte") ? "Arial" : "11 pt" }).mensagens.map((m) => m.texto)).toEqual([
        `“${chave}”: essa regra é fixa na norma e não pode ser trocada nas configurações do trabalho.`,
      ]);
    }
    expect(aplicarAjustes(abnt, { "Citação longa › tamanho": "9 pt" }).mensagens).toEqual([
      { gravidade: "aviso", texto: "“Citação longa › tamanho”: A ABNT pede “10 pt” (NBR 14724:2024). Com “9 pt”, o trabalho sai da norma neste ponto." },
    ]);
  });

  it("no PDF da APA, a citação longa sai com o tamanho escolhido", () => {
    const doc: Documento = { ...documentoVazio(), blocos: [{ tipo: "citacaoLonga", paragrafos: [tx("Uma citação longa.")] }] };
    expect(documentoParaTypst(doc, apa)).not.toContain("#set text(size: 9pt)");
    expect(documentoParaTypst(doc, aplicarAjustes(apa, { "Citação longa › tamanho": "9 pt" }).modelo!)).toContain("#set text(size: 9pt)");
  });
});
