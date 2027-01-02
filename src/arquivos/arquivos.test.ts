import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { escreverArquivo, escreverConferido, lerArquivo, TextoQueNaoAbre, VERSAO_DO_ARQUIVO, type Trabalho } from "./formato";
import { oQueMudou } from "../modelos/mudou";
import { adicionarAAbertura, documentoVazio, FIM_DA_ABERTURA, VERSAO_DO_FORMATO, type Bloco, type Figura, type Imagem, type Referencia, type TrechoDaReferencia } from "../documento/modelo";
import { estilosEmbutidos, modeloEmbutido } from "../modelos/embutidos";
import { comOsResumosDeAntes, comOsResumosDeHoje } from "./resumos-para-os-testes";
import { ajustesDaVersao24, modeloDoArquivo, modeloParaArquivo, REGRAS_NOVAS_DA_5C, REGRAS_NOVAS_DA_5D, PROPRIEDADES_NOVAS_DA_5D_1B, PROPRIEDADES_NOVAS_DA_5D_3, PROPRIEDADES_NOVAS_DA_R26B, PROPRIEDADES_NOVAS_DA_R27A, PROPRIEDADES_NOVAS_DA_R27A_2, PROPRIEDADES_NOVAS_DA_R27O_3, PROPRIEDADES_NOVAS_DA_R27O_4, PROPRIEDADES_NOVAS_DA_R27O_5, PROPRIEDADES_NOVAS_DA_R27O_7, PROPRIEDADES_NOVAS_DA_R27O_8, REGRA_AJUSTAVEL_NA_R27O_8, PROPRIEDADES_NOVAS_DA_R27C, PROPRIEDADES_NOVAS_DA_R27D, PROPRIEDADES_NOVAS_DA_R27D_2, PROPRIEDADES_NOVAS_DA_14A, PROPRIEDADES_NOVAS_DA_14D_1, PROPRIEDADES_NOVAS_DA_14D_2, PROPRIEDADES_NOVAS_DA_3N_1A, PROPRIEDADES_NOVAS_DA_3N_1B, PROPRIEDADES_NOVAS_DA_3N_2A, PROPRIEDADES_NOVAS_DA_3N_2B, PROPRIEDADES_NOVAS_DA_3N_3A, ESPACOS_QUE_VINHAM_DO_TEXTO, REGRAS_DE_SEPARADOR, REGRAS_LATINAS_DA_14D_2, separadoresDaVersao43, REGRA_LIGADA_NA_14A, REGRAS_QUE_VIRARAM_UMA } from "../modelos/arquivo";
import { regraDeCitacao } from "../modelos/citacoes";
import { modeloComAjustes, nomeDasParadas } from "../modelos/ajustes";
import { aberturaDoTrabalho, comAberturaDoTrabalho, naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";
import { fimDaAbertura, textoDe, comTexto } from "../documento/lista";
import { tituloDoComecoDe } from "../documento/titulo-do-comeco";
import { normaDoTrabalho } from "../modelos/norma";
import { documentoParaTypstComLista, doProcessador } from "../conversor/com-lista";
import { semAMargem, textoDaReferencia } from "../citacoes/lista";
import { aMaoSemONumero, comAsMudancas } from "../citacoes/lista-a-mao";
import { numeraNaMargem } from "../citacoes/numerico";
import { carregarModelo, modeloComEstiloDoZotero, modeloComEstiloPronto, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { gabaritoDo } from "../../scripts/word-lib";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import type { ModeloResolvido, ValoresPorElemento } from "../modelos/tipos";
import { SalvamentoAutomatico } from "./salvamento";
import { nomeDoDocx, nomeDoPdf, type Armazenamento } from "./armazenamento";
import { lerBiblioteca } from "../biblioteca/arquivo";
import { ligarAoAbrir } from "../biblioteca/biblioteca";

const referencias = JSON.parse(
  readFileSync(join(import.meta.dirname, "..", "..", "testes", "prova", "referencias.json"), "utf8"),
) as Referencia[];

/**
 * O modelo sem a linha e o arquivo .txt de onde cada valor veio: isso só serve
 * para as mensagens de quem escreve o modelo, e não vai para o .apud.
 */
function semLugar(m: ModeloResolvido): ModeloResolvido {
  const limpar = (v: ValoresPorElemento): ValoresPorElemento =>
    new Map([...v].map(([el, props]) => [el, new Map([...props].map(([p, x]) => [p, (({ arquivo: _a, linha: _l, ...resto }) => resto)(x)]))]));
  // As normas e o dia da conferência (17b) são só do cartão do modelo que vem no Apud: o .apud não os guarda.
  const semNormas = ({ normas: _n, conferidoEm: _c, ...resto }: ModeloResolvido["identificacao"]) => resto;
  return { ...m, identificacao: semNormas(m.identificacao), cadeia: m.cadeia.map(semNormas), valores: limpar(m.valores), atalhos: limpar(m.atalhos) };
}

/** O modelo como ele fica guardado no .apud. */
function copiaNoArquivo(nome: string): ModeloResolvido {
  const m = modeloDoArquivo(JSON.parse(JSON.stringify(modeloParaArquivo(modeloEmbutido(nome)))));
  if (typeof m === "string") throw new Error(m);
  return m;
}

/** Os elementos que ganharam propriedades na etapa 3g: a cópia do modelo de um arquivo antigo é completada com elas. */
const ELEMENTOS_DA_3G = new Set(["abertura.listas", "abertura.listas.ilustracoes", "abertura.listas.tabelas", "depois", "depois.glossario", "depois.apendice", "depois.anexo"]);
/** Os elementos novos (ou que deixaram de ser guardados) da 3h: o cabeçalho, a ficha, as peças da página de título e as peças novas. */
const daEtapa3h = (el: string) =>
  el === "pagina.cabecalho" ||
  el === "abertura.fichaCatalografica" ||
  el === "abertura.paginaDeTitulo" ||
  el.startsWith("abertura.paginaDeTitulo.pecas") ||
  el === "abertura.pecas.notaDoAutor";
/** Os elementos novos da 3j: a errata, a folha de aprovação, as listas de siglas e de símbolos e as peças da data e da banca. */
const daEtapa3j = (el: string) =>
  ["abertura.errata", "abertura.folhaDeAprovacao", "abertura.listas.siglas", "abertura.listas.simbolos"].includes(el) ||
  /^abertura\.(paginaDeTitulo\.)?pecas\.(dataDeAprovacao|banca)$/.test(el);
/**
 * As propriedades novas da 3k-1a: a hifenização, a forma do número dos títulos, o ponto depois dele, a numeração das
 * figuras e tabelas, o formato da data, os níveis do sumário e a numeração das páginas em partes. E o frente e verso (impressão,
 * margens invertidas, número do verso, seção primária em página ímpar), que a cópia da ABNT já tinha como notas da norma.
 */
const DA_3K_1A = new Set([
  "texto › hifenização",
  "titulos › forma do número",
  "titulos › ponto depois do número",
  "ilustracoes › numeração",
  "abertura › formato da data",
  "abertura.sumario › níveis",
  "pagina.numero.antesDoTexto › algarismos",
  "pagina.numero.texto › algarismos",
  "pagina.numero.texto › contagem",
  // Na ABNT já estavam na cópia (como notas da norma); na APA, não.
  "pagina › impressão",
  "pagina › margens, inverter no verso",
  "pagina.numero › página no verso, posição do número",
  "titulos.nivel1 › seção primária, em frente e verso",
]);
/**
 * As propriedades novas da 3k-1b: a forma das afiliações (nas peças da capa e da página de título), o sobrenome do
 * autor no cabeçalho e a página de título que não ocupa uma página própria (as marcas do MLA).
 */
const DA_3K_1B = new Set([
  "pagina.cabecalho › sobrenome do autor",
  "abertura.paginaDeTitulo › ocupa uma página própria",
  "abertura.pecas.afiliacao › forma",
  "abertura.pecas.afiliacao › números",
  "abertura.paginaDeTitulo.pecas.afiliacao › forma",
  "abertura.paginaDeTitulo.pecas.afiliacao › números",
]);
/** O que a 3l-1 pôs na cópia do modelo: o Quadro feito como tabela (os fios, as células e a largura dele). */
const DA_3L_1 = new Set(["ilustracoes.tabela.quadro › fios", "ilustracoes.tabela.quadro › alinhamento das células", "ilustracoes.tabela.quadro › largura"]);
/** O que a cópia de um arquivo até a 17 ganha da 3m-1. */
const DA_3M_1 = new Set(["citacaoLonga › recuo dos parágrafos seguintes"]);
/** O que a cópia de um arquivo até a 18 pode ganhar da 5a-3: as regras de citação com efeito que ela não tinha. */
const daEtapa5a3 = (n: string) => n.startsWith("citacoes › ") && regraDeCitacao(n.slice("citacoes › ".length))?.aplicada === true;
/** As regras de citação que mudaram de forma na 5a-3 (copiaDaVersao18): o valor muda, com o mesmo resultado. */
const MUDARAM_NA_5A_3 = new Set(["citacoes › citação, mesmo sobrenome", "citacoes › citação, mesmo autor e ano, ordem das letras"]);
/** A regra que a 5a-3 juntou a outra ("citação, mesmo sobrenome"). */
const SAIU_NA_5A_3 = "citacoes › citação, mesmo sobrenome e ano";
/** As regras da lista que viraram uma só na 5c (a antiga sai; a nova ganha o valor dela, se ela mudava o estilo). */
const SAIRAM_NA_5C = new Set(REGRAS_QUE_VIRARAM_UMA.map((t) => `citacoes › ${t.antiga}`));
const DA_5C = new Set([...REGRAS_QUE_VIRARAM_UMA.map((t) => `citacoes › ${t.nova}`), ...REGRAS_NOVAS_DA_5C.map((n) => `citacoes › ${n}`), ...REGRAS_NOVAS_DA_5D.map((n) => `citacoes › ${n}`), ...[...PROPRIEDADES_NOVAS_DA_5D_1B, ...PROPRIEDADES_NOVAS_DA_5D_3].map(([e, n]) => `${e} › ${n}`)]);

/** As regras da 14a (versão 35): entram com o valor do Em branco; a que estava desligada na ABNT passa a valer, com o mesmo valor. */
const DA_14A = new Set([...PROPRIEDADES_NOVAS_DA_14A, ...PROPRIEDADES_NOVAS_DA_14D_1, ...PROPRIEDADES_NOVAS_DA_14D_2].map(([e, n]) => `${e} › ${n}`));
/** As propriedades da Nota de rodapé que entraram na 14d-2 (versão 39), no valor do Em branco. */
const DA_14D_2 = new Set(PROPRIEDADES_NOVAS_DA_14D_2.map(([e, n]) => `${e} › ${n}`));
/** As latinas, que a ABNT tinha desligadas e que a 14d-2 pôs no valor do Em branco ("não usar"; o teste da versão 38 confere). */
const LATINAS = new Set(REGRAS_LATINAS_DA_14D_2.map((n) => `citacoes › ${n}`));
/** As propriedades da página por dentro (3n-1a, versão 41), no valor do Em branco. */
const DA_3N_1A = new Set(PROPRIEDADES_NOVAS_DA_3N_1A.map(([e, n]) => `${e} › ${n}`));
/** As propriedades da Abertura por dentro (3n-1b, versão 42), no valor do Em branco. */
const DA_3N_1B = new Set(PROPRIEDADES_NOVAS_DA_3N_1B.map(([e, n]) => `${e} › ${n}`));
/** As propriedades das ilustrações por dentro (3n-2a, versão 43), no valor do Em branco. */
const DA_3N_2A = new Set(PROPRIEDADES_NOVAS_DA_3N_2A.map(([e, n]) => `${e} › ${n}`));
/** As propriedades do sumário, do apêndice e do índice (3n-2b, versão 44), no valor do Em branco. */
const DA_3N_2B = new Set(PROPRIEDADES_NOVAS_DA_3N_2B.map(([e, n]) => `${e} › ${n}`));
/**
 * O espaço que a citação longa e as palavras-chave herdavam do Texto (3n-2c, versão 45): fica escrito
 * nelas, com o mesmo valor, nas cópias em que vinha do Texto (o Em branco e a APA; a ABNT já o escreve).
 */
const DA_3N_2C = new Set(ESPACOS_QUE_VINHAM_DO_TEXTO.map(([e, n]) => `${e} › ${n}`));
/** As tabelas de Idiomas (3n-3a, versão 46), no valor do Em branco. */
const DA_3N_3A = new Set(PROPRIEDADES_NOVAS_DA_3N_3A.map(([e, n]) => `${e} › ${n}`));
/** Tira da cópia do modelo o que as versões 63 e 64 trouxeram (R27d-1 e R27d-2): o elemento do código, o do algoritmo e as palavras deles em cada idioma. Devolve o que tirou. */
function semOCodigo(valores: Record<string, Record<string, unknown>>, novas: ReadonlyArray<readonly [string, string]> = [...PROPRIEDADES_NOVAS_DA_R27D, ...PROPRIEDADES_NOVAS_DA_R27D_2]): string[] {
  const tirados: string[] = [];
  for (const [el, n] of novas) {
    if (valores[el]?.[n] === undefined) continue;
    tirados.push(`${el} › ${n}`);
    delete valores[el][n];
    if (!Object.keys(valores[el]).length) delete valores[el];
  }
  return tirados;
}

/** A data da obra original, que a R27o-8 tornou ajustável na APA e no Em branco, de volta a como a cópia de antes a guardava (fixa). */
function aDataDeAntes<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  const data = m.valores.citacoes?.[REGRA_AJUSTAVEL_NA_R27O_8] as { de?: string; situacao?: unknown } | undefined;
  if (data && data.de !== "ABNT" && data.situacao !== undefined) {
    expect(data.situacao).toBe("ajustável");
    m.valores.citacoes = { ...m.valores.citacoes, [REGRA_AJUSTAVEL_NA_R27O_8]: (({ situacao: _, ...resto }) => resto)(data) };
  }
  return m;
}
/** O modelo regravado sem as opções da R27o-8 (versão 73), que têm de estar nele, no valor do Em branco. */
function semAR27o8<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  expect(semOCodigo(m.valores, PROPRIEDADES_NOVAS_DA_R27O_8)).toEqual(PROPRIEDADES_NOVAS_DA_R27O_8.map(([e, n]) => `${e} › ${n}`));
  return aDataDeAntes(m);
}
type ComResumos = { tipo?: unknown; trechos?: unknown[]; paragrafos?: unknown[][] };
/** O modelo regravado sem as opções da R27o-7 (versão 72), que têm de estar nele: a tabela continua a se partir, e as outras, no valor do Em branco. */
function semAR27o7<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  expect(m.valores["ilustracoes.tabela"]["tabela curta"]).toMatchObject({ valor: "pode se partir" });
  expect(semOCodigo(m.valores, PROPRIEDADES_NOVAS_DA_R27O_7)).toEqual(PROPRIEDADES_NOVAS_DA_R27O_7.map(([e, n]) => `${e} › ${n}`));
  return semAR27o8(m);
}
/** E sem as da R27o-5 (versão 71), que também têm de estar nele, todas no valor do Em branco. */
function semAR27o5<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  expect(semOCodigo(m.valores, PROPRIEDADES_NOVAS_DA_R27O_5)).toEqual(PROPRIEDADES_NOVAS_DA_R27O_5.map(([e, n]) => `${e} › ${n}`));
  return semAR27o7(m);
}
/** O JSON de um arquivo até a 70 com a cópia do modelo como ela abre desde a R27o-5: sem o destaque do título (que virou duas opções) e com "sem local" e "sem editora" ajustáveis. */
function deAntesDaR27o5(texto: string) {
  const j = JSON.parse(texto);
  const c = j.modelo.valores.citacoes as Record<string, { valor?: unknown }>;
  // Nestes arquivos, o destaque é o negrito do próprio estilo: sai sem deixar nada.
  expect([undefined, "negrito"]).toContain(c["referências, destaque do título"]?.valor);
  delete c["referências, destaque do título"];
  for (const n of ["referências, sem local", "referências, sem editora"]) if (c[n]) c[n] = { ...c[n], situacao: "ajustável" } as { valor?: unknown };
  return j;
}
/** E sem as da R27o-4 (versão 70). */
function semAR27o4<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  expect(semOCodigo(m.valores, PROPRIEDADES_NOVAS_DA_R27O_4)).toEqual(PROPRIEDADES_NOVAS_DA_R27O_4.map(([e, n]) => `${e} › ${n}`));
  return semAR27o5(m);
}
/** E sem as da R27o-3 (versão 69), nem as de depois. */
function semAR27o3<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  expect(semOCodigo(m.valores, PROPRIEDADES_NOVAS_DA_R27O_3)).toEqual(PROPRIEDADES_NOVAS_DA_R27O_3.map(([e, n]) => `${e} › ${n}`));
  return semAR27o4(m);
}

/** As opções da figura com partes (R26b, versão 59) e as das equações (R27a-1, versão 60; R27a-2, versão 61) e dos teoremas (R27c, versão 62) e do código (R27d-1, versão 63) e do algoritmo (R27d-2, versão 64) as da R27o-3 (versão 69) e as da R27o-4 (versão 70), no valor do Em branco. */
const DA_R26B = new Set([...PROPRIEDADES_NOVAS_DA_R26B, ...PROPRIEDADES_NOVAS_DA_R27A, ...PROPRIEDADES_NOVAS_DA_R27A_2, ...PROPRIEDADES_NOVAS_DA_R27C, ...PROPRIEDADES_NOVAS_DA_R27D, ...PROPRIEDADES_NOVAS_DA_R27D_2, ...PROPRIEDADES_NOVAS_DA_R27O_3, ...PROPRIEDADES_NOVAS_DA_R27O_4, ...PROPRIEDADES_NOVAS_DA_R27O_5, ...PROPRIEDADES_NOVAS_DA_R27O_7, ...PROPRIEDADES_NOVAS_DA_R27O_8].map(([e, n]) => `${e} › ${n}`));
/** O modelo regravado sem as opções da figura com partes e das equações, que nenhum arquivo até a 58 tinha. */
function semAR26b<M extends { valores: Record<string, Record<string, unknown>> }>(m: M): M {
  const valores: Record<string, Record<string, unknown>> = {};
  for (const [el, props] of Object.entries(m.valores)) {
    const ficam = Object.entries(props).filter(([n]) => !DA_R26B.has(`${el} › ${n}`));
    if (ficam.length || !Object.keys(props).length) valores[el] = Object.fromEntries(ficam);
  }
  return aDataDeAntes({ ...m, valores });
}
/** A cópia regravada sem as tabelas de Idiomas da 3n-3a (e sem os elementos que ficam vazios). */
function semOsIdiomas(m: { valores: Record<string, Record<string, unknown>> }) {
  return { ...m, valores: Object.fromEntries(Object.entries(semAR26b(m).valores).filter(([el]) => el !== "idiomas" && !el.startsWith("idiomas."))) };
}
/** As da 3n-1a, as da 3n-1b, as da 3n-2a, as da 3n-2b, as da 3n-3a e as da R26b (como os três conjuntos de baixo). */
const DA_3N_1 = new Set([...DA_3N_1A, ...DA_3N_1B, ...DA_3N_2A, ...DA_3N_2B, ...DA_3N_3A, ...DA_R26B]);
/** As da 3n-1b, as da 3n-2a, as da 3n-2b e as da 3n-3a (o trabalho de teste da 41 não tinha nenhuma delas). */
const DEPOIS_DA_41 = new Set([...DA_3N_1B, ...DA_3N_2A, ...DA_3N_2B, ...DA_3N_3A, ...DA_R26B]);
/** As da 3n-2a, as da 3n-2b e as da 3n-3a (o trabalho de teste da 42 não tinha nenhuma delas). */
const DEPOIS_DA_42 = new Set([...DA_3N_2A, ...DA_3N_2B, ...DA_3N_3A, ...DA_R26B]);
/** As da 3n-2b e as da 3n-3a (o trabalho de teste da 43 não tinha nenhuma das duas). */
const DEPOIS_DA_43 = new Set([...DA_3N_2B, ...DA_3N_3A, ...DA_R26B]);
/**
 * O .apud sem as regras da 3n-1a e da 3n-1b na cópia do modelo (as da Página e do Cabeçalho que a versão 41
 * trouxe, e as da Abertura da 42). Um elemento que fica vazio (uma peça nova da 3n-1b) sai.
 */
function semA3n1a<T extends { modelo: { valores: Record<string, Record<string, unknown>> } }>(j0: T, tirar: Set<string> = DA_3N_1): T {
  const j = comOTravessaoDeAntes(structuredClone(j0));
  const valores: Record<string, Record<string, unknown>> = {};
  for (const [el, props] of Object.entries(j.modelo.valores)) {
    const ficam = Object.entries(props).filter(([n]) => !tirar.has(`${el} › ${n}`));
    if (ficam.length || Object.keys(props).length === 0) valores[el] = Object.fromEntries(ficam);
  }
  return { ...j, modelo: { ...j.modelo, ...aDataDeAntes({ valores }) } };
}
/**
 * Desfaz a troca da 3n-2b (decisão A) num .apud regravado: nos separadores da
 * cópia e dos ajustes, "meia-risca" volta a "travessão", o nome que os arquivos
 * de antes guardavam para o mesmo "–" (separadoresDaVersao43). Muda o objeto.
 */
function comOTravessaoDeAntes<T>(j: T): T {
  const r = j as { modelo?: { valores?: Record<string, Record<string, { valor?: unknown }>>; atalhos?: Record<string, Record<string, { valor?: unknown }>> }; ajustes?: Record<string, Record<string, string>> };
  for (const grupo of [r.modelo?.valores, r.modelo?.atalhos]) {
    for (const regras of Object.values(grupo ?? {})) for (const nome of REGRAS_DE_SEPARADOR) if (regras[nome]?.valor === "meia-risca") regras[nome].valor = "travessão";
  }
  for (const regras of Object.values(r.ajustes ?? {})) {
    for (const [chave, valor] of Object.entries(regras)) if (valor === "meia-risca" && REGRAS_DE_SEPARADOR.includes(chave.split(" › ").at(-1) ?? "")) regras[chave] = "travessão";
  }
  return j;
}
/** Tira da cópia regravada as propriedades da 14d-2 e da 3n-1 que a cópia de antes não tinha (e a peça nova que fica vazia). */
function semAsNovasDa14d2(b: { modelo: { valores: Record<string, Record<string, unknown>> } }, a: { modelo: { valores: Record<string, Record<string, unknown>> } }) {
  for (const chave of [...DA_14D_2, ...DA_3N_1, ...DA_3N_2C]) {
    const [el, nome] = chave.split(" › ");
    if (a.modelo.valores[el]?.[nome] === undefined && b.modelo.valores[el]) delete b.modelo.valores[el][nome];
    if (a.modelo.valores[el] === undefined && b.modelo.valores[el] && Object.keys(b.modelo.valores[el]).length === 0) delete b.modelo.valores[el];
  }
}
/** As regras da 14d-1 (versão 38): entram com o valor do Em branco. */
const DA_14D_1 = new Set(PROPRIEDADES_NOVAS_DA_14D_1.map(([e, n]) => `${e} › ${n}`));

/** O .apud regravado sem as regras da 14d-1 na cópia do modelo e sem as versões: o que tem de ficar igual ao arquivo de antes. */
function semO14d1(j: { modelo: { valores: Record<string, Record<string, unknown>> }; versao?: number; documento: { versao?: number } }) {
  const citacoes = Object.fromEntries(Object.entries(j.modelo.valores.citacoes ?? {}).filter(([n]) => !DA_14D_1.has(`citacoes › ${n}`) && !LATINAS.has(`citacoes › ${n}`)));
  // Desde a 39 (14d-2), a Nota de rodapé ganha a numeração, o lugar e o título das notas de fim.
  const nota = Object.fromEntries(Object.entries(j.modelo.valores.nota ?? {}).filter(([n]) => !DA_14D_2.has(`nota › ${n}`)));
  return semA3n1a({ ...j, versao: 0, documento: { ...j.documento, versao: 0 }, modelo: { ...j.modelo, valores: { ...j.modelo.valores, citacoes, nota } } });
}
const LIGADA_NA_14A = `citacoes › ${REGRA_LIGADA_NA_14A}`;
/** O valor de antes, como a cópia o grava desde a 14a: sem "desligada" na regra que ganhou efeito. */
const comoNa14a = (chave: string, antes: Record<string, unknown>) => (chave === LIGADA_NA_14A && antes.situacao === "desligada" ? (({ situacao: _s, ...resto }) => resto)(antes) : antes);

/**
 * A cópia antiga da APA com a letra e o tamanho soltos do par, como ela abre desde a R22b: os mesmos valores, os dois
 * ajustáveis, sem o registro do par.
 */
function semOParDaApa(modelo: { valores: Record<string, Record<string, Record<string, unknown>>>; atalhos?: Record<string, Record<string, unknown>> }) {
  const PAR = "fonte e tamanho";
  for (const props of Object.values(modelo.valores)) {
    for (const [nome, v] of Object.entries(props)) if (v.atalho === PAR) props[nome] = (({ atalho: _a, ...resto }) => ({ ...resto, situacao: "ajustável" }))(v);
  }
  if (modelo.atalhos?.texto) {
    delete modelo.atalhos.texto[PAR];
    if (!Object.keys(modelo.atalhos.texto).length) delete modelo.atalhos.texto;
  }
}

/**
 * Um arquivo da versão 33 ou 34, regravado: só a versão muda, e a cópia do
 * modelo só ganha as regras da 14a (com o valor do Em branco) e a regra das
 * notas ligada, com o mesmo valor (versão 35).
 */
function soGanhouOQueEDa14a(antigo: string, regravado: string) {
  const a = deAntesDaR27o5(antigo);
  semOParDaApa(a.modelo);
  const b = comOTravessaoDeAntes(JSON.parse(regravado));
  aDataDeAntes(b.modelo);
  expect([b.versao, b.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_ARQUIVO]);
  const citacoesA = a.modelo.valores.citacoes as Record<string, Record<string, unknown>>;
  const citacoesB = b.modelo.valores.citacoes as Record<string, Record<string, unknown>>;
  for (const [nome, valor] of Object.entries(citacoesB)) {
    if (citacoesA[nome] === undefined) expect(DA_R26B.has(`citacoes › ${nome}`) || DA_14A.has(`citacoes › ${nome}`) || LATINAS.has(`citacoes › ${nome}`), nome).toBe(true);
    else if (!LATINAS.has(`citacoes › ${nome}`)) expect(valor, nome).toEqual(comoNa14a(`citacoes › ${nome}`, citacoesA[nome]));
  }
  b.modelo.valores.citacoes = citacoesA;
  semAsNovasDa14d2(b, a);
  a.versao = b.versao;
  a.documento = { ...naListaDa49(a.documento, regravado), versao: b.documento.versao };
  expect(b).toEqual(a);
}

/**
 * O documento de um arquivo até a 48 (em JSON) como a 49 o grava (R3g-1): a
 * Abertura na lista do trabalho, antes do texto, com o modelo do trabalho
 * regravado e as escolhas dele. É a conversão de formato.ts; os exemplos da
 * 48 (no fim do arquivo) mostram que ela dá o mesmo PDF, Word e Markdown.
 */
/**
 * O JSON de um arquivo gravado hoje, na forma de antes da 49 (a Abertura à parte da lista, com o
 * título do começo do texto fora dele, que até a 54 não era um bloco), para conferir a leitura das versões antigas com os
 * recursos de hoje.
 */
function naFormaDeAntes(gravado: string, versao: number) {
  const lido = lerArquivo(gravado);
  if (!lido.ok) throw new Error(lido.erro);
  const abertura = aberturaDoTrabalho(lido.trabalho);
  const j = JSON.parse(gravado);
  j.versao = versao;
  j.documento.versao = versao;
  j.documento.blocos = JSON.parse(JSON.stringify(textoDe(lido.trabalho.documento).filter((b) => !(b.tipo === "titulo" && b.doTrabalho))));
  j.documento.abertura = JSON.parse(JSON.stringify(abertura));
  delete j.documento.guardados;
  delete j.documento.semIdentificacao;
  j.documento = comOsResumosDeAntes(j.documento);
  return j;
}

/** O JSON de um arquivo até a 48 com o documento na lista da 49 (naListaDa49), para comparar com o regravado. */
function comOJsonNaLista<J extends { documento: Record<string, unknown> }>(json: J, regravado: string): J {
  return { ...json, documento: { ...naListaDa49(json.documento, regravado), versao: json.documento.versao } };
}

function naListaDa49(documento: Record<string, unknown>, regravado: string): Record<string, unknown> {
  const lido = lerArquivo(regravado);
  if (!lido.ok) throw new Error(lido.erro);
  const comAbertura = { abertura: { blocos: [], guardados: [], semIdentificacao: false }, ...documento } as unknown as DocumentoDeAntes;
  return comOsResumosDeHoje(JSON.parse(JSON.stringify(naListaDoTrabalho(comAbertura, modeloComAjustes(lido.trabalho.modelo, lido.trabalho.ajustes)))));
}

/** A citação longa até a versão 17 (um parágrafo só, em "trechos") como ela abre desde a 18 (a lista dos parágrafos). */
function citacoesDaVersao17(documento: { blocos: Record<string, unknown>[] }) {
  documento.blocos = documento.blocos.map((b) => (b.tipo === "citacaoLonga" && "trechos" in b ? (({ trechos, ...resto }) => ({ ...resto, paragrafos: [trechos] }))(b) : b));
}
/** O que a 3h tirou da Página de título da cópia: foi para as peças dela. */
const SAIRAM_NA_3H = new Set(["abertura.paginaDeTitulo › destaque do título", "abertura.paginaDeTitulo › linhas antes do título", "abertura.paginaDeTitulo › linhas depois do título"]);

/**
 * Um arquivo antigo, regravado: só a versão muda (para a 17), e a cópia do
 * modelo só ganha valores novos, todos em elementos da 3g (se o arquivo é
 * anterior à 12), da 3h (se é anterior à 13), da 3j, da 3k-1a (se é anterior à 15), da 3k-1b e da 3l-1. Nenhum valor que ela já
 * tinha muda, menos a forma do título da página de título, que vai para as
 * peças dela.
 */
function soGanhouOQueEDa3g(antigo: string, regravado: string, comA3g = true, comA3h = true, comA3k1a = true, comA3k1b = true) {
  const a = deAntesDaR27o5(antigo);
  semOParDaApa(a.modelo);
  const b = comOTravessaoDeAntes(JSON.parse(regravado));
  expect([b.versao, b.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
  const novos: string[] = [];
  for (const [el, props] of Object.entries(b.modelo.valores as Record<string, Record<string, unknown>>)) {
    for (const [nome, valor] of Object.entries(props)) {
      const antes = a.modelo.valores[el]?.[nome];
      if (antes === undefined) novos.push(`${el} › ${nome}`);
      else if (!MUDARAM_NA_5A_3.has(`${el} › ${nome}`) && !DA_5C.has(`${el} › ${nome}`) && !LATINAS.has(`${el} › ${nome}`)) expect(valor).toEqual(comoNa14a(`${el} › ${nome}`, antes));
    }
  }
  expect(novos.length).toBeGreaterThan(0);
  expect(novos.filter((n) => !(comA3g && ELEMENTOS_DA_3G.has(n.split(" › ")[0])) && !(comA3h && daEtapa3h(n.split(" › ")[0])) && !daEtapa3j(n.split(" › ")[0]) && !(comA3k1a && DA_3K_1A.has(n)) && !(comA3k1b && DA_3K_1B.has(n)) && !DA_3L_1.has(n) && !DA_3M_1.has(n) && !daEtapa5a3(n) && !DA_5C.has(n) && !DA_14A.has(n) && !DA_3N_1.has(n) && !DA_3N_2C.has(n))).toEqual([]);
  for (const [el, props] of Object.entries(a.modelo.valores as Record<string, Record<string, unknown>>)) {
    for (const nome of Object.keys(props)) if (!SAIRAM_NA_3H.has(`${el} › ${nome}`) && `${el} › ${nome}` !== SAIU_NA_5A_3 && !SAIRAM_NA_5C.has(`${el} › ${nome}`)) expect(b.modelo.valores[el]?.[nome], `${el} › ${nome}`).toBeDefined();
  }
  b.modelo.valores = a.modelo.valores;
  // As escolhas do trabalho com as regras da lista que viraram uma só (5c).
  const estilo = b.modelo.valores.citacoes?.["estilo csl"]?.valor ?? "";
  a.ajustes = Object.fromEntries(Object.entries(a.ajustes as Record<string, Record<string, string>>).map(([n, r]) => [n, ajustesDaVersao24(r, estilo)]));
  a.versao = b.versao;
  a.documento.versao = b.documento.versao;
  // A única mudança no texto: a citação longa passa a ser a lista dos parágrafos (com um só).
  citacoesDaVersao17(a.documento);
  a.documento = { ...naListaDa49(a.documento, regravado), versao: b.documento.versao };
  expect(b).toEqual(a);
}

const trabalho: Trabalho = {
  nome: "Relato de estágio",
  modelo: copiaNoArquivo("ABNT"),
  ajustes: {
    ABNT: { "estilo, prenomes": "iniciais", "Texto › fonte": "Arial" },
    APA: { "citação, primeira vez com três a cinco autores": "todos os autores" },
  },
  criadoEm: "2026-11-20T18:00:00.000Z",
  modificadoEm: "2026-11-20T18:30:00.000Z",
  documento: {
    ...documentoVazio(),
    blocos: [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      { tipo: "quebra" },
      { tipo: "titulo", nivel: 2, trechos: [{ texto: "1.1 Contexto" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Texto com " }, { texto: "itálico", marcas: ["italico"] }] },
      { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }], subitens: [{ trechos: [{ texto: "b" }] }] }] },
      {
        tipo: "paragrafo",
        trechos: [
          { citacao: { tipo: "narrativa", obra: { referencia: "lima2018" } } },
          { texto: " lembra que " },
          { citacao: { tipo: "parenteses", direta: true, obras: [{ referencia: "silva2019", localizador: { tipo: "pagina", valor: "15" }, grifo: true }] } },
          { citacao: { tipo: "apud", original: "Freud, 1915", obra: { referencia: "costa2021", localizador: { tipo: "pagina", valor: "12" } } } },
          { citacao: { tipo: "sem-referencia", texto: "Usuária A" } },
          { citacao: { tipo: "parenteses", obras: [{ referencia: "garcia2015", localizador: { tipo: "outro", rotulo: "local.", valor: "7" }, traducao: true }, { referencia: "rudio2002" }] } },
        ],
      },
      { tipo: "referencias" },
    ],
    referencias,
  },
};

describe("formato do arquivo .apud", () => {
  it("escreve e lê de volta sem mudar nada", () => {
    expect(lerArquivo(escreverArquivo(trabalho))).toEqual({ ok: true, trabalho, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("aceita o arquivo com a marca de começo que o Bloco de Notas às vezes põe", () => {
    expect(lerArquivo("﻿" + escreverArquivo(trabalho)).ok).toBe(true);
  });

  it("recusa arquivo cortado pela metade, com o motivo", () => {
    const texto = escreverArquivo(trabalho);
    expect(lerArquivo(texto.slice(0, texto.length / 2))).toEqual({
      ok: false,
      erro: "o arquivo não é um .apud válido (o texto está incompleto ou foi alterado)",
    });
  });

  it("recusa arquivo de uma versão mais nova do Apud", () => {
    const novo = JSON.parse(escreverArquivo(trabalho));
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    const r = lerArquivo(JSON.stringify(novo));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erro).toContain("versão mais nova");
  });

  it("recusa texto numa versão do modelo que este Apud não conhece", () => {
    const novo = JSON.parse(escreverArquivo(trabalho));
    novo.documento.versao = VERSAO_DO_FORMATO + 1;
    expect(lerArquivo(JSON.stringify(novo))).toEqual({ ok: false, erro: "o texto do trabalho está numa versão que o programa não conhece" });
    novo.documento.versao = 4;
    expect(lerArquivo(JSON.stringify(novo))).toEqual({ ok: false, erro: "o texto do trabalho está numa versão que o programa não conhece" });
  });

  it("aponta qual bloco está estragado, em vez de jogar o bloco fora", () => {
    const ruim = JSON.parse(escreverArquivo(trabalho));
    ruim.documento.blocos[3].trechos = "texto solto";
    expect(lerArquivo(JSON.stringify(ruim))).toEqual({ ok: false, erro: "o bloco 4 do texto está estragado" });
  });

  it("guarda as exceções “só este” de parágrafos e títulos e lê de volta iguais", () => {
    const com = structuredClone(trabalho);
    com.documento.blocos[0] = { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }], excecoes: { posição: "centralizado" } };
    com.documento.blocos[3] = { ...(com.documento.blocos[3] as object), excecoes: { alinhamento: "centralizado", entrelinha: "simples" } } as never;
    const texto = escreverArquivo(com);
    expect(JSON.parse(texto).documento.blocos[3].excecoes).toEqual({ alinhamento: "centralizado", entrelinha: "simples" });
    const r = lerArquivo(texto);
    expect(r.ok && r.trabalho.documento.blocos).toEqual(com.documento.blocos);
  });

  it("escreve as exceções do jeito do Apud e recusa uma estragada, dizendo qual", () => {
    const arquivo = JSON.parse(escreverArquivo(trabalho));
    arquivo.documento.blocos[3].excecoes = { Alinhamento: "Centralizado", entrelinha: "1.5" };
    const r = lerArquivo(JSON.stringify(arquivo));
    expect(r.ok && r.trabalho.documento.blocos[3]).toMatchObject({ excecoes: { alinhamento: "centralizado", entrelinha: "1,5" } });
    arquivo.documento.blocos[3].excecoes = { fonte: "Arial" };
    expect(lerArquivo(JSON.stringify(arquivo))).toEqual({ ok: false, erro: "o bloco 4 do texto está estragado: “fonte” não pode ser uma exceção de Parágrafo" });
    arquivo.documento.blocos[3].excecoes = { alinhamento: "torto" };
    expect(lerArquivo(JSON.stringify(arquivo))).toMatchObject({ ok: false, erro: expect.stringMatching(/^o bloco 4 do texto está estragado: /) });
  });

  it("guarda as exceções de lista, figura, tabela e nota (versão 10) e recusa uma que o bloco não aceita", () => {
    const arquivo = JSON.parse(escreverArquivo(trabalho));
    arquivo.documento.blocos[3] = { tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }] }], excecoes: { "Recuo à esquerda": "2 cm", entrelinha: "Simples" } };
    arquivo.documento.blocos.push(
      { tipo: "tabela", linhas: [[[{ texto: "a" }]]], cabecalho: 0, titulo: [], fonte: [], excecoes: { tamanho: "10 pt", fios: "todos os fios" } },
      { tipo: "paragrafo", trechos: [{ texto: "x" }, { nota: { trechos: [{ texto: "n" }], excecoes: { tamanho: "9 pt" } } }] },
    );
    const r = lerArquivo(JSON.stringify(arquivo));
    if (!r.ok) throw new Error(r.erro);
    const blocos = r.trabalho.documento.blocos;
    expect(blocos[3]).toEqual({ tipo: "lista", sequencia: false, itens: [{ trechos: [{ texto: "a" }] }], excecoes: { "recuo à esquerda": "2 cm", entrelinha: "simples" } });
    expect(blocos[blocos.length - 2]).toMatchObject({ tipo: "tabela", excecoes: { tamanho: "10 pt", fios: "todos os fios" } });
    expect(blocos[blocos.length - 1]).toEqual({ tipo: "paragrafo", trechos: [{ texto: "x" }, { nota: { trechos: [{ texto: "n" }], excecoes: { tamanho: "9 pt" } } }] });
    // Gravado de novo, abre igual.
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
    arquivo.documento.blocos[3].excecoes = { destaque: "negrito" };
    expect(lerArquivo(JSON.stringify(arquivo))).toEqual({ ok: false, erro: "o bloco 4 do texto está estragado: “destaque” não pode ser uma exceção de Listas" });
    arquivo.documento.blocos[3].excecoes = {};
    arquivo.documento.blocos[arquivo.documento.blocos.length - 1].trechos[1].nota.excecoes = { filete: "3 cm" };
    expect(lerArquivo(JSON.stringify(arquivo))).toMatchObject({ ok: false, erro: expect.stringMatching(/^o bloco \d+ do texto está estragado$/) });
  });

  it("guarda as exceções da citação longa (versão 8) e recusa uma que ela não aceita", () => {
    const arquivo = JSON.parse(escreverArquivo(trabalho));
    arquivo.documento.blocos[3] = { tipo: "citacaoLonga", paragrafos: [[{ texto: "Citação." }]], excecoes: { Tamanho: "11 pt", "recuo à esquerda": "2 cm", alinhamento: "À esquerda" } };
    const r = lerArquivo(JSON.stringify(arquivo));
    expect(r.ok && r.trabalho.documento.blocos[3]).toEqual({
      tipo: "citacaoLonga",
      paragrafos: [[{ texto: "Citação." }]],
      excecoes: { tamanho: "11 pt", "recuo à esquerda": "2 cm", alinhamento: "à esquerda" },
    });
    arquivo.documento.blocos[3].excecoes = { fonte: "Arial" };
    expect(lerArquivo(JSON.stringify(arquivo))).toEqual({ ok: false, erro: "o bloco 4 do texto está estragado: “fonte” não pode ser uma exceção de Citação longa" });
  });

  // Estes testes das peças da Abertura usam um arquivo da 48 (a Abertura à parte da lista), que abre pela conversão da R3g-1.
  it("guarda as peças da capa arrumadas pela pessoa (versão 9): logo, texto a mais, escrito só aqui e a forma de cada peça", () => {
    const arquivo = naFormaDeAntes(escreverArquivo(trabalho), 48);
    const faixas = {
      topo: [
        { tipo: "logo", imagem: "imagem-que-sumiu", excecoes: { Largura: "4 cm", posição: "À esquerda" } },
        { tipo: "dado", campo: "instituicao", texto: "UNIVERSIDADE DO VALE DO ITAJAÍ\nEscola de Ciências da Saúde" },
      ],
      meio: [{ tipo: "dado", campo: "titulo", excecoes: { tamanho: "14 pt", destaque: "negrito, maiúsculas" } }],
      pe: [{ tipo: "texto", texto: "Volume 1" }, { tipo: "dado", campo: "ano", excecoes: { afastar: "sim", "espaço antes": "2 linhas" } }],
    };
    arquivo.documento.abertura.blocos = [{ tipo: "capa", faixas }, { tipo: "folhaDeRosto" }];
    const r = lerArquivo(JSON.stringify(arquivo));
    expect(r.ok && aberturaDoTrabalho(r.trabalho).blocos).toEqual([
      {
        tipo: "capa",
        faixas: {
          topo: [
            { tipo: "logo", imagem: "imagem-que-sumiu", excecoes: { largura: "4 cm", posição: "à esquerda" } },
            { tipo: "dado", campo: "instituicao", texto: "UNIVERSIDADE DO VALE DO ITAJAÍ\nEscola de Ciências da Saúde" },
          ],
          meio: [{ tipo: "dado", campo: "titulo", excecoes: { tamanho: "14 pt", destaque: "maiúsculas, negrito" } }],
          pe: [{ tipo: "texto", texto: "Volume 1" }, { tipo: "dado", campo: "ano", excecoes: { afastar: "sim", "espaço antes": "2 linhas" } }],
        },
      },
      { tipo: "folhaDeRosto" },
    ]);
    // Uma peça estragada ou uma forma que a peça não aceita recusam o arquivo, com o motivo.
    const estragar = (mudar: (f: Record<string, unknown[]>) => void) => {
      const a = JSON.parse(JSON.stringify(arquivo));
      mudar(a.documento.abertura.blocos[0].faixas);
      return lerArquivo(JSON.stringify(a));
    };
    expect(estragar((f) => (f.meio = [{ tipo: "dado", campo: "telefone" }]))).toEqual({ ok: false, erro: "o bloco 1 da abertura está estragado: uma peça está estragada" });
    expect(estragar((f) => (f.meio = [{ tipo: "texto", texto: "x", excecoes: { largura: "4 cm" } }]))).toEqual({
      ok: false,
      erro: "o bloco 1 da abertura está estragado: “largura” não pode ser uma exceção de Abertura › Peças › Texto a mais",
    });
    expect(estragar((f) => delete f.pe)).toEqual({ ok: false, erro: "o bloco 1 da abertura está estragado: as faixas estão estragadas" });
  });

  it("abre um trabalho de verdade da versão 8 (antes da capa em faixas) e converte a cópia do modelo, com o mesmo PDF", () => {
    // O trabalho de teste gravado pelo Apud da etapa 3b (versão 8). A cópia do modelo dele
    // ainda tem os "campos" e o "destaque do título" da capa (achado pelo Francisco em 28/11/2026).
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-8.apud"), "utf8");
    expect(JSON.parse(texto).modelo.valores["abertura.capa"].campos).toBeDefined();
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const m = r.trabalho.modelo;
    const v = (el: string, p: string) => m.valores.get(el)?.get(p)?.texto;
    expect(m.valores.get("abertura.capa")?.has("campos")).toBe(false);
    expect(m.valores.has("abertura.folhaDeRosto.natureza")).toBe(false);
    expect([v("abertura.capa", "peças do topo"), v("abertura.capa", "peças do meio"), v("abertura.capa", "peças do pé"), v("abertura.capa", "posição do meio")]).toEqual([
      "instituição, curso, autor",
      "título, subtítulo",
      "cidade, ano",
      "mais para cima",
    ]);
    expect(v("abertura.folhaDeRosto", "peças do meio")).toBe("título, subtítulo, natureza, orientador");
    // O destaque do título e o espaço simples da natureza (que valia também para o orientador) mudaram de lugar, com a origem de antes.
    expect(m.valores.get("abertura.pecas.titulo")?.get("destaque")).toMatchObject({ texto: "negrito", origem: "NBR 14724:2024, que não fixa o destaque", de: "ABNT" });
    expect([v("abertura.pecas.natureza", "entrelinha"), v("abertura.pecas.orientador", "entrelinha")]).toEqual(["simples", "simples"]);
    expect([v("abertura.pecas.natureza", "posição"), v("abertura.pecas.autor", "afastar")]).toEqual(["do meio para a direita", "sim"]);
    // Gravado de novo, vai na versão de hoje e abre igual.
    const regravado = escreverArquivo(r.trabalho);
    expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("na cópia antiga, os “campos” da capa dizem quais peças entram nas faixas; as escolhas que mudaram de lugar vão junto", () => {
    const antigo = JSON.parse(readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-8.apud"), "utf8"));
    antigo.modelo.valores["abertura.capa"].campos.valor = "autor, título, ano";
    antigo.modelo.valores["abertura.folhaDeRosto"].campos.valor = "título, natureza";
    antigo.ajustes = { ABNT: { "Abertura › Capa › destaque do título": "itálico", "Abertura › Folha de rosto › Natureza › tamanho": "10 pt", "Texto › fonte": "Arial" } };
    const r = lerArquivo(JSON.stringify(antigo));
    if (!r.ok) throw new Error(r.erro);
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p)?.texto;
    expect([v("abertura.capa", "peças do topo"), v("abertura.capa", "peças do meio"), v("abertura.capa", "peças do pé")]).toEqual(["autor", "título, subtítulo", "ano"]);
    expect([v("abertura.folhaDeRosto", "peças do topo"), v("abertura.folhaDeRosto", "peças do meio"), v("abertura.folhaDeRosto", "peças do pé")]).toEqual([
      "nenhuma",
      "título, subtítulo, natureza",
      "nenhuma",
    ]);
    expect(r.trabalho.ajustes.ABNT).toEqual({ "Abertura › Peças › Título › destaque": "itálico", "Abertura › Peças › Natureza › tamanho": "10 pt", "Texto › fonte": "Arial" });
  });

  it("abre um trabalho de verdade da versão 9, com a capa e a folha de rosto arrumadas, e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3g)", () => {
    // Gravado pelo Apud da 3c-1 (main do PR #41), antes da tela das peças (3c-2): logo, textos a
    // mais, uma peça escrita diferente só aqui e as formas "só esta peça".
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-9.apud"), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const capa = aberturaDoTrabalho(r.trabalho).blocos.find((b) => b.tipo === "capa");
    expect(capa && "faixas" in capa && capa.faixas?.meio.map((p) => p.tipo)).toEqual(["dado", "dado", "texto"]);
    expect(capa && "faixas" in capa && capa.faixas?.topo[0]).toMatchObject({ tipo: "logo", excecoes: { largura: "2 cm" } });
    // Etapas 3d a 3f: nada do que já existia muda; 3g: a cópia do modelo só ganha as propriedades novas.
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho));
  });

  it("abre um trabalho de verdade da versão 10 (com \"só este\" na tabela) e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3g)", () => {
    // Gravado pelo Apud da 3e (main de 29/11/2026), antes da 3f.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-10.apud"), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const tabelas = r.trabalho.documento.blocos.filter((b) => b.tipo === "tabela");
    expect(tabelas).toHaveLength(2);
    expect(tabelas[0]).toMatchObject({ excecoes: { tamanho: "10 pt", fios: "todos os fios" } });
    expect(tabelas.some((t) => "juncoes" in t || "alinhamentos" in t || "fios" in t)).toBe(false);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho));
  });

  it("abre um trabalho de verdade da versão 11 (tabelas com células juntadas) e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3g)", () => {
    // Gravado pelo Apud da 3f-2 (main em 520f394, 29/11/2026), antes da 3g.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-11.apud"), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const tabelas = r.trabalho.documento.blocos.filter((b) => b.tipo === "tabela");
    expect(tabelas.every((t) => t.tipo === "tabela" && t.juncoes?.length && !t.id)).toBe(true);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho));
    // A cópia completada traz os valores da ABNT que vem no Apud, com a origem de lá.
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p);
    expect(v("depois.apendice", "rótulo")).toMatchObject({ texto: "APÊNDICE", de: "ABNT" });
    expect(v("abertura.listas.ilustracoes", "título")?.texto).toBe("Lista de ilustrações");
    // O que a cópia já tinha fica: a página nova da lista de referências era "não" (do Em branco) e continua.
    expect(v("referencias", "página nova")).toMatchObject({ texto: "não", de: "Em branco" });
  });

  it("abre um trabalho de verdade da versão 12 (com as partes da 3g) e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3h)", () => {
    // O trabalho de teste gravado pelo Apud da 3g-1.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-12.apud"), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const d = r.trabalho.documento;
    expect(d.blocos.filter((b) => b.tipo === "apendice" || b.tipo === "anexo" || b.tipo === "glossario").length).toBe(4);
    expect(aberturaDoTrabalho(r.trabalho).blocos.some((b) => b.tipo === "listaDeIlustracoes")).toBe(true);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho), false);
  });

  it("abre um artigo APA de verdade da versão 12 e leva a forma do título da página de título para as peças dela, com a escolha do trabalho", () => {
    // Gravado pelo Apud da 3g-2 (main em ec8c8d1, 29/11/2026): artigo (modo profissional), com
    // a página de título e a escolha “4 linhas” antes do título (a APA aceita 3 ou 4).
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "artigo-apa-versao-12.apud"), "utf8");
    expect(JSON.parse(texto).modelo.valores["abertura.paginaDeTitulo"]["linhas antes do título"]).toBeDefined();
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p);
    expect(v("abertura.paginaDeTitulo", "linhas antes do título")).toBeUndefined();
    expect(v("abertura.paginaDeTitulo.pecas.titulo", "espaço antes")).toMatchObject({ texto: "3 linhas", origem: "APA 7 (site da APA)", de: "APA" });
    expect(v("abertura.paginaDeTitulo.pecas.autor", "espaço antes")).toMatchObject({ texto: "1 linha", de: "APA" });
    expect([v("abertura.paginaDeTitulo.pecas.titulo", "destaque")?.texto, v("abertura.paginaDeTitulo.pecas.subtitulo", "destaque")?.texto]).toEqual(["negrito", "negrito"]);
    expect(r.trabalho.ajustes.APA).toEqual({ "Abertura › Página de título › Peças › Título › espaço antes": "4 linhas" });
    // As propriedades novas vêm da APA que vem no Apud: o cabeçalho com o título curto no modo profissional.
    expect(v("pagina.cabecalho", "título curto")).toMatchObject({ texto: "só no modo profissional", de: "APA" });
    // Fora a escolha que mudou de nome, o resto do arquivo é o mesmo.
    const comAEscolhaNova = { ...JSON.parse(texto), ajustes: r.trabalho.ajustes };
    soGanhouOQueEDa3g(JSON.stringify(comAEscolhaNova), escreverArquivo(r.trabalho), false);
    const regravado = escreverArquivo(r.trabalho);
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("abre um trabalho de verdade da versão 13 (com as partes da 3h) e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3j)", () => {
    // O trabalho de teste gravado pelo Apud da 3i (main em 6ab679a, 30/11/2026), antes da 3j.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-13.apud"), "utf8");
    expect(JSON.parse(texto).versao).toBe(13);
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho), false, false);
    // A cópia completada traz a forma da ABNT que vem no Apud para os blocos novos, com a origem de lá.
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p);
    expect(v("abertura.errata", "título")).toMatchObject({ texto: "Errata", de: "ABNT" });
    expect(v("abertura.listas.siglas", "título")?.texto).toBe("Lista de abreviaturas e siglas");
    expect(v("abertura.folhaDeAprovacao", "peças do pé")).toMatchObject({ texto: "banca", de: "Em branco" });
    expect(v("abertura.pecas.banca", "função do orientador")?.texto).toBe("Orientador(a)");
    // Os resumos abrem como estavam: nenhum ganha rótulo próprio.
    expect(aberturaDoTrabalho(r.trabalho).blocos.filter((b) => b.tipo === "resumo").every((b) => b.tipo === "resumo" && b.rotulo === undefined)).toBe(true);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("abre um trabalho de verdade da versão 14 (com a Abertura completa) e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3k-1a)", () => {
    // O trabalho de teste gravado pelo Apud da 3j-2 (main em 27b301a, 30/11/2026), antes da 3k-1a.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-14.apud"), "utf8");
    expect(JSON.parse(texto).versao).toBe(14);
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho), false, false);
    // Só entrou o que é da 3k-1a: nada da 3g, 3h ou 3j (que a versão 14 já tinha).
    const antes = JSON.parse(texto).modelo.valores as Record<string, Record<string, unknown>>;
    const depois = JSON.parse(escreverArquivo(r.trabalho)).modelo.valores as Record<string, Record<string, unknown>>;
    // As regras de citação que a cópia ganha da 5a-3 têm o teste delas (versão 18).
    const novos = Object.entries(depois).flatMap(([el, props]) => Object.keys(props).filter((p) => antes[el]?.[p] === undefined).map((p) => `${el} › ${p}`)).filter((n) => !daEtapa5a3(n) && !DA_5C.has(n) && !DA_14D_2.has(n) && !DA_3N_1.has(n));
    expect(novos.length).toBeGreaterThan(0);
    expect(novos.filter((n) => !DA_3K_1A.has(n) && !DA_3K_1B.has(n) && !DA_3M_1.has(n) && !DA_3L_1.has(n))).toEqual([]);
    // A cópia completada traz os valores do Em branco/ABNT que vêm no Apud, com a origem de lá.
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p);
    expect(v("texto", "hifenização")?.texto).toBe("não");
    expect(v("pagina.numero.antesDoTexto", "algarismos")?.texto).toBe("arábicos");
    expect(v("pagina.numero.texto", "contagem")?.texto).toBe("continua");
    expect(v("titulos", "forma do número")?.texto).toBe("arábicos");
    expect(v("abertura", "formato da data")?.texto).toBe("por extenso");
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("abre um trabalho de verdade da versão 15 (com a página e a numeração da 3k-1a) e grava igual (só a versão muda e a cópia do modelo ganha o que é da 3k-1b)", () => {
    // O trabalho de teste gravado pelo Apud da 3k-1a (main em e246efb, 30/11/2026), antes da 3k-1b.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-15.apud"), "utf8");
    expect(JSON.parse(texto).versao).toBe(15);
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho), false, false, false);
    // Só entrou o que é da 3k-1b; as escolhas do trabalho (romanos, figuras por capítulo) continuam as mesmas.
    const antes = JSON.parse(texto).modelo.valores as Record<string, Record<string, unknown>>;
    const depois = JSON.parse(escreverArquivo(r.trabalho)).modelo.valores as Record<string, Record<string, unknown>>;
    // As regras de citação que a cópia ganha da 5a-3 têm o teste delas (versão 18).
    const novos = Object.entries(depois).flatMap(([el, props]) => Object.keys(props).filter((p) => antes[el]?.[p] === undefined).map((p) => `${el} › ${p}`)).filter((n) => !daEtapa5a3(n) && !DA_5C.has(n) && !DA_14D_2.has(n) && !DA_3N_1.has(n));
    expect(new Set(novos)).toEqual(new Set([...DA_3K_1B, ...DA_3L_1, ...DA_3M_1]));
    expect(r.trabalho.ajustes).toEqual(JSON.parse(texto).ajustes);
    // Sem afiliações nos dados: a afiliação continua sendo o curso e a instituição.
    expect(r.trabalho.documento.dados.afiliacoes).toBeUndefined();
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p);
    // A cópia é da ABNT: a afiliação vai na nota de rodapé; as marcas do MLA, desligadas.
    expect(v("abertura.pecas.afiliacao", "forma")).toMatchObject({ texto: "nota de rodapé", de: "ABNT" });
    expect(v("pagina.cabecalho", "sobrenome do autor")).toMatchObject({ texto: "não", de: "Em branco" });
    expect(v("abertura.paginaDeTitulo", "ocupa uma página própria")).toMatchObject({ texto: "sim", de: "Em branco" });
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("abre um trabalho de verdade da versão 16 (com as afiliações da 3k-1b) e grava igual (só a versão muda e a cópia do modelo ganha o Quadro da 3l-1)", () => {
    // O trabalho de teste gravado pelo Apud da 3k-2 (main em 6d72b35, 30/11/2026), antes da 3l-1.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-16.apud"), "utf8");
    expect(JSON.parse(texto).versao).toBe(16);
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho), false, false, false, false);
    const antes = JSON.parse(texto).modelo.valores as Record<string, Record<string, unknown>>;
    const depois = JSON.parse(escreverArquivo(r.trabalho)).modelo.valores as Record<string, Record<string, unknown>>;
    // As regras de citação que a cópia ganha da 5a-3 têm o teste delas (versão 18).
    const novos = Object.entries(depois).flatMap(([el, props]) => Object.keys(props).filter((p) => antes[el]?.[p] === undefined).map((p) => `${el} › ${p}`)).filter((n) => !daEtapa5a3(n) && !DA_5C.has(n) && !DA_14D_2.has(n) && !DA_3N_1.has(n));
    expect(new Set(novos)).toEqual(new Set([...DA_3L_1, ...DA_3M_1]));
    expect(r.trabalho.ajustes).toEqual(JSON.parse(texto).ajustes);
    // As tabelas abrem como estavam: automáticas, nenhuma é quadro.
    const tabelas = r.trabalho.documento.blocos.filter((b) => b.tipo === "tabela");
    expect(tabelas.length).toBeGreaterThan(0);
    expect(tabelas.every((b) => b.tipo === "tabela" && b.larguras === undefined && b.especie === undefined)).toBe(true);
    // A cópia é da ABNT: o quadro fechado (todos os fios), como a ABNT que vem no Apud.
    const v = (el: string, p: string) => r.trabalho.modelo.valores.get(el)?.get(p);
    expect(v("ilustracoes.tabela.quadro", "fios")).toMatchObject({ texto: "todos os fios", de: "ABNT" });
    expect(v("ilustracoes.tabela.quadro", "largura")).toMatchObject({ texto: "largura do texto", de: "Em branco" });
    // A Tabela continua com o desenho do IBGE (nada do que a cópia tinha muda).
    expect(v("ilustracoes.tabela", "fios")?.texto).toBe("acima e abaixo do cabeçalho e no fim, sem fios nas laterais");
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("abre um trabalho de verdade da versão 17 (com as tabelas da 3l) e grava igual (só a versão muda, a citação vira a lista dos parágrafos e a cópia do modelo ganha o que é da 3m-1)", () => {
    // O trabalho de teste gravado pelo Apud da 3l-2 (main em fe216ab, 30/11/2026), antes da 3m-1.
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-17.apud"), "utf8");
    expect(JSON.parse(texto).versao).toBe(17);
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    soGanhouOQueEDa3g(texto, escreverArquivo(r.trabalho), false, false, false, false);
    const antes = JSON.parse(texto).modelo.valores as Record<string, Record<string, unknown>>;
    const depois = JSON.parse(escreverArquivo(r.trabalho)).modelo.valores as Record<string, Record<string, unknown>>;
    // As regras de citação que a cópia ganha da 5a-3 têm o teste delas (versão 18).
    const novos = Object.entries(depois).flatMap(([el, props]) => Object.keys(props).filter((p) => antes[el]?.[p] === undefined).map((p) => `${el} › ${p}`)).filter((n) => !daEtapa5a3(n) && !DA_5C.has(n) && !DA_14D_2.has(n) && !DA_3N_1.has(n));
    expect(new Set(novos)).toEqual(DA_3M_1);
    expect(r.trabalho.ajustes).toEqual(JSON.parse(texto).ajustes);
    // Cada citação longa abre como um parágrafo só, com o mesmo texto e o mesmo "só este".
    const antigas = (JSON.parse(texto).documento.blocos as { tipo: string; trechos?: unknown; excecoes?: unknown }[]).filter((b) => b.tipo === "citacaoLonga");
    const abertas = r.trabalho.documento.blocos.filter((b) => b.tipo === "citacaoLonga");
    expect(antigas.length).toBe(2);
    expect(abertas).toEqual(antigas.map(({ trechos, ...resto }) => ({ ...resto, paragrafos: [trechos] })));
    // A cópia é da ABNT: a citação sem recuo nos parágrafos seguintes, ajustável, com a fonte; nada no texto muda de lugar.
    expect(r.trabalho.modelo.valores.get("citacaoLonga")?.get("recuo dos parágrafos seguintes")).toMatchObject({ texto: "nenhum", de: "ABNT", situacao: { tipo: "ajustavel" } });
    expect(r.trabalho.documento.blocos.some((b) => b.tipo === "espaco")).toBe(false);
    expect(r.trabalho.documento.aberturaAberta).toBeUndefined();
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  describe("trabalhos de verdade da versão 18 (antes da lista única de regras de citação, 5a-3)", () => {
    const abrir = (arquivo: string) => {
      const texto = readFileSync(join(import.meta.dirname, "exemplos", arquivo), "utf8");
      expect(JSON.parse(texto).versao).toBe(18);
      const r = lerArquivo(texto);
      if (!r.ok) throw new Error(r.erro);
      return { texto, trabalho: r.trabalho, r };
    };
    const citacao = (t: Trabalho, nome: string) => t.modelo.valores.get("citacoes")?.get(nome);
    /** O código Typst do trabalho, com o modelo que ele guarda e com o modelo que vem no Apud: têm de ser iguais. */
    const codigos = (t: Trabalho) => {
      const nome = t.modelo.identificacao.nome;
      const typst = (m: ModeloResolvido) => {
        // A hifenização da ABNT de hoje é só dos trabalhos novos (R23): aqui, a do trabalho.
        const n = normaDoTrabalho(m, estilosEmbutidos(), { "Texto › hifenização": "não", "Ilustrações › Tabela › tabela curta": "pode se partir", ...t.ajustes[nome] });
        return documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl }).replace(/^\/\/ Gerado pelo Apud .*\n/, "");
      };
      return [typst(t.modelo), typst(modeloEmbutido(nome))];
    };

    it("o TCC em ABNT: as iniciais só no mesmo ano, depois do sobrenome; o resto vem da ABNT; o mesmo código Typst", () => {
      // O trabalho de teste gravado pelo Apud da 5a-2 (main em cf972d0, 01/12/2026), antes da 5a-3.
      const { texto, trabalho, r } = abrir("trabalho-de-teste-versao-18.apud");
      const regravado = escreverArquivo(trabalho);
      soGanhouOQueEDa3g(texto, regravado, false, false, false, false);
      expect(JSON.parse(texto).modelo.valores.citacoes["citação, mesmo sobrenome e ano"]).toBeDefined();
      expect(citacao(trabalho, "citação, mesmo sobrenome e ano")).toBeUndefined();
      // A regra antiga virou a nova, com a fonte de antes.
      expect(citacao(trabalho, "citação, mesmo sobrenome")).toMatchObject({ texto: "acrescentar iniciais no mesmo ano", origem: "NBR 10520:2023 (UFC)", de: "ABNT" });
      expect([citacao(trabalho, "citação, lugar das iniciais")?.texto, citacao(trabalho, "citação narrativa, lugar das iniciais")?.texto]).toEqual(["depois do sobrenome", "depois do sobrenome"]);
      // O que a ABNT não tinha vem com o valor neutro, que faz o que a falta da regra fazia.
      expect(citacao(trabalho, "citação, lei")).toMatchObject({ texto: "pelo autor", de: "Em branco" });
      expect(citacao(trabalho, "citação, ano")?.texto).toBe("mostrar");
      expect(citacao(trabalho, "citação, mesmo autor e ano, ordem das letras")).toMatchObject({ texto: "pelo título", de: "ABNT" });
      // O que a cópia já tinha fica como estava.
      expect(citacao(trabalho, "citação, entidade subordinada")?.texto).toBe("só a entidade principal");
      // As regras da 5c (versão 25): a que pode mudar o PDF entra com o neutro; as outras, com o valor da ABNT.
      expect(citacao(trabalho, "citação, mesmo sobrenome e iniciais")).toMatchObject({ texto: "só as iniciais", de: "Em branco" });
      expect(citacao(trabalho, "referências, jurisdição do órgão")).toMatchObject({ texto: "antes do órgão", de: "ABNT" });
      // As regras da lista que viraram uma só: o mesmo valor, na regra nova.
      expect(citacao(trabalho, "estilo, prenomes")).toMatchObject({ texto: "por extenso", de: "ABNT" });
      expect(citacao(trabalho, "estilo, sobrenome")?.texto).toBe("maiúsculas");
      expect(citacao(trabalho, "referências, prenomes")).toBeUndefined();
      expect(trabalho.ajustes).toEqual(JSON.parse(texto).ajustes);
      const [daCopia, doApud] = codigos(trabalho);
      // Desde a 3n-2b (decisão A), a ABNT do Apud escreve o travessão (—) no apêndice e no anexo; a cópia de antes continua com a meia-risca (–).
      expect(doApud).toMatch(/APÊNDICE A — /);
      expect(daCopia).toBe(doApud.replace(/(APÊNDICE|ANEXO) ([A-Z]) — /g, "$1 $2 – "));
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });

    it("o artigo em APA: as iniciais em qualquer ano, antes do sobrenome; as letras pela data; o DOI dispensa o endereço; o mesmo código Typst", () => {
      // O artigo da Psicologia Política gravado pelo Apud da 5a-2 (main em cf972d0, 01/12/2026), com as três escolhas de revista.
      const { texto, trabalho, r } = abrir("artigo-apa-versao-18.apud");
      const regravado = escreverArquivo(trabalho);
      soGanhouOQueEDa3g(texto, regravado, false, false, false, false);
      expect(JSON.parse(texto).modelo.valores.citacoes["citação, mesmo sobrenome"].valor).toBe("iniciais antes do sobrenome, em qualquer ano");
      expect(citacao(trabalho, "citação, mesmo sobrenome")).toMatchObject({ texto: "acrescentar iniciais em qualquer ano", de: "APA" });
      expect([citacao(trabalho, "citação, lugar das iniciais")?.texto, citacao(trabalho, "citação narrativa, lugar das iniciais")?.texto]).toEqual(["antes do sobrenome", "antes do sobrenome"]);
      expect(citacao(trabalho, "citação, mesmo autor e ano, ordem das letras")?.texto).toBe("pela data");
      // Antes, o DOI dispensava o endereço porque a APA tinha a regra do título da obra; agora a regra é própria, e vem da APA.
      expect(citacao(trabalho, "referências, doi dispensa endereço e acesso")).toMatchObject({ texto: "sim", de: "APA" });
      expect(citacao(trabalho, "citação, entidade subordinada")).toMatchObject({ texto: "o nome inteiro", de: "Em branco" });
      // Os prenomes por extenso da revista: desde a 5c, a mudança por cima (a mesma lista).
      expect(trabalho.ajustes).toEqual({ APA: { ...JSON.parse(texto).ajustes.APA, "referências, prenomes": undefined, "estilo, prenomes": "por extenso" } });
      expect(citacao(trabalho, "estilo, prenomes")).toMatchObject({ texto: "iniciais", de: "APA" });
      const [daCopia, doApud] = codigos(trabalho);
      expect(daCopia).toBe(doApud);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });

    it("na cópia antiga, uma regra de citação com efeito “desligada” (como se não existisse) ganha o valor neutro, o do Em branco", () => {
      const antigo = JSON.parse(readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-18.apud"), "utf8"));
      antigo.modelo.valores.citacoes["citação, entidade subordinada"].situacao = "desligada";
      const r = lerArquivo(JSON.stringify(antigo));
      if (!r.ok) throw new Error(r.erro);
      expect(citacao(r.trabalho, "citação, entidade subordinada")).toMatchObject({ texto: "o nome inteiro", de: "Em branco", situacao: { tipo: "confirmada" } });
      // As latinas ganharam efeito na 14d-2: a desligada passa ao valor do Em branco, "não usar".
      expect(citacao(r.trabalho, "expressões latinas")).toMatchObject({ texto: "não usar", de: "Em branco", situacao: { tipo: "confirmada" } });
    });
  });

  it("guarda o Espaço, a citação e o item de vários parágrafos e a Abertura aberta (versão 18), e recusa os estragados, com o motivo", () => {
    const com = (mudar: (a: any) => void) => {
      const a = JSON.parse(escreverArquivo(trabalho));
      mudar(a);
      return lerArquivo(JSON.stringify(a));
    };
    const certo = com((a) => {
      a.documento.blocos.splice(1, 0, { tipo: "espaco", linhas: 2 }, { tipo: "citacaoLonga", paragrafos: [[{ texto: "Art. 2º" }], [], [{ texto: "I - acesso." }]] });
      a.documento.blocos[6].itens[0].maisParagrafos = [[{ texto: "a2" }]];
      a.documento.aberturaAberta = true;
    });
    if (!certo.ok) throw new Error(certo.erro);
    const b = certo.trabalho.documento.blocos;
    expect(b[1]).toEqual({ tipo: "espaco", linhas: 2 });
    expect(b[2]).toEqual({ tipo: "citacaoLonga", paragrafos: [[{ texto: "Art. 2º" }], [], [{ texto: "I - acesso." }]] });
    expect(b[6]).toMatchObject({ tipo: "lista", itens: [{ trechos: [{ texto: "a" }], maisParagrafos: [[{ texto: "a2" }]] }] });
    expect(certo.trabalho.documento.aberturaAberta).toBe(true);
    expect(lerArquivo(escreverArquivo(certo.trabalho))).toEqual(certo);
    // Os estragados: o Apud recusa, com o motivo, e nada é "consertado" em silêncio.
    // Até a versão 19, só linhas inteiras de 1 a 5 (a meia linha e os pontos são da 20, 4a-1).
    const na19 = (b: unknown) => com((a) => {
      a.versao = 19;
      a.documento.versao = 19;
      a.documento.blocos.splice(1, 0, b);
    });
    expect(na19({ tipo: "espaco", linhas: 6 })).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: o tamanho do espaço (6) não é de 1 a 5 linhas" });
    expect(na19({ tipo: "espaco", linhas: 1.5 })).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: o tamanho do espaço (1.5) não é de 1 a 5 linhas" });
    expect(na19({ tipo: "espaco", pontos: 6 })).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: o tamanho do espaço (undefined) não é de 1 a 5 linhas" });
    expect(na19({ tipo: "espaco" })).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: o tamanho do espaço (undefined) não é de 1 a 5 linhas" });
    const errado = { ok: false, erro: "o bloco 2 do texto está estragado: o tamanho do espaço não é de meia a 5 linhas nem de 1 a 72 pt" };
    for (const b of [{ linhas: 6 }, { linhas: 1.25 }, { linhas: 0 }, { pontos: 0.5 }, { pontos: 73 }, { pontos: 6.25 }, { linhas: 1, pontos: 6 }, {}]) {
      expect(com((a) => a.documento.blocos.splice(1, 0, { tipo: "espaco", ...b })), JSON.stringify(b)).toEqual(errado);
    }
    expect(com((a) => a.documento.blocos.splice(1, 0, { tipo: "citacaoLonga", paragrafos: [] }))).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: a citação longa não tem nenhum parágrafo" });
    expect(com((a) => a.documento.blocos.splice(1, 0, { tipo: "citacaoLonga", trechos: [{ texto: "x" }] }))).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: a citação longa não tem a lista dos parágrafos" });
    expect(com((a) => a.documento.blocos.splice(1, 0, { tipo: "citacaoLonga", paragrafos: [[{ texto: "x" }], "solto"] }))).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado: a citação longa tem o parágrafo 2 estragado" });
    expect(com((a) => (a.documento.blocos[4].itens[0].maisParagrafos = []))).toEqual({ ok: false, erro: "o bloco 5 do texto está estragado" });
    expect(com((a) => (a.documento.aberturaAberta = "sim"))).toEqual({ ok: false, erro: "a Abertura aberta ou recolhida está estragada" });
    // Num documento da versão 17, o Espaço e os parágrafos seguintes do item não existiam.
    expect(com((a) => {
      a.documento.versao = 17;
      a.documento.blocos.splice(1, 0, { tipo: "espaco", linhas: 1 });
    })).toEqual({ ok: false, erro: "o bloco 2 do texto está estragado" });
  });

  it("guarda o Espaço em meia linha e em pontos (versão 20, 4a-1)", () => {
    const a = JSON.parse(escreverArquivo(trabalho));
    a.documento.blocos.splice(1, 0, { tipo: "espaco", linhas: 0.5 }, { tipo: "espaco", linhas: 2.5 }, { tipo: "espaco", pontos: 6 }, { tipo: "espaco", pontos: 4.5 });
    const r = lerArquivo(JSON.stringify(a));
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos.slice(1, 5)).toEqual([
      { tipo: "espaco", linhas: 0.5 },
      { tipo: "espaco", linhas: 2.5 },
      { tipo: "espaco", pontos: 6 },
      { tipo: "espaco", pontos: 4.5 },
    ]);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
  });

  it("guarda as larguras das colunas e o Quadro feito como tabela (versão 17), e recusa a lista que não fecha com a tabela", () => {
    const comTabela = (mudar: (t: any) => void) => {
      const a = JSON.parse(escreverArquivo(trabalho));
      const t = {
        tipo: "tabela",
        id: "q1",
        linhas: [[[{ texto: "Atividade" }], [{ texto: "Como acontece" }]], [[{ texto: "Escuta" }], [{ texto: "Conversa inicial" }]]],
        cabecalho: 1,
        larguras: [30, 70],
        especie: "quadro",
        titulo: [{ texto: "Atividades" }],
        fonte: [],
        excecoes: { posição: "à esquerda" },
      };
      mudar(t);
      a.documento.blocos.push(t);
      return lerArquivo(JSON.stringify(a));
    };
    const r = comTabela(() => {});
    if (!r.ok) throw new Error(r.erro);
    const lida = r.trabalho.documento.blocos.at(-1);
    expect(lida).toMatchObject({ tipo: "tabela", larguras: [30, 70], especie: "quadro", excecoes: { posição: "à esquerda" } });
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
    const n = trabalho.documento.blocos.length + 1;
    expect(comTabela((t) => (t.larguras = [30, 30, 40]))).toEqual({ ok: false, erro: `o bloco ${n} do texto está estragado: a lista das larguras tem 3 colunas, e a tabela tem 2` });
    expect(comTabela((t) => (t.larguras = [60, 70]))).toEqual({ ok: false, erro: `o bloco ${n} do texto está estragado: as larguras das colunas passam da largura do texto (a soma vai até 100%)` });
    expect(comTabela((t) => (t.larguras = [0, 70])).ok).toBe(false);
    expect(comTabela((t) => (t.larguras = "30, 70")).ok).toBe(false);
    expect(comTabela((t) => (t.especie = "gráfico"))).toEqual({ ok: false, erro: `o bloco ${n} do texto está estragado: “gráfico” não é uma espécie de tabela (só “quadro”)` });
    // O "só este" do quadro é conferido no elemento do Quadro, que aceita o mesmo da Tabela.
    expect(comTabela((t) => (t.excecoes = { "rótulo": "Quadro" })).ok).toBe(false);
    // Sem larguras e sem espécie: a tabela de sempre.
    const simples = comTabela((t) => {
      delete t.larguras;
      delete t.especie;
    });
    expect(simples.ok && simples.trabalho.documento.blocos.at(-1)).toMatchObject({ tipo: "tabela" });
    expect(simples.ok && "larguras" in simples.trabalho.documento.blocos.at(-1)!).toBe(false);
  });

  it("guarda as afiliações (versão 16), cada uma com os autores dela, e recusa a que aponta para um autor que não existe", () => {
    const com = (afiliacoes: unknown, autores = ["Ana Souza", "Bruno Lima"]) => {
      const a = JSON.parse(escreverArquivo(trabalho));
      a.documento.dados.autores = autores;
      a.documento.dados.afiliacoes = afiliacoes;
      return lerArquivo(JSON.stringify(a));
    };
    const certas = [
      { texto: "Universidade A", autores: [0, 1] },
      { texto: "Universidade B", autores: [1] },
      { texto: "Universidade C", autores: [] },
    ];
    const r = com(certas);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.dados.afiliacoes).toEqual(certas);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
    const estragado = { ok: false, erro: "os dados do trabalho (título, autores, curso...) estão estragados" };
    expect(com([{ texto: "Universidade A", autores: [2] }])).toEqual(estragado);
    expect(com([{ texto: "Universidade A", autores: [1, 0] }])).toEqual(estragado);
    expect(com([{ texto: "Universidade A", autores: [0, 0] }])).toEqual(estragado);
    expect(com([{ texto: "Universidade A", autores: [0.5] }])).toEqual(estragado);
    expect(com([{ texto: 3, autores: [0] }])).toEqual(estragado);
    expect(com([{ texto: "Universidade A" }])).toEqual(estragado);
    expect(com({ texto: "Universidade A", autores: [0] })).toEqual(estragado);
  });

  it("guarda o que é da 3j (versão 14): a banca, a errata, as listas de siglas e de símbolos, o resumo em outro idioma e o título repetido; e recusa o que estiver estragado", () => {
    const da3j = (f?: (a: any) => void) => {
      const a = naFormaDeAntes(escreverArquivo(trabalho), 48);
      a.documento.dados.orientador = "Maria Lima";
      a.documento.dados.dataDeAprovacao = { ano: 2026, mes: 12, dia: 10 };
      a.documento.dados.banca = [{ orientador: true, titulacao: "Profa. Dra.", instituicao: "Univali" }, { nome: "João Reis", funcao: "Membro externo" }];
      a.documento.abertura.blocos = [
        { tipo: "errata", referencia: [{ texto: "SOUZA, Ana. " }, { texto: "O acolhimento", marcas: ["negrito"] }], linhas: [{ folha: "16", linha: "10", ondeSeLe: [{ texto: "acolhimeto" }], leiaSe: [{ texto: "acolhimento" }] }] },
        { tipo: "folhaDeAprovacao", faixas: { topo: [{ tipo: "dado", campo: "autores" }], meio: [{ tipo: "dado", campo: "dataDeAprovacao" }], pe: [{ tipo: "dado", campo: "banca", excecoes: { tamanho: "11 pt" } }] } },
        { tipo: "resumo", idioma: "outro", rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:", trechos: [{ texto: "Текст." }], palavrasChave: ["психология"] },
        { tipo: "listaDeSiglas", itens: [{ termo: [{ texto: "CAPS" }], significado: [{ texto: "Centro de Atenção Psicossocial" }] }], excecoes: { "página nova": "não" } },
        { tipo: "listaDeSimbolos", itens: [{ termo: [{ texto: "%" }], significado: [{ texto: "Porcentagem" }] }] },
      ];
      a.documento.abertura.guardados = [{ tipo: "listaDeSimbolos", itens: [] }, { tipo: "errata", referencia: [], linhas: [] }];
      a.documento.tituloRepetido = { excecoes: { "repetir no começo do texto": "não" } };
      f?.(a);
      return lerArquivo(JSON.stringify(a));
    };
    const r = da3j();
    if (!r.ok) throw new Error(r.erro);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    expect(r.trabalho.documento.dados.banca?.[0]).toEqual({ orientador: true, titulacao: "Profa. Dra.", instituicao: "Univali" });
    // O "só este" do título repetido já disse o que tinha a dizer (R14h): ele não saía, e nada entra no texto.
    expect(tituloDoComecoDe(r.trabalho.documento)).toBeUndefined();
    expect(aberturaDoTrabalho(r.trabalho).blocos.map((b) => b.tipo)).toEqual(["errata", "folhaDeAprovacao", "resumo", "listaDeSiglas", "listaDeSimbolos"]);
    // Estragados: o motivo vem junto.
    expect(da3j((a) => (a.documento.dados.banca = [{ orientador: true, nome: "Outro nome" }])).ok).toBe(false);
    expect(da3j((a) => (a.documento.dados.banca = [{ nome: 3 }])).ok).toBe(false);
    expect(da3j((a) => (a.documento.dados.dataDeAprovacao = { ano: 2026, mes: 13 })).ok).toBe(false);
    expect(da3j((a) => (a.documento.abertura.blocos[0].linhas[0].folha = 16)).ok).toBe(false);
    expect(da3j((a) => delete a.documento.abertura.blocos[3].itens)).toEqual({ ok: false, erro: "o bloco 4 da abertura está estragado" });
    expect(da3j((a) => (a.documento.abertura.blocos[1].faixas.pe[0].excecoes = { destaque: "negrito" }))).toEqual({
      ok: false,
      erro: "o bloco 2 da abertura está estragado: “destaque” não pode ser uma exceção de Abertura › Peças › Banca",
    });
    expect(da3j((a) => (a.documento.tituloRepetido = { excecoes: { "repetir no começo do texto": "talvez" } })).ok).toBe(false);
    expect(da3j((a) => a.documento.abertura.blocos.reverse())).toMatchObject({ ok: false, erro: expect.stringContaining("fora da ordem") });
    // Dois resumos em outro idioma com rótulos diferentes podem existir; dois guardados iguais, não.
    expect(da3j((a) => a.documento.abertura.guardados.push({ tipo: "resumo", idioma: "outro", rotulo: "A", trechos: [], palavrasChave: [] }, { tipo: "resumo", idioma: "outro", rotulo: "B", trechos: [], palavrasChave: [] })).ok).toBe(true);
    expect(da3j((a) => a.documento.abertura.guardados.push({ tipo: "listaDeSimbolos", itens: [] })).ok).toBe(false);
  });

  it("guarda o que é da 3h (versão 13): título curto, nota do autor, ficha e página de título arrumada; e recusa o que estiver estragado", () => {
    const da3h = (f?: (a: any) => void) => {
      const a = naFormaDeAntes(escreverArquivo(trabalho), 48);
      a.documento.dados.tituloCurto = "ESTÁGIO EM SAÚDE MENTAL";
      a.documento.dados.notaDoAutor = { orcid: "Francisco Diniz https://orcid.org/0000-0000-0000-0001", contato: "francisco@exemplo.com" };
      a.documento.abertura.blocos = [
        { tipo: "capa" },
        { tipo: "folhaDeRosto" },
        { tipo: "fichaCatalografica", imagem: "pdf-1" },
        {
          tipo: "paginaDeTitulo",
          faixas: {
            topo: [{ tipo: "dado", campo: "titulo" }, { tipo: "dado", campo: "afiliacao", excecoes: { "espaço antes": "2 linhas" } }],
            meio: [{ tipo: "texto", texto: "Versão para a banca" }],
            pe: [{ tipo: "dado", campo: "notaDoAutor" }, { tipo: "dado", campo: "dataDeEntrega" }],
          },
        },
      ];
      a.documento.imagens.push({ id: "pdf-1", formato: "pdf", dados: "JVBERi0=", nome: "ficha.pdf" });
      f?.(a);
      return lerArquivo(JSON.stringify(a));
    };
    const r = da3h();
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.dados.notaDoAutor?.contato).toBe("francisco@exemplo.com");
    expect(aberturaDoTrabalho(r.trabalho).blocos[2]).toEqual({ tipo: "fichaCatalografica", imagem: "pdf-1" });
    const regravado = escreverArquivo(r.trabalho);
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    // A imagem da ficha é usada: fica no arquivo.
    expect(JSON.parse(regravado).documento.imagens.map((i: { id: string }) => i.id)).toContain("pdf-1");
    expect(da3h((a) => (a.documento.dados.notaDoAutor = { telefone: "1" })).ok).toBe(false);
    expect(da3h((a) => (a.documento.dados.notaDoAutor = { orcid: 3 })).ok).toBe(false);
    expect(da3h((a) => (a.documento.dados.tituloCurto = 3)).ok).toBe(false);
    expect(da3h((a) => (a.documento.abertura.blocos[2].imagem = ""))).toEqual({ ok: false, erro: "o bloco 3 da abertura está estragado" });
    expect(da3h((a) => a.documento.abertura.blocos.reverse())).toMatchObject({ ok: false });
    expect(da3h((a) => (a.documento.abertura.blocos[3].faixas.pe[0].excecoes = { largura: "3 cm" }))).toEqual({
      ok: false,
      erro: "o bloco 4 da abertura está estragado: “largura” não pode ser uma exceção de Abertura › Página de título › Peças › Nota do autor",
    });
  });

  it("guarda as partes da 3g (versão 12) e recusa o que estiver estragado", () => {
    const comPartes = (f: (a: any) => void) => {
      const a = naFormaDeAntes(escreverArquivo(trabalho), 48);
      a.documento.blocos = [
        { tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "il-1" } }] },
        { tipo: "figura", id: "il-1", imagem: "x", titulo: [], fonte: [] },
        { tipo: "referencias", excecoes: { "página nova": "não" } },
        { tipo: "glossario", termos: [{ termo: [{ texto: "CAPS" }], definicao: [{ texto: "Centro." }] }] },
        { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
        { tipo: "anexo", trechos: [], excecoes: { "página nova": "não" } },
      ];
      a.documento.abertura.blocos = [{ tipo: "listaDeIlustracoes" }, { tipo: "listaDeTabelas", excecoes: { "página nova": "não" } }, { tipo: "sumario" }];
      f(a);
      return lerArquivo(JSON.stringify(a));
    };
    const r = comPartes(() => {});
    if (!r.ok) throw new Error(r.erro);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    expect(textoDe(r.trabalho.documento)[0]).toEqual({ tipo: "paragrafo", trechos: [{ texto: "Ver " }, { referenciaCruzada: { alvo: "il-1" } }] });
    // Um alvo que não existe mais é aceito (o Apud avisa no texto e no PDF).
    expect(comPartes((a) => (a.documento.blocos[0].trechos[1].referenciaCruzada.alvo = "sumiu")).ok).toBe(true);
    expect(comPartes((a) => (a.documento.blocos[0].trechos[1].referenciaCruzada = {})).ok).toBe(false);
    expect(comPartes((a) => (a.documento.blocos[1].id = "com espaço")).ok).toBe(false);
    expect(comPartes((a) => a.documento.blocos.push({ tipo: "tabela", id: "il-1", linhas: [[[]]], cabecalho: 0, titulo: [], fonte: [] }))).toEqual({
      ok: false,
      erro: "o bloco 7 do texto usa o mesmo código de outra figura, tabela, equação, seção, teorema, item ou linha (il-1)",
    });
    expect(comPartes((a) => (a.documento.blocos[2].excecoes = { alinhamento: "centralizado" })).ok).toBe(false);
    expect(comPartes((a) => (a.documento.blocos[3].termos = [{ termo: [{ citacao: {} }], definicao: [] }])).ok).toBe(false);
    expect(comPartes((a) => (a.documento.blocos[4].trechos = "x")).ok).toBe(false);
    expect(comPartes((a) => (a.documento.abertura.blocos = [{ tipo: "sumario" }, { tipo: "listaDeIlustracoes" }])).ok).toBe(false);
  });

  it("guarda as células juntadas, os alinhamentos e os fios da tabela (versão 11) e recusa uma grade estragada", () => {
    const tabela = {
      tipo: "tabela" as const,
      titulo: [{ texto: "Atendimentos" }],
      fonte: [],
      linhas: [
        [[{ texto: "Região" }], [{ texto: "Ano" }], []],
        [[], [{ texto: "2025" }], [{ texto: "2026" }]],
        [[{ texto: "Norte" }], [{ texto: "32" }], [{ texto: "41" }]],
      ],
      cabecalho: 2,
      juncoes: [
        { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
        { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
      ],
      alinhamentos: [{ linha: 2, coluna: 1, alinhamento: "à direita" as const }],
      fios: [2],
    };
    const comTabela = { ...trabalho, documento: { ...trabalho.documento, blocos: [tabela] } };
    const texto = escreverArquivo(comTabela);
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos).toEqual([tabela]);
    const estragar = (mudar: (b: Record<string, unknown>) => void) => {
      const j = JSON.parse(texto);
      mudar(j.documento.blocos[0]);
      const lido = lerArquivo(JSON.stringify(j));
      return lido.ok ? "" : lido.erro;
    };
    expect(estragar((b) => (b.cabecalho = 1))).toContain("atravessa a divisa entre o cabeçalho e o corpo");
    expect(estragar((b) => ((b.linhas as unknown[][][])[1][0] = [{ texto: "x" }]))).toContain("coberta por uma junção tem texto");
    expect(estragar((b) => (b.fios = [7]))).toContain("fio de linha está fora da tabela");
    expect(estragar((b) => (b.juncoes = "sim"))).toContain("estão estragados");
    // Um arquivo estragado não é alterado: o motivo diz qual bloco.
    expect(estragar((b) => (b.fios = [7]))).toContain("bloco 1");
  });

  /** O trabalho como abre de um arquivo de antes da 3n-2b: o "travessão" dos separadores (que escrevia "–") vira "meia-risca". */
  const comAMeiaRiscaDeAntes = () => {
    const j = JSON.parse(escreverArquivo(trabalho));
    separadoresDaVersao43(j.modelo.valores);
    return lerArquivo(JSON.stringify(j));
  };

  it("abre um arquivo da versão 8 sem mudar nada (fora o nome do separador, 3n-2b)", () => {
    const antigo = naFormaDeAntes(escreverArquivo(trabalho), 8);
    expect(lerArquivo(JSON.stringify(antigo))).toEqual({ ...comAMeiaRiscaDeAntes(), versaoDoArquivo: 8 });
  });

  it("abre um arquivo da versão 7 sem mudar nada (fora o nome do separador, 3n-2b) e grava na versão de hoje", () => {
    const antigo = naFormaDeAntes(escreverArquivo(trabalho), 7);
    const r = lerArquivo(JSON.stringify(antigo));
    expect(r).toEqual({ ...comAMeiaRiscaDeAntes(), versaoDoArquivo: 7 });
    expect(JSON.parse(escreverArquivo(trabalho)).versao).toBe(VERSAO_DO_ARQUIVO);
  });

  /** A abertura como as versões 5 e 6 guardavam: caixas de marcar. */
  const aberturaDaVersao6 = {
    capa: true,
    folhaDeRosto: false,
    paginaDeTitulo: true,
    dedicatoria: { incluir: true, paragrafos: [[{ texto: "À minha família." }]] },
    agradecimentos: { incluir: false, paragrafos: [[{ texto: "Aos colegas." }]] },
    epigrafe: { incluir: false, paragrafos: [], autoria: "" },
    resumos: [
      { idioma: "pt-BR", trechos: [{ texto: "Resumo." }], palavrasChave: ["estágio"] },
      { idioma: "en", titulo: "Report", trechos: [], palavrasChave: [] },
    ],
    sumario: true,
    semIdentificacao: true,
  };

  for (const versao of [5, 6]) {
    it(`abre um arquivo da versão ${versao}, converte a abertura em blocos sem perder nada e grava na versão de hoje`, () => {
      const antigo = naFormaDeAntes(escreverArquivo(trabalho), versao);
      antigo.documento.abertura = aberturaDaVersao6;
      const r = lerArquivo(JSON.stringify(antigo));
      if (!r.ok) throw new Error(r.erro);
      expect(textoDe(r.trabalho.documento)).toEqual(trabalho.documento.blocos);
      expect(r.trabalho.documento.versao).toBe(VERSAO_DO_FORMATO);
      expect(aberturaDoTrabalho(r.trabalho)).toEqual({
        blocos: [
          { tipo: "capa" },
          { tipo: "paginaDeTitulo" },
          { tipo: "dedicatoria", paragrafos: [[{ texto: "À minha família." }]] },
          { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Resumo." }]], palavrasChave: ["estágio"] },
          { tipo: "resumo", idioma: "en", titulo: "Report", paragrafos: [], palavrasChave: [] },
          { tipo: "sumario" },
        ],
        // Os agradecimentos estavam desligados, com texto: ficam guardados. A epígrafe desligada e vazia some.
        guardados: [{ tipo: "agradecimentos", paragrafos: [[{ texto: "Aos colegas." }]] }],
        semIdentificacao: true,
      });
      const regravado = JSON.parse(escreverArquivo(r.trabalho));
      expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
      expect(lerArquivo(JSON.stringify(regravado))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });
  }

  it("recusa a abertura antiga estragada, e a abertura antiga num arquivo da versão 7", () => {
    const antigo = JSON.parse(escreverArquivo(trabalho));
    antigo.documento.versao = 6;
    antigo.documento.abertura = { ...aberturaDaVersao6, capa: "sim" };
    expect(lerArquivo(JSON.stringify(antigo))).toEqual({ ok: false, erro: "os elementos antes do texto (capa, resumos...) estão estragados" });
    antigo.documento.abertura = { ...aberturaDaVersao6, resumos: [{ idioma: "en" }] };
    expect(lerArquivo(JSON.stringify(antigo))).toEqual({ ok: false, erro: "o resumo 1 está estragado" });
    antigo.documento.versao = 7;
    antigo.documento.abertura = aberturaDaVersao6;
    expect(lerArquivo(JSON.stringify(antigo))).toEqual({ ok: false, erro: "os elementos antes do texto (capa, resumos...) estão estragados" });
  });

  it("recusa a abertura com blocos fora da ordem, repetidos ou estragados, dizendo o motivo (num arquivo da 48, com a Abertura à parte)", () => {
    const comAbertura = (abertura: unknown) => {
      const a = naFormaDeAntes(escreverArquivo(trabalho), 48);
      a.documento.abertura = abertura;
      return lerArquivo(JSON.stringify(a));
    };
    const base = { guardados: [], semIdentificacao: false };
    expect(comAbertura({ ...base, blocos: [{ tipo: "sumario" }, { tipo: "capa" }] })).toEqual({ ok: false, erro: "o bloco 2 da abertura (capa) está fora da ordem" });
    expect(comAbertura({ ...base, blocos: [{ tipo: "capa" }, { tipo: "capa" }] })).toEqual({ ok: false, erro: "a abertura tem capa duas vezes" });
    expect(comAbertura({ ...base, blocos: [{ tipo: "dedicatoria" }] })).toEqual({ ok: false, erro: "o bloco 1 da abertura está estragado" });
    expect(comAbertura({ ...base, blocos: [{ tipo: "lombada" }] })).toEqual({ ok: false, erro: "o bloco 1 da abertura está estragado" });
    expect(comAbertura({ ...base, blocos: [], guardados: [{ tipo: "capa" }] })).toEqual({ ok: false, erro: "o texto guardado 1 da abertura está estragado" });
    const resumo = { tipo: "resumo", idioma: "en", trechos: [{ texto: "A." }], palavrasChave: [] };
    expect(comAbertura({ ...base, blocos: [], guardados: [resumo, resumo] })).toEqual({ ok: false, erro: "a abertura tem resumo guardado duas vezes" });
    // A página nova "só este" de um resumo é lida; uma exceção que o bloco não aceita recusa o arquivo.
    // Desde a 49, ela é a falta da quebra antes do resumo; as telas de hoje a mostram como antes.
    const emPortugues = { ...resumo, idioma: "pt-BR" };
    const semPagina = comAbertura({ ...base, blocos: [emPortugues, { ...resumo, excecoes: { "Página nova": "Não" } }] });
    expect(semPagina.ok && aberturaDoTrabalho(semPagina.trabalho).blocos[1]).toEqual(comOsResumosDeHoje({ ...resumo, excecoes: { "página nova": "não" } }));
    expect(semPagina.ok && semPagina.trabalho.documento.blocos.map((b) => b.tipo)).toEqual(["resumo", "resumo", "titulo", ...trabalho.documento.blocos.map((b) => b.tipo)]);
    // Na primeira peça, ela não mudava nada (a Abertura começa numa página): some.
    const naPrimeira = comAbertura({ ...base, blocos: [{ ...resumo, excecoes: { "Página nova": "Não" } }] });
    expect(naPrimeira.ok && aberturaDoTrabalho(naPrimeira.trabalho).blocos[0]).toEqual(comOsResumosDeHoje(resumo));
    expect(comAbertura({ ...base, blocos: [{ tipo: "capa", excecoes: { "página nova": "não" } }] })).toEqual({
      ok: false,
      erro: "o bloco 1 da abertura está estragado: “página nova” não pode ser uma exceção de Abertura › Capa",
    });
    // Dois resumos no mesmo idioma na abertura são aceitos (a pessoa pode estar escrevendo um de novo).
    expect(comAbertura({ ...base, blocos: [resumo, resumo] }).ok).toBe(true);
  });

  it("abre os arquivos da versão de teste que guardava a escolha de numerar", () => {
    const antigo = JSON.parse(escreverArquivo(trabalho));
    antigo.documento.blocos[2].numerado = false;
    const r = lerArquivo(JSON.stringify(antigo));
    expect(r.ok && r.trabalho.documento.blocos[2]).toEqual({ tipo: "titulo", nivel: 2, trechos: [{ texto: "1.1 Contexto" }] });
  });

  it("recusa outros arquivos JSON", () => {
    expect(lerArquivo('{"nome": "x"}').ok).toBe(false);
  });
});

describe("o trabalho de verdade da versão 33 (5f-3a), de onde parte a conversão da próxima versão", () => {
  // O trabalho de teste com o que a 5e e a 5f acrescentaram em uso: as obras dos tipos novos, a obra
  // traduzida (tradutor, obra original, ISBN, idioma, chave), a marca "fora da lista", as obras sem
  // citação, os dois blocos "Referência da obra" (um também na lista) e as obras ligadas à biblioteca.
  // Gravado pelo escreverArquivo do Apud da 5f-3b (main em 8456e8f, 05/12/2026), aberto e gravado de novo.
  // Quando o formato subir, o teste da conversão parte deste arquivo (CLAUDE.md, "Mudança no formato").
  const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-33.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const doc = r.trabalho.documento;

  it("abre, tem os recursos da 5e e da 5f e volta igual ao salvar", () => {
    expect(JSON.parse(texto).versao).toBe(33);
    const blocos = doc.blocos.filter((b) => b.tipo === "referenciaDaObra");
    expect(blocos).toEqual([
      { tipo: "referenciaDaObra", obra: "lispector1944" },
      { tipo: "referenciaDaObra", obra: "freud2011", naLista: true },
    ]);
    const freud = doc.referencias.find((x) => x.id === "freud2011");
    expect(freud).toMatchObject({ original: { data: { ano: 1930 } }, isbn: "9788563560155", idioma: "pt-BR", chave: "freud2011" });
    expect(freud?.papeis?.tradutor).toHaveLength(1);
    expect(doc.referencias.map((x) => x.tipo)).toEqual(expect.arrayContaining(["jurisprudencia", "norma-tecnica"]));
    expect(doc.foraDaLista).toEqual(["kobayashi1998"]);
    expect(doc.obrasSemCitacao).toEqual({ ibge2023: "nas referências", mattos1987: "consultada" });
    expect(doc.referencias.every((x) => x.biblioteca)).toBe(true);
    soGanhouOQueEDa14a(texto, escreverArquivo(r.trabalho));
  });

  it("dá o código Typst, com a referência da obra no bloco", () => {
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain("LISPECTOR");
    expect(codigo).toContain("FREUD");
  });
});

describe("o artigo em APA da versão 33 (5g-2), com o nome completo e o órgão de governo subordinado", () => {
  // Gravado pelo escreverArquivo do Apud da 5g-1 (main em eaa6228, 06/12/2026), aberto e gravado de novo,
  // antes de a 5g-2 subir a versão: as citações com o nome completo (com e sem o nome conhecido, e numa
  // obra de duas pessoas) e o órgão de governo com subordinação, na cópia da APA da revisão 25.
  const texto = readFileSync(join(import.meta.dirname, "exemplos", "artigo-apa-versao-33.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre e volta igual ao salvar (a não ser pela versão)", () => {
    expect(JSON.parse(texto).versao).toBe(33);
    soGanhouOQueEDa14a(texto, escreverArquivo(t));
  });

  it("as citações saem como saíam na versão 33 (a cópia do modelo é a de antes)", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    for (const trecho of [
      String.raw`Como diz #metadata("apud-obra")Juliana Pavan \(2025\)\,`,
      String.raw`Para #metadata("apud-obra")João Pedro Silva \(2019\, p\. 15\)\,`,
      String.raw`Segundo #metadata("apud-obra")Chico Castro e Marcos Antônio Souza \(2024\)\,`,
      String.raw`Pavan #metadata("apud-obra")\(2025\) concorda #metadata("apud-obra")#metadata("apud-obra")\(Castro \& Souza\, 2024\; Pavan\, 2025\)\.`,
      String.raw`\(Ministério da Saúde\. Secretaria de Atenção à Saúde\, 2014\, p\. 12\)\.`,
      String.raw`Para o #metadata("apud-obra")Ministério da Saúde\. Secretaria de Atenção à Saúde \(2014\)\,`,
      `#"Ministério da Saúde. Secretaria de Atenção à Saúde. (2014). "#emph[#"Cadernos de atenção básica"]#". Ministério da Saúde."`,
    ]) {
      expect(codigo).toContain(trecho);
    }
  });
});

describe("os trabalhos da versão 34 (14a), de onde parte a conversão da versão 35", () => {
  // Gravados pelo Apud da 5g-3 (main em 6a54a28, 07/12/2026), antes de a 14a subir a versão: um artigo
  // em ABNT (autor e data, o de testes/artigos/univali-abnt) e o documento de prova num modelo da pessoa
  // feito a partir da ABNT com o estilo numérico IEEE importado, com uma obra "fora da lista" e um apud.
  const abrir = (arquivo: string) => {
    const texto = readFileSync(join(import.meta.dirname, "exemplos", arquivo), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    return { texto, t, codigo: documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl }) };
  };

  it("o artigo em ABNT abre, volta igual ao salvar e as citações saem como saíam", () => {
    const { texto, t, codigo } = abrir("artigo-abnt-versao-34.apud");
    expect(JSON.parse(texto).versao).toBe(34);
    soGanhouOQueEDa14a(texto, escreverArquivo(t));
    for (const trecho of [
      String.raw`#metadata("apud-obra")#metadata("apud-obra")\(Medeiros\, 2020\; Silva\, 2009\)\.`,
      String.raw`#metadata("apud-obra")\(Monzelli\; Navarro\; Cagnin\, 2023\)\.`,
      String.raw`#metadata("apud-obra")Monzelli\, Navarro e Cagnin \(2023\) compreendem`,
    ]) {
      expect(codigo).toContain(trecho);
    }
    // Autor e data: sem número na frente das referências.
    expect(codigo).not.toMatch(/\[1\]|#super\[1\]/);
  });

  it("o trabalho em IEEE abre e a cópia do estilo volta igual", () => {
    const { texto, t, codigo } = abrir("prova-ieee-versao-34.apud");
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(34);
    expect(json.modelo.estilos.map((e: { nome: string }) => e.nome)).toEqual(["ieee.csl"]);
    expect(t.documento.foraDaLista).toEqual(["rudio2003"]);
    soGanhouOQueEDa14a(texto, escreverArquivo(t));
    expect(codigo).toContain(String.raw`#metadata("apud-obra")Freud\, 1915 #emph[apud] \[8\, p\. 12\]\.`);
    expect(codigo).toContain(String.raw`#metadata("apud-obra")#metadata("apud-obra")\[12\]\, \[13\]\.`);
  });
});

describe("o trabalho da versão 35 (14a-2), de onde parte a conversão da versão 36", () => {
  // Gravado pelo Apud da 14a-2 (main em f665b10, 07/12/2026), antes de a 14b-1 subir a versão: o TCC de
  // testes/artigos/tcc-saude-vancouver (a ABNT com o Vancouver) com duas referências escritas à mão como a
  // janelinha gravava então: o texto da pessoa e o que o Apud escrevia, os dois com o número ("1. Brasil…").
  const texto = readFileSync(join(import.meta.dirname, "exemplos", "tcc-vancouver-a-mao-versao-35.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
  const bloco = t.documento.blocos.find((b) => b.tipo === "referencias") as Extract<Bloco, { tipo: "referencias" }>;

  it("a referência escrita à mão perde o número do começo, e o resto do arquivo fica igual", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(35);
    const antigo = json.documento.blocos.find((b: { tipo: string }) => b.tipo === "referencias").aMao;
    expect(bloco.aMao!.ms2024.automatica).toBe(antigo.ms2024.automatica.slice("1. ".length));
    expect(bloco.aMao!.ms2024.texto[0].texto).toBe(antigo.ms2024.texto[0].texto.slice("1. ".length));
    expect(bloco.aMao!.ms2024.texto.slice(1)).toEqual(antigo.ms2024.texto.slice(1));
    expect(bloco.aMao!.ibge2020.texto[0].texto.startsWith("Instituto Brasileiro")).toBe(true);
    expect(bloco.aMao!.ibge2020.automatica.startsWith("Instituto Brasileiro")).toBe(true);
    // Fora o número e a versão, o arquivo regravado é o mesmo.
    const regravado = JSON.parse(escreverArquivo(t));
    expect(regravado.versao).toBe(VERSAO_DO_ARQUIVO);
    expect(regravado.documento.versao).toBe(VERSAO_DO_FORMATO);
    const semAMao = (j: { modelo: { valores: Record<string, Record<string, unknown>> }; documento: { blocos: Array<{ aMao?: unknown }>; versao?: number }; versao?: number }) => {
      const sem = semO14d1(j);
      return { ...sem, documento: { ...sem.documento, blocos: j.documento.blocos.map(({ aMao: _a, ...b }) => b) } };
    };
    expect(semAMao(regravado)).toEqual(semAMao(comOJsonNaLista(json, escreverArquivo(t))));
  });

  it("no PDF, o número sai uma vez só, o de hoje, e o aviso fala só da data do acesso, que a R27o-5 acertou", () => {
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain(`block(par[#"1. "#"Brasil. Ministério da Saúde. Hipertensão arterial [Internet], 2. ed. Brasília`);
    expect(codigo).toContain(`block(par[#"3. "#"Instituto Brasileiro de Geografia e Estatística.`);
    expect(codigo).toContain(`#" Texto acrescentado à mão."`);
    expect(codigo).not.toMatch(/1\. "?#?"?1\. |3\. "?#?"?3\. /);
    const { listas } = doProcessador(t.documento, n.modelo, n.csl);
    const avisos = comAsMudancas(listas!.porBloco[0].lista.referencias, bloco, listas!.ordem).avisos;
    expect(avisos.map((a) => (a.tipo === "a-mao-mudou" ? a.referencia : a.tipo))).toEqual(["ms2024", "ibge2020"]);
    for (const [id, feita] of Object.entries(bloco.aMao!)) {
      const agora = textoDaReferencia(semAMargem(listas!.porBloco[0].lista.referencias.find((r) => r.id === id)!));
      expect(feita.automatica).toContain("[citado 30 de novembro de 2026]");
      expect(agora).toBe(feita.automatica.replace("[citado 30 de novembro de 2026]", "[citado 2026 nov 30]"));
    }
  });

  it("aberto de novo, fica como está (a conversão é só da versão 35)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.documento).toEqual(t.documento);
  });
});

describe("o trabalho de teste da versão 36 (14b-2), de onde parte a conversão da 14c", () => {
  // Gravado pelo escreverArquivo do Apud da 14b-2 (main em a6125f6, 07/12/2026), antes de a 14c subir a
  // versão: o trabalho de teste (npm run trabalho-de-teste) com as duas notas de rodapé como a versão 36
  // as aceita, só texto: uma com negrito, itálico e sobrescrito, e outra com "só esta" (8 pt). O texto tem
  // citações e referências cruzadas, todas fora das notas.
  const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-36.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const notas = t.documento.blocos.flatMap((b) => ("trechos" in b && Array.isArray(b.trechos) ? b.trechos.flatMap((x) => ("nota" in x ? [x.nota] : [])) : []));

  it("abre com as notas como estavam, e regravado só muda a versão", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(36);
    expect(notas).toHaveLength(2);
    expect(notas[0].trechos.map((x) => ("marcas" in x ? x.marcas : undefined)).flat().filter(Boolean)).toEqual(["negrito", "italico", "sobrescrito"]);
    expect(notas[1].excecoes).toEqual({ tamanho: "8 pt" });
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    // Desde a 38 (14d-1), a cópia do modelo ganha as regras do sistema de notas; o resto fica igual.
    expect(semO14d1(regravado)).toEqual(semO14d1(comOJsonNaLista(json, escreverArquivo(t))));
  });

  it("o PDF sai com as notas como antes", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain(String.raw`#footnote[As atividades descritas foram #strong[autorizadas] pela coordenação do serviço \(o #emph[caps] da 2#super[a] região\) e pelo supervisor de estágio\.]`);
    expect(codigo).toContain(String.raw`#footnote[O guia citado é o da própria instituição\; outras instituições podem pedir regras diferentes\. Esta nota está em letra menor só aqui\.]<apud-nota-1>`);
  });
});

describe("o trabalho de teste da versão 37 (14c), de onde parte a conversão da 14d-1", () => {
  // Gravado pelo escreverArquivo do Apud da 14c (main em 72ff9c1, 07/12/2026), antes de a 14d-1 subir a
  // versão: o trabalho de teste da versão 36 com uma citação em cada nota de rodapé, como a 37 aceita
  // (na primeira, "(Silva, 2019, p. 8)"; na segunda, a narrativa "Lima, Costa e Reis (2018)").
  const texto = readFileSync(join(import.meta.dirname, "exemplos", "trabalho-de-teste-versao-37.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre, a cópia do modelo ganha só as regras do sistema de notas, no valor do Em branco, e o resto fica igual", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(37);
    expect(json.modelo.valores.citacoes["notas, forma das seguintes"]).toBeUndefined();
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const novas = Object.keys(regravado.modelo.valores.citacoes).filter((n) => json.modelo.valores.citacoes[n] === undefined);
    expect(novas.filter((n) => !DA_R26B.has(`citacoes › ${n}`)).sort()).toEqual([...DA_14D_1].map((k) => k.replace("citacoes › ", "")).sort());
    expect(regravado.modelo.valores.citacoes["notas, forma das seguintes"].valor).toBe("forma curta");
    expect(regravado.modelo.valores.citacoes["notas, autor na forma curta"].valor).toBe("maiúsculas");
    expect(semO14d1(regravado)).toEqual(semO14d1(comOJsonNaLista(json, escreverArquivo(t))));
  });

  it("o PDF sai como saía: autor e data, com as citações dentro das notas", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain(String.raw`Ver #metadata("apud-obra")\(Silva\, 2019\, p\. 8\)\.]`);
    expect(codigo).toContain(String.raw`Segundo #metadata("apud-obra")Lima\, Costa e Reis \(2018\)\, é assim\.]`);
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 37)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });
});

// Os .typ das versões 38 a 47 (abaixo) são o código que cada Apud gerava. A R0c-11 (A-M2 = B-M1) mudou o código do
// sumário e das listas de ilustrações e de tabelas (a largura medida uma vez), e não o PDF: antes de regravar os .typ
// com o código de hoje, o PDF de cada .typ gravado e o do código de hoje foram comparados, pedaço por pedaço de
// texto e com o lugar de cada um, e saíram iguais nos dez.
// A R0d-1 mudou de propósito duas linhas do código (e o PDF junto): o espaço entre o texto e o filete das notas
// (a entrelinha do texto inteira, como no Word) e, nos títulos de letra maior (45 a 47), o espaço em cima do título
// na letra do texto. Os .typ foram regravados, e só essas linhas mudaram.
// A R0d-5 pôs cada endereço da internet em caixas que não se partem (um pedaço por caixa, entre os pontos em que a
// APA 7 deixa o endereço partir). Os .typ foram regravados, e só os endereços mudaram (tirando as caixas, o código é
// o de antes).
describe("o trabalho de teste da versão 38 (14d-1), no sistema de notas, de onde parte a conversão da 14d-2", () => {
  // Gravado pelo escreverArquivo do Apud da 14d-1 (main em c1a101a, 07/12/2026), antes de a 14d-2 subir
  // a versão: o trabalho de teste da versão 37 com a cópia da ABNT da 14d-1 (como depois de aceitar "o
  // modelo mudou") e "Notas (ABNT)" em "Como citar". O .typ ao lado é o código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-38.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre; a cópia ganha só a numeração, o lugar e o título das notas, e as latinas desligadas passam a “não usar”", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(38);
    expect(json.modelo.valores.citacoes["expressões latinas"].situacao).toBe("desligada");
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const nota = regravado.modelo.valores.nota;
    expect(Object.keys(nota).filter((n) => json.modelo.valores.nota[n] === undefined).sort()).toEqual(["lugar das notas", "título das notas de fim"]);
    expect([nota["numeração das notas"].valor, nota["lugar das notas"].valor, nota["título das notas de fim"].valor]).toEqual(["contínua no trabalho todo", "no pé da página", "Notas"]);
    const latinas = REGRAS_LATINAS_DA_14D_2.map((n) => regravado.modelo.valores.citacoes[n]);
    expect(latinas.map((v) => [v.valor, v.de, v.situacao])).toEqual([
      ["não usar", "Em branco", undefined],
      ["itálico", "Em branco", undefined],
    ]);
    expect(semO14d1(regravado)).toEqual(semO14d1(comOJsonNaLista(json, escreverArquivo(t))));
  });

  it("o PDF sai igual ao do Apud da 14d-1, com as notas montadas pelo Apud", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo.match(/#h\(0pt, weak: true\)#footnote/g)).toHaveLength(31);
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-38.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 38)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });
});

describe("o trabalho de teste da versão 39 (14d-2), de onde parte a 3n-4a", () => {
  // Gravado pelo escreverArquivo do Apud da 14e (main em a354719, 07/12/2026), antes de a 3n-4a subir a
  // versão: o trabalho de teste da versão 38 aberto e regravado como a 39. O .typ ao lado é o código que
  // aquele Apud gerava. A 3n-4a só acrescenta o valor "hífen" ao "marcador da sub-lista": nada se converte.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-39.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre, e a cópia do modelo fica como está (só a versão sobe; desde a 41, a cópia ganha as regras da 3n-1a)", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(39);
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    expect(semA3n1a(regravado).modelo).toEqual(json.modelo);
    expect(regravado.documento.blocos).toEqual(comOJsonNaLista(json, escreverArquivo(t)).documento.blocos);
  });

  it("o PDF sai igual ao do Apud da 14e: a sub-lista com o travessão da ABNT", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain("[—]");
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-39.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 39)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("um Apud que só conhece a 39 recusa o arquivo da 40, com o aviso de versão mais nova", () => {
    const novo = JSON.parse(escreverArquivo(t));
    novo.versao = 40;
    const lido = lerArquivo(JSON.stringify(novo));
    expect(lido.ok).toBe(true);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    const recusado = lerArquivo(JSON.stringify(novo));
    expect(recusado.ok).toBe(false);
  });
});

describe("o trabalho de teste da versão 40 (3n-4a), de onde parte a 3n-1a", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-4a (main em 2ffb888, 07/12/2026), antes de a 3n-1a subir a
  // versão: o trabalho de teste da versão 39 aberto e regravado como a 40, com o "hífen" (o valor novo da
  // 3n-4a) como "só esta lista" na lista do bloco 12. O .typ ao lado é o código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-40.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre; a cópia do modelo ganha só as regras da página por dentro, no valor do Em branco", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(40);
    expect(json.documento.blocos[12].excecoes["marcador da sub-lista"]).toBe("hífen");
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const novas = Object.entries(regravado.modelo.valores as Record<string, Record<string, unknown>>).flatMap(([el, props]) =>
      Object.keys(props)
        .filter((n) => json.modelo.valores[el]?.[n] === undefined)
        .map((n) => `${el} › ${n}`),
    );
    expect(novas.sort()).toEqual([...DA_3N_1].sort());
    const v = (el: string, n: string) => [regravado.modelo.valores[el][n].valor, regravado.modelo.valores[el][n].de];
    expect([v("pagina", "numeração das linhas"), v("pagina", "colunas"), v("pagina", "imagem de fundo"), v("pagina.cabecalho", "título da seção")]).toEqual([
      ["não", "Em branco"],
      ["uma", "Em branco"],
      ["em nenhuma página", "Em branco"],
      ["não", "Em branco"],
    ]);
    expect(semA3n1a(regravado).modelo).toEqual(json.modelo);
    expect(regravado.documento.blocos).toEqual(comOJsonNaLista(json, escreverArquivo(t)).documento.blocos);
  });

  it("o PDF sai igual ao do Apud da 3n-4a: a sub-lista com o hífen só nesta lista", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain("[\\-]");
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-40.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 40)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("a figura e a tabela nas duas colunas vão e voltam; num documento da 40, o dado está estragado", () => {
    const comColunas: Trabalho = {
      ...t,
      documento: { ...t.documento, blocos: t.documento.blocos.map((b) => (b.tipo === "figura" || b.tipo === "tabela" ? { ...b, duasColunas: true as const } : b)) },
    };
    const gravado = escreverArquivo(comColunas);
    const lido = lerArquivo(gravado);
    expect(lido.ok && lido.trabalho.documento.blocos.filter((b) => (b.tipo === "figura" || b.tipo === "tabela") && b.duasColunas).length).toBe(7);
    expect(lido.ok && lido.trabalho.documento).toEqual(comColunas.documento);
    const antigo = JSON.parse(gravado);
    antigo.documento.versao = 40;
    expect(lerArquivo(JSON.stringify(antigo)).ok).toBe(false);
    // Só "true" vale: o "false" não se grava (o bloco sem o dado é o de uma coluna).
    const falso = JSON.parse(gravado);
    const i = falso.documento.blocos.findIndex((b: { tipo: string }) => b.tipo === "figura");
    falso.documento.blocos[i].duasColunas = false;
    expect(lerArquivo(JSON.stringify(falso)).ok).toBe(false);
  });

  it("um Apud que só conhece a 40 recusa o arquivo da 41, com o aviso de versão mais nova; este abre a 41", () => {
    const novo = JSON.parse(escreverArquivo(t));
    novo.versao = 41;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(true);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(false);
  });
});

describe("o trabalho de teste da versão 41 (3n-1a), de onde parte a 3n-1b", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-1a (main em 5524532, 07/12/2026), antes de a 3n-1b subir a
  // versão: o trabalho de teste da versão 40 aberto e regravado como a 41, com a numeração das linhas, o título
  // da seção, a imagem de fundo (só no texto) e uma figura e uma tabela nas duas colunas. O .typ ao lado é o
  // código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-41.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre; a cópia do modelo ganha só as regras da Abertura por dentro, no valor do Em branco", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(41);
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const novas = Object.entries(regravado.modelo.valores as Record<string, Record<string, unknown>>).flatMap(([el, props]) =>
      Object.keys(props)
        .filter((n) => json.modelo.valores[el]?.[n] === undefined)
        .map((n) => `${el} › ${n}`),
    );
    expect(novas.sort()).toEqual([...DEPOIS_DA_41].sort());
    const v = (el: string, n: string) => [regravado.modelo.valores[el][n].valor, regravado.modelo.valores[el][n].de];
    expect([
      v("abertura", "texto em página nova"),
      v("abertura.dedicatoria", "posição"),
      v("abertura.paginaEmBranco", "existe"),
      v("depois.apendice", "folha que separa"),
      v("abertura.pecas.titulo", "subtítulo"),
      v("abertura.pecas.banca", "função"),
      v("abertura.paginaDeTitulo.pecas.areaDeConcentracao", "rótulo"),
    ]).toEqual([
      ["sim", "Em branco"],
      ["embaixo, recuada à direita", "Em branco"],
      ["não", "Em branco"],
      ["não", "Em branco"],
      ["na mesma linha", "Em branco"],
      ["na linha do nome", "Em branco"],
      ["Área de concentração:", "Em branco"],
    ]);
    expect(semA3n1a(regravado, DEPOIS_DA_41).modelo).toEqual(json.modelo);
    expect(regravado.documento.blocos).toEqual(comOJsonNaLista(json, escreverArquivo(t)).documento.blocos);
  });

  it("o PDF sai igual ao do Apud da 3n-1a: as linhas numeradas, o título da seção, o fundo e as duas colunas", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain("par.line");
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-41.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 41)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("a página em branco e a epígrafe no texto, a página em branco solta e a capa em PDF vão e voltam; num documento da 41, estão estragadas", () => {
    const pdf = t.documento.imagens[0].id;
    const blocosNovos: Bloco[] = [
      { tipo: "paginaEmBranco" },
      { tipo: "paginaEmBranco", contar: false, mostrarNumero: true },
      { tipo: "epigrafe", paragrafos: [[{ texto: "A vida é a arte do encontro." }]], autoria: "Vinicius de Moraes" },
    ];
    const comAAbertura = comAberturaDoTrabalho(t, {
      ...aberturaDoTrabalho(t),
      blocos: aberturaDoTrabalho(t).blocos.flatMap((b) =>
        b.tipo === "capa" ? [{ ...b, pdf }, { tipo: "paginaEmBranco" as const }] : b.tipo === "folhaDeRosto" ? [{ ...b, pdf }] : [b],
      ),
    });
    const comNovos: Trabalho = {
      ...comAAbertura,
      documento: {
        ...comTexto(comAAbertura.documento, [...blocosNovos, ...textoDe(t.documento)]),
        dados: { ...t.documento.dados, areaDeConcentracao: "Saúde coletiva", dataDeSubmissao: { ano: 2026, mes: 10, dia: 1 }, textoDaFolhaDeAprovacao: "Esta monografia foi julgada\nadequada.", identificacaoEDisponibilidade: "Disponível em: repositório." },
      },
    };
    const gravado = escreverArquivo(comNovos);
    const lido = lerArquivo(gravado);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento).toEqual(comNovos.documento);
    // Num documento da 41, os blocos novos não existiam: o dado está estragado (um de cada vez, com o resto como era).
    const daVersao41 = (mexer: (j: { documento: { blocos: unknown[]; abertura: { blocos: unknown[] } } }) => void) => {
      const antigo = JSON.parse(gravado);
      const original = deAntesDaR27o5(texto);
      antigo.versao = 41;
      antigo.documento.versao = 41;
      antigo.documento.blocos = original.documento.blocos;
      antigo.documento.abertura = original.documento.abertura;
      mexer(antigo);
      return lerArquivo(JSON.stringify(antigo)).ok;
    };
    expect(daVersao41(() => {})).toBe(true);
    expect(daVersao41((j) => j.documento.blocos.unshift(blocosNovos[0]))).toBe(false);
    expect(daVersao41((j) => j.documento.blocos.unshift(blocosNovos[2]))).toBe(false);
    expect(daVersao41((j) => j.documento.abertura.blocos.splice(1, 0, { tipo: "paginaEmBranco" }))).toBe(false);
    expect(daVersao41((j) => Object.assign(j.documento.abertura.blocos[0] as object, { pdf }))).toBe(false);
    // Só "false" e "true" valem em "contar" e "mostrarNumero".
    for (const [campo, valor] of [["contar", true], ["mostrarNumero", false]] as const) {
      const torto = JSON.parse(gravado);
      torto.documento.blocos[fimDaAbertura(torto.documento.blocos)][campo] = valor;
      expect(lerArquivo(JSON.stringify(torto)).ok).toBe(false);
    }
  });

  it("um Apud que só conhece a 41 recusa o arquivo da 42, com o aviso de versão mais nova; este abre a 42", () => {
    const novo = JSON.parse(escreverArquivo(t));
    expect(novo.versao).toBe(VERSAO_DO_ARQUIVO);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(false);
  });
});

describe("o trabalho de teste da versão 42 (3n-1b), de onde parte a 3n-2a", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-1b (main em 46bf17a, 08/12/2026), antes de a 3n-2a subir a
  // versão: o trabalho de teste da versão 41 aberto e regravado como a 42, com a epígrafe no texto, a página em
  // branco antes do glossário e a da Abertura, e a folha que separa os apêndices e a dedicatória no meio nos
  // ajustes. O .typ ao lado é o código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-42.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre; a cópia do modelo ganha só as regras das ilustrações por dentro, no valor do Em branco", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(42);
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const novas = Object.entries(regravado.modelo.valores as Record<string, Record<string, unknown>>).flatMap(([el, props]) =>
      Object.keys(props)
        .filter((n) => json.modelo.valores[el]?.[n] === undefined)
        .map((n) => `${el} › ${n}`),
    );
    expect(novas.sort()).toEqual([...DEPOIS_DA_42].sort());
    const v = (el: string, n: string) => [regravado.modelo.valores[el][n].valor, regravado.modelo.valores[el][n].de];
    expect([
      v("ilustracoes", "lugar da identificação"),
      v("ilustracoes", "alinhamento da identificação"),
      v("ilustracoes", "alinhamento da fonte"),
      v("abertura.listas.ilustracoes", "listas"),
    ]).toEqual([
      ["em cima", "Em branco"],
      ["à esquerda", "Em branco"],
      ["à esquerda", "Em branco"],
      ["uma só", "Em branco"],
    ]);
    expect(semA3n1a(regravado, DEPOIS_DA_42).modelo).toEqual(json.modelo);
    expect(regravado.documento.blocos).toEqual(comOJsonNaLista(json, escreverArquivo(t)).documento.blocos);
    expect(regravado.ajustes).toEqual(json.ajustes);
  });

  it("o PDF sai igual ao do Apud da 3n-1b: a epígrafe no texto, as páginas em branco e a folha dos apêndices", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-42.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 42)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("a espécie em texto, a lista de uma espécie e a identificação embaixo “só esta” vão e voltam; num documento da 42, estão estragadas", () => {
    const i = t.documento.blocos.findIndex((b) => b.tipo === "figura");
    const comNovos: Trabalho = comAberturaDoTrabalho(
      {
        ...t,
        documento: {
          ...t.documento,
          blocos: t.documento.blocos.map((b, k) => (k === i && b.tipo === "figura" ? { ...b, especie: "Fotografia", excecoes: { ...b.excecoes, "lugar da identificação": "embaixo" } } : b)),
        },
      },
      adicionarAAbertura(aberturaDoTrabalho(t), "listaDeIlustracoes", undefined, undefined, "Fotografia"),
    );
    const gravado = escreverArquivo(comNovos);
    const lido = lerArquivo(gravado);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento).toEqual(comNovos.documento);
    // Num documento da 42, a espécie em texto e a lista de uma espécie não existiam (uma de cada vez).
    const daVersao42 = (mexer: (j: { documento: { blocos: Record<string, unknown>[]; abertura: { blocos: unknown[] } } }) => void) => {
      const antigo = JSON.parse(gravado);
      const original = deAntesDaR27o5(texto);
      antigo.versao = 42;
      antigo.documento.versao = 42;
      antigo.documento.blocos = original.documento.blocos;
      antigo.documento.abertura = original.documento.abertura;
      mexer(antigo);
      return lerArquivo(JSON.stringify(antigo)).ok;
    };
    expect(daVersao42(() => {})).toBe(true);
    expect(daVersao42((j) => (j.documento.blocos[i - fimDaAbertura(t.documento.blocos)].especie = "Fotografia"))).toBe(false);
    const lugarDaLista = aberturaDoTrabalho(comNovos).blocos.findIndex((b) => b.tipo === "listaDeIlustracoes");
    expect(daVersao42((j) => j.documento.abertura.blocos.splice(lugarDaLista, 0, { tipo: "listaDeIlustracoes", especie: "Fotografia" }))).toBe(false);
    // Duas listas da mesma espécie (sem acento e sem maiúsculas, a mesma) não podem; de espécies diferentes, podem.
    const comOutra = (especie: string) => {
      const j = JSON.parse(gravado);
      const naLista = j.documento.blocos.findIndex((b: { tipo: string }) => b.tipo === "listaDeIlustracoes");
      j.documento.blocos.splice(naLista, 0, { tipo: "listaDeIlustracoes", especie });
      return lerArquivo(JSON.stringify(j)).ok;
    };
    expect(comOutra("fotografia")).toBe(false);
    expect(comOutra("Mapa")).toBe(true);
  });

  it("um Apud que só conhece a 42 recusa o arquivo da 43, com o aviso de versão mais nova; este abre a 43", () => {
    const novo = JSON.parse(escreverArquivo(t));
    expect(novo.versao).toBe(VERSAO_DO_ARQUIVO);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(false);
  });
});

describe("o trabalho de teste da versão 43 (3n-2a), de onde parte a 3n-2b", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-2a (main em 2517dcf, 08/12/2026), antes de a 3n-2b subir a
  // versão: o da 42 com o modelo da ABNT aceito, uma figura como Fotografia com a identificação embaixo (só
  // esta), a lista de fotografias na Abertura e a fonte da tabela à direita nos ajustes. O .typ ao lado é o
  // código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-43.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre; a cópia do modelo ganha só as regras da 3n-2b, no valor do Em branco, e o “travessão” dos separadores vira “meia-risca”", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(43);
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const novas = Object.entries(regravado.modelo.valores as Record<string, Record<string, unknown>>).flatMap(([el, props]) =>
      Object.keys(props)
        .filter((n) => json.modelo.valores[el]?.[n] === undefined)
        .map((n) => `${el} › ${n}`),
    );
    expect(novas.sort()).toEqual([...DEPOIS_DA_43].sort());
    const v = (el: string, n: string) => [regravado.modelo.valores[el][n].valor, regravado.modelo.valores[el][n].de];
    expect([v("depois.apendice", "maiúsculas"), v("abertura.sumario", "destaque, nível 1"), v("abertura.sumario", "entradas"), v("depois.indice", "páginas seguidas")]).toEqual([
      ["no título todo", "Em branco"],
      ["como no título", "Em branco"],
      ["alinhadas pelo número mais longo", "Em branco"],
      ["juntas", "Em branco"],
    ]);
    expect(json.modelo.valores["depois.apendice"].separador.valor).toBe("travessão");
    expect(regravado.modelo.valores["depois.apendice"].separador.valor).toBe("meia-risca");
    expect(semA3n1a(regravado, DEPOIS_DA_43).modelo).toEqual(json.modelo);
    expect(regravado.documento.blocos).toEqual(comOJsonNaLista(json, escreverArquivo(t)).documento.blocos);
    expect(regravado.ajustes).toEqual(json.ajustes);
  });

  it("o PDF sai igual ao do Apud da 3n-2a: o apêndice com a meia-risca, o sumário como antes", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-43.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 43)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("o índice e a marca do termo vão e voltam; num documento da 43, estão estragados (um de cada vez); a marca fora do texto também", () => {
    const i = t.documento.blocos.findIndex((b) => b.tipo === "paragrafo" && b.trechos.length > 0);
    const p = t.documento.blocos[i];
    if (p.tipo !== "paragrafo") throw new Error("sem parágrafo");
    const comNovos: Trabalho = {
      ...t,
      documento: {
        ...t.documento,
        blocos: [
          ...t.documento.blocos.map((b, k) => (k === i ? { ...p, trechos: [{ texto: "Freud", indice: { forma: "Freud, Sigmund", tipo: "nome" as const } }, ...p.trechos] } : b)),
          { tipo: "indice", lista: "todos", remissivas: [{ de: "Psicanálise", para: "Teoria psicanalítica" }, { de: "Freud, Sigmund", para: "Psicanálise", tambem: true }] },
        ],
      },
    };
    const gravado = escreverArquivo(comNovos);
    const lido = lerArquivo(gravado);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento).toEqual(comNovos.documento);
    const daVersao = (versao: number, mexer: (j: { documento: { blocos: Record<string, unknown>[] } }) => void) => {
      const antigo = versao < 49 ? naFormaDeAntes(gravado, versao) : JSON.parse(gravado);
      mexer(antigo);
      return lerArquivo(JSON.stringify(antigo)).ok;
    };
    const semOIndice = (j: { documento: { blocos: Record<string, unknown>[] } }) => (j.documento.blocos = j.documento.blocos.filter((b) => b.tipo !== "indice"));
    // O parágrafo com a marca: o primeiro com texto (na forma de hoje e na de antes da 49).
    const semAMarca = (j: { documento: { blocos: Record<string, unknown>[] } }) => (j.documento.blocos.find((b) => b.tipo === "paragrafo" && (b.trechos as unknown[]).length > 0)!.trechos as unknown[]).shift();
    expect(daVersao(43, (j) => (semOIndice(j), semAMarca(j)))).toBe(true);
    expect(daVersao(43, semAMarca)).toBe(false);
    expect(daVersao(43, semOIndice)).toBe(false);
    // A marca no termo do glossário e nos textos da Abertura estraga o arquivo, também na 44.
    expect(
      daVersao(VERSAO_DO_ARQUIVO, (j) => j.documento.blocos.push({ tipo: "glossario", termos: [{ termo: [{ texto: "Termo", indice: {} }], definicao: [{ texto: "A definição." }] }] })),
    ).toBe(false);
    expect(daVersao(VERSAO_DO_ARQUIVO, (j) => j.documento.blocos.push({ tipo: "indice", lista: "outros" }))).toBe(false);
    expect(daVersao(VERSAO_DO_ARQUIVO, (j) => j.documento.blocos.push({ tipo: "indice", lista: "nomes", remissivas: [{ de: "A" }] }))).toBe(false);
    expect(daVersao(VERSAO_DO_ARQUIVO, (j) => ((j.documento.blocos[i].trechos as Record<string, unknown>[])[0].indice = { tipo: "lugar" }))).toBe(false);
  });
});

describe("o trabalho de teste da versão 44 (3n-2b), de onde parte a 3n-2c", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-2b (main em 4a57f1a, 08/12/2026), antes de a 3n-2c subir a
  // versão: o da 43 com o modelo da ABNT aceito, um termo marcado para o índice (com o subcabeçalho), o
  // bloco do índice com uma remissiva e o recuo do subcabeçalho nos ajustes. O .typ ao lado é o código que
  // aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-44.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre, e a cópia da ABNT fica como está (fora as tabelas de Idiomas da 3n-3a): o espaço da citação longa e das palavras-chave já estava escrito nela", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(44);
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    expect(semOsIdiomas(regravado.modelo)).toEqual(json.modelo);
    expect(regravado.documento.blocos).toEqual(comOJsonNaLista(json, escreverArquivo(t)).documento.blocos);
    expect(regravado.ajustes).toEqual(json.ajustes);
  });

  it("o PDF sai igual ao do Apud da 3n-2b", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-44.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 44)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("o “só este” novo vai e volta: o espaço do parágrafo, o tamanho do título e a sub-lista sob o texto da alínea", () => {
    const blocos = textoDe(t.documento).map((b) =>
      b.tipo === "paragrafo" ? { ...b, excecoes: { ...b.excecoes, "espaço antes": "1 linha", "espaço depois": "6 pt" } }
      : b.tipo === "titulo" ? { ...b, excecoes: { ...b.excecoes, tamanho: "14 pt" } }
      : b.tipo === "lista" ? { ...b, excecoes: { ...b.excecoes, "recuo a mais da sub-lista": "sob o texto da alínea" } }
      : b,
    );
    const comNovos: Trabalho = { ...t, documento: comTexto(t.documento, blocos) };
    const lido = lerArquivo(escreverArquivo(comNovos));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento).toEqual(comNovos.documento);
    // Um valor que não vale estraga o arquivo.
    const estragado = JSON.parse(escreverArquivo(comNovos));
    const i = estragado.documento.blocos.findIndex((b: { tipo: string }) => b.tipo === "lista");
    estragado.documento.blocos[i].excecoes["recuo a mais da sub-lista"] = "sob o título";
    expect(lerArquivo(JSON.stringify(estragado)).ok).toBe(false);
    // Na cópia do modelo (um modelo da pessoa que faz a citação longa seguir o texto), também vai e volta.
    const daPessoa = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da revista", [["citacaoLonga", "tamanho", "como no texto"]])).modelo;
    const comACopia: Trabalho = { ...trabalho, modelo: daPessoa, ajustes: {} };
    const r = lerArquivo(escreverArquivo(comACopia), () => undefined);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.modelo.valores.get("citacaoLonga")?.get("tamanho")?.texto).toBe("como no texto");
  });
});

describe("o trabalho de teste da versão 45 (3n-2c), de onde parte a 3n-3a", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-2c (main em 1233433, 08/12/2026), antes de a 3n-3a subir a
  // versão: o da 44 com o modelo da ABNT de hoje, o espaço antes e depois de um parágrafo (só este), o
  // tamanho de um título (só este), a sub-lista sob o texto da alínea (só esta) e, nos ajustes, o tamanho do
  // nível 1 e o espaço depois do parágrafo. O .typ ao lado é o código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-45.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre; a cópia do modelo ganha só as tabelas de Idiomas, no valor do Em branco, e o resto fica igual", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(45);
    expect(json.documento.dados.idioma).toBe("pt-BR");
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    const novas = Object.entries(regravado.modelo.valores as Record<string, Record<string, unknown>>).flatMap(([el, props]) =>
      Object.keys(props)
        .filter((n) => json.modelo.valores[el]?.[n] === undefined)
        .map((n) => `${el} › ${n}`),
    );
    expect(novas.sort()).toEqual([...new Set([...DA_3N_3A, ...DA_R26B])].sort());
    const v = (el: string, n: string) => [regravado.modelo.valores[el][n].valor, regravado.modelo.valores[el][n].de];
    expect([v("idiomas.ingles", "Referências"), v("idiomas.alemao", "p."), v("idiomas.frances", "data por extenso")]).toEqual([
      ["References", "Em branco"],
      ["S.", "Em branco"],
      ["{dia} {mês} {ano}", "Em branco"],
    ]);
    expect(semOsIdiomas(regravado.modelo)).toEqual(json.modelo);
    expect(regravado.documento).toEqual({ ...comOJsonNaLista(json, escreverArquivo(t)).documento, versao: VERSAO_DO_FORMATO });
    expect(regravado.ajustes).toEqual(json.ajustes);
  });

  it("o PDF sai igual ao do Apud da 3n-2c (em português, nada muda)", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-45.typ"), "utf8"));
  });

  it("aberto de novo, fica como está (a conversão é só até a versão 45)", () => {
    const outra = lerArquivo(escreverArquivo(t));
    expect(outra.ok && outra.trabalho.modelo).toEqual(t.modelo);
  });

  it("em inglês, a cópia convertida traduz como a ABNT do Apud: o mesmo código", () => {
    const emIngles = { ...t.documento, dados: { ...t.documento.dados, idioma: "en" } };
    const daCopia = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes.ABNT ?? {}, "en");
    const doApud = normaDoTrabalho(modeloEmbutido("ABNT"), estilosEmbutidos(), { ...t.ajustes.ABNT, "Texto › hifenização": "não", "Ilustrações › Tabela › tabela curta": "pode se partir" }, "en"); // a hifenização (R23) e a tabela inteira numa página (R27o-7) são só dos trabalhos novos
    const codigo = documentoParaTypstComLista(emIngles, daCopia.modelo, { titulo: t.nome, csl: daCopia.csl });
    expect(codigo).toContain('lang: "en"');
    expect(codigo).toMatch(/REFERENCES/);
    // Só a primeira linha, a do número da revisão, muda: a cópia guarda a revisão de quando o trabalho foi salvo.
    const semARevisao = (c: string) => c.split("\n").slice(1).join("\n");
    expect(semARevisao(codigo)).toBe(semARevisao(documentoParaTypstComLista(emIngles, doApud.modelo, { titulo: t.nome, csl: doApud.csl })));
  });

  it("um Apud que só conhece a 45 recusa o arquivo da 46, com o aviso de versão mais nova; este abre a 46", () => {
    const novo = JSON.parse(escreverArquivo(t));
    expect(novo.versao).toBe(VERSAO_DO_ARQUIVO);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(false);
  });
});

describe("o trabalho de teste da versão 46 (3n-3a), de onde parte a 3n-3b", () => {
  // Gravado pelo escreverArquivo do Apud da 3n-3a (main em 6de3820, 08/12/2026), antes de a 3n-3b subir a
  // versão: o da 45 com o idioma do trabalho em inglês. O .typ ao lado é o código que aquele Apud gerava, com a
  // norma em inglês.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-46.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre como está: a 47 não converte nada (a cópia do modelo, os ajustes e o documento ficam iguais)", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(46);
    expect(json.documento.dados.idioma).toBe("en");
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    expect(semAR26b(regravado.modelo)).toEqual(json.modelo);
    expect(regravado.documento).toEqual({ ...comOJsonNaLista(json, escreverArquivo(t)).documento, versao: VERSAO_DO_FORMATO });
    expect(regravado.ajustes).toEqual(json.ajustes);
  });

  it("o PDF sai igual ao do Apud da 3n-3a (em inglês)", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-46.typ"), "utf8"));
  });

  it("o trecho em outro idioma vai e volta no texto, na nota e nos textos da Abertura; num arquivo da 46 e com um código que o Apud não conhece, estraga o bloco", () => {
    const i = t.documento.blocos.findIndex((b) => b.tipo === "paragrafo" && b.trechos.length > 0);
    const p = t.documento.blocos[i];
    if (p.tipo !== "paragrafo") throw new Error("sem parágrafo");
    const e = aberturaDoTrabalho(t).blocos.findIndex((b) => b.tipo === "epigrafe");
    const epigrafe = aberturaDoTrabalho(t).blocos[e];
    if (epigrafe.tipo !== "epigrafe") throw new Error("sem epígrafe");
    const comOTrecho: Trabalho = comAberturaDoTrabalho({
      ...t,
      documento: {
        ...t.documento,
        blocos: t.documento.blocos.map((b, k) =>
          k === i ? { ...p, trechos: [{ texto: "le soin", idioma: "fr" }, { texto: " e " }, { texto: "a nota", idioma: "pt-BR" }, { nota: { trechos: [{ texto: "care", idioma: "en", marcas: ["italico" as const] }] } }, ...p.trechos] } : b,
        ),
      },
    }, { ...aberturaDoTrabalho(t), blocos: aberturaDoTrabalho(t).blocos.map((b, k) => (k === e ? { ...epigrafe, paragrafos: [[{ texto: "No one escapes the dream of flying.", idioma: "en" }]] } : b)) });
    const gravado = escreverArquivo(comOTrecho);
    const lido = lerArquivo(gravado);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento).toEqual(comOTrecho.documento);
    // O parágrafo e a epígrafe, no JSON: na forma de hoje (tudo na lista) ou na de antes da 49 (a Abertura à parte).
    type Mexer = (o: { paragrafo: Record<string, unknown>; epigrafe: Record<string, unknown> }) => void;
    const mexido = (versao: number, mexer: Mexer = () => {}) => {
      const j = versao < 49 ? naFormaDeAntes(gravado, versao) : JSON.parse(gravado);
      const blocos = j.documento.blocos as Record<string, unknown>[];
      const daAbertura = (versao < 49 ? j.documento.abertura.blocos : blocos) as Record<string, unknown>[];
      const paragrafo = blocos.filter((b) => b.tipo === "paragrafo" && (b.trechos as unknown[]).length > 0)[0];
      mexer({ paragrafo, epigrafe: daAbertura.find((b) => b.tipo === "epigrafe")! });
      return lerArquivo(JSON.stringify(j)).ok;
    };
    expect(mexido(VERSAO_DO_ARQUIVO)).toBe(true);
    expect(mexido(48)).toBe(true);
    expect(mexido(46)).toBe(false);
    // Só a marca da epígrafe da Abertura, num arquivo da 46: estragado também.
    const soNaAbertura: Mexer = ({ paragrafo }) => (paragrafo.trechos = (paragrafo.trechos as Record<string, unknown>[]).slice(4));
    expect(mexido(VERSAO_DO_ARQUIVO, soNaAbertura)).toBe(true);
    expect(mexido(48, soNaAbertura)).toBe(true);
    expect(mexido(46, soNaAbertura)).toBe(false);
    expect(mexido(VERSAO_DO_ARQUIVO, ({ paragrafo }) => ((paragrafo.trechos as Record<string, unknown>[])[0].idioma = "pt-PT"))).toBe(false);
    expect(mexido(VERSAO_DO_ARQUIVO, ({ epigrafe }) => ((epigrafe.paragrafos as Record<string, unknown>[][])[0][0].idioma = 7))).toBe(false);
  });

  it("um Apud que só conhece a 46 recusa o arquivo da 47, com o aviso de versão mais nova; este abre a 47", () => {
    const novo = JSON.parse(escreverArquivo(t));
    expect(novo.versao).toBe(VERSAO_DO_ARQUIVO);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(false);
  });
});

describe("o trabalho de teste da versão 47 (3n-3b), de onde parte a 16d", () => {
  // Gravado pelo escreverArquivo do Apud da 6c (main em 664a986, 09/12/2026), antes de a 16d subir a versão: o
  // da 46 com um trecho em francês no texto, um em inglês na nota e a epígrafe em inglês (os recursos da 47 em
  // uso). O .typ ao lado é o código que aquele Apud gerava.
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-de-teste-versao-47.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;

  it("abre como está: a 48 não converte nada (a cópia do modelo, os ajustes e o documento ficam iguais)", () => {
    const json = deAntesDaR27o5(texto);
    expect(json.versao).toBe(47);
    const regravado = JSON.parse(escreverArquivo(t));
    expect([regravado.versao, regravado.documento.versao]).toEqual([VERSAO_DO_ARQUIVO, VERSAO_DO_FORMATO]);
    expect(semAR26b(regravado.modelo)).toEqual(json.modelo);
    expect(regravado.documento).toEqual({ ...comOJsonNaLista(json, escreverArquivo(t)).documento, versao: VERSAO_DO_FORMATO });
    expect(regravado.ajustes).toEqual(json.ajustes);
    // Os recursos da 47 seguem lá: o trecho em francês continua no texto.
    expect(JSON.stringify(regravado.documento.blocos)).toContain('"idioma":"fr"');
  });

  it("o PDF sai igual ao do Apud da 6c", () => {
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const codigo = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-47.typ"), "utf8"));
  });

  it("a orientação da seção (da 48 à 50) sai na conversão (R3g-4); num arquivo da 47 ou da 51, ela estraga o bloco; sem texto, também", () => {
    const gravado = escreverArquivo(t);
    const mexido = (versao: number, dica: unknown = "Apresente o caso.") => {
      const j = versao < 49 ? naFormaDeAntes(gravado, versao) : { ...JSON.parse(gravado), versao };
      if (versao >= 49) j.documento = { ...comOsResumosDeAntes(j.documento), versao };
      j.documento.blocos.find((x: { tipo: string; repetido?: boolean }) => x.tipo === "titulo" && !x.repetido).dica = dica;
      return lerArquivo(JSON.stringify(j));
    };
    for (const v of [48, 49, 50]) {
      const r = mexido(v);
      if (!r.ok) throw new Error(r.erro);
      expect(textoDe(r.trabalho.documento)).toEqual(textoDe(t.documento));
    }
    expect(mexido(47).ok).toBe(false);
    expect(mexido(VERSAO_DO_ARQUIVO).ok).toBe(false);
    expect(mexido(50, "   ").ok).toBe(false);
    expect(mexido(50, 7).ok).toBe(false);
  });

  it("um Apud que só conhece a 47 recusa o arquivo da 48, com o aviso de versão mais nova; este abre a 48", () => {
    const novo = JSON.parse(escreverArquivo(t));
    expect(novo.versao).toBe(VERSAO_DO_ARQUIVO);
    novo.versao = VERSAO_DO_ARQUIVO + 1;
    expect(lerArquivo(JSON.stringify(novo)).ok).toBe(false);
  });
});

describe("a referência à mão sem o número (14b-1, aMaoSemONumero)", () => {
  const a = (texto: TrechoDaReferencia[], automatica: string) => ({ x: { texto, automatica } });

  it("tira a margem da forma do estilo: “1. ”, “[12] ”, “(3) ”, mantendo as marcas", () => {
    expect(aMaoSemONumero(a([{ texto: "1. Silva JP. " }, { texto: "Obra", italico: true }], "1. Silva JP. Obra."))).toEqual(a([{ texto: "Silva JP. " }, { texto: "Obra", italico: true }], "Silva JP. Obra."));
    expect(aMaoSemONumero(a([{ texto: "[12] " }, { texto: "J. P. Silva", negrito: true }], "[12] J. P. Silva, Obra."))).toEqual(a([{ texto: "J. P. Silva", negrito: true }], "J. P. Silva, Obra."));
    // O número do texto da pessoa pode ser outro (a lista já tinha mudado): sai pela forma.
    expect(aMaoSemONumero(a([{ texto: "(7) Silva. Obra." }], "(3) Silva. Obra."))).toEqual(a([{ texto: "Silva. Obra." }], "Silva. Obra."));
  });

  it("o texto da pessoa sem o número fica como está; sem número no automático, nada muda", () => {
    expect(aMaoSemONumero(a([{ texto: "Silva JP. Obra." }], "1. Silva JP. Obra."))).toEqual(a([{ texto: "Silva JP. Obra." }], "Silva JP. Obra."));
    // Outra forma no começo do texto da pessoa ("2001 uma odisseia", e não "1. "): fica.
    expect(aMaoSemONumero(a([{ texto: "2001 uma odisseia." }], "1. 2001 uma odisseia."))).toEqual(a([{ texto: "2001 uma odisseia." }], "2001 uma odisseia."));
    const semNumero = a([{ texto: "SILVA, J. Obra." }], "SILVA, J. Obra.");
    expect(aMaoSemONumero(semNumero)).toEqual(semNumero);
  });

  it("só nos estilos que numeram na margem: a ABNT numérica e os estilos autor e data ficam como estão", () => {
    const lista: Bloco = { tipo: "referencias", aMao: { lima: { texto: [{ texto: "1 LIMA, A. Texto meu." }], automatica: "1 LIMA, A. Obra." } } };
    const daVersao35 = (modelo: ModeloResolvido) => {
      const json = naFormaDeAntes(escreverArquivo({ ...trabalho, modelo, documento: { ...trabalho.documento, blocos: [lista] } }), 35);
      const r = lerArquivo(JSON.stringify(json));
      if (!r.ok) throw new Error(r.erro);
      return r.trabalho.documento.blocos[0];
    };
    // Na ABNT (o Apud numera; a 14a-1 já guardava sem o número), o texto fica, mesmo começando com número.
    expect(daVersao35(modeloEmbutido("ABNT"))).toEqual(lista);
    // Num estilo importado autor e data (a APA do Zotero), também.
    const comApa = modeloComEstiloDoZotero("abnt.txt", "apa.csl").modelo;
    expect(daVersao35(comApa)).toEqual(lista);
    // No IEEE, sai.
    const comIeee = modeloComEstiloPronto("abnt.txt", "ieee.csl").modelo;
    expect(daVersao35(comIeee)).toEqual({ tipo: "referencias", aMao: { lima: { texto: [{ texto: "LIMA, A. Texto meu." }], automatica: "LIMA, A. Obra." } } });
  });

  it("numeraNaMargem: o Vancouver e o IEEE sim; a ABNT, a APA e um numerado sem margem, não", () => {
    const ler = (arquivo: string) => readFileSync(join(import.meta.dirname, "..", "..", "modelos", "estilos", arquivo), "utf8");
    expect(numeraNaMargem(ler("ieee.csl"))).toBe(true);
    expect(numeraNaMargem(ler("nlm-citation-sequence.csl"))).toBe(true);
    expect(numeraNaMargem(ler("abnt.csl"))).toBe(false);
    expect(numeraNaMargem(ler("apa.csl"))).toBe(false);
    expect(numeraNaMargem(ler("ieee.csl").replace(/second-field-align="flush"/, ""))).toBe(false);
  });
});

describe("a forma do autor “nome do cadastro” (5g-2, versão 34)", () => {
  it("vai e volta no arquivo; uma forma que não existe estraga o texto", () => {
    const comForma = (autor: unknown): Trabalho => ({
      ...trabalho,
      documento: { ...trabalho.documento, blocos: [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "narrativa", obra: { referencia: trabalho.documento.referencias[0].id }, autor } as never }] }] },
    });
    for (const autor of ["nome completo", "nome do cadastro", "só o ano"]) {
      const r = lerArquivo(escreverArquivo(comForma(autor)));
      expect(r.ok && r.trabalho.documento.blocos[0]).toEqual(comForma(autor).documento.blocos[0]);
    }
    expect(lerArquivo(escreverArquivo(comForma("nome inventado"))).ok).toBe(false);
  });
});

describe("arquivos da versão de testes (versões 1 a 4)", () => {
  const MENSAGEM = "este trabalho foi feito na versão de testes do Apud Editor e não abre nesta versão";

  it("são recusados com uma mensagem clara, qualquer que seja a versão", () => {
    for (const versao of [1, 2, 3, 4]) {
      const antigo = JSON.parse(escreverArquivo(trabalho));
      antigo.versao = versao;
      delete antigo.modelo;
      antigo.perfil = { perfil: "ABNT", versao: "2025", revisao: 3 };
      expect(lerArquivo(JSON.stringify(antigo))).toEqual({ ok: false, erro: MENSAGEM });
    }
  });

  it("um trabalho real gravado na versão 3 (o artigo da UNIVALI) é recusado, e o texto do arquivo não é mexido", () => {
    const texto = readFileSync(join(import.meta.dirname, "exemplos", "artigo-versao-3.apud"), "utf8");
    const copia = texto.slice();
    expect(lerArquivo(texto)).toEqual({ ok: false, erro: MENSAGEM });
    expect(texto).toBe(copia);
  });
});

describe("a cópia do modelo no .apud", () => {
  const comMudanca = (mudar: (a: any) => void) => {
    const a = JSON.parse(escreverArquivo(trabalho));
    mudar(a);
    return lerArquivo(JSON.stringify(a));
  };

  it("vai inteira no arquivo, com a origem de cada valor, e volta igual", () => {
    const a = JSON.parse(escreverArquivo(trabalho));
    expect(a.modelo).toMatchObject({ nome: "ABNT", versao: "2025" });
    expect(a.modelo.cadeia.map((c: any) => c.nome)).toEqual(["Em branco", "ABNT"]);
    expect(a.modelo.valores.texto.alinhamento).toMatchObject({ valor: "justificado", de: "ABNT" });
    expect(a.modelo.valores.texto.alinhamento.linha).toBeUndefined();
    const r = lerArquivo(JSON.stringify(a));
    expect(r.ok && r.trabalho.modelo).toEqual(semLugar(modeloEmbutido("ABNT")));
  });

  it("a APA também vai e volta igual", () => {
    const t = { ...trabalho, modelo: modeloEmbutido("APA") };
    const r = lerArquivo(escreverArquivo(t));
    expect(r.ok && r.trabalho.modelo).toEqual(semLugar(t.modelo));
  });

  it("o trabalho usa a cópia que está no arquivo, não o modelo que vem no Apud", () => {
    const r = comMudanca((a) => (a.modelo.valores.texto.alinhamento.valor = "à esquerda"));
    if (!r.ok) throw new Error(r.erro);
    const norma = normaDoTrabalho(r.trabalho.modelo, estilosEmbutidos(), {});
    expect(norma.problemas).toEqual([]);
    expect(norma.modelo.valores.get("texto")?.get("alinhamento")?.texto).toBe("à esquerda");
  });

  it("recusa a cópia estragada, com o motivo", () => {
    expect(comMudanca((a) => delete a.modelo)).toEqual({ ok: false, erro: "falta o modelo do trabalho" });
    expect(comMudanca((a) => (a.modelo.cadeia = []))).toEqual({ ok: false, erro: "a cópia do modelo está estragada (falta de onde ele vem)" });
    const r = comMudanca((a) => (a.modelo.valores.texto.alinhamento.valor = "torto"));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erro).toMatch(/^a cópia do modelo está estragada: /);
    expect(comMudanca((a) => (a.modelo.valores.texto["cor inventada"] = { valor: "azul", origem: "", de: "ABNT" })).ok).toBe(false);
  });
});

describe("referências e citações no .apud", () => {
  const comMudanca = (mudar: (a: any) => void) => {
    const a = JSON.parse(escreverArquivo(trabalho));
    mudar(a);
    return lerArquivo(JSON.stringify(a));
  };

  it("as 27 referências do documento de prova e as citações vão e voltam sem mudar nada", () => {
    expect(trabalho.documento.referencias).toHaveLength(27);
    expect(lerArquivo(escreverArquivo(trabalho))).toEqual({ ok: true, trabalho, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("o arquivo continua legível: a citação aparece como texto no meio do parágrafo", () => {
    expect(escreverArquivo(trabalho)).toContain('"citacao": {\n');
  });

  it("recusa referência estragada, dizendo qual", () => {
    expect(comMudanca((a) => (a.documento.referencias[2].autores = "Costa"))).toEqual({
      ok: false,
      erro: "a referência 3 da lista está estragada",
    });
    expect(comMudanca((a) => (a.documento.referencias[0].tipo = "disco de vinil")).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.referencias[0].data = { ano: "2019" })).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.referencias[0].data = { ano: 2019, mes: 13 })).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.referencias[3].publicacao = { volume: "10" })).ok).toBe(false);
  });

  it("recusa duas referências com o mesmo código, em vez de escolher uma", () => {
    expect(comMudanca((a) => (a.documento.referencias[1].id = a.documento.referencias[0].id))).toEqual({
      ok: false,
      erro: "a referência 2 usa o mesmo código de outra (silva2019)",
    });
  });

  it("recusa citação estragada, dizendo o bloco", () => {
    expect(comMudanca((a) => (a.documento.blocos[5].trechos[2].citacao.obras = []))).toEqual({
      ok: false,
      erro: "o bloco 6 do texto está estragado",
    });
    expect(comMudanca((a) => (a.documento.blocos[5].trechos[2].citacao.tipo = "nota")).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.blocos[5].trechos[2].citacao.obras[0].localizador = { tipo: "pagina" })).ok).toBe(false);
  });

  it("aceita citação de uma referência que não existe mais (o Apud avisa no texto, sem estragar o arquivo)", () => {
    const r = comMudanca((a) => (a.documento.blocos[5].trechos[0].citacao.obra.referencia = "apagada"));
    expect(r.ok).toBe(true);
  });

  it("mantém campos que este Apud ainda não conhece, para nunca perder dado", () => {
    const r = comMudanca((a) => (a.documento.referencias[0].isbn = "978-85-326-0000-0"));
    expect(r.ok && (r.trabalho.documento.referencias[0] as unknown as Record<string, unknown>).isbn).toBe("978-85-326-0000-0");
  });

  it("recusa escolhas do trabalho estragadas e arquivo sem lista de referências", () => {
    expect(comMudanca((a) => (a.ajustes = { ABNT: { "referências, prenomes": 3 } }))).toEqual({
      ok: false,
      erro: "as escolhas do trabalho estão estragadas",
    });
    expect(comMudanca((a) => delete a.ajustes).ok).toBe(false);
    expect(comMudanca((a) => delete a.documento.referencias)).toEqual({
      ok: false,
      erro: "falta a lista de referências do trabalho",
    });
  });
});

// ---------------------------------------------------------------------------

function falso() {
  const gravados: string[] = [];
  let falhar = 0;
  const arm: Armazenamento = {
    pasta: async () => "",
    listar: async () => [],
    ler: async () => "",
    criar: async () => "",
    salvar: vi.fn(async (_a: string, c: string) => {
      await new Promise((r) => setTimeout(r, 10)); // a gravação leva um tempo
      if (falhar > 0) {
        falhar--;
        throw new Error("o disco está cheio");
      }
      gravados.push(c);
    }),
    renomear: vi.fn(async (_a: string, nome: string) => `${nome}.apud`),
    apagar: async () => {},
    guardarCopia: async (a: string) => a,
    pastas: async () => [],
    criarPasta: async (nome: string) => nome,
    renomearPasta: async (_p: string, nome: string) => nome,
    apagarPasta: async () => {},
    mover: async (a: string) => a,
    mostrarPasta: async () => {},
    fontesDoComputador: async () => [],
    exportarPdf: async () => null,
    exportarDocx: async () => null,
    exportarMarkdown: async () => null,
    abrirExportado: async () => {},
    mostrarArquivo: async () => {},
  };
  return { arm, gravados, falharProximas: (n: number) => (falhar = n) };
}

describe("salvamento automático", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("espera a pausa na digitação e grava só o texto mais recente", async () => {
    const { arm, gravados } = falso();
    let texto = "a";
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => texto, espera: 800 });
    for (const t of ["ab", "abc", "abcd"]) {
      texto = t;
      s.houveMudanca();
      await vi.advanceTimersByTimeAsync(300);
    }
    expect(gravados).toEqual([]);
    await vi.advanceTimersByTimeAsync(900);
    expect(gravados).toEqual(["abcd"]);
    expect(s.situacao.tipo).toBe("salvo");
  });

  it("salvarAgora grava na hora, e sem mudanças não grava de novo", async () => {
    const { arm, gravados } = falso();
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => "t" });
    s.houveMudanca();
    const p = s.salvarAgora();
    await vi.advanceTimersByTimeAsync(20);
    await p;
    expect(gravados).toEqual(["t"]);
    await s.salvarAgora();
    expect(gravados).toEqual(["t"]);
  });

  it("uma mudança durante a gravação gera outra gravação", async () => {
    const { arm, gravados } = falso();
    let texto = "um";
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => texto, espera: 100 });
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(105); // começou a gravar "um"
    texto = "dois";
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(300);
    expect(gravados).toEqual(["um", "dois"]);
    expect(s.situacao.tipo).toBe("salvo");
  });

  it("se a gravação falhar, avisa, não descarta e tenta de novo", async () => {
    const { arm, gravados, falharProximas } = falso();
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => "t", espera: 100, esperaAposErro: 1000 });
    falharProximas(1);
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(150);
    expect(s.situacao).toEqual({ tipo: "erro", mensagem: "o disco está cheio", falhasSeguidas: 1 });
    expect(s.temMudancasNaoSalvas).toBe(true);
    await vi.advanceTimersByTimeAsync(1100);
    expect(gravados).toEqual(["t"]);
    expect(s.situacao.tipo).toBe("salvo");
  });

  it("conta as falhas seguidas (R8b, linha 49): a terceira tentativa que falha diz 3, e salvar zera a conta", async () => {
    const { arm, falharProximas } = falso();
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => "t", espera: 100, esperaAposErro: 1000 });
    falharProximas(3);
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(150);
    expect(s.situacao).toMatchObject({ tipo: "erro", falhasSeguidas: 1 });
    // Uma tecla durante o erro não zera a conta: a situação continua sendo o erro.
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(150);
    expect(s.situacao).toMatchObject({ tipo: "erro", falhasSeguidas: 2 });
    await vi.advanceTimersByTimeAsync(1100);
    expect(s.situacao).toMatchObject({ tipo: "erro", falhasSeguidas: 3 });
    await vi.advanceTimersByTimeAsync(1100);
    expect(s.situacao.tipo).toBe("salvo");
    falharProximas(1);
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(150);
    expect(s.situacao).toMatchObject({ tipo: "erro", falhasSeguidas: 1 });
  });

  it("montar() dá o texto completo do arquivo, como seria gravado (a cópia do \"Salvar uma cópia em…\")", () => {
    const { arm } = falso();
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => "o texto todo" });
    expect(s.montar()).toBe("o texto todo");
  });

  it("salvarAgora avisa quando a gravação falha (para não fechar o programa perdendo texto)", async () => {
    const { arm, falharProximas } = falso();
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => "t" });
    falharProximas(1);
    s.houveMudanca();
    const p = s.salvarAgora();
    const resultado = expect(p).rejects.toThrow("o disco está cheio");
    await vi.advanceTimersByTimeAsync(20);
    await resultado;
  });

  it("confere antes de gravar: um texto que não abriria não vai por cima do arquivo (R0c-1, A-M3)", async () => {
    const { arm, gravados } = falso();
    let texto = "estragado";
    const conteudo = () => {
      if (texto === "estragado") throw new TextoQueNaoAbre("o texto não abriria de novo (o bloco 1 do texto está estragado)");
      return texto;
    };
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo, espera: 100, esperaAposErro: 1000 });
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(150);
    expect(arm.salvar).not.toHaveBeenCalled();
    expect(s.situacao).toMatchObject({ tipo: "erro", naoAbriria: true });
    expect(s.situacao.tipo === "erro" && s.situacao.mensagem).toContain("o bloco 1 do texto está estragado");
    expect(s.temMudancasNaoSalvas).toBe(true);
    // Ao fechar ou voltar ao Painel, salvarAgora avisa.
    await expect(s.salvarAgora()).rejects.toThrow("o bloco 1 do texto está estragado");
    // A pessoa desfaz o que estragou: a gravação seguinte vai.
    texto = "bom";
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(150);
    expect(gravados).toEqual(["bom"]);
    expect(s.situacao.tipo).toBe("salvo");
  });

  it("uma tecla digitada durante a última gravação (ao voltar ao Painel) também é gravada (R0c-1, B-S5)", async () => {
    const { arm, gravados } = falso();
    let texto = "um";
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => texto });
    s.houveMudanca();
    const p = s.salvarAgora();
    await vi.advanceTimersByTimeAsync(5); // a gravação de "um" começou e ainda não terminou
    texto = "uma";
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(30);
    await p;
    // A tela fecha logo depois: o relógio para, e nada pode ter ficado para ele.
    s.encerrar();
    expect(gravados).toEqual(["um", "uma"]);
    expect(s.temMudancasNaoSalvas).toBe(false);
  });

  it("escrever conferido: o texto só sai se abre de novo (R0c-1, A-M3)", () => {
    expect(escreverConferido(trabalho)).toBe(escreverArquivo(trabalho));
    // A citação que A-D1 achou: colada de outro jeito, ela fazia o trabalho parar de abrir.
    const estragado = { ...trabalho, documento: { ...trabalho.documento, blocos: [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [] } }] }] } } as unknown as Trabalho;
    expect(() => escreverConferido(estragado)).toThrow(TextoQueNaoAbre);
    expect(() => escreverConferido(estragado)).toThrow("o texto não abriria de novo (o bloco 1 do texto está estragado)");
  });

  it("escrever conferido: a imagem já lida de volta não é relida, mas o texto gravado a leva inteira", () => {
    const imagem = { id: "img-1", formato: "png" as const, dados: PNG };
    const comImagem = { ...trabalho, documento: { ...trabalho.documento, imagens: [imagem] } };
    const conferidas = new WeakSet<Imagem>();
    expect(escreverConferido(comImagem, conferidas)).toBe(escreverArquivo(comImagem));
    expect(conferidas.has(imagem)).toBe(true);
    // Uma imagem que não abriria é pega na primeira vez; já lida, o texto dela não é relido.
    const estragada = { id: "img-2", formato: "png" as const, dados: "não é base64" };
    const comEstragada = { ...trabalho, documento: { ...trabalho.documento, imagens: [imagem, estragada] } };
    expect(() => escreverConferido(comEstragada, conferidas)).toThrow("o texto não abriria de novo");
    expect(conferidas.has(estragada)).toBe(false);
    expect(escreverConferido(comImagem, conferidas)).toContain(PNG);
  });

  it("renomear grava antes e passa a salvar no arquivo novo", async () => {
    const { arm } = falso();
    const s = new SalvamentoAutomatico({ armazenamento: arm, arquivo: "x.apud", conteudo: () => "t" });
    s.houveMudanca();
    const p = s.renomear("Novo");
    await vi.advanceTimersByTimeAsync(20);
    expect(await p).toBe("Novo.apud");
    expect(arm.salvar).toHaveBeenCalledWith("x.apud", "t");
    s.houveMudanca();
    const q = s.salvarAgora();
    await vi.advanceTimersByTimeAsync(20);
    await q;
    expect(arm.salvar).toHaveBeenLastCalledWith("Novo.apud", "t");
  });
});

// ---------------------------------------------------------------------------
// Um trabalho com tudo: blocos, dados do trabalho, abertura e imagens

/** Uma imagem PNG de 2 × 1 pixels (vermelho e azul), em base64. */
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DAwPAfAAcAAf9+CLHQAAAAAElFTkSuQmCC";

const completo: Trabalho = comAberturaDoTrabalho<Trabalho>(
  {
    ...trabalho,
    nome: "Relato completo",
    documento: {
      ...trabalho.documento,
      dados: {
        tipo: "estagio",
        idioma: "pt-BR",
        titulo: "Relato de experiência",
        subtitulo: "o estágio em saúde mental",
        autores: ["Francisco Diniz", "Ana Lima"],
        ano: 2026,
        curso: "Psicologia",
        instituicao: "Universidade do Vale do Itajaí",
        orientador: "Profa. Dra. Maria Souza",
        cidade: "Itajaí",
        disciplina: "Estágio Básico II",
        dataDeEntrega: { ano: 2026, mes: 12, dia: 5 },
        natureza: "Relatório apresentado à disciplina de Estágio Básico II.",
      },
      blocos: [
        ...trabalho.documento.blocos.slice(0, -1),
        {
          tipo: "paragrafo",
          trechos: [{ texto: "Texto com nota" }, { nota: { trechos: [{ texto: "A nota." }] } }, { texto: "." }],
        },
        {
          tipo: "citacaoLonga",
          excecoes: { tamanho: "11 pt", "espaço antes": "nenhuma", "espaço depois": "nenhuma" },
          paragrafos: [[{ texto: "Uma citação longa " }, { citacao: { tipo: "parenteses", direta: true, obras: [{ referencia: "silva2019", localizador: { tipo: "pagina", valor: "15" } }] } }]],
        },
        {
          tipo: "figura",
          imagem: "png-1",
          especie: "grafico",
          largura: 70,
          titulo: [{ texto: "Atendimentos" }],
          fonte: [{ citacao: { tipo: "narrativa", obra: { referencia: "lima2018" } } }],
          nota: [{ texto: "Legenda." }],
        },
        { tipo: "figura", imagem: "png-1", titulo: [{ texto: "De novo" }], fonte: [], fontePropria: true },
        {
          tipo: "tabela",
          titulo: [{ texto: "Usuários" }],
          cabecalho: 1,
          linhas: [
            [[{ texto: "Grupo" }], [{ texto: "Total" }]],
            [[{ texto: "Adultos" }], [{ texto: "12" }]],
          ],
          fonte: [{ texto: "Dados do serviço" }],
        },
        { tipo: "referencias" },
      ],
      imagens: [{ id: "png-1", formato: "png", dados: PNG, largura: 2, altura: 1, nome: "grafico.png" }],
    },
  },
  {
    blocos: [
      { tipo: "capa" },
      { tipo: "folhaDeRosto" },
      { tipo: "dedicatoria", paragrafos: [[{ texto: "À minha família." }]] },
      { tipo: "epigrafe", paragrafos: [[{ texto: "Viver é muito perigoso." }]], autoria: "Guimarães Rosa" },
      { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: "Este relato descreve " }, { texto: "o estágio", marcas: ["italico"] }]], palavrasChave: ["estágio", "saúde mental"] },
      { tipo: "resumo", idioma: "en", titulo: "Experience report", paragrafos: [[{ texto: "This report describes the internship." }]], palavrasChave: ["internship"] },
      { tipo: "sumario" },
    ],
    guardados: [{ tipo: "agradecimentos", paragrafos: [[{ texto: "À supervisora " }, { texto: "Maria", marcas: ["negrito"] }], [{ texto: "Aos colegas." }]] }],
    semIdentificacao: false,
  },
);

describe("um trabalho com tudo", () => {
  const comMudanca = (mudar: (a: any) => void) => {
    const a = JSON.parse(escreverArquivo(completo));
    mudar(a);
    return lerArquivo(JSON.stringify(a));
  };
  /** O mesmo, num arquivo de uma versão de antes da 49 (a Abertura à parte da lista). */
  const comMudancaNaVersao = (versao: number, mudar: (a: any) => void) => {
    const a = naFormaDeAntes(escreverArquivo(completo), versao);
    mudar(a);
    return lerArquivo(JSON.stringify(a));
  };

  it("escreve e lê de volta sem mudar nada", () => {
    const texto = escreverArquivo(completo);
    expect(JSON.parse(texto).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(lerArquivo(texto)).toEqual({ ok: true, trabalho: completo, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("o texto tirado da abertura fica guardado no arquivo", () => {
    const r = lerArquivo(escreverArquivo(completo));
    expect(r.ok && aberturaDoTrabalho(r.trabalho).guardados).toEqual(aberturaDoTrabalho(completo).guardados);
  });

  it("os arquivos .apud dos artigos de teste abrem inteiros", () => {
    for (const pasta of ["univali-abnt", "revista-apa"]) {
      const dir = join(import.meta.dirname, "..", "..", "testes", "artigos", pasta);
      const arquivo = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8")).arquivo as string;
      const texto = readFileSync(join(dir, arquivo), "utf8");
      const r = lerArquivo(texto);
      if (!r.ok) throw new Error(`${pasta}: ${r.erro}`);
      expect(r.trabalho.documento.blocos).toEqual(JSON.parse(texto).documento.blocos);
      expect(r.trabalho.documento.referencias).toEqual(JSON.parse(texto).documento.referencias);
      expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    }
  });

  it("recusa tabela que não é uma grade retangular, ou com cabeçalho maior que a tabela", () => {
    const tabela = (a: any) => a.documento.blocos.find((b: any) => b.tipo === "tabela");
    expect(comMudanca((a) => tabela(a).linhas[1].push([]))).toEqual({ ok: false, erro: "o bloco 11 do texto está estragado" });
    expect(comMudanca((a) => (tabela(a).linhas = [])).ok).toBe(false);
    expect(comMudanca((a) => (tabela(a).linhas[0] = [])).ok).toBe(false);
    expect(comMudanca((a) => (tabela(a).cabecalho = 3)).ok).toBe(false);
    expect(comMudanca((a) => (tabela(a).cabecalho = -1)).ok).toBe(false);
    expect(comMudanca((a) => (tabela(a).cabecalho = 2)).ok).toBe(true);
  });

  it("recusa figura estragada, mas aceita figura cuja imagem sumiu (o Apud avisa na figura)", () => {
    const figura = (a: any) => a.documento.blocos.find((b: any) => b.tipo === "figura");
    expect(comMudanca((a) => (figura(a).imagem = "")).ok).toBe(false);
    // Desde a versão 43 (3n-2a), a espécie é o nome que o modelo lista: qualquer texto, menos "Figura" (a de sempre),
    // vazio, com espaço nas pontas ou longo demais.
    expect(comMudanca((a) => (figura(a).especie = "Mapa")).ok).toBe(true);
    for (const torta of ["figura", "", " Mapa", "x".repeat(61), 3]) expect(comMudanca((a) => (figura(a).especie = torta)).ok).toBe(false);
    // Até a 42, só "grafico" e "quadro".
    expect(comMudancaNaVersao(42, (a) => (figura(a).especie = "grafico")).ok).toBe(true);
    expect(comMudancaNaVersao(42, (a) => (figura(a).especie = "Mapa")).ok).toBe(false);
    expect(comMudanca((a) => (figura(a).largura = 5)).ok).toBe(false);
    expect(comMudanca((a) => (figura(a).titulo = "solto")).ok).toBe(false);
    expect(comMudanca((a) => delete figura(a).fonte).ok).toBe(false);
    expect(comMudanca((a) => (figura(a).imagem = "outra")).ok).toBe(true);
  });

  it("recusa imagem estragada ou repetida, dizendo qual", () => {
    expect(comMudanca((a) => (a.documento.imagens[0].dados = "não é base64!"))).toEqual({ ok: false, erro: "a imagem 1 está estragada" });
    expect(comMudanca((a) => (a.documento.imagens[0].dados = PNG.slice(0, -1))).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.imagens[0].formato = "bmp")).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.imagens[0].largura = 0)).ok).toBe(false);
    expect(comMudanca((a) => a.documento.imagens.push({ ...a.documento.imagens[0] }))).toEqual({
      ok: false,
      erro: "a imagem 2 usa o mesmo código de outra (png-1)",
    });
    expect(comMudanca((a) => delete a.documento.imagens)).toEqual({ ok: false, erro: "falta a lista de imagens do trabalho" });
  });

  it("recusa dados e abertura estragados, com o motivo", () => {
    const dadosRuins = { ok: false, erro: "os dados do trabalho (título, autores, curso...) estão estragados" };
    expect(comMudanca((a) => (a.documento.dados.tipo = "romance"))).toEqual(dadosRuins);
    expect(comMudanca((a) => (a.documento.dados.autores = "Francisco"))).toEqual(dadosRuins);
    expect(comMudanca((a) => (a.documento.dados.ano = "2026"))).toEqual(dadosRuins);
    expect(comMudanca((a) => (a.documento.dados.dataDeEntrega = { ano: 2026, mes: 13 }))).toEqual(dadosRuins);
    expect(comMudanca((a) => delete a.documento.dados)).toEqual(dadosRuins);
    // Desde a 49, a Abertura está na lista: o número conta as quebras (capa, quebra, folha de rosto, quebra, dedicatória...).
    const bloco = (a: any, tipo: string, n = 0) => a.documento.blocos.filter((b: any) => b.tipo === tipo)[n];
    expect(comMudanca((a) => (a.documento.semIdentificacao = "sim")).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.semIdentificacao = false)).ok).toBe(false);
    expect(comMudanca((a) => (a.documento.guardados = "nada")).ok).toBe(false);
    expect(comMudanca((a) => delete bloco(a, "epigrafe").autoria)).toEqual({ ok: false, erro: "o bloco 7 da Abertura está estragado" });
    expect(comMudanca((a) => (bloco(a, "dedicatoria").paragrafos = [[{ citacao: { tipo: "sem-referencia", texto: "x" } }]]))).toEqual({ ok: false, erro: "o bloco 5 da Abertura está estragado" });
    expect(comMudanca((a) => (bloco(a, "resumo", 1).palavrasChave = "a; b"))).toEqual({ ok: false, erro: "o bloco 11 da Abertura está estragado" });
    expect(comMudanca((a) => (bloco(a, "resumo").idioma = ""))).toEqual({ ok: false, erro: "o bloco 9 da Abertura está estragado" });
    // Até a 48, à parte, numa caixa só.
    const aberturaRuim = { ok: false, erro: "os elementos antes do texto (capa, resumos...) estão estragados" };
    const deAntes = (a: any, tipo: string, n = 0) => a.documento.abertura.blocos.filter((b: any) => b.tipo === tipo)[n];
    expect(comMudancaNaVersao(48, (a) => (a.documento.abertura.semIdentificacao = "sim"))).toEqual(aberturaRuim);
    expect(comMudancaNaVersao(48, (a) => delete a.documento.abertura.guardados)).toEqual(aberturaRuim);
    expect(comMudancaNaVersao(48, (a) => delete deAntes(a, "epigrafe").autoria)).toEqual({ ok: false, erro: "o bloco 4 da abertura está estragado" });
    expect(comMudancaNaVersao(48, (a) => (deAntes(a, "resumo", 1).palavrasChave = "a; b"))).toEqual({ ok: false, erro: "o bloco 6 da abertura está estragado" });
  });

  it("nota de rodapé: desde a versão 37 (14c), aceita citação e referência cruzada; nota dentro da nota estraga o bloco", () => {
    const comNota = (a: any) => a.documento.blocos.find((b: any) => b.trechos?.some((t: any) => t.nota)).trechos[1];
    const citacao = { tipo: "parenteses", obras: [{ referencia: "silva2019" }] };
    const r = comMudanca((a) => comNota(a).nota.trechos.push({ citacao }, { referenciaCruzada: { alvo: "tab1" } }));
    expect(r.ok).toBe(true);
    const nota = r.ok ? r.trabalho.documento.blocos.flatMap((b) => ("trechos" in b && Array.isArray(b.trechos) ? b.trechos : [])).find((t) => "nota" in t) : undefined;
    expect(nota && "nota" in nota && nota.nota.trechos.slice(-2)).toEqual([{ citacao }, { referenciaCruzada: { alvo: "tab1" } }]);
    expect(comMudanca((a) => comNota(a).nota.trechos.push({ citacao: { tipo: "parenteses" } })).ok).toBe(false);
    expect(comMudanca((a) => comNota(a).nota.trechos.push({ referenciaCruzada: { alvo: "com espaço" } })).ok).toBe(false);
    expect(comMudanca((a) => comNota(a).nota.trechos.push({ nota: { trechos: [] } })).ok).toBe(false);
    expect(comMudanca((a) => (comNota(a).nota = "texto")).ok).toBe(false);
  });

  it("nota de rodapé até a versão 36: só texto; uma citação ou referência cruzada nela estraga o bloco", () => {
    const comNota = (a: any) => a.documento.blocos.find((b: any) => b.trechos?.some((t: any) => t.nota)).trechos[1];
    const naVersao36 = (mudar: (a: any) => void) => comMudancaNaVersao(36, mudar);
    expect(naVersao36(() => {}).ok).toBe(true);
    expect(naVersao36((a) => comNota(a).nota.trechos.push({ citacao: { tipo: "sem-referencia", texto: "x" } })).ok).toBe(false);
    expect(naVersao36((a) => comNota(a).nota.trechos.push({ referenciaCruzada: { alvo: "tab1" } })).ok).toBe(false);
  });

  it("mantém campos dos dados e das imagens que este Apud ainda não conhece", () => {
    const r = comMudanca((a) => {
      a.documento.dados.coorientador = "Prof. João";
      a.documento.imagens[0].descricao = "gráfico de barras";
    });
    expect(r.ok && (r.trabalho.documento.dados as unknown as Record<string, unknown>).coorientador).toBe("Prof. João");
    expect(r.ok && (r.trabalho.documento.imagens[0] as unknown as Record<string, unknown>).descricao).toBe("gráfico de barras");
  });
});

describe("nome sugerido para o PDF", () => {
  it("sai sem os caracteres que a janela Salvar como do Windows não aceita (o “?” virava filtro de busca)", () => {
    expect(nomeDoPdf("Onde fica o sujeito?")).toBe("Onde fica o sujeito.pdf");
    expect(nomeDoPdf('Saúde: "mental" / 2026*')).toBe("Saúde mental 2026.pdf");
    expect(nomeDoPdf("Relato de estágio")).toBe("Relato de estágio.pdf");
    expect(nomeDoPdf("???")).toBe("Trabalho sem título.pdf");
    expect(nomeDoDocx('Saúde: "mental" / 2026*')).toBe("Saúde mental 2026.docx");
    expect(nomeDoDocx("???")).toBe("Trabalho sem título.docx");
  });
});

describe("os exemplos da versão 48 (R3g-1): a Abertura à parte vira a lista do trabalho, e nada muda no PDF, no Word e no Markdown", () => {
  // Gravados pelo Apud de antes da R3g-1 (main em 84c2622, 15/12/2026), com o que a Abertura tinha de
  // mais difícil em uso: o segundo resumo e a lista de símbolos sem página nova (só este), a folha de
  // rosto arrumada pela pessoa (o título no topo, um texto a mais no pé), um resumo guardado e o título
  // repetido com "só este". O artigo em APA: a página de título arrumada e os dois resumos na mesma
  // página. Ao lado, o código Typst, o Word (o XML, como o npm run word) e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["trabalho-de-teste-versao-48", "artigo-apa-versao-48"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF)`, () => {
      expect(JSON.parse(texto).versao).toBe(48);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
    });

    it(`${nome}: o mesmo Word`, async () => {
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
    }, 60_000);

    it(`${nome}: o mesmo Markdown`, () => {
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    });

    it(`${nome}: as telas de hoje mostram a mesma Abertura, e o arquivo regravado abre igual`, () => {
      const antes = comOsResumosDeHoje(JSON.parse(texto).documento);
      expect(JSON.parse(JSON.stringify(aberturaDoTrabalho(t)))).toEqual(antes.abertura);
      // R14h: onde o título repetido saía, ele é o primeiro bloco do texto; o resto não muda.
      const doComeco = tituloDoComecoDe(t.documento);
      expect(textoDe(t.documento)).toEqual(doComeco ? [doComeco, ...antes.blocos] : antes.blocos);
      expect(lerArquivo(escreverArquivo(t))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });
  }

  it("na lista, a quebra fica onde a página nova estava: sem ela antes do segundo resumo e da lista de símbolos", () => {
    const r = lerArquivo(readFileSync(join(pasta, "trabalho-de-teste-versao-48.apud"), "utf8"));
    if (!r.ok) throw new Error(r.erro);
    const lista = r.trabalho.documento.blocos.slice(0, fimDaAbertura(r.trabalho.documento.blocos));
    const antesDe = (tipo: string, n = 0) => lista[lista.map((b, i) => (b.tipo === tipo ? i : -1)).filter((i) => i >= 0)[n] - 1]?.tipo;
    expect(antesDe("resumo", 0)).toBe("quebra");
    expect(antesDe("resumo", 1)).toBe("resumo");
    expect(antesDe("listaDeSimbolos")).toBe("listaDeSiglas");
    expect(antesDe("sumario")).toBe("quebra");
    // A marca do fim fecha a Abertura; o título repetido, ligado com o "só este", é o primeiro bloco do texto (R14h).
    expect(lista[lista.length - 1]).toEqual(FIM_DA_ABERTURA);
    expect(textoDe(r.trabalho.documento)[0]).toBe(tituloDoComecoDe(r.trabalho.documento));
    // A página nova das peças saiu delas: é a quebra.
    expect(lista.some((b) => "excecoes" in b && b.excecoes && "página nova" in b.excecoes)).toBe(false);
  });
});

describe("o arquivo desde a 49 (R3g-1): a Abertura na lista do trabalho", () => {
  const capa = { tipo: "capa" };
  const resumo = (idioma: string) => ({ tipo: "resumo", idioma, paragrafos: [[{ texto: "Resumo." }]], palavrasChave: [] });
  const textoDoTrabalho = trabalho.documento.blocos;
  /** O arquivo do trabalho de teste com esta Abertura (e o que mais mudar) no começo da lista. */
  const comALista = (abertura: unknown[], mudar?: (a: any) => void) => {
    const a = JSON.parse(escreverArquivo(trabalho));
    a.documento.blocos = [...abertura, ...a.documento.blocos];
    mudar?.(a);
    return lerArquivo(JSON.stringify(a));
  };
  const lista = (r: ReturnType<typeof lerArquivo>) => (r.ok ? r.trabalho.documento.blocos.slice(0, fimDaAbertura(r.trabalho.documento.blocos)) : r.erro);

  it("as peças, as quebras e o fim da Abertura vão e voltam; a errata com as linhas da tabela dela também", () => {
    const errata = { tipo: "errata", referencia: [{ texto: "SOUZA, Ana." }], linhas: [{ folha: "16", linha: "10", ondeSeLe: [{ texto: "acolhimeto" }], leiaSe: [{ texto: "acolhimento" }] }] };
    const abertura = [capa, { tipo: "quebra" }, errata, { tipo: "quebra" }, resumo("pt-BR"), resumo("en"), { tipo: "quebra" }, { tipo: "sumario" }, { ...FIM_DA_ABERTURA }];
    const r = comALista(abertura);
    expect(lista(r)).toEqual(abertura);
    expect(r.ok && textoDe(r.trabalho.documento)).toEqual(textoDoTrabalho);
    if (!r.ok) throw new Error(r.erro);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
  });

  it("as quebras soltas não querem dizer nada: a do começo, a repetida e a de antes do fim saem", () => {
    const r = comALista([{ tipo: "quebra" }, capa, { tipo: "quebra" }, { tipo: "quebra" }, resumo("pt-BR"), { tipo: "quebra" }, { ...FIM_DA_ABERTURA }]);
    expect(lista(r)).toEqual([capa, { tipo: "quebra" }, resumo("pt-BR"), { ...FIM_DA_ABERTURA }]);
  });

  it("sem a marca do fim, ela entra depois das peças; sem nenhuma peça, a lista é só o texto", () => {
    expect(lista(comALista([capa, { tipo: "quebra" }, resumo("pt-BR")]))).toEqual([capa, { tipo: "quebra" }, resumo("pt-BR"), { ...FIM_DA_ABERTURA }]);
    const soTexto = comALista([]);
    expect(soTexto.ok && soTexto.trabalho.documento.blocos).toEqual(textoDoTrabalho);
    // A marca do fim sozinha (um trabalho sem Abertura) fica.
    expect(lista(comALista([{ ...FIM_DA_ABERTURA }]))).toEqual([FIM_DA_ABERTURA]);
  });

  it("a página guarda as linhas, cada uma na sua faixa; sem linhas, valem as do modelo", () => {
    const folha = { tipo: "folhaDeRosto", linhas: [{ tipo: "dado", campo: "autores", faixa: "topo" }, { tipo: "texto", texto: "Volume único", faixa: "pe" }, { tipo: "dado", campo: "ano" }] };
    expect(lista(comALista([folha]))).toEqual([folha, { ...FIM_DA_ABERTURA }]);
    expect(comALista([{ ...folha, linhas: [{ tipo: "dado", campo: "ano", faixa: "rodape" }] }]).ok).toBe(false);
    expect(comALista([{ ...folha, linhas: [{ tipo: "dado", campo: "telefone" }] }]).ok).toBe(false);
    // As faixas de antes da 49 não valem mais: a página tem linhas.
    expect(comALista([{ tipo: "capa", faixas: { topo: [], meio: [], pe: [] } }]).ok).toBe(false);
  });

  it("a página nova não é mais uma exceção das peças (é a quebra na lista): a peça com ela estraga o arquivo", () => {
    expect(comALista([capa, { tipo: "quebra" }, { ...resumo("pt-BR"), excecoes: { "página nova": "não" } }])).toEqual({
      ok: false,
      erro: "o bloco 3 da Abertura está estragado: a página nova de uma peça da Abertura é a quebra de página na lista",
    });
  });

  it("os textos guardados e a versão sem identificação ficam no documento, ao lado da lista", () => {
    const guardado = { tipo: "agradecimentos", paragrafos: [[{ texto: "Aos colegas." }]] };
    const r = comALista([capa], (a) => ((a.documento.guardados = [guardado]), (a.documento.semIdentificacao = true)));
    if (!r.ok) throw new Error(r.erro);
    expect([r.trabalho.documento.guardados, r.trabalho.documento.semIdentificacao]).toEqual([[guardado], true]);
    expect(aberturaDoTrabalho(r.trabalho)).toMatchObject({ guardados: [guardado], semIdentificacao: true });
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
    // A Abertura à parte, num arquivo da 49, estraga o arquivo.
    expect(comALista([capa], (a) => (a.documento.abertura = { blocos: [], guardados: [], semIdentificacao: false })).ok).toBe(false);
    expect(comALista([capa], (a) => (a.documento.semIdentificacao = false)).ok).toBe(false);
  });

  it("uma peça repetida (a mesma capa duas vezes) estraga o arquivo; fora da ordem da norma, não (sai onde está)", () => {
    expect(comALista([capa, { tipo: "quebra" }, capa])).toEqual({ ok: false, erro: "a abertura tem capa duas vezes" });
    expect(lista(comALista([{ tipo: "sumario" }, { tipo: "quebra" }, capa]))).toEqual([{ tipo: "sumario" }, { tipo: "quebra" }, capa, { ...FIM_DA_ABERTURA }]);
  });
});

describe("os exemplos da versão 49 (R3g-2): a biblioteca manda, e a obra mantida vira travada", () => {
  // Gravados pelo Apud de antes da R3g-2 (main em b7564c7, 15/12/2026): o trabalho de teste com as 27
  // obras ligadas à biblioteca, e a biblioteca dele (versão 4). No silva2019, a pessoa respondeu
  // "Manter as deste trabalho" (a editora Vozes) depois que outro trabalho o corrigiu na biblioteca
  // (a "Editora Corrigida"): a biblioteca guarda a resposta na origem (a versão "mantida").
  const pasta = join(import.meta.dirname, "exemplos");
  const texto = readFileSync(join(pasta, "trabalho-com-biblioteca-versao-49.apud"), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  const opcoes = { titulo: t.nome, csl: n.csl };
  const lida = lerBiblioteca(readFileSync(join(pasta, "biblioteca-versao-4.apudbiblioteca"), "utf8"));
  if (!lida.ok) throw new Error(lida.erro);
  const AGORA = "2026-12-15T12:00:00.000Z";
  const aberto = ligarAoAbrir(lida.biblioteca, { criadoEm: t.criadoEm, referencias: t.documento.referencias }, AGORA);
  const depois = { ...t.documento, referencias: [...aberto.referencias] };

  it("abre como está, com o mesmo PDF, o mesmo Word e o mesmo Markdown do trabalho de teste da 48", async () => {
    expect(JSON.parse(texto).versao).toBe(49);
    expect(lida.versaoDoArquivo).toBe(4);
    expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-48.typ"), "utf8"));
    expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-48.word.xml"), "utf8"));
    expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-48.md"), "utf8"));
  }, 60_000);

  it("ao abrir com a biblioteca: a mantida fica com a versão do trabalho, travada; as outras ganham a base", () => {
    expect(aberto.travadas).toEqual(["silva2019"]);
    expect(aberto.atualizadas).toEqual([]);
    const silva = aberto.referencias.find((o) => o.id === "silva2019")!;
    expect(silva).toEqual({ ...t.documento.referencias.find((o) => o.id === "silva2019"), biblioteca: { codigo: "b0xa7qjbrrjom", revisao: 2, travada: true } });
    expect(silva.editora).toBe("Vozes");
    const outras = aberto.referencias.filter((o) => o.id !== "silva2019");
    expect(outras).toHaveLength(26);
    for (const o of outras) {
      const antes = t.documento.referencias.find((x) => x.id === o.id)!;
      expect(o).toEqual({ ...antes, biblioteca: { ...antes.biblioteca, dados: expect.any(String) } });
    }
    // A biblioteca não muda: a obra corrigida continua lá, para os outros trabalhos.
    expect(aberto.biblioteca.obras.find((o) => o.codigo === "b0xa7qjbrrjom")?.obra.editora).toBe("Editora Corrigida");
  });

  it("depois de aberto, o PDF não muda, e o arquivo regravado na versão de hoje abre igual", () => {
    expect(documentoParaTypstComLista(depois, n.modelo, opcoes)).toBe(readFileSync(join(pasta, "trabalho-de-teste-versao-48.typ"), "utf8"));
    const novo = { ...t, documento: depois };
    const regravado = escreverArquivo(novo);
    expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(lerArquivo(regravado)).toEqual({ ok: true, trabalho: novo, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    // Abrir de novo não muda mais nada: a trava fica, e as outras estão em dia.
    const deNovo = ligarAoAbrir(aberto.biblioteca, { criadoEm: t.criadoEm, referencias: depois.referencias }, AGORA);
    expect([deNovo.referencias, deNovo.atualizadas, deNovo.travadas]).toEqual([depois.referencias, [], []]);
  });

  it("o arquivo regravado sobe de versão: um Apud que só conhece a 49 recusa abri-lo, em vez de perder a trava", () => {
    const regravado = JSON.parse(escreverArquivo({ ...t, documento: depois }));
    expect(regravado.versao).toBeGreaterThan(49);
  });
});

describe("o exemplo da versão 50 (R3g-4): as dicas das seções saem, e nada muda no PDF, no Word e no Markdown", () => {
  // Gravado pelo Apud de antes da R3g-4 (main em 61c4dd4, 15/12/2026): um relatório de estágio em ABNT, criado
  // com o esqueleto do estudo de caso (as seções com as dicas da 16d), com a Introdução e a Discussão escritas.
  // Ao lado, o código Typst, o Word (o XML, como o npm run word) e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  const nome = "estudo-de-caso-com-dicas-versao-50";
  const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  const opcoes = { titulo: t.nome, csl: n.csl };
  const antes = comOsResumosDeHoje(JSON.parse(texto).documento.blocos as Array<Record<string, unknown>>);

  it("o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown", async () => {
    expect(JSON.parse(texto).versao).toBe(50);
    expect(r.versaoDoArquivo).toBe(50);
    expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
    expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
    expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
  }, 60_000);

  it("a conversão tira só as dicas: os blocos, o texto da pessoa e o tipo ficam como estavam", () => {
    expect(antes.filter((b) => "dica" in b)).toHaveLength(11);
    expect(t.documento.blocos.some((b) => "dica" in b)).toBe(false);
    const semDica = antes.map(({ dica: _dica, ...b }) => b);
    expect(JSON.parse(JSON.stringify(t.documento.blocos))).toEqual(semDica);
    expect(t.documento.dados.tipo).toBe("estagio");
  });

  it("regravado na versão de hoje, abre igual, sem as dicas", () => {
    const regravado = escreverArquivo(t);
    expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(regravado).not.toContain('"dica"');
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });
});

describe("os exemplos da versão 51 (R6k-3): os ajustes do texto de antes abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud de antes da R6k-3 (main em 3d3b3c6, 18/12/2026): o documento de prova na ABNT e na APA, com
  // o "só este" de hoje num parágrafo (alinhamento, entrelinha, recuo, espaço), numa lista e numa citação longa (o
  // tamanho), e escolhas do trabalho em "Iguais" (as Listas e a citação longa). Ao lado, o código Typst, o Word (o
  // XML, como o npm run word) e o Markdown daquele Apud. A R6k-3 pôs o tamanho no Parágrafo e nas Listas e o "como no
  // texto" no tamanho e na entrelinha: nada disso estava em uso, então nada pode mudar.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["ajustes-do-texto-abnt-versao-51", "ajustes-do-texto-apa-versao-51"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown`, async () => {
      expect(JSON.parse(texto).versao).toBe(51);
      expect(r.versaoDoArquivo).toBe(51);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    }, 60_000);

    it(`${nome}: regravado na versão de hoje, abre igual`, () => {
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });
  }
});

describe("o exemplo da versão 52 (R8f): um artigo em ABNT feito antes abre como está, com o mesmo PDF, Word e Markdown", () => {
  // Gravado pelo Apud de antes da R8f (main em fd97fd2, 19/12/2026): um artigo em ABNT novo, com três autores, o
  // resumo e uma frase no texto, sem a página de título (o título e a autoria ficavam fora do texto). Ao lado, o código
  // Typst, o Word (o XML, como o npm run word) e o Markdown daquele Apud. A R8f pôs no modelo "só em artigo" (a página
  // de título) e "menos em artigo" (a página nova do resumo): o trabalho de antes não muda, e não pergunta nada.
  const pasta = join(import.meta.dirname, "exemplos");
  const nome = "artigo-abnt-versao-52";
  const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  const opcoes = { titulo: t.nome, csl: n.csl };

  it("o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown", async () => {
    expect(JSON.parse(texto).versao).toBe(52);
    expect(r.versaoDoArquivo).toBe(52);
    expect(t.documento.blocos.some((b) => b.tipo === "paginaDeTitulo")).toBe(false);
    expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
    expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
    expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
  }, 60_000);

  it("regravado na versão de hoje, abre igual", () => {
    const regravado = escreverArquivo(t);
    expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });
});

describe("o exemplo da versão 53 (R11b): o trabalho de teste de antes dos dados ignorados abre como está, com o mesmo PDF, Word e Markdown", () => {
  // Gravado pelo Apud de antes da R11b (main em c6ecc6b, 21/12/2026): o trabalho de teste do Apud, com as 27 obras (o
  // artigo "ferraz2024" tem o número do artigo e não tem páginas). Ao lado, o código Typst, o Word (o XML, como o npm
  // run word) e o Markdown daquele Apud. A R11b deu às obras a lista dos dados ignorados: o trabalho de antes não muda.
  const pasta = join(import.meta.dirname, "exemplos");
  const nome = "trabalho-de-teste-versao-53";
  const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
  const r = lerArquivo(texto);
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
  const opcoes = { titulo: t.nome, csl: n.csl };
  const saidas = async (doc: typeof t.documento) => ({
    typst: documentoParaTypstComLista(doc, n.modelo, opcoes),
    word: await gabaritoDo({ doc, modelo: n.modelo, opcoes }),
    markdown: documentoParaMarkdownComLista(doc, n.modelo, { csl: n.csl }).texto,
  });

  it("o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown", async () => {
    expect(JSON.parse(texto).versao).toBe(53);
    expect(r.versaoDoArquivo).toBe(53);
    expect(t.documento.referencias.some((o) => o.ignorados)).toBe(false);
    const s = await saidas(t.documento);
    expect(s.typst).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
    expect(s.word).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
    expect(s.markdown).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
  }, 60_000);

  it("regravado na versão de hoje, abre igual e sem a lista dos ignorados", () => {
    const regravado = escreverArquivo(t);
    expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(regravado).not.toContain("ignorados");
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("com dados ignorados nas obras, vai e volta igual, e o PDF, o Word e o Markdown não mudam", async () => {
    const referencias = t.documento.referencias.map((o, i) => (i % 3 === 0 ? { ...o, ignorados: ["autor", "paginas"] } : o));
    const marcado: Trabalho = { ...t, documento: { ...t.documento, referencias } };
    const escrito = escreverArquivo(marcado);
    const lido = lerArquivo(escrito);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho).toEqual(marcado);
    expect(await saidas(lido.trabalho.documento)).toEqual(await saidas(t.documento));
  }, 60_000);

  it("um arquivo da 53 com a lista é recusado; na de hoje, a lista vazia, repetida ou sem texto também", () => {
    const comLista = (versao: number, ignorados: unknown) => {
      const a = JSON.parse(escreverArquivo(t));
      a.versao = versao;
      a.documento.versao = versao;
      a.documento.referencias[0].ignorados = ignorados;
      return lerArquivo(JSON.stringify(a)).ok;
    };
    expect(comLista(VERSAO_DO_ARQUIVO, ["paginas"])).toBe(true);
    expect(comLista(53, ["paginas"])).toBe(false);
    expect(comLista(VERSAO_DO_ARQUIVO, [])).toBe(false);
    expect(comLista(VERSAO_DO_ARQUIVO, ["paginas", "paginas"])).toBe(false);
    expect(comLista(VERSAO_DO_ARQUIVO, [""])).toBe(false);
    expect(comLista(VERSAO_DO_ARQUIVO, [3])).toBe(false);
    expect(comLista(VERSAO_DO_ARQUIVO, "paginas")).toBe(false);
  });

  it("a obra travada guarda a marca no trabalho, como qualquer mudança", () => {
    const i = t.documento.referencias.findIndex((o) => o.id === "ferraz2024");
    const travada = { ...t.documento.referencias[i], ignorados: ["publicacao.numero"], biblioteca: { codigo: "bferraz000000", revisao: 2, dados: "abc", travada: true as const } };
    const marcado: Trabalho = { ...t, documento: { ...t.documento, referencias: t.documento.referencias.map((o, j) => (j === i ? travada : o)) } };
    const lido = lerArquivo(escreverArquivo(marcado));
    expect(lido.ok && lido.trabalho.documento.referencias[i]).toEqual(travada);
  });
});

describe("o arquivo desde a 53 (R8f): “só em artigo” e “menos em artigo” na cópia do modelo", () => {
  it("vai e volta igual; um Apud de antes (a 52) não conhece os valores, por isso a versão subiu", () => {
    const r0 = lerArquivo(readFileSync(join(import.meta.dirname, "exemplos", "artigo-abnt-versao-52.apud"), "utf8"));
    if (!r0.ok) throw new Error(r0.erro);
    const hoje = modeloEmbutido("ABNT")!;
    const trabalho: Trabalho = { ...r0.trabalho, modelo: hoje };
    const escrito = escreverArquivo(trabalho);
    expect(JSON.parse(escrito).versao).toBe(VERSAO_DO_ARQUIVO);
    expect(escrito).toContain("só em artigo");
    expect(escrito).toContain("menos em artigo");
    const lido = lerArquivo(escrito);
    if (!lido.ok) throw new Error(lido.erro);
    expect(escreverArquivo(lido.trabalho)).toBe(escrito);
  });
});

describe("o arquivo desde a 52 (R6k-3): o tamanho no “só este” do parágrafo e da lista, e o “como no texto”", () => {
  it("vai e volta igual: o tamanho de um parágrafo e de uma lista, e “como no texto” nas escolhas e na cópia do modelo", () => {
    const r0 = lerArquivo(readFileSync(join(import.meta.dirname, "exemplos", "ajustes-do-texto-abnt-versao-51.apud"), "utf8"));
    if (!r0.ok) throw new Error(r0.erro);
    const comAsNovidades = (b: Bloco): Bloco => (b.tipo === "paragrafo" || b.tipo === "lista" ? { ...b, excecoes: { ...b.excecoes, tamanho: "11 pt" } } : b);
    const doc = r0.trabalho.documento;
    const inicio = fimDaAbertura(doc.blocos);
    const trabalho: Trabalho = {
      ...r0.trabalho,
      ajustes: { ABNT: { "Citação longa › tamanho": "como no texto", "Nota de rodapé › entrelinha": "como no texto" } },
      documento: { ...doc, blocos: [...doc.blocos.slice(0, inicio), ...(doc.blocos.slice(inicio) as Bloco[]).map(comAsNovidades)] },
    };
    const escrito = escreverArquivo(trabalho);
    expect(JSON.parse(escrito).versao).toBe(VERSAO_DO_ARQUIVO);
    const lido = lerArquivo(escrito);
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho).toEqual(trabalho);
    // "Como no texto" não vale no "só este": o bloco com ele está estragado.
    const estragado = JSON.parse(escrito);
    estragado.documento.blocos.find((b: { tipo: string }) => b.tipo === "paragrafo").excecoes = { tamanho: "como no texto" };
    expect(lerArquivo(JSON.stringify(estragado)).ok).toBe(false);
  });
});

describe("o arquivo desde a 51 (R3g-4): os tipos novos e o título sem a dica", () => {
  const naVersao = (versao: number, mudar: (a: any) => void) => {
    const a = JSON.parse(escreverArquivo(trabalho));
    a.versao = versao;
    a.documento.versao = versao;
    mudar(a);
    return lerArquivo(JSON.stringify(a));
  };
  const comTipo = (versao: number, tipo: string) => naVersao(versao, (a) => (a.documento.dados.tipo = tipo));
  const comDica = (versao: number) => naVersao(versao, (a) => (a.documento.blocos.find((b: { tipo: string }) => b.tipo === "titulo").dica = "Apresente o tema."));

  it("os seis tipos novos abrem na 51 e vão e voltam; num arquivo de antes, estragam os dados", () => {
    for (const tipo of ["semTipo", "estudoDeCaso", "relatoDeExperiencia", "projetoDePesquisa", "resenha", "fichamento"]) {
      const r = comTipo(51, tipo);
      if (!r.ok) throw new Error(r.erro);
      expect(r.trabalho.documento.dados.tipo).toBe(tipo);
      expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      expect(comTipo(50, tipo)).toEqual({ ok: false, erro: expect.stringContaining("dados do trabalho") });
    }
    // Os 4 de antes continuam valendo nas duas; um tipo que não existe, em nenhuma.
    for (const tipo of ["disciplina", "estagio", "artigo", "tcc"]) for (const v of [50, 51]) expect(comTipo(v, tipo).ok).toBe(true);
    expect(comTipo(51, "monografia").ok).toBe(false);
  });

  it("a dica do título: na 49 e na 50 (e na 48, com a Abertura à parte) sai na conversão; na 51 estraga o bloco", () => {
    for (const v of [49, 50]) {
      const r = comDica(v);
      if (!r.ok) throw new Error(r.erro);
      expect(r.trabalho.documento.blocos.some((b) => "dica" in b)).toBe(false);
    }
    expect(comDica(51).ok).toBe(false);
    expect(comDica(47).ok).toBe(false);
  });
});

describe("os exemplos da versão 55 (R15a): os trabalhos de antes do sublinhado abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud de antes da R15a (main em f32769d, 23/12/2026): o trabalho de teste e um trabalho em APA, os dois
  // com o título do trabalho no começo do texto (R14h) e um pedaço dele em negrito e itálico. Ao lado, o código Typst, o Word (o XML, como o npm
  // run word) e o Markdown daquele Apud. A R15a pôs o sublinhado entre as marcas do texto: o trabalho de antes não muda.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["trabalho-de-teste-versao-55", "titulo-capitulos-apa-versao-55"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown`, async () => {
      expect(JSON.parse(texto).versao).toBe(55);
      expect(r.versaoDoArquivo).toBe(55);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    }, 60_000);

    it(`${nome}: regravado na versão de hoje, abre igual`, () => {
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });
  }
});

describe("os exemplos da versão 56 (R23): os trabalhos de antes do subscrito, da referência a uma seção e da hifenização abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud de antes da R23 (main em 14babb2, 26/12/2026): o trabalho de teste, em ABNT, e um trabalho em APA,
  // os dois com um pedaço sublinhado e outro em sobrescrito. Ao lado, o código Typst, o Word e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["trabalho-de-teste-versao-56", "titulo-capitulos-apa-versao-56"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown`, async () => {
      expect(JSON.parse(texto).versao).toBe(56);
      expect(r.versaoDoArquivo).toBe(56);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    }, 60_000);

    it(`${nome}: regravado na versão de hoje, abre igual`, () => {
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });
  }

  /** O arquivo da 56 com uma mudança, dito da versão que se quer. */
  const mudado = (versao: number, mudar: (blocos: { tipo: string; id?: string; trechos?: unknown[] }[]) => void) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-56.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    mudar(j.documento.blocos);
    return lerArquivo(JSON.stringify(j));
  };
  type Blocos = Parameters<Parameters<typeof mudado>[1]>[0];
  const titulos = (blocos: Blocos) => blocos.filter((b) => b.tipo === "titulo");
  const paragrafo = (blocos: Blocos) => blocos.filter((b) => b.tipo === "paragrafo").at(-1)!;
  const casos: [string, (b: Blocos) => void][] = [
    ["a marca do subscrito", (b) => paragrafo(b).trechos!.push({ texto: "2", marcas: ["subscrito"] })],
    ["o id num título", (b) => (titulos(b)[1].id = "sec-1")],
    ["o id num apêndice", (b) => (b.find((x) => x.tipo === "apendice")!.id = "sec-1")],
    ["a referência só com o número", (b) => paragrafo(b).trechos!.push({ referenciaCruzada: { alvo: "sec-1", soNumero: true } })],
  ];
  for (const [nome, mudar] of casos)
    it(`${nome}: só existe da 57 em diante; antes, o arquivo está estragado`, () => {
      expect(mudado(56, mudar).ok).toBe(false);
      const hoje = mudado(57, mudar);
      if (!hoje.ok) throw new Error(hoje.erro);
      expect(lerArquivo(escreverArquivo(hoje.trabalho))).toEqual({ ...hoje, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });

  it("um id repetido, entre títulos ou entre um título e uma figura, é recusado", () => {
    expect(mudado(57, (b) => titulos(b).slice(1, 3).forEach((t) => (t.id = "sec-1"))).ok).toBe(false);
    expect(mudado(57, (b) => (titulos(b)[1].id = b.find((x) => x.tipo === "figura")!.id)).ok).toBe(false);
    expect(mudado(57, (b) => (titulos(b)[1].id = b.find((x) => x.tipo === "apendice")!.id = "sec-1")).ok).toBe(false);
  });

  it("subscrito e sobrescrito no mesmo pedaço, um id vazio e um “só o número” que não é verdadeiro estragam o arquivo", () => {
    for (const mudar of [
      (b: Blocos) => void paragrafo(b).trechos!.push({ texto: "2", marcas: ["sobrescrito", "subscrito"] }),
      (b: Blocos) => void (titulos(b)[1].id = ""),
      (b: Blocos) => void paragrafo(b).trechos!.push({ referenciaCruzada: { alvo: "sec-1", soNumero: false } }),
    ])
      expect(mudado(57, mudar).ok).toBe(false);
  });
});

describe("os exemplos da versão 57 (R26a): os trabalhos de antes da página deitada abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud de antes da R26a (main em 540389a, 27/12/2026): o trabalho de teste, em ABNT, um trabalho em APA e um em duas
  // colunas, frente e verso, com a numeração das linhas. Ao lado, o código Typst, o Word e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["trabalho-de-teste-versao-57", "titulo-capitulos-apa-versao-57", "duas-colunas-versao-57"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown`, async () => {
      expect(JSON.parse(texto).versao).toBe(57);
      expect(r.versaoDoArquivo).toBe(57);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    }, 60_000);

    it(`${nome}: regravado na versão de hoje, abre igual`, () => {
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });
  }

  /** O arquivo da 57 com a marca `deitada` em todos os blocos de um tipo, dito da versão que se quer. */
  const comAMarca = (versao: number, tipo: string, valor: unknown = true) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-57.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    for (const b of doTexto(j.documento.blocos)) if (b.tipo === tipo) Object.assign(b, { deitada: valor });
    return lerArquivo(JSON.stringify(j));
  };
  // Só o texto: a Abertura, que vem antes da marca do fim dela, não deita.
  const doTexto = <B extends { tipo: string; repetido?: true }>(blocos: B[]) => blocos.slice(blocos.findIndex((b) => b.repetido) + 1);
  const tipos = [...new Set(doTexto(JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-57.apud"), "utf8")).documento.blocos as { tipo: string }[]).map((b) => b.tipo))];
  for (const tipo of tipos)
    it(`a página deitada num bloco "${tipo}": salvar e abrir a guarda; dita da 57, o arquivo está estragado`, () => {
      expect(comAMarca(57, tipo).ok).toBe(false);
      const hoje = comAMarca(58, tipo);
      if (!hoje.ok) throw new Error(hoje.erro);
      const deitados = hoje.trabalho.documento.blocos.filter((b) => "deitada" in b && b.deitada);
      expect(deitados.length).toBeGreaterThan(0);
      expect(deitados.every((b) => b.tipo === tipo)).toBe(true);
      expect(lerArquivo(escreverArquivo(hoje.trabalho))).toEqual({ ...hoje, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });

  it("a marca só existe como verdadeira", () => {
    for (const valor of [false, 1, "sim", null]) expect(comAMarca(58, "paragrafo", valor).ok).toBe(false);
  });
});

describe("os exemplos da versão 58 (R26b): os trabalhos de antes da figura com partes abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud de antes da R26b (main em c3deefd, 27/12/2026): os três da 57, regravados, com uma página deitada em uso. Ao
  // lado, o código Typst, o Word e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["trabalho-de-teste-versao-58", "titulo-capitulos-apa-versao-58", "duas-colunas-versao-58"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown`, async () => {
      expect(JSON.parse(texto).versao).toBe(58);
      expect(r.versaoDoArquivo).toBe(58);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    }, 60_000);

    it(`${nome}: regravado na versão de hoje, abre igual`, () => {
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });

    it(`${nome}: a cópia do modelo ganha a letra das partes no valor do Em branco, e nada mais muda nela`, () => {
      const antes = deAntesDaR27o5(texto).modelo;
      const depois = JSON.parse(escreverArquivo(t)).modelo;
      expect(depois.valores["ilustracoes.figura"]).toMatchObject({ "letra das partes": { valor: "(a)" }, "lugar da letra e da legenda": { valor: "embaixo" } });
      expect(semAR26b(depois)).toEqual(semAR26b(antes));
    });
  }

  it("abrir um trabalho de antes não pergunta nada: o modelo novo só traz o que não muda o trabalho", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-58", "abnt.txt"], ["titulo-capitulos-apa-versao-58", "apa.txt"]]) {
      const r = lerArquivo(readFileSync(join(pasta, `${nome}.apud`), "utf8"));
      if (!r.ok) throw new Error(r.erro);
      expect(oQueMudou(r.trabalho.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
    }
  });

  type J = Record<string, unknown> & { partes?: Record<string, unknown>[] };
  /** O arquivo da 58 com a primeira figura mudada, dito da versão que se quer. */
  const comAFigura = (versao: number, mudar: (figura: J, imagem: string) => void) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-58.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    const figura = (j.documento.blocos as (J & { tipo: string })[]).find((b) => b.tipo === "figura")!;
    const imagem = figura.imagem as string;
    delete figura.imagem;
    mudar(figura, imagem);
    return lerArquivo(JSON.stringify(j));
  };
  const partes = (n: number, imagem: string) => Array.from({ length: n }, (_, i): Record<string, unknown> => ({ imagem, ...(i ? {} : { id: "il-x1", legenda: [{ texto: "Fluxo" }, { nota: { trechos: [{ texto: "Uma nota." }] } }] }) }));

  it("com partes, salvar e abrir guarda a ordem, as legendas (com a nota), os códigos e a imagem, uma vez só; dito da 58, o arquivo está estragado", () => {
    const mudar = (f: J, imagem: string) => void Object.assign(f, { partes: partes(3, imagem), porLinha: 3 });
    expect(comAFigura(58, mudar).ok).toBe(false);
    const r = comAFigura(59, mudar);
    if (!r.ok) throw new Error(r.erro);
    const figura = r.trabalho.documento.blocos.find((b) => b.tipo === "figura") as Figura;
    expect(figura).toMatchObject({ porLinha: 3, partes: partes(3, figura.partes![0].imagem) });
    const regravado = escreverArquivo(r.trabalho);
    expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    expect(r.trabalho.documento.imagens!.filter((i) => i.id === figura.partes![0].imagem)).toHaveLength(1);
  });

  it("de 2 a 12 partes; com outra conta, uma arrumação que não existe, um código repetido ou a imagem ao lado das partes, está estragado", () => {
    const com = (n: number, resto: object = { porLinha: 2 }, naParte?: (p: Record<string, unknown>[]) => void) =>
      comAFigura(59, (f, imagem) => {
        const p = partes(n, imagem);
        naParte?.(p);
        Object.assign(f, { partes: p, ...resto });
      }).ok;
    expect([2, 12].map((n) => com(n))).toEqual([true, true]);
    expect([0, 1, 13].map((n) => com(n))).toEqual([false, false, false]);
    for (const porLinha of [0, 4, "2", null]) expect(com(3, { porLinha }), String(porLinha)).toBe(false);
    expect(com(3, {}, undefined)).toBe(false);
    expect(com(3, { porLinha: 2, imagem: "abc" })).toBe(false);
    expect(com(3, undefined, (p) => (p[1].id = "il-x1"))).toBe(false);
    expect(com(3, undefined, (p) => (p[1].imagem = 3))).toBe(false);
    expect(com(3, undefined, (p) => (p[1].legenda = "Fluxo"))).toBe(false);
  });
});

describe("os exemplos da versão 59 (R27a-1): os trabalhos de antes das equações abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud de antes da R27a-1 (main em fc7402b, 27/12/2026): os três da 58, regravados, com uma figura com partes em
  // uso. Ao lado, o código Typst, o Word e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  for (const nome of ["trabalho-de-teste-versao-59", "titulo-capitulos-apa-versao-59", "duas-colunas-versao-59"]) {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    const opcoes = { titulo: t.nome, csl: n.csl };

    it(`${nome}: o mesmo código Typst (o mesmo PDF), o mesmo Word e o mesmo Markdown`, async () => {
      expect(JSON.parse(texto).versao).toBe(59);
      expect(r.versaoDoArquivo).toBe(59);
      const typst = documentoParaTypstComLista(t.documento, n.modelo, opcoes);
      expect(typst).toBe(readFileSync(join(pasta, `${nome}.typ`), "utf8"));
      // Sem fórmula, nada das equações entra na montagem: é por aqui que o motor sabe se precisa das letras de matemática.
      expect(typst).not.toContain("apud-formula");
      expect(typst).not.toContain("apud-equacao");
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(readFileSync(join(pasta, `${nome}.word.xml`), "utf8"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(readFileSync(join(pasta, `${nome}.md`), "utf8"));
    }, 60_000);

    it(`${nome}: regravado na versão de hoje, abre igual`, () => {
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    });

    it(`${nome}: a cópia do modelo ganha as opções das equações no valor do Em branco, e nada mais muda nela`, () => {
      const antes = deAntesDaR27o5(texto).modelo;
      const depois = JSON.parse(escreverArquivo(t)).modelo;
      // A regra guardada da ABNT ("equações, numeração") já estava na cópia, e fica.
      expect(Object.fromEntries(Object.entries(depois.valores.equacoes as Record<string, { valor: unknown }>).flatMap(([k, v]) => (k in (antes.valores.equacoes ?? {}) ? [] : [[k, v.valor]])))).toEqual({
        "equação nova": "com número",
        numeração: "sequência",
        "forma do número": "(1)",
        "lado do número": "direito",
        "alinhamento da equação": "centralizada",
        "na referência": "equação 3",
        "parágrafo depois da equação": "sem recuo quando começa com letra minúscula",
        "espaço em volta": "padrão",
      });
      expect(semAR26b(depois)).toEqual(semAR26b(antes));
    });
  }

  it("abrir um trabalho de antes não pergunta nada: o modelo novo só traz o que não muda o trabalho", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-59", "abnt.txt"], ["titulo-capitulos-apa-versao-59", "apa.txt"]]) {
      const r = lerArquivo(readFileSync(join(pasta, `${nome}.apud`), "utf8"));
      if (!r.ok) throw new Error(r.erro);
      expect(oQueMudou(r.trabalho.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
    }
  });

  /** O arquivo da 59 com o texto trocado, dito da versão que se quer. */
  const com = (versao: number, blocos: unknown[]) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-59.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    j.documento.blocos = [...j.documento.blocos.filter((b: { tipo: string }) => b.tipo !== "indice"), ...blocos];
    return lerArquivo(JSON.stringify(j));
  };
  const equacao = { tipo: "equacao", id: "eq-a1", formula: "a &= b \\\\ &= c", numeracao: "letras", linhas: [{ id: "eq-b2" }, { semNumero: true }] };
  const paragrafo = { tipo: "paragrafo", trechos: [{ texto: "Em " }, { formula: "x^2 % #read(\"a\")" }, { nota: { trechos: [{ formula: "y" }] } }] };

  it("salvar e abrir guarda a fórmula como foi escrita, a numeração e os códigos das linhas; dito da 59, o arquivo está estragado", () => {
    expect(com(59, [equacao]).ok).toBe(false);
    expect(com(59, [paragrafo]).ok).toBe(false);
    const r = com(60, [equacao, paragrafo]);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos.slice(-2)).toEqual([equacao, paragrafo]);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("uma equação que não faz sentido no arquivo está estragada", () => {
    for (const mal of [{ formula: 3 }, { numeracao: "romana" }, { linhas: "a" }, { linhas: [{ id: 3 }] }, { linhas: [{ semNumero: false }] }, { id: "" }]) expect(com(60, [{ ...equacao, ...mal }]).ok, JSON.stringify(mal)).toBe(false);
    expect(com(60, [{ tipo: "paragrafo", trechos: [{ formula: ["x"] }] }]).ok).toBe(false);
    // O mesmo código em duas linhas: a referência não saberia para onde ir.
    expect(com(60, [{ ...equacao, linhas: [{ id: "eq-a1" }] }]).ok).toBe(false);
  });
});

describe("os exemplos da versão 60 (R27a-2): os trabalhos de antes do editor de equações", () => {
  // Gravados pelo Apud da R27a-1 (main em 0c3f318, 30/12/2026): os três da 59, regravados; o trabalho de teste, com equações em
  // linha própria, na frase e na nota, citadas no texto. Ao lado, o código Typst, o Word e o Markdown daquele Apud.
  const pasta = join(import.meta.dirname, "exemplos");
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of ["titulo-capitulos-apa-versao-60", "duas-colunas-versao-60"]) {
    it(`${nome}, sem equação: o mesmo PDF, o mesmo Word e o mesmo Markdown`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(60);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);
  }

  /** As linhas que um dos dois tem a mais que o outro, na ordem dele. */
  const soNo = (um: string, outro: string) => {
    const la = outro.split("\n");
    return um.split("\n").filter((l) => {
      const i = la.indexOf(l);
      if (i >= 0) la.splice(i, 1);
      return i < 0;
    });
  };
  /** O código sem a ajuda que desenha a equação: é nela que mora a quebra de página nova. */
  const semAAjuda = (typst: string) => typst.replace(/#let apud-equacao\([\s\S]*?\n\}\)\n/, "");

  it("trabalho-de-teste-versao-60, com equações: só muda o recuo do parágrafo que continua a frase", async () => {
    const nome = "trabalho-de-teste-versao-60";
    const { r, t, n, opcoes } = abrir(nome);
    expect(r.versaoDoArquivo).toBe(60);
    expect(t.documento.blocos.filter((b) => b.tipo === "equacao")).toHaveLength(3);
    const [antes, agora] = [deAntes(nome, "typ"), documentoParaTypstComLista(t.documento, n.modelo, opcoes)].map(semAAjuda);
    expect(soNo(antes, agora)).toEqual([]);
    expect(soNo(agora, antes).sort()).toEqual(["#[", expect.stringMatching(/^#set par\(.*first-line-indent: \(amount: 0pt, all: true\)\)$/), "]"]);
    expect(agora).toMatch(/amount: 0pt, all: true\)\)\nonde #apud-formula/);
    const word = await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes });
    // Desde a R27b, a equação sai no Word como a do próprio Word, e não como o código. Fora os parágrafos que têm uma, nada mudou.
    const codigos = [...JSON.stringify(t.documento.blocos).matchAll(/"formula":("(?:[^"\\]|\\.)*")/g)].map((m) => (JSON.parse(m[1]) as string).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));
    // Os números internos dos marcadores e das figuras contam também os das equações.
    const partes = (xml: string) => [...xml.replace(/(<w:bookmark(?:Start|End)[^>]*|<wp:docPr) (?:w:)?id="\d+"/g, "$1").matchAll(/^ {4}<w:(p|tbl)>\n[\s\S]*?^ {4}<\/w:\1>$/gm)].map((m) => m[0]);
    const comCodigo = (parte: string) => codigos.some((c) => parte.includes(`>${c}</w:t>`)) || />(?:a )?&amp;= (?:b \+ c|d)<\/w:t>/.test(parte);
    const comEquacao = (parte: string) => parte.includes("<m:oMath>");
    const [partesDeAntes, partesDeAgora] = [partes(deAntes(nome, "word.xml")), partes(word)];
    // A conta de duas linhas saía em dois parágrafos.
    expect([partesDeAntes.filter(comCodigo).length, partesDeAgora.filter(comEquacao).length]).toEqual([7, 6]);
    expect(partesDeAgora.filter(comCodigo)).toEqual([]);
    // E a referência a uma equação virou um campo do Word: lê-se o mesmo.
    const lido = (parte: string) => [...parte.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
    const semEquacao = partesDeAgora.filter((x) => !comEquacao(x));
    const comoAntes = partesDeAntes.filter((x) => !comCodigo(x));
    expect(semEquacao.map(lido)).toEqual(comoAntes.map(lido));
    const outras = semEquacao.flatMap((x, i) => (x === comoAntes[i] ? [] : [x]));
    expect(outras.filter((x) => !x.includes("REF _apud_equacao_"))).toEqual([]);
    expect(partesDeAgora.find((x) => />onde /.test(x))).toContain('w:firstLine="0"');
    expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
  }, 60_000);

  for (const nome of ["trabalho-de-teste-versao-60", "titulo-capitulos-apa-versao-60", "duas-colunas-versao-60"]) {
    it(`${nome}: regravado abre igual, e a cópia do modelo só ganha a opção nova`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const depois = JSON.parse(regravado);
      expect(depois.modelo.valores.equacoes["parágrafo depois da equação"].valor).toBe("sem recuo quando começa com letra minúscula");
      delete depois.modelo.valores.equacoes["parágrafo depois da equação"];
      expect(Object.keys(depois.modelo.valores.enunciados).sort()).toEqual(PROPRIEDADES_NOVAS_DA_R27C.map(([, nome]) => nome).sort());
      delete depois.modelo.valores.enunciados;
      semOCodigo(depois.modelo.valores);
      const antes = deAntesDaR27o5(texto);
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 60 }).toEqual(antes.documento);
    });
  }

  it("abrir não pergunta nada", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-60", "abnt.txt"], ["titulo-capitulos-apa-versao-60", "apa.txt"]]) expect(oQueMudou(abrir(nome).t.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
  });
});

describe("os exemplos da versão 61 (R27c): os trabalhos de antes dos teoremas abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27b (main em efc118c, 30/12/2026): os três da 60, regravados, com o recuo depois da equação em uso.
  const pasta = join(import.meta.dirname, "exemplos");
  const nomes = ["trabalho-de-teste-versao-61", "titulo-capitulos-apa-versao-61", "duas-colunas-versao-61"];
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of nomes) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(61);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e a cópia do modelo só ganha as opções dos teoremas`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const depois = JSON.parse(regravado);
      expect(Object.keys(depois.modelo.valores.enunciados).sort()).toEqual(PROPRIEDADES_NOVAS_DA_R27C.map(([, nome]) => nome).sort());
      delete depois.modelo.valores.enunciados;
      semOCodigo(depois.modelo.valores);
      const antes = deAntesDaR27o5(texto);
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 61 }).toEqual(antes.documento);
    });
  }

  it("abrir não pergunta nada", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-61", "abnt.txt"], ["titulo-capitulos-apa-versao-61", "apa.txt"]]) expect(oQueMudou(abrir(nome).t.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
  });

  /** O arquivo da 61 com estes blocos no fim, dito da versão que se quer. */
  const com = (versao: number, blocos: unknown[]) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-61.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    j.documento.blocos = [...j.documento.blocos.filter((b: { tipo: string }) => b.tipo !== "indice"), ...blocos];
    return lerArquivo(JSON.stringify(j));
  };
  const rotulo = { tipo: "enunciado", especie: "teorema", id: "enu-a1", trechos: [{ texto: "Banach, " }, { formula: "x" }] };
  const texto = { tipo: "paragrafo", noEnunciado: true, trechos: [{ texto: "Vale." }] };
  const itens = { tipo: "lista", noEnunciado: true, sequencia: true, itens: [{ id: "item-a1", trechos: [{ texto: "um" }] }, { trechos: [{ texto: "dois" }] }] };

  it("salvar e abrir guarda o tipo, o nome, o número, os códigos e quem é dele; dito da 61, o arquivo está estragado", () => {
    expect(com(61, [rotulo, texto]).ok).toBe(false);
    const blocos = [rotulo, texto, itens, { tipo: "enunciado", especie: "outro", outro: "Conjectura", comNumero: false, trechos: [] }, texto];
    const r = com(62, blocos);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos.slice(-5)).toEqual(blocos);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("um enunciado que não faz sentido no arquivo está estragado", () => {
    for (const mal of [{ especie: "axioma" }, { especie: "outro" }, { especie: "outro", outro: 3 }, { comNumero: "sim" }, { trechos: "Banach" }, { trechos: undefined }, { id: "" }]) expect(com(62, [{ ...rotulo, ...mal }, texto]).ok, JSON.stringify(mal)).toBe(false);
    expect(com(62, [rotulo, { ...texto, noEnunciado: false }]).ok).toBe(false);
    // O mesmo código em dois itens, ou num item e no rótulo: a referência não saberia para onde ir.
    expect(com(62, [rotulo, { ...itens, itens: [itens.itens[0], itens.itens[0]] }]).ok).toBe(false);
    expect(com(62, [rotulo, { ...itens, itens: [{ ...itens.itens[0], id: "enu-a1" }] }]).ok).toBe(false);
  });
});

describe("os exemplos da versão 62 (R27d-1): os trabalhos de antes do código abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27c (main em 298b639, 30/12/2026): os três da 62, regravados, com teoremas, um lema e uma demonstração em uso.
  const pasta = join(import.meta.dirname, "exemplos");
  const nomes = ["trabalho-de-teste-versao-62", "titulo-capitulos-apa-versao-62", "duas-colunas-versao-62"];
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of nomes) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(62);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e a cópia do modelo só ganha as opções do código`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const depois = JSON.parse(regravado);
      expect(semOCodigo(depois.modelo.valores)).toEqual([...PROPRIEDADES_NOVAS_DA_R27D, ...PROPRIEDADES_NOVAS_DA_R27D_2].map(([el, nome]) => `${el} › ${nome}`));
      const antes = deAntesDaR27o5(texto);
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 62 }).toEqual(antes.documento);
    });
  }

  it("abrir não pergunta nada", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-62", "abnt.txt"], ["titulo-capitulos-apa-versao-62", "apa.txt"]]) expect(oQueMudou(abrir(nome).t.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
  });

  /** O arquivo da 62 com estes blocos no fim, dito da versão que se quer. */
  const com = (versao: number, blocos: unknown[]) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-62.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    j.documento.blocos = [...j.documento.blocos.filter((b: { tipo: string }) => b.tipo !== "indice"), ...blocos];
    return lerArquivo(JSON.stringify(j));
  };
  const codigo = { tipo: "codigo", id: "ilu-c1", linguagem: "python", codigo: "if x:\n\tprint('a  b')\n\n    # fim", numerarLinhas: true, linhasCitadas: [{ id: "lin-a1", linha: 1 }], titulo: [{ texto: "A conta" }], fonte: [{ texto: "Elaborado pelo autor." }] };
  const frase = { tipo: "paragrafo", trechos: [{ texto: "Rode " }, { texto: "make  all", marcas: ["codigo"] }, { texto: "." }] };

  it("salvar e abrir guarda o programa espaço por espaço, a linguagem, os números e a linha citada; dito da 62, o arquivo está estragado", () => {
    expect(com(62, [codigo]).ok).toBe(false);
    expect(com(62, [frase]).ok).toBe(false);
    const blocos = [codigo, frase, { tipo: "codigo", codigo: "", titulo: [], fonte: [] }];
    const r = com(63, blocos);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos.slice(-3)).toEqual(blocos);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("um código que não faz sentido no arquivo está estragado", () => {
    for (const mal of [{ codigo: 3 }, { codigo: undefined }, { linguagem: 3 }, { numerarLinhas: "sim" }, { linhasCitadas: "lin-a1" }, { titulo: "A conta" }, { id: "" }]) expect(com(63, [{ ...codigo, ...mal }]).ok, JSON.stringify(mal)).toBe(false);
  });
});

describe("os exemplos da versão 63 (R27d-2): os trabalhos de antes do algoritmo abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27d-1 (main em 65b26e8, 31/12/2026): os três da 62, regravados, com um código de programação e uma linha citada em uso.
  const pasta = join(import.meta.dirname, "exemplos");
  const nomes = ["trabalho-de-teste-versao-63", "titulo-capitulos-apa-versao-63", "duas-colunas-versao-63"];
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of nomes) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(63);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e a cópia do modelo só ganha as opções do algoritmo`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const depois = JSON.parse(regravado);
      expect(semOCodigo(depois.modelo.valores, PROPRIEDADES_NOVAS_DA_R27D_2)).toEqual(PROPRIEDADES_NOVAS_DA_R27D_2.map(([el, nome]) => `${el} › ${nome}`));
      const antes = deAntesDaR27o5(texto);
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 63 }).toEqual(antes.documento);
    });
  }

  it("abrir não pergunta nada", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-63", "abnt.txt"], ["titulo-capitulos-apa-versao-63", "apa.txt"]]) expect(oQueMudou(abrir(nome).t.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
  });

  /** O arquivo da 63 com estes blocos no fim, dito da versão que se quer. */
  const com = (versao: number, blocos: unknown[]) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-63.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    j.documento.blocos = [...j.documento.blocos.filter((b: { tipo: string }) => b.tipo !== "indice"), ...blocos];
    return lerArquivo(JSON.stringify(j));
  };
  const algoritmo = {
    tipo: "algoritmo",
    id: "ilu-a1",
    linhas: [
      { nivel: 0, trechos: [{ texto: "Entrada:", marcas: ["negrito"] }, { texto: " " }, { formula: "n" }] },
      { nivel: 0, trechos: [{ texto: "se", marcas: ["negrito"] }, { texto: " x " }, { texto: "então", marcas: ["negrito"] }], id: "lin-a1" },
      { nivel: 1, trechos: [{ texto: "make", marcas: ["codigo"] }, { texto: " // nada" }] },
      { nivel: 0, trechos: [] },
    ],
    semNumeros: true,
    duasColunas: true,
    titulo: [{ texto: "A conta" }],
    fonte: [{ texto: "Elaborado pelo autor." }],
  };

  it("salvar e abrir guarda cada passo, o nível dele, o negrito e a linha citada; dito da 63, o arquivo está estragado", () => {
    expect(com(63, [algoritmo]).ok).toBe(false);
    const blocos = [algoritmo, { tipo: "algoritmo", linhas: [{ nivel: 0, trechos: [] }], titulo: [], fonte: [] }];
    const r = com(64, blocos);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos.slice(-2)).toEqual(blocos);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("um algoritmo que não faz sentido no arquivo está estragado", () => {
    const [entrada, se] = algoritmo.linhas;
    for (const mal of [{ linhas: [] }, { linhas: undefined }, { linhas: "a" }, { linhas: [{ trechos: [] }] }, { linhas: [{ nivel: -1, trechos: [] }] }, { linhas: [{ nivel: 1.5, trechos: [] }] }, { linhas: [{ nivel: 0 }] }, { linhas: [entrada, se, se] }, { semNumeros: "sim" }, { titulo: "A conta" }, { id: "" }]) expect(com(64, [{ ...algoritmo, ...mal }]).ok, JSON.stringify(mal)).toBe(false);
  });
});

describe("os exemplos da versão 64 (R27e-1): os trabalhos de antes dos atalhos abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27d-2 (main em 7947665, 31/12/2026): os três da 63, regravados, com um algoritmo, um passo citado e uma equação em uso.
  const pasta = join(import.meta.dirname, "exemplos");
  const nomes = ["trabalho-de-teste-versao-64", "titulo-capitulos-apa-versao-64", "duas-colunas-versao-64"];
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of nomes) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(64);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e nada muda na cópia do modelo nem no documento`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const depois = JSON.parse(regravado);
      const antes = deAntesDaR27o5(texto);
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 64 }).toEqual(antes.documento);
    });
  }

  it("abrir não pergunta nada", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-64", "abnt.txt"], ["titulo-capitulos-apa-versao-64", "apa.txt"]]) expect(oQueMudou(abrir(nome).t.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
  });

  /** O arquivo da 64 com estes atalhos e estes blocos no fim, dito da versão que se quer. */
  const com = (versao: number, atalhos: unknown, blocos: unknown[] = []) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-64.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    j.documento.atalhos = atalhos;
    j.documento.blocos = [...j.documento.blocos.filter((b: { tipo: string }) => b.tipo !== "indice"), ...blocos];
    return lerArquivo(JSON.stringify(j));
  };
  const ATALHOS = [{ nome: "R", valor: "\\mathbb{R}" }, { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 }];

  it("os atalhos se guardam na ordem; ao abrir, cada fórmula ganha o que eles valem, e o arquivo nunca o guarda", () => {
    const blocos = [
      { tipo: "paragrafo", trechos: [{ texto: "Em " }, { formula: "\\R" }, { nota: { trechos: [{ formula: "\\norma{x}" }] } }] },
      { tipo: "equacao", formula: "\\norma{\\R}" },
      { tipo: "algoritmo", linhas: [{ nivel: 0, trechos: [{ formula: "x \\in \\R" }] }], titulo: [{ formula: "\\R" }], fonte: [] },
      { tipo: "paragrafo", trechos: [{ formula: "x^2" }] },
    ];
    const r = com(65, ATALHOS, blocos);
    if (!r.ok) throw new Error(r.erro);
    const { documento } = r.trabalho;
    expect(documento.atalhos).toEqual(ATALHOS);
    expect(documento.blocos.slice(-4)).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Em " }, { formula: "\\R", vale: "\\mathbb{R}" }, { nota: { trechos: [{ formula: "\\norma{x}", vale: "\\left\\lVert x\\right\\rVert" }] } }] },
      { tipo: "equacao", formula: "\\norma{\\R}", vale: "\\left\\lVert \\mathbb{R}\\right\\rVert" },
      { tipo: "algoritmo", linhas: [{ nivel: 0, trechos: [{ formula: "x \\in \\R", vale: "x \\in \\mathbb{R}" }] }], titulo: [{ formula: "\\R", vale: "\\mathbb{R}" }], fonte: [] },
      { tipo: "paragrafo", trechos: [{ formula: "x^2" }] },
    ]);
    const texto = escreverArquivo(r.trabalho);
    expect(texto).not.toContain('"vale"');
    expect(JSON.parse(texto).documento.blocos.slice(-4)).toEqual(blocos);
    expect(lerArquivo(texto)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
  });

  it("dito da 64, ou com um atalho torto, o arquivo está estragado; um atalho sem fim abre", () => {
    expect(com(64, ATALHOS).ok).toBe(false);
    for (const torto of [{}, [{ nome: "a b", valor: "x" }], [{ nome: "R" }], [ATALHOS[0], ATALHOS[0]], [{ nome: "a", valor: "x", caixas: 7 }]]) expect(com(65, torto).ok).toBe(false);
    expect(com(65, [{ nome: "a", valor: "\\a\\a" }], [{ tipo: "equacao", formula: "\\a" }]).ok).toBe(true);
    const semNenhum = com(65, []);
    expect(semNenhum.ok && "atalhos" in semNenhum.trabalho.documento).toBe(false);
  });
});

describe("os exemplos da versão 65 (R27e-2): os trabalhos de antes de “Pela vírgula” e da figura em PDF abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27e-1 (main em ff08354, 31/12/2026): os três da 64, regravados, com unidades, uma reação e atalhos em uso.
  // O .typ é o da R27e-2: a “Fonte” que ficava solta sai presa à tabela.
  const pasta = join(import.meta.dirname, "exemplos");
  const nomes = ["trabalho-de-teste-versao-65", "titulo-capitulos-apa-versao-65", "duas-colunas-versao-65"];
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of nomes) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(65);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e nada muda na cópia do modelo nem no documento`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(JSON.parse(regravado).versao).toBe(VERSAO_DO_ARQUIVO);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const depois = JSON.parse(regravado);
      const antes = deAntesDaR27o5(texto);
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 65 }).toEqual(antes.documento);
    });
  }

  it("abrir não pergunta nada", () => {
    for (const [nome, modelo] of [["trabalho-de-teste-versao-65", "abnt.txt"], ["titulo-capitulos-apa-versao-65", "apa.txt"]]) expect(oQueMudou(abrir(nome).t.modelo, carregarModelo(modelo))?.perguntar ?? [], nome).toEqual([]);
  });

  /** O arquivo da 65 com esta tabela e esta imagem, dito da versão que se quer. */
  const com = (versao: number, mudar: { alinhamento?: string; imagem?: Record<string, unknown> }) => {
    const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-65.apud"), "utf8"));
    j.versao = versao;
    j.documento.versao = versao;
    if (mudar.alinhamento) j.documento.blocos.push({ tipo: "tabela", linhas: [[[{ texto: "Erro" }]], [[{ texto: "0,5" }]]], cabecalho: 1, alinhamentos: [{ linha: 1, coluna: 0, alinhamento: mudar.alinhamento }], titulo: [], fonte: [] });
    if (mudar.imagem) j.documento.imagens.push({ id: "pdf-de-teste", formato: "pdf", dados: "JVBERi0=", largura: 244, altura: 180, nome: "grafico.pdf", ...mudar.imagem });
    return lerArquivo(JSON.stringify(j));
  };

  it("“Pela vírgula” e a página do PDF se guardam e voltam iguais", () => {
    for (const mudar of [{ alinhamento: "pela vírgula" }, { imagem: { pagina: 3 } }, { imagem: {} }]) {
      const r = com(66, mudar);
      if (!r.ok) throw new Error(r.erro);
      if (mudar.imagem) expect(r.trabalho.documento.imagens.at(-1)).toMatchObject({ formato: "pdf", ...mudar.imagem });
      else expect(r.trabalho.documento.blocos.at(-1)).toMatchObject({ alinhamentos: [{ linha: 1, coluna: 0, alinhamento: "pela vírgula" }] });
      expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    }
  });

  it("ditos da 65, ou com uma página torta, o arquivo está estragado", () => {
    expect(com(65, { alinhamento: "à direita" }).ok).toBe(true);
    expect(com(65, { alinhamento: "pela vírgula" }).ok).toBe(false);
    expect(com(65, { imagem: { pagina: 3 } }).ok).toBe(false);
    for (const torta of [{ pagina: 1 }, { pagina: 0 }, { pagina: 2.5 }, { pagina: "2" }, { pagina: 2, formato: "png" }]) expect(com(66, { imagem: torta }).ok).toBe(false);
  });
});

describe("os exemplos da versão 66 (R27e-3): os trabalhos de antes da fórmula no título abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27e-2 (main em b0dbe3a, 31/12/2026): dois da 65, regravados, com “Pela vírgula” e a página de um PDF em uso.
  const pasta = join(import.meta.dirname, "exemplos");
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of ["trabalho-de-teste-versao-66", "titulo-capitulos-apa-versao-66"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(66);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e nada muda na cópia do modelo nem no documento`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), deAntesDaR27o5(texto)];
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 66 }).toEqual(antes.documento);
    });
  }
});

describe("os exemplos da versão 67 (R27o-1): os trabalhos de antes da “Lista de figuras” abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27n (main em e322c25, 01/01/2027): dois da 66, regravados, com uma fórmula no título e um subscrito no de uma obra.
  const pasta = join(import.meta.dirname, "exemplos");
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of ["trabalho-de-teste-versao-67", "titulo-capitulos-apa-versao-67"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(67);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual, e nada muda na cópia do modelo nem no documento`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), deAntesDaR27o5(texto)];
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 67 }).toEqual(antes.documento);
    });
  }
});

describe("os exemplos da versão 68 (R27o-3): os trabalhos de antes do PDF como o do LaTeX abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27o-2 (main em 1b32a3d, 02/01/2027): os dois da 67, regravados, com a “Lista de figuras” em uso.
  const pasta = join(import.meta.dirname, "exemplos");
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of ["trabalho-de-teste-versao-68", "titulo-capitulos-apa-versao-68"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(68);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual; a cópia do modelo só ganha as opções novas, e o documento não muda`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), deAntesDaR27o5(texto)];
      expect(semAR27o3(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 68 }).toEqual(antes.documento);
    });
  }

  it("o título curto de uma figura só existe desde a 69, com as letras de um título, e sem nada é um arquivo estragado", () => {
    const com = (versao: number, tituloCurto: unknown) => {
      const j = JSON.parse(readFileSync(join(pasta, "trabalho-de-teste-versao-68.apud"), "utf8"));
      j.versao = versao;
      j.documento.versao = versao;
      const figura = j.documento.blocos.find((x: { tipo: string }) => x.tipo === "figura" || x.tipo === "tabela");
      figura.tituloCurto = tituloCurto;
      if (versao > 68) j.modelo.valores = JSON.parse(escreverArquivo(abrir("trabalho-de-teste-versao-68").t)).modelo.valores;
      return lerArquivo(JSON.stringify(j));
    };
    const curto = [{ texto: "Montagem de " }, { formula: "x" }];
    expect(com(68, curto).ok).toBe(false);
    const r = com(69, curto);
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.blocos.some((x) => "tituloCurto" in x && JSON.stringify(x.tituloCurto) === JSON.stringify(curto))).toBe(true);
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
    for (const mal of ["Montagem", [], [{ texto: "" }], [{ nota: [] }], [{ texto: 3 }]]) expect(com(69, mal).ok, JSON.stringify(mal)).toBe(false);
  });
});

describe("os exemplos da versão 69 (R27o-4): os trabalhos de antes das duas logos abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27o-3 (main em c77544a, 02/01/2027): os dois da 68, regravados. O da ABNT leva duas logos, uma
  // embaixo da outra; o da APA, uma escolha de montagem que aquele Apud recusava, e com ela nenhuma das outras valia.
  const pasta = join(import.meta.dirname, "exemplos");
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of ["trabalho-de-teste-versao-69", "titulo-capitulos-apa-versao-69"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(69);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual; a cópia do modelo só ganha as opções novas, e o documento não muda`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), deAntesDaR27o5(texto)];
      expect(semAR27o4(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 69 }).toEqual(antes.documento);
    });
  }

  it("o da APA: as escolhas que não valiam ficam à parte, e o arquivo de antes não perde nenhuma", () => {
    const { texto, t } = abrir("titulo-capitulos-apa-versao-69");
    const antes = JSON.parse(texto).ajustes.APA as Record<string, string>;
    expect(Object.keys(antes)).toContain("Ilustrações › Identificação › título na linha de baixo");
    expect(t.ajustes).toEqual({ [nomeDasParadas("APA")]: antes });
  });

  it("o coorientador e a logo ao lado só existem desde a 70, e escritos errado são um arquivo estragado", () => {
    const novo = escreverArquivo(abrir("trabalho-de-teste-versao-69").t);
    const com = (versao: number, mudar: (doc: { dados: Record<string, unknown>; blocos: { linhas?: { tipo: string }[] }[] }) => void) => {
      const j = JSON.parse(versao > 69 ? novo : readFileSync(join(pasta, "trabalho-de-teste-versao-69.apud"), "utf8"));
      mudar(j.documento);
      return lerArquivo(JSON.stringify(j));
    };
    const coorientadores = (lista: unknown, membro: unknown = 1) => (d: { dados: Record<string, unknown> }) => {
      d.dados.coorientadores = lista;
      d.dados.banca = [{ coorientador: membro }];
    };
    const r = com(70, coorientadores(["Carla Mendes"]));
    if (!r.ok) throw new Error(r.erro);
    expect(r.trabalho.documento.dados).toMatchObject({ coorientadores: ["Carla Mendes"], banca: [{ coorientador: 1 }] });
    expect(lerArquivo(escreverArquivo(r.trabalho))).toEqual(r);
    expect(com(69, coorientadores(["Carla Mendes"])).ok).toBe(false);
    for (const [lista, membro] of [["Carla", 1], [[1], 1], [["Carla"], 2], [["Carla"], 0], [["Carla"], "1"]]) expect(com(70, coorientadores(lista, membro)).ok, JSON.stringify([lista, membro])).toBe(false);

    const aoLado = (valor: unknown) => (d: { blocos: { linhas?: { tipo: string }[] }[] }) => {
      const logos = (d.blocos[0].linhas ?? []).filter((p) => p.tipo === "logo") as { aoLado?: unknown }[];
      expect(logos).toHaveLength(2);
      logos[1].aoLado = valor;
    };
    expect(com(70, aoLado(true)).ok).toBe(true);
    expect(com(70, aoLado("sim")).ok).toBe(false);
    expect(com(69, aoLado(true)).ok).toBe(false);
  });
});

describe("os exemplos da versão 70 (R27o-5): o destaque do título vira a opção do livro e a da revista, com as mesmas saídas", () => {
  // Gravados pelo Apud da R27o-4 (main em 75e89fa, 02/01/2027), antes de a R27o-5 subir a versão. O da ABNT tem o título em
  // itálico (escolha do trabalho), o coorientador e duas logos na mesma linha; o da APA, as figuras flutuando.
  const pasta = join(import.meta.dirname, "exemplos");
  const ler = (texto: string) => {
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    return r;
  };
  const abrir = (nome: string) => {
    const texto = readFileSync(join(pasta, `${nome}.apud`), "utf8");
    const r = ler(texto);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");

  for (const nome of ["trabalho-de-teste-versao-70", "titulo-capitulos-apa-versao-70"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(70);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual; a cópia do modelo só ganha as opções novas, e o documento não muda`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), deAntesDaR27o5(texto)];
      expect(semAR27o5(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 70 }).toEqual(antes.documento);
    });
  }

  const LIVRO = "estilo, título do livro";
  const REVISTA = "estilo, nome da revista, destaque";
  const ANTIGA = "referências, destaque do título";

  it("a escolha do trabalho vai para as duas opções, e as outras escolhas ficam", () => {
    const { texto, t } = abrir("trabalho-de-teste-versao-70");
    const { [ANTIGA]: destaque, ...resto } = JSON.parse(texto).ajustes.ABNT as Record<string, string>;
    expect(destaque).toBe("itálico");
    expect(t.ajustes.ABNT).toEqual({ ...resto, [LIVRO]: "itálico", [REVISTA]: "itálico" });
  });

  const com = (mudar: (j: { ajustes: Record<string, Record<string, string>>; modelo: { valores: { citacoes: Record<string, Record<string, unknown>> }; recusadas?: unknown[] } }) => void) => {
    const j = JSON.parse(deAntes("trabalho-de-teste-versao-70", "apud"));
    mudar(j);
    return ler(JSON.stringify(j)).trabalho;
  };
  const citacoes = (t: { modelo: { valores: ReadonlyMap<string, ReadonlyMap<string, { texto: string; situacao: unknown }>> } }, regra: string) => t.modelo.valores.get("citacoes")?.get(regra);

  it("com um estilo pronto escolhido, ou num estilo que não o lia, o destaque não mudava nada: sai sem mudar a lista", () => {
    expect(com((j) => (j.ajustes.ABNT["estilo csl"] = "ieee.csl")).ajustes.ABNT).not.toHaveProperty(LIVRO);
    expect(com((j) => (j.ajustes.APA = { [ANTIGA]: "itálico", "estilo, prenomes": "por extenso" })).ajustes.APA).toEqual({ "estilo, prenomes": "por extenso" });
    const t = com((j) => (j.modelo.valores.citacoes["estilo csl"].valor = "apa.csl"));
    expect([citacoes(t, LIVRO)?.texto, t.ajustes.ABNT[LIVRO]]).toEqual(["como no estilo", undefined]);
  });

  it("o destaque que o modelo da pessoa pede fica na cópia, com a origem; o que ele fixa continua fixo", () => {
    const doModelo = { valor: "sublinhado", origem: "Manual da faculdade (teste)", de: "ABNT da turma" };
    const fixo = com((j) => (j.modelo.valores.citacoes[ANTIGA] = doModelo));
    for (const r of [LIVRO, REVISTA]) expect(citacoes(fixo, r)).toMatchObject({ texto: "sublinhado", origem: `${doModelo.origem} (só no estilo da ABNT)`, de: "ABNT da turma", situacao: { tipo: "confirmada" } });
    const escolha = com((j) => (j.modelo.valores.citacoes[ANTIGA] = { ...doModelo, situacao: { escolha: ["negrito", "itálico", "sublinhado"] } }));
    expect(citacoes(escolha, LIVRO)).toMatchObject({ texto: "sublinhado", situacao: { tipo: "ajustavel" } });
  });

  it("com um estilo pronto escolhido, o destaque que o modelo da pessoa pedia continua sem mudar a lista; na ABNT, muda", () => {
    const daPessoa = (csl?: string) =>
      com((j) => {
        const m = j.modelo as unknown as { id: string; nome: string; valores: { citacoes: Record<string, unknown> } };
        m.id = "m-aaaaaaaaaaaa";
        m.valores.citacoes[ANTIGA] = { valor: "itálico", origem: "modelo ABNT", de: m.nome, situacao: "ajustável" };
        delete (j.ajustes.ABNT as Record<string, string>)[ANTIGA];
        if (csl) j.ajustes.ABNT["estilo csl"] = csl;
      });
    for (const csl of ["vancouver-nlm.csl", "ieee.csl", undefined]) {
      const t = daPessoa(csl);
      const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes.ABNT);
      for (const r of [LIVRO, REVISTA]) expect(n.modelo.valores.get("citacoes")?.get(r)?.texto, csl).toBe(csl ? "como no estilo" : "itálico");
      if (csl) expect(n.csl).toBe(normaDoTrabalho(t.modelo, estilosEmbutidos(), { ...t.ajustes.ABNT, [LIVRO]: "como no estilo", [REVISTA]: "como no estilo" }).csl);
    }
  });

  it("a mudança do destaque que a pessoa recusou sai da lista das recusadas", () => {
    const outra = { elemento: "texto", propriedade: "recuo da primeira linha", valor: "1,5 cm", situacao: "ajustável" };
    const t = com((j) => (j.modelo.recusadas = [{ elemento: "citacoes", propriedade: ANTIGA, valor: "itálico" }, outra]));
    expect(t.modelo.recusadas).toHaveLength(1);
  });
});

describe("os exemplos da versão 71 (R27o-7): os trabalhos de antes das tabelas e figuras no fim abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27o-6 (main em 1f2eb84, 02/01/2027), antes de a R27o-7 subir a versão. O da ABNT numera por capítulo,
  // tem outro rótulo da nota, o travessão e duas opções da forma das referências; o da APA, o título na linha do número e as
  // figuras flutuando.
  const pasta = join(import.meta.dirname, "exemplos");
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");
  const abrir = (nome: string) => {
    const texto = deAntes(nome, "apud");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };

  for (const nome of ["trabalho-de-teste-versao-71", "titulo-capitulos-apa-versao-71"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(71);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual; a cópia do modelo só ganha as opções novas, e o documento não muda`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), JSON.parse(texto)];
      expect(semAR27o7(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 71 }).toEqual(antes.documento);
      expect(depois.ajustes).toEqual(antes.ajustes);
    });
  }

  it("na cópia de antes, a tabela curta pode se partir; no trabalho novo, fica inteira", () => {
    const { t } = abrir("trabalho-de-teste-versao-71");
    const curta = (m: typeof t.modelo) => m.valores.get("ilustracoes.tabela")?.get("tabela curta")?.texto;
    expect([curta(t.modelo), curta(modeloEmbutido("ABNT")!), curta(modeloEmbutido("APA")!)]).toEqual(["pode se partir", "inteira numa página", "inteira numa página"]);
  });
});

describe("os exemplos da versão 72 (R27o-8): os trabalhos de antes do resumo em partes abrem como estão, com o mesmo PDF, Word e Markdown", () => {
  // Gravados pelo Apud da R27o-7 (main em 898f8ea, 02/01/2027), antes de a R27o-8 subir a versão, com uma fórmula no resumo. O da
  // ABNT tem as figuras no fim, o número da página em romanos, no centro, e a folha em frente e verso; o da APA, as tabelas no fim
  // e as linhas numeradas.
  const pasta = join(import.meta.dirname, "exemplos");
  const deAntes = (nome: string, extensao: string) => readFileSync(join(pasta, `${nome}.${extensao}`), "utf8");
  const abrir = (nome: string) => {
    const texto = deAntes(nome, "apud");
    const r = lerArquivo(texto);
    if (!r.ok) throw new Error(r.erro);
    const t = r.trabalho;
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);
    return { texto, r, t, n, opcoes: { titulo: t.nome, csl: n.csl } };
  };

  for (const nome of ["trabalho-de-teste-versao-72", "titulo-capitulos-apa-versao-72"]) {
    it(`${nome}: as três saídas`, async () => {
      const { r, t, n, opcoes } = abrir(nome);
      expect(r.versaoDoArquivo).toBe(72);
      expect(documentoParaTypstComLista(t.documento, n.modelo, opcoes)).toBe(deAntes(nome, "typ"));
      expect(await gabaritoDo({ doc: t.documento, modelo: n.modelo, opcoes })).toBe(deAntes(nome, "word.xml"));
      expect(documentoParaMarkdownComLista(t.documento, n.modelo, { csl: n.csl }).texto).toBe(deAntes(nome, "md"));
    }, 60_000);

    it(`${nome}: regravado abre igual; a cópia do modelo só ganha as opções novas, e o documento não muda`, () => {
      const { texto, r, t } = abrir(nome);
      const regravado = escreverArquivo(t);
      expect(lerArquivo(regravado)).toEqual({ ...r, versaoDoArquivo: VERSAO_DO_ARQUIVO });
      const [depois, antes] = [JSON.parse(regravado), JSON.parse(texto)];
      expect(semAR27o8(depois.modelo)).toEqual(antes.modelo);
      expect({ ...comOsResumosDeAntes(depois.documento), versao: 72 }).toEqual(antes.documento);
      expect(depois.ajustes).toEqual(antes.ajustes);
    });
  }

  it("o resumo de antes vira o primeiro parágrafo, com a fórmula; o que estava vazio fica sem nenhum", () => {
    const { texto, t } = abrir("trabalho-de-teste-versao-72");
    const antes = JSON.parse(texto).documento.blocos.filter((b: ComResumos) => b.tipo === "resumo");
    const depois = t.documento.blocos.filter((b) => b.tipo === "resumo");
    expect(depois.map((b) => b.paragrafos)).toEqual(antes.map((b: ComResumos) => [b.trechos]));
    expect(JSON.stringify(depois[0].paragrafos)).toContain('"formula":"x^2');
    const vazio = JSON.parse(texto);
    vazio.documento.blocos.find((b: ComResumos) => b.tipo === "resumo").trechos = [];
    const r = lerArquivo(JSON.stringify(vazio));
    expect(r.ok && r.trabalho.documento.blocos.find((b) => b.tipo === "resumo")).toMatchObject({ paragrafos: [] });
  });

  it("o resumo em partes vai e volta; um arquivo da 72 que o traga está estragado", () => {
    const { t } = abrir("trabalho-de-teste-versao-72");
    const partes = [[{ texto: "Objetivo: ", marcas: ["negrito" as const] }, { texto: "ver." }], [{ texto: "Métodos: ", marcas: ["negrito" as const] }, { formula: "x^2" }]];
    const novo = { ...t, documento: { ...t.documento, blocos: t.documento.blocos.map((b) => (b.tipo === "resumo" ? { ...b, paragrafos: partes } : b)) } };
    const escrito = escreverArquivo(novo);
    const r = lerArquivo(escrito);
    expect(r.ok && r.trabalho.documento).toEqual(novo.documento);
    const de72 = JSON.parse(escrito);
    de72.versao = de72.documento.versao = 72;
    expect(lerArquivo(JSON.stringify(de72)).ok).toBe(false);
  });
});
