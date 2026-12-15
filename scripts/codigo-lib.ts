// O gabarito do código: o código Typst que o conversor escreve para alguns
// trabalhos de teste, guardado em testes/prova/codigo/. Serve para a etapa 1
// da versão 2, que troca os perfis pelos modelos em árvore: o conversor novo
// tem de escrever o mesmo código, letra por letra. Código igual dá PDF igual.
//
// Os casos cobrem as duas normas, a abertura inteira, as marcas da prévia, os
// dois artigos de teste, as escolhas do autor e os valores de faculdade que
// mudam a página (fonte, recuo, alinhamento, posição do número...). Desde a
// etapa 2, também as exceções "só este" em parágrafos e títulos.
//
// Uso:
//   npm run codigo              confere com o gabarito e mostra o que mudou
//   npm run codigo -- --gravar  grava o código atual como gabarito. Use só
//                               quando a mudança no código for de propósito.

import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { documentoParaTypstComLista, type OpcoesComEstilo as OpcoesDoConversor } from "../src/conversor/com-lista";
import { ordenarAbertura, type CampoDaPeca, type PecaDaFolha, type BlocoDaAbertura, type DadosDoTrabalho, type Imagem, type ItemDeLista, type Resumo, type Tabela, type TipoDeTrabalho } from "../src/documento/modelo";
import {
  carregarNorma,
  comoNaNorma,
  documentoDeProva,
  documentoDoArtigo,
  imagemDoDisco,
  modeloComImagemDeFundo,
  modeloDaUniversidadeComLogo,
  normaComEstiloDoZotero,
  modeloDaPessoaCom,
  normaDoModeloDaPessoa,
  PASTA_TESTES,
  PASTA_PROVA,
  naLista,
  comoNaNormaDeAntes,
} from "./prova-lib";
import { documentoDeTeste } from "./trabalho-de-teste";
import {
  AJUSTES_DA_UNIVALI,
  AJUSTES_DO_ARTIGO,
  comApendicesEAnexos,
  comBlocoDepoisDoPrimeiroParagrafo,
  comFolhaDaUnivali,
  comImagens,
  comNaAberturaDepoisDe,
  comoArtigoEmAbnt,
  comPdfNo,
  em,
  EPIGRAFE_NO_TEXTO,
} from "./abertura-de-prova";
import { comIndiceRemissivo } from "./indice-de-prova";
import { comTrechosEmOutroIdioma } from "./idioma-de-prova";
import { comEspecies, REGRAS_DA_IDENTIFICACAO_EMBAIXO } from "./ilustracoes-de-prova";
import { citacoesDoTexto } from "../src/citacoes/motor";

export const PASTA_DO_CODIGO = join(PASTA_PROVA, "codigo");

/**
 * O conversor que os casos chamam. O gabarito do Word (scripts/word-lib.ts)
 * troca por um que guarda o documento, o modelo e as opções do caso, para
 * conferir o Word com os mesmos trabalhos do Typst.
 */
export const conversorDosCasos: { converter: typeof documentoParaTypstComLista } = { converter: documentoParaTypstComLista };
const documentoParaTypst: typeof documentoParaTypstComLista = (...args) => conversorDosCasos.converter(...args);

export interface CasoDeCodigo {
  /** Nome do arquivo do gabarito, sem o .typ. */
  nome: string;
  /** O que o caso cobre, em poucas palavras. */
  descricao: string;
  /** O código Typst que o conversor escreve hoje para o caso. */
  codigo: () => string;
}

/** O modelo (da pasta modelos/ ou o de exemplo) com as escolhas do caso e o CSL ajustado. */
const norma = (arquivo: string, ajustes: Record<string, string> = {}, idioma?: string) => carregarNorma(arquivo, ajustes, idioma);

/**
 * O código como vai para o gabarito:
 *   - o estilo CSL e os dados das referências entram no código como textos
 *     longos (bytes("...")); cada um vira a sua impressão digital (SHA-256) e o
 *     tamanho: o arquivo fica legível, e qualquer letra diferente ainda aparece;
 *   - a primeira linha (um comentário com o nome e a revisão do modelo) não
 *     entra: ela mudou quando o perfil virou modelo, e não muda nada no PDF.
 */
export function paraOGabarito(codigo: string): string {
  return codigo.replace(/^\/\/ Gerado pelo Apud .*\n/, "").replace(/bytes\("((?:[^"\\]|\\.)*)"\)/g, (todo, dentro: string) =>
    dentro.length < 500 ? todo : `bytes(<sha256 ${createHash("sha256").update(dentro).digest("hex").slice(0, 32)}, ${dentro.length} caracteres>)`,
  );
}

/**
 * Com `completo`, os casos devolvem o código inteiro, sem passar por
 * paraOGabarito: serve para montar o PDF de um caso e conferir de olho.
 */
export const comoOsCasosSaem = { completo: false };

/**
 * O código do caso. A Abertura fica só com o que a norma pede (`comoNaNorma`),
 * como num trabalho começado nela; com `tudoDaAbertura`, sai tudo o que está
 * na Abertura (o caso da paridade entre as normas).
 */
function codigo(doc: DocumentoDeAntes, arquivo: string, ajustes: Record<string, string> = {}, opcoes: OpcoesDoConversor = {}, tudoDaAbertura = false): string {
  const n = norma(arquivo, ajustes, doc.dados.idioma);
  const typst = documentoParaTypst(tudoDaAbertura ? naLista(doc, n.modelo) : comoNaNorma(doc, n.modelo), n.modelo, { ...opcoes, csl: n.csl });
  return comoOsCasosSaem.completo ? typst : paraOGabarito(typst);
}

/** Um artigo de testes/artigos, com as escolhas do autor do trabalho.json dele. */
function artigo(pasta: string) {
  const dir = join(PASTA_TESTES, "artigos", pasta);
  const trabalho = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8")) as { nome: string; tipo?: TipoDeTrabalho; norma: string; ajustes?: Record<string, string> };
  const { documento } = documentoDoArtigo(dir);
  return { documento, trabalho };
}

/** O documento de prova com outro tipo de trabalho, e a abertura mudada. */
function provaComo(mudar: (d: DocumentoDeAntes) => DocumentoDeAntes): DocumentoDeAntes {
  return mudar(structuredClone(documentoDeProva().documento));
}

/**
 * O documento de prova com a capa e a folha de rosto arrumadas como a tela da
 * 3c-2 deixa: peças movidas, texto a mais, dado escrito só aqui, exceções de
 * peça e escolhas do trabalho para todas as peças iguais.
 */
export function capaArrumada(): { documento: DocumentoDeAntes; arquivo: string; ajustes: Record<string, string> } {
  return {
    documento:
      provaComo((d) => ({
        ...d,
        abertura: {
          ...d.abertura,
          blocos: d.abertura.blocos.map((b) =>
            b.tipo === "capa"
              ? {
                  ...b,
                  faixas: {
                    topo: [
                      { tipo: "dado", campo: "instituicao", texto: "UNIVERSIDADE DO VALE DO ITAJAÍ\nEscola de Ciências da Saúde" },
                      { tipo: "dado", campo: "curso", excecoes: { "espaço antes": "1 linha", destaque: "itálico" } },
                    ],
                    meio: [
                      { tipo: "dado", campo: "titulo", excecoes: { tamanho: "14 pt", destaque: "maiúsculas, negrito" } },
                      { tipo: "dado", campo: "subtitulo" },
                      { tipo: "texto", texto: "Volume 1", excecoes: { "espaço antes": "2 linhas" } },
                    ],
                    pe: [
                      { tipo: "dado", campo: "autores", excecoes: { posição: "à direita" } },
                      { tipo: "dado", campo: "cidade", excecoes: { afastar: "sim" } },
                      { tipo: "dado", campo: "ano" },
                    ],
                  },
                }
              : b.tipo === "folhaDeRosto"
                ? {
                    ...b,
                    faixas: {
                      topo: [{ tipo: "dado", campo: "autores" }, { tipo: "dado", campo: "orientador", excecoes: { posição: "à esquerda" } }],
                      meio: [{ tipo: "dado", campo: "titulo" }, { tipo: "dado", campo: "natureza" }],
                      pe: [{ tipo: "texto", texto: "Programa de Pós-Graduação em Psicologia" }, { tipo: "dado", campo: "cidade" }, { tipo: "dado", campo: "ano" }],
                    },
                  }
                : b,
          ),
        },
      })),
    arquivo: "abnt.txt",
    ajustes: { "Abertura › Peças › Título › destaque": "negrito, itálico", "Abertura › Peças › Texto a mais › posição": "à esquerda" },
  };
}

/**
 * Põe exceções "só este" (etapa 2) em blocos do documento: o n-ésimo bloco de
 * um tipo (contando de 0) recebe as exceções dadas.
 */
function comExcecoes(
  doc: DocumentoDeAntes,
  pedidos: Array<{ tipo: "paragrafo" | "titulo"; nivel?: number; n: number; excecoes?: Record<string, string>; texto?: string }>,
): DocumentoDeAntes {
  const d = structuredClone(doc);
  for (const p of pedidos) {
    const iguais = d.blocos.filter((b) => b.tipo === p.tipo && (p.nivel === undefined || (b.tipo === "titulo" && b.nivel === p.nivel)));
    const bloco = iguais[p.n];
    if (!bloco || (bloco.tipo !== "paragrafo" && bloco.tipo !== "titulo")) throw new Error(`não achei o bloco ${p.n} do tipo ${p.tipo}`);
    if (p.excecoes) bloco.excecoes = p.excecoes;
    // Um texto novo (um título com o número escrito à mão, por exemplo).
    if (p.texto !== undefined) bloco.trechos = [{ texto: p.texto }];
  }
  return d;
}

/**
 * Põe exceções "só este" nos blocos pela posição no texto (etapa 3d: listas,
 * figuras e tabelas também). `notas` põe "só esta" na primeira nota do bloco.
 */
function comExcecoesNosBlocos(doc: DocumentoDeAntes, blocos: Record<number, Record<string, string>>, notas: Record<number, Record<string, string>> = {}): DocumentoDeAntes {
  const d = structuredClone(doc);
  for (const [i, ex] of Object.entries(blocos)) {
    const b = d.blocos[Number(i)];
    if (!b || b.tipo === "quebra" || b.tipo === "paginaEmBranco" || b.tipo === "espaco" || b.tipo === "referencias" || b.tipo === "referenciaDaObra") throw new Error(`o bloco ${i} não aceita exceções`);
    b.excecoes = ex;
  }
  for (const [i, ex] of Object.entries(notas)) {
    const b = d.blocos[Number(i)];
    const nota = b && "trechos" in b ? b.trechos.find((t) => "nota" in t) : undefined;
    if (!nota || !("nota" in nota)) throw new Error(`o bloco ${i} não tem nota`);
    nota.nota.excecoes = ex;
  }
  return d;
}

const resumoEmEspanhol: Resumo = {
  tipo: "resumo",
  idioma: "es",
  titulo: "La acogida en salud mental",
  trechos: [{ texto: "Este trabajo relata una experiencia de pasantía en un servicio de salud mental." }],
  palavrasChave: ["acogida", "salud mental"],
};

// ---------------------------------------------------------------------------
// Tabelas com células juntadas, alinhamento por célula e fio de linha (3f)

const tx = (texto: string) => (texto ? [{ texto }] : []);

/**
 *   | Região |      Atendimentos      |
 *   |        |   2025    |    2026    |
 *   | Norte  |  32 (→)   |     41     |
 *   |        |  18 (→)   |     22     |
 *   | Sul    |  27 (→)   |     30     |   ← fio embaixo
 *   | Total  |  77 (→)   |     93     |
 */
export function tabelaDeRegioes(excecoes?: Record<string, string>): Tabela {
  return {
    tipo: "tabela",
    titulo: tx("Atendimentos por região e ano"),
    fonte: tx("Registro do serviço (2026)"),
    linhas: [
      [tx("Região"), tx("Atendimentos"), []],
      [[], tx("2025"), tx("2026")],
      [tx("Norte"), tx("32"), tx("41")],
      [[], tx("18"), tx("22")],
      [tx("Sul"), tx("27"), tx("30")],
      [tx("Total"), tx("77"), tx("93")],
    ].map((l) => l.map((c) => (c.length && c[0].texto === "Total" ? [{ texto: "Total", marcas: ["negrito" as const] }] : c))),
    cabecalho: 2,
    juncoes: [
      { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
      { linha: 0, coluna: 1, linhas: 1, colunas: 2 },
      { linha: 2, coluna: 0, linhas: 2, colunas: 1 },
    ],
    alinhamentos: [2, 3, 4, 5].map((linha) => ({ linha, coluna: 1, alinhamento: "à direita" as const })),
    fios: [4],
    ...(excecoes ? { excecoes } : {}),
  };
}

/**
 * Tabela de 42 linhas que passa de página: cabeçalho em dois andares (com
 * junção para baixo e para o lado), um grupo de 6 linhas juntadas na primeira
 * coluna a cada 6 semanas (um deles atravessa a quebra de página), fios antes
 * de cada grupo e a última linha coberta por uma junção que começa acima (o fio
 * do fim tem de passar embaixo dela também).
 */
export function tabelaLongaComJuncoes(): Tabela {
  const linhas = [[tx("Mês"), tx("Semana"), tx("Atendimentos"), []], [[], [], tx("Acolhimentos"), tx("Encaminhamentos")]];
  const juncoes: Tabela["juncoes"] & object = [
    { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 1, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 2, linhas: 1, colunas: 2 },
  ];
  const fios: number[] = [];
  for (let s = 1; s <= 42; s++) {
    const comeco = (s - 1) % 6 === 0;
    linhas.push([comeco ? tx(`Mês ${(s - 1) / 6 + 1}`) : [], tx(String(s)), tx(String(10 + ((s * 7) % 9))), tx(String(1 + ((s * 5) % 4)))]);
    if (comeco) juncoes.push({ linha: linhas.length - 1, coluna: 0, linhas: 6, colunas: 1 });
    if (s % 6 === 0 && s < 42) fios.push(linhas.length - 1);
  }
  return {
    tipo: "tabela",
    titulo: tx("Acolhimentos e encaminhamentos por mês e semana"),
    fonte: tx("Registro do serviço (2026)"),
    linhas,
    cabecalho: 2,
    juncoes,
    alinhamentos: [{ linha: 0, coluna: 2, alinhamento: "centralizado" }],
    fios,
  };
}

/** Um documento curto, só com um título, um parágrafo e as tabelas. */
function comTabelas(...tabelas: Tabela[]): DocumentoDeAntes {
  const doc = documentoDeProva().documento;
  doc.blocos = [
    { tipo: "titulo", nivel: 1, trechos: tx("Tabelas") },
    { tipo: "paragrafo", trechos: tx("As tabelas abaixo juntam células, alinham algumas células à direita e têm um fio a mais.") },
    ...tabelas.flatMap((t) => [t, { tipo: "paragrafo" as const, trechos: tx("Um parágrafo depois da tabela.") }]),
  ];
  doc.referencias = [];
  return doc;
}

export const CASOS: CasoDeCodigo[] = [
  {
    nome: "prova-abnt",
    descricao: "documento de prova em ABNT, com a abertura inteira (capa, folha de rosto, resumos, sumário...)",
    codigo: () => codigo(documentoDeProva().documento, "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "prova-apa",
    descricao: "documento de prova em APA (página de título e resumos; o resto da abertura não existe na APA)",
    codigo: () => codigo(documentoDeProva().documento, "apa.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "prova-abnt-previa",
    descricao: "o mesmo da prova em ABNT, como a prévia monta (com as marcas de cada bloco)",
    codigo: () => codigo(documentoDeProva().documento, "abnt.txt", {}, { titulo: "Documento de prova", marcarBlocos: true }),
  },
  {
    nome: "artigo-univali-abnt",
    descricao: "artigo da UNIVALI (ABNT, NBR 6022), com a Abertura do .apud (o título, os autores, o resumo e o abstract no alto da primeira página), uma nota, uma tabela com a fonte e uma figura sem largura escolhida (6c)",
    codigo: () => {
      const { documento, trabalho } = artigo("univali-abnt");
      return codigo(documento, trabalho.norma, trabalho.ajustes, { titulo: trabalho.nome }, true);
    },
  },
  {
    nome: "artigo-revista-apa",
    descricao: "artigo da Psicologia Política (APA), com as três escolhas de revista e a Abertura do .apud (a página de título e os resumos em português, espanhol e inglês), uma nota, uma tabela com a fonte e uma figura sem largura escolhida (6c)",
    codigo: () => {
      const { documento, trabalho } = artigo("revista-apa");
      return codigo(documento, trabalho.norma, trabalho.ajustes, { titulo: trabalho.nome }, true);
    },
  },
  {
    nome: "tcc-abnt-faculdade",
    descricao: "TCC em ABNT com resumo em espanhol e valores de faculdade trocados (fonte, recuo, alinhamento, número embaixo...)",
    codigo: () =>
      codigo(
        provaComo((d) => ({
          ...d,
          dados: { ...d.dados, tipo: "tcc" },
          abertura: { ...d.abertura, blocos: ordenarAbertura([...d.abertura.blocos, resumoEmEspanhol]) },
        })),
        "abnt.txt",
        {
          "Texto › fonte": "Arial",
          "Texto › recuo da primeira linha": "1,5 cm",
          "Texto › alinhamento": "à esquerda",
          "Página › Número da página › posição": "canto inferior direito",
          "Títulos › Nível 2 › destaque": "negrito, sublinhado",
          "Ilustrações › posição": "à esquerda",
          "Ilustrações › espaço antes e depois": "0 linha",
          "Citação longa › espaço antes e depois": "2 linhas",
          "Ilustrações › Tabela › entrelinha": "1,5",
          "Ilustrações › Tabela › posição das indicações": "à esquerda",
          "Abertura › Sumário › ligação até a página": "nenhuma",
          "Abertura › Folha de rosto › rótulo do orientador": "Orientadora:",
          "Abertura › Resumo › Palavras-chave › espaço antes": "0 linha",
          "estilo, prenomes": "iniciais",
          "autores, quatro ou mais": "primeiro com et al.",
        },
        { titulo: "TCC de teste" },
      ),
  },
  {
    nome: "artigo-abnt-numero-no-centro",
    descricao: "artigo da UNIVALI (ABNT) com o número da página no centro, embaixo",
    codigo: () => {
      const { documento, trabalho } = artigo("univali-abnt");
      return codigo(documento, trabalho.norma, { "Página › Número da página › posição": "centro inferior" }, { titulo: trabalho.nome });
    },
  },
  {
    nome: "artigo-apa-sem-identificacao",
    descricao: "documento de prova como artigo APA (modo profissional), sem identificação, Arial 11 e tabela em espaço simples",
    codigo: () =>
      codigo(
        provaComo((d) => ({ ...d, dados: { ...d.dados, tipo: "artigo" }, abertura: { ...d.abertura, semIdentificacao: true } })),
        "apa.txt",
        {
          "Texto › fonte e tamanho": "Arial 11 pt",
          "Ilustrações › Tabela › entrelinha": "simples",
          "Página › Número da página › distância vertical": "1,5 cm",
          "estilo, prenomes": "por extenso",
        },
        { titulo: "Artigo de teste" },
      ),
  },
  {
    nome: "excecoes-abnt",
    descricao:
      "artigo da UNIVALI (ABNT) com exceções “só este” em parágrafos e títulos (sem número, sem maiúsculas, página nova mesmo em artigo), um número escrito à mão e o Parágrafo à esquerda para todos (etapa 2)",
    codigo: () => {
      const { documento, trabalho } = artigo("univali-abnt");
      const doc = comExcecoes(documento, [
        { tipo: "titulo", nivel: 1, n: 0, excecoes: { posição: "centralizado", destaque: "itálico" } },
        { tipo: "titulo", nivel: 2, n: 1, excecoes: { destaque: "negrito, sublinhado" } },
        { tipo: "paragrafo", n: 1, excecoes: { alinhamento: "centralizado", entrelinha: "simples" } },
        { tipo: "paragrafo", n: 2, excecoes: { "recuo da primeira linha": "nenhum" } },
        { tipo: "paragrafo", n: 3, excecoes: { alinhamento: "justificado" } },
        { tipo: "paragrafo", n: 4, excecoes: { alinhamento: "à direita", entrelinha: "duplo" } },
        // 2b: títulos automáticos. "Metodologia" com o número escrito à mão (sai uma vez só, o do Apud).
        { tipo: "titulo", nivel: 1, n: 1, texto: "2 Metodologia" },
        { tipo: "titulo", nivel: 1, n: 2, excecoes: { "numerar sozinho": "não" } },
        { tipo: "titulo", nivel: 2, n: 0, excecoes: { "maiúsculas sozinho": "não" } },
        { tipo: "titulo", nivel: 1, n: 3, excecoes: { "página nova": "sim" } },
      ]);
      return codigo(doc, trabalho.norma, { ...trabalho.ajustes, "Parágrafo › alinhamento": "à esquerda" }, { titulo: trabalho.nome });
    },
  },
  {
    nome: "excecoes-apa",
    descricao: "documento de prova em APA com exceções: títulos de nível 4 (um deles na mesma linha do texto), título de nível 1 à esquerda e parágrafo sem recuo (etapa 2)",
    codigo: () =>
      codigo(
        comExcecoes(documentoDeProva().documento, [
          { tipo: "titulo", nivel: 4, n: 0, excecoes: { destaque: "itálico" } },
          { tipo: "titulo", nivel: 4, n: 1, excecoes: { destaque: "sublinhado" } },
          { tipo: "titulo", nivel: 1, n: 1, excecoes: { posição: "à esquerda" } },
          { tipo: "paragrafo", n: 0, excecoes: { "recuo da primeira linha": "nenhum" } },
        ]),
        "apa.txt",
        {},
        { titulo: "Documento de prova" },
      ),
  },
  {
    nome: "excecoes-dos-blocos-abnt",
    descricao:
      "documento de prova em ABNT com “só este” nos blocos da etapa 3d (lista, figura, tabela, nota), um Título 2 com destaque próprio que aparece assim no sumário e a Citação longa à esquerda para todas",
    codigo: () =>
      codigo(
        comExcecoesNosBlocos(
          documentoDeProva().documento,
          {
            3: { "marcador sem sequência": "•", "recuo à esquerda": "2 cm", entrelinha: "simples" },
            5: { destaque: "negrito", "maiúsculas sozinho": "não" },
            11: { posição: "à esquerda", "espaço depois": "nenhuma" },
            14: { tamanho: "10 pt", fios: "todos os fios", "alinhamento das células": "à esquerda" },
          },
          { 6: { tamanho: "8 pt", entrelinha: "1,5" } },
        ),
        "abnt.txt",
        { "Citação longa › alinhamento": "à esquerda" },
        { titulo: "Documento de prova" },
      ),
  },
  {
    nome: "capa-arrumada-abnt",
    descricao:
      "documento de prova em ABNT com a capa e a folha de rosto arrumadas pela tela (3c-2): peças movidas entre as faixas, texto a mais, instituição escrita só aqui, formas “só esta peça” e a forma de algumas peças para todos",
    codigo: () => {
      const c = capaArrumada();
      return codigo(c.documento, c.arquivo, c.ajustes, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "capa-com-logo-abnt",
    descricao:
      "a capa arrumada com a logo do trabalho (3c-2b): na capa, no alto do Topo e centralizada, com 2,5 cm só nela; na folha de rosto, a mesma imagem à esquerda, no Pé, afastada",
    codigo: () => {
      const c = capaArrumada();
      const logo = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "logo-universidade.png"), "logo-universidade.png");
      const doc = c.documento;
      doc.imagens = [...doc.imagens, logo];
      for (const b of doc.abertura.blocos) {
        if (b.tipo === "capa" && "faixas" in b && b.faixas) b.faixas.topo.unshift({ tipo: "logo", imagem: logo.id, excecoes: { largura: "2,5 cm" } });
        if (b.tipo === "folhaDeRosto" && "faixas" in b && b.faixas) b.faixas.pe.unshift({ tipo: "logo", imagem: logo.id, excecoes: { posição: "à esquerda", afastar: "sim" } });
      }
      return codigo(doc, c.arquivo, c.ajustes, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "tabela-com-juncoes-abnt",
    descricao:
      "tabelas com células juntadas (3f) em ABNT: cabeçalho em dois andares, uma junção no corpo, números à direita, “Total” em negrito e um fio embaixo de uma linha; a segunda com todos os fios (“só esta”)",
    codigo: () => codigo(comTabelas(tabelaDeRegioes(), tabelaDeRegioes({ fios: "todos os fios" })), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "tabela-com-juncoes-apa",
    descricao: "a mesma tabela com células juntadas, alinhamentos e fio (3f) em APA, na largura do texto",
    codigo: () => codigo(comTabelas(tabelaDeRegioes()), "apa.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "tabela-longa-com-juncoes-abnt",
    descricao:
      "tabela longa do IBGE (3f) com junções no cabeçalho que se repete e no corpo (uma atravessa a quebra de página), fios a cada grupo e a última linha coberta por uma junção de cima",
    codigo: () => codigo(comTabelas(tabelaLongaComJuncoes()), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "partes-do-trabalho-abnt",
    descricao:
      "o trabalho de teste (3g) em ABNT: referências cruzadas (uma sem alvo), lista de ilustrações e de tabelas com a página, referências em página nova, glossário em ordem alfabética, dois apêndices (um com título e tabela dentro) e um anexo, no sumário",
    codigo: () => codigo(documentoDeTesteDa3g(), "abnt.txt", {}, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "partes-do-trabalho-apa",
    descricao: "o trabalho de teste (3g) em APA: “Apêndice A” e o título na linha de baixo, “Anexo” sem letra (um só), tudo numerado como Figura, sem as listas da ABNT",
    codigo: () => codigo(documentoDeTesteDa3g(), "apa.txt", {}, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "ficha-pagina-inteira-abnt",
    descricao:
      "documento de prova em ABNT com a ficha catalográfica (3h) logo depois da folha de rosto: a ficha da biblioteca já numa página A4 inteira, por cima das margens, e a página contada (“contada: sim”, ajustável)",
    codigo: () => {
      const doc = documentoDeProva().documento;
      const ficha = { ...imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "ficha-catalografica.png"), "ficha-catalografica.png"), largura: 2100, altura: 2970 };
      doc.imagens = [...doc.imagens, ficha];
      doc.abertura = { ...doc.abertura, blocos: ordenarAbertura([...doc.abertura.blocos, { tipo: "fichaCatalografica", imagem: ficha.id }]) };
      return codigo(doc, "abnt.txt", { "Abertura › Ficha catalográfica › contada": "sim" }, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "apa-profissional",
    descricao:
      "documento de prova como artigo APA no modo profissional (3h): título curto no cabeçalho, em maiúsculas; página de título arrumada (logo no Topo com 2,5 cm, texto a mais no Meio, a afiliação à esquerda “só esta”) e a nota do autor no Pé, com as quatro partes",
    codigo: () => {
      const doc = documentoDeProva().documento;
      const logo = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "logo-universidade.png"), "logo-universidade.png");
      doc.imagens = [...doc.imagens, logo];
      doc.dados = {
        ...doc.dados,
        tipo: "artigo",
        tituloCurto: "Acolhimento em saúde mental",
        notaDoAutor: {
          orcid: "Ana Souza https://orcid.org/0000-0000-0000-0001",
          vinculo: "Ana Souza está agora no Departamento de Psicologia da Universidade Exemplo.",
          declaracoes: "Não há conflitos de interesse a declarar.",
          contato: "Correspondência sobre este artigo: Ana Souza, ana@exemplo.com.",
        },
      };
      doc.abertura = {
        ...doc.abertura,
        blocos: [
          {
            tipo: "paginaDeTitulo",
            faixas: {
              topo: [
                { tipo: "logo", imagem: logo.id, excecoes: { largura: "2,5 cm" } },
                { tipo: "dado", campo: "titulo", excecoes: { "espaço antes": "2 linhas" } },
                { tipo: "dado", campo: "subtitulo" },
                { tipo: "dado", campo: "autores" },
                { tipo: "dado", campo: "afiliacao", excecoes: { posição: "à esquerda" } },
              ],
              meio: [{ tipo: "texto", texto: "Artigo submetido à Revista de Teste" }],
              pe: [{ tipo: "dado", campo: "notaDoAutor" }],
            },
          },
          ...doc.abertura.blocos.filter((b) => b.tipo === "resumo"),
        ],
      };
      return codigo(doc, "apa.txt", {}, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "exemplo-universidade",
    descricao: "documento de prova com o modelo de exemplo de uma universidade (herda da ABNT)",
    codigo: () => codigo(documentoDeProva().documento, "abnt-universidade-exemplo.txt", {}, { titulo: "Documento de prova" }),
  },
  // Etapa 3j: a Abertura completa.
  {
    nome: "folha-de-aprovacao-abnt",
    descricao:
      "documento de prova como TCC em ABNT com a folha de aprovação (3j) nas faixas do modelo: autor; título, natureza e a data da aprovação; a banca com a orientadora (nome do campo Orientador), uma coorientadora e um membro externo, cada um com a linha da assinatura",
    codigo: () => {
      const doc = provaComAbertura({ tipo: "folhaDeAprovacao" });
      doc.dados = { ...doc.dados, ...BANCA_DE_TESTE };
      return codigo(doc, "abnt.txt", {}, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "folha-de-aprovacao-sem-data-abnt",
    descricao:
      "a folha de aprovação (3j) arrumada, ainda sem a data (sai o espaço para preencher à mão), com a banca à esquerda “só esta”, lado a lado com o rótulo em maiúsculas e a função entre parênteses para todos",
    codigo: () => {
      const doc = provaComAbertura({
        tipo: "folhaDeAprovacao",
        faixas: {
          topo: [{ tipo: "dado", campo: "autores" }],
          meio: [{ tipo: "dado", campo: "titulo" }, { tipo: "dado", campo: "subtitulo" }, { tipo: "dado", campo: "natureza" }, { tipo: "dado", campo: "dataDeAprovacao", excecoes: { posição: "à esquerda" } }],
          pe: [{ tipo: "dado", campo: "banca", excecoes: { posição: "à esquerda", tamanho: "11 pt" } }],
        },
      });
      // A orientadora com a função escrita (a do modelo, entre parênteses, ficaria “(Orientador(a))”).
      doc.dados = { ...doc.dados, banca: BANCA_DE_TESTE.banca!.map((m, i) => (i === 0 ? { ...m, funcao: "Orientadora" } : m)) };
      return codigo(
        doc,
        "abnt.txt",
        { "Abertura › Peças › Banca › separador da função": "entre parênteses", "Abertura › Peças › Banca › destaque do rótulo": "maiúsculas, negrito" },
        { titulo: "Documento de prova" },
      );
    },
  },
  {
    nome: "errata-abnt",
    descricao: "documento de prova como TCC em ABNT com a errata (3j) logo depois da folha de rosto: ERRATA, a referência do trabalho e a tabela Folha, Linha, Onde se lê, Leia-se (uma linha em branco não sai)",
    codigo: () => codigo(provaComAbertura(ERRATA_DE_TESTE), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "listas-de-siglas-e-simbolos-abnt",
    descricao:
      "documento de prova como TCC em ABNT com a lista de abreviaturas e siglas (3j) em ordem alfabética e a de símbolos na ordem em que a pessoa escreveu, esta na mesma página da anterior (“só esta”), com o símbolo em itálico",
    codigo: () => {
      const [siglas, simbolos] = LISTAS_DE_TESTE;
      return codigo(provaComAbertura(siglas, { ...simbolos, excecoes: { "página nova": "não" } } as BlocoDaAbertura), "abnt.txt", {}, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "resumo-em-outro-idioma-apa",
    descricao:
      "documento de prova em APA com um resumo em “Outro idioma…” (3j), com o título e o rótulo das palavras-chave escritos pela pessoa, e o título repetido no começo do texto tirado “só este” (decisão 19)",
    codigo: () => {
      const doc = documentoDeProva().documento;
      doc.abertura = {
        ...doc.abertura,
        blocos: [
          ...doc.abertura.blocos,
          { tipo: "resumo", idioma: "outro", rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:", trechos: [{ texto: "Отчёт о стажировке в центре психосоциальной помощи." }], palavrasChave: ["психология", "стажировка"] },
        ],
      };
      doc.tituloRepetido = { excecoes: { "repetir no começo do texto": "não" } };
      return codigo(doc, "apa.txt", {}, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "citacao-longa-tamanho-apa",
    descricao:
      "documento de prova em APA com o tamanho da citação longa, da tabela e da fonte e nota mudados em “Todos os iguais” (3j-1: o par fonte e tamanho do Texto não trava mais o tamanho de quem só herda dele)",
    codigo: () =>
      codigo(
        documentoDeProva().documento,
        "apa.txt",
        { "Citação longa › tamanho": "10 pt", "Ilustrações › Tabela › tamanho": "10 pt", "Ilustrações › Fonte e nota › tamanho": "10 pt" },
        { titulo: "Documento de prova" },
      ),
  },
  // Etapa 3k-1a: a página impressa e a numeração. Os casos de cima não mudam (o gabarito antigo é o teste de que os
  // trabalhos que não usam o novo saem iguais); estes ficam no fim.
  {
    nome: "numeracao-em-partes-abnt",
    descricao:
      "o trabalho de teste (3k-1a) em ABNT com a numeração em partes: romanos minúsculos antes do texto (a contagem desde a folha de rosto e o número aparecendo desde a primeira página contada) e arábicos no texto, recomeçando em 1; no sumário e nas listas, a página sai nos algarismos da parte",
    codigo: () =>
      codigo(
        documentoDeTesteDa3g(),
        "abnt.txt",
        {
          "Página › Número da página › mostrar desde": "primeira página contada",
          "Página › Número da página › Antes do texto › algarismos": "romanos minúsculos",
          "Página › Número da página › No texto › algarismos": "arábicos",
          "Página › Número da página › No texto › contagem": "recomeça em 1",
        },
        { titulo: "Trabalho de teste do Apud" },
      ),
  },
  {
    nome: "frente-e-verso-abnt",
    descricao:
      "o trabalho de teste (3k-1a) em ABNT impresso em frente e verso: margens interna e externa trocando de lado no verso, o número do verso na esquerda, a seção primária em página ímpar (com a folha em branco quando precisa) e o fim das partes da abertura em página ímpar",
    codigo: () => codigo(documentoDeTesteDa3g(), "abnt.txt", { "Página › impressão": "frente e verso" }, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "carta-e-hifenizacao-apa",
    descricao: "documento de prova em APA no papel Carta (21,59 × 27,94 cm) e com a hifenização ligada para o documento inteiro (3k-1a)",
    codigo: () => codigo(documentoDeProva().documento, "apa.txt", { "Página › papel": "Carta", "Texto › hifenização": "sim" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "titulos-romanos-e-figuras-por-capitulo-abnt",
    descricao:
      "o trabalho de teste (3k-1a) em ABNT com o número dos títulos em romanos e ponto depois (I., I.1) e as figuras e tabelas numeradas por capítulo (Figura 1.1, e A.1 nos apêndices); o sumário até o nível 2 e a data numérica na capa",
    codigo: () =>
      codigo(
        documentoDeTesteDa3g(),
        "abnt.txt",
        {
          "Títulos › forma do número": "romanos",
          "Títulos › ponto depois do número": "sim",
          "Ilustrações › numeração": "por capítulo",
          "Abertura › Sumário › níveis": "2 níveis",
          "Abertura › formato da data": "numérico",
        },
        { titulo: "Trabalho de teste do Apud" },
      ),
  },
  // Etapa 3k-1b: os autores com várias afiliações e as marcas do MLA. Os casos de cima não mudam: nenhum tem a
  // lista de afiliações, e o modelo de todos ocupa a página de título inteira, sem o sobrenome no cabeçalho.
  {
    nome: "afiliacoes-apa-profissional",
    descricao:
      "documento de prova como artigo APA no modo profissional (3k-1b) com três autores e duas afiliações: os números sobrescritos depois dos nomes (Ana Beatriz Souza¹, Carlos Eduardo Lima¹˒² e Joana Prado²) e cada afiliação numa linha, com o número na frente",
    codigo: () => {
      const doc = provaComo((d) => ({ ...d, dados: { ...d.dados, ...AFILIACOES_DE_TESTE, tipo: "artigo", tituloCurto: "Acolhimento em saúde mental" } }));
      return codigo(doc, "apa.txt", {}, { titulo: "Documento de prova" });
    },
  },
  {
    nome: "afiliacoes-em-nota-abnt",
    descricao:
      "o documento de prova como artigo em ABNT com a página de título no alto do texto (3k-1b, o bloco de abertura de um artigo): o título, os autores com a chamada da afiliação (*, †) e as afiliações nas notas de rodapé (NBR 6022); o segundo autor da mesma afiliação repete a chamada; as notas do texto continuam começando em 1",
    codigo: () => {
      const doc = provaComo((d) => ({
        ...d,
        dados: { ...d.dados, ...AFILIACOES_DE_TESTE, tipo: "artigo" },
        abertura: {
          ...d.abertura,
          blocos: [{ tipo: "paginaDeTitulo", faixas: { topo: [{ tipo: "dado", campo: "titulo" }, { tipo: "dado", campo: "subtitulo" }, { tipo: "dado", campo: "autores" }, { tipo: "dado", campo: "afiliacao" }], meio: [], pe: [] } }],
        },
      }));
      return codigo(doc, "abnt.txt", { "Abertura › Página de título › ocupa uma página própria": "não" }, { titulo: "Documento de prova" }, true);
    },
  },
  {
    nome: "marcas-do-mla-apa",
    descricao:
      "o documento de prova em APA com as duas marcas do MLA ligadas (3k-1b): o sobrenome do autor antes do número no cabeçalho (Souza 1) e a identificação no alto da primeira página (nome, professor, disciplina e data, à esquerda, e o título centralizado logo abaixo), com o texto começando na mesma página (o título não se repete), no papel Carta",
    codigo: () => {
      const peca = (campo: CampoDaPeca, excecoes: Record<string, string>): PecaDaFolha => ({ tipo: "dado", campo, excecoes });
      const topo: PecaDaFolha[] = [
        peca("autores", { posição: "à esquerda", "espaço antes": "0 linha" }),
        peca("orientador", { posição: "à esquerda" }),
        peca("disciplina", { posição: "à esquerda" }),
        peca("dataDeEntrega", { posição: "à esquerda" }),
        peca("titulo", { "espaço antes": "0 linha", destaque: "normal" }),
        peca("subtitulo", { destaque: "normal" }),
      ];
      const doc = provaComo((d) => ({
        ...d,
        dados: { ...d.dados, autores: ["Ana Beatriz Souza"] },
        abertura: { ...d.abertura, blocos: [{ tipo: "paginaDeTitulo", faixas: { topo, meio: [], pe: [] } }] },
      }));
      return codigo(
        doc,
        "apa.txt",
        {
          "Página › papel": "Carta",
          "Página › Cabeçalho › sobrenome do autor": "antes do número",
          "Abertura › Página de título › ocupa uma página própria": "não",
        },
        { titulo: "Documento de prova" },
        true,
      );
    },
  },
  {
    nome: "tabelas-por-dentro-abnt",
    descricao:
      "o trabalho de teste (3l-1) em ABNT: o Quadro feito como tabela (contado com o quadro feito como imagem, na lista de ilustrações, com todos os fios e as colunas de 30% e 70%) e a tabela longa com a largura de cada coluna (85% da largura do texto, no meio, também na página seguinte, com o “(continua)”)",
    codigo: () => codigo(documentoDeTesteDa3l(), "abnt.txt", {}, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "tabelas-por-dentro-apa",
    descricao:
      "o trabalho de teste (3l-1) em APA: o Quadro feito como tabela sai como Tabela (a APA não tem quadro), contado com as tabelas e com todos os fios; a tabela longa com 85% da largura do texto, no meio, com o título na largura do texto",
    codigo: () => codigo(documentoDeTesteDa3l(), "apa.txt", {}, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "tabelas-por-dentro-a-esquerda-apa",
    descricao: "o trabalho de teste (3l-1) em APA com as ilustrações à esquerda: a tabela longa com 85% da largura do texto fica encostada na margem esquerda",
    codigo: () => codigo(documentoDeTesteDa3l(), "apa.txt", { "Ilustrações › posição": "à esquerda" }, { titulo: "Trabalho de teste do Apud" }),
  },
  // Etapa 3m-1: escrever com fluidez.
  {
    nome: "fluidez-abnt",
    descricao:
      "o trabalho de teste (3m-1) em ABNT: a citação da Lei 10.216 em três parágrafos, no mesmo bloco recuado, sem recuo de parágrafo (a NBR 10520 não trata), com o ponto depois da chamada no último; um Espaço de 2 linhas entre dois parágrafos (somado ao espaço de sempre); a alínea b) com um parágrafo seguinte, sem marcador, alinhado com o texto",
    codigo: () => codigo(documentoDeTesteDa3m(), "abnt.txt", {}, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "fluidez-apa",
    descricao:
      "o trabalho de teste (3m-1) em APA: a citação em bloco da lei em três parágrafos, o primeiro sem recuo e os seguintes com mais 1,27 cm na primeira linha (APA 7, 8.27), com o ponto antes da chamada; o Espaço de 2 linhas de espaço duplo; o item 2 com um parágrafo seguinte",
    codigo: () => codigo(documentoDeTesteDa3m(), "apa.txt", {}, { titulo: "Trabalho de teste do Apud" }),
  },
  {
    nome: "fluidez-recuo-ajustado-abnt",
    descricao: "a citação da lei em ABNT com o recuo dos parágrafos seguintes mudado para 1,25 cm (ajustável): só os parágrafos do segundo em diante entram",
    codigo: () => codigo(documentoDeTesteDa3m(), "abnt.txt", { "Citação longa › recuo dos parágrafos seguintes": "1,25 cm" }, { titulo: "Trabalho de teste do Apud" }),
  },
  // Etapa 4a-1 (decisão 18): os espaços também em pontos e meia linha.
  {
    nome: "espacos-em-pontos-e-meia-linha-abnt",
    descricao:
      "o trabalho de teste (4a-1) em ABNT com os espaços em pontos e meia linha: o Espaço de meia linha no lugar do de 2 linhas e um de 12 pt antes da lista; 6 pt antes dos títulos e meia linha depois; a citação longa com 6 pt antes e depois; meia linha entre as referências (de espaço simples)",
    codigo: () =>
      codigo(
        documentoComEspacosDa4a1(),
        "abnt.txt",
        {
          "Títulos › espaço antes": "6 pt",
          "Títulos › espaço depois": "meia linha",
          "Citação longa › espaço antes": "6 pt",
          "Citação longa › espaço depois": "6 pt",
          "Lista de referências › espaço entre as referências": "meia linha",
        },
        { titulo: "Trabalho de teste do Apud" },
      ),
  },
  {
    nome: "espacos-em-pontos-e-meia-linha-apa",
    descricao: "o mesmo trabalho (4a-1) em APA: o Espaço de meia linha de espaço duplo e o de 12 pt; 6 pt entre as referências, somados ao espaço duplo",
    codigo: () => codigo(documentoComEspacosDa4a1(), "apa.txt", { "Lista de referências › espaço entre as referências": "6 pt" }, { titulo: "Trabalho de teste do Apud" }),
  },
  // Etapa 4a-2 (decisão 12): a peça trocável das citações.
  {
    nome: "prova-abnt-com-citacoes-da-apa",
    descricao:
      "o documento de prova no modelo de exemplo “ABNT com citações da APA” (modelos/exemplos): a página, a abertura, os títulos e a citação longa da ABNT; as chamadas em autor e data da APA, “(Silva, 2019, p. 15)”, e a lista pelo apa.csl, com o recuo de 1,27 cm, a entrelinha dupla e sem linha em branco entre as referências; o título da lista, REFERÊNCIAS, escrito no próprio modelo",
    codigo: () => codigo(documentoDeProva().documento, "abnt-com-citacoes-da-apa.txt", {}, { titulo: "Documento de prova" }),
  },
  // Etapa 4a-3 (decisões 9, 10 e 17): o estilo CSL importado de uma revista.
  {
    nome: "prova-estilo-importado-dependente",
    descricao:
      "o documento de prova num modelo da pessoa feito a partir da APA, com o estilo da Revista Brasileira de Ciências do Esporte importado do Zotero (um dependente, montado pelo pai, Elsevier NLM/Vancouver autor e data): a forma da página é a da APA; a lista vem do estilo da revista, sem recuo (o estilo não pede), com os dados como o Zotero os daria; desde a 4a-3b, as citações no texto também vêm do estilo, “(Silva, 2019, p. 15)”, com o apud, o grifo e a tradução do Apud",
    codigo: () => codigoComEstiloImportado("apa.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl"),
  },
  {
    nome: "prova-estilo-importado-numerico",
    descricao:
      "o documento de prova num modelo da pessoa feito a partir da ABNT, com o estilo dos Arquivos Brasileiros de Cardiologia importado do Zotero (um dependente do Vancouver, numérico): as citações vêm do estilo, “(1)”, com o grifo e o apud do Apud; na citação com o autor no texto, o nome vem do Apud, “Lima, Costa e Reis (2)”; a lista na ordem das citações, numerada, sem recuo (4a-3b)",
    codigo: () => codigoComEstiloImportado("abnt.txt", "dependentes/arquivos-brasileiros-de-cardiologia.csl", "nlm-citation-sequence.csl"),
  },
  {
    nome: "logo-do-modelo-abnt",
    descricao:
      "o documento de prova num modelo da pessoa feito a partir da ABNT com os dados da instituição (4a-4, decisão 5): a logo que o modelo traz sai no alto da capa, antes da instituição, com a largura do modelo (3 cm); o trabalho não tem a imagem, ela vem do modelo",
    codigo: () => codigoComModeloDaPessoa(modeloDaUniversidadeComLogo()),
  },
  {
    nome: "prova-estilo-importado-com-mudancas",
    descricao:
      "o documento de prova num modelo da pessoa feito a partir da ABNT, com o estilo da APA do Zotero importado e as cinco mudanças por cima pedidas pelo modelo: o et al. na lista a partir de 3 autores, os prenomes por extenso, “e” antes do último autor, o sobrenome em maiúsculas e as palavras (“In” vira “Em”); a lista com o recuo de 1,27 cm que o estilo pede; desde a 4a-3b, as citações no texto vêm da APA do Zotero, sem as mudanças da lista, “(J. P. Silva, 2019, p. 15)”",
    codigo: () =>
      codigoComEstiloImportado("abnt.txt", "apa.csl", undefined, {
        "estilo, et al. na lista": "a partir de 3 autores",
        "estilo, prenomes": "por extenso",
        "estilo, antes do último autor": "e",
        "estilo, sobrenome": "maiúsculas",
        "estilo, in": "Em",
      }),
  },
  // Etapa 5c (pedidos do uso e NBR 10520:2023, 6.1.5).
  {
    nome: "formas-do-autor-e-forma-da-lista-abnt",
    descricao:
      "o documento de prova em ABNT com o que a 5c acrescentou: a citação com o autor no texto só com o ano, “(2018)”, e com o nome completo, “Eva Dias e Ivo Lopes (2025, p. 4)”; dois autores Silva do mesmo ano com o autor no texto, com a inicial antes do sobrenome, como o exemplo 4 da NBR 10520:2023 (6.1.5), “J. Silva (2021)”; a lista de referências com a forma própria, em Arial 10 pt e justificada",
    codigo: () => codigo(provaDa5c(), "abnt.txt", { "Lista de referências › fonte": "Arial", "Lista de referências › tamanho": "10 pt", "Lista de referências › alinhamento": "justificado" }, { titulo: "Documento de prova" }),
  },
  // Etapa 5d-1a (decisão 6; ideias 24 e 31 da decisão 37).
  {
    nome: "texto-livre-apud-cadastrado-e-a-mao-abnt",
    descricao:
      "o documento de prova em ABNT com o que a 5d-1a acrescentou: o texto livre antes e depois da obra, “(cf. Silva, 2019, p. 15, grifos no original)”, também com o autor no texto, “ver também Alves (2022, p. 40)”; a obra original do apud cadastrada e, com a escolha “também a obra original”, na lista; uma citação escrita à mão, “(Souza, 2020a, 2020b, passim)”",
    codigo: () => codigo(provaDa5d(), "abnt.txt", { "citação de citação, nas referências": "também a obra original" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "texto-livre-apud-cadastrado-e-a-mao-estilo-importado",
    descricao:
      "o mesmo documento num estilo importado do Zotero (a revista brasileira, dependente do Elsevier autor e data): o texto livre vai ao processador como o prefixo e o sufixo do CSL; a obra original cadastrada, escrita pelo Apud, entra na lista do processador como obra não citada; a citação à mão fica, comparada com o que o processador monta",
    codigo: () => {
      const n = normaComEstiloDoZotero("abnt.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl", {
        "citação de citação, nas referências": "também a obra original",
      });
      const typst = documentoParaTypst(comoNaNorma(provaDa5d(), n.modelo), n.modelo, { titulo: "Documento de prova", csl: n.csl });
      return comoOsCasosSaem.completo ? typst : paraOGabarito(typst);
    },
  },
  // Etapa 5d-1b (decisões 6 e 15; ideias 24 e 32 da decisão 37).
  {
    nome: "lista-por-capitulo-abnt",
    descricao:
      "o documento de prova em ABNT com a lista ao fim de cada capítulo: um bloco da lista no fim da Introdução e do Desenvolvimento, e o do fim do trabalho com as Considerações finais; cada lista com as obras citadas no capítulo, sem página nova e fora do sumário",
    codigo: () => codigo(provaPorCapitulo(), "abnt.txt", { "Lista de referências › listas": "ao fim de cada capítulo" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "obras-sem-citacao-e-lista-a-mao-abnt",
    descricao:
      "o documento de prova em ABNT com as obras que entram sem citação (uma “nas referências” e duas consultadas, na lista separada “Obras consultadas”) e, no bloco da lista, duas referências escritas à mão e movidas (uma para o começo da lista, outra para o começo das consultadas; desde a 5d-3, só a escrita à mão se move)",
    codigo: () => codigo(provaDa5d1b(), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "ordem-pelo-ano-abnt",
    descricao: "o documento de prova em ABNT com a lista de referências pelo ano, da mais nova (5d-3); as obras do mesmo autor e ano continuam na ordem das letras das citações",
    codigo: () => codigo(documentoDeProva().documento, "abnt.txt", { "Lista de referências › ordem": "pelo ano, da mais nova" }, { titulo: "Documento de prova" }),
  },
  // Etapa 14c: a citação e a referência cruzada dentro da nota de rodapé.
  {
    nome: "nota-com-citacao-abnt",
    descricao:
      "o documento de prova em ABNT com uma citação e uma referência cruzada para a tabela dentro da primeira nota de rodapé, que tem “só esta” (14c): a citação sai como no texto, e a etiqueta da tabela entra",
    codigo: () => codigo(comExcecoesNosBlocos(provaComCitacaoNaNota(), {}, { 6: { tamanho: "9 pt" } }), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "nota-com-citacao-numerica-sobrescrita-abnt",
    descricao:
      "o mesmo, na ABNT numérica com o número sobrescrito (14c): a citação da nota ganha o número no ponto da nota, colado na palavra, e as do texto depois dela seguem a conta",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" }, { titulo: "Documento de prova" }),
  },
  // Etapa 14d-1: o sistema de notas da ABNT e a obra original do apud em nota.
  {
    nome: "nota-automatica-abnt",
    descricao:
      "o documento de prova com a citação na nota, na ABNT em notas (14d-1): cada chamada vira uma nota com a referência completa na primeira vez e a forma curta depois, numa conta só com as notas da pessoa; a citação de dentro da nota sai na forma de nota, no lugar",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "notas" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "original-do-apud-em-nota-abnt",
    descricao:
      "o documento de prova da 5d-1a (com a obra original do apud cadastrada, Freud, 1915) em ABNT autor-data e a obra original em nota de rodapé (14d-1): a chamada fica como era e ganha uma nota com a referência completa da original, que fica fora da lista",
    codigo: () => codigo(provaDa5d(), "abnt.txt", { "citação de citação, nas referências": "a obra original em nota de rodapé" }, { titulo: "Documento de prova" }),
  },
  // Etapa 14d-2: as expressões latinas, a numeração e o lugar das notas.
  {
    nome: "nota-automatica-latinas-abnt",
    descricao:
      "o documento de prova com a citação na nota, na ABNT em notas com as expressões latinas (14d-2): a nota que pode levar Ibid., Id., op. cit. ou loc. cit. escolhe pela página, entre a latina e a forma curta, e as notas levam a etiqueta <apud-nota-N>",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "notas-por-capitulo-abnt",
    descricao: "o documento de prova na ABNT em notas, com a numeração que recomeça a cada capítulo (14d-2): a contagem das notas volta a zero antes de cada título de nível 1",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "notas", "Nota de rodapé › numeração das notas": "recomeça a cada capítulo" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "notas-por-pagina",
    descricao: "o documento de prova em notas, com a numeração que recomeça a cada página (14d-2; fora da ABNT, que pede a contínua): o cabeçalho da página zera a contagem",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "notas", "Nota de rodapé › numeração das notas": "recomeça a cada página" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "notas-de-fim-capitulo-abnt",
    descricao: "o documento de prova na ABNT em notas, com as notas no fim de cada capítulo (14d-2): a marca sobrescrita no texto, e as notas antes do título seguinte de nível 1, com o título sem número fora do sumário",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "notas", "Nota de rodapé › lugar das notas": "no fim de cada capítulo" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "notas-de-fim-trabalho-abnt",
    descricao: "o documento de prova na ABNT em notas, com as notas no fim do trabalho (14d-2): as notas antes da lista de referências, com o título no sumário e a página nova das referências",
    codigo: () => codigo(provaComCitacaoNaNota(), "abnt.txt", { "sistema de chamada": "notas", "Nota de rodapé › lugar das notas": "no fim do trabalho" }, { titulo: "Documento de prova" }),
  },
  // 3n-1a: a página.
  {
    nome: "numeracao-das-linhas-abnt",
    descricao:
      "o documento de prova em ABNT com a numeração das linhas (3n-1a, ideia 4): do texto em diante (a Abertura não leva número), recomeçando a cada página, do lado direito, no tamanho do número da página; as notas de rodapé não levam número",
    codigo: () =>
      codigo(
        documentoDeProva().documento,
        "abnt.txt",
        { "Página › numeração das linhas": "sim", "Página › numeração das linhas, contagem": "a cada página", "Página › numeração das linhas, lado": "direito" },
        { titulo: "Documento de prova" },
      ),
  },
  {
    nome: "titulo-da-secao-no-cabecalho-apa",
    descricao:
      "o documento de prova em APA com o título curto sempre no cabeçalho e o título da seção (3n-1a, ideia 21): o título do capítulo (nível 1, no sumário) em que a página está, depois do título curto (“TÍTULO CURTO – Seção”); na página em que um capítulo começa, o dele; antes do primeiro capítulo, só o título curto",
    codigo: () => codigo(documentoDeProva().documento, "apa.txt", { "Página › Cabeçalho › título curto": "sempre", "Página › Cabeçalho › título da seção": "sim" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "imagem-de-fundo-abnt",
    descricao:
      "o documento de prova num modelo da pessoa feito a partir da ABNT com a imagem de fundo (3n-1a, ideia 25): o papel timbrado em todas as páginas, na página inteira, atrás do texto; a imagem vem do modelo, como a logo",
    codigo: () => codigoComModeloDaPessoa(modeloComImagemDeFundo(), { "Página › imagem de fundo": "todas as páginas" }),
  },
  {
    nome: "imagem-de-fundo-so-na-capa-abnt",
    descricao:
      "o mesmo modelo com a imagem de fundo só na capa (a moldura), dentro das margens, em frente e verso (3n-1a): na capa, a página 1, com a margem interna à esquerda",
    codigo: () =>
      codigoComModeloDaPessoa(modeloComImagemDeFundo(), { "Página › imagem de fundo": "só a capa", "Página › imagem de fundo, tamanho": "dentro das margens", "Página › impressão": "frente e verso" }),
  },
  {
    nome: "duas-colunas-artigo-abnt",
    descricao:
      "o documento de prova como artigo em ABNT, em duas colunas (3n-1a, ideia 36): a página de título no alto da primeira página, em largura cheia, e o texto em duas colunas logo abaixo, com 0,8 cm entre elas; a figura e a tabela marcadas ocupam as duas colunas, no alto ou no pé da página; a nota da afiliação, que o Typst perderia dentro do bloco de largura cheia, sai no pé da primeira página",
    codigo: () => {
      const doc = provaComo((d) => ({
        ...d,
        dados: { ...d.dados, tipo: "artigo" },
        abertura: {
          ...d.abertura,
          blocos: d.abertura.blocos.filter((b) => b.tipo === "paginaDeTitulo"),
        },
        blocos: d.blocos.map((b) => (b.tipo === "figura" || b.tipo === "tabela" ? { ...b, duasColunas: true as const } : b)),
      }));
      return codigo(doc, "abnt.txt", { "Página › colunas": "duas", "Abertura › Página de título › ocupa uma página própria": "não" }, { titulo: "Documento de prova" }, true);
    },
  },
  // 3n-1b: a Abertura por dentro.
  {
    nome: "capa-em-pdf-abnt",
    descricao:
      "o documento de prova em ABNT com a capa e a folha de rosto vindas de um PDF pronto (3n-1b, ideia 2): cada uma sai na página inteira, no lugar das faixas; a contagem e o resto da Abertura não mudam",
    codigo: () =>
      codigo(
        provaComo(em(comImagens(pdfDeMentira("capa-pronta"), pdfDeMentira("rosto-pronto")), comPdfNo("capa", "capa-pronta"), comPdfNo("folhaDeRosto", "rosto-pronto"))),
        "abnt.txt",
        {},
        { titulo: "Documento de prova" },
      ),
  },
  {
    nome: "posicao-da-dedicatoria-abnt",
    descricao:
      "o documento de prova em ABNT com a dedicatória no meio da folha e a epígrafe em cima (3n-1b, ideia 17): sem o recuo do meio para a direita, na margem esquerda",
    codigo: () => codigo(documentoDeProva().documento, "abnt.txt", { "Abertura › Dedicatória › posição": "no meio", "Abertura › Epígrafe › posição": "em cima" }, { titulo: "Documento de prova" }),
  },
  {
    nome: "epigrafe-no-texto-abnt",
    descricao:
      "o documento de prova em ABNT com uma epígrafe no começo do primeiro capítulo (3n-1b, decisão 38 item 8): na ordem do texto, sem página própria, recuada do meio para a direita como a da Abertura, com a autoria à direita",
    codigo: () => codigo(provaComo(comBlocoDepoisDoPrimeiroParagrafo(EPIGRAFE_NO_TEXTO)), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "pagina-em-branco-abnt",
    descricao:
      "o documento de prova em ABNT com a página em branco (3n-1b, ideia 22): uma solta na Abertura, entre a capa e a folha de rosto (não conta, como a capa); e três no texto: a de sempre (conta, sem o número), uma que mostra o número e uma que não conta",
    codigo: () =>
      codigo(
        provaComo(
          em(
            comNaAberturaDepoisDe("capa", { tipo: "paginaEmBranco" }),
            comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco", contar: false }),
            comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco", mostrarNumero: true }),
            comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco" }),
          ),
        ),
        "abnt.txt",
        {},
        { titulo: "Documento de prova" },
      ),
  },
  {
    nome: "folha-dos-apendices-abnt",
    descricao:
      "o documento de prova em ABNT com dois apêndices e um anexo, e a folha que separa ligada (3n-1b, ideia 22; reabre a decisão 22): “APÊNDICES” e “ANEXOS” no meio de uma folha própria, antes do primeiro de cada um; a folha conta e fica fora do sumário; a dos anexos não mostra o número",
    codigo: () =>
      codigo(
        provaComo(comApendicesEAnexos),
        "abnt.txt",
        {
          "Depois do texto › Apêndice › folha que separa": "sim",
          "Depois do texto › Anexo › folha que separa": "sim",
          "Depois do texto › Anexo › folha que separa, número": "não aparece",
        },
        { titulo: "Documento de prova" },
      ),
  },
  {
    nome: "folha-de-aprovacao-univali-abnt",
    descricao:
      "o documento de prova em ABNT com a folha de aprovação da Univali (3n-1b, decisão 38, itens 2, 3 e 6): a frase da faculdade no lugar da natureza, a área de concentração, a cidade antes da data, o subtítulo na linha de baixo do título e a instituição na linha do nome, com a função embaixo",
    codigo: () => codigo(provaComo(comFolhaDaUnivali), "abnt.txt", AJUSTES_DA_UNIVALI, { titulo: "Documento de prova" }),
  },
  {
    nome: "artigo-abnt-6022",
    descricao:
      "o documento de prova como artigo em ABNT (3n-1b, NBR 6022; decisão 38, item 9): a página de título no alto com o título em outro idioma, as datas de submissão e aprovação e a identificação; o resumo em inglês sem o título repetido; o texto começa logo depois do resumo, na mesma página (“texto em página nova: menos em artigo”)",
    codigo: () => codigo(provaComo(comoArtigoEmAbnt), "abnt.txt", AJUSTES_DO_ARTIGO, { titulo: "Documento de prova" }, true),
  },
  {
    nome: "ilustracoes-identificacao-embaixo-abnt",
    descricao:
      "o documento de prova num modelo de faculdade feito da ABNT com a identificação da figura embaixo e centralizada, e a fonte também centralizada (3n-2a, ideia 18): a imagem, a identificação e a fonte, nessa ordem; a tabela continua com a identificação em cima, à esquerda",
    codigo: () => codigoComModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", REGRAS_DA_IDENTIFICACAO_EMBAIXO)),
  },
  {
    nome: "especies-do-modelo-abnt",
    descricao:
      "o documento de prova em ABNT com figuras de outras espécies que a NBR 14724:2024 lista (3n-2a; decisão 38, item 5): Fotografia 1, Mapa 1 e Fotografia 2, cada espécie com a sua contagem, e a figura sem espécie continua Figura 1; a lista de ilustrações junta todas",
    codigo: () => codigo(provaComo(comEspecies([undefined])), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "listas-por-especie-abnt",
    descricao:
      "o documento de prova em ABNT com uma lista para cada espécie (3n-2a, ideia 19): a lista de todas, a de fotografias e a de mapas, cada uma com o título dela (LISTA DE FOTOGRAFIAS) e só a sua espécie",
    codigo: () => codigo(provaComo(comEspecies([undefined, "Fotografia", "Mapa"])), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "apendice-so-no-rotulo-abnt",
    descricao:
      "o documento de prova num modelo de faculdade feito da ABNT com as maiúsculas só no rótulo do apêndice (3n-2b; decisão 38, item 4): “APÊNDICE A — Roteiro da entrevista” no texto e no sumário; o anexo continua no título todo",
    codigo: () => codigoComModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [["depois.apendice", "maiúsculas", "só no rótulo"]]), {}, comApendicesEAnexos),
  },
  {
    nome: "sumario-apa",
    descricao:
      "o documento de prova em APA com o sumário (6c; decisão do Claude, 09/12/2026: o PDF faz como o Word): os títulos 4 e 5 entram no sumário sem o ponto do fim; o que corre no parágrafo, por um título escondido no começo do parágrafo; o nível 4 sozinho (seguido do 5) leva o ponto no texto, numa marca que o sumário esconde",
    codigo: () => {
      const apa = carregarNorma("apa.txt");
      const prova = documentoDeProva().documento;
      const doc = comoNaNormaDeAntes(prova, apa.modelo);
      const sumario = prova.abertura.blocos.find((b) => b.tipo === "sumario")!;
      return codigo({ ...doc, abertura: { ...doc.abertura, blocos: [...doc.abertura.blocos, sumario] } }, "apa.txt", {}, { titulo: "Documento de prova" }, true);
    },
  },
  {
    nome: "sumario-com-destaque-e-recuo-abnt",
    descricao:
      "o documento de prova num modelo de faculdade feito da ABNT com o sumário em outra forma (3n-2b, ideia 20): o nível 2 sem destaque (em minúsculas e maiúsculas, só no sumário) e as entradas recuadas 1 cm por nível",
    codigo: () =>
      codigoComModeloDaPessoa(
        modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [
          ["abertura.sumario", "destaque, nível 2", "normal"],
          ["abertura.sumario", "entradas", "recuadas por nível"],
          ["abertura.sumario", "recuo de cada nível", "1 cm"],
        ]),
      ),
  },
  {
    nome: "indice-remissivo-abnt",
    descricao:
      "o documento de prova em ABNT com o índice geral (3n-2b, NBR 6034:2004): os termos marcados no texto e nos títulos, o subcabeçalho (Escuta: inicial, qualificada), um nome na forma invertida (Freud, Sigmund), um “ver” e um “ver também”; os assuntos e os nomes, cada um com o subtítulo; o título no sumário",
    codigo: () => codigo(provaComo(comIndiceRemissivo("todos")), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "indice-de-assuntos-abnt",
    descricao: "o documento de prova em ABNT com o índice de assuntos (3n-2b, NBR 6034:2004): só os assuntos, sem subtítulo, com o título ÍNDICE DE ASSUNTOS",
    codigo: () => codigo(provaComo(comIndiceRemissivo("assuntos")), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "titulos-tamanho-por-nivel-abnt",
    descricao:
      "o documento de prova num modelo de faculdade feito da ABNT com 14 pt no nível 1 e 13 pt no nível 2 (3n-2c, ideia 16), e 16 pt só no título “O serviço de saúde mental”: os outros níveis no tamanho do texto",
    codigo: () =>
      codigoComModeloDaPessoa(
        modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [
          ["titulos.nivel1", "tamanho", "14 pt"],
          ["titulos.nivel2", "tamanho", "13 pt"],
        ]),
        {},
        comExcecaoNoBloco(tituloQueComeca("O serviço de saúde mental"), { tamanho: "16 pt" }),
      ),
  },
  {
    nome: "titulos-tamanho-por-nivel-apa",
    descricao: "o documento de prova num modelo de revista feito da APA com 14 pt nos níveis 4 e 5 (3n-2c, ideia 16): o título que corre no parágrafo ganha o tamanho, e o texto do parágrafo fica no do texto",
    codigo: () =>
      codigoComModeloDaPessoa(
        modeloDaPessoaCom("apa.txt", "Modelo da revista", [
          ["titulos.nivel4", "tamanho", "14 pt"],
          ["titulos.nivel5", "tamanho", "14 pt"],
        ]),
      ),
  },
  {
    nome: "espaco-entre-paragrafos-abnt",
    descricao:
      "o documento de prova num modelo de faculdade feito da ABNT com 6 pt antes e 12 pt depois do parágrafo (3n-2c, ideia 15), somados entre dois parágrafos, e 2 linhas antes só no primeiro parágrafo da conclusão; a citação longa fica como na ABNT",
    codigo: () =>
      codigoComModeloDaPessoa(
        modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [
          ["texto", "espaço antes", "6 pt"],
          ["texto", "espaço depois", "12 pt"],
        ]),
        {},
        comExcecaoNoBloco(primeiroParagrafoDepoisDe("Considerações finais"), { "espaço antes": "2 linhas" }),
      ),
  },
  {
    nome: "sub-lista-sob-o-texto-abnt",
    descricao: "o documento de prova num modelo de faculdade feito da ABNT com a sub-lista “sob o texto da alínea” (3n-2c; decisão 38, item 7): a sub-lista vai dentro da alínea de cima, e o marcador fica sob a primeira letra do texto dela",
    codigo: () => codigoComModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [["listas", "recuo a mais da sub-lista", "sob o texto da alínea"]])),
  },
  // 3n-3a: o idioma do trabalho (ideia 14 da decisão 37). O texto sai com o lang do idioma (a hifenização e as
  // aspas), e as palavras do modelo, da citação e da lista, pela tabela de Idiomas e pelos termos do CSL.
  {
    nome: "idioma-ingles-abnt",
    descricao:
      "o documento de prova em ABNT, num trabalho em inglês (3n-3a): CONTENTS, REFERENCES, Figure, Source, “and” e “emphasis added” nas citações, “Available at” e “In” na lista e a folha de rosto sem a natureza (o Apud não a monta em outro idioma)",
    codigo: () => codigo(emOutroIdioma("en"), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "idioma-ingles-apa",
    descricao: "o documento de prova em APA, num trabalho em inglês (3n-3a): References, Table, Figure, “as cited in”, “n.d.” e o “&” da APA",
    codigo: () => codigo(emOutroIdioma("en"), "apa.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "idioma-frances-abnt",
    descricao: "o documento de prova em ABNT, num trabalho em francês (3n-3a): o espaço fixo antes dos dois-pontos (“Source :”, “Disponible sur :”) e as aspas « » do Typst",
    codigo: () => codigo(emOutroIdioma("fr"), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  {
    nome: "idioma-alemao-abnt",
    descricao: "o documento de prova em ABNT, num trabalho em alemão (3n-3a): “S.” na página das citações, LITERATURVERZEICHNIS e os termos do alemão na lista",
    codigo: () => codigo(emOutroIdioma("de"), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
  // 3n-3b: o trecho em outro idioma. O pedaço marcado sai num #text(lang: …), e os vizinhos do mesmo idioma, juntos.
  {
    nome: "trecho-em-outro-idioma-abnt",
    descricao:
      "o documento de prova em ABNT, num trabalho em português, com trechos em outro idioma (3n-3b): “le soin” em francês, com as aspas « » do trecho; “care” em inglês e em itálico, com as aspas de fora no idioma do trabalho; e a epígrafe da Abertura em inglês",
    codigo: () => codigo(provaComo(comTrechosEmOutroIdioma), "abnt.txt", {}, { titulo: "Documento de prova" }),
  },
];

/** O documento de prova num trabalho em outro idioma (3n-3a). */
function emOutroIdioma(idioma: string): DocumentoDeAntes {
  const doc = structuredClone(documentoDeProva().documento);
  return { ...doc, dados: { ...doc.dados, idioma } };
}

/** O texto corrido de um bloco com trechos (vazio nos outros). */
function textoDoBloco(b: DocumentoDeAntes["blocos"][number]): string {
  return "trechos" in b && Array.isArray(b.trechos) ? b.trechos.map((t) => ("texto" in t ? t.texto : "")).join("") : "";
}
/** O documento com um "só este" no bloco que `onde` acha (o índice dele na lista dos blocos). */
function comExcecaoNoBloco(onde: (blocos: DocumentoDeAntes["blocos"]) => number, excecoes: Record<string, string>) {
  return (d: DocumentoDeAntes): DocumentoDeAntes => {
    const i = onde(d.blocos);
    if (i < 0) throw new Error("o bloco do caso não está no documento de prova");
    return { ...d, blocos: d.blocos.map((b, k) => (k === i ? ({ ...b, excecoes: { ...("excecoes" in b ? b.excecoes : {}), ...excecoes } } as typeof b) : b)) };
  };
}
/** O título que começa com o texto dado. */
const tituloQueComeca = (comeco: string) => (blocos: DocumentoDeAntes["blocos"]) => blocos.findIndex((b) => b.tipo === "titulo" && textoDoBloco(b).startsWith(comeco));
/** O primeiro parágrafo depois do título que começa com o texto dado. */
const primeiroParagrafoDepoisDe = (comeco: string) => (blocos: DocumentoDeAntes["blocos"]) => {
  const t = tituloQueComeca(comeco)(blocos);
  const p = t < 0 ? -1 : blocos.findIndex((b, k) => k > t && b.tipo === "paragrafo");
  return p;
};

/** Um PDF de mentira para o gabarito: o código só leva o caminho da imagem, que vem do código e do formato. */
function pdfDeMentira(id: string): Imagem {
  return { id, formato: "pdf", dados: "JVBERi0xLjcK", nome: `${id}.pdf` };
}

/** O documento de prova com uma citação e uma referência cruzada para a tabela na primeira nota (14c). */
function provaComCitacaoNaNota(): DocumentoDeAntes {
  const { documento } = documentoDeProva();
  const tabela = documento.blocos.find((b) => b.tipo === "tabela");
  if (!tabela || tabela.tipo !== "tabela") throw new Error("o documento de prova não tem tabela");
  tabela.id = "tabela-da-nota";
  const bloco = documento.blocos[6];
  const nota = bloco && "trechos" in bloco ? bloco.trechos.find((t) => "nota" in t) : undefined;
  if (!nota || !("nota" in nota)) throw new Error("o bloco 6 não tem nota");
  nota.nota.trechos.push(
    { texto: " Ver " },
    { citacao: { tipo: "parenteses", obras: [{ referencia: "costa2021", localizador: { tipo: "pagina", valor: "8" } }] } },
    { texto: " e " },
    { referenciaCruzada: { alvo: "tabela-da-nota" } },
    { texto: "." },
  );
  return documento;
}

/** O documento de prova com um bloco da lista no fim de cada capítulo (5d-1b). */
function provaPorCapitulo(): DocumentoDeAntes {
  const { documento } = documentoDeProva();
  const capitulos = documento.blocos.flatMap((b, i) => (i > 0 && b.tipo === "titulo" && b.nivel === 1 ? [i] : []));
  for (const i of capitulos.reverse()) documento.blocos.splice(i, 0, { tipo: "referencias" });
  return documento;
}

/** O documento de prova com as obras sem citação e as mudanças à mão na lista (5d-1b). */
function provaDa5d1b(): DocumentoDeAntes {
  const { documento } = documentoDeProva();
  documento.referencias.push(
    { id: "lida1", tipo: "livro", autores: [{ sobrenome: "Basaglia", prenomes: "Franco" }], titulo: "A instituição negada", cidade: "Rio de Janeiro", editora: "Graal", data: { ano: 1985 } },
    { id: "lida2", tipo: "livro", autores: [{ sobrenome: "Amarante", prenomes: "Paulo" }], titulo: "Saúde mental e atenção psicossocial", cidade: "Rio de Janeiro", editora: "Fiocruz", data: { ano: 2007 } },
    { id: "semcitar", tipo: "livro", autores: [{ sobrenome: "Goffman", prenomes: "Erving" }], titulo: "Manicômios, prisões e conventos", cidade: "São Paulo", editora: "Perspectiva", data: { ano: 1974 } },
  );
  documento.obrasSemCitacao = { lida1: "consultada", lida2: "consultada", semcitar: "nas referências" };
  const lista = documento.blocos.find((b) => b.tipo === "referencias")!;
  Object.assign(lista, {
    aMao: {
      semcitar: { texto: [{ texto: "GOFFMAN, Erving. " }, { texto: "Manicômios, prisões e conventos", negrito: true }, { texto: ". Tradução de Dante Moreira Leite. São Paulo: Perspectiva, 1974." }], automatica: "" },
      // Desde a 5d-3, só a escrita à mão se move: a de Basaglia está escrita à mão com o mesmo texto do Apud.
      lida1: { texto: [{ texto: "BASAGLIA, Franco. " }, { texto: "A instituição negada", negrito: true }, { texto: ". Rio de Janeiro: Graal, 1985." }], automatica: "BASAGLIA, Franco. A instituição negada. Rio de Janeiro: Graal, 1985." },
    },
    movidas: [{ referencia: "semcitar", depoisDe: null }, { referencia: "lida1", depoisDe: null }],
  });
  return documento;
}

/**
 * O documento de prova com o que a 5d-1a acrescentou: o texto livre antes e
 * depois de algumas obras, a obra original do apud cadastrada (Freud, 1915) e
 * uma citação escrita à mão.
 */
function provaDa5d(): DocumentoDeAntes {
  const { documento, escritas } = documentoDeProva();
  documento.referencias.push({
    id: "freud1915",
    tipo: "livro",
    autores: [{ sobrenome: "Freud", prenomes: "Sigmund" }],
    titulo: "Os instintos e seus destinos",
    cidade: "Rio de Janeiro",
    editora: "Imago",
    data: { ano: 1915 },
  });
  citacoesDoTexto(documento.blocos).forEach((c, i) => {
    const escrita = escritas[i];
    if (escrita === "[@silva2019, p. 15]" && c.tipo === "parenteses") Object.assign(c.obras[0], { antes: "cf.", depois: "grifos no original" });
    if (escrita === "@alves2022 [p. 40]" && c.tipo === "narrativa") c.obra.antes = "ver também";
    if (c.tipo === "apud") c.referenciaOriginal = "freud1915";
    if (escrita === "[@souza2020a; @souza2020b]" && c.tipo === "parenteses") {
      c.aMao = { texto: [{ texto: "(Souza, 2020a, 2020b, " }, { texto: "passim", italico: true }, { texto: ")" }], automatica: "(Souza, 2020a, 2020b)" };
    }
  });
  return documento;
}

/** O documento de prova com as formas do autor (5c) e a citação narrativa de dois autores com o mesmo sobrenome. */
function provaDa5c(): DocumentoDeAntes {
  const { documento, escritas } = documentoDeProva();
  const formas: Record<string, "só o ano" | "nome completo"> = { "@lima2018": "só o ano", "@dias2025 [p. 4]": "nome completo" };
  citacoesDoTexto(documento.blocos).forEach((c, i) => {
    if (c.tipo === "narrativa" && formas[escritas[i]]) c.autor = formas[escritas[i]];
  });
  const i = documento.blocos.findIndex((b) => b.tipo === "referencias");
  documento.blocos.splice(i, 0, {
    tipo: "paragrafo",
    trechos: [
      { texto: "Segundo " },
      { citacao: { tipo: "narrativa", obra: { referencia: "silvaj2021" } } },
      { texto: " e " },
      { citacao: { tipo: "narrativa", obra: { referencia: "silvam2021" } } },
      { texto: ", a escuta também é cuidado." },
    ],
  });
  return documento;
}

/** O documento de prova num modelo da pessoa com um estilo do Zotero importado (4a-3, testes/estilos). */
/** O documento de prova num modelo da pessoa (4a-4): a capa, a folha de rosto e o texto como num trabalho começado nele. */
function codigoComModeloDaPessoa(m: Parameters<typeof normaDoModeloDaPessoa>[0], ajustes: Record<string, string> = {}, mudar: (d: DocumentoDeAntes) => DocumentoDeAntes = (d) => d): string {
  const n = normaDoModeloDaPessoa(m, ajustes);
  const typst = documentoParaTypst(comoNaNorma(mudar(documentoDeProva().documento), n.modelo), n.modelo, { titulo: "Documento de prova", csl: n.csl });
  return comoOsCasosSaem.completo ? typst : paraOGabarito(typst);
}

function codigoComEstiloImportado(base: string, estilo: string, pai?: string, regras: Record<string, string> = {}): string {
  const n = normaComEstiloDoZotero(base, estilo, pai, regras);
  const typst = documentoParaTypst(comoNaNorma(documentoDeProva().documento, n.modelo), n.modelo, { titulo: "Documento de prova", csl: n.csl });
  return comoOsCasosSaem.completo ? typst : paraOGabarito(typst);
}

/**
 * O trabalho de teste da 3m-1 com os Espaços da 4a-1: o de 2 linhas vira meia
 * linha, e um de 12 pt entra logo antes da lista de referências.
 */
function documentoComEspacosDa4a1(): DocumentoDeAntes {
  const doc = documentoDeTesteDa3m();
  const blocos: DocumentoDeAntes["blocos"] = [];
  for (const b of doc.blocos) {
    if (b.tipo === "referencias") blocos.push({ tipo: "espaco", pontos: 12 });
    blocos.push(b.tipo === "espaco" ? { tipo: "espaco", linhas: 0.5 } : b);
  }
  return { ...doc, blocos };
}

/**
 * As afiliações de teste (etapa 3k-1b): três autores, a do meio com as duas
 * afiliações, e as afiliações escritas na ordem contrária à dos autores (o 1
 * tem de ir para a do primeiro autor).
 */
export const AFILIACOES_DE_TESTE: Pick<DadosDoTrabalho, "autores" | "afiliacoes"> = {
  autores: ["Ana Beatriz Souza", "Carlos Eduardo Lima", "Joana Prado"],
  afiliacoes: [
    { texto: "Departamento de Psicologia, Universidade Federal de Santa Catarina", autores: [1, 2] },
    { texto: "Curso de Psicologia, Universidade do Vale do Itajaí", autores: [0, 1] },
  ],
};

/** O documento de prova como TCC, com blocos a mais na Abertura (etapa 3j), na ordem da norma. */
function provaComAbertura(...blocos: BlocoDaAbertura[]): DocumentoDeAntes {
  return provaComo((d) => ({ ...d, dados: { ...d.dados, tipo: "tcc" }, abertura: { ...d.abertura, blocos: ordenarAbertura([...d.abertura.blocos, ...blocos]) } }));
}

/** A banca do trabalho de teste (etapa 3j): a orientadora (o nome vem do campo Orientador), uma coorientadora e um membro externo. */
export const BANCA_DE_TESTE: Pick<DadosDoTrabalho, "banca" | "dataDeAprovacao"> = {
  dataDeAprovacao: { ano: 2026, mes: 12, dia: 10 },
  banca: [
    { orientador: true, titulacao: "Profa. Dra.", instituicao: "Universidade do Vale do Itajaí" },
    { nome: "Carla Mendes", titulacao: "Profa. Ma.", instituicao: "Universidade do Vale do Itajaí", funcao: "Coorientadora" },
    { nome: "Rafael Prado", titulacao: "Prof. Dr.", instituicao: "Universidade Federal de Santa Catarina", funcao: "Membro externo" },
  ],
};

/** A errata do trabalho de teste (etapa 3j), com a referência do trabalho e três correções. */
export const ERRATA_DE_TESTE: BlocoDaAbertura = {
  tipo: "errata",
  referencia: [
    { texto: "SOUZA, Ana. " },
    { texto: "O acolhimento no CAPS", marcas: ["negrito"] },
    { texto: ": relato de experiência de estágio. 2026. 42 f. Trabalho de Conclusão de Curso (Graduação em Psicologia) – Universidade do Vale do Itajaí, Itajaí, 2026." },
  ],
  linhas: [
    { folha: "12", linha: "8", ondeSeLe: [{ texto: "acolhimeto" }], leiaSe: [{ texto: "acolhimento" }] },
    { folha: "15", linha: "21", ondeSeLe: [{ texto: "Lima (2017)" }], leiaSe: [{ texto: "Lima (2018)" }] },
    { folha: "", linha: "", ondeSeLe: [], leiaSe: [] },
    { folha: "23", linha: "3-4", ondeSeLe: [{ texto: "setting", marcas: ["italico"] }, { texto: " terapêutico" }], leiaSe: [{ texto: "enquadre terapêutico" }] },
  ],
};

/** As listas de siglas e de símbolos do trabalho de teste (etapa 3j): as siglas escritas fora de ordem. */
export const LISTAS_DE_TESTE: BlocoDaAbertura[] = [
  {
    tipo: "listaDeSiglas",
    itens: [
      { termo: [{ texto: "RAPS" }], significado: [{ texto: "Rede de Atenção Psicossocial" }] },
      { termo: [{ texto: "CAPS" }], significado: [{ texto: "Centro de Atenção Psicossocial" }] },
      { termo: [{ texto: "SUS" }], significado: [{ texto: "Sistema Único de Saúde" }] },
      { termo: [{ texto: "" }], significado: [{ texto: "" }] },
      { termo: [{ texto: "ABNT" }], significado: [{ texto: "Associação Brasileira de Normas Técnicas" }] },
    ],
  },
  {
    tipo: "listaDeSimbolos",
    itens: [
      { termo: [{ texto: "%" }], significado: [{ texto: "Porcentagem" }] },
      { termo: [{ texto: "n", marcas: ["italico"] }], significado: [{ texto: "Número de participantes" }] },
      { termo: [{ texto: "§" }], significado: [{ texto: "Parágrafo" }] },
    ],
  },
];

/**
 * O trabalho de teste sem o que entrou na Abertura na 3j (errata, folha de
 * aprovação, listas de siglas e de símbolos) e sem as afiliações da 3k-1b: os
 * casos da 3g continuam com o mesmo código; os blocos novos têm os casos deles.
 */
function documentoDeTesteDa3g(): DocumentoDeAntes {
  const doc = documentoDeTesteDa3l();
  // O que é da 3l-1 sai: o quadro feito como tabela e as larguras das colunas.
  const blocos = doc.blocos
    .filter((b) => !(b.tipo === "tabela" && b.especie === "quadro"))
    .map((b) => (b.tipo === "tabela" && b.larguras ? (({ larguras: _l, ...resto }) => resto)(b) : b));
  return { ...doc, blocos };
}

/**
 * O trabalho de teste como na 3g, mas com o que a 3l-1 pôs nele (o quadro
 * feito como tabela e as larguras da tabela longa): sem os blocos da 3j na
 * Abertura e sem as afiliações (3k-1b), para os casos da 3l-1 mostrarem só as
 * tabelas mudando.
 */
function documentoDeTesteDa3l(): DocumentoDeAntes {
  const doc = documentoDeTesteDa3m();
  // O que é da 3m-1 sai: o Espaço, a citação da lei (de vários parágrafos) e o parágrafo seguinte do item.
  const semMais = (itens: ItemDeLista[]): ItemDeLista[] =>
    itens.map(({ maisParagrafos: _m, subitens, ...resto }) => ({ ...resto, ...(subitens ? { subitens: semMais(subitens) } : {}) }));
  const blocos = doc.blocos
    .filter((b) => b.tipo !== "espaco" && !(b.tipo === "citacaoLonga" && b.paragrafos.length > 1))
    .map((b) => (b.tipo === "lista" ? { ...b, itens: semMais(b.itens) } : b));
  return { ...doc, blocos };
}

/**
 * O trabalho de teste com o que a 3m-1 pôs nele: a citação da Lei 10.216 em
 * três parágrafos (o artigo, o parágrafo único e um inciso), um Espaço de 2
 * linhas entre dois parágrafos e um item de lista com um parágrafo seguinte.
 * Sem os blocos da 3j na Abertura e sem as afiliações (3k-1b), como na 3l-1.
 */
function documentoDeTesteDa3m(): DocumentoDeAntes {
  const doc = documentoDeTeste();
  const da3j = new Set(["errata", "folhaDeAprovacao", "listaDeSiglas", "listaDeSimbolos"]);
  // As afiliações (3k-1b) saem também: na APA, a página de título mostraria as duas.
  const { afiliacoes: _afiliacoes, ...dados } = doc.dados;
  return { ...doc, dados, abertura: { ...doc.abertura, blocos: doc.abertura.blocos.filter((b) => !da3j.has(b.tipo)) } };
}

/** O gabarito gravado de um caso, ou undefined se ainda não foi gravado. */
export function lerCodigoGravado(nome: string): string | undefined {
  try {
    return readFileSync(join(PASTA_DO_CODIGO, `${nome}.typ`), "utf8");
  } catch {
    return undefined;
  }
}

/** A primeira linha diferente entre dois códigos, para mostrar onde mudou. */
export function primeiraDiferenca(gravado: string, atual: string): string | undefined {
  if (gravado === atual) return undefined;
  const a = gravado.split("\n");
  const b = atual.split("\n");
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) {
      const corte = (s: string | undefined) => (s === undefined ? "(fim)" : s.length > 200 ? `${s.slice(0, 200)}…` : s);
      return `linha ${i + 1}\n  gabarito: ${corte(a[i])}\n  agora:    ${corte(b[i])}`;
    }
  }
  return "só no fim do arquivo";
}
