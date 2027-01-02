// O arquivo de um modelo da pessoa (parte 4a-2, decisões 4 e 6): um arquivo
// .apudmodelo na pasta Documentos\Apud\Arquivos do Apud\Modelos (escolha do Francisco,
// 01/12/2026). É o mesmo arquivo que se manda para outra pessoa: desde a 4a-3,
// com o estilo CSL importado (e o pai, se ele for dependente); a 4a-4 põe as
// imagens (o logo) e os modelos de cima que não vêm no Apud.
//
// Um modelo da pessoa guarda só o que muda em relação ao modelo de onde vem
// ("Em branco + diferenças", como os que vêm no Apud), preso à revisão dele.
// Os que vêm no Apud são texto (modelos/*.txt); o da pessoa é JSON, como a
// cópia do modelo no .apud (modelos/arquivo.ts), porque é o Apud que o
// escreve, pelas telas (4b):
//
//   {
//     "formato": "apud-modelo",
//     "versao": 1,
//     "modelo": {
//       "id": "m-3f9a2c1d7b40", "nome": "APA – Revista X", "revisao": 1,
//       "dataDaRevisao": "01/12/2026", "notaDaRevisao": "Feito a partir de APA 7 (revisão 17).",
//       "herdaDe": { "id": "apa", "nome": "APA", "versao": "7", "revisao": 17 },
//       "citacoesDe": { ... },            (só com a peça trocável das citações)
//       "valores": { "texto": { "fonte": { "valor": "Arial", "origem": "Normas da Revista X" } } },
//       "atalhos": { },
//       "notas": { "texto": "comentário da seção" },
//       "estilos": [{ "nome": "revista-x.csl", "conteudo": "<?xml ..." }]   (só com estilo importado, 4a-3)
//     }
//   }
//
// Versão 2 (4a-3): os estilos CSL importados ("estilos": o estilo da revista e,
// se ele for dependente, o pai, como vieram). Um arquivo da versão 1 abre como
// está; um Apud que só conhece a 1 recusa o da 2 ("feito numa versão mais
// nova"), em vez de abrir o modelo sem o estilo.
//
// Versão 3 (4a-4): o arquivo para mandar a outra pessoa (decisão 6).
//   - "dadosDaInstituicao" no modelo (decisão 5): a logo, inteira, e o nome da
//     instituição, o curso e a cidade, que um trabalho novo recebe preenchidos;
//   - "deCima" ao lado do modelo, só no arquivo que se manda: os modelos da
//     pessoa de onde ele vem (e de onde vêm as citações), que não vêm no Apud,
//     cada um na mesma forma do "modelo", para quem recebe conseguir usar. Na
//     pasta, cada modelo fica no próprio arquivo, sem "deCima": quem importa
//     separa (modelos/importar.ts).
// Um arquivo das versões 1 e 2 abre como está.
//
// Versão 4 (5c): as regras da lista que viraram uma só (convertidas ao ler).
// Versão 5 (5d-1a): a regra "citação de citação, nas referências" ganhou efeito
// e pode valer "também a obra original". Nada muda na forma do arquivo: um da
// versão 4 abre como está.
// Versão 6 (5d-1b): a lista de referências ao fim de cada capítulo ("listas"),
// o título das obras consultadas e onde elas saem ("referências, obras
// consultadas"). Um arquivo da versão 5 abre como está.
// Versão 7 (5d-3): a ordem das referências ("ordem", na Lista de referências).
// Um arquivo da versão 6 abre como está.
//
// O código ("id") é do modelo e não muda quando ele é renomeado: é por ele
// que os modelos de baixo e os trabalhos o acham. Cada valor é lido de novo
// pelo tipo da propriedade, e um arquivo estragado, ou de um Apud mais novo,
// é recusado com o motivo, sem ser alterado.

import { ehEstiloDoApud, lerEstilosDoArquivo, type EstiloImportado } from "../citacoes/estilo-importado";
import { regraDeCitacao } from "./citacoes";
import { dadosDaInstituicaoDoArquivo, dadosDaInstituicaoParaArquivo, identificacaoDoArquivo, identificacaoParaArquivo, regrasDaVersao24, regrasDaVersao70, NO_LUGAR_DO_DESTAQUE, REGRAS_QUE_VIRARAM_UMA, separadoresDaVersao43, espacosDaVersao16, valoresDoArquivo, valoresParaArquivo } from "./arquivo";
import { caminho, elementoPeloId } from "./elementos";
import { semEscolhaEmPar } from "./letra-e-tamanho";
import { IMAGENS_DO_MODELO } from "./tipos";
import type { DadosDaInstituicao, IdentificacaoDoModelo, Modelo, ModeloResolvido, ReferenciaAModelo, ValorNoModelo, ValoresPorElemento } from "./tipos";
import { COMO_NO_ESTILO } from "./valores";

/** A extensão do arquivo de modelo (escolha do Francisco, 01/12/2026). */
export const EXTENSAO_DO_MODELO = ".apudmodelo";

/**
 * A versão do formato do arquivo de modelo. Sobe quando o formato mudar (2: os
 * estilos importados, 4a-3; 3: os dados da instituição e os modelos de cima,
 * 4a-4; 4: as regras da lista que viraram uma só, 5c; 5: a regra "citação de
 * citação, nas referências" com efeito, que pode valer "também a obra
 * original", 5d-1a; 6: a lista ao fim de cada capítulo e as obras consultadas,
 * 5d-1b; 7: a ordem das referências, 5d-3; 8: o órgão mais específico nas
 * regras "citação, entidade subordinada" e "referências, entidade
 * subordinada", 5g-2; 9: o sistema numérico, 14a: as regras "sistema de
 * chamada", "citação, forma do número", "referências, forma do número" e
 * "sistema numérico, com notas explicativas" com efeito, e os valores "pela ordem
 * em que aparecem no texto" na ordem da lista e "pelo número" no mesmo autor e
 * ano; 10: o sistema de notas, 14d-1: o valor "notas" em "sistema de chamada",
 * as regras "notas, forma das seguintes" e "notas, autor na forma curta", e "a
 * obra original em nota de rodapé" na citação de citação; 11: as expressões
 * latinas, a numeração e o lugar das notas, 14d-2: "expressões latinas" e o
 * destaque delas com efeito, e "numeração das notas", "lugar das notas" e
 * "título das notas de fim" na Nota de rodapé; 12: a regra "marcador da sub-lista" ganha o valor
 * "hífen", 3n-4a; 13: a página por dentro, 3n-1a: a numeração das linhas, as
 * colunas, a imagem de fundo e o título da seção no cabeçalho, e a imagem de
 * fundo nos dados da instituição, como a logo; 14: a Abertura por dentro, 3n-1b:
 * a posição da dedicatória e da epígrafe, a página em branco da Abertura, "texto
 * em página nova", a folha que separa os apêndices e os anexos, o subtítulo, a
 * cidade antes da data, a função e a instituição da banca e as peças novas da
 * folha de aprovação e do artigo; 15: as ilustrações por dentro, 3n-2a: o lugar
 * da identificação, o alinhamento dela e o da fonte, e "listas" na Lista de
 * ilustrações; 16: o sumário, o índice, o apêndice e os separadores, 3n-2b:
 * "travessão" passa a escrever o travessão (—), e a meia-risca (–) ganha o
 * nome "meia-risca": num arquivo até a 15, "travessão" num separador passa a
 * "meia-risca", com o mesmo PDF; 17: o texto por dentro, 3n-2c: o tamanho de
 * cada nível de título, o espaço antes e depois do parágrafo e "sob o texto da
 * alínea"; num arquivo até a 16 que escreve o espaço do Texto, o Parágrafo e a
 * citação longa ficam como eram, espacosDaVersao16); 18: o idioma do trabalho,
 * 3n-3a: as tabelas de Idiomas (Inglês, Espanhol, Francês, Italiano e Alemão);
 * 19: "como no texto" no tamanho e na entrelinha de todo elemento menos o Texto
 * (R6k-3); 20: "só em artigo" no "existe" da Página de título e "menos em
 * artigo" na página nova das peças da Abertura (R8f, o artigo em ABNT); 21: a
 * letra das partes de uma figura e o lugar dela e da legenda (R26b); 22: as
 * opções das Equações (R27a-1); 23: o recuo do parágrafo depois da equação
 * (R27a-2); 24: as opções dos Teoremas e definições (R27c);
 * 25: o elemento Código e as palavras dele em cada idioma (R27d-1); 26: o
 * elemento Algoritmo, igual (R27d-2); 27: a letra de cada título, "Eq. (3)",
 * "Fig. 2", "Tab. 1" e "Sec. 2.1" nas referências, o espaço das equações como
 * no LaTeX, as linhas da legenda sob o título, o espaço no sumário, o destaque
 * do cabeçalho das tabelas e as seções numeradas dos apêndices (R27o-3); 28: a
 * segunda logo nos dados da instituição, as logos perto da beira da folha, o
 * coorientador, a letra do nome na banca, a autoria da epígrafe e o lugar da
 * figura na página (R27o-4); 29: a forma das referências, com o destaque do
 * título virando a opção do livro e a da revista (R27o-5, regrasDaVersao70); 30:
 * a tabela curta, as figuras e as tabelas no fim, a forma do número delas, a nota
 * na linha do título ou sem rótulo, e a barra entre o número e o título (R27o-7);
 * 31: a página sem número, as linhas desde a primeira página, a lista em cada
 * bloco, a obra só em tabelas e figuras e a data original entre colchetes (R27o-8).
 * Fora a troca da 29, um arquivo das versões 4 a 30 abre como está (o modelo da pessoa só
 * guarda as diferenças: as regras novas vêm do modelo de cima); um Apud de
 * antes recusa o mais novo, com o aviso de sempre (os valores novos não valem nele).
 */
export const VERSAO_DO_ARQUIVO_DE_MODELO = 31;

/** O código de um modelo da pessoa: "m-" e 12 letras e números. */
const CODIGO = /^m-[a-z0-9]{6,32}$/;

type Json = Record<string, unknown>;
const objeto = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Um código novo para um modelo da pessoa, como "m-3f9a2c1d7b40". */
export function novoCodigoDeModelo(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `m-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** É o código de um modelo da pessoa (e não o de um que vem no Apud, tirado do nome). */
export const ehCodigoDaPessoa = (id: string) => CODIGO.test(id);

/** A referência a um modelo (para "herda de" e "citações de"), presa à revisão de agora. */
export function referenciaA(id: IdentificacaoDoModelo): ReferenciaAModelo {
  return { id: id.id, nome: id.nome, ...(id.versao ? { versao: id.versao } : {}), revisao: id.revisao };
}

/** Um modelo como vai para o arquivo (o "modelo", e cada um dos "deCima"). */
function modeloParaJson(m: Modelo): Json {
  const notas = Object.fromEntries(m.notasDosElementos);
  return {
    ...identificacaoParaArquivo(m.identificacao),
    valores: valoresParaArquivo(m.diferencas, false),
    atalhos: valoresParaArquivo(m.atalhos, false),
    ...(Object.keys(notas).length ? { notas } : {}),
    ...(m.estilos?.length ? { estilos: m.estilos.map(({ nome, conteudo }) => ({ nome, conteudo })) } : {}),
    ...(m.dadosDaInstituicao ? { dadosDaInstituicao: dadosDaInstituicaoParaArquivo(m.dadosDaInstituicao) } : {}),
  };
}

/** O texto do arquivo .apudmodelo de um modelo da pessoa, como fica na pasta. */
export function escreverArquivoDeModelo(m: Modelo): string {
  return JSON.stringify({ formato: "apud-modelo", versao: VERSAO_DO_ARQUIVO_DE_MODELO, modelo: modeloParaJson(m) }, null, 2) + "\n";
}

/**
 * O arquivo para mandar a outra pessoa (decisão 6): o modelo e os modelos da
 * pessoa de onde ele vem (`deCima`, de modelosDeCima, em da-pessoa.ts), na
 * ordem de cima para baixo. Os que vêm no Apud não vão: quem recebe já os tem.
 */
export function escreverArquivoParaMandar(m: Modelo, deCima: Modelo[]): string {
  const arquivo = {
    formato: "apud-modelo",
    versao: VERSAO_DO_ARQUIVO_DE_MODELO,
    modelo: modeloParaJson(m),
    ...(deCima.length ? { deCima: deCima.map(modeloParaJson) } : {}),
  };
  return JSON.stringify(arquivo, null, 2) + "\n";
}

/** O modelo e, num arquivo que alguém mandou, os modelos de cima que vieram junto (4a-4). */
export type LeituraDoModelo = { ok: true; modelo: Modelo; deCima: Modelo[] } | { ok: false; erro: string };

/**
 * Lê e confere o arquivo de um modelo da pessoa. Confere o formato, a versão,
 * a ficha (o código, o nome, a revisão e de onde ele vem) e cada valor, pelo
 * tipo da propriedade. A cadeia (se o modelo de cima existe e em que
 * revisão está) é conferida junto com os outros modelos (conferirModelos).
 */
export function lerArquivoDeModelo(texto: string): LeituraDoModelo {
  let dados: unknown;
  try {
    dados = JSON.parse(texto.replace(/^﻿/, ""));
  } catch {
    return { ok: false, erro: "o arquivo do modelo está estragado (o texto está incompleto ou foi alterado)" };
  }
  if (!objeto(dados) || dados.formato !== "apud-modelo") return { ok: false, erro: "o arquivo não é um modelo do Apud Editor" };
  if (typeof dados.versao !== "number" || !Number.isInteger(dados.versao) || dados.versao < 1) return { ok: false, erro: "falta a versão do arquivo do modelo" };
  if (dados.versao > VERSAO_DO_ARQUIVO_DE_MODELO) return { ok: false, erro: "este modelo foi feito numa versão mais nova do Apud Editor. Atualize o programa para usá-lo" };
  // Até a versão 3, as regras da lista que viraram uma só na 5c: convertidas ao ler.
  if (dados.versao < 4) for (const m of [dados.modelo, ...(Array.isArray(dados.deCima) ? dados.deCima : [])]) modeloAntesDa5c(m);
  // Até a 15, "travessão" num separador escrevia a meia-risca: passa a "meia-risca" (3n-2b, decisão A).
  if (dados.versao < 16) for (const m of [dados.modelo, ...(Array.isArray(dados.deCima) ? dados.deCima : [])]) if (objeto(m)) for (const grupo of [m.valores, m.atalhos]) separadoresDaVersao43(grupo);
  // Até a 16, o espaço do Texto não valia nos parágrafos e chegava à citação longa (3n-2c): o PDF sai igual.
  if (dados.versao < 17) {
    const deCima: unknown[] = Array.isArray(dados.deCima) ? dados.deCima : [];
    for (const m of [dados.modelo, ...deCima]) espacosDaVersao16(m, deCima);
  }
  // Até a 28, o destaque do título era uma regra só para o livro e a revista (R27o-5).
  if (dados.versao < 29) {
    const deCima: unknown[] = Array.isArray(dados.deCima) ? dados.deCima : [];
    for (const m of [dados.modelo, ...deCima]) {
      if (!objeto(m) || !objeto(m.valores) || !objeto(m.valores.citacoes)) continue;
      regrasDaVersao70(m.valores.citacoes, estiloDeCima(m, deCima), false);
      // Com um estilo importado, o destaque do modelo de cima também não mudava nada: as duas opções que o substituem não se herdam.
      const estilo = objeto(m.valores.citacoes["estilo csl"]) ? m.valores.citacoes["estilo csl"].valor : undefined;
      if (typeof estilo === "string" && !ehEstiloDoApud(estilo)) for (const regra of NO_LUGAR_DO_DESTAQUE) m.valores.citacoes[regra] ??= { valor: COMO_NO_ESTILO, origem: "estilo importado" };
    }
  }
  const modelo = modeloDoJson(dados.modelo);
  if (typeof modelo === "string") return { ok: false, erro: modelo };
  // Os modelos de cima que vieram junto (versão 3): cada um conferido como o modelo.
  const deCima: Modelo[] = [];
  if (dados.deCima !== undefined) {
    if (!Array.isArray(dados.deCima)) return { ok: false, erro: "os modelos de cima que vieram junto estão estragados" };
    for (const d of dados.deCima) {
      const lido = modeloDoJson(d);
      if (typeof lido === "string") return { ok: false, erro: `um dos modelos de cima que vieram junto está estragado: ${lido}` };
      if ([modelo, ...deCima].some((x) => x.identificacao.id === lido.identificacao.id)) return { ok: false, erro: `o modelo ${lido.identificacao.nome} veio duas vezes no arquivo` };
      deCima.push(lido);
    }
  }
  return { ok: true, modelo, deCima };
}

/** O estilo que um modelo em JSON herda: o do modelo de onde vêm as citações dele, subindo pelos que vieram no arquivo. */
function estiloDeCima(m: Json, deCima: readonly unknown[], passos = 0): string | undefined {
  const cima = objeto(m.citacoesDe) ? m.citacoesDe : objeto(m.herdaDe) ? m.herdaDe : undefined;
  if (!cima || passos > deCima.length) return undefined;
  if (cima.nome === "APA") return "apa.csl";
  const outro = deCima.find((d): d is Json => objeto(d) && d.id === cima.id);
  if (!outro) return undefined;
  const citacoes = objeto(outro.valores) && objeto(outro.valores.citacoes) ? outro.valores.citacoes : {};
  const estilo = objeto(citacoes["estilo csl"]) ? citacoes["estilo csl"].valor : undefined;
  return typeof estilo === "string" ? estilo : estiloDeCima(outro, deCima, passos + 1);
}

/**
 * Um modelo em JSON de um arquivo até a versão 3: as regras da lista que
 * viraram uma só (regrasDaVersao24). O estilo é o do próprio modelo ou, se ele
 * o herda, o do modelo do Apud de onde vem (APA: apa.csl; os outros: o da ABNT).
 */
function modeloAntesDa5c(m: unknown): void {
  if (!objeto(m) || !objeto(m.valores) || !objeto(m.valores.citacoes)) return;
  const de = objeto(m.herdaDe) && typeof m.herdaDe.nome === "string" ? m.herdaDe.nome : "";
  const daPeca = objeto(m.citacoesDe) && typeof m.citacoesDe.nome === "string" ? m.citacoesDe.nome : "";
  const citacoes = m.valores.citacoes as Record<string, unknown>;
  regrasDaVersao24(citacoes, (daPeca || de) === "APA" ? "apa.csl" : undefined);
  // Um estilo importado pelo próprio modelo não herda as escolhas da lista que a ABNT passou a escrever na 5c.
  const estilo = objeto(citacoes["estilo csl"]) ? (citacoes["estilo csl"] as { valor?: unknown }).valor : undefined;
  if (typeof estilo === "string" && !ehEstiloDoApud(estilo)) {
    for (const nome of REGRAS_DA_LISTA_DO_MODELO_DE_CIMA) citacoes[nome] ??= { valor: COMO_NO_ESTILO, origem: "estilo importado" };
  }
}

/** Um modelo do arquivo (o "modelo" ou um dos "deCima"), conferido, ou o motivo do erro. */
function modeloDoJson(m: unknown): Modelo | string {
  const identificacao = identificacaoDoArquivo(m);
  if (!identificacao || !objeto(m)) return "a ficha do modelo está estragada (o código, o nome, a revisão ou de onde ele vem)";
  if (!ehCodigoDaPessoa(identificacao.id)) return `o código do modelo (${identificacao.id}) está estragado`;
  if (!identificacao.nome.trim()) return "o modelo está sem nome";
  if (!Number.isInteger(identificacao.revisao) || identificacao.revisao < 1) return "a revisão do modelo precisa ser um número inteiro, como 1, 2 ou 3";
  if (!dataValida(identificacao.dataDaRevisao)) return "a data da revisão do modelo precisa estar no formato dia/mês/ano";
  // Todo modelo da pessoa vem de outro: "criar do zero" é partir do Em branco (decisão 3).
  if (!identificacao.herdaDe) return "o modelo não diz de qual modelo ele vem";
  const nome = identificacao.nome;
  // Um elemento que este Apud não conhece (mesmo sem valores) é sinal de um arquivo de outro Apud ou estragado.
  for (const grupo of [m.valores, m.atalhos]) {
    const desconhecido = objeto(grupo) ? Object.keys(grupo).find((el) => !elementoPeloId(el)) : undefined;
    if (desconhecido) return `o modelo está estragado: o elemento “${desconhecido}” não existe nesta versão do programa`;
  }
  const diferencas = valoresDoArquivo(m.valores, false, nome);
  if (typeof diferencas === "string") return `o modelo está estragado: ${diferencas}`;
  const atalhos = valoresDoArquivo(m.atalhos, true, nome);
  if (typeof atalhos === "string") return `o modelo está estragado: ${atalhos}`;
  const problema = conferirValores(diferencas);
  if (problema) return `o modelo está estragado: ${problema}`;
  const notasDosElementos = new Map<string, string>();
  if (m.notas !== undefined) {
    if (!objeto(m.notas)) return "o modelo está estragado: os comentários das seções";
    for (const [el, nota] of Object.entries(m.notas)) {
      if (typeof nota !== "string" || !elementoPeloId(el)) return `o modelo está estragado: o comentário de “${el}”`;
      notasDosElementos.set(el, nota);
    }
  }
  // Os estilos importados (4a-3): cada um conferido; se o estilo escolhido existe é conferido junto com a cadeia.
  let estilos: Modelo["estilos"];
  if (m.estilos !== undefined) {
    const lidos = lerEstilosDoArquivo(m.estilos);
    if (typeof lidos === "string") return `o modelo está estragado: ${lidos}`;
    if (lidos.length) estilos = lidos;
  }
  // Os dados da instituição (versão 3).
  let dadosDaInstituicao: DadosDaInstituicao | undefined;
  if (m.dadosDaInstituicao !== undefined) {
    const lidos = dadosDaInstituicaoDoArquivo(m.dadosDaInstituicao);
    if (typeof lidos === "string") return `o modelo está estragado: ${lidos}`;
    if (Object.keys(lidos).length) dadosDaInstituicao = lidos;
  }
  // Até a R22b, um modelo feito a partir da APA guardava a letra e o tamanho num par: ficam soltos.
  const soltos = semEscolhaEmPar({ valores: diferencas, atalhos });
  return { identificacao, diferencas: soltos.valores, atalhos: soltos.atalhos, notasDosElementos, ...(estilos ? { estilos } : {}), ...(dadosDaInstituicao ? { dadosDaInstituicao } : {}) };
}

/**
 * O que a conferência dos modelos em texto também confere, valor por valor:
 * uma escolha tem o valor entre as opções, e uma regra de citação com efeito
 * não fica "desligada" (5a-3).
 */
function conferirValores(valores: ValoresPorElemento): string | undefined {
  for (const [el, props] of valores) {
    for (const [nome, v] of props) {
      if (v.situacao.tipo === "escolha" && !v.situacao.opcoes.includes(v.texto)) return `o valor “${v.texto}” de “${nome}” em “${caminho(el)}” não está entre as opções da escolha`;
      if (el === "citacoes" && v.situacao.tipo === "desligada" && regraDeCitacao(nome)?.aplicada) return `“${nome}” tem efeito nas citações e não pode ficar desligada`;
    }
  }
  return undefined;
}

function dataValida(texto: string): boolean {
  const partes = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!partes) return false;
  const [dia, mes, ano] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

/** "01/12/2026": a data de hoje, como os modelos escrevem. */
export function dataDeHoje(agora = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${dois(agora.getDate())}/${dois(agora.getMonth() + 1)}/${agora.getFullYear()}`;
}

// ---------------------------------------------------------------------------
// Fazer um modelo a partir de outro (decisão 4)

export interface OpcoesDoModeloNovo {
  /** As diferenças em relação ao modelo de onde ele vem (sem nada, uma cópia). */
  diferencas?: ValoresPorElemento;
  atalhos?: ValoresPorElemento;
  /** O modelo de onde vêm as citações (a peça trocável, decisão 12). */
  citacoesDe?: ModeloResolvido;
  nota?: string;
  data?: string;
  codigo?: string;
}

/**
 * Um modelo da pessoa novo, feito a partir de outro (decisão 4: APA › revista
 * › cópia da pessoa), preso à revisão de agora do modelo de cima. Os valores
 * passam a dizer que vêm do modelo novo.
 */
export function modeloAPartirDe(base: ModeloResolvido, nome: string, opcoes: OpcoesDoModeloNovo = {}): Modelo {
  const de = base.identificacao;
  const comNome = (v: ValoresPorElemento | undefined): ValoresPorElemento =>
    new Map([...(v ?? new Map())].map(([el, props]) => [el, new Map([...props].map(([p, x]) => [p, { ...x, de: nome }]))]));
  return {
    identificacao: {
      id: opcoes.codigo ?? novoCodigoDeModelo(),
      nome,
      revisao: 1,
      dataDaRevisao: opcoes.data ?? dataDeHoje(),
      notaDaRevisao: opcoes.nota ?? `Feito a partir de ${de.nome}${de.versao ? ` ${de.versao}` : ""} (revisão ${de.revisao}).`,
      herdaDe: referenciaA(de),
      ...(opcoes.citacoesDe ? { citacoesDe: referenciaA(opcoes.citacoesDe.identificacao) } : {}),
    },
    diferencas: comNome(opcoes.diferencas),
    atalhos: comNome(opcoes.atalhos),
    notasDosElementos: new Map(),
  };
}

/** O modelo com uma revisão nova (a pessoa mudou alguma coisa nele, 4b): a revisão sobe, com a nota e a data. */
export function novaRevisao(m: Modelo, nota: string, data = dataDeHoje()): Modelo {
  return { ...m, identificacao: { ...m.identificacao, revisao: m.identificacao.revisao + 1, dataDaRevisao: data, notaDaRevisao: nota } };
}

/** O modelo com outro nome. O código fica, e os modelos de baixo e os trabalhos continuam achando o modelo por ele. */
export function renomearModelo(m: Modelo, nome: string): Modelo {
  const comNome = (v: ValoresPorElemento): ValoresPorElemento => new Map([...v].map(([el, props]) => [el, new Map([...props].map(([p, x]) => [p, { ...x, de: nome }]))]));
  return { ...m, identificacao: { ...m.identificacao, nome }, diferencas: comNome(m.diferencas), atalhos: comNome(m.atalhos) };
}

/** O modelo com as citações vindo de outro (a peça trocável), ou sem a peça (undefined). */
export function comCitacoesDe(m: Modelo, fonte: ModeloResolvido | undefined): Modelo {
  const { citacoesDe: _antiga, ...resto } = m.identificacao;
  return { ...m, identificacao: fonte ? { ...resto, citacoesDe: referenciaA(fonte.identificacao) } : resto };
}

/**
 * O modelo com os dados da instituição (decisão 5, 4a-4): a logo e o nome, o
 * curso e a cidade que um trabalho novo recebe preenchidos. Um campo vazio
 * (ou sem a logo) não fica escrito: vale o do modelo de cima. As telas são da
 * 4b; para a logo sair na capa, as faixas do modelo pedem "logo".
 */
export function comDadosDaInstituicao(m: Modelo, dados: DadosDaInstituicao | undefined): Modelo {
  const { dadosDaInstituicao: _antigos, ...resto } = m;
  const limpos: DadosDaInstituicao = {};
  for (const campo of ["instituicao", "curso", "cidade"] as const) {
    const t = dados?.[campo]?.trim();
    if (t) limpos[campo] = t;
  }
  for (const qual of IMAGENS_DO_MODELO) if (dados?.[qual]) limpos[qual] = dados[qual];
  return Object.keys(limpos).length ? { ...resto, dadosDaInstituicao: limpos } : resto;
}

/**
 * O modelo com um estilo CSL importado (4a-3): guarda o estilo (e o pai, num
 * dependente), escreve a regra "estilo csl" com o nome dele e o recuo das
 * linhas seguintes da lista "como no estilo" (escolha do Francisco,
 * 01/12/2026: 1,27 cm se o estilo pede, nenhum se não pede). As mudanças por
 * cima do estilo ficam como estão: sem pedido, a lista sai como no Zotero.
 * As telas são da 4b.
 */
/**
 * As mudanças por cima que um modelo do Apud escreve para o estilo dele (a ABNT:
 * o sobrenome em maiúsculas, os prenomes, as palavras, os meses; desde a 5c) e
 * que um estilo importado não herda: ao importar, voltam a "como no estilo".
 */
export const REGRAS_DA_LISTA_DO_MODELO_DE_CIMA = REGRAS_QUE_VIRARAM_UMA.map((t) => t.nova);

/**
 * O que um estilo importado escreve no modelo (4a-3): a regra "estilo csl", o
 * recuo das linhas seguintes "como no estilo" e as escolhas da lista do modelo
 * de cima "como no estilo". `propria` diz se o modelo escreve ele mesmo uma
 * regra (e não o estilo de antes): essa fica. Serve ao modelo
 * (`comEstiloImportado`) e ao trabalho que escolhe um estilo pronto em "Como
 * citar" (`modeloComEstiloEscolhido`, 14b-2): os dois saem iguais.
 */
function escritasDoEstilo(nome: string, importado: EstiloImportado, propria: (regra: string) => boolean): Array<[string, string, ValorNoModelo]> {
  const origem = `estilo importado: ${importado.ficha.titulo}`;
  const saida: Array<[string, string, ValorNoModelo]> = [
    ["citacoes", "estilo csl", { valor: { tipo: "texto", valor: importado.nome }, texto: importado.nome, origem, situacao: { tipo: "confirmada" }, de: nome }],
    [
      "referencias",
      "recuo das linhas seguintes",
      { valor: { tipo: "opcao", valor: COMO_NO_ESTILO }, texto: COMO_NO_ESTILO, origem, situacao: { tipo: "ajustavel" }, de: nome },
    ],
  ];
  // As escolhas da lista do modelo de cima (os prenomes e o sobrenome da ABNT, as palavras, os
  // meses) são dele: o estilo da revista sai como no Zotero, e a pessoa pede o que quiser por cima (5c).
  // O que o próprio modelo já escreve fica (vale em qualquer estilo).
  for (const nomeDaRegra of REGRAS_DA_LISTA_DO_MODELO_DE_CIMA) {
    if (propria(nomeDaRegra)) continue;
    const lido = regraDeCitacao(nomeDaRegra)!.tipo.ler(COMO_NO_ESTILO, nomeDaRegra);
    if (lido.ok) saida.push(["citacoes", nomeDaRegra, { valor: lido.valor, texto: lido.texto, origem, situacao: { tipo: "confirmada" }, de: nome }]);
  }
  return saida;
}

export function comEstiloImportado(m: Modelo, importado: EstiloImportado): Modelo {
  const diferencas = new Map([...m.diferencas].map(([el, props]) => [el, new Map(props)]));
  const propria = (regra: string) => {
    const v = m.diferencas.get("citacoes")?.get(regra);
    return !!v && !v.origem.startsWith("estilo importado");
  };
  for (const [el, propriedade, valor] of escritasDoEstilo(m.identificacao.nome, importado, propria)) {
    if (!diferencas.has(el)) diferencas.set(el, new Map());
    diferencas.get(el)!.set(propriedade, valor);
  }
  // Os estilos que o modelo já tinha e não são do novo saem (um modelo usa um estilo só).
  return { ...m, diferencas, estilos: importado.estilos.map(({ nome: n, conteudo }) => ({ nome: n, conteudo })) };
}

/**
 * O modelo de um trabalho com um estilo pronto escolhido em "Como citar"
 * (14b-2): o mesmo que `comEstiloImportado` escreve, por cima do modelo já
 * somado, com a cópia do estilo (e do pai). Num modelo da pessoa, o que ele
 * mesmo escreve (`de` igual ao nome dele) fica, como em `comEstiloImportado`;
 * num modelo que vem no Apud (a ABNT, a APA), nada é "próprio", e o resultado
 * é o de um modelo feito a partir dele com o estilo.
 */
export function modeloComEstiloEscolhido(m: ModeloResolvido, importado: EstiloImportado): ModeloResolvido {
  const nome = m.identificacao.nome;
  const valores = new Map([...m.valores].map(([el, props]) => [el, new Map(props)]));
  const daPessoa = ehCodigoDaPessoa(m.identificacao.id);
  const propria = (regra: string) => {
    const v = m.valores.get("citacoes")?.get(regra);
    return daPessoa && !!v && v.de === nome && !v.origem.startsWith("estilo importado");
  };
  for (const [el, propriedade, valor] of escritasDoEstilo(nome, importado, propria)) {
    if (!valores.has(el)) valores.set(el, new Map());
    valores.get(el)!.set(propriedade, valor);
  }
  return { ...m, valores, estilos: importado.estilos.map(({ nome: n, conteudo }) => ({ nome: n, conteudo })) };
}
