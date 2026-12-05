// A parte 5f-1b-1 por dentro: seis tipos de obra novos (ideia 8 da decisão 37,
// o grupo A escolhido pelo Francisco em 05/12/2026): a jurisprudência, a norma
// técnica, a patente, o verbete, o documento de arquivo e a referência
// genérica. As obras de prova ficam em testes/prova/tipos-da-5f-1b.json (o
// documento de prova da versão 1 não muda, para o gabarito ficar igual).

import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { conferirReferencia, escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO } from "../arquivos/formato";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "../biblioteca/arquivo";
import { paraCslJson } from "./csl-json";
import { textoDaReferencia, type PedacoDaLista } from "./lista";
import { pedacosComoTexto } from "./motor";
import { montarTodas } from "./todas";

vi.setConfig({ testTimeout: 60_000 });

const prova = JSON.parse(readFileSync(new URL("../../testes/prova/tipos-da-5f-1b.json", import.meta.url), "utf8")) as Referencia[];
const porId = (id: string) => prova.find((r) => r.id === id)!;
const abnt = carregarNorma("abnt.txt");
const apa = carregarNorma("apa.txt");
type Norma = typeof abnt;

const cita = (...ids: string[]): Bloco => ({ tipo: "paragrafo", trechos: ids.map((referencia) => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } as Citacao })) });
const lista: Bloco = { tipo: "referencias" };
const doc = (referencias: Referencia[]): Documento => ({ ...documentoVazio(), referencias, blocos: [...referencias.map((r) => cita(r.id)), lista] });
const chamadas = (d: Documento, n: Norma) => montarTodas(d, n.perfil).map((c) => pedacosComoTexto(c.pedacos));
const referencias = (d: Documento, n: Norma) => (doProcessador(d, n.modelo, n.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias);
/** O texto com o negrito entre ** e o itálico entre *, para conferir o destaque. */
const comMarcas = (pedacos: PedacoDaLista[]) => pedacos.map((p) => (p.negrito ? `**${p.texto}**` : p.italico ? `*${p.texto}*` : p.texto)).join("");
const daLista = (d: Documento, n: Norma) => referencias(d, n).map((r) => comMarcas(r.pedacos));

describe("os seis tipos novos na ABNT (NBR 6023:2025)", () => {
  const d = doc(prova);

  it("a lista, na forma da norma, com o destaque em cada uma", () => {
    expect(daLista(d, abnt)).toEqual([
      // Norma técnica: o número em negrito e o nome depois, como os guias das bibliotecas (a norma não tem modelo próprio).
      "ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **ABNT NBR 6023**: Informação e documentação: referências: elaboração. 3. ed. Rio de Janeiro: ABNT, 2025. 68 p.",
      // Verbete com o autor do dicionário: a parte de uma monografia (7.3).
      "BATUQUE. *In*: CASCUDO, Luís da Câmara. **Dicionário do folclore brasileiro**. 12. ed. São Paulo: Global, 2012. p. 59.",
      // Patente (7.9): os papéis na ordem direta, o número, o depósito e a concessão.
      "BERTAZZOLI, Rodnei. **Eletrodos de difusão gasosa modificados com catalisadores redox, processo e reator eletroquímico de síntese de peróxido de hidrogênio utilizando os mesmos**. Depositante: Universidade Estadual de Campinas. Procurador: Maria Cristina Valim Lourenço Gomes. BR n. PI0600460-1A. Depósito: 27 jan. 2006. Concessão: 25 mar. 2008.",
      // Jurisprudência publicada no Diário da Justiça (7.11.3): o destaque na publicação, como na lei.
      "BRASIL. Superior Tribunal de Justiça (1. Seção). Súmula n° 333. Cabe mandado de segurança contra ato praticado em licitação promovida por sociedade de economia mista ou empresa pública. **Diário da Justiça**: seção 1, Brasília, DF, ano 82, n. 32, p. 246, 14 fev. 2007.",
      // Jurisprudência em meio eletrônico (7.11.4): o destaque no tipo e no número; "julgado em" e a data abreviada (desde 2025).
      "BRASIL. Supremo Tribunal Federal (2. Turma). **Recurso Extraordinário 313060/SP**. Leis 10.927/91 e 11.262 do município de São Paulo. Seguro obrigatório contra furto e roubo de automóveis. Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005. Brasília, DF: Supremo Tribunal Federal, [2006]. Disponível em: http://redir.stf.jus.br/paginadorpub/paginador.jsp?docTP=AC&docID=260670. Acesso em: 19 ago. 2011.",
      // Referência genérica: o texto da pessoa, como escrito.
      "LIMA, Carla. **Mapa afetivo do bairro**. Itajaí: edição da autora, 2021. 1 cartaz, color., 60 x 90 cm.",
      // Verbete de dicionário sem autor (7.4): o dicionário entra pelo título, sem negrito.
      "POLÍTICA. *In*: DICIONÁRIO da língua portuguesa. Lisboa: Priberam Informática, 1998. Disponível em: https://dicionario.priberam.org/política. Acesso em: 8 mar. 1999.",
      // Documento de arquivo: como a correspondência (7.5), com o arquivo no fim.
      "SOUZA, Ana Beatriz. **Cadernos de campo**. Itajaí, maio 2019. 1 manuscrito, 45 f. Arquivo Histórico de Itajaí, Fundo Souza, caixa 3.",
    ]);
  });

  it("as chamadas: a jurisdição na jurisprudência; o verbete pelo título, sem [...] quando não há o que suprimir", () => {
    expect(chamadas(d, abnt)).toEqual(["(Brasil, [2006])", "(Brasil, 2007)", "(Associação Brasileira de Normas Técnicas, 2025)", "(Bertazzoli, 2008)", "(Política, 1998)", "(Batuque, 2012)", "(Souza, 2019)", "(Lima, 2021)"]);
    // A obra sem autor de título com mais de uma palavra continua com a supressão.
    const guia: Referencia = { id: "g", tipo: "livro", autores: [], titulo: "Guia de normalização", cidade: "Itajaí", editora: "Univali", data: { ano: 2025 } };
    expect(chamadas(doc([guia]), abnt)).toEqual(["(Guia [...], 2025)"]);
  });

  it("a jurisprudência sem o relator diz só “Julgado em”; o relator sem a palavra ganha “Relator:”; sem a data da publicação, o ano é o do julgamento", () => {
    const semRelator = { ...porId("stf2006"), relator: undefined, dataIncerta: undefined };
    expect(daLista(doc([semRelator]), abnt)[0]).toContain("Seguro obrigatório contra furto e roubo de automóveis. Julgado em 29 nov. 2005. Brasília, DF: Supremo Tribunal Federal, 2005.");
    expect(chamadas(doc([semRelator]), abnt)).toEqual(["(Brasil, 2005)"]);
    const relator = { ...porId("stf2006"), relator: "Min. Gilmar Mendes" };
    expect(daLista(doc([relator]), abnt)[0]).toContain("Relator: Min. Gilmar Mendes, julgado em 29 nov. 2005.");
  });

  it("a patente sem a concessão: só o depósito, e o ano da chamada é o dele", () => {
    const pedido = { ...porId("bertazzoli2008"), data: undefined, papeis: { depositante: [{ instituicao: "Universidade Estadual de Campinas" }], titular: [{ instituicao: "Rhodia Brasil Ltda" }] } };
    const texto = daLista(doc([pedido]), abnt)[0];
    expect(texto).toContain("Depositante: Universidade Estadual de Campinas. Titular: Rhodia Brasil Ltda. BR n. PI0600460-1A. Depósito: 27 jan. 2006.");
    expect(texto).not.toContain("Concessão");
    expect(chamadas(doc([pedido]), abnt)).toEqual(["(Bertazzoli, 2006)"]);
  });
});

describe("os seis tipos novos na APA (APA 7)", () => {
  const d = doc(prova);

  it("a lista, na forma do estilo da APA", () => {
    expect(daLista(d, apa)).toEqual([
      "Associação Brasileira de Normas Técnicas. (2025). *Informação e documentação: Referências: elaboração* (ABNT NBR 6023; 3ª ed.). ABNT.",
      "Bertazzoli, R. (2008). *Eletrodos de difusão gasosa modificados com catalisadores redox, processo e reator eletroquímico de síntese de peróxido de hidrogênio utilizando os mesmos* (Patente nº BR PI0600460-1A).",
      // O verbete sem autor entra pelo autor do dicionário (APA 7, 10.3)…
      "Cascudo, L. da C. (2012). Batuque. Em *Dicionário do folclore brasileiro* (12ª ed., p. 59). Global.",
      "LIMA, Carla. **Mapa afetivo do bairro**. Itajaí: edição da autora, 2021. 1 cartaz, color., 60 x 90 cm.",
      // … ou, sem ele, por quem o publica.
      "Priberam Informática. (1998). Política. Em *Dicionário da língua portuguesa*. https://dicionario.priberam.org/política",
      // As decisões judiciais (APA 7, 11.4): o nome do caso, o tribunal e o ano.
      "Recurso Extraordinário 313060/SP (Supremo Tribunal Federal (2. Turma) 2005). http://redir.stf.jus.br/paginadorpub/paginador.jsp?docTP=AC&docID=260670",
      "Souza, A. B. (2019). *Cadernos de campo* [1 manuscrito, 45 f.]. Arquivo Histórico de Itajaí (Fundo Souza, caixa 3).",
      "Súmula n° 333, ano 82 Diário da Justiça: Seção 1 246 (Superior Tribunal de Justiça (1. Seção) 2007).",
    ]);
  });

  it("as chamadas: a jurisprudência pelo nome do caso, como a lei; o verbete sem autor pelo autor do dicionário ou por quem o publica", () => {
    expect(chamadas(d, apa)).toEqual([
      "(Recurso Extraordinário 313060/SP, 2005)",
      "(Súmula n° 333, 2007)",
      "(Associação Brasileira de Normas Técnicas, 2025)",
      "(Bertazzoli, 2008)",
      "(Priberam Informática, 1998)",
      "(Cascudo, 2012)",
      "(Souza, 2019)",
      "(Lima, 2021)",
    ]);
  });
});

describe("a referência genérica (também a referência à mão sem obra)", () => {
  const lima = porId("lima2021");

  it("sai como escrita num estilo importado, e num estilo numérico com o número antes", () => {
    const revista = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl");
    expect(daLista(doc([lima]), revista)).toEqual([comMarcas(lima.textoPronto!)]);
    const numerico = normaComEstiloDoZotero("abnt.txt", "ieee.csl");
    const [r] = referencias(doc([lima]), numerico);
    expect(textoDaReferencia(r)).toMatch(/^\[1\] LIMA, Carla\. Mapa afetivo do bairro\. Itajaí/);
  });

  it("sem o texto, a lista monta pelos dados, como um documento qualquer", () => {
    expect(daLista(doc([{ ...lima, textoPronto: [{ texto: "  " }] }]), abnt)).toEqual(["LIMA, Carla. **Mapa afetivo do bairro**. *[S. l.: s. n.]*, 2021."]);
  });
});

describe("os tipos novos no CSL-JSON (para levar e trazer, 5f-2)", () => {
  it("cada um vai para o tipo do Zotero, com os campos que têm lugar", () => {
    expect(prova.map((r) => paraCslJson(r).type)).toEqual(["legal_case", "legal_case", "standard", "patent", "entry-dictionary", "entry-dictionary", "manuscript", "document"]);
    expect(paraCslJson({ ...porId("politica1998"), subtipo: "enciclopédia" }).type).toBe("entry-encyclopedia");
    expect(paraCslJson(porId("stf2006"))).toMatchObject({ authority: "Supremo Tribunal Federal (2. Turma)", abstract: expect.stringMatching(/^Leis 10\.927/) });
    expect(paraCslJson({ ...porId("stf2006"), dataIncerta: undefined }).issued).toEqual({ "date-parts": [[2005, 11, 29]] });
    expect(paraCslJson(porId("bertazzoli2008"))).toMatchObject({ number: "BR n. PI0600460-1A", submitted: { "date-parts": [[2006, 1, 27]] }, issued: { "date-parts": [[2008, 3, 25]] } });
    expect(paraCslJson(porId("abnt2025"))).toMatchObject({ number: "ABNT NBR 6023", "number-of-pages": "68" });
    expect(paraCslJson(porId("souza2019"))).toMatchObject({ genre: "1 manuscrito, 45 f.", archive: "Arquivo Histórico de Itajaí", archive_location: "Fundo Souza, caixa 3" });
    // O texto da genérica não vai para fora (a 5f-2 decide).
    expect(Object.keys(paraCslJson(porId("lima2021")))).not.toContain("apud-texto-pronto");
  });
});

describe("o arquivo .apud desde a versão 31 e a biblioteca desde a versão 3", () => {
  it("as obras dos tipos novos vão e voltam no arquivo; um caso que não é do tipo estraga a obra", () => {
    expect(VERSAO_DO_ARQUIVO).toBeGreaterThanOrEqual(31);
    const r = lerArquivo(readFileSync(new URL("../../testes/artigos/univali-abnt/aqui-na-rua-nao-abnt.apud", import.meta.url), "utf8"));
    if (!r.ok) throw new Error(r.erro);
    // Com códigos próprios (o artigo de verdade já tem um "souza2019").
    const novas = prova.map((o) => ({ ...o, id: `f1b-${o.id}` }));
    const t = { ...r.trabalho, documento: { ...r.trabalho.documento, referencias: [...r.trabalho.documento.referencias, ...novas] } };
    const volta = lerArquivo(escreverArquivo(t));
    if (!volta.ok) throw new Error(volta.erro);
    expect(volta.trabalho.documento.referencias.slice(-novas.length)).toEqual(novas);
    expect(conferirReferencia({ ...porId("politica1998"), subtipo: "verbete" })).toBeNull();
    expect(conferirReferencia({ ...porId("souza2019"), subtipo: "dicionário" })).toBeNull();
    expect(conferirReferencia({ ...porId("lima2021"), textoPronto: [{ texto: 1 }] })).toBeNull();
    expect(conferirReferencia({ ...porId("bertazzoli2008"), papeis: { inventor: [] } })).toBeNull();
  });

  it("a biblioteca grava na versão atual e guarda as obras dos tipos novos; a da versão 2 abre como está", () => {
    expect(VERSAO_DA_BIBLIOTECA).toBeGreaterThanOrEqual(3);
    let biblioteca = BIBLIOTECA_VAZIA;
    for (const obra of prova) biblioteca = cadastrarNaBiblioteca(biblioteca, obra, "2026-12-05T12:00:00.000Z").biblioteca;
    const texto = escreverBiblioteca(biblioteca);
    const lida = lerBiblioteca(texto);
    if (!lida.ok) throw new Error(lida.erro);
    expect(lida.biblioteca.obras.map((o) => o.obra.tipo)).toEqual(prova.map((r) => r.tipo));
    const antiga = JSON.parse(texto);
    antiga.versao = 2;
    expect(lerBiblioteca(JSON.stringify(antiga))).toMatchObject({ ok: true });
  });
});
