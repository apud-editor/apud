// A parte 5f-1b-2 por dentro: os outros oito tipos de obra do grupo A (ideia 8
// da decisão 37): o filme e o vídeo, o documento sonoro, a entrevista e a
// correspondência, o programa e o conjunto de dados, a pré-impressão, a imagem
// e a obra de arte, o mapa e a apresentação de slides. As obras de prova ficam
// em testes/prova/tipos-da-5f-1b-2.json.

import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { carregarNorma } from "../../scripts/prova-lib";
import { doProcessador } from "../conversor/com-lista";
import { conferirReferencia, escreverArquivo, lerArquivo, VERSAO_DO_ARQUIVO } from "../arquivos/formato";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "../biblioteca/arquivo";
import { paraCslJson } from "./csl-json";
import type { PedacoDaLista } from "./lista";
import { pedacosComoTexto } from "./motor";
import { montarTodas } from "./todas";

vi.setConfig({ testTimeout: 60_000 });

const prova = JSON.parse(readFileSync(new URL("../../testes/prova/tipos-da-5f-1b-2.json", import.meta.url), "utf8")) as Referencia[];
const porId = (id: string) => prova.find((r) => r.id === id)!;
const abnt = carregarNorma("abnt.txt");
const apa = carregarNorma("apa.txt");
type Norma = typeof abnt;

const cita = (id: string): Bloco => ({ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: id }] } as Citacao }] });
const doc = (referencias: Referencia[]): Documento => ({ ...documentoVazio(), referencias, blocos: [...referencias.map((r) => cita(r.id)), { tipo: "referencias" }] });
const chamadas = (d: Documento, n: Norma) => montarTodas(d, n.perfil).map((c) => pedacosComoTexto(c.pedacos));
/** O texto com o negrito entre ** e o itálico entre *, para conferir o destaque. */
const comMarcas = (pedacos: PedacoDaLista[]) => pedacos.map((p) => (p.negrito ? `**${p.texto}**` : p.italico ? `*${p.texto}*` : p.texto)).join("");
const daLista = (d: Documento, n: Norma) => (doProcessador(d, n.modelo, n.csl).listas?.porBloco ?? []).flatMap((l) => l.lista.referencias.map((r) => comMarcas(r.pedacos)));

describe("os oito tipos novos na ABNT (NBR 6023:2025)", () => {
  const d = doc(prova);

  it("a lista, na forma da norma, com o destaque em cada uma", () => {
    expect(daLista(d, abnt)).toEqual([
      // Documento cartográfico (7.17): a escala no fim; sem autor, entra pelo título.
      "BRASIL e parte da América do Sul: mapa político, escolar, rodoviário, turístico e regional. São Paulo: Michalany, 1981. 1 mapa, color., 79 cm x 95 cm. Escala 1:600.000.",
      // Filme (7.13.1): pelo título, com Direção, Produção, Intérpretes e Roteiro, e a descrição física.
      "CENTRAL do Brasil. Direção: Walter Salles Júnior. Produção: Arthur Cohn. Intérpretes: Fernanda Montenegro; Vinicius de Oliveira. Roteiro: Marcos Bernstein; João Emanuel Carneiro. *[S. l.]*: Le Studio Canal; Riofilme, 1998. 1 DVD (106 min).",
      // Vídeo na internet (7.13.2): "Publicado pelo canal" antes do endereço.
      "COMO fazer um fichamento. *[S. l.]*: YouTube, 15 mar. 2020. 1 vídeo (12 min). Publicado pelo canal Biblioteca Exemplo. Disponível em: https://www.youtube.com/watch?v=exemplo. Acesso em: 5 dez. 2026.",
      // Episódio de podcast (7.13.4 e 7.13.5): a parte, com o todo pelo título, sem negrito.
      "EPISÓDIO 12: a escrita acadêmica. Locução: Carla Lima. *In*: PODCAST Escrever. Itajaí: Univali, 2 jun. 2021. Podcast. Disponível em: https://exemplo.org/podcast/12. Acesso em: 5 dez. 2026.",
      // Entrevista publicada numa revista: como o artigo, com o entrevistador.
      "HAMEL, Gary. Eficiência não basta: as empresas precisam inovar na gestão. Entrevistador: Chris Stanley. **HSM Management**, São Paulo, n. 79, mar. 2010.",
      // Conjunto de dados e programa (7.20): a versão depois do título e a descrição física.
      "INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA. **Censo Demográfico 2022**: resultados do universo. Rio de Janeiro: IBGE, 2023. 1 arquivo CSV. Disponível em: https://exemplo.org/censo. Acesso em: 5 dez. 2026.",
      "JASP TEAM. **JASP**. Versão 0.18.3. Amsterdam: University of Amsterdam, 2024. Disponível em: https://jasp-stats.org. Acesso em: 5 dez. 2026.",
      // Documento iconográfico (7.15): a data e o suporte.
      "KOBAYASHI, K. **Doença do xixi**. 1998. 1 fotografia, color., 46 cm x 63 cm.",
      // Correspondência (7.5): o título entre colchetes, o destinatário, o local, a data e o documento.
      "LISPECTOR, Clarice. **[Carta enviada para suas irmãs]**. Destinatário: Elisa Lispector; Tânia Lispector. Lisboa, 4 ago. 1944. 1 carta.",
      "MATTOS, M. D. **Paisagem-Quatro Barras**. 1987. 1 original de arte, óleo sobre tela, 40 cm x 50 cm. Coleção particular.",
      // Documento sonoro no todo (7.13.3).
      "MOSAICO. Compositor: Toquinho. Intérprete: Toquinho. Rio de Janeiro: Biscoito Fino, 2005. 1 CD (37 min).",
      // Pré-impressão (sem modelo na norma): o repositório com o destaque e "Preprint".
      "SILVA, Ana. Ansiedade e escrita acadêmica: um estudo exploratório. **PsyArXiv**, 10 abr. 2023. Preprint. DOI: 10.31234/osf.io/abcd1.",
      // Apresentação de slides (sem modelo na norma): como o documento eletrônico.
      "SOUZA, Ana Beatriz. **Normas da ABNT para trabalhos acadêmicos**. Itajaí: Univali, 10 ago. 2022. 28 slides. Disponível em: https://exemplo.org/slides. Acesso em: 5 dez. 2026.",
    ]);
  });

  it("as chamadas: o que não tem autor entra pelo título", () => {
    expect(chamadas(d, abnt)).toEqual([
      "(Central [...], 1998)",
      "(Como [...], 2020)",
      "(Mosaico, 2005)",
      "(Episódio [...], 2021)",
      "(Hamel, 2010)",
      "(Lispector, 1944)",
      "(Instituto Brasileiro de Geografia e Estatística, 2023)",
      "(JASP Team, 2024)",
      "(Silva, 2023)",
      "(Kobayashi, 1998)",
      "(Mattos, 1987)",
      "(Brasil [...], 1981)",
      "(Souza, 2022)",
    ]);
  });

  it("os rótulos no plural com mais de uma pessoa, quando a norma os põe assim", () => {
    const dois = [{ sobrenome: "Tremel", prenomes: "V." }, { sobrenome: "Garcia", prenomes: "M." }];
    const entrevista: Referencia = { ...porId("hamel2010"), papeis: { entrevistador: dois } };
    expect(daLista(doc([entrevista]), abnt)[0]).toContain("Entrevistadores: V. Tremel; M. Garcia.");
  });
});

describe("os oito tipos novos na APA (APA 7)", () => {
  const d = doc(prova);

  it("a lista, na forma do estilo da APA", () => {
    expect(daLista(d, apa)).toEqual([
      // O vídeo sem autor entra pelo canal (10.12).
      "Biblioteca Exemplo. (2020, 15 de março). *Como fazer um fichamento* [Vídeo]. YouTube. https://www.youtube.com/watch?v=exemplo",
      "*Brasil e parte da América do Sul: Mapa político, escolar, rodoviário, turístico e regional*. (1981). [Mapa]. Michalany.",
      "Hamel, G. (2010). Eficiência não basta: as empresas precisam inovar na gestão [Entrevista]. *HSM Management*, (79).",
      "Instituto Brasileiro de Geografia e Estatística. (2023). *Censo Demográfico 2022: Resultados do universo* [Conjunto de dados]. IBGE. https://exemplo.org/censo",
      "JASP Team. (2024). *JASP* (Versão 0.18.3) [Programa de computador]. University of Amsterdam. https://jasp-stats.org",
      "Kobayashi, K. (1998). *Doença do xixi* [1 fotografia, color., 46 cm x 63 cm].",
      // O podcast pela pessoa que o apresenta (10.13).
      "Lima, C. (Apresentador). (2021, 2 de junho). Episódio 12: a escrita acadêmica [Episódio de podcast]. Em *Podcast Escrever*. Univali. https://exemplo.org/podcast/12",
      // A carta citada com referência é a guardada num arquivo ou publicada (a comunicação pessoal fica fora da lista, 8.9).
      "Lispector, C. (1944). *[Carta enviada para suas irmãs]* [1 carta].",
      "Mattos, M. D. (1987). *Paisagem-Quatro Barras* [1 original de arte, óleo sobre tela, 40 cm x 50 cm]. Coleção particular.",
      // O filme pela direção (10.12).
      "Salles Júnior, W. (Diretor). (1998). *Central do Brasil* [Filme]. Le Studio Canal; Riofilme.",
      "Silva, A. (2023). *Ansiedade e escrita acadêmica: Um estudo exploratório* [Preprint]. PsyArXiv. https://doi.org/10.31234/osf.io/abcd1",
      "Souza, A. B. (2022, 10 de agosto). *Normas da ABNT para trabalhos acadêmicos* [28 slides]. Univali. https://exemplo.org/slides",
      // A música: o artista uma vez só, quando compõe e interpreta; o disco inteiro, [Álbum] (10.13).
      "Toquinho. (2005). *Mosaico* [Álbum]. Biscoito Fino.",
    ]);
  });

  it("as chamadas seguem a entrada da lista: a direção, o canal, o artista, quem apresenta", () => {
    expect(chamadas(d, apa)).toEqual([
      "(Salles Júnior, 1998)",
      "(Biblioteca Exemplo, 2020)",
      "(Toquinho, 2005)",
      "(Lima, 2021)",
      "(Hamel, 2010)",
      "(Lispector, 1944)",
      "(Instituto Brasileiro de Geografia e Estatística, 2023)",
      "(JASP Team, 2024)",
      "(Silva, 2023)",
      "(Kobayashi, 1998)",
      "(Mattos, 1987)",
      "(Brasil e parte da América do Sul, 1981)",
      "(Souza, 2022)",
    ]);
  });

  it("a música com compositor e intérprete diferentes: o compositor entra, e o intérprete vai entre colchetes", () => {
    const jura: Referencia = { ...porId("mosaico2005"), titulo: "Jura secreta", papeis: { compositor: [{ sobrenome: "Costa", prenomes: "Sueli" }], interprete: [{ sobrenome: "Simone" }] } };
    const [texto] = daLista(doc([jura]), apa);
    expect(texto).toMatch(/^Costa, S\. \(2005\)\. \*Jura secreta\* \[.*Simone.*\]/);
    expect(chamadas(doc([jura]), apa)).toEqual(["(Costa, 2005)"]);
  });

  it("a faixa de um disco: [Canção] e o disco depois de “Em”, como a APA 7 (10.13)", () => {
    const faixa: Referencia = { ...porId("mosaico2005"), id: "faixa", titulo: "Aquarela", publicacao: { titulo: "Mosaico" }, descricao: "1 CD, faixa 3" };
    expect(daLista(doc([faixa]), apa)).toEqual(["Toquinho. (2005). Aquarela [Canção]. Em *Mosaico*. Biscoito Fino."]);
    expect(daLista(doc([faixa]), abnt)).toEqual(["AQUARELA. Compositor: Toquinho. Intérprete: Toquinho. *In*: MOSAICO. Rio de Janeiro: Biscoito Fino, 2005. 1 CD, faixa 3."]);
  });
});

describe("os tipos novos no CSL-JSON (para levar e trazer, 5f-2)", () => {
  it("cada um vai para o tipo do Zotero, com os papéis nas variáveis de nome", () => {
    expect(prova.map((r) => paraCslJson(r).type)).toEqual(["motion_picture", "motion_picture", "song", "song", "interview", "personal_communication", "dataset", "software", "article", "graphic", "graphic", "map", "speech"]);
    expect(paraCslJson(porId("central1998"))).toMatchObject({
      director: [{ family: "Salles Júnior", given: "Walter" }],
      producer: [{ family: "Cohn", given: "Arthur" }],
      "script-writer": [{ family: "Bernstein", given: "Marcos" }, { family: "Carneiro", given: "João Emanuel" }],
      performer: [{ family: "Montenegro", given: "Fernanda" }, { family: "Oliveira", given: "Vinicius", "dropping-particle": "de" }],
      medium: "1 DVD (106 min)",
    });
    expect(paraCslJson(porId("lispector1944"))).toMatchObject({ recipient: [{ family: "Lispector", given: "Elisa" }, { family: "Lispector", given: "Tânia" }], genre: "1 carta" });
    expect(paraCslJson(porId("hamel2010"))).toMatchObject({ interviewer: [{ family: "Stanley", given: "Chris" }], "container-title": "HSM Management" });
    expect(paraCslJson(porId("podcast2021"))).toMatchObject({ host: [{ family: "Lima", given: "Carla" }] });
    expect(paraCslJson(porId("jasp2024"))).toMatchObject({ version: "0.18.3" });
    expect(paraCslJson(porId("brasil1981"))).toMatchObject({ scale: "1:600.000", genre: "1 mapa, color., 79 cm x 95 cm" });
  });
});

describe("o arquivo .apud desde a versão 32 e a biblioteca na versão 4", () => {
  it("as obras dos tipos novos vão e voltam no arquivo; um caso ou um papel que não existe estraga a obra", () => {
    expect(VERSAO_DO_ARQUIVO).toBeGreaterThanOrEqual(33);
    const r = lerArquivo(readFileSync(new URL("../../testes/artigos/univali-abnt/aqui-na-rua-nao-abnt.apud", import.meta.url), "utf8"));
    if (!r.ok) throw new Error(r.erro);
    const novas = prova.map((o) => ({ ...o, id: `f1b2-${o.id}` }));
    const t = { ...r.trabalho, documento: { ...r.trabalho.documento, referencias: [...r.trabalho.documento.referencias, ...novas] } };
    const volta = lerArquivo(escreverArquivo(t));
    if (!volta.ok) throw new Error(volta.erro);
    expect(volta.trabalho.documento.referencias.slice(-novas.length)).toEqual(novas);
    expect(conferirReferencia({ ...porId("central1998"), subtipo: "série" })).toBeNull();
    expect(conferirReferencia({ ...porId("central1998"), papeis: { elenco: [] } })).toBeNull();
  });

  it("a biblioteca grava na versão de hoje e guarda as obras; a da versão 3 abre como está", () => {
    expect(VERSAO_DA_BIBLIOTECA).toBeGreaterThanOrEqual(4);
    let biblioteca = BIBLIOTECA_VAZIA;
    for (const obra of prova) biblioteca = cadastrarNaBiblioteca(biblioteca, obra, "2026-12-05T12:00:00.000Z").biblioteca;
    const texto = escreverBiblioteca(biblioteca);
    const lida = lerBiblioteca(texto);
    if (!lida.ok) throw new Error(lida.erro);
    expect(lida.biblioteca.obras.map((o) => o.obra.tipo)).toEqual(prova.map((r) => r.tipo));
    const antiga = JSON.parse(texto);
    antiga.versao = 3;
    expect(lerBiblioteca(JSON.stringify(antiga))).toMatchObject({ ok: true });
  });
});
